// Infinite Library — server: static app, Gutenberg catalog search & texts, accounts, saved data, AI librarian.
'use strict';
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');
const catalog = require('./lib/catalog');
const { split } = require('./lib/text');
const dict = require('./lib/dict');

const PORT = process.env.PORT || 3000;
const AI_KEY = process.env.ANTHROPIC_API_KEY || '';
const AI_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const PUB = path.join(__dirname, 'public');
const TEXT_DIR = path.join(os.tmpdir(), 'il-texts'); fs.mkdirSync(TEXT_DIR, { recursive: true });

// ---------- database (Postgres, or memory when DATABASE_URL is missing in local dev) ----------
let pool = null;
let storage = 'memory', provider = null, deployment = null;
const POLICY = '2026-12-15.2';
let registration = false;
const mem = { nextId: 1, users: [], sessions: new Map(), docs: new Map() };
async function initDb() {
  if (!process.env.DATABASE_URL) { console.warn('DATABASE_URL not set: using in-memory storage (data is lost on restart)'); return; }
  const { Pool } = require('pg');
  const local = /localhost|127\.0\.0\.1|\/var\/run/.test(process.env.DATABASE_URL);
  pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: local ? false : { rejectUnauthorized: false }, max: 5 });
  await pool.query(`
    create table if not exists users (id serial primary key, email text unique not null, name text not null, pass text not null, created timestamptz default now());
    alter table users add column if not exists consent_version text;
    alter table users add column if not exists consent_at timestamptz;
    create table if not exists sessions (token text primary key, user_id int not null references users(id) on delete cascade, expires timestamptz not null);
    create table if not exists docs (user_id int not null references users(id) on delete cascade, doc_id text not null, data jsonb not null, updated_at timestamptz default now(), primary key (user_id, doc_id));
    create index if not exists sessions_user on sessions(user_id);`);
  await pool.query('delete from sessions where expires < now()');
  setInterval(() => q('delete from sessions where expires < now()').catch(() => console.warn('Session cleanup failed')), 3600e3).unref();
  // Only disclose a known region of the connected database. Internal Render names omit it.
  const client = await pool.connect();
  try {
    const describeStorage = require('./lib/storage');
    const cert = client.connection.stream.getPeerCertificate?.();
    const db = client.connectionParameters;
    ({ storage, provider } = describeStorage(db.host, cert?.subject?.CN, process.env.RENDER_REGION));
    if (provider === 'Render' && /^dpg-[a-z0-9-]+$/i.test(db.host) &&
        process.env.RENDER_EXTERNAL_HOSTNAME === 'infinite-library-a0xf.onrender.com') {
      deployment = {
        matchesBlueprint: db.database === 'infinite_library_db' && db.user === 'infinite_library_db_user',
        serviceCountry: null
      };
      // No visitor headers, IPs or account data are sent with this startup check.
      await checkLocation();
    } else if (process.env.IL_TEST_OFFLINE === '1' && local && process.env.IL_REGISTRATION === 'enabled') {
      registration = true;
    }
  } finally { client.release(); }
  console.log('database ready');
}
async function checkLocation() {
  try {
    const trace = await fetch('https://infinite-library-a0xf.onrender.com/cdn-cgi/trace', {
      signal: AbortSignal.timeout(3500), redirect: 'error'
    });
    const country = trace.ok && (await trace.text()).match(/^loc=([A-Z]{2})$/m)?.[1];
    if (country) deployment.serviceCountry = country;
  } catch { /* An unavailable edge check cannot enable registration. */ }
  const matched = require('./lib/storage').frankfurt(storage, deployment);
  registration = matched && [undefined, 'enabled'].includes(process.env.IL_REGISTRATION);
  if (matched) storage = 'frankfurt';
  if (!deployment.serviceCountry) setTimeout(checkLocation, 60000).unref();
}
const q = (sql, args) => pool.query(sql, args);
const DB = {
  async createUser(email, name, pass) {
    if (!pool) { if (mem.users.some(u => u.email === email)) return null; const u = { id: mem.nextId++, email, name, pass, consent_version: POLICY, consent_at: new Date() }; mem.users.push(u); return u; }
    const r = await q('insert into users(email,name,pass,consent_version,consent_at) values($1,$2,$3,$4,now()) on conflict (email) do nothing returning id,email,name', [email, name, pass, POLICY]); return r.rows[0] || null;
  },
  async remove(uid) {
    if (pool) return q('delete from users where id=$1', [uid]); // sessions and docs cascade
    mem.users = mem.users.filter(u => u.id !== uid);
    mem.docs.delete(uid);
    for (const [key, session] of mem.sessions) if (session.user_id === uid) mem.sessions.delete(key);
  },
  async userByEmail(email) { if (!pool) return mem.users.find(u => u.email === email) || null; return (await q('select * from users where email=$1', [email])).rows[0] || null; },
  async newSession(uid) { const t = crypto.randomBytes(32).toString('hex'); const exp = new Date(Date.now() + 60 * 864e5); if (!pool) mem.sessions.set(t, { user_id: uid, expires: exp }); else await q('insert into sessions(token,user_id,expires) values($1,$2,$3)', [t, uid, exp]); return t; },
  async session(t) {
    if (!t) return null;
    if (!pool) { const s = mem.sessions.get(t); if (!s || s.expires < new Date()) return null; const u = mem.users.find(x => x.id === s.user_id); return u ? { id: u.id, email: u.email, name: u.name } : null; }
    return (await q('select u.id,u.email,u.name,u.created,u.consent_version,u.consent_at from sessions s join users u on u.id=s.user_id where s.token=$1 and s.expires>now()', [t])).rows[0] || null;
  },
  async endSession(t) { if (!pool) mem.sessions.delete(t); else await q('delete from sessions where token=$1', [t]); },
  async docs(uid) { if (!pool) return [...(mem.docs.get(uid) || new Map())].map(([id, data]) => ({ id, data })); return (await q('select doc_id as id, data from docs where user_id=$1', [uid])).rows; },
  async countDocs(uid) { if (!pool) return (mem.docs.get(uid) || new Map()).size; return +(await q('select count(*) c from docs where user_id=$1', [uid])).rows[0].c; },
  async put(uid, id, data) { if (!pool) { if (!mem.docs.has(uid)) mem.docs.set(uid, new Map()); mem.docs.get(uid).set(id, data); return; } await q('insert into docs(user_id,doc_id,data,updated_at) values($1,$2,$3,now()) on conflict (user_id,doc_id) do update set data=excluded.data, updated_at=now()', [uid, id, data]); },
  async del(uid, id) { if (!pool) { mem.docs.get(uid)?.delete(id); return; } await q('delete from docs where user_id=$1 and doc_id=$2', [uid, id]); }
};

