// Infinite Library — server: static app, reviewed editions, accounts, saved data, AI librarian.
'use strict';
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const catalog = require('./lib/catalog');
const dict = require('./lib/dict');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');

// ---------- database (Postgres, or memory when DATABASE_URL is missing in local dev) ----------
let pool = null;
let storage = 'memory', provider = null, deployment = null;
const neon = require('./lib/neon');
const schema = require('./lib/schema');
const stage = process.env.IL_NEON_STAGE || 'render';
const active = stage === 'active';
const frozen = stage === 'freeze' || stage === 'copy';
const POLICY = active ? '2026-12-15.neon' : '2026-12-15.3';
let offerTransfer = false;
let registration = false;
const mem = { nextId: 1, users: [], sessions: new Map(), docs: new Map() };
async function initDb() {
  if (!['render','freeze','copy','active'].includes(stage)) throw Error('Unknown migration stage');
  const url = active ? process.env.IL_NEON_URL : process.env.DATABASE_URL;
  if (!url) {
    if (process.env.RENDER || stage !== 'render') throw Error('Missing database');
    console.warn('No database: guest mode'); return;
  }
  const { Pool } = require('pg');
  const host = new URL(url).hostname;
  const local = ['localhost','127.0.0.1','[::1]'].includes(host);
  if (!active && /\.neon\.tech$/i.test(host)) throw Error('Use verified Neon activation');
  pool = new Pool({ ...(active ? neon.neonOptions(url) : { connectionString:url, ssl:local ? false : { rejectUnauthorized:false } }), max:5 });
  if (active) {
    const verified = await pool.query('SELECT 1 FROM public.il_verified_transfer WHERE version=$1', [neon.version]);
    if (!verified.rowCount) throw Error('Unverified target');
    registration = [undefined, 'enabled'].includes(process.env.IL_REGISTRATION);
  }
  if (!active) await pool.query(schema);
  if (!frozen) await pool.query('delete from sessions where expires < now()');
  if (!frozen) setInterval(() => q('delete from sessions where expires < now()').catch(() => console.warn('Session cleanup failed')), 3600e3).unref();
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
  const source = provider === 'Render' && deployment?.matchesBlueprint && storage === 'frankfurt';
  if (frozen && !source && !(local && process.env.IL_TEST_OFFLINE === '1' && stage === 'freeze')) throw Error('Unexpected source');
  offerTransfer = !frozen && !active && (source || (local && process.env.IL_TEST_OFFLINE === '1'));
  if (frozen) {
    neon.neonOptions(process.env.IL_NEON_URL);
    registration = false;
    if (stage === 'freeze') await neon.freeze(pool);
    if (stage === 'copy') await neon.migrate(pool, process.env.IL_NEON_URL, schema);
    console.log('Account writes paused');
  }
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
  registration = !frozen && matched && [undefined, 'enabled'].includes(process.env.IL_REGISTRATION);
  if (matched) { storage = 'frankfurt'; offerTransfer = !frozen; }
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
    return (await q('select u.id,u.email,u.name,u.created,u.consent_version,u.consent_at,u.neon_version,u.neon_at from sessions s join users u on u.id=s.user_id where s.token=$1 and s.expires>now()', [t])).rows[0] || null;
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
// Keeps at most max+1 timestamps per key, so a flood of requests cannot grow memory without bound.
function limited(key, max, windowMs) { const now = Date.now(); const b = buckets.get(key) || []; const recent = b.filter(t => now - t < windowMs); if (recent.length <= max) recent.push(now); buckets.set(key, recent); return recent.length > max; }

// Content-Security-Policy: the browser runs only this site's own scripts. Inline scripts in the HTML
// pages are allowed by their exact SHA-256 hash, computed at startup, so any injected script is blocked.
function inlineScriptHashes() {
  const hashes = new Set();
  for (const f of fs.readdirSync(PUB)) {
    if (!f.endsWith('.html')) continue;
    const html = fs.readFileSync(path.join(PUB, f), 'utf8');
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi))
      if (m[1].trim()) hashes.add(`'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  }
  return [...hashes].join(' ');
}
const CSP = [
  "default-src 'self'",
  `script-src 'self' ${inlineScriptHashes()}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests'
].join('; ');
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (!v.some(t => now - t < 3600e3)) buckets.delete(k); }, 600e3).unref();

