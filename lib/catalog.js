'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const reviewed = require('../data/reviewed.json');
const byId = new Map(), texts = new Map();
for (const row of reviewed) {
  const { id, age, death, checked, source, review, sha256, ...meta } = row;
  if (!/^[1-9]\d{0,6}$/.test(id) || byId.has(id) || ![0,7,12,16,18].includes(age) ||
      !Number.isInteger(death) || !Number.isInteger(meta.year) || meta.lang !== 'en' ||
      !/^\d{4}-\d\d-\d\d$/.test(checked) || !review || !source ||
      Math.max(death, meta.year) + 70 >= Number(checked.slice(0,4)) || checked > new Date().toISOString().slice(0,10))
    throw Error('Book review missing or incomplete: ' + id);
  const bytes = fs.readFileSync(path.join(__dirname, '../data/books', id + '.json'));
  if (createHash('sha256').update(bytes).digest('hex') !== sha256 || String(JSON.parse(bytes).id) !== id)
    throw Error('Book changed since review: ' + id);
  byId.set(id, { id, ...meta, age });
  texts.set(id, bytes);
}
const books = [...byId.values()];
// field narrows the match: 'title', 'author', 'subject' (description and themes) or 'all'
function search(query, { lang, offset, limit, field = 'all' }) {
  const words = query.toLowerCase().trim().split(/\s+/);
  const matches = books.filter(b => {
    const hay = (field === 'title' ? [b.title] : field === 'author' ? [b.author] : field === 'subject' ? [b.desc, ...b.concepts] : [b.title, b.author, b.desc, ...b.concepts]).join(' ').toLowerCase();
    return (lang === 'all' || b.lang === lang) && words.every(w => hay.includes(w));
  });
  return { total: matches.length, results: matches.slice(offset,offset + limit) };
}
module.exports = { books, search, get: id => byId.get(id), text: id => texts.get(id) };
