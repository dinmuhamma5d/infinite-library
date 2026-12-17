// Adds reviewed Project Gutenberg editions to the library.
// Usage: node tools/add-books.cjs [tools/new-books.json]
//
// Each entry in the list holds the editorial review (room, description, ideas, age rating).
// This script downloads the text and the catalog record from gutenberg.org, checks the
// public-domain rule used in Uzbekistan (life of the author + 70 years, counted from
// 1 January of the following year; translators count as authors of their translation;
// anonymous works: 50 years after publication), splits the text into chapters and writes
// data/books/<id>.json plus the entry in data/reviewed.json and the Russian/Uzbek names.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { split } = require('../lib/text');

const ROOT = path.join(__dirname, '..');
const listFile = path.resolve(process.argv[2] || path.join(__dirname, 'new-books.json'));
const today = new Date().toISOString().slice(0, 10);
const year = +today.slice(0, 4);
const ROOMS = ['science', 'cs', 'history', 'philosophy', 'literature', 'math', 'art'];

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(120000), redirect: 'follow' });
  if (!res.ok) throw Error(url + ' -> HTTP ' + res.status);
  return res.text();
}
// People listed in the catalog record: creators (authors) and marcrel:trl (translators).
function agents(rdf, tag) {
  const out = [];
  for (const m of rdf.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))) {
    const a = m[1];
    const name = a.match(/<pgterms:name>([^<]*)</)?.[1];
    if (!name) continue;
    const death = a.match(/<pgterms:deathdate[^>]*>(-?\d+)</)?.[1];
    out.push({ name, death: death == null ? null : +death });
  }
  return out;
}

(async () => {
  const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
  const reviewedFile = path.join(ROOT, 'data/reviewed.json');
  const reviewed = JSON.parse(fs.readFileSync(reviewedFile, 'utf8'));
  const added = [], skipped = [], names = [];
  for (const e of list) {
    const tag = `${e.id} ${e.title}`;
    try {
      if (!/^[1-9]\d{0,6}$/.test(e.id)) throw Error('bad id');
      if (reviewed.some(r => r.id === e.id)) { skipped.push(tag + ': already in the library'); continue; }
      if (!ROOMS.includes(e.room) || ![0, 7, 12, 16, 18].includes(e.age) || !e.desc || !e.review || !e.concepts?.length)
        throw Error('editorial review incomplete');
      const rdf = await get(`https://www.gutenberg.org/cache/epub/${e.id}/pg${e.id}.rdf`);
      const lang = rdf.match(/<dcterms:language>[\s\S]*?<rdf:value[^>]*>([a-z]{2})</)?.[1];
      if (lang !== 'en') throw Error('not an English edition (' + lang + ')');
      const authors = agents(rdf, 'dcterms:creator'), translators = agents(rdf, 'marcrel:trl');
      if (!authors.length) throw Error('no author in the catalog record');
      const people = [...authors, ...translators];
      const unknown = people.filter(p => p.death == null);
      if (unknown.length) throw Error('death year unknown for ' + unknown.map(p => p.name).join(', '));
      let death = Math.max(...people.map(p => p.death));
      // An anonymous translation is protected for 50 years after it was published.
      if (e.anonTranslation != null) {
        if (translators.length) throw Error('translator is named, anonTranslation does not apply');
        if (e.anonTranslation + 50 >= year) throw Error('anonymous translation too recent');
      }
      // Free from 1 January of the year after death + 70; same rule as lib/catalog.js.
      if (Math.max(death, e.year) + 70 >= year) throw Error(`still protected (died ${death})`);

      const raw = await get(`https://www.gutenberg.org/cache/epub/${e.id}/pg${e.id}.txt`);
      if (!/\*\*\* ?START OF/.test(raw)) throw Error('unexpected text file');
      const book = { id: e.id, ...split(raw) };
      if (book.chapters.length < 1 || book.words < 5000) throw Error('text too short after cleaning');
      const bytes = Buffer.from(JSON.stringify(book));
      fs.writeFileSync(path.join(ROOT, 'data/books', e.id + '.json'), bytes);
      const tr = translators.map(t => t.name).join('; ');
      reviewed.push({
        id: e.id, room: e.room, title: e.title, author: e.author, year: e.year, desc: e.desc,
        concepts: e.concepts, lang: 'en', age: e.age, death,
        review: e.review, checked: today, source: 'https://www.gutenberg.org/ebooks/' + e.id,
        sha256: createHash('sha256').update(bytes).digest('hex')
      });
      if (e.ru || e.ra) names.push([e.id, e.ru || '', e.ra || '']);
      added.push(`${tag}: ${book.total_chapters} chapters, ${book.words} words${tr ? ', tr. ' + tr : ''}`);
    } catch (err) { skipped.push(`${tag}: ${err.message}`); }
  }
  fs.writeFileSync(reviewedFile, JSON.stringify(reviewed, null, 2) + '\n');

  // Russian and Uzbek names for search, inserted into lib/names.js
  if (names.length) {
    const file = path.join(ROOT, 'lib/names.js');
    let src = fs.readFileSync(file, 'utf8');
    const lines = names.filter(([id]) => !new RegExp(`^\\s*${id}:`, 'm').test(src))
      .map(([id, t, a]) => `  ${id}: { title: ${JSON.stringify(t)}, author: ${JSON.stringify(a)} }`);
    if (lines.length) {
      src = src.replace(/\n};\n\/\/ Well-known authors/, `,\n${lines.join(',\n')}\n};\n// Well-known authors`);
      fs.writeFileSync(file, src);
    }
  }
  console.log('Added ' + added.length + ':\n  ' + added.join('\n  '));
  if (skipped.length) console.log('Skipped ' + skipped.length + ':\n  ' + skipped.join('\n  '));
})().catch(e => { console.error(e); process.exit(1); });
