// Карта объектов. Все объекты и документы вымышлены.
// Постоянный объект: строка в OBJECTS с координатами [широта, долгота]. Настоящий файл комплекта: добавить документу file: 'assets/karta/….pdf'.
// Метки, поставленные кнопкой «Поставить объект», хранятся только в этом браузере.
const OBJECTS = [
  { id: 'school', name: 'Школа на 550 мест', place: 'Москва, северо-запад', at: [55.826, 37.425], ready: 'all' },
  { id: 'kinder', name: 'Детский сад', place: 'Мытищи', at: [55.915, 37.755], ready: 5 },
  { id: 'house', name: 'Жилой дом, корпус 1', place: 'Балашиха', at: [55.797, 37.945], ready: 3 },
  { id: 'clinic', name: 'Поликлиника', place: 'Подольск', at: [55.428, 37.548], ready: 2 },
  { id: 'sport', name: 'Спортивный комплекс', place: 'Одинцово', at: [55.676, 37.280], ready: 0 },
  { id: 'boiler', name: 'Котельная', place: 'Химки', at: [55.892, 37.410], ready: 0 },
  { id: 'samara', name: 'Торговый центр', place: 'Самара', at: [53.212, 50.178], ready: 4 },
  { id: 'spb', name: 'Бизнес-центр', place: 'Санкт-Петербург', at: [59.931, 30.335], ready: 'all' }
]
// Виды карты: [центр, масштаб]
const MOSCOW = [[55.68, 37.62], 9], RUSSIA = [[60, 75], 3]
// Ключ Яндекс Карт (developer.tech.yandex.ru, «JavaScript API и HTTP Геокодер»), ограничить доменом сайта.
// Без ключа показывается виджет Яндекс Карт: объекты выбираются в списке, свои метки ставить нельзя.
const YANDEX_KEY = ''
const STORE = 'pto-map-objects'
const own = (() => { try { return JSON.parse(localStorage.getItem(STORE)) ?? [] } catch { return [] } })()
const all = () => [...OBJECTS, ...own]
const esc = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)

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
const panel = $('#panel')
const viewer = $('#viewer')
let selected = null, placing = false, draft = null
let map = null
const pins = new Map()

// Цвета меток: виджет понимает свои коды, JS API — свои названия пресетов
const COLORS = { ready: ['dgn', 'darkGreen'], progress: ['or', 'darkOrange'], none: ['gr', 'gray'] }
const preset = (object, active) => `islands#${active ? 'blue' : COLORS[state(object).key][1]}DotIconWithCaption`
function widget([lat, lon], zoom) {
  const points = all().map(object => `${object.at[1]},${object.at[0]},pm2${COLORS[state(object).key][0]}m`).join('~')
  const src = `https://yandex.ru/map-widget/v1/?ll=${lon}%2C${lat}&z=${zoom}&pt=${points}`
  $('#map').innerHTML = `<iframe title="Яндекс Карты: объекты" src="${src}" allowfullscreen></iframe>`
}
const show = ([center, zoom]) => map ? map.setCenter(center, zoom, { duration: 300 }) : widget(center, zoom)

function addPin(object) {
  if (!map) return
  const pin = new ymaps.Placemark(object.at, { iconCaption: esc(object.name), hintContent: esc(`${object.name}. ${state(object).word}`) }, { preset: preset(object) })
  pin.events.add('click', () => select(object.id))
  map.geoObjects.add(pin)
  pins.set(object.id, pin)
}
function setPlacing(value) { placing = value; $('#map').classList.toggle('is-placing', value); map?.cursors.push(value ? 'crosshair' : 'grab') }

const loadYandex = () => new Promise((resolve, reject) => {
  if (window.ymaps) return ymaps.ready(resolve)
  if (!YANDEX_KEY) return reject()
  const script = document.createElement('script')
  script.src = `https://api-maps.yandex.ru/2.1/?apikey=${YANDEX_KEY}&lang=ru_RU`
  script.onload = () => ymaps.ready(resolve)
  script.onerror = reject
  document.head.append(script)
})
function startMap() {
  $('#map').innerHTML = ''
  map = new ymaps.Map('map', { center: MOSCOW[0], zoom: MOSCOW[1], controls: ['zoomControl'] })
  map.events.add('click', event => { if (!placing) return; draft = event.get('coords'); setPlacing(false); render() })
  all().forEach(addPin)
  if (selected) show([selected.at, 13])
  render()
}