// ---------- helpers ----------
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, { N: 16384 }, (e, k) => e ? rej(e) : res(k.toString('hex'))));
async function hashPw(pw) { const salt = crypto.randomBytes(16).toString('hex'); return salt + ':' + await scrypt(pw, salt); }
async function checkPw(pw, stored) { const [salt, h] = stored.split(':'); const k = await scrypt(pw, salt); return crypto.timingSafeEqual(Buffer.from(k, 'hex'), Buffer.from(h, 'hex')); }
function sessionToken(req) { return (req.headers.cookie || '').match(/(?:^|;\s*)il_s=([a-f0-9]{64})(?:;|$)/)?.[1]; }
// A tab must still be using the session it initially loaded. Never expose the login cookie.
function sessionTag(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
async function signIn(req, res, u) {
  const token = await DB.newSession(u.id);
  setSession(res, req, token, 60 * 86400);
  res.json({ user: { name: u.name, email: u.email }, tag: sessionTag(token) });
}
function setSession(res, req, token, maxAge) { res.setHeader('Set-Cookie', `il_s=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${req.secure || process.env.RENDER === 'true' ? '; Secure' : ''}`); }
const buckets = new Map();
function limited(key, max, windowMs) { const now = Date.now(); const b = buckets.get(key) || []; const recent = b.filter(t => now - t < windowMs); recent.push(now); buckets.set(key, recent); return recent.length > max; }
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some(t => now - t < 3600e3)) buckets.delete(k); }, 600e3).unref();

