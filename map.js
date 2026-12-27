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
const YANDEX_KEY = '407bebf4-6112-40a5-a025-66ae74c2f336'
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
const docPageCount = (object, doc) => doc.id === 'registry' && ['p1','p2','p8','primer'].includes(folder(object)) ? 2 : doc.pages
const pdf = (object, doc) => `../assets/karta/${folder(object)}/${doc?.id ?? 'komplekt'}.pdf${!doc || ['registry','scheme'].includes(doc.id) ? '?v=portal-3' : ''}`
const sheet = (object, doc) => `../assets/karta/${folder(object)}/${doc.id}.html${['registry','scheme'].includes(doc.id) ? '?v=portal-3' : ''}`
const image = (object, doc, number) => `../assets/karta/${folder(object)}/pages/${doc.id}${number ? '-' + number : ''}.jpg${['registry','scheme'].includes(doc.id) ? '?v=portal-3' : ''}`
const plural = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many
const leaves = n => `${n} ${plural(n, 'лист', 'листа', 'листов')}`
const saveAs = (object, doc) => esc(`${object.name}. ${doc ? doc.name.replace(/\.$/, '') : 'Комплект документов'}.pdf`)

// ── Карта ──
const panel = $('#panel'), desk = $('#desk'), side = $('#desk-side'), main = $('#desk-main'), stage = $('#map')
const wide = matchMedia('(min-width: 861px)')
let map = null, PinLayout = null
let featured = null
let previewLocked = false, closeTimer = null
const preview = $('#spotlight'), previewStage = stage.parentElement
const hoverDevice = matchMedia('(hover: hover) and (pointer: fine)')
let selected = null, reading = -1, zoom = 1, shown = ''
const pins = new Map()
let addressPin = null
let mapAvailable = false
const addressInput = $('#address-query'), addressButton = $('#address-find'), addressStatus = $('#address-status')
const geocodeAddress = createYandexGeocoder(YANDEX_KEY)
const addressSearch = createAddressSearch({
  async geocode(query) {
    if (!mapAvailable) throw new Error('Map unavailable')
    return geocodeAddress(query)
  },
  show({at,title}) {
    addressPin = new ymaps.Placemark(at, {hintContent: esc(title)}, {preset:'islands#blueDotIcon', zIndex: 3000})
    map.geoObjects.add(addressPin)
    map.setCenter(at, 16, {duration: 500, useMapMargin: true})
    hidePreview()
  },
  remove() { if (addressPin) { map?.geoObjects.remove(addressPin); addressPin = null } },
  status(message) { addressStatus.textContent = message },
  busy(value) { addressButton.disabled = value; addressButton.textContent = value ? 'Поиск…' : 'Найти' }
})
$('#address-search').addEventListener('submit', event => { event.preventDefault(); hidePreview(); addressSearch.find(addressInput.value) })
$('#address-clear').addEventListener('click', () => { addressInput.value = ''; addressSearch.clear(); hidePreview(); show(MOSCOW); addressInput.focus() })

const pinData = object => ({ id: object.id, name: object.place || object.name, part: readyCount(object) / DOCS.length,
  css: `is-${state(object).key}` })

