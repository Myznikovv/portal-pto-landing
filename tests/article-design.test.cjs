const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.join(__dirname,'..');
const pages=['akt-skrytyh-rabot-aosr','ispolnitelnaya-dokumentaciya-elektromontazh','ispolnitelnaya-posle-rabot','materialy','pto-na-autsorse','reestr-ispolnitelnoy-dokumentacii','sdacha-ispolnitelnoy-dokumentacii','stoimost-ispolnitelnoy-dokumentacii','uslugi-pto','zakazat-ispolnitelnye-shemy','zakazchik-ne-prinimaet-aosr'];
test('themed pages use an accessible native demo preview and real links',()=>{
for(const slug of pages){
 const page=fs.readFileSync(path.join(root,slug,'index.html'),'utf8');
 assert.match(page,/class="article article-redesign"/,slug);
 assert.match(page,/class="tech-hero"/,slug);
 assert.match(page,/class="tech-document"/,slug);
 assert.match(page,/class="tech-gallery"/,slug);
 assert.match(page,/href="..\/#s9"/,slug);
 assert.match(page,/Демонстрационный пример/,slug);
 for(const match of page.matchAll(/(?:src|href)="(\.\.\/assets\/karta\/p1\/[^"?]+)(?:\?[^"]*)?"/g)) assert(fs.existsSync(path.join(root,slug,match[1])),slug+': '+match[1]);
}
});
test('legal pages retain their original plain layout',()=>{for(const slug of ['policy','consent'])assert.doesNotMatch(fs.readFileSync(path.join(root,slug,'index.html'),'utf8'),/tech-hero/)});
