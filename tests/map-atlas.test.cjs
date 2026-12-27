const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'..')
const html=fs.readFileSync(path.join(root,'karta/index.html'),'utf8')
const js=fs.readFileSync(path.join(root,'map.js'),'utf8')
test('карта без постоянно открытой карточки и общего счётчика; данные отмечены как демонстрационные',()=>{
 assert.match(html,/class="map-toolbar"/);assert.match(html,/id="spotlight"[^>]*hidden/);assert.match(html,/Демонстрационные данные/);assert.doesNotMatch(html,/id="total"|atlas-catalogue-title/)
})
test('при наведении появляется карточка, при нажатии остаётся открытой, комплект открывается отдельно',()=>{
 assert.match(js,/pin\.events\.add\('mouseenter'/);assert.match(js,/pin\.events\.add\('mouseleave'/);assert.match(js,/pin\.events\.add\('click', event => \{ event\.stopPropagation\(\); selectObject\(object\.id\) \}\)/);assert.match(js,/data-open-featured/);assert.match(js,/go\(featured\.id\)/);assert.match(js,/function hidePreview/)
})
test('все доступные образцы имеют PDF, HTML и страницы',()=>{
 const objects=[...js.matchAll(/id: '(p\d+)'[^\n]*?ready: ('all'|\d+)/g)]
 const docs=[...js.matchAll(/id: '([^']+)', group: '[^']+'[^\n]*?pages: (\d+)/g)]
 assert.equal(objects.length,8);assert.equal(docs.length,10)
 for(const [,id,ready] of [...objects,['','primer',"'all'"]]){
  const n=ready==="'all'"?docs.length:Number(ready)
  if(n) assert(fs.statSync(path.join(root,'assets','karta',id,'komplekt.pdf')).size>0)
  for(const [,doc,pages] of docs.slice(0,n)){
   const names=[`${doc}.pdf`,`${doc}.html`,`pages/${doc}.jpg`,...Array.from({length:Number(pages)},(_,i)=>`pages/${doc}-${i+1}.jpg`)]
   for(const name of names)assert(fs.statSync(path.join(root,'assets','karta',id,name)).size>0,`${id}/${name}`)
  }
 }
})
test('архитектурные карточки используют восемь фотографий-примеров вместо схем фасадов',()=>{
 assert.match(js,/function objectPhoto/);assert.doesNotMatch(js,/function buildingArt/)
 for(let i=1;i<=8;i++) assert(fs.statSync(path.join(root,'assets','karta','photos','p'+i+'.webp')).size>1000)
})

test('на карте маркеры без чисел, количество документов остаётся в карточке',()=>{
 assert.match(js,/<span class="pin-ring"><b aria-hidden="true"><svg class="pin-building"/)
 assert.doesNotMatch(js,/properties\.count/)
 assert.match(js,/Документы: '\+count\+' из '/)
})

test('настройки согласия в верхней панели, без выделенной полосы карты',()=>{
 const analytics=fs.readFileSync(path.join(root,'analytics.js'),'utf8')
 assert.match(analytics,/const footer = mapToolbar \|\|/)
 assert.match(analytics,/mapToolbar \? 'Приватность' : 'Настройки аналитики'/)
})

test('двухлистный реестр доступен на полных демонстрациях и детском саду',()=>{
 assert.match(js,/const docPageCount/)
 for(const id of ['p1','p2','p8','primer'])assert(fs.statSync(path.join(root,'assets','karta',id,'pages','registry-2.jpg')).size>0)
})
