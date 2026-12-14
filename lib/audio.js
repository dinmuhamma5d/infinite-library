// Finds a free LibriVox recording (public domain, read by volunteers) of a Project Gutenberg book.
// LibriVox records usually link their Gutenberg source, so the match is exact when possible;
// otherwise the title and the author's surname must both match.
const fs = require('fs');
const path = require('path');

const API = 'https://librivox.org/api/feed/audiobooks';
const mem = new Map(); // id -> { at, v }
const DAY = 86400e3;
let dir = null;

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9а-яё ]+/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
const shortTitle = t => String(t || '').split(/[;:\n]|\s[-—–]\s|,?\s+or,\s+/i)[0].replace(/\s+/g, ' ').trim();
const STOP = new Set(['on', 'of', 'in', 'by', 'and', 'or', 'to', 'for', 'with', 'from', 'at', 'version', 'unabridged', 'edition', 'vol', 'volume', 'book']);
const toks = s => norm(String(s || '').replace(/\([^)]*\)/g, ' ')).split(' ').filter(w => w && !STOP.has(w) && !/^\d+$/.test(w));
const LANGS = { en: 'English', fr: 'French', de: 'German', es: 'Spanish', it: 'Italian', ru: 'Russian', nl: 'Dutch', pt: 'Portuguese', fi: 'Finnish', la: 'Latin', pl: 'Polish', sv: 'Swedish', zh: 'Chinese', ja: 'Japanese', el: 'Greek', da: 'Danish', hu: 'Hungarian' };

async function query(params) {
  const u = API + '?' + new URLSearchParams({ format: 'json', extended: '1', limit: '25', ...params });
  const r = await fetch(u, { headers: { 'User-Agent': 'InfiniteLibrary/1.0 (reading app)' }, signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return []; // LibriVox answers 404 when nothing matches
  if (!r.ok) throw new Error('LibriVox ' + r.status);
  const j = await r.json(); return Array.isArray(j.books) ? j.books : [];
}

function pick(list, book) {
  const idRe = new RegExp('(etext|ebooks|files|epub|cache/epub)/' + book.id + '(\\D|$)');
  const exact = list.filter(b => idRe.test(b.url_text_source || ''));
  const t = norm(shortTitle(book.title)), sur = norm(String(book.author || '').split(/,|\s+/).filter(Boolean).pop());
  const lang = LANGS[book.lang] || null;
  const similar = list.filter(b => norm(shortTitle(b.title)) === t && (!sur || (b.authors || []).some(a => norm(a.last_name).includes(sur) || sur.includes(norm(a.last_name)))));
  const full = new Set(toks(book.title));
  const loose = exact.length || similar.length ? [] : list.filter(b => { const t2 = toks(b.title); return t2.length >= 2 && t2.every(w => full.has(w)) && (!sur || (b.authors || []).some(a => norm(a.last_name).includes(sur))); });
  const pool = (exact.length ? exact : similar.length ? similar : loose).filter(b => Array.isArray(b.sections) && b.sections.some(s => s.listen_url));
  if (!pool.length) return null;
  const score = b => (lang && b.language === lang ? 4 : 0) + (/dramatic|abridged|version \d/i.test(b.title) ? 0 : 2) + (b.sections.length > 1 ? 1 : 0);
  return pool.sort((a, b) => score(b) - score(a))[0];
}

function shape(b) {
  const readers = new Set();
  const sections = b.sections.filter(s => s.listen_url).map((s, i) => {
    const who = (s.readers || []).map(r => r.display_name).filter(Boolean); who.forEach(n => readers.add(n));
    return { n: +s.section_number || i + 1, title: String(s.title || 'Part ' + (i + 1)).trim(), url: String(s.listen_url).replace(/^http:/, 'https:'), secs: +s.playtime || 0, reader: who.join(', ') };
  }).sort((a, b) => a.n - b.n);
  return { found: true, lvId: b.id, title: b.title, language: b.language, total: b.totaltimesecs || sections.reduce((t, s) => t + s.secs, 0), readers: [...readers].slice(0, 6), more: Math.max(0, readers.size - 6), page: b.url_librivox, sections };
}

async function lookup(book, cacheDir) {
  if (cacheDir && !dir) { dir = cacheDir; }
  const hit = mem.get(book.id); if (hit && Date.now() - hit.at < (hit.v.found ? 7 : 1) * DAY) return hit.v;
  const f = dir && path.join(dir, 'audio-' + book.id + '.json');
  try { if (f && fs.existsSync(f)) { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (Date.now() - c.at < (c.v.found ? 30 : 3) * DAY) { mem.set(book.id, c); return c.v; } } } catch (_) {}
  const st = shortTitle(book.title), tries = [st];
  const noArt = st.replace(/^(the|a|an)\s+/i, ''); if (noArt !== st) tries.push(noArt); else tries.push('The ' + st);
  let best = null;
  for (const t of tries) { if (!t) continue; best = pick(await query({ title: '^' + t }), book); if (best) break; }
  if (!best && book.author) { // same author, matched by Gutenberg id or title
    const sur = String(book.author).split(/\s+/).filter(w => /^[A-Za-z'-]{2,}$/.test(w)).pop();
    if (sur) best = pick(await query({ author: '^' + sur, limit: '50' }), book);
  }
  const v = best ? shape(best) : { found: false };
  const rec = { at: Date.now(), v }; mem.set(book.id, rec);
  while (mem.size > 500) mem.delete(mem.keys().next().value);
  try { if (f) fs.writeFileSync(f, JSON.stringify(rec)); } catch (_) {}
  return v;
}

module.exports = { lookup, _shortTitle: shortTitle, _norm: norm };
