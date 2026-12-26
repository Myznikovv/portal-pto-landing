// Карта объектов. Все объекты, адреса и документы вымышлены.
// Настоящие точки: поменять x, y здания. Настоящий файл комплекта: добавить документу file: 'assets/karta/….pdf'.
const OBJECTS = [
  { id: 'school', name: 'Школа на 550 мест', place: 'Проектная улица, участок 1', x: 190, y: 190, w: 250, h: 110, shape: 'u', ready: 'all' },
  { id: 'kinder', name: 'Детский сад', place: 'Проектная улица, участок 4', x: 600, y: 180, w: 160, h: 100, shape: 'l', ready: 5 },
  { id: 'house', name: 'Жилой дом, корпус 1', place: 'Сметный переулок, участок 2', x: 640, y: 530, w: 220, h: 80, shape: 'bar', ready: 3 },
  { id: 'clinic', name: 'Поликлиника', place: 'Сметный переулок, участок 7', x: 1010, y: 450, w: 180, h: 110, shape: 'l', ready: 2 },
  { id: 'sport', name: 'Спортивный комплекс', place: 'Монтажный проезд, участок 3', x: 230, y: 520, w: 170, h: 100, shape: 'bar', ready: 0 },
  { id: 'boiler', name: 'Котельная', place: 'Монтажный проезд, участок 9', x: 985, y: 170, w: 110, h: 80, shape: 'bar', ready: 0 }
]
const DOCS = [
  { id: 'registry', group: 'Реестр', name: 'Реестр исполнительной документации' },
  { id: 'aosr1', group: 'Акты скрытых работ', name: 'АОСР № 1. Крепление кабельных лотков' },
  { id: 'aosr2', group: 'Акты скрытых работ', name: 'АОСР № 2. Кабель за подвесным потолком' },
  { id: 'aosr3', group: 'Акты скрытых работ', name: 'АОСР № 3. Штробы и подрозетники' },
  { id: 'scheme', group: 'Схемы', name: 'Исполнительная схема этажа' },
  { id: 'cable', group: 'Материалы', name: 'Сведения о качестве кабеля' },
  { id: 'tray', group: 'Материалы', name: 'Сведения о качестве лотка' },
  { id: 'input', group: 'Журналы и протоколы', name: 'Журнал входного контроля' },
  { id: 'insulation', group: 'Журналы и протоколы', name: 'Протокол измерения сопротивления изоляции' },
  { id: 'journal', group: 'Журналы и протоколы', name: 'Общий журнал работ' }
]

const $ = selector => document.querySelector(selector)
const readyCount = object => object.ready === 'all' ? DOCS.length : object.ready
const state = object => object.ready === 'all' ? { key: 'ready', badge: 'badge-ok', word: 'Комплект готов' }
  : object.ready ? { key: 'progress', badge: 'badge-warn', word: `Собирается: ${object.ready} из ${DOCS.length}` }
    : { key: 'none', badge: 'badge-none', word: 'Не начат' }

// ── Листы-образцы ──
const table = (head, rows) => `<table><thead><tr>${head.map(cell => `<th>${cell}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const signs = (...roles) => `<div class="signs">${roles.map(role => `<p>${role}: __________________ /________________/</p>`).join('')}</div>`
const aosr = (number, work, material, date) => object => `<h2>Акт освидетельствования скрытых работ № ${number}</h2>
  <p>Объект: ${object.name}, ${object.place}. Электромонтажные работы.</p>
  <p>Представители застройщика, подрядчика и проектировщика осмотрели работы, выполненные подрядчиком «Пример-Монтаж».</p>
  ${table(['Пункт', 'Содержание'], [['1. К освидетельствованию предъявлены', work], ['2. Выполнены по', 'рабочей документации ДЕМО-ЭОМ, лист ' + (number + 2)],
    ['3. Применены', material], ['4. Предъявлены документы', 'исполнительная схема, сведения о качестве материалов'], ['5. Даты работ', date], ['6. Разрешается', 'производство последующих работ']])}
  ${signs('Застройщик', 'Подрядчик', 'Проектировщик')}`
const quality = (product, rows) => () => `<h2>Сведения о качестве: ${product}</h2>
  <p>Изготовитель: «Пример-Завод». Партия ДЕМО-${rows.length}14.</p>
  ${table(['Показатель', 'Значение'], rows)}${signs('Отдел технического контроля')}`
const floorPlan = `<svg viewBox="0 0 600 300" role="img" aria-label="План этажа с кабельными трассами">
  <path class="wall" d="M20 20H580V280H20Z M20 130H230 M290 130H580 M200 20V130 M390 20V130 M300 190V280"/>
  <path class="cable" d="M40 170H560 M110 170V60 M295 170V60 M485 170V60 M160 170V250 M440 170V250"/>
  <g class="point"><circle cx="110" cy="60" r="8"/><circle cx="295" cy="60" r="8"/><circle cx="485" cy="60" r="8"/><circle cx="160" cy="250" r="8"/><circle cx="440" cy="250" r="8"/><rect x="28" y="156" width="20" height="28"/></g>
  <text class="label" x="30" y="205">ЩР-1</text><text class="label" x="250" y="162">лоток 200×50</text><text class="label" x="124" y="56">гр. 1</text><text class="label" x="309" y="56">гр. 2</text><text class="label" x="499" y="56">гр. 3</text></svg>`
