// Search state lives only in this page, separate from the atlas object catalogue.
function createAddressSearch({geocode,show,remove,status,busy}) {
  let revision = 0
  function clear() {
    revision++
    remove()
    busy(false)
    status('')
  }
  async function find(value) {
    clear()
    const query = value.trim()
    if (!query) { status('Введите адрес.'); return }
    const current = revision
    busy(true)
    status('Ищем адрес…')
    try {
      const result = await geocode(query)
      if (current !== revision) return
      if (!result) { status('Адрес не найден. Уточните город и улицу.'); return }
      show(result)
      status('Найдено: ' + result.title)
    } catch {
      if (current === revision) status('Поиск адреса временно недоступен. Попробуйте позже.')
    } finally {
      if (current === revision) busy(false)
    }
  }
  return {find,clear}
}

// Official HTTP geocoder, restricted to the public site. Results are transient.
function createYandexGeocoder(apiKey) {
  return async query => {
    const url = new URL('https://geocode-maps.yandex.ru/v1/')
    url.search = new URLSearchParams({apikey:apiKey,geocode:query,format:'json',results:'1',lang:'ru_RU'})
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin',signal:controller.signal})
      if (!response.ok) throw new Error('Geocoder HTTP ' + response.status)
      const data = await response.json()
      const result = data.response?.GeoObjectCollection?.featureMember?.[0]?.GeoObject
      const pos = result?.Point?.pos?.trim().split(/\s+/).map(Number)
      if (!pos || pos.length !== 2 || !pos.every(Number.isFinite)) return null
      const [lon,lat] = pos
      if (Math.abs(lon) > 180 || Math.abs(lat) > 90) return null
      return {at:[lat,lon],title:result.metaDataProperty?.GeocoderMetaData?.text || result.name || query}
    } finally { clearTimeout(timer) }
  }
}