// ---------- app ----------
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  // Overall cap per visitor, so scripts cannot hammer the API or the database.
  if (limited('api:' + req.ip, 600, 60e3)) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });
  if (!['GET', 'HEAD'].includes(req.method) && limited('apiw:' + req.ip, 120, 60e3)) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });
  if (!['GET', 'HEAD'].includes(req.method)) {
    if (frozen) return res.status(503).json({ error:'Account maintenance. Please retry later.' });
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

app.get('/api/config', (req, res) => res.json({ release: process.env.RENDER_GIT_COMMIT?.slice(0, 8), registration, storage, provider, deployment, policy: POLICY, maintenance: frozen, transferVersion: offerTransfer ? neon.version : null, transferAgreed: !!(req.user?.neon_version === neon.version && req.user.neon_at), tag: req.tag, ai: false, catalog: catalog.books.length, user: req.user ? { name: req.user.name, email: req.user.email } : null }));

app.post('/api/register', wrap(async (req, res) => {
  if (!registration) return res.status(403).json({ error: 'Registration is paused. Guest reading is available.' });
  if (req.body.policy !== POLICY || req.body.adult !== true || req.body.transfer !== true || req.body.terms !== true) return res.status(400).json({ error: 'Review the privacy notice and confirm your consent.' });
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
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 200), pw = String(req.body.password || '');
  // Per-account cap too: password guessing against one account from many IPs is slowed down.
  if (limited('login-acct:' + email, 10, 900e3)) return res.status(429).json({ error: 'Too many attempts. Wait a few minutes.' });
  const u = pw.length <= 200 ? await DB.userByEmail(email) : null;
  // an unknown email takes as long as a wrong password, so answers don't reveal who has an account
  const ok = u ? await checkPw(pw, u.pass).catch(() => false) : (await scrypt(pw.slice(0, 200), DUMMY_SALT), false);
  if (!ok) return res.status(401).json({ error: 'Email or password is incorrect.' });
  await signIn(req, res, u);
}));
app.post('/api/logout', wrap(async (req, res) => { const t = sessionToken(req); if (t) await DB.endSession(t); setSession(res, req, '', 0); res.json({ ok: true }); }));

app.put('/api/account/transfer', auth, wrap(async (req, res) => {
  if (!offerTransfer || req.body.version !== neon.version || typeof req.body.agree !== 'boolean')
    return res.status(400).json({ error: 'Reload the transfer notice.' });
  const result = await q('update users set neon_version=$1, neon_at=case when $1::text is null then null else now() end where id=$2 returning neon_at',
    [req.body.agree ? neon.version : null, req.user.id]);
  if (!result.rowCount) return res.status(401).json({error:'Session ended.'});
  res.json({ agreed: !!result.rows[0].neon_at });
}));

app.get('/api/account', auth, wrap(async (req, res) => {
  const { name, email, created, consent_version, consent_at } = req.user;
  res.json({ name, email, created, consent_version, consent_at, neon_version:req.user.neon_version, neon_at:req.user.neon_at, docs: await DB.docs(req.user.id) });
}));
app.delete('/api/account', auth, wrap(async (req, res) => {
  if (limited('delete:' + req.user.id, 5, 900e3)) return res.status(429).json({ error: 'Try again later.' });
  const u = await DB.userByEmail(req.user.email);
  const pw = String(req.body.password || '');
  if (!u || u.id !== req.user.id || pw.length > 200 || !await checkPw(pw, u.pass))
    return res.status(403).json({ error: 'Incorrect password.' });
  await DB.remove(u.id);
  setSession(res, req, '', 0);
  res.json({ ok: true, deletedAt: new Date().toISOString() });
}));

