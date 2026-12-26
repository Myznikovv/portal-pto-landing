// Карта объектов. Постоянный объект: строка в OBJECTS с координатами [широта, долгота] и файлы в assets/karta/<id>/ (<документ>.html и .pdf, komplekt.pdf).
// Метки, поставленные кнопкой «Поставить объект», хранятся только в этом браузере.
const OBJECTS = [
  { id: 'p1', name: 'Пример 1', place: 'Школа', at: [55.826, 37.425], ready: 'all' },
  { id: 'p2', name: 'Пример 2', place: 'Детский сад', at: [55.915, 37.755], ready: 5 },
  { id: 'p3', name: 'Пример 3', place: 'Жилой дом', at: [55.797, 37.945], ready: 3 },
  { id: 'p4', name: 'Пример 4', place: 'Поликлиника', at: [55.428, 37.548], ready: 2 },
  { id: 'p5', name: 'Пример 5', place: 'Спортивный комплекс', at: [55.676, 37.280], ready: 0 },
  { id: 'p6', name: 'Пример 6', place: 'Котельная', at: [55.990, 37.195], ready: 0 },
  { id: 'p7', name: 'Пример 7', place: 'Торговый центр', at: [53.212, 50.178], ready: 4 },
  { id: 'p8', name: 'Пример 8', place: 'Бизнес-центр', at: [59.931, 30.335], ready: 'all' }
]
// Ключ Яндекс Карт (developer.tech.yandex.ru, «JavaScript API и HTTP Геокодер»), ограничить доменом сайта.
// Без ключа карта грузится только при локальном просмотре (localhost): на сайте ключ обязателен.
const YANDEX_KEY = '5ddaa86c-1514-48c4-a40c-d870d96f2d33'
// Виды карты: [центр, масштаб]
const MOSCOW = [[55.70, 37.60], 9], RUSSIA = [[61, 80], 3]
const STORE = 'pto-map-objects'
const own = (() => { try { return JSON.parse(localStorage.getItem(STORE)) ?? [] } catch { return [] } })()
const all = () => [...OBJECTS, ...own]
const esc = text => String(text).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)

// pages — сколько листов в документе, wide — альбомный. Картинки листов: assets/karta/<папка>/pages/
const DOCS = [
  { id: 'registry', group: 'Реестр', name: 'Реестр исполнительной документации', short: 'Реестр', pages: 1 },
  { id: 'aosr1', group: 'Акты скрытых работ', name: 'АОСР № 1. Крепление кабельных лотков', short: 'АОСР № 1. Лотки', pages: 2 },
  { id: 'aosr2', group: 'Акты скрытых работ', name: 'АОСР № 2. Кабель за подвесным потолком', short: 'АОСР № 2. Кабель', pages: 2 },
  { id: 'aosr3', group: 'Акты скрытых работ', name: 'АОСР № 3. Штробы и подрозетники', short: 'АОСР № 3. Штробы', pages: 2 },
  { id: 'scheme', group: 'Схемы', name: 'Исполнительная схема этажа', short: 'Схема этажа', pages: 1, wide: true },
  { id: 'cable', group: 'Материалы', name: 'Сведения о качестве кабеля', short: 'Паспорт кабеля', pages: 1 },
  { id: 'tray', group: 'Материалы', name: 'Сведения о качестве лотка', short: 'Паспорт лотка', pages: 1 },
  { id: 'input', group: 'Журналы и протоколы', name: 'Журнал входного контроля', short: 'Входной контроль', pages: 1, wide: true },
  { id: 'insulation', group: 'Журналы и протоколы', name: 'Протокол измерения сопротивления изоляции', short: 'Протокол изоляции', pages: 1 },
  { id: 'journal', group: 'Журналы и протоколы', name: 'Общий журнал работ', short: 'Журнал работ', pages: 7 }
]

const $ = selector => document.querySelector(selector)
const readyCount = object => object.ready === 'all' ? DOCS.length : object.ready
const state = object => object.ready === 'all' ? { key: 'ready', word: 'Комплект готов' }
  : object.ready ? { key: 'progress', word: 'Собирается' }
    : { key: 'none', word: 'Не начат' }

// Листы и PDF лежат в assets/karta/. У своих меток — общий комплект «Пример».
const folder = object => OBJECTS.includes(object) ? object.id : 'primer'
const pdf = (object, doc) => `../assets/karta/${folder(object)}/${doc?.id ?? 'komplekt'}.pdf`
const sheet = (object, doc) => `../assets/karta/${folder(object)}/${doc.id}.html`
const image = (object, doc, number) => `../assets/karta/${folder(object)}/pages/${doc.id}${number ? '-' + number : ''}.jpg`
const plural = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many
const leaves = n => `${n} ${plural(n, 'лист', 'листа', 'листов')}`
const saveAs = (object, doc) => esc(`${object.name}. ${doc ? doc.name.replace(/\.$/, '') : 'Комплект документов'}.pdf`)

