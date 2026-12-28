const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const base='https://myznikovv.github.io/portal-pto-landing/',root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('sitemap содержит двенадцать уникальных индексируемых канонических страниц',()=>{
 const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
 assert.equal(urls.length,12);assert.equal(new Set(urls).size,12);
 const titles=new Set();
 for(const u of urls){const p=read(u.slice(base.length)+'index.html');assert.equal([...p.matchAll(/<h1(?:\s|>)/g)].length,1,u);assert(p.includes('<link rel="canonical" href="'+u+'">'));assert(!p.includes('content="noindex'));assert.match(p,/<meta name="description" content="[^"]+">/);let title=p.match(/<title>(.*?)<\/title>/)[1];assert(!titles.has(title));titles.add(title);for(const s of p.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))assert(JSON.parse(s[1]));}
});
test('demo карта не выдается за реальный каталог и SEO справочник ссылается на материалы',()=>{
 assert.match(read('karta/index.html'),/noindex, nofollow/);
 assert.match(read('index.html'),/href="materialy\/"/);
 for(const slug of ['ispolnitelnaya-posle-rabot','zakazchik-ne-prinimaet-aosr','zakazat-ispolnitelnye-shemy','stoimost-ispolnitelnoy-dokumentacii']){assert(read('materialy/index.html').includes('../'+slug+'/'));assert.match(read(slug+'/index.html'),/Короткий ответ/);assert.match(read(slug+'/index.html'),/Частые вопросы/);}
});

test("страница услуги ПТО доступна из сайта и ведёт к существующей форме",()=>{ const p=read("uslugi-pto/index.html");assert(read("index.html").includes('href="uslugi-pto/"'));assert(read("materialy/index.html").includes('href="../uslugi-pto/"'));assert(read("pto-na-autsorse/index.html").includes('href="../uslugi-pto/"'));assert.match(p,/href="..\/#s9"/);assert.match(p,/"@type": "Service"/);assert.match(p,/Демонстрационный реестр/);});

test("материал сдачи доступен из услуг, главной и каталога, с образцом и заявкой",()=>{const page=read("sdacha-ispolnitelnoy-dokumentacii/index.html");for(const path of ["index.html","materialy/index.html","uslugi-pto/index.html","ispolnitelnaya-posle-rabot/index.html"])assert(read(path).includes("sdacha-ispolnitelnoy-dokumentacii/"));assert.match(page,/Как передать комплект заказчику: 5 шагов/);assert.match(page,/href="..\/#s9"/);assert.match(page,/Демонстрационный комплект/)});