app.get('/api/docs', auth, wrap(async (req, res) => res.json({ docs: await DB.docs(req.user.id) })));
app.put('/api/docs/:id', auth, wrap(async (req, res) => {
  const id = req.params.id; if (!/^[A-Za-z0-9_\-]{1,80}$/.test(id)) return res.status(400).json({ error: 'Bad id' });
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(400).json({ error: 'Bad body' });
  if (Buffer.byteLength(JSON.stringify(req.body)) > 64000) return res.status(413).json({ error: 'Too large' });
  if (limited('w:' + req.user.id, 240, 60e3)) return res.status(429).json({ error: 'Saving too fast.' });
  if ((await DB.countDocs(req.user.id)) > 5000) return res.status(507).json({ error: 'Your library storage is full.' });
  await DB.put(req.user.id, id, req.body); res.json({ ok: true, changedAt: new Date().toISOString() });
}));
app.delete('/api/docs/:id', auth, wrap(async (req, res) => { if (!/^[A-Za-z0-9_\-]{1,80}$/.test(req.params.id)) return res.status(400).json({ error: 'Bad id' }); await DB.del(req.user.id, req.params.id); res.json({ ok: true, changedAt: new Date().toISOString() }); }));

app.get('/api/search', wrap(async (req, res) => {
  const field = ['all', 'title', 'author', 'subject'].includes(req.query.field) ? req.query.field : 'all';
  res.json(catalog.search(String(req.query.q || '').slice(0, 200), { lang: String(req.query.lang || 'en'), field, offset: Math.max(0, +req.query.offset || 0), limit: Math.min(60, +req.query.limit || 40) }));
}));
// Russian and Uzbek names travel with each book, so the catalog search box finds 'Достоевский' too.
const names = require('./lib/names');
const SHELF = catalog.books.map(b => ({ ...b, loc: (names.local(b.id, 'title') + ' ' + names.local(b.id, 'author')).trim() }));
app.get('/shelf.js', (req, res) => {
  res.set('Cache-Control', 'no-store').type('js').send('window.IL_BOOKS=' + JSON.stringify(SHELF) + ';');
});
app.get('/api/book/:id', (req, res) => {
  const b = catalog.get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Edition unavailable.' });
  res.json(b);
});
app.get(['/api/text/:id','/books/:id.json'], wrap(async (req, res) => {
  res.set('Cache-Control','private, no-store');
  const b = catalog.get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Edition unavailable.' });
  if (b.age === 18) {
    const user = await DB.session(sessionToken(req));
    if (!user?.consent_version) return res.status(403).json({ error: '18+ · Sign in with an adult account to read this edition.' });
  }
  res.type('json').send(catalog.text(b.id));
}));
app.get('/api/dict', (req, res) => {
  if (limited('dict:' + req.ip, 240, 3600e3)) return res.status(429).json({ error: 'Too many lookups.' });
  const result = dict.lookup(req.query.w);
  res.status(result.error ? 400 : 200).json(result);
});
app.post('/api/librarian', (req, res) => res.status(503).json({ demo:true, error:'Use the local reading guide.' }));

// ---------- static ----------
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three'), { maxAge: '30d', immutable: true }));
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
    if (/\.html$/.test(file)) res.setHeader('Cache-Control', 'no-cache'); // new versions show up right after a deploy
    else if (q && q.v) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // versioned scripts: the ?v= changes with each edit
    else if (/[\\/]assets[\\/]music[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=2592000');
    else if (/[\\/]assets[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=259200');
  }
}));
app.get('/healthz', (req, res) => res.send('ok'));

initDb().then(() => {
  app.listen(PORT, process.env.IL_TEST_OFFLINE === '1' ? '127.0.0.1' : undefined, () => console.log('Infinite Library on :' + PORT));
  if (process.env.IL_TEST_OFFLINE === '1') return;
  setTimeout(() => dict.warm(), 4000);
}).catch(e => { console.error('startup failed', e.code || e.name); process.exit(1); });
