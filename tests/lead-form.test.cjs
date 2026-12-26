const { test } = require('node:test')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

// Запускаем обработчик реальной формы с подставным DOM и mock fetch.
// Ни один тест не обращается к production/MAX и не отправляет личные данные.
const source = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8')
const start = source.indexOf('// ── Форма\n')
const end = source.indexOf('// ── Изометрический объект', start)
assert.ok(start !== -1 && end > start, 'Раздел формы найден в main.js')
const settings = source.match(/^const LEAD_(?:ENDPOINT|EMAIL|CONSENT_VERSION) = .+$/gm)
assert.equal(settings?.length, 3)
const script = new vm.Script(`${settings.join('\n')}\n${source.slice(start, end)}`)
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8')
const fixture = { name: 'Тест без отправки', phone: '+70000000000', company: 'Демо', topic: 'Стать дилером', note: 'Локальная проверка', website: '' }

function mount({ data = fixture, consent = true, response = { ok: true, status: 200 }, reject = false, file = null } = {}) {
  const button = { disabled: true }
  const listeners = {}
  const analytics = []
  const calls = []
  const state = { reset: 0, prevented: 0 }
  let submit
  const elements = new Map()
  function element(selector) {
    if (!elements.has(selector)) {
      const flags = new Set()
      const classList = {
        add: value => flags.add(value),
        remove: value => flags.delete(value),
        contains: value => flags.has(value),
        toggle: (value, enabled) => enabled ? flags.add(value) : flags.delete(value),
      }
      elements.set(selector, { textContent: '', checked: consent, files: file ? [file] : [], classList, parentElement: { classList }, setAttribute() {}, removeAttribute() {} })
    }
    return elements.get(selector)
  }
  const form = {
    addEventListener(event, handler) { listeners[event] = handler; if (event === 'submit') submit = handler },
    querySelector(selector) { assert.equal(selector, 'button[type="submit"]'); return button },
    reset() { state.reset++ },
  }
  script.runInNewContext({
    $: selector => selector === '#form' ? form : element(selector),
    FormData: class { constructor(received) { if (received) assert.equal(received, form); this.map=new Map(received ? Object.entries(data) : []) } append(k,v) {this.map.set(k,v)} get(k){return this.map.get(k)} [Symbol.iterator](){return this.map[Symbol.iterator]()} },
    crypto: { randomUUID },
    AbortSignal, URL,
    window: { ptoAnalytics: { getUtm: () => ({utm_source:'test'}), goal: name => analytics.push(name) } },
    URLSearchParams,
    location: { href: 'https://myznikovv.github.io/portal-pto-landing/#s9' },
    fetch: async (url, options) => {
      calls.push({ url, options, disabledDuringFetch: button.disabled })
      if (reject) throw new Error('test network failure')
      return { json: async () => response.ok ? {ok:true,leadId:'test-lead'} : { message: 'Введите номер телефона полностью' }, ...response }
    },
  })
  return {
    state, button, calls, element, analytics, change: () => listeners.input?.({}),
    submit: () => submit({ preventDefault() { state.prevented++ } }),
  }
}

test('страница содержит все обязательные элементы обработчика', () => {
  for (const id of ['form', 'form-msg', 'f-name', 'f-phone', 'f-consent', 'e-name', 'e-phone', 'e-consent']) {
    assert.match(html, new RegExp(`id="${id}"`))
  }
  assert.match(html, /name="website"/)
  assert.match(html, /type="submit"/)
})

test('валидная заявка отправляется простым CORS-запросом, успех сбрасывает форму', async () => {
  const ui = mount()
  await ui.submit()
  assert.equal(ui.state.prevented, 1)
  assert.equal(ui.calls.length, 1)
  const [{ url, options, disabledDuringFetch }] = ui.calls
  assert.equal(url, 'https://82.146.32.241/api/v1/landing/leads')
  assert.equal(options.method, 'POST')
  assert.ok(options.body instanceof URLSearchParams, 'URLSearchParams задаёт safelisted content type без preflight')
  assert.equal(options.headers, undefined, 'не добавлять нестандартные заголовки, вызывающие preflight')
  const payload = Object.fromEntries(options.body)
  assert.match(payload.requestId, /^[0-9a-f-]{36}$/i)
  assert.equal(payload.consentVersion, '2026-12-26')
  assert.equal(payload.consent, 'true')
  assert.equal(payload.utm_source, 'test')
  assert.equal(payload.page, 'https://myznikovv.github.io/portal-pto-landing/')
  for (const [key,value] of Object.entries(fixture)) assert.equal(payload[key],value)
  assert.deepEqual(ui.analytics, ['lead_success'])
  assert.ok(disabledDuringFetch)
  assert.equal(ui.button.disabled, false)
  assert.equal(ui.state.reset, 1)
  assert.match(ui.element('#form-msg').textContent, /Заявка (?:отправлена|принята)/)
})

