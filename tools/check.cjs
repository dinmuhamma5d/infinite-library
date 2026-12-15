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

// Check that every Blender groom region has a matching animated part.
const {readFileSync} = require('node:fs');
const model = file => readFileSync(require.resolve('../public/assets/models/tabby.'+file));
const glb = model('glb'), fur = model('fur');
const nodes = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).nodes;
const regions = new Set(['Face','EarL','EarR','Torso','Tail','Foreleg','Hindleg']);
let total = 0;
for (let p=0; p<fur.length;) {
  const len=fur[p], count=fur.readUInt32LE(p+1), name=fur.toString('utf8',p+5,p+5+len);
  assert(regions.delete(name) && nodes.some(o=>o.name===name), name);
  p+=5+len+16*count;
  assert(count>0 && p<=fur.length, name);
  total+=count;
}
assert.equal(regions.size,0);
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
console.log(total+' groom strands and both jump directions verified.');
