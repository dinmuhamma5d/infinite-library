// Read-only smoke tests. No credentials or live test accounts required.
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const editions = require('../data/reviewed.json');
const live = process.argv.includes('--live');
const origin = live ? 'https://infinite-library-a0xf.onrender.com' : 'http://127.0.0.1:4469';
let child;
async function check() {
  if (!live) {
    child = spawn(process.execPath,['server.js'],{
      cwd:require('node:path').resolve(__dirname,'..'),windowsHide:true,
      env:{...process.env, PORT:'4469', IL_TEST_OFFLINE:'1', DATABASE_URL:''},
      stdio:['ignore','pipe','inherit']
    });
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Server startup timeout')),15000);
      child.on('exit',()=>{clearTimeout(timer);reject(Error('Test server exited'));});
      child.stdout.on('data',buf=>{if(String(buf).includes('Infinite Library on')){clearTimeout(timer);resolve();}});
    });
  }
  async function get(url,expected=200) {
    const res=await fetch(origin+url,{signal:AbortSignal.timeout(75000)});
    assert.equal(res.status,expected,url);
    return res;
  }
  const config=await (await get('/api/config')).json();
  assert.equal(config.catalog,editions.length);
  assert.equal(config.ai,false);
  const results=await (await get('/api/search?lang=all&limit=60')).json();
  assert.deepEqual(results.results.map(b=>b.id),editions.map(b=>b.id).slice(0,60));
  for(const id of ['10','2800','72890','25447']) {
    for(const path of ['/api/text/'+id,'/api/book/'+id,'/books/'+id+'.json']) await get(path,404);
  }
  for(const book of editions){
    const res=await get('/api/text/'+book.id,book.age===18?403:200);
    assert.match(res.headers.get('cache-control'),/no-store/);
    if(book.age===18) await get('/books/'+book.id+'.json',403);
    else assert.equal(createHash('sha256').update(new Uint8Array(await res.arrayBuffer())).digest('hex'),book.sha256);
  }
  const def=await (await get('/api/dict?w=book')).json();
  assert.equal(def.source,'wiktionary');
  assert.match(await (await get('/legal.html')).text(),/id="report"/);
  assert.match(await (await get('/')).text(),/termsAgree/);
  console.log('PASS',origin,config.catalog,'editions, guest limits, withdrawn books, dictionary and terms');
}
check().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>child?.kill());