test('без имени запрос не уходит', async () => {
  const ui = mount({ data: { ...fixture, name: ' ' } })
  await ui.submit()
  assert.equal(ui.calls.length, 0)
  assert.equal(ui.element('#e-name').textContent, 'Укажите имя')
  assert.equal(ui.state.reset, 0)
})

test('короткий телефон не отправляется', async () => {
  const ui = mount({ data: { ...fixture, phone: '123' } })
  await ui.submit()
  assert.equal(ui.calls.length, 0)
  assert.match(ui.element('#e-phone').textContent, /номер/)
})

test('без согласия запрос не уходит', async () => {
  const ui = mount({ consent: false })
  await ui.submit()
  assert.equal(ui.calls.length, 0)
  assert.match(ui.element('#e-consent').textContent, /согласие/)
})

test('ошибка 400 показывает пояснение сервера и не очищает данные', async () => {
  const ui = mount({ response: { ok: false, status: 400 } })
  await ui.submit()
  assert.equal(ui.state.reset, 0)
  assert.equal(ui.button.disabled, false)
  assert.equal(ui.element('#form-msg').textContent, 'Введите номер телефона полностью')
  assert.ok(ui.element('#form-msg').classList.contains('is-error'))
})

test('ошибка MAX/502 сохраняет форму и показывает резервные контакты', async () => {
  const ui = mount({ response: { ok: false, status: 502 } })
  await ui.submit()
  assert.equal(ui.state.reset, 0)
  assert.equal(ui.button.disabled, false)
  assert.match(ui.element('#form-msg').textContent, /Не удалось отправить.*позвоните/i)
})

test('сбой сети сохраняет введённые данные, разблокирует кнопку, без ложного успеха', async () => {
  const ui = mount({ reject: true })
  await ui.submit()
  assert.equal(ui.state.reset, 0)
  assert.equal(ui.button.disabled, false)
  assert.match(ui.element('#form-msg').textContent, /Не удалось отправить/)
})

test('согласие оформлено отдельной ссылкой и запрос не использует GET без JS', () => {
  assert.match(html, /<form[^>]+method="post"/)
  assert.match(html, /href="consent\//)
  assert.match(html, /href="policy\//)
  assert.match(html, /<button[^>]+type="submit"[^>]+disabled/)
  assert.match(html, /type="file"[^>]+name="estimate"/)
})
test('повтор после сетевой ошибки сохраняет UUID до изменения данных', async () => {
  const ui = mount({reject:true})
  await ui.submit(); await ui.submit()
  assert.equal(ui.calls[0].options.body.get('requestId'),ui.calls[1].options.body.get('requestId'))
  ui.change(); await ui.submit()
  assert.notEqual(ui.calls[1].options.body.get('requestId'),ui.calls[2].options.body.get('requestId'))
})
test('большой или недопустимый файл не передаётся', async () => {
  for (const file of [{name:'big.pdf',size:5*1024*1024+1},{name:'bad.exe',size:1}]) {
    const ui=mount({file}); await ui.submit()
    assert.equal(ui.calls.length,0)
    assert.match(ui.element('#e-estimate').textContent,/файл|PDF|МБ/i)
  }
})
test('смета отправляется как multipart без дополнительных заголовков', async () => {
  const ui=mount({file:{name:'estimate.xlsx',size:100}})
  await ui.submit()
  assert.equal(ui.calls.length,1)
  assert.notEqual(ui.calls[0].options.body.constructor,URLSearchParams)
  assert.equal(ui.calls[0].options.body.get('estimate').name,'estimate.xlsx')
  assert.equal(ui.calls[0].options.headers,undefined)
  assert.equal(ui.state.reset,1)
})