// ── Карта ──
const panel = $('#panel'), desk = $('#desk'), side = $('#desk-side'), main = $('#desk-main'), stage = $('#map')
const wide = matchMedia('(min-width: 861px)')
let map = null, PinLayout = null
let featured = OBJECTS[0]
let selected = null, placing = false, draft = null, filter = 'all', reading = -1, zoom = 1, shown = ''
const pins = new Map()
let addressPin = null
let mapAvailable = false
const addressInput = $('#address-query'), addressButton = $('#address-find'), addressStatus = $('#address-status')
const addressSearch = createAddressSearch({
  async geocode(query) {
    if (!mapAvailable || typeof ymaps.geocode !== 'function') throw new Error('Map unavailable')
    let timer
    const data = await Promise.race([
      Promise.resolve(ymaps.geocode(query, {results: 1})),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Geocoder timeout')), 15000) })
    ]).finally(() => clearTimeout(timer))
    const result = data.geoObjects.get(0)
    if (!result) return null
    const at = result.geometry.getCoordinates()
    if (!Array.isArray(at) || at.length !== 2 || !at.every(Number.isFinite)) return null
    return {at, title: result.getAddressLine() || result.properties.get('text') || query}
  },
  show({at,title}) {
    addressPin = new ymaps.Placemark(at, {hintContent: esc(title)}, {preset:'islands#blueDotIcon', zIndex: 3000})
    map.geoObjects.add(addressPin)
    map.setCenter(at, 16, {duration: 500, useMapMargin: true})
    document.querySelectorAll('.map-views .chip').forEach(chip => chip.setAttribute('aria-pressed', 'false'))
  },
  remove() { if (addressPin) { map?.geoObjects.remove(addressPin); addressPin = null } },
  status(message) { addressStatus.textContent = message },
  busy(value) { addressButton.disabled = value; addressButton.textContent = value ? 'Поиск…' : 'Найти' }
})
$('#address-search').addEventListener('submit', event => { event.preventDefault(); addressSearch.find(addressInput.value) })
$('#address-clear').addEventListener('click', () => { addressInput.value = ''; addressSearch.clear(); addressInput.focus() })

const pinData = object => ({ name: object.place || object.name, count: readyCount(object), part: readyCount(object) / DOCS.length,
  css: `is-${state(object).key}${object.id === featured?.id ? ' is-selected' : ''}` })

function addPin(object) {
  if (!map) return
  const labelWidth = Math.min(196, Math.max(64, Math.ceil((object.place || object.name).length * 8 + 36)))
  const pin = new ymaps.Placemark(object.at, pinData(object), { iconLayout: PinLayout, iconShape: { type: 'Rectangle', coordinates: [[-23,-23],[labelWidth,23]] } })
  pin.events.add('click', () => selectObject(object.id))
  map.geoObjects.add(pin)
  pins.set(object.id, pin)
}
// Центр рамки карты не перекрывается панелью.
function show([center, zoom]) { map?.setCenter(center, zoom, { duration: 500, useMapMargin: true }) }
function setPlacing(value) { placing = value; stage.classList.toggle('is-placing', value); map?.cursors.push(value ? 'crosshair' : 'grab') }

const loadYandex = () => new Promise((resolve, reject) => {
  if (window.ymaps) return ymaps.ready(resolve)
  if (!YANDEX_KEY && !['localhost', '127.0.0.1'].includes(location.hostname)) return reject()
  const script = document.createElement('script')
  script.src = `https://api-maps.yandex.ru/2.1/?lang=ru_RU${YANDEX_KEY ? '&apikey=' + YANDEX_KEY : ''}`
  script.onload = () => ymaps.ready(resolve)
  script.onerror = reject
  document.head.append(script)
})
function startMap() {
  map = new ymaps.Map('map', { center: MOSCOW[0], zoom: MOSCOW[1], controls: [] }, { yandexMapDisablePoiInteractivity: true })
  map.controls.add('zoomControl', { size: 'small', position: { right: 16, top: 72 } })
  wide.addEventListener('change', () => map?.container.fitToViewport())
  PinLayout = ymaps.templateLayoutFactory.createClass(
    '<div class="pin {{ properties.css }}" style="--p: {{ properties.part }}"><span class="pin-ring"><b>{{ properties.count }}<small>/10</small></b></span><span class="pin-name">{{ properties.name }}</span></div>')
  map.events.add('click', event => { if (!placing) return; draft = event.get('coords'); setPlacing(false); render() })
  map.events.add('boundschange', () => stage.classList.toggle('is-far', map.getZoom() < 8))
  all().forEach(addPin)
  show(MOSCOW)
  mapAvailable = true
  render()
}
const noMap = () => { stage.innerHTML = '<p class="map-off">Карта не загрузилась. Объекты и документы доступны в панели.</p>' }

