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
const YANDEX_KEY = ''
// Виды карты: [центр, масштаб]
const MOSCOW = [[55.70, 37.60], 9], RUSSIA = [[61, 80], 3]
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
const state = object => object.ready === 'all' ? { key: 'ready', word: 'Комплект готов' }
  : object.ready ? { key: 'progress', word: 'Собирается' }
    : { key: 'none', word: 'Не начат' }

// Листы и PDF лежат в assets/karta/. У своих меток — общий комплект «Пример».
const folder = object => OBJECTS.includes(object) ? object.id : 'primer'
const pdf = (object, doc) => `../assets/karta/${folder(object)}/${doc?.id ?? 'komplekt'}.pdf`
const sheet = (object, doc) => `../assets/karta/${folder(object)}/${doc.id}.html`
const saveAs = (object, doc) => esc(`${object.name}. ${doc ? doc.name.replace(/\.$/, '') : 'Комплект документов'}.pdf`)

// ── Карта ──
const panel = $('#panel'), viewer = $('#viewer'), stage = $('#map')
const wide = matchMedia('(min-width: 861px)')
let map = null, PinLayout = null
let selected = null, placing = false, draft = null, filter = 'all', page = 0
const pins = new Map()

const pinData = object => ({ name: object.name, count: readyCount(object), part: readyCount(object) / DOCS.length,
  css: `is-${state(object).key}${object.id === selected?.id ? ' is-selected' : ''}` })

function addPin(object) {
  if (!map) return
  const pin = new ymaps.Placemark(object.at, pinData(object), { iconLayout: PinLayout, iconShape: { type: 'Circle', coordinates: [0, 0], radius: 22 } })
  pin.events.add('click', () => select(object.id))
  map.geoObjects.add(pin)
  pins.set(object.id, pin)
}
// Открытая панель закрывает левый край карты — центр считается по видимой части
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
  map = new ymaps.Map('map', { center: MOSCOW[0], zoom: MOSCOW[1], controls: [] }, { suppressMapOpenBlock: true, yandexMapDisablePoiInteractivity: true })
  if (wide.matches) map.margin.addArea({ left: 0, top: 0, width: document.querySelector('.map-panel').offsetWidth + 32, height: '100%' })
  map.controls.add('zoomControl', { size: 'small', position: { right: 16, top: 72 } })
  PinLayout = ymaps.templateLayoutFactory.createClass(
    '<div class="pin {{ properties.css }}" style="--p: {{ properties.part }}"><span class="pin-ring"><b>{{ properties.count }}</b></span><span class="pin-name">{{ properties.name }}</span></div>')
  map.events.add('click', event => { if (!placing) return; draft = event.get('coords'); setPlacing(false); render() })
  map.events.add('boundschange', () => stage.classList.toggle('is-far', map.getZoom() < 8))
  all().forEach(addPin)
  show(selected ? [selected.at, 12] : MOSCOW)
  render()
}
const noMap = () => { stage.innerHTML = '<p class="map-off">Карта не загрузилась. Объекты и документы доступны в панели.</p>' }

// ── Панель ──
const sheets = (object, big = '') => `<span class="sheets ${big}">${DOCS.map((doc, index) => `<i class="${index < readyCount(object) ? 'on' : ''}" style="--n:${index}"></i>`).join('')}</span>`
const FILTERS = [['all', 'Все'], ['ready', 'Готовы'], ['progress', 'Собираются'], ['none', 'Не начаты']]
const matches = object => filter === 'all' || state(object).key === filter

