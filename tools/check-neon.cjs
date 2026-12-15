// Use a disposable local PostgreSQL instance with CREATEDB rights.
const assert = require('node:assert/strict');
const {randomBytes} = require('node:crypto');
const {Client} = require('pg');
const {freeze, copy, neonOptions, version} = require('../lib/neon');
const schema = require('../lib/schema');
const host = 'ep-test-123.c-2.eu-central-1.aws.neon.tech';
const opts = h => neonOptions('postgres://test:test@'+h+'/neondb?sslmode=disable');
assert.equal(opts(host).ssl.rejectUnauthorized,true);
for (const invalid of [host+'.example',host.replace('eu-central','us-east'),host.replace('.c-','-pooler.c-'),'localhost'])
  assert.throws(()=>opts(invalid));
async function check(url) {
  const u = new URL(url);
  assert.equal(u.hostname,'127.0.0.1');
  const admin = new Client({connectionString:url});
  const suffix = randomBytes(6).toString('hex');
  const names = [], clients = [];
  await admin.connect();
  try {
    for (const prefix of ['source','target']) {
      const name = prefix+suffix;
      await admin.query('CREATE DATABASE '+name);
      names.push(name);
      u.pathname = '/'+name;
      const client = new Client({connectionString:u.href});
      await client.connect();
      clients.push(client);
    }
    const [a,b] = clients;
    await a.query(schema);
    await a.query("insert into users(email,name,pass) values ('reader@example.invalid','Test','fake-hash')");
    await a.query("insert into sessions values ('fake-token',1,now()+interval '1 day')");
    await a.query("insert into docs select 1,'note'||i,jsonb_build_object('note','Салом 👋','n',9007199254740993),now() from generate_series(1,270) i");
    await assert.rejects(copy(a,b,schema),/Missing transfer consent/);
    await a.query('update users set neon_at=now(), neon_version=$1',[version]);
    await assert.rejects(copy(a,b,schema),/Freeze source/);
    await freeze({connect:async()=>({query:a.query.bind(a),release(){}})});
    await assert.rejects(a.query("update users set name='changed'"),/Account maintenance/);
    await assert.rejects(copy(a,b,schema+' ALTER TABLE docs ADD CHECK (false);'),{code:'23514'});
    assert.equal((await b.query("select to_regclass('public.users') as t")).rows[0].t,null);
    assert.deepEqual(await copy(a,b,schema),{users:1,docs:270,sessions:1});
    await assert.rejects(copy(a,b,schema),/must be empty/);
    assert.equal((await b.query("select data->>'n' as n from docs limit 1")).rows[0].n,'9007199254740993');
    assert.equal((await b.query("insert into users(email,name,pass) values ('new@example.invalid','Test','fake') returning id")).rows[0].id,2);
    assert.equal((await a.query('select id from users')).rowCount,1);
    console.log('PASS transfer consent, rollback, hashes, sequence and no overwrite');
  } finally {
    for (const client of clients) await client.end();
    for (const name of names) await admin.query('DROP DATABASE '+name);
    await admin.end();
  }
}
module.exports = check;
if (require.main === module) check(process.env.IL_TEST_URL).catch(e=>{console.error(e.code || e.name);process.exitCode=1;});