function addPin(object) {
  if (!map) return
  const labelWidth = Math.min(196, Math.max(64, Math.ceil((object.place || object.name).length * 8 + 36)))
  const iconShape = wide.matches ? { type: 'Rectangle', coordinates: [[-23,-23],[labelWidth,23]] } : { type: 'Circle', coordinates: [0,0], radius: 22 }
  const pin = new ymaps.Placemark(object.at, pinData(object), { iconLayout: PinLayout, iconShape })
  pin.events.add('mouseenter', () => { if (hoverDevice.matches && !previewLocked) openPreview(object, false) })
  pin.events.add('mouseleave', () => { if (hoverDevice.matches && featured?.id === object.id) scheduleHide() })
  pin.events.add('click', event => { event.stopPropagation(); selectObject(object.id) })
  map.geoObjects.add(pin)
  pins.set(object.id, pin)
}
// Центр рамки карты не перекрывается панелью.
function show([center, zoom]) { map?.setCenter(center, zoom, { duration: 500, useMapMargin: true }) }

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
  map.controls.add('zoomControl', { size: 'small', position: { right: 16, top: 16 } })
  wide.addEventListener('change', () => { hidePreview(); map?.container.fitToViewport(); for(const pin of pins.values()) map.geoObjects.remove(pin); pins.clear(); all().forEach(addPin) })
  PinLayout = ymaps.templateLayoutFactory.createClass(
    '<div role="button" tabindex="0" aria-label="{{ properties.name }}" data-object-id="{{ properties.id }}" class="pin {{ properties.css }}" style="--p: {{ properties.part }}"><span class="pin-ring"><b aria-hidden="true"><svg class="pin-building" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V9h6v12M11 21V3l8 3v15M8 12h.01M8 16h.01M15 8h.01M15 12h.01M15 16h.01"/></svg></b></span><span class="pin-name">{{ properties.name }}</span></div>')
  map.events.add('click', () => hidePreview())
  map.events.add('boundschange', () => { stage.classList.toggle('is-far', map.getZoom() < 8); hidePreview() })
  all().forEach(addPin)
  show(MOSCOW)
  mapAvailable = true
  panel.hidden = true
}
const noMap = () => { stage.innerHTML = ''; panel.hidden = false; renderFallback() }