// ---------- book texts ----------
const curated = new Set(fs.existsSync(path.join(PUB, 'books')) ? fs.readdirSync(path.join(PUB, 'books')).map(f => f.replace('.json', '')) : []);
const textMem = new Map(); const inflight = new Map();
async function bookText(id) {
  if (curated.has(id)) return JSON.parse(fs.readFileSync(path.join(PUB, 'books', id + '.json'), 'utf8'));
  if (textMem.has(id)) { const v = textMem.get(id); textMem.delete(id); textMem.set(id, v); return v; }
  const f = path.join(TEXT_DIR, id + '.json');
  if (fs.existsSync(f)) { const v = JSON.parse(fs.readFileSync(f, 'utf8')); remember(id, v); return v; }
  if (inflight.has(id)) return inflight.get(id);
  const p = (async () => {
    const urls = [`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`, `https://www.gutenberg.org/files/${id}/${id}-0.txt`, `https://www.gutenberg.org/ebooks/${id}.txt.utf-8`];
    let raw = null;
    for (const u of urls) {
      try { const r = await fetch(u, { headers: { 'User-Agent': 'InfiniteLibrary/1.0 (reading app)' }, redirect: 'follow' }); if (r.ok) { const t = await r.text(); if (t.length > 2000 && !/<html/i.test(t.slice(0, 500))) { raw = t; break; } } } catch (_) {}
    }
    if (!raw) { const e = new Error('This book has no plain-text edition on Project Gutenberg.'); e.status = 404; throw e; }
    if (raw.length > 20e6) raw = raw.slice(0, 20e6);
    const v = { id, ...split(raw), online: true };
    try { fs.writeFileSync(f, JSON.stringify(v)); } catch (_) {}
    remember(id, v); return v;
  })();
  inflight.set(id, p); try { return await p; } finally { inflight.delete(id); }
}
function remember(id, v) { textMem.set(id, v); while (textMem.size > 30) textMem.delete(textMem.keys().next().value); }

// ---------- app ----------
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  next();
});
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (!['GET', 'HEAD'].includes(req.method)) {
    const origin = req.get('Origin');
    if ((origin && origin !== req.protocol + '://' + req.get('Host')) ||
        (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site') !== 'same-origin') ||
        !req.is('application/json')) return res.status(403).json({ error: 'Use the library website.' });
  }
  next();
});
app.use(express.json({ limit: '200kb' }));
app.use((err, req, res, next) => res.status(err.status || 400).json({ error: 'Invalid request.' }));
// Static assets, public books and search never need a session query.
app.use(['/api/config', '/api/docs', '/api/account', '/api/librarian', '/api/logout'], async (req, res, next) => {
  try {
    const token = sessionToken(req);
    if (token) req.user = await DB.session(token);
    if (req.user) {
      req.tag = sessionTag(token);
      if (req.originalUrl.split('?')[0] !== '/api/config' && req.get('X-Library-Session') !== req.tag)
        return res.status(401).json({ error: 'Session changed. Reload the page.' });
    }
    next();
  } catch { res.status(503).json({ error: 'Account temporarily unavailable.' }); }
});
const auth = (req, res, next) => req.user ? next() : res.status(401).json({ error: 'Please sign in.' });
const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error('Request failed', e.code || e.name); res.status(e.status || 500).json({ error: e.status ? e.message : 'Something went wrong on the server.' }); });

app.get('/api/config', (req, res) => res.json({ registration, storage, provider, deployment, policy: POLICY, tag: req.tag, ai: !!AI_KEY, catalog: catalog.size(), user: req.user ? { name: req.user.name, email: req.user.email } : null }));

