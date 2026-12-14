// The full Project Gutenberg catalog, loaded from its CSV feed and searched in memory.
'use strict';
const fs = require('fs');
const path = require('path');

const FEED = 'https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv';
const CACHE = path.join(require('os').tmpdir(), 'pg_catalog.csv');
let BOOKS = [], byId = new Map(), loadedAt = 0, loading = null;

// Streaming-style CSV reader: calls onRow(fields) per record without building one giant array.
function eachCSVRow(text, onRow) {
  const n = text.length; let i = 0;
  while (i < n) {
    const row = [];
    for (;;) {
      let f;
      if (text.charCodeAt(i) === 34) { // quoted field
        let j = i + 1, parts = null;
        for (;;) {
          const q = text.indexOf('"', j); if (q < 0) { j = n; break; }
          if (text.charCodeAt(q + 1) === 34) { (parts || (parts = [])).push(text.slice(j, q + 1)); j = q + 2; continue; }
          f = (parts ? parts.join('') : '') + text.slice(j, q); i = q + 1; break;
        }
        if (f === undefined) { f = text.slice(i + 1); i = n; }
      } else {
        let c = text.indexOf(',', i), nl = text.indexOf('\n', i); if (c < 0) c = n; if (nl < 0) nl = n;
        const e = Math.min(c, nl); f = text.slice(i, e); i = e;
      }
      row.push(f);
      const ch = text.charCodeAt(i);
      if (ch === 44) { i++; continue; }
      if (ch === 13) i++;
      if (text.charCodeAt(i) === 10) i++;
      break;
    }
    onRow(row);
  }
}
const flat = s => s ? JSON.parse(JSON.stringify(s)) : ''; // detach substrings from the 20 MB source text
function cleanAuthor(a) {
  // "Tolstoy, Leo, graf, 1828-1910; Maude, Louise [Translator]" -> "Leo Tolstoy"
  const first = (a || '').split(';')[0].replace(/\[.*?\]/g, '').replace(/,?\s*-?\d{3,4}\??-?\d{0,4}\??\s*(BCE|BC|CE)?/g, '').trim();
  const parts = first.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2) return (parts[1].replace(/\(.*?\)/g, '').trim() + ' ' + parts[0]).trim();
  return parts[0] || 'Unknown';
}
function ingest(text) {
  let head = null, I = null; const out = [];
  eachCSVRow(text, r => {
    if (!head) { head = r; const ix = k => head.indexOf(k); I = { id: ix('Text#'), type: ix('Type'), title: ix('Title'), lang: ix('Language'), authors: ix('Authors'), subjects: ix('Subjects'), shelves: ix('Bookshelves') }; return; }
    if (r[I.type] !== 'Text' || !r[I.id]) return;
    const title = flat((r[I.title] || '').replace(/\s+/g, ' ').trim()), authors = r[I.authors] || '';
    const subj = flat(((r[I.shelves] || '').replace(/Category: /g, '').slice(0, 160) + ' | ' + (r[I.subjects] || '')).slice(0, 420));
    const author = flat(cleanAuthor(authors));
    out.push({ id: flat(String(r[I.id]).trim()), title, author, lang: flat((r[I.lang] || '').trim()), subj, hay: flat((title + ' ' + authors.slice(0, 200) + ' ' + subj).toLowerCase()), tl: title.toLowerCase(), al: author.toLowerCase() });
  });
  BOOKS = out; byId = new Map(out.map(b => [b.id, b])); loadedAt = Date.now();
  console.log('catalog: ' + out.length + ' texts');
}
async function load(force) {
  if (loading) return loading;
  loading = (async () => {
    try {
      let text = null;
      if (!force && fs.existsSync(CACHE) && Date.now() - fs.statSync(CACHE).mtimeMs < 7 * 864e5) text = fs.readFileSync(CACHE, 'utf8');
      if (!text) {
        const r = await fetch(FEED, { headers: { 'User-Agent': 'InfiniteLibrary/1.0 (reading app)' } });
        if (!r.ok) throw new Error('catalog HTTP ' + r.status);
        text = await r.text(); try { fs.writeFileSync(CACHE, text); } catch (_) {}
      }
      ingest(text);
    } catch (e) { console.error('catalog load failed', e.message); }
    finally { loading = null; }
  })();
  return loading;
}
function search(q, { lang = 'en', limit = 40, offset = 0 } = {}) {
  const terms = (q || '').toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean);
  if (!terms.length) return { total: 0, results: [] };
  const phrase = terms.join(' ');
  const hits = [];
  for (const b of BOOKS) {
    if (lang && lang !== 'all' && !b.lang.split(/[;,\s]+/).includes(lang)) continue;
    let ok = true; for (const t of terms) if (!b.hay.includes(t)) { ok = false; break; }
    if (!ok) continue;
    let s = 0;
    const byAuthor = b.al.includes(phrase);
    if (!byAuthor) { if (b.tl === phrase) s += 100; else if (b.tl.startsWith(phrase)) s += 60; else if (b.tl.includes(phrase)) s += 40; }
    for (const t of terms) { const inA = b.al.includes(t); if (b.tl.includes(t) && !inA) s += 8; if (inA) s += 16; }
    if (/[a-z]/.test(b.al) && terms.every(t => b.al.includes(t))) s += 70; // the author's own works first
    if (/^index of the project gutenberg/.test(b.tl)) s -= 80;
    if (/\b(vol(ume)?|part|no\.)\s*\d/i.test(b.title)) s -= 3;
    s -= Math.log10(+b.id + 10) * 4; // older ebook numbers tend to be the well-known classics
    hits.push([s, b]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  return { total: hits.length, results: hits.slice(offset, offset + limit).map(([, b]) => pub(b)) };
}
function pub(b) { const [sh, su] = b.subj.split(' | '); const L = x => (x || '').split(';').map(s => s.trim()).filter(Boolean); return { id: b.id, title: b.title, author: b.author, lang: b.lang, subjects: L(su).slice(0, 6), shelves: L(sh).slice(0, 4) }; }
function get(id) { const b = byId.get(String(id)); return b ? pub(b) : null; }
module.exports = { load, search, get, size: () => BOOKS.length, loadedAt: () => loadedAt };
