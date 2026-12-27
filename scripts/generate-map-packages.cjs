const fs=require('fs/promises'),path=require('path'),assert=require('node:assert/strict');
const users=process.env.PTO_BACKEND_USERS; if(!users)throw new Error('Set PTO_BACKEND_USERS'); const mod=users+'/src/modules/documents-construction/id-package/';
process.env.TS_NODE_PROJECT=users+'/tsconfig.json';require(users+'/node_modules/ts-node/register/transpile-only');
const {assemblePackagePdf}=require(mod+'id-package.pdf.ts');
const {coverHtml,registryHtml,materialsHtml,labelHtml}=require(mod+'id-package.render.ts');
const {statementHtml}=require(mod+'id-package.statement.ts');
const {PDFDocument}=require(users+'/node_modules/pdf-lib');
const {chromium}=require(process.env.PTO_PLAYWRIGHT_MODULE || 'playwright');
const source=path.resolve(__dirname,'../assets/karta'),out=process.env.PTO_PACKAGE_OUTPUT; if(!out || !path.isAbsolute(out))throw new Error('Set PTO_PACKAGE_OUTPUT to an absolute staging directory');
const objs=[['p1','школа',1,3,true,true],['p2','детский сад',2,3,true,false],['p3','жилой дом',3,2,false,false],['p4','поликлиника',4,1,false,false],['p7','торговый центр',7,3,false,false],['p8','бизнес-центр',8,3,true,true],['primer','общественное здание',9,3,true,true]];
const names=['Крепление кабельных лотков к перекрытию','Прокладка кабеля в лотках и гофрированной трубе за подвесным потолком','Устройство штроб и установка подрозетников до отделки стен'];
const mats=[[{id:'tray',name:'Лоток перфорированный 200×50 мм'},{id:'anchor',name:'Крепления анкерные'}],[{id:'cable',name:'Кабель ВВГнг(А)-LS 3×2,5'},{id:'tube',name:'Труба гофрированная ПВХ'}],[{id:'box',name:'Коробки установочные (подрозетники)'},{id:'mix',name:'Смесь гипсовая монтажная'}]];
const docfile=(id,n)=>fs.readFile(path.join(source,id,n+'.pdf'));
const demo=html=>html.replace('</body>','<div style="position:fixed;bottom:0;left:0;right:0;text-align:center;color:#555;font-size:8pt">ДЕМОНСТРАЦИОННЫЙ ОБРАЗЕЦ · НЕ ДЛЯ ПОДПИСАНИЯ</div></body>');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
for(const [id,place,num,acts,scheme,full] of objs){
const dir=path.join(out,id);await fs.mkdir(dir,{recursive:true});
const p=await browser.newPage();await p.route('**/*',r=>r.abort());
const render=async(html)=>{await p.setContent(demo(html),{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);return Buffer.from(await p.pdf({format:'A4',preferCSSPageSize:true,printBackground:true}))};
const metadata={developer:'ООО «Пример-Застройщик»',generalContractor:'ООО «Пример-Монтаж»',contractor:'ООО «Пример-Монтаж»',executor:'ООО «Пример-Монтаж»',code:'ПР-01-ЭОМ',codeDescription:'Электромонтажные работы',workType:'Электромонтажные работы',volume:'1',copy:'1',city:'Примерск',year:'2026',objectName:id==='primer'?'«Пример» (общественное здание)':'«Пример '+num+'» ('+place+')',objectAddress:'г. Примерск, ул. Примерная, д. '+num,directorPosition:'Генеральный директор',directorName:''};
const settings={name:'Демонстрационный комплект',sectionIds:[],excludedActKeys:[],attachments:[],metadata};let body=[];
const entry=(id,title,kind,key=null,number='',org=metadata.executor)=>({id,title,actKey:key,kind,count:1,number,date:'',organization:org});
const add=async(id2,title,kind,n,key=null,number='',org)=>{body.push({entry:entry(id2,title,kind,key,number,org),buffer:await docfile(id,n)})};
if(full){await add('input','Журнал входного контроля','OTHER','input');await add('journal','Общий журнал работ','OTHER','journal');
const rows=[{kind:'group',title:'Электромонтажные работы. Демонстрационные объёмы'},...names.map((title,k)=>({kind:'work',title,code:'ДЕМО-'+(k+1),unit:k===2?'шт.':'м',rd:['24','120','12'][k],previous:'0',project:['24','120','12'][k],fact:['24','120','12'][k],accepted:['24','120','12'][k]}))];
body.push({entry:entry('statement','Ведомость подсчёта выполненных работ (демонстрационный пример)','STATEMENT'),buffer:await render(statementHtml(settings,rows))});}
for(let k=0;k<acts;k++){
const key='act-'+(k+1);const act={key,number:String(k+1),date:['2026-03-06','2026-03-18','2026-03-25'][k],sectionTitle:'ЭОМ',materials:mats[k]};
await add('aosr'+(k+1),'АОСР № '+(k+1)+'. '+names[k],'ACT','aosr'+(k+1),key,'№ '+(k+1));body[body.length-1].entry.date=act.date;
const cert=full&&k<2?{id:key+'-cert',kind:'CERTIFICATE',actKey:key,title:'Паспорт качества (демо)',number:k===0?'208':'114',date:'',organization:k===0?'ООО «Пример-Металл»':'ООО «Пример-Кабель»',productIds:[k===0?'tray':'cable']}:null;
const registry=ranges=>render(materialsHtml(act,settings,cert?[cert]:[],ranges));
body.push({entry:entry(key+'-materials','Реестр материалов и сертификатов к АОСР № '+(k+1),'MATERIALS',key),buffer:await registry([]),registry});
if(scheme)await add(key+'-scheme','Исполнительная схема ИС-1','SCHEME','scheme',key,'ИС-1');
if(cert)await add(cert.id,cert.title,'CERTIFICATE',k===0?'tray':'cable',key,cert.number,cert.organization);
if(full&&k===1)await add(key+'-insulation','Протокол измерения сопротивления изоляции','OTHER','insulation',key,'№ 1','ООО «Пример-Лаб»');
}
const front=[await render(coverHtml(settings,false)),await render(coverHtml(settings,true))];for(const f of front)assert.equal((await PDFDocument.load(f)).getPageCount(),1);
const result=await assemblePackagePdf({front,body,renderRegistry:ranges=>render(registryHtml(settings,ranges)),back:[await render(labelHtml(settings,true)),await render(labelHtml(settings,false))]});
await fs.writeFile(path.join(dir,'komplekt.pdf'),result.buffer);
await fs.writeFile(path.join(dir,'manifest.json'),JSON.stringify(result.manifest,null,2));const registry=demo(registryHtml(settings,result.manifest));
await fs.writeFile(path.join(dir,'registry.html'),registry);await fs.writeFile(path.join(dir,'registry.pdf'),await render(registryHtml(settings,result.manifest)));
console.log(id,'pages',(await PDFDocument.load(result.buffer)).getPageCount(),'registry',(await PDFDocument.load(await fs.readFile(path.join(dir,'registry.pdf')))).getPageCount());await p.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
