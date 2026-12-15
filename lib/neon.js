'use strict';
const { createHash } = require('node:crypto');
const { Client } = require('pg');
const version = 'neon-de-1';

function neonOptions(value) {
  const u = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(u.protocol) || !u.password || !u.username ||
      !/^ep-[a-z0-9-]+(?:\.[a-z0-9-]+)?\.eu-central-1\.aws\.neon\.tech$/.test(u.hostname) ||
      u.hostname.includes('-pooler.') || (u.port && u.port !== '5432') || u.pathname.length < 2)
    throw Error('Expected a direct AWS Frankfurt Neon URL');
  // Do not let URL options downgrade pg's certificate checks.
  return { host: u.hostname, port: 5432, user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password), database: decodeURIComponent(u.pathname.slice(1)),
    ssl: { rejectUnauthorized: true }, connectionTimeoutMillis: 15000 };
}

// Use PostgreSQL's own text format for JSONB, timestamps and large numeric values.
const tables = {
  users: 'id,email,name,pass,created,consent_version,consent_at,neon_version,neon_at',
  docs: 'user_id,doc_id,data,updated_at',
  sessions: 'token,user_id,expires'
};
async function scan(client, table, dest) {
  const fields = tables[table];
  const types = fields.split(',').map(f => f+'::text').join(',');
  const order = { users:'id', docs:'user_id,doc_id collate "C"', sessions:'token collate "C"' }[table];
  await client.query('DECLARE batch NO SCROLL CURSOR FOR SELECT '+types+' FROM public.'+table+' ORDER BY '+order);
  const hash = createHash('sha256');
  let count = 0;
  while (true) {
    const {rows} = await client.query({ text:'FETCH 128 FROM batch', rowMode:'array' });
    if (!rows.length) break;
    for (const row of rows) hash.update(JSON.stringify(row)+'\n');
    count += rows.length;
    if (dest) {
      const values = [];
      const groups = rows.map(row => '('+row.map(v => '$'+values.push(v)).join(',')+')');
      await dest.query('INSERT INTO public.'+table+' ('+fields+') VALUES '+groups.join(','), values);
    }
  }
  await client.query('CLOSE batch');
  return { count, digest: hash.digest('hex') };
}

// Keep even an old web process from committing changes after the snapshot.
async function freeze(pool) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN; SET LOCAL lock_timeout='5s'; LOCK TABLE public.users, public.docs, public.sessions IN SHARE ROW EXCLUSIVE MODE");
    const pending = await db.query('SELECT 1 FROM public.users WHERE neon_version IS DISTINCT FROM $1 OR neon_at IS NULL LIMIT 1', [version]);
    if (pending.rowCount) throw Error('Missing transfer consent');
    await db.query(`CREATE OR REPLACE FUNCTION public.il_frozen() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'Account maintenance'; END; $$`);
    for (const name of Object.keys(tables)) {
      await db.query('CREATE OR REPLACE TRIGGER il_freeze BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.'+
        name+' FOR EACH STATEMENT EXECUTE FUNCTION public.il_frozen()');
    }
    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  } finally { db.release(); }
}

async function copy(source, dest, schema) {
  try {
    await source.query("BEGIN; SET LOCAL lock_timeout='5s'; LOCK TABLE public.users, public.docs, public.sessions IN SHARE MODE; SET LOCAL TIME ZONE 'UTC'");
    const pending = await source.query('SELECT 1 FROM public.users WHERE neon_version IS DISTINCT FROM $1 OR neon_at IS NULL LIMIT 1', [version]);
    if (pending.rowCount) throw Error('Missing transfer consent');
    const guards = await source.query("SELECT count(*) FROM pg_trigger WHERE tgname='il_freeze' AND tgenabled='O' AND tgrelid IN ('public.users'::regclass,'public.docs'::regclass,'public.sessions'::regclass)");
    if (guards.rows[0].count !== '3') throw Error('Freeze source before copying');
    const columns = await source.query("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public'");
    if (columns.rows.some(c => !Object.hasOwn(tables, c.table_name) || !tables[c.table_name].split(',').includes(c.column_name)))
      throw Error('Unexpected source schema');
    await dest.query("BEGIN; SET LOCAL TIME ZONE 'UTC'; SET LOCAL search_path=public");
    if ((await dest.query("SELECT 1 FROM pg_tables WHERE schemaname='public' LIMIT 1")).rowCount)
      throw Error('Target database must be empty');
    await dest.query(schema);
    const totals = {};
    for (const name of Object.keys(tables)) {
      const from = await scan(source, name, dest);
      const to = await scan(dest, name);
      if (from.count !== to.count || from.digest !== to.digest) throw Error('Verification failed');
      totals[name] = to.count;
    }
    const {rows:[seq]} = await source.query('SELECT last_value::text, is_called FROM public.users_id_seq');
    await dest.query("SELECT setval('public.users_id_seq', $1, $2)",[seq.last_value, seq.is_called]);
    await dest.query('CREATE TABLE public.il_verified_transfer (version text primary key, verified_at timestamptz default now())');
    await dest.query('INSERT INTO public.il_verified_transfer(version) VALUES ($1)',[version]);
    await dest.query('COMMIT');
    return totals;
  } finally {
    await Promise.allSettled([source.query('ROLLBACK'), dest.query('ROLLBACK')]);
  }
}

async function migrate(pool, url, schema) {
  const dest = new Client(neonOptions(url));
  const source = await pool.connect();
  try {
    await dest.connect();
    const totals = await copy(source, dest, schema);
    console.log('Neon transfer verified', totals);
  } finally { source.release(true); await dest.end(); }
}
module.exports = { freeze, copy, migrate, neonOptions, version };