const BODY = {
  registry: object => `<h2>Реестр исполнительной документации</h2><p>Объект: ${object.name}, ${object.place}.</p>
    ${table(['№', 'Документ'], DOCS.slice(1, readyCount(object)).map((doc, index) => [index + 1, doc.name]))}${signs('Сдал (подрядчик)', 'Принял (застройщик)')}`,
  aosr1: aosr(1, 'крепление кабельных лотков к перекрытию', 'лоток перфорированный 200×50, анкеры', '02.03 – 06.03.2026'),
  aosr2: aosr(2, 'прокладка кабеля в лотках и гофрированной трубе за подвесным потолком', 'кабель ВВГнг(А)-LS 3×2,5, труба гофрированная', '09.03 – 18.03.2026'),
  aosr3: aosr(3, 'устройство штроб и установка подрозетников до отделки стен', 'подрозетники, алебастровая смесь', '19.03 – 25.03.2026'),
  scheme: object => `<h2>Исполнительная схема. Кабельные трассы, 1 этаж</h2><p>Объект: ${object.name}. Отступлений от рабочей документации нет.</p>${floorPlan}${signs('Выполнил (подрядчик)', 'Проверил (технадзор)')}`,
  cable: quality('кабель ВВГнг(А)-LS 3×2,5', [['Число жил и сечение', '3 × 2,5 мм²'], ['Изоляция', 'ПВХ пониженной пожароопасности'], ['Длина в партии', '1 200 м'], ['Результат проверки', 'соответствует']]),
  tray: quality('лоток перфорированный 200×50', [['Материал', 'оцинкованная сталь'], ['Длина секции', '3 000 мм'], ['Секций в партии', '64'], ['Результат проверки', 'соответствует']]),
  input: object => `<h2>Журнал входного контроля материалов</h2><p>Объект: ${object.name}.</p>
    ${table(['Дата', 'Материал', 'Количество', 'Результат'], [['27.02.2026', 'Лоток 200×50', '64 шт.', 'принят'], ['05.03.2026', 'Кабель ВВГнг(А)-LS 3×2,5', '1 200 м', 'принят'], ['16.03.2026', 'Подрозетники', '180 шт.', 'принят']])}${signs('Ответственный за входной контроль')}`,
  insulation: object => `<h2>Протокол измерения сопротивления изоляции</h2><p>Объект: ${object.name}. Щит ЩР-1.</p>
    ${table(['Группа', 'Кабель', 'Сопротивление', 'Результат'], [['гр. 1', 'ВВГнг(А)-LS 3×2,5', 'более 100 МОм', 'годен'], ['гр. 2', 'ВВГнг(А)-LS 3×2,5', 'более 100 МОм', 'годен'], ['гр. 3', 'ВВГнг(А)-LS 3×2,5', 'более 100 МОм', 'годен']])}${signs('Измерения выполнил', 'Протокол проверил')}`,
  journal: object => `<h2>Общий журнал работ</h2><p>Объект: ${object.name}, ${object.place}.</p>
    ${table(['Дата', 'Работы'], [['02.03.2026', 'Разметка трасс, крепление лотков'], ['09.03.2026', 'Прокладка кабеля за подвесным потолком'], ['19.03.2026', 'Штробление стен, установка подрозетников'], ['30.03.2026', 'Подключение щита ЩР-1, измерения']])}${signs('Производитель работ')}`
}
const sheetHtml = (object, doc) => `<article class="doc">${BODY[doc.id](object)}
  <div class="titleblock"><div class="k">Объект</div><div>${object.name}</div><div class="k">Комплект</div><div>ДЕМО-ЭОМ</div><div class="k">Образец, не является документом</div><div>демо</div></div></article>`

// ── Карта ──
const outline = ({ w, h, shape }) => shape === 'u' ? `M0 0H${w}V${h}H${w * 0.72}V${h * 0.45}H${w * 0.28}V${h}H0Z`
  : shape === 'l' ? `M0 0H${w}V${h * 0.55}H${w * 0.5}V${h}H0Z` : `M0 0H${w}V${h}H0Z`
const svg = $('#map')
$('#objects').innerHTML = OBJECTS.map(object => {
  const { x, y, w, h } = object, current = state(object)
  const plate = Math.max(object.name.length * 9.4, current.word.length * 7) + 20
  return `<g class="obj is-${current.key}" data-id="${object.id}" tabindex="0" role="button" aria-label="${object.name}. ${current.word}" transform="translate(${x - w / 2} ${y - h / 2})">
    <path class="axes" d="M-24 ${h / 2}H${w + 24} M${w / 2} -24V${h + 24}"/>
    <path class="body" d="${outline(object)}"/><path class="shade" d="${outline(object)}"/>
    <path class="pole" d="M14 6V-44"/><path class="flag" d="M15 -44H44L36 -35 44 -26H15Z"/>
    <rect class="plate" x="${(w - plate) / 2}" y="${h + 10}" width="${plate}" height="42" rx="4"/>
    <text class="name" x="${w / 2}" y="${h + 29}" text-anchor="middle">${object.name}</text>
    <text class="state" x="${w / 2}" y="${h + 45}" text-anchor="middle">${current.word}</text></g>`
}).join('')

