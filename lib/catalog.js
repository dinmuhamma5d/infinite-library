'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const reviewed = require('../data/reviewed.json');
const byId = new Map(), texts = new Map(); // id -> file path; texts are read from disk when opened, so memory stays small
for (const row of reviewed) {
  const { id, age, death, checked, source, review, sha256, ...meta } = row;
  if (!/^[1-9]\d{0,6}$/.test(id) || byId.has(id) || ![0,7,12,16,18].includes(age) ||
      !Number.isInteger(death) || !Number.isInteger(meta.year) || meta.lang !== 'en' ||
      !/^\d{4}-\d\d-\d\d$/.test(checked) || !review || !source ||
      Math.max(death, meta.year) + 70 >= Number(checked.slice(0,4)) || checked > new Date().toISOString().slice(0,10))
    throw Error('Book review missing or incomplete: ' + id);
  const file = path.join(__dirname, '../data/books', id + '.json');
  const bytes = fs.readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== sha256 || String(JSON.parse(bytes).id) !== id)
    throw Error('Book changed since review: ' + id);
  byId.set(id, { id, ...meta, age });
  texts.set(id, file);
}
const books = [...byId.values()];
const names = require('./names');
// field narrows the match: 'title', 'author', 'subject' (description and themes) or 'all'
// Russian and Uzbek titles and author names count too, and Cyrillic words are also tried in Latin letters.
function search(query, { lang, offset, limit, field = 'all' }) {
  const words = names.norm(query).trim().split(/\s+/);
  const en = names.englishAuthor(query);
  const matches = books.filter(b => {
    const title = [b.title, names.local(b.id, 'title')], author = [b.author, names.local(b.id, 'author')];
    const hay = names.norm((field === 'title' ? title : field === 'author' ? author : field === 'subject' ? [b.desc, ...b.concepts] : [...title, ...author, b.desc, ...b.concepts]).join(' '));
    const hit = w => hay.includes(w) || hay.includes(names.translit(w));
    return (lang === 'all' || b.lang === lang) && (words.every(hit) || (!!en && field !== 'title' && field !== 'subject' && hay.includes(en.toLowerCase())));
  });
  return { total: matches.length, results: matches.slice(offset,offset + limit), ...(en ? { author: en } : {}) };
}
module.exports = { books, search, get: id => byId.get(id), text: id => texts.has(id) ? fs.readFileSync(texts.get(id)) : undefined };
