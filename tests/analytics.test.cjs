const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const source = fs.readFileSync(path.join(__dirname,'../analytics.js'),'utf8')
function run(href, saved={}, disabled=false) {
  const values = new Map(Object.entries(saved)), requests=[], callbacks={}
  const storage = { getItem:k=>values.get(k)??null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) }
  const document = { readyState:'complete', querySelector:()=>null, getElementById:()=>null, addEventListener:(e,f)=>callbacks[e]=f, createElement:()=>({setAttribute(){},addEventListener(){}}), body:{appendChild(){}}, head:{appendChild:el=>requests.push(el.src)}}
  const window = {}
  vm.runInNewContext(disabled?source.replace(/const COUNTER_ID = \d+/,'const COUNTER_ID = null'):source,{URL, URLSearchParams, window, document, location:{href}, sessionStorage:storage, localStorage:storage})
  return {window,values,requests}
}
test('UTM: разрешён только известный whitelist, не произвольные параметры страницы',()=>{
  const {window,requests}=run('https://example.test/?utm_source=direct&utm_campaign=summer&phone=123&token=secret&utm_extra=bad')
  assert.deepEqual(JSON.parse(JSON.stringify(window.ptoAnalytics.getUtm())),{utm_source:'direct',utm_campaign:'summer'})
  assert.equal(requests.length,0)
})
test('без ID счётчика аналитика никогда не отправляет цели или сетевые события',()=>{
  const {window,requests}=run('https://example.test/',{},true)
  window.ptoAnalytics.goal('lead_success')
  assert.equal(requests.length,0)
})
test('маркетинговые поля ограничены по длине и не сохраняют телефон/email',()=>{
  const {window}=run('https://example.test/?utm_term=user%40mail.ru&utm_source='+ 'x'.repeat(300))
  const utm=JSON.parse(JSON.stringify(window.ptoAnalytics.getUtm()))
  assert.equal(utm.utm_term,undefined)
  assert.equal(utm.utm_source.length,100)
})


test('active counter no request without affirmative visitor opt-in',()=>{
  const {window,requests}=run('https://example.test/')
  window.ptoAnalytics.goal('lead_success')
  assert.equal(requests.length,0)
})
test('affirmative opt-in creates only whitelisted analytics events and safe URLs',()=>{
  const {window,requests}=run('https://example.test/?utm_source=test&phone=123&token=secret#contact',{'pto-analytics-choice-v1':'yes'})
  assert.deepEqual(requests,['https://mc.yandex.ru/metrika/tag.js?id=115854962'])
  window.ptoAnalytics.goal('lead_success');window.ptoAnalytics.goal('invalid-result')
  const rows=window.ym.a.map(a=>Array.from(a))
  assert.equal(rows[0][2].webvisor,false)
  assert.equal(rows[0][2].defer,true)
  assert.equal(rows[1][2],'https://example.test/?utm_source=test')
  assert.equal(JSON.stringify(rows[2]),JSON.stringify([115854962,'reachGoal','lead_success']))
  assert.equal(rows.length,3)
})
