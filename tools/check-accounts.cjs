// Use only with the isolated local test server. No production credentials.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const describe = require('../lib/storage');
assert.equal(describe('dpg-test-a').storage, 'postgres');
assert.equal(describe('dpg-test-a', '*.frankfurt-postgres.render.com').storage, 'frankfurt');
assert.equal(describe('dpg-test-a.frankfurt-postgres.render.com.example').storage, 'postgres');
assert.equal(describe('other', null, 'frankfurt').storage, 'postgres');
assert.equal(describe('ep-test.eu-central-1.aws.neon.tech').storage, 'frankfurt');
assert.equal(describe('aws-0-ap-southeast-1.pooler.supabase.com').storage, 'singapore');
const binding = { matchesBlueprint: true, serviceCountry: 'DE' };
assert(describe.frankfurt('postgres', binding));
assert(!describe.frankfurt('postgres', null));
assert(!describe.frankfurt('postgres', {...binding, serviceCountry: null}));
assert(!describe.frankfurt('postgres', {...binding, matchesBlueprint: false}));
assert(!describe.frankfurt('oregon', binding));
assert(!describe.frankfurt('postgres', {...binding, serviceCountry: 'US'}));
const base = 'http://127.0.0.1:4452/api/';
async function request(endpoint, method = 'GET', body, session = {}, status = 200) {
  const res = await fetch(base + endpoint, {
    method, headers: { 'Content-Type': 'application/json', Cookie: session.cookie || '', 'X-Library-Session': session.tag || '' },
    body: body && JSON.stringify(body)
  });
  assert.equal(res.status, status, method + ' ' + endpoint);
  assert.match(res.headers.get('cache-control'), /no-store/);
  const data = await res.json();
  if (data.user) {
    const cookie = res.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly; SameSite=Lax/);
    return { cookie: cookie.split(';')[0], tag: data.tag };
  }
  return data;
}
async function check(restart) {
  const { policy, registration, storage } = await request('config');
  assert.equal(storage, 'postgres');
  assert(registration);
  const create = () => ({ email: randomUUID()+'@example.invalid', name: 'Test', password: randomUUID(), adult: true, transfer: true, terms: true, policy });
  const a = create(), b = create();
  await request('register','POST',{...a, adult:false}, {}, 400);
  await request('register','POST',{...a, policy:''}, {}, 400);
  await request('register','POST',{...a, transfer:false}, {}, 400);
  await request('register','POST',{...a, terms:false}, {}, 400);
  const one = await request('register','POST',a);
  await request('register','POST',a,{},409);
  const two = await request('register','POST',b);
  const choice = {version:'neon-de-1', agree:true};
  await request('account/transfer','PUT',choice,{},401);
  await request('account/transfer','PUT',{...choice,version:'other'},one,400);
  assert.equal((await request('account/transfer','PUT',choice,one)).agreed,true);
  assert.equal((await request('account','GET',null,one)).neon_version,choice.version);
  assert.equal((await request('account','GET',null,two)).neon_version,null);
  assert.equal((await request('account/transfer','PUT',{...choice,agree:false},one)).agreed,false);
  assert.equal((await request('account','GET',null,one)).neon_at,null);
  const adult = require('../data/reviewed.json').find(item=>item.age===18);
  if (adult) {
    const edition = await request('text/'+adult.id,'GET',null,one);
    assert.equal(String(edition.id),adult.id);
  }
  await request('login','POST',{...a, password:b.password},{},401);
  const items = {s_35:{type:'saved',bookId:'35'}, n_a:{type:'note',text:'first account'}, prefs:{theme:'dark'},room:{view:'front'},p_35:{ch:2,pi:3}};
  for (const [id,data] of Object.entries(items)) await request('docs/'+id,'PUT',data,one);
  await request('docs','GET',null,{},401);
  const changed = {...two,tag:one.tag};
  await request('docs/n_a','PUT',items.n_a,changed,401);
  await request('docs','GET',null,changed,401);
  assert.deepEqual((await request('docs','GET',null,two)).docs,[]);
  await request('docs/n_a','PUT',{text:'second account'},two);
  await request('docs/n_a','DELETE',{},two);
  await request('logout','POST',{},one);
  await request('docs','GET',null,one,401);
  if (restart) {
    await restart(false);
    await request('register','POST',create(),{},403);
  }
  const again = await request('login','POST',a);
  const profile = await request('account','GET',null,again);
  assert.equal(profile.email,a.email);
  assert.equal(profile.consent_version, policy);
  assert(profile.consent_at && !profile.pass && !profile.password);
  assert.deepEqual(Object.fromEntries(profile.docs.map(d=>[d.id,d.data])), items);
  const another = await request('login','POST',a);
  await request('account','DELETE',{password:b.password},again,403);
  const receipt = await request('account','DELETE',{password:a.password},again);
  assert(Number.isFinite(Date.parse(receipt.deletedAt)));
  await request('docs','GET',null,another,401);
  await request('login','POST',a,{},401);
  await request('account','DELETE',{password:b.password},two);
  console.log('PASS registration, sessions, isolation, persistence, consent, export and deletion');
}
module.exports = check;
if (require.main === module) check().catch(e=>{console.error(e); process.exitCode=1;});