app.post('/api/register', wrap(async (req, res) => {
  if (!registration) return res.status(403).json({ error: 'Registration is paused. Guest reading is available.' });
  if (req.body.policy !== POLICY || req.body.adult !== true || req.body.transfer !== true) return res.status(400).json({ error: 'Review the privacy notice and confirm your consent.' });
  if (limited('reg:' + req.ip, 10, 3600e3)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  const email = String(req.body.email || '').trim().toLowerCase(), name = String(req.body.name || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60), pw = String(req.body.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (pw.length < 8) return res.status(400).json({ error: 'Use a password of at least 8 characters.' });
  if (pw.length > 200) return res.status(400).json({ error: 'That password is too long (200 characters at most).' });
  const u = await DB.createUser(email, name || 'Reader', await hashPw(pw));
  if (!u) return res.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
  await signIn(req, res, u);
}));
app.post('/api/login', wrap(async (req, res) => {
  if (limited('login:' + req.ip, 20, 900e3)) return res.status(429).json({ error: 'Too many attempts. Wait a few minutes.' });
  const email = String(req.body.email || '').trim().toLowerCase(), pw = String(req.body.password || '');
  const u = pw.length <= 200 ? await DB.userByEmail(email) : null;
  // an unknown email takes as long as a wrong password, so answers don't reveal who has an account
  const ok = u ? await checkPw(pw, u.pass).catch(() => false) : (await scrypt(pw.slice(0, 200), DUMMY_SALT), false);
  if (!ok) return res.status(401).json({ error: 'Email or password is incorrect.' });
  await signIn(req, res, u);
}));
app.post('/api/logout', wrap(async (req, res) => { const t = sessionToken(req); if (t) await DB.endSession(t); setSession(res, req, '', 0); res.json({ ok: true }); }));

app.get('/api/account', auth, wrap(async (req, res) => {
  const { name, email, created, consent_version, consent_at } = req.user;
  res.json({ name, email, created, consent_version, consent_at, docs: await DB.docs(req.user.id) });
}));
app.delete('/api/account', auth, wrap(async (req, res) => {
  if (limited('delete:' + req.user.id, 5, 900e3)) return res.status(429).json({ error: 'Try again later.' });
  const u = await DB.userByEmail(req.user.email);
  const pw = String(req.body.password || '');
  if (!u || u.id !== req.user.id || pw.length > 200 || !await checkPw(pw, u.pass))
    return res.status(403).json({ error: 'Incorrect password.' });
  await DB.remove(u.id);
  setSession(res, req, '', 0);
  res.json({ ok: true });
}));

app.get('/api/docs', auth, wrap(async (req, res) => res.json({ docs: await DB.docs(req.user.id) })));
app.put('/api/docs/:id', auth, wrap(async (req, res) => {
  const id = req.params.id; if (!/^[A-Za-z0-9_\-]{1,80}$/.test(id)) return res.status(400).json({ error: 'Bad id' });
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ error: 'Bad body' });
  if (Buffer.byteLength(JSON.stringify(req.body)) > 64000) return res.status(413).json({ error: 'Too large' });
  if (limited('w:' + req.user.id, 240, 60e3)) return res.status(429).json({ error: 'Saving too fast.' });
  if ((await DB.countDocs(req.user.id)) > 5000) return res.status(507).json({ error: 'Your library storage is full.' });
  await DB.put(req.user.id, id, req.body); res.json({ ok: true });
}));
app.delete('/api/docs/:id', auth, wrap(async (req, res) => { await DB.del(req.user.id, req.params.id); res.json({ ok: true }); }));

app.get('/api/search', wrap(async (req, res) => {
  if (!catalog.size()) await catalog.load();
  res.json(catalog.search(String(req.query.q || '').slice(0, 200), { lang: String(req.query.lang || 'en'), offset: Math.max(0, +req.query.offset || 0), limit: Math.min(60, +req.query.limit || 40) }));
}));
app.get('/api/book/:id', wrap(async (req, res) => { if (!/^\d{1,6}$/.test(req.params.id)) return res.status(400).json({ error: 'Bad id' }); if (!catalog.size()) await catalog.load(); const b = catalog.get(req.params.id); if (!b) return res.status(404).json({ error: 'Not in the catalog' }); res.json(b); }));
app.get('/api/text/:id', wrap(async (req, res) => {
  const id = req.params.id; if (!/^\d{1,6}$/.test(id)) return res.status(400).json({ error: 'Bad id' });
  if (limited('t:' + req.ip, 60, 600e3)) return res.status(429).json({ error: 'Too many books opened at once. Wait a minute.' });
  const v = await bookText(id); res.setHeader('Cache-Control', 'public, max-age=86400'); res.json(v);
}));

