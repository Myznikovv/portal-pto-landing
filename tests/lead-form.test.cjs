const { test } = require('node:test')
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
const settings = source.match(/^const LEAD_(?:ENDPOINT|EMAIL) = .+$/gm)
assert.equal(settings?.length, 2)
const script = new vm.Script(`${settings.join('\n')}\n${source.slice(start, end)}`)
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8')
const fixture = { name: 'Тест без отправки', phone: '+70000000000', company: 'Демо', topic: 'Стать дилером', note: 'Локальная проверка', website: '' }

function mount({ data = fixture, consent = true, response = { ok: true, status: 200 }, reject = false } = {}) {
  const button = { disabled: false }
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
      elements.set(selector, { textContent: '', checked: consent, classList, parentElement: { classList } })
    }
    return elements.get(selector)
  }
  const form = {
    addEventListener(event, handler) { assert.equal(event, 'submit'); submit = handler },
    querySelector(selector) { assert.equal(selector, 'button[type="submit"]'); return button },
    reset() { state.reset++ },
  }
  script.runInNewContext({
    $: selector => selector === '#form' ? form : element(selector),
    FormData: class { constructor(received) { assert.equal(received, form); return Object.entries(data) } },
    URLSearchParams,
    location: { href: 'https://myznikovv.github.io/portal-pto-landing/#s9' },
    fetch: async (url, options) => {
      calls.push({ url, options, disabledDuringFetch: button.disabled })
      if (reject) throw new Error('test network failure')
      return { json: async () => ({ message: 'Введите номер телефона полностью' }), ...response }
    },
  })
  return {
    state, button, calls, element,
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
  assert.deepEqual(Object.fromEntries(options.body), { ...fixture, page: 'https://myznikovv.github.io/portal-pto-landing/#s9' })
  assert.ok(disabledDuringFetch)
  assert.equal(ui.button.disabled, false)
  assert.equal(ui.state.reset, 1)
  assert.match(ui.element('#form-msg').textContent, /Заявка отправлена/)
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
  assert.match(ui.element('#form-msg').textContent, /Не удалось отправить.*Позвоните/)
})

test('сбой сети сохраняет введённые данные, разблокирует кнопку, без ложного успеха', async () => {
  const ui = mount({ reject: true })
  await ui.submit()
  assert.equal(ui.state.reset, 0)
  assert.equal(ui.button.disabled, false)
  assert.match(ui.element('#form-msg').textContent, /Не удалось отправить/)
})
