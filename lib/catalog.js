// The full Project Gutenberg catalog, loaded from its CSV feed and searched in memory.
'use strict';
const fs = require('fs');
const path = require('path');

const FEED = 'https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv';
const CACHE = path.join(require('os').tmpdir(), 'pg_catalog.csv');
let BOOKS = [], byId = new Map(), loadedAt = 0, loading = null;

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function cleanAuthor(a) {
  // "Tolstoy, Leo, graf, 1828-1910; Maude, Louise [Translator]" -> "Leo Tolstoy"
  const first = (a || '').split(';')[0].replace(/\[.*?\]/g, '').replace(/,?\s*-?\d{3,4}\??-?\d{0,4}\??\s*(BCE|BC|CE)?/g, '').trim();
  const parts = first.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2) return (parts[1].replace(/\(.*?\)/g, '').trim() + ' ' + parts[0]).trim();
  return parts[0] || 'Unknown';
}
function ingest(text) {
  const rows = parseCSV(text); const head = rows.shift();
  const ix = k => head.indexOf(k);
  const I = { id: ix('Text#'), type: ix('Type'), issued: ix('Issued'), title: ix('Title'), lang: ix('Language'), authors: ix('Authors'), subjects: ix('Subjects'), shelves: ix('Bookshelves') };
  const out = [];
  for (const r of rows) {
    if (r[I.type] !== 'Text' || !r[I.id]) continue;
    const b = {
      id: String(r[I.id]).trim(), title: (r[I.title] || '').replace(/\s+/g, ' ').trim(), author: cleanAuthor(r[I.authors]), authors: r[I.authors] || '',
      lang: (r[I.lang] || '').trim(), subjects: r[I.subjects] || '', shelves: (r[I.shelves] || '').replace(/Category: /g, '')
    };
    b.hay = (b.title + ' ' + b.authors + ' ' + b.author + ' ' + b.subjects + ' ' + b.shelves).toLowerCase();
    b.tl = b.title.toLowerCase();
    out.push(b);
  }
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
    if (b.tl === phrase) s += 100; else if (b.tl.startsWith(phrase)) s += 60; else if (b.tl.includes(phrase)) s += 40;
    for (const t of terms) { if (b.tl.includes(t)) s += 8; if (b.author.toLowerCase().includes(t)) s += 6; }
    if (/\b(vol(ume)?|part|no\.)\s*\d/i.test(b.title)) s -= 3;
    s -= Math.log10(+b.id + 10) * 2; // older ebook numbers tend to be the well-known classics
    hits.push([s, b]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  return { total: hits.length, results: hits.slice(offset, offset + limit).map(([, b]) => pub(b)) };
}
function pub(b) { return { id: b.id, title: b.title, author: b.author, lang: b.lang, subjects: b.subjects.split(';').map(s => s.trim()).filter(Boolean).slice(0, 6), shelves: b.shelves.split(';').map(s => s.trim()).filter(Boolean).slice(0, 4) }; }
function get(id) { const b = byId.get(String(id)); return b ? pub(b) : null; }
module.exports = { load, search, get, size: () => BOOKS.length, loadedAt: () => loadedAt };
