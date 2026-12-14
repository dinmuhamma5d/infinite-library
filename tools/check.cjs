const assert = require('node:assert/strict');
global.window = global;
require('../public/data.js');
const books = IL_BOOKS.filter(b => !b.online);
assert.equal(new Set(books.map(b => b.id)).size, books.length);
for (const b of books) {
  assert(IL_ROOMS.some(r => r.id === b.room), b.id);
  const text = require('../public/books/' + b.id + '.json');
  assert.equal(String(text.id), b.id);
  assert(text.chapters.length && text.chapters.some(c => c.p.length), b.title);
}
const models = require('../public/bindings.json');
for (const name of ['folio','distant','lantern','glow','caseWalnut','caseBrass','deskWalnut','deskBrass','deskHide','chairWalnut','chairBrass','chairHide','openCover','openPages','openGilt']) {
  const [vertices, indices] = models[name];
  assert(vertices.length && vertices.length % 8 === 0 && vertices.every(Number.isFinite), name);
  assert(indices.length && indices.length % 3 === 0, name);
  assert(indices.every(i => Number.isInteger(i) && i >= 0 && i < vertices.length / 8), name);
}
console.log(books.length + ' local books and 15 Blender meshes verified.');