function render() {
  const objects = all(), total = objects.length * DOCS.length, done = objects.reduce((sum, object) => sum + readyCount(object), 0)
  $('#total').innerHTML = `<b>${done}</b> из ${total} документов собрано по ${objects.length} объектам`
  $('#bar').style.width = `${done / total * 100}%`
  pins.forEach((pin, id) => pin.properties.set(pinData(objects.find(object => object.id === id))))
  if (draft) {
    panel.innerHTML = `<form class="form" id="add"><h2>Новый объект</h2>
      <label>Название<input name="name" required maxlength="60" autocomplete="off"></label>
      <label>Что это за объект<input name="place" maxlength="80" autocomplete="off"></label>
      <label>Комплект<select name="ready"><option value="all">Готов</option><option value="5">Собирается</option><option value="0">Не начат</option></select></label>
      <button class="btn btn-cta">Сохранить объект</button><button type="button" class="btn btn-ghost" data-cancel>Отмена</button></form>`
    return panel.querySelector('input').focus()
  }
  if (!selected) {
    panel.innerHTML = `<div class="filters" role="group" aria-label="Статус комплекта">${FILTERS.map(([key, word]) =>
      `<button type="button" class="chip" data-filter="${key}" aria-pressed="${filter === key}">${word} <b>${key === 'all' ? objects.length : objects.filter(object => state(object).key === key).length}</b></button>`).join('')}</div>
      <ul class="items">${objects.filter(matches).map(object => `<li class="is-${state(object).key}"><button type="button" class="item" data-open="${object.id}">
        <strong>${esc(object.name)}</strong><span class="count">${readyCount(object)}/${DOCS.length}</span>
        <small>${esc(object.place)}</small><span></span>${sheets(object)}</button></li>`).join('')}</ul>
      ${map ? `<button type="button" class="btn btn-ghost wide" ${placing ? 'data-cancel>Щёлкните по карте или отмените' : 'data-place>Поставить объект на карту'}</button>` : ''}`
    return
  }
  const groups = [...new Set(DOCS.map(doc => doc.group))], ready = selected.ready === 'all'
  panel.innerHTML = `<div class="is-${state(selected).key}"><button type="button" class="chip back" data-back>‹ Все объекты</button>
    <div class="obj-head ${ready ? 'has-stamp' : ''}"><h2>${esc(selected.name)}</h2><p>${selected.place ? esc(selected.place) + '. ' : ''}Электромонтажные работы</p>
    ${ready ? '<span class="stamp">Комплект<br>готов</span>' : ''}</div>
    ${sheets(selected, 'sheets-big')}
    <p class="obj-state"><span>${state(selected).word}</span><span class="mono">${readyCount(selected)} из ${DOCS.length}</span></p>
    ${readyCount(selected) ? `<a class="btn btn-cta wide" href="${pdf(selected)}" download="${saveAs(selected)}">Скачать комплект, PDF</a>` : ''}
    ${groups.map(group => `<h3 class="group">${group}</h3>${DOCS.map((doc, index) => doc.group !== group ? ''
      : index >= readyCount(selected) ? `<button type="button" class="file" disabled>${doc.name}</button>`
        : `<div class="file-row"><button type="button" class="file" data-page="${index}">${doc.name}</button>
          <a class="file-get" href="${pdf(selected, doc)}" download="${saveAs(selected, doc)}" aria-label="Скачать: ${doc.name}">↓</a></div>`).join('')}`).join('')}
    ${own.includes(selected) ? '<button type="button" class="btn btn-ghost wide" data-remove>Убрать объект с карты</button>' : ''}</div>`
}
function select(id) {
  selected = all().find(object => object.id === id) ?? null
  draft = null
  setPlacing(false)
  render()
  panel.scrollTop = 0
  if (!selected) return
  show([selected.at, Math.max(map?.getZoom() ?? 12, 12)])
  if (!wide.matches) document.querySelector('.map-panel').scrollIntoView()
}
function view(button, place) {
  select(null)
  filter = 'all'
  render()
  show(place)
  document.querySelectorAll('.map-views .chip').forEach(chip => chip.setAttribute('aria-pressed', chip === button))
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(own)) } catch { /* без хранилища метка живёт до перезагрузки */ } }

// ── Просмотр комплекта ──
function openPage(index) {
  page = index
  const doc = DOCS[page]
  $('#viewer-title').textContent = `${selected.name}. ${doc.name}`
  $('#viewer-count').textContent = `${page + 1} из ${readyCount(selected)}`
  $('#viewer-body').innerHTML = `<iframe id="sheet" src="${sheet(selected, doc)}" title="${doc.name}"></iframe>`
  $('#get').href = pdf(selected, doc)
  $('#get').setAttribute('download', `${selected.name}. ${doc.name.replace(/\.$/, '')}.pdf`)
  $('#prev').disabled = page === 0
  $('#next').disabled = page >= readyCount(selected) - 1
  if (!viewer.open) viewer.showModal()
}

panel.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  const data = button.dataset
  if (data.open) select(data.open)
  else if (data.page) openPage(Number(data.page))
  else if (data.filter) { filter = data.filter; render() }
  else if ('back' in data || 'cancel' in data) select(null)
  else if ('place' in data) { setPlacing(true); render(); if (!wide.matches) stage.scrollIntoView() }
  else if ('remove' in data) {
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
$('#moscow').addEventListener('click', event => view(event.currentTarget, MOSCOW))
$('#russia').addEventListener('click', event => view(event.currentTarget, RUSSIA))
$('#prev').addEventListener('click', () => openPage(page - 1))
$('#next').addEventListener('click', () => openPage(page + 1))
$('#close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close() })
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' && page > 0) openPage(page - 1)
  if (event.key === 'ArrowRight' && page < readyCount(selected) - 1) openPage(page + 1)
})
$('#print').addEventListener('click', () => $('#sheet').contentWindow.print())
render()
loadYandex().then(startMap).catch(noMap)