// ── Панель ──
const sheets = (object, big = '') => `<span class="sheets ${big}">${DOCS.map((doc, index) => `<i class="${index < readyCount(object) ? 'on' : ''}" style="--n:${index}"></i>`).join('')}</span>`
// Фотографии демонстрационные: иллюстрируют тип объекта, не реальные объекты заказчиков.
function objectPhoto(object, eager = false) {
  const id = /^p[1-8]$/.test(object.id) ? object.id : 'p8'
  return '<img class="object-photo" src="../assets/karta/photos/'+id+'.webp" alt="" '+(eager?'fetchpriority="high"':'loading="lazy"')+' decoding="async" width="640" height="426">'
}
const titleFor = object => object.place || object.name
function cancelHide() { clearTimeout(closeTimer); closeTimer = null }
function hidePreview() {
  cancelHide()
  if (!featured && preview.hidden) return
  featured = null
  previewLocked = false
  preview.hidden = true
}
function scheduleHide() {
  cancelHide()
  if (!previewLocked) closeTimer = setTimeout(hidePreview, 240)
}
function positionPreview(object) {
  if (!wide.matches) return
  const pin = [...stage.querySelectorAll('[data-object-id]')].find(e => e.dataset.objectId === object.id)
  if (!pin) return hidePreview()
  const r = pin.getBoundingClientRect(), b = previewStage.getBoundingClientRect()
  const w = preview.offsetWidth, h = preview.offsetHeight, pad = 8
  let x = r.right - b.left + 4
  if (x + w > b.width - pad) x = r.left - b.left - w - 4
  x = Math.max(pad, Math.min(x, b.width - w - pad))
  const y = Math.max(pad, Math.min(r.top - b.top - h/3, b.height - h - pad))
  preview.style.left = x + 'px'
  preview.style.top = y + 'px'
}
function openPreview(object, locked) {
  cancelHide()
  if (featured?.id === object.id && !preview.hidden) {
    previewLocked = previewLocked || locked
    return
  }
  featured = object
  previewLocked = locked
  const count = readyCount(object), status = state(object)
  preview.className = 'map-preview atlas-spotlight is-' + status.key
  preview.innerHTML = '<div class="spotlight-visual">'+objectPhoto(object,true)+'<span class="atlas-schematic">Фото-пример</span></div>'+
    '<button class="preview-close" type="button" data-close-preview aria-label="Закрыть карточку">×</button>'+
    '<div class="spotlight-content"><span class="object-status"><i></i>'+status.word+'</span>'+
    '<h2>'+esc(titleFor(object))+'</h2><p class="spotlight-description">Документы: '+count+' из '+DOCS.length+'</p>'+
    '<button type="button" class="btn btn-cta wide" data-open-featured>Посмотреть комплект <span aria-hidden="true">→</span></button></div>'
  preview.hidden = false
  positionPreview(object)
}
function selectObject(id) {
  const object = all().find(item => item.id === id)
  if (!object) return
  addressSearch.clear()
  openPreview(object, true)
}
function renderFallback() {
  panel.innerHTML = '<p>Карта недоступна. Откройте комплект из списка.</p><ul class="items">'+all().map(object=>'<li><button class="btn btn-ghost wide" type="button" data-open="'+esc(object.id)+'">'+esc(titleFor(object))+' · '+readyCount(object)+' из '+DOCS.length+'</button></li>').join('')+'</ul>'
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
  hidePreview()
  if (!mapAvailable && !panel.hidden) renderFallback()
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
          <span class="paper-face ${doc.wide ? 'is-wide' : ''} ${docPageCount(selected, doc) > 1 ? 'is-stack' : ''}"><img src="${image(selected, doc)}" alt="" loading="lazy"></span>
          <strong>${doc.name}</strong><small>${leaves(docPageCount(selected, doc))}</small></button>
        <a class="paper-get" href="${pdf(selected, doc)}" download="${saveAs(selected, doc)}" aria-label="Скачать PDF: ${doc.name}" title="Скачать PDF">↓</a></li>`).join('')}</ul></section>`).join('')
}
function renderReader() {
  const doc = DOCS[reading], count = readyCount(selected)
  main.className = 'desk-main is-reader'
  main.innerHTML = `<header class="reader-bar">
      <button type="button" class="chip" data-go="${selected.id}">‹ Все листы</button>
      <p><strong>${doc.name}</strong><small>${leaves(docPageCount(selected, doc))}</small></p>
      <div class="reader-tools">
        <button type="button" class="chip" data-zoom="-1" aria-label="Мельче" ${zoom === 0 ? 'disabled' : ''}>−</button>
        <button type="button" class="chip" data-zoom="1" aria-label="Крупнее" ${zoom === 2 ? 'disabled' : ''}>+</button>
        <button type="button" class="chip" data-print>Распечатать</button>
        <a class="btn btn-cta" href="${pdf(selected, doc)}" download="${saveAs(selected, doc)}">Скачать PDF</a>
      </div></header>
    <div class="pages zoom-${zoom} ${doc.wide ? 'is-wide' : ''}">${Array.from({ length: docPageCount(selected, doc) }, (_, n) =>
      `<figure><img src="${image(selected, doc, n + 1)}" alt="${doc.name}, лист ${n + 1}" ${n ? 'loading="lazy"' : ''}><figcaption>${n + 1} из ${docPageCount(selected, doc)}</figcaption></figure>`).join('')}</div>
    <div class="reader-next">
      ${reading > 0 ? `<button type="button" class="chip" data-go="${selected.id}/${DOCS[reading - 1].id}">‹ ${DOCS[reading - 1].short}</button>` : '<span></span>'}
      ${reading < count - 1 ? `<button type="button" class="chip" data-go="${selected.id}/${DOCS[reading + 1].id}">${DOCS[reading + 1].short} ›</button>` : ''}
    </div>`
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(own)) } catch { /* локальное хранение недоступно */ } }
preview.addEventListener('pointerenter', cancelHide)
preview.addEventListener('pointerleave', scheduleHide)
preview.addEventListener('focusin', cancelHide)
preview.addEventListener('focusout', e => { if (!preview.contains(e.relatedTarget)) scheduleHide() })
preview.addEventListener('click', event => {
  if (event.target.closest('[data-close-preview]')) { hidePreview(); return }
  if (event.target.closest('[data-open-featured]') && featured) go(featured.id)
})
stage.addEventListener('focusin', event => {
  const id = event.target.closest('[data-object-id]')?.dataset.objectId
  const object = all().find(item=>item.id===id)
  if (object) openPreview(object, true)
})
stage.addEventListener('keydown', event => {
  const id = event.target.closest('[data-object-id]')?.dataset.objectId
  if (id && ['Enter',' '].includes(event.key)) {
    event.preventDefault(); selectObject(id); preview.querySelector('[data-open-featured]')?.focus()
  }
})
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !desk.open) hidePreview() })
panel.addEventListener('click', event => {
  const id = event.target.closest('[data-open]')?.dataset.open
  if (id) go(id)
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
route()
loadYandex().then(startMap).catch(noMap)
