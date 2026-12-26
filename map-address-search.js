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
