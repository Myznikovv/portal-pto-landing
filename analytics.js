// Аналитика и атрибуция. Номер счётчика подставляется только после проверки владения.
;(() => {
  const COUNTER_ID = 115854962
  const allowed = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']
  const goals = new Set(['lead_success','phone_click','email_click','map_open','estimate_attach','lead_cta'])
  const choiceKey = 'pto-analytics-choice-v1', utmKey = 'pto-utm-v1'
  const read = (store, key) => { try { return store.getItem(key) } catch { return null } }
  const write = (store,key,value) => { try { store.setItem(key,value) } catch {} }
  const clean = input => {
    const out = {}
    for (const key of allowed) {
      const value = typeof input?.[key] === 'string' ? input[key].trim().slice(0,100) : ''
      if (value && /^[\p{L}\p{N}\s._+~-]+$/u.test(value) && !/^\+?\d{10,15}$/.test(value)) out[key] = value
    }
    return out
  }
  const url = new URL(location.href)
  const current = clean(Object.fromEntries(url.searchParams))
  let active = false
  let chosen = read(localStorage,choiceKey)
  const getUtm = () => {
    if (chosen !== 'yes') return current
    let previous = {}
    try { previous = clean(JSON.parse(read(sessionStorage,utmKey) || '{}')) } catch {}
    return Object.keys(current).length ? current : previous
  }
  const goal = name => {
    if (active && goals.has(name)) window.ym(COUNTER_ID,'reachGoal',name)
  }
  window.ptoAnalytics = {getUtm,goal}
  if (!Number.isSafeInteger(COUNTER_ID) || COUNTER_ID <= 0) return
  const start = () => {
    if (active) return
    active = true
    write(sessionStorage,utmKey,JSON.stringify(getUtm()))
    window.ym ||= function() { (window.ym.a ||= []).push(arguments) }
    window.ym.l = Date.now()
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + COUNTER_ID
    document.head.appendChild(script)
    // Никаких записей форм/вебвизора, автоматически передаваемых контактов или полных параметров URL.
    window.ym(COUNTER_ID,'init',{defer:true,webvisor:false,clickmap:false,trackLinks:false,accurateTrackBounce:true})
    const safePage = url.origin + url.pathname + (Object.keys(getUtm()).length ? '?' + new URLSearchParams(getUtm()) : '')
    window.ym(COUNTER_ID,'hit',safePage,{referer:''})
  }
  const setChoice = value => {
    chosen = value
    write(localStorage,choiceKey,value)
    if (value === 'yes') start()
    else if (active) {
      window.ym(COUNTER_ID,'destruct')
      active=false
      try {sessionStorage.removeItem(utmKey)} catch {}
    }
  }
  if (chosen === 'yes') start()
  const renderChoice = () => {
    const bar = document.createElement('aside')
    bar.className='analytics-choice'
    bar.setAttribute('aria-label','Настройки посещения сайта')
    bar.innerHTML='<p>Можно разрешить обезличенную аналитику посещений, чтобы помочь улучшить сайт.</p><div class="row"><button type="button" class="btn btn-ghost" data-analytics="no">Не сейчас</button><button type="button" class="btn btn-cta" data-analytics="yes">Разрешить</button></div>'
    bar.addEventListener('click',event=>{const b=event.target.closest('[data-analytics]');if(!b)return;setChoice(b.dataset.analytics);bar.remove()})
    document.body.appendChild(bar)
  }
  if (chosen !== 'yes' && chosen !== 'no') renderChoice()
  const mapToolbar = document.querySelector('.map-toolbar')
  const footer = mapToolbar || document.querySelector('.foot .container') || document.querySelector('main')
  if (footer) {
    const settings = document.createElement('button')
    settings.className='btn btn-link analytics-settings'
    settings.type='button';settings.textContent=mapToolbar ? 'Приватность' : 'Настройки аналитики'
    settings.setAttribute('aria-label','Настройки аналитики')
    settings.addEventListener('click',()=>{if(!document.querySelector('.analytics-choice'))renderChoice()})
    footer.appendChild(settings)
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');if(!a)return
    const href=a.getAttribute('href')||''
    if(href.startsWith('tel:'))goal('phone_click')
    else if(href.startsWith('mailto:'))goal('email_click')
    else if(/karta\/?(?:#.*)?$/.test(href))goal('map_open')
    else if(href.endsWith('#s9'))goal('lead_cta')
  })
  document.addEventListener('change',e=>{if(e.target.id==='f-estimate'&&e.target.files?.length)goal('estimate_attach')})
})()

