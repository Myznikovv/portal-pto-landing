const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const root=path.join(__dirname,'..')
function fixture(){
 const source=fs.readFileSync(path.join(root,'map-address-search.js'),'utf8');const ctx={};vm.createContext(ctx);vm.runInContext(source,ctx)
 let requests=[],pins=[],centers=[],messages=[],busy=[],cleared=0, pending=[]
 const search=vm.runInContext('createAddressSearch',ctx)({geocode(query){requests.push(query);return new Promise((resolve,reject)=>pending.push({resolve,reject}))},show(result){pins.push(result);centers.push(result.at)},remove(){cleared++},status(message){messages.push(message)},busy(value){busy.push(value)}})
 return {search,requests,pins,centers,messages,busy,pending,get cleared(){return cleared}}
}
test('search submits a trimmed address; result shows only a temporary pin',async()=>{const f=fixture();const p=f.search.find('  Москва, Кремль  ');assert.deepEqual(f.requests,['Москва, Кремль']);f.pending[0].resolve({at:[55.75,37.62],title:'Московский Кремль'});await p;assert.deepEqual(f.centers,[[55.75,37.62]]);assert.equal(f.pins[0].title,'Московский Кремль');assert.equal(f.busy.at(-1),false)})
test('empty input never geocodes',async()=>{const f=fixture();await f.search.find('   ');assert.equal(f.requests.length,0);assert.match(f.messages.at(-1),/Введите/)})
test('clear cancels pending and removes only search pin',async()=>{const f=fixture();const p=f.search.find('Москва');f.search.clear();f.pending[0].resolve({at:[1,2],title:'Москва'});await p;assert.equal(f.pins.length,0);assert.ok(f.cleared);assert.equal(f.busy.at(-1),false)})
test('no result or provider unavailable is announced, with no marker',async()=>{const f=fixture();const a=f.search.find('Нет');f.pending[0].resolve(null);await a;assert.match(f.messages.at(-1),/не найден/);const b=f.search.find('Москва');f.pending[1].reject(new Error('403'));await b;assert.match(f.messages.at(-1),/недоступен/);assert.equal(f.pins.length,0)})
test('address search is accessible, form submits only explicitly, and map search stays isolated',()=>{const html=fs.readFileSync(path.join(root,'karta/index.html'),'utf8');const js=fs.readFileSync(path.join(root,'map.js'),'utf8');assert.match(html,/id="address-search"/);assert.match(html,/type="submit"[^>]*>Найти/);assert.match(html,/aria-live="polite"[^>]*id="address-status"|id="address-status"[^>]*aria-live="polite"/);assert.match(js,/ymaps\.geocode\(/);assert.match(js,/addressSearch\.clear\(\)/);assert.doesNotMatch(js,/analytics[^\n]*address|localStorage[^\n]*addressSearch/)})