// ── Панель ──
const sheets = (object, big = '') => `<span class="sheets ${big}">${DOCS.map((doc, index) => `<i class="${index < readyCount(object) ? 'on' : ''}" style="--n:${index}"></i>`).join('')}</span>`
const FILTERS = [['all', 'Все'], ['ready', 'Готовы'], ['progress', 'Собираются'], ['none', 'Не начаты']]
const matches = object => filter === 'all' || state(object).key === filter

// Фотографии демонстрационные: иллюстрируют тип объекта, не реальные объекты заказчиков.
function objectPhoto(object, eager = false) {
  const id = /^p[1-8]$/.test(object.id) ? object.id : 'p8'
  return '<img class="object-photo" src="../assets/karta/photos/'+id+'.webp" alt="" '+(eager?'fetchpriority="high"':'loading="lazy"')+' decoding="async" width="640" height="426">'
}
const titleFor = object => object.place || object.name
function renderFeatured() {
  const object = featured || all()[0]
  if (!object) { $('#spotlight').innerHTML = '<p>Нет объектов</p>'; return }
  const count = readyCount(object), status = state(object)
  $('#spotlight').className = 'atlas-spotlight is-' + status.key
  $('#spotlight').innerHTML = '<div class="spotlight-visual">'+objectPhoto(object,true)+'<span class="atlas-schematic">Фото-пример · '+esc(object.name)+'</span></div>'+
    '<div class="spotlight-content"><div class="spotlight-row"><span class="spotlight-kicker">ВЫБРАННЫЙ ОБЪЕКТ</span><span class="object-status"><i></i>'+status.word+'</span></div>'+
    '<h2>'+esc(titleFor(object))+'</h2><p class="spotlight-description">Электромонтажные работы · комплект ИД</p>'+
    '<div class="spotlight-progress"><strong>'+count+' <small>/ '+DOCS.length+'</small></strong><span>документов собрано</span></div>'+sheets(object,'spotlight-sheets')+
    '<button type="button" class="btn btn-cta wide" data-open-featured>Посмотреть комплект <span aria-hidden="true">→</span></button></div>'
}
function selectObject(id, scroll = false) {
  addressSearch.clear()
  const object = all().find(item => item.id === id)
  if (!object) return
  featured = object
  render()
  if (scroll || !wide.matches) $('#spotlight').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
function render() {
  const objects = all(), total = objects.length * DOCS.length, done = objects.reduce((sum, object) => sum + readyCount(object), 0)
  const filtered = objects.filter(matches)
  if (!objects.includes(featured) || (filtered.length && !filtered.includes(featured))) featured = filtered[0] || objects[0]
  $('#total').innerHTML = '<div class="atlas-metric"><b>'+objects.length+'</b><span>объектов на карте</span></div>'+
    '<div class="atlas-metric"><b>'+done+' <small>/ '+total+'</small></b><span>документов собрано</span></div>'+
    '<div class="atlas-metric"><b>'+objects.filter(o=>state(o).key==='ready').length+'</b><span>комплекта готовы</span></div>'
  renderFeatured()
  pins.forEach((pin,id)=>{const object=objects.find(o=>o.id===id);if(object){pin.properties.set(pinData(object));pin.options.set('visible', matches(object))}})
  if (draft) {
    panel.innerHTML = `<form class="form" id="add"><h2>Новый объект</h2>
      <label>Название<input name="name" required maxlength="60" autocomplete="off"></label>
      <label>Что это за объект<input name="place" maxlength="80" autocomplete="off"></label>
      <label>Комплект<select name="ready"><option value="all">Готов</option><option value="5">Собирается</option><option value="0">Не начат</option></select></label>
      <button class="btn btn-cta">Сохранить объект</button><button type="button" class="btn btn-ghost" data-cancel>Отмена</button></form>`
    return panel.querySelector('input').focus()
  }
  panel.innerHTML = `<div class="filters" role="group" aria-label="Статус комплекта">${FILTERS.map(([key, word]) =>
    `<button type="button" class="chip" data-filter="${key}" aria-pressed="${filter === key}">${word} <b>${key === 'all' ? objects.length : objects.filter(object => state(object).key === key).length}</b></button>`).join('')}</div>
    <ul class="items atlas-items">${filtered.map(object => `<li class="is-${state(object).key}"><button type="button" class="atlas-item ${object === featured ? 'is-featured' : ''}" data-open="${esc(object.id)}" aria-pressed="${object === featured}">
      <span class="atlas-thumb">${objectPhoto(object)}</span><span class="atlas-item-info"><small>${esc(object.name)} · ${state(object).word}</small><strong>${esc(titleFor(object))}</strong><span class="atlas-item-count">${readyCount(object)} из ${DOCS.length} документов</span>${sheets(object)}<span class="atlas-item-action">Выбрать объект →</span></span></button></li>`).join('')}</ul>
    ${map ? `<button type="button" class="btn btn-ghost wide" ${placing ? 'data-cancel>Щёлкните по карте или отмените' : 'data-place>Поставить объект на карту'}</button>` : ''}`
}

// ── Комплект объекта: стол с листами и чтение. Адрес #объект и #объект/документ, чтобы работала кнопка «Назад» ──
function go(hash) {
  history.pushState(null, '', hash ? `#${hash}` : location.pathname + location.search)
  route()
}
function route() {
  const [id, docId] = location.hash.slice(1).split('/')
  const object = all().find(item => item.id === id) ?? null
  selected = object
  if (object) featured = object
  draft = null
  setPlacing(false)
  render()
  if (!object) { shown = ''; if (desk.open) desk.close(); return }
  const index = DOCS.findIndex(doc => doc.id === docId)
  reading = index >= 0 && index < readyCount(object) ? index : -1
  const fresh = shown !== object.id
  shown = object.id
  desk.classList.toggle('is-reading', reading >= 0)
  renderSide()
  if (reading < 0) renderTable(fresh)
  else renderReader()
  if (!desk.open) desk.showModal()
  desk.scrollTop = main.scrollTop = 0
  main.focus({ preventScroll: true })
}
function renderSide() {
  const count = readyCount(selected), ready = selected.ready === 'all'
  side.className = `desk-side is-${state(selected).key}`
  side.innerHTML = `<button type="button" class="chip on-dark" data-go="">‹ К карте</button>
    <div class="desk-name"><h2 id="desk-title">${esc(selected.name)}</h2><p>${selected.place ? esc(selected.place) + '. ' : ''}Электромонтажные работы</p>
      ${ready ? '<span class="stamp">Комплект<br>готов</span>' : ''}</div>
    <p class="desk-count"><b>${count}</b> из ${DOCS.length} <span>${state(selected).word}</span></p>
    ${sheets(selected, 'sheets-desk')}
    ${count ? `<a class="btn btn-cta wide" href="${pdf(selected)}" download="${saveAs(selected)}">Скачать комплект, PDF</a>` : ''}
    <nav class="contents" aria-label="Документы комплекта">
      <button type="button" data-go="${selected.id}" ${reading < 0 ? 'aria-current="page"' : ''}>Все листы</button>
      ${DOCS.map((doc, index) => `<button type="button" data-go="${selected.id}/${doc.id}" ${index >= count ? 'disabled' : ''} ${index === reading ? 'aria-current="page"' : ''}>${doc.short}</button>`).join('')}
    </nav>
    ${own.includes(selected) ? '<button type="button" class="chip on-dark" data-remove>Убрать объект с карты</button>' : ''}`
}
function renderTable(deal) {
  const count = readyCount(selected), groups = [...new Set(DOCS.map(doc => doc.group))]
  let order = 0
  main.className = `desk-main is-table ${deal ? 'is-dealing' : ''}`
  main.innerHTML = groups.map(group => `<section class="shelf"><h3>${group}</h3><ul>${DOCS.map((doc, index) => doc.group !== group ? '' : index >= count
    ? `<li class="paper is-missing" style="--n:${order++}"><span class="paper-face ${doc.wide ? 'is-wide' : ''}">Ещё не оформлен</span><strong>${doc.name}</strong></li>`
    : `<li class="paper" style="--n:${order++}">
        <button type="button" class="paper-open" data-go="${selected.id}/${doc.id}">
          <span class="paper-face ${doc.wide ? 'is-wide' : ''} ${doc.pages > 1 ? 'is-stack' : ''}"><img src="${image(selected, doc)}" alt="" loading="lazy"></span>
          <strong>${doc.name}</strong><small>${leaves(doc.pages)}</small></button>
        <a class="paper-get" href="${pdf(selected, doc)}" download="${saveAs(selected, doc)}" aria-label="Скачать PDF: ${doc.name}" title="Скачать PDF">↓</a></li>`).join('')}</ul></section>`).join('')
}
function renderReader() {
  const doc = DOCS[reading], count = readyCount(selected)
  main.className = 'desk-main is-reader'
  main.innerHTML = `<header class="reader-bar">
      <button type="button" class="chip" data-go="${selected.id}">‹ Все листы</button>
      <p><strong>${doc.name}</strong><small>${leaves(doc.pages)}</small></p>
      <div class="reader-tools">
        <button type="button" class="chip" data-zoom="-1" aria-label="Мельче" ${zoom === 0 ? 'disabled' : ''}>−</button>
        <button type="button" class="chip" data-zoom="1" aria-label="Крупнее" ${zoom === 2 ? 'disabled' : ''}>+</button>
        <button type="button" class="chip" data-print>Распечатать</button>
        <a class="btn btn-cta" href="${pdf(selected, doc)}" download="${saveAs(selected, doc)}">Скачать PDF</a>
      </div></header>
    <div class="pages zoom-${zoom} ${doc.wide ? 'is-wide' : ''}">${Array.from({ length: doc.pages }, (_, n) =>
      `<figure><img src="${image(selected, doc, n + 1)}" alt="${doc.name}, лист ${n + 1}" ${n ? 'loading="lazy"' : ''}><figcaption>${n + 1} из ${doc.pages}</figcaption></figure>`).join('')}</div>
    <div class="reader-next">
      ${reading > 0 ? `<button type="button" class="chip" data-go="${selected.id}/${DOCS[reading - 1].id}">‹ ${DOCS[reading - 1].short}</button>` : '<span></span>'}
      ${reading < count - 1 ? `<button type="button" class="chip" data-go="${selected.id}/${DOCS[reading + 1].id}">${DOCS[reading + 1].short} ›</button>` : ''}
    </div>`
}
function view(button, place) {
  addressSearch.clear()
  filter = 'all'
  render()
  show(place)
  document.querySelectorAll('.map-views .chip').forEach(chip => chip.setAttribute('aria-pressed', chip === button))
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(own)) } catch { /* без хранилища метка живёт до перезагрузки */ } }