const HOME = [0, 0, 1200, 800]
let view = [...HOME], frame = 0
const apply = () => svg.setAttribute('viewBox', view.join(' '))
function moveTo(target) {
  cancelAnimationFrame(frame)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { view = target; return apply() }
  const from = [...view], started = performance.now()
  const step = now => {
    const t = Math.min(1, (now - started) / 500), eased = 1 - (1 - t) ** 3
    view = from.map((value, index) => value + (target[index] - value) * eased)
    apply()
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}
const zoom = factor => {
  const width = Math.min(1800, Math.max(360, view[2] * factor)), height = width * view[3] / view[2]
  moveTo([view[0] + (view[2] - width) / 2, view[1] + (view[3] - height) / 2, width, height])
}

// ── Панель ──
const panel = $('#panel')
let selected = null
const row = (attribute, label, badge = '', extra = '') => `<li><button type="button" class="map-row" ${attribute} ${extra}><span>${label}</span>${badge}</button></li>`
function render() {
  document.querySelectorAll('.obj').forEach(node => node.classList.toggle('is-selected', node.dataset.id === selected?.id))
  if (!selected) {
    const done = OBJECTS.filter(object => object.ready === 'all').length
    panel.innerHTML = `<h1>Карта объектов</h1><p>Выберите здание на плане или в списке, чтобы открыть его документы.</p>
      <p class="map-sum">Объектов: ${OBJECTS.length}. Комплект готов: ${done}.</p>
      <ul class="map-list">${OBJECTS.map(object => row(`data-open="${object.id}"`, object.name, `<span class="badge ${state(object).badge}">${state(object).word}</span>`)).join('')}</ul>`
    return
  }
  const groups = [...new Set(DOCS.map(doc => doc.group))]
  panel.innerHTML = `<button type="button" class="btn btn-ghost map-back" data-back>Все объекты</button>
    <h1>${selected.name}</h1><p class="map-sum">${selected.place}. Электромонтажные работы.</p>
    <p><span class="badge ${state(selected).badge}">${state(selected).word}</span></p>
    ${groups.map(group => `<h2 class="map-group">${group}</h2><ul class="map-list">${DOCS.map((doc, index) => doc.group !== group ? ''
      : index < readyCount(selected) ? row(`data-doc="${doc.id}"`, doc.name) : row('', doc.name, '<span class="badge badge-none">нет</span>', 'disabled')).join('')}</ul>`).join('')}`
}
function select(id) {
  selected = OBJECTS.find(object => object.id === id) ?? null
  render()
  panel.scrollTop = 0
  moveTo(selected ? [selected.x - 420, selected.y - 280, 840, 560] : [...HOME])
}

const viewer = $('#viewer')
function openDoc(id) {
  const doc = DOCS.find(item => item.id === id)
  if (doc.file) return window.open('../' + doc.file, '_blank', 'noopener')
  $('#viewer-body').innerHTML = sheetHtml(selected, doc)
  viewer.showModal()
}
panel.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.dataset.open) select(button.dataset.open)
  else if (button.dataset.doc) openDoc(button.dataset.doc)
  else if ('back' in button.dataset) select(null)
})
$('#close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close() })
$('#print').addEventListener('click', () => { $('#print-root').innerHTML = $('#viewer-body').innerHTML; window.print() })

// Перетаскивание плана; щелчок по зданию — только если план не тащили
let drag = null, dragged = false
svg.addEventListener('pointerdown', event => { drag = { x: event.clientX, y: event.clientY }; dragged = false })
window.addEventListener('pointermove', event => {
  if (!drag) return
  const dx = event.clientX - drag.x, dy = event.clientY - drag.y
  if (!dragged && Math.hypot(dx, dy) < 5) return
  dragged = true
  cancelAnimationFrame(frame)
  svg.classList.add('is-dragging')
  const scale = Math.max(view[2] / svg.clientWidth, view[3] / svg.clientHeight)
  view = [view[0] - dx * scale, view[1] - dy * scale, view[2], view[3]]
  drag = { x: event.clientX, y: event.clientY }
  apply()
})
window.addEventListener('pointerup', () => { drag = null; svg.classList.remove('is-dragging') })
svg.addEventListener('click', event => { const object = event.target.closest('.obj'); if (object && !dragged) select(object.dataset.id) })
svg.addEventListener('keydown', event => {
  const object = event.target.closest('.obj')
  if (object && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); select(object.dataset.id) }
})
svg.addEventListener('wheel', event => { event.preventDefault(); zoom(event.deltaY > 0 ? 1.12 : 0.89) }, { passive: false })
document.querySelectorAll('[data-zoom]').forEach(button => button.addEventListener('click', () =>
  button.dataset.zoom === 'all' ? select(null) : zoom(button.dataset.zoom === 'in' ? 0.75 : 1.33)))
render()