// ---------- AI librarian ----------
let CURATED_META = [];
try { const src = fs.readFileSync(path.join(PUB, 'data.js'), 'utf8'); const ctx = { window: {} }; new Function('window', src)(ctx.window); CURATED_META = ctx.window.IL_BOOKS || []; } catch (e) { console.warn('curated meta', e.message); }
const TOOLS = [
  { name: 'search_library', description: 'Search the curated shelves AND the full Project Gutenberg catalog (about 75,000 public-domain books). Returns book ids, titles, authors.', input_schema: { type: 'object', properties: { query: { type: 'string' }, lang: { type: 'string', description: 'ISO language code such as en or ru; default en' } }, required: ['query'] } },
  { name: 'list_sections', description: 'List the section titles of a book by its Gutenberg id.', input_schema: { type: 'object', properties: { bookId: { type: 'string' } }, required: ['bookId'] } },
  { name: 'read_section', description: 'Read 2500 words of one section of a book. part=0 is the start of the section.', input_schema: { type: 'object', properties: { bookId: { type: 'string' }, index: { type: 'integer' }, part: { type: 'integer' } }, required: ['bookId', 'index'] } },
  { name: 'open_book', description: 'Open a book in the reader for the person, optionally at a section index.', input_schema: { type: 'object', properties: { bookId: { type: 'string' }, index: { type: 'integer' } }, required: ['bookId'] } }
];
async function runTool(name, input, actions) {
  if (name === 'search_library') {
    const ql = String(input.query || '').toLowerCase(); const ws = ql.split(/\s+/).filter(Boolean);
    const cur = CURATED_META.filter(b => ws.every(w => (b.title + ' ' + b.author + ' ' + b.desc + ' ' + b.concepts.join(' ')).toLowerCase().includes(w))).slice(0, 6).map(b => ({ id: b.id, title: b.title, author: b.author, shelf: 'curated' }));
    if (!catalog.size()) await catalog.load();
    const all = catalog.search(input.query, { lang: input.lang || 'en', limit: 10 }).results.map(b => ({ id: b.id, title: b.title, author: b.author, subjects: b.subjects.slice(0, 3) }));
    return { curated: cur, catalog: all };
  }
  if (name === 'list_sections') { const d = await bookText(String(input.bookId)); return { sections: d.chapters.map((c, i) => ({ index: i, title: c.t })).slice(0, 300) }; }
  if (name === 'read_section') { const d = await bookText(String(input.bookId)); const c = d.chapters[input.index]; if (!c) return { error: 'No such section' }; const w = c.p.join('\n\n').split(/ +/); const k = (input.part || 0) * 2500; return { title: c.t, more: w.length > k + 2500, text: w.slice(k, k + 2500).join(' ') }; }
  if (name === 'open_book') { actions.push({ type: 'open', bookId: String(input.bookId), index: input.index ?? null }); return 'opened'; }
  return { error: 'unknown tool' };
}
// Word lookup for the reader: definitions + translation (Claude if a key is set, else a free public service).
app.get('/api/dict', wrap(async (req, res) => {
  if (limited('dict:' + req.ip, 240, 3600e3)) return res.status(429).json({ error: 'Too many lookups this hour. Try again a little later.' });
  const out = await dict.lookup({ word: req.query.w, ctx: String(req.query.ctx || '').slice(0, 600), from: String(req.query.from || 'en').slice(0, 5), to: String(req.query.to || 'ru').slice(0, 5),
    key: AI_KEY && process.env.DICT_AI !== 'off' ? AI_KEY : '', model: process.env.DICT_MODEL || 'claude-haiku-5-5' });
  if (out.error) return res.status(400).json(out);
  res.set('cache-control', 'private, max-age=86400').json({ ...out, languages: dict.LANGS });
}));
app.post('/api/librarian', auth, wrap(async (req, res) => {
  if (!AI_KEY) return res.status(503).json({ demo: true, error: 'AI is not configured on this server.' });
  if (limited('ai:' + req.user.id, 40, 3600e3)) return res.status(429).json({ error: 'The librarian has answered many questions this hour. Please wait a little.' });
  const msgs = (Array.isArray(req.body.messages) ? req.body.messages : []).slice(-12).filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length) return res.status(400).json({ error: 'Empty question' });
  const ctx = String(req.body.context || '').slice(0, 5000);
  const system = `You are the Librarian of the Infinite Library, a calm, erudite guide. Reply in the language the person writes in. Plain prose, no markdown headings or bullet symbols, under 220 words unless asked. When you mention a book that has a Gutenberg id, write only the token [[ID]] in place of its title (for example [[2600]]); the page renders it as the linked title. Use search_library to find books (the whole Project Gutenberg catalog is available), and read_section before summarising or quoting; never invent quotations. Curated shelves: ${CURATED_META.map(b => `[[${b.id}]] ${b.title} (${b.author})`).join('; ')}.\n\nCONTEXT: ${ctx || 'The person is not reading a book right now.'}`;
  const actions = []; let convo = msgs.slice();
  for (let round = 0; round < 6; round++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': AI_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: AI_MODEL, max_tokens: 1200, system, tools: TOOLS, messages: convo }) });
    const j = await r.json();
    if (!r.ok) { console.error('anthropic', r.status, j && j.error); return res.status(502).json({ error: 'The AI service returned an error (' + (j?.error?.type || r.status) + ').' }); }
    const uses = j.content.filter(c => c.type === 'tool_use');
    if (j.stop_reason !== 'tool_use' || !uses.length) return res.json({ text: j.content.filter(c => c.type === 'text').map(c => c.text).join('\n').trim(), actions });
    convo.push({ role: 'assistant', content: j.content });
    const results = [];
    for (const u of uses) { let out; try { out = await runTool(u.name, u.input || {}, actions); } catch (e) { out = { error: e.message }; } results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(out).slice(0, 20000) }); }
    convo.push({ role: 'user', content: results });
  }
  res.json({ text: 'I looked through the stacks but ran out of time. Please ask again, a little more specifically.', actions });
}));