$('#spotlight').addEventListener('click', event => { if (event.target.closest('[data-open-featured]') && featured) go(featured.id) })
panel.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  const data = button.dataset
  if (data.open) selectObject(data.open, true)
  else if (data.filter) { filter = data.filter; render() }
  else if ('cancel' in data) { draft = null; setPlacing(false); render() }
  else if ('place' in data) { setPlacing(true); render(); if (!wide.matches) stage.scrollIntoView() }
})
panel.addEventListener('submit', event => {
  event.preventDefault()
  const form = new FormData(event.target), name = String(form.get('name')).trim()
  if (!name) return
  const ready = form.get('ready')
  const object = { id: 'own' + Date.now(), name, place: String(form.get('place')).trim(), at: draft, ready: ready === 'all' ? 'all' : Number(ready) }
  own.push(object); save(); addPin(object); filter='all'; selectObject(object.id, true)
})
desk.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  const data = button.dataset
  if ('go' in data) go(data.go)
  else if (data.zoom) { zoom = Math.min(2, Math.max(0, zoom + Number(data.zoom))); renderReader() }
  else if ('print' in data) {
    const printer = $('#printer')
    printer.onload = () => printer.contentWindow.print()
    printer.src = sheet(selected, DOCS[reading])
  } else if ('remove' in data) {
    map?.geoObjects.remove(pins.get(selected.id)); pins.delete(selected.id)
    own.splice(own.indexOf(selected), 1); save(); go('')
  }
})
// Esc: из документа — к листам, от листов — к карте
desk.addEventListener('cancel', event => { event.preventDefault(); go(reading < 0 ? '' : selected.id) })
desk.addEventListener('close', () => { if (selected) go('') })
desk.addEventListener('keydown', event => {
  if (reading < 0 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  const next = reading + (event.key === 'ArrowLeft' ? -1 : 1)
  if (next >= 0 && next < readyCount(selected)) go(`${selected.id}/${DOCS[next].id}`)
})
addEventListener('popstate', route)
$('#moscow').addEventListener('click', event => view(event.currentTarget, MOSCOW))
$('#russia').addEventListener('click', event => view(event.currentTarget, RUSSIA))
route()
loadYandex().then(startMap).catch(noMap)