// ── Панель ──
const row = (attribute, label, badge = '', extra = '') => `<li><button type="button" class="map-row" ${attribute} ${extra}><span>${label}</span>${badge}</button></li>`
const badge = object => `<span class="badge ${state(object).badge}">${state(object).word}</span>`
function render() {
  pins.forEach((pin, id) => pin.options.set('preset', preset(all().find(object => object.id === id), id === selected?.id)))
  if (draft) {
    panel.innerHTML = `<h1>Новый объект</h1><form class="map-form" id="add">
      <label>Название<input name="name" required maxlength="60" autocomplete="off"></label>
      <label>Адрес или город<input name="place" maxlength="80" autocomplete="off"></label>
      <label>Комплект<select name="ready"><option value="all">Готов</option><option value="5">Собирается</option><option value="0">Не начат</option></select></label>
      <button class="btn btn-cta">Сохранить объект</button><button type="button" class="btn btn-ghost" data-cancel>Отмена</button></form>`
    return panel.querySelector('input').focus()
  }
  if (!selected) {
    const done = all().filter(object => object.ready === 'all').length
    panel.innerHTML = `<h1>Карта объектов</h1><p>${placing ? 'Щёлкните по месту на карте, где стоит объект.' : map ? 'Выберите метку на карте или объект в списке, чтобы открыть документы.' : 'Выберите объект в списке, чтобы открыть документы.'}</p>
      <p class="map-sum">Объектов: ${all().length}. Комплект готов: ${done}.</p>
      <ul class="map-list">${all().map(object => row(`data-open="${object.id}"`, esc(object.name), badge(object))).join('')}</ul>
      ${map ? `<button type="button" class="btn btn-ghost map-add" ${placing ? 'data-cancel>Отмена' : 'data-place>Поставить объект на карту'}</button>` : ''}`
    return
  }
  const groups = [...new Set(DOCS.map(doc => doc.group))]
  panel.innerHTML = `<button type="button" class="btn btn-ghost map-back" data-back>Все объекты</button>
    <h1>${esc(selected.name)}</h1><p class="map-sum">${selected.place ? esc(selected.place) + '. ' : ''}Электромонтажные работы.</p>
    <p>${badge(selected)}</p>
    ${groups.map(group => `<h2 class="map-group">${group}</h2><ul class="map-list">${DOCS.map((doc, index) => doc.group !== group ? ''
      : index < readyCount(selected) ? row(`data-doc="${doc.id}"`, doc.name) : row('', doc.name, '<span class="badge badge-none">нет</span>', 'disabled')).join('')}</ul>`).join('')}
    ${own.includes(selected) ? '<button type="button" class="btn btn-ghost map-add" data-remove>Убрать объект с карты</button>' : ''}`
}
function select(id) {
  selected = all().find(object => object.id === id) ?? null
  draft = null
  setPlacing(false)
  render()
  panel.scrollTop = 0
  if (!selected) return
  show([selected.at, Math.max(map?.getZoom() ?? 13, 13)])
  if (matchMedia('(max-width: 860px)').matches) panel.scrollIntoView()
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(own)) } catch { /* без хранилища метка живёт до перезагрузки */ } }

function openDoc(id) {
  const doc = DOCS.find(item => item.id === id)
  if (doc.file) return window.open('../' + doc.file, '_blank', 'noopener')
  $('#viewer-body').innerHTML = sheetHtml({ ...selected, name: esc(selected.name), place: esc(selected.place) }, doc)
  viewer.showModal()
}
panel.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.dataset.open) select(button.dataset.open)
  else if (button.dataset.doc) openDoc(button.dataset.doc)
  else if ('back' in button.dataset) select(null)
  else if ('place' in button.dataset) { setPlacing(true); render(); if (matchMedia('(max-width: 860px)').matches) $('#map').scrollIntoView() }
  else if ('cancel' in button.dataset) select(null)
  else if ('remove' in button.dataset) {
    map?.geoObjects.remove(pins.get(selected.id)); pins.delete(selected.id)
    own.splice(own.indexOf(selected), 1); save(); select(null)
  }
})
panel.addEventListener('submit', event => {
  event.preventDefault()
  const form = new FormData(event.target), name = String(form.get('name')).trim()
  if (!name) return
  const ready = form.get('ready')
  const object = { id: 'own' + Date.now(), name, place: String(form.get('place')).trim(), at: draft, ready: ready === 'all' ? 'all' : Number(ready) }
  own.push(object); save(); addPin(object); select(object.id)
})
$('#moscow').addEventListener('click', () => { select(null); show(MOSCOW) })
$('#russia').addEventListener('click', () => { select(null); show(RUSSIA) })
$('#close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close() })
$('#print').addEventListener('click', () => { $('#print-root').innerHTML = $('#viewer-body').innerHTML; window.print() })
render()
loadYandex().then(startMap, () => show(MOSCOW))