// ---------- static ----------
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), { maxAge: '30d', immutable: true }));
app.use('/books', express.static(path.join(PUB, 'books'), { maxAge: '7d' }));
// 3D models are binary files that the CDN does not compress; brotli makes them 3-4x smaller with no change to the file.
const zlib = require('zlib');
const zcache = new Map();
const MODEL_TYPES = { glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream' };
const ASSETS = path.join(PUB, 'assets') + path.sep;
app.get(/^\/assets\/.+\.(glb|gltf|bin)$/i, (req, res, next) => {
  let f; try { f = path.join(PUB, decodeURIComponent(req.path)); } catch (_) { return next(); }
  if (!f.startsWith(ASSETS)) return next();
  const ae = String(req.headers['accept-encoding'] || ''), enc = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : null;
  if (!enc) return next();
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) return next();
    const key = f + '|' + enc + '|' + st.mtimeMs;
    let buf = zcache.get(key);
    if (!buf) {
      try { const raw = fs.readFileSync(f); buf = enc === 'br' ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }) : zlib.gzipSync(raw, { level: 9 }); }
      catch (_) { return next(); }
      zcache.set(key, buf);
    }
    res.setHeader('Content-Type', MODEL_TYPES[path.extname(f).slice(1).toLowerCase()]);
    res.setHeader('Content-Encoding', enc); res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=259200');
    res.send(buf);
  });
});
app.use(express.static(PUB, {
  maxAge: '5m',
  setHeaders(res, file) {
    const q = res.req && res.req.query;
    if (/index\.html$/.test(file)) res.setHeader('Cache-Control', 'no-cache'); // new versions show up right after a deploy
    else if (q && q.v) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // versioned scripts: the ?v= changes with each edit
    else if (/[\\/]assets[\\/]music[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=2592000');
    else if (/[\\/]assets[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=259200');
  }
}));
app.get('/healthz', (req, res) => res.send('ok'));

initDb().then(() => {
  app.listen(PORT, process.env.IL_TEST_OFFLINE === '1' ? '127.0.0.1' : undefined, () => console.log('Infinite Library on :' + PORT));
  if (process.env.IL_TEST_OFFLINE === '1') return;
  catalog.load();
  setTimeout(() => dict.warm(), 4000);
  setInterval(() => catalog.load(true), 7 * 864e5).unref();
}).catch(e => { console.error('startup failed', e); process.exit(1); });
