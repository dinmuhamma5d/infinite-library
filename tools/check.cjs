const assert = require('node:assert/strict');
global.window = global;
require('../public/data.js');
const books = require('../lib/catalog').books;
assert(books.length);
assert.deepEqual(require('fs').readdirSync(require('path').join(__dirname,'../data/books')).sort(),books.map(b=>b.id+'.json').sort());
assert(!require('fs').existsSync(require('path').join(__dirname,'../public/books')));
assert.equal(new Set(books.map(b => b.id)).size, books.length);
for (const b of books) {
  assert(IL_ROOMS.some(r => r.id === b.room), b.id);
  const text = require('../data/books/' + b.id + '.json');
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

// Check the walk and both jump directions.
require('../public/rooms/cat.js');
const cat=makeCat(require('three'), {spots:{
  floor:{x:0,y:0,z:0,pose:'sleep',heading:0},
  shelf:{x:1,y:1,z:1,pose:'sit',heading:1,up:[1,0],down:[1,0]}
}});
let time=0;
for (const spot of ['shelf','floor']) {
  cat.goTo(spot);
  for(let i=0;i<180 && cat.state.mode==='walk';i++){
    const before=cat.state.pos;
    cat.tick(time+=1/60,1/60);
    assert(before.distanceTo(cat.state.pos)<.1);
  }
  assert.equal(cat.state.at,spot);
}
console.log('Cat routes verified.');

const collection=require('node:fs').readFileSync(require.resolve('../public/assets/models/curios.glb'));
const parts=JSON.parse(collection.toString('utf8',20,20+collection.readUInt32LE(12))).nodes;
for(const name of ['Atlas','Orbit','Vase','Blossom','Lantern','Alps','Shell'])
  assert(parts.some(p=>p.name===name && p.mesh!=null),name);
