;(() => {
const { BOOK_LIBRARY, INDEPENDENT_TRACKS, LEVEL_WORDS, SAMPLE_STUDENTS, DEFAULT_STATE, WORD_META, INTEREST_OPTIONS } = window.VOCABULUM_DATA

const STORAGE_KEY = 'vocabulum_pwa_v2'
const APP_VERSION = '1.0.34'
const APP_BUILD = 'vocabulum-pwa-v34'
const TABS = ['home', 'saved', 'curriculum', 'profile']
const STAGES = ['Elementary', 'Middle School', 'High School', 'College', 'Adult', 'Other']

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_STATE)
    const parsed = JSON.parse(raw)
    const merged = {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) }
    }
    if (!Array.isArray(merged.reminders)) merged.reminders = structuredClone(DEFAULT_STATE.reminders)
    if (!Array.isArray(merged.remHistory)) merged.remHistory = []
    if (!merged.wordViews || typeof merged.wordViews !== 'object') merged.wordViews = {}
    if (!merged.customAudioUrls || typeof merged.customAudioUrls !== 'object') merged.customAudioUrls = {}
    if (merged.profile.ageGroup === 'Working Adult') merged.profile.ageGroup = 'Adult'
    // Migrate legacy single `name` into `firstName` + `lastName`
    if (!merged.profile.firstName && merged.profile.name) {
      const parts = String(merged.profile.name).trim().split(/\s+/)
      merged.profile.firstName = parts[0] || ''
      merged.profile.lastName = parts.slice(1).join(' ')
    }
    // Migrate legacy reminder format to topic-based reminders
    merged.reminders = merged.reminders.map(r => {
      if (Array.isArray(r.topics) && r.topics.length) return r
      return { id: r.id || ('r-' + Math.random()), time: r.time || '8:00 AM', topics: ['all'], enabled: r.enabled !== false }
    })
    return merged
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

let state = loadState()
let savedSearch = ''
let homeIndex = 0
let currClass = 'ela'
let lastCurrMultiBooks = null
let lastOnboardStep = -1
let feedShift = 0
let ptrRefreshing = false
let savedWordSort = 'recent'   // 'recent' | 'az' | 'review'
let savedCollSort = 'default'  // 'default' | 'count' | 'az'
let collapsedColls = new Set()
let toastTimer = null
let suppressClickUntil = 0
let swReg = null
let lastNotifSlot = ''
let updateStatus = ''
let updateAvailable = false

// Pure Generated Neural Audio (Piper VITS WASM + Web Audio API -> zero iOS Lock Screen media player)
const CUSTOM_AUDIO_CACHE = 'vocabulum-piper-audio-v2'
const PIPER_VOICE_ID = 'en_US-lessac-medium'
let audioCtx = null
let activeSourceNode = null
let activeSpeakBtn = null
let audioBufferCache = new Map()
let cachedPiperSlugs = new Set()
let piperSession = null
let piperLoading = null

// Overlay state: null | { type: 'detail', wordId } | { type: 'teacher' } | { type: 'school' }
let activeOverlay = null

// Onboarding state
let onboardStep = 0
let schoolQuery = ''
let schoolResults = []
let schoolLoading = false
let schoolError = ''

// Reminders builder state
let remWheelOpen = false
let remHour = 4
let remMin = 0
let remAmpm = 'PM'
let remTopics = ['all'] // ['all'] or array of interest IDs / 'school'

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
}

/* ---------- Theme (System Default / Light / Dark) ---------- */
const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
function applyTheme() {
  const pref = state.theme || 'system'
  const resolved = pref === 'system' ? (darkMediaQuery.matches ? 'dark' : 'light') : pref
  document.documentElement.dataset.theme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#161310' : '#efe5cf')
}
darkMediaQuery.addEventListener?.('change', () => {
  if ((state.theme || 'system') === 'system') applyTheme()
})
applyTheme()

/* ---------- Icons ---------- */
const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 3 10.5V21h6.5v-6.5h5V21H21V10.5L12 3Z"/></svg>',
  saved: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>',
  curr: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v2h8V7H7Zm0 4v2h8v-2H7Z"/></svg>',
  prof: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>',
  chevDown: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3.2 5.5 8 10.3l4.8-4.8 1.2 1.2L8 12.7 2 6.7l1.2-1.2Z"/></svg>',
  chevLeft: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M10.5 3.2 5.7 8l4.8 4.8-1.2 1.2L3.3 8l6-6 1.2 1.2Z"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Zm-2.5-8.5v2.1a7 7 0 0 1 0 12.8v2.1a9 9 0 0 0 0-17Z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.4 13a7.7 7.7 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.2h-4l-.3 2.7a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.7 7.7 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.3 2.7h4l.3-2.7a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5-2.1-1.6ZM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.2 14.3-4-4 1.4-1.4 2.6 2.6 5.4-5.4 1.4 1.4-6.8 6.8Z"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25Zm17.7-10.2a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>',
  checkmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
  xmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
}

async function loadSFSymbols() {
  const base = 'https://cdn.jsdelivr.net/npm/@bradleyhodges/sfsymbols@8.1.3/dist/module/'
  const map = {
    home: ['sfHouseFill.js', 'sfHouseFill'],
    saved: ['sfBookmarkFill.js', 'sfBookmarkFill'],
    curr: ['sfBookClosedFill.js', 'sfBookClosedFill'],
    prof: ['sfPersonCropCircleFill.js', 'sfPersonCropCircleFill'],
    bell: ['sfBellFill.js', 'sfBellFill'],
    chevDown: ['sfChevronDown.js', 'sfChevronDown'],
    chevLeft: ['sfChevronLeft.js', 'sfChevronLeft'],
    speaker: ['sfSpeakerWave2Fill.js', 'sfSpeakerWave2Fill'],
    gear: ['sfGearshapeFill.js', 'sfGearshapeFill'],
    check: ['sfCheckmarkCircleFill.js', 'sfCheckmarkCircleFill'],
    pencil: ['sfPencil.js', 'sfPencil'],
    checkmark: ['sfCheckmark.js', 'sfCheckmark'],
    xmark: ['sfXmark.js', 'sfXmark']
  }
  await Promise.all(Object.entries(map).map(async ([k, [file, exp]]) => {
    try {
      const mod = await import(base + file)
      const sym = mod[exp]
      if (sym) {
        ICONS[k] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.viewBox}" fill="currentColor">` +
          sym.svgPathData.map(p => `<path d="${p.d}"/>`).join('') + '</svg>'
      }
    } catch {}
  }))
}

/* ---------- Online U.S. School Database (Official NCES) & Geolocation ---------- */
const NCES_K12_URL = 'https://nces.ed.gov/opengis/rest/services/K12_School_Locations/EDGE_GEOCODE_PUBLICSCH_2223/MapServer/0/query'
const NCES_COLLEGE_URL = 'https://nces.ed.gov/opengis/rest/services/Postsecondary_School_Locations/EDGE_GEOCODE_POSTSECONDARYSCH_1920/MapServer/0/query'

function haversineMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.8
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function cleanSchoolName(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  // Convert ALL CAPS NCES names to readable Title Case
  if (s === s.toUpperCase() && /[A-Z]{3}/.test(s)) {
    return s.toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase())
      .replace(/\b(Of|And|The|At|In|For)\b/g, (m, _, off) => off === 0 ? m : m.toLowerCase())
      .replace(/\b(Hs|Ms|Es|Jr|Sr|St)\b/g, m => m.toUpperCase())
  }
  return s
}

function isRealSchoolName(name) {
  const s = String(name || '').trim()
  if (s.length < 3) return false
  if (/\b(bus\s*loop|bus\s*stop|parking|driveway|alley|street|road|ave|avenue|blvd|lane|court|trail|field|stadium|gymnasium|cafeteria|annex\s*lot)\b/i.test(s)) return false
  return true
}

async function queryNcesSchools(baseUrl, params) {
  const qs = new URLSearchParams({
    outFields: 'NAME,CITY,STATE,LAT,LON',
    returnGeometry: 'false',
    f: 'json',
    ...params
  })
  const resp = await fetchWithTimeout(`${baseUrl}?${qs.toString()}`, {}, 6500)
  if (!resp.ok) return []
  const data = await resp.json()
  return (data.features || []).map(f => f.attributes).filter(Boolean)
}

async function searchUSSchools(query) {
  const q = query.trim()
  if (q.length < 2) return
  schoolLoading = true
  schoolError = ''
  renderSchoolUi()

  try {
    const safeSql = q.toUpperCase().replace(/[^A-Z0-9\s\-]/g, '').trim()
    const seen = new Set()
    const list = []
    const addSchool = (rawName, city, stateCode) => {
      const name = cleanSchoolName(rawName)
      if (!isRealSchoolName(name)) return
      const key = `${name.toLowerCase()}|${(stateCode || '').toLowerCase()}`
      if (seen.has(key)) return
      seen.add(key)
      const loc = [cleanSchoolName(city), (stateCode || '').toUpperCase()].filter(Boolean).join(', ')
      list.push({ name, city: loc, dist: null })
    }

    // 1. Official U.S. Dept. of Education NCES K-12 & College directories (parallel)
    if (safeSql.length >= 2) {
      const where = `UPPER(NAME) LIKE '%${safeSql}%'`
      const [k12, col] = await Promise.all([
        queryNcesSchools(NCES_K12_URL, { where, resultRecordCount: '12' }).catch(() => []),
        queryNcesSchools(NCES_COLLEGE_URL, { where, resultRecordCount: '6' }).catch(() => [])
      ])
      for (const r of [...k12, ...col]) addSchool(r.NAME, r.CITY, r.STATE)
    }

    // 2. Strictly filtered Nominatim fallback ONLY if NCES returned nothing
    if (!list.length) {
      const searchTerm = /school|high|middle|elementary|academy|college|university/i.test(q) ? q : `${q} school`
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&addressdetails=1&limit=15&q=${encodeURIComponent(searchTerm)}`
      const resp = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, 6500)
      if (resp.ok) {
        const data = await resp.json()
        for (const item of data) {
          if (item.class !== 'amenity' || !/^(school|college|university)$/i.test(item.type || '')) continue
          const name = item.name || (item.display_name || '').split(',')[0].trim()
          const addr = item.address || {}
          addSchool(name, addr.city || addr.town || addr.village || addr.county || '', addr.state || '')
        }
      }
    }

    // Prefer High / Middle / Elementary / University matches over generic
    list.sort((a, b) => {
      const score = n => (n.toLowerCase().startsWith(q.toLowerCase()) ? 2 : 0) + (/high|middle|elementary|university|college|academy/i.test(n) ? 1 : 0)
      return score(b.name) - score(a.name)
    })
    schoolResults = list.slice(0, 5)
    if (!schoolResults.length) schoolError = 'No U.S. schools found. Try another name.'
  } catch {
    schoolError = 'Could not reach U.S. school directory. Check connection.'
  } finally {
    schoolLoading = false
    renderSchoolUi()
  }
}

async function fetchWithTimeout(url, opts = {}, ms = 7000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ms)
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function findNearbyUSSchools() {
  if (!('geolocation' in navigator)) {
    schoolError = 'Location not supported on this browser.'
    renderSchoolUi()
    return
  }
  schoolLoading = true
  schoolError = ''
  renderSchoolUi()

  navigator.geolocation.getCurrentPosition(
    async pos => {
      const { latitude: lat, longitude: lon } = pos.coords
      const seen = new Set()
      const list = []

      const addSchool = (rawName, city, elLat, elLon) => {
        const clean = cleanSchoolName(rawName)
        if (!isRealSchoolName(clean)) return
        const key = clean.toLowerCase()
        if (seen.has(key)) return
        seen.add(key)
        const dist = (elLat != null && elLon != null) ? haversineMiles(lat, lon, Number(elLat), Number(elLon)) : null
        list.push({ name: clean, city: city || '', dist })
      }

      // 1. Official NCES spatial bounding-box query (~15 mile radius)
      try {
        const env = `${(lon - 0.22).toFixed(4)},${(lat - 0.18).toFixed(4)},${(lon + 0.22).toFixed(4)},${(lat + 0.18).toFixed(4)}`
        const geoParams = {
          geometry: env,
          geometryType: 'esriGeometryEnvelope',
          inSR: '4326',
          spatialRel: 'esriSpatialRelIntersects',
          resultRecordCount: '25'
        }
        const [k12, col] = await Promise.all([
          queryNcesSchools(NCES_K12_URL, geoParams).catch(() => []),
          queryNcesSchools(NCES_COLLEGE_URL, { ...geoParams, resultRecordCount: '8' }).catch(() => [])
        ])
        for (const r of [...k12, ...col]) {
          const loc = [cleanSchoolName(r.CITY), (r.STATE || '').toUpperCase()].filter(Boolean).join(', ')
          addSchool(r.NAME, loc, r.LAT, r.LON)
        }
      } catch {}

      // 2. Fallback Overpass strictly filtered to amenity=school|college|university
      if (list.length < 3) {
        const q = `[out:json][timeout:10];(nwr["amenity"~"^(school|college|university)$"]["name"](around:16000,${lat},${lon}););out center 20;`
        for (const ep of ['https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter']) {
          if (list.length >= 5) break
          try {
            const resp = await fetchWithTimeout(ep, {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: 'data=' + encodeURIComponent(q)
            }, 6000)
            if (!resp.ok) continue
            const data = await resp.json()
            for (const el of (data.elements || [])) {
              const elLat = el.lat ?? el.center?.lat
              const elLon = el.lon ?? el.center?.lon
              const city = [el.tags?.['addr:city'], el.tags?.['addr:state']].filter(Boolean).join(', ')
              addSchool(el.tags?.name, city, elLat, elLon)
            }
          } catch {}
        }
      }

      list.sort((a, b) => (a.dist ?? 999) - (b.dist ?? 999))
      schoolResults = list.slice(0, 5)
      if (!schoolResults.length) {
        schoolError = 'No nearby schools found. Try searching by name.'
      }
      schoolLoading = false
      renderSchoolUi()
    },
    err => {
      schoolLoading = false
      schoolError = err?.code === 1
        ? 'Location permission denied. Enable Location in Safari / iOS Settings.'
        : 'Could not get location. Search by school name instead.'
      renderSchoolUi()
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
  )
}

function renderSchoolUi() {
  if (!state.onboarded) renderOnboarding()
  else if (activeOverlay?.type === 'school') renderOverlay()
}

/* ---------- Service Worker & Real iOS Notifications ---------- */
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
}

function getNotifState() {
  if (!('Notification' in window)) return isStandalone() ? 'unsupported' : 'needs-install'
  if (Notification.permission === 'granted' || state.notifsEnabled) return 'granted'
  return Notification.permission
}

async function registerSW() {
  if (!('serviceWorker' in navigator)) return
  try {
    swReg = await navigator.serviceWorker.register('./sw.js', { scope: './' })
    navigator.serviceWorker.addEventListener('message', event => {
      if (event.data?.type === 'OPEN_WORD' && event.data.wordId) {
        openNotificationWordSheet(event.data.wordId)
      }
    })
  } catch {}
}

async function requestNotifPermission() {
  if (!('Notification' in window)) {
    showToast('Add to Home Screen for iOS notifications')
    return false
  }
  try {
    const res = await Notification.requestPermission()
    if (res === 'granted') {
      state.notifsEnabled = true
      saveState()
      showToast('Notifications enabled')
      renderAll()
      return true
    }
    showToast(res === 'denied' ? 'Enable in iOS Settings' : 'Permission dismissed')
    return false
  } catch {
    return false
  }
}

function getWordsForTopics(topics) {
  const list = Array.isArray(topics) && topics.length ? topics : ['all']
  const pool = []
  const seen = new Set()
  const add = arr => {
    for (const w of (arr || [])) {
      if (w && !seen.has(w.id)) { seen.add(w.id); pool.push(w) }
    }
  }

  if (list.includes('all')) {
    add(getIndependentWords())
    if (state.schoolConnected) add(getActiveBook().words)
  } else {
    for (const t of list) {
      if (t === 'school') add(getActiveBook().words)
      else if (INDEPENDENT_TRACKS[t]) add(INDEPENDENT_TRACKS[t].words)
    }
  }
  return pool.length ? pool : getFeedWords()
}

function pickWordForReminder(rem) {
  const pool = getWordsForTopics(rem?.topics)
  if (!pool.length) return null

  const recent = new Set((state.remHistory || []).slice(-10))
  let candidates = pool.filter(w => !recent.has(w.id))
  if (!candidates.length) candidates = pool // only if pool has <= 10 words

  // Least-seen algorithm: pick randomly among the words with the lowest view count
  const views = state.wordViews || {}
  let minViews = Infinity
  for (const w of candidates) {
    const v = views[w.id] || 0
    if (v < minViews) minViews = v
  }
  const leastSeen = candidates.filter(w => (views[w.id] || 0) === minViews)
  const picked = leastSeen[Math.floor(Math.random() * leastSeen.length)]

  // Record in last-10 history and increment view count
  if (picked) {
    state.wordViews = { ...views, [picked.id]: (views[picked.id] || 0) + 1 }
    state.remHistory = [...(state.remHistory || []).filter(id => id !== picked.id), picked.id].slice(-10)
    saveState()
  }
  return picked
}

async function sendRealNotification(wordObj, delayMs = 0) {
  const w = wordObj || pickWordForReminder(state.reminders.find(r => r.enabled)) || getFeedWords()[0]
  if (!w) return

  const perm = getNotifState()
  if (perm === 'needs-install') {
    showToast('Share → Add to Home Screen for iOS alerts')
    return
  }
  if (perm === 'default') {
    const ok = await requestNotifPermission()
    if (!ok) return
  } else if (perm === 'denied') {
    showToast('Enable notifications in iOS Settings')
    return
  }

  const payload = {
    title: `${w.word} (${w.pos})`,
    body: `${w.synonyms.slice(0, 3).join(', ')}. ${w.def}`,
    wordId: w.id,
    tag: 'word-' + Date.now()
  }

  const fireNow = async reg => {
    await reg.showNotification(payload.title, {
      body: payload.body,
      icon: './assets/icon-192.png',
      badge: './assets/icon-192.png',
      tag: payload.tag,
      renotify: true,
      silent: false,
      data: { wordId: payload.wordId }
    })
  }

  try {
    const reg = await navigator.serviceWorker.ready
    swReg = reg
    if (delayMs > 0) {
      showToast(`Sending in ${Math.round(delayMs / 1000)}s. Lock your iPhone`)
      if (reg.active) {
        reg.active.postMessage({ type: 'SCHEDULE_NOTIFICATION', delayMs, payload })
      } else {
        setTimeout(() => { fireNow(reg).catch(() => {}) }, delayMs)
      }
      return
    }
    await fireNow(reg)
    if (!state.notifsEnabled) { state.notifsEnabled = true; saveState() }
    showToast(`Sent: ${w.word}`)
  } catch {
    showToast('Open from Home Screen to send iOS alerts')
  }
}

function checkScheduledReminders() {
  if (getNotifState() !== 'granted') return
  const now = new Date()
  let h = now.getHours()
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  const slot = `${h}:${String(now.getMinutes()).padStart(2, '0')} ${ampm}`
  const daySlot = `${now.toDateString()}-${slot}`
  const match = state.reminders.find(r => r.enabled && r.time === slot)
  if (match && lastNotifSlot !== daySlot) {
    lastNotifSlot = daySlot
    sendRealNotification(pickWordForReminder(match), 0)
  }
}

/* ---------- Data Helpers ---------- */
function getActiveBook() {
  return BOOK_LIBRARY[state.activeBookId] || BOOK_LIBRARY.gatsby
}

function getIndependentWords() {
  const stage = state.profile.ageGroup
  if (stage === 'Elementary') return INDEPENDENT_TRACKS.elementary.words

  const chosen = Array.isArray(state.profile.interests) && state.profile.interests.length
    ? state.profile.interests
    : ['everyday']
  const buckets = []

  // Include dedicated level word bank first for Middle School, College, or Adult
  if (LEVEL_WORDS && LEVEL_WORDS[stage]) {
    buckets.push(LEVEL_WORDS[stage])
  }
  for (const id of chosen) {
    const tr = INDEPENDENT_TRACKS[id] || INDEPENDENT_TRACKS.everyday
    if (tr?.words?.length) buckets.push(tr.words)
  }
  if (!buckets.length) return INDEPENDENT_TRACKS.everyday.words

  // Interleave round-robin across level + selected interests
  const out = []
  const seen = new Set()
  const maxLen = Math.max(...buckets.map(b => b.length))
  for (let i = 0; i < maxLen; i++) {
    for (const b of buckets) {
      const w = b[i]
      if (w && !seen.has(w.id)) {
        seen.add(w.id)
        out.push(w)
      }
    }
  }
  return out
}

function getIndependentLabel() {
  if (state.profile.ageGroup === 'Elementary') return 'Elementary'
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []
  if (!chosen.length) return 'Everyday Life'
  const labels = chosen.map(id => (INTEREST_OPTIONS.find(o => o.id === id) || {}).label).filter(Boolean)
  if (labels.length <= 2) return labels.join(', ')
  return `${labels[0]}, ${labels[1]} +${labels.length - 2}`
}

function getAllWords() {
  const all = [...state.customWords]
  for (const b of Object.values(BOOK_LIBRARY)) all.push(...b.words)
  for (const tr of Object.values(INDEPENDENT_TRACKS)) all.push(...tr.words)
  if (LEVEL_WORDS) {
    for (const arr of Object.values(LEVEL_WORDS)) all.push(...arr)
  }
  const seen = new Set()
  return all.filter(w => {
    if (seen.has(w.id)) return false
    seen.add(w.id)
    return true
  })
}

function getWordById(id) {
  return getAllWords().find(w => w.id === id) || getFeedWords()[0]
}

function getEffectiveClass() {
  if (!state.schoolConnected) return state.activeClass === 'all' ? 'all' : 'ind'
  return state.activeClass || 'all'
}

function getFeedWords() {
  const cls = getEffectiveClass()
  let base
  if (cls === 'all') {
    const buckets = [getIndependentWords()]
    if (state.schoolConnected) {
      buckets.unshift(getActiveBook().words)
      buckets.push(BOOK_LIBRARY.apbio.words)
      // Include words from other ELA books too so All genuinely spans all classes
      for (const b of Object.values(BOOK_LIBRARY)) {
        if (b.id !== state.activeBookId && b.id !== 'apbio') buckets.push(b.words)
      }
    }
    const out = []
    const seen = new Set()
    const maxLen = Math.max(...buckets.map(b => b.length))
    for (let i = 0; i < maxLen; i++) {
      for (const b of buckets) {
        const w = b[i]
        if (w && !seen.has(w.id)) { seen.add(w.id); out.push(w) }
      }
    }
    base = out
  } else if (cls === 'ela') {
    // Individual class: show only next 48 hours (max 4 words)
    base = [...state.customWords.filter(w => w.track === 'ela'), ...getActiveBook().words].slice(0, 4)
  } else if (cls === 'bio') {
    base = [...state.customWords.filter(w => w.track === 'bio'), ...BOOK_LIBRARY.apbio.words].slice(0, 4)
  } else {
    base = getIndependentWords()
  }

  if (!base.length || feedShift === 0) return base
  const shift = ((feedShift % base.length) + base.length) % base.length
  return [...base.slice(shift), ...base.slice(0, shift)]
}

function getClassMeta(cls) {
  if (cls === 'all') return { label: 'All', cover: null }
  if (cls === 'ela') {
    const b = getActiveBook()
    return { label: b.subject || 'ELA', cover: b.cover }
  }
  if (cls === 'bio') return { label: 'AP Biology', cover: BOOK_LIBRARY.apbio.cover }
  return { label: 'Independent', cover: null }
}

function getCoverForWord(w) {
  if (!w) return null
  for (const b of Object.values(BOOK_LIBRARY)) {
    if (b.words.some(x => x.id === w.id) || (w.source && w.source.toLowerCase().includes(b.title.toLowerCase().split('·')[0].trim()))) {
      return b.cover
    }
  }
  return null
}

function getCollectionName(w) {
  if (!w) return 'Saved'
  for (const b of Object.values(BOOK_LIBRARY)) {
    if (b.words.some(x => x.id === w.id)) return b.title
  }
  for (const tr of Object.values(INDEPENDENT_TRACKS)) {
    if (tr.words.some(x => x.id === w.id)) return tr.label
  }
  return w.source || 'Saved'
}

function getWordMeta(id) {
  return (WORD_META && WORD_META[id]) || { pron: '', root: '' }
}

function isSaved(id) {
  return state.savedIds.includes(id)
}

function toggleSave(id) {
  if (isSaved(id)) {
    state.savedIds = state.savedIds.filter(x => x !== id)
    showToast('Removed from Saved')
  } else {
    state.savedIds = [id, ...state.savedIds]
    showToast('Saved')
  }
  saveState()
  renderAll()
}

function getDisplayName() {
  const full = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ').trim()
  return full || 'Your Name'
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

function schoolAbbrev(name) {
  const skip = new Set(['of', 'the', 'and', 'at', 'in', 'for', 'a', 'an'])
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'SCHOOL'
  if (parts.length === 1) return parts[0].slice(0, 4).toUpperCase()
  const initials = parts.filter(w => !skip.has(w.toLowerCase())).map(w => w[0].toUpperCase()).join('')
  return (initials || parts[0].slice(0, 3).toUpperCase()).slice(0, 6)
}

function showToast(msg) {
  const el = document.getElementById('toast')
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400)
}

function pickBestVoice() {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices() || []
  const en = voices.filter(v => /^en[-_]US/i.test(v.lang) || /^en/i.test(v.lang))
  if (!en.length) return null
  const preferred = ['ava', 'zoe', 'samantha', 'nicky', 'aaron', 'siri', 'enhanced', 'premium', 'natural']
  for (const key of preferred) {
    const found = en.find(v => v.name.toLowerCase().includes(key))
    if (found) return found
  }
  return en.find(v => /^en[-_]US/i.test(v.lang)) || en[0]
}

function wordAudioSlug(word) {
  return String(word || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function getAudioCtx() {
  try {
    if ('audioSession' in navigator) {
      navigator.audioSession.type = 'transient'
    }
  } catch {}
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (Ctx) audioCtx = new Ctx()
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function clearMediaSession() {
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
    }
  } catch {}
}

function stopAllAudio() {
  if (activeSourceNode) {
    try { activeSourceNode.onended = null; activeSourceNode.stop(); activeSourceNode.disconnect() } catch {}
    activeSourceNode = null
  }
  if (activeSpeakBtn) {
    activeSpeakBtn.classList.remove('speaking')
    activeSpeakBtn = null
  }
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {})
  }
  clearMediaSession()
}

// Ensure iOS never keeps a Lock Screen media player when closing/backgrounding the app
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAllAudio()
})
window.addEventListener('pagehide', stopAllAudio)

async function playAudioBuffer(buffer, btn) {
  const ctx = getAudioCtx()
  if (!ctx || !buffer) return false
  stopAllAudio()
  if (ctx.state === 'suspended') {
    try { await ctx.resume() } catch {}
  }
  return new Promise(resolve => {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(ctx.destination)
    activeSourceNode = src
    activeSpeakBtn = btn || null
    if (btn) btn.classList.add('speaking')
    src.onended = () => {
      if (activeSourceNode === src) activeSourceNode = null
      if (btn) btn.classList.remove('speaking')
      if (activeSpeakBtn === btn) activeSpeakBtn = null
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {})
      }
      resolve(true)
    }
    try {
      src.start(0)
    } catch {
      if (btn) btn.classList.remove('speaking')
      resolve(false)
    }
  })
}

async function decodeWavBlob(blob) {
  const ctx = getAudioCtx()
  if (!ctx || !blob) return null
  try {
    const arr = await blob.arrayBuffer()
    return await ctx.decodeAudioData(arr.slice(0))
  } catch {
    return null
  }
}

async function getPiperSession(showProgress = false) {
  if (piperSession) return piperSession
  if (piperLoading) return piperLoading
  piperLoading = (async () => {
    try {
      const tts = await import('https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5')
      let lastPct = -1
      const session = await tts.TtsSession.create({
        voiceId: PIPER_VOICE_ID,
        progress: p => {
          if (!showProgress || !p || !p.total) return
          const pct = Math.min(99, Math.round((p.loaded / p.total) * 100))
          if (pct - lastPct >= 15) {
            lastPct = pct
            showToast(`Loading voice… ${pct}%`)
          }
        }
      })
      piperSession = session
      return session
    } catch {
      piperLoading = null
      return null
    }
  })()
  return piperLoading
}

async function getCachedPiperBuffer(slug) {
  if (audioBufferCache.has(slug)) return audioBufferCache.get(slug)
  if (!('caches' in window)) return null
  try {
    const cache = await caches.open(CUSTOM_AUDIO_CACHE)
    const match = await cache.match(`./piper-audio/${slug}.wav`)
    if (!match) return null
    const blob = await match.blob()
    const buf = await decodeWavBlob(blob)
    if (buf) audioBufferCache.set(slug, buf)
    return buf
  } catch {
    return null
  }
}

async function loadCachedPiperIndex() {
  if (!('caches' in window)) return
  try {
    const cache = await caches.open(CUSTOM_AUDIO_CACHE)
    const keys = await cache.keys()
    for (const req of keys) {
      const m = req.url.match(/\/piper-audio\/([a-z0-9]+)\.wav$/i)
      if (m) cachedPiperSlugs.add(m[1])
    }
  } catch {}
}

async function savePiperAudio(slug, wavBlob) {
  if (!wavBlob) return null
  if ('caches' in window) {
    try {
      const cache = await caches.open(CUSTOM_AUDIO_CACHE)
      await cache.put(`./piper-audio/${slug}.wav`, new Response(wavBlob, { headers: { 'Content-Type': 'audio/wav' } }))
      cachedPiperSlugs.add(slug)
    } catch {}
  }
  const buf = await decodeWavBlob(wavBlob)
  if (buf) audioBufferCache.set(slug, buf)
  return buf
}

async function generateWordAudio(word, { playNow = false, btn = null, showProgress = false } = {}) {
  const clean = String(word || '').trim()
  const slug = wordAudioSlug(clean)
  if (!slug) return null
  if (playNow) getAudioCtx()

  // 1. Already cached Piper AudioBuffer? (0ms instant, Web Audio API -> no iOS media player!)
  const cached = await getCachedPiperBuffer(slug)
  if (cached) {
    if (playNow) await playAudioBuffer(cached, btn)
    return cached
  }

  // 2. Generate with Piper Neural TTS (fast, natural, free, runs locally in WASM)
  const session = await getPiperSession(showProgress)
  if (session) {
    try {
      const wavBlob = await session.predict(clean)
      const buf = await savePiperAudio(slug, wavBlob)
      if (buf) {
        if (playNow) await playAudioBuffer(buf, btn)
        return buf
      }
    } catch {}
  }

  return null
}

function speakSystem(word, btn) {
  if (!('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(word)
    const best = pickBestVoice()
    if (best) u.voice = best
    u.lang = best?.lang || 'en-US'
    u.rate = 0.92
    if (btn) {
      btn.classList.add('speaking')
      u.onend = u.onerror = () => btn.classList.remove('speaking')
    }
    window.speechSynthesis.speak(u)
  } catch {}
}

async function speakWord(word, btn) {
  const slug = wordAudioSlug(word)
  if (!slug) return
  getAudioCtx()
  if (btn) btn.classList.add('speaking')

  // 1. In-memory decoded AudioBuffer -> 0ms instant, Web Audio API (NO lock screen player!)
  if (audioBufferCache.has(slug)) {
    await playAudioBuffer(audioBufferCache.get(slug), btn)
    return
  }

  // 2. Cache API Piper WAV -> ~2ms, Web Audio API (NO lock screen player!)
  if (cachedPiperSlugs.has(slug)) {
    const cached = await getCachedPiperBuffer(slug)
    if (cached) {
      await playAudioBuffer(cached, btn)
      return
    }
  }

  // 3. If Piper is already warm, synthesize (~150-250ms), cache, and play via Web Audio API
  if (piperSession) {
    const generated = await generateWordAudio(word, { playNow: true, btn })
    if (generated) return
  } else {
    // Warm up Piper in background & cache this word for next time
    getPiperSession(false).then(s => {
      if (s) s.predict(String(word || '').trim()).then(b => savePiperAudio(slug, b)).catch(() => {})
    })
  }

  // 4. Instant system voice fallback (never triggers iOS Lock Screen media player)
  if (btn) btn.classList.remove('speaking')
  speakSystem(word, btn)
}

function extractWordsFromPassage(text) {
  const stop = new Set(['the','and','that','with','from','this','have','were','they','their','there','about','which','would','could','should','where','when','what','into','through','before','after','because','while','being','those','these','under','over','between','without','within','against','during','people','really','little','around','always','never','something','nothing','everything','another','still','every'])
  const raw = (text.match(/\b[A-Za-z]{7,}\b/g) || [])
  const seen = new Set()
  const picked = []
  for (const token of raw) {
    const lower = token.toLowerCase()
    if (stop.has(lower) || seen.has(lower)) continue
    seen.add(lower)
    picked.push(token[0].toUpperCase() + lower.slice(1))
    if (picked.length >= 4) break
  }
  return picked
}

function parseReminderMinutes(timeStr) {
  const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!m) return 8 * 60
  let h = parseInt(m[1], 10) % 12
  if (m[3].toUpperCase() === 'PM') h += 12
  return h * 60 + parseInt(m[2], 10)
}

function getScheduledSlotLabel(slotIndex) {
  const rawTimes = state.reminders.filter(r => r.enabled).map(r => r.time)
  const slots = (rawTimes.length ? rawTimes : ['8:00 AM', '4:00 PM', '7:30 PM'])
    .map(t => ({ t, mins: parseReminderMinutes(t) }))
    .sort((a, b) => a.mins - b.mins)

  const now = new Date()
  const nowMins = now.getHours() * 60 + now.getMinutes()
  // Build chronological upcoming schedule starting from the next upcoming slot today
  const upcoming = []
  for (let day = 0; upcoming.length <= Math.min(slotIndex, 20); day++) {
    for (const s of slots) {
      if (day === 0 && s.mins <= nowMins) continue
      upcoming.push({ day, timeStr: s.t })
    }
  }
  const pick = upcoming[Math.min(Math.max(0, slotIndex), upcoming.length - 1)]
  if (!pick) return 'Today'
  if (pick.day === 0) return `Today · ${pick.timeStr}`
  if (pick.day === 1) return `Tomorrow · ${pick.timeStr}`
  const d = new Date(now)
  d.setDate(now.getDate() + pick.day)
  const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  return `${dayLabel} · ${pick.timeStr}`
}

function getCurriculumClasses() {
  return {
    ela: {
      id: 'ela',
      label: 'ELA 9',
      bookIds: ['gatsby', 'mice', 'mockingbird', 'nineteeneightyfour']
    },
    bio: {
      id: 'bio',
      label: 'AP Biology',
      bookIds: ['apbio']
    }
  }
}

function formatTime(h, m, ap) {
  return `${h}:${String(m).padStart(2, '0')} ${ap}`
}

function describeReminderRule(r) {
  const topics = Array.isArray(r.topics) ? r.topics : ['all']
  if (topics.includes('all')) return 'All your topics'
  const labels = topics.map(t => {
    if (t === 'school') return getActiveBook().title
    return (INTEREST_OPTIONS.find(o => o.id === t) || {}).label || t
  })
  if (labels.length <= 2) return labels.join(', ')
  return `${labels[0]}, ${labels[1]} +${labels.length - 2}`
}

/* ---------- Pager & Draggable Dock Sync ---------- */
function getTabIndex() {
  const i = TABS.indexOf(state.tab)
  return i >= 0 ? i : 0
}

function setPagerPosition(idx, animate = true) {
  const track = document.getElementById('pagerTrack')
  const pill = document.getElementById('dockPill')
  track.classList.toggle('dragging', !animate)
  pill.classList.toggle('dragging', !animate)
  track.style.transform = `translateX(${-idx * 25}%)`
  pill.style.transform = `translateX(${idx * 100}%)`
  document.querySelectorAll('#appDock .dock-btn').forEach((b, i) => {
    b.classList.toggle('on', i === idx)
  })
}

function switchTab(tabName) {
  state.tab = tabName
  saveState()
  setPagerPosition(getTabIndex(), true)
}

/* ---------- Overlay (Word Detail / Teacher / School Finder) ---------- */
function openOverlay(spec) {
  activeOverlay = spec
  renderOverlay()
  const el = document.getElementById('overlayView')
  el.style.transform = ''
  requestAnimationFrame(() => el.classList.add('open'))
}

function closeOverlay() {
  const el = document.getElementById('overlayView')
  el.classList.remove('open', 'dragging')
  el.style.transform = ''
  activeOverlay = null
}

function renderOverlay() {
  const el = document.getElementById('overlayView')
  if (!activeOverlay) return

  if (activeOverlay.type === 'detail') {
    const w = getWordById(activeOverlay.wordId)
    const listIds = Array.isArray(activeOverlay.listIds) && activeOverlay.listIds.length
      ? activeOverlay.listIds
      : getFeedWords().map(x => x.id)
    const idx = listIds.indexOf(w.id)
    const prevId = listIds[(idx - 1 + listIds.length) % listIds.length] || w.id
    const nextId = listIds[(idx + 1 + listIds.length) % listIds.length] || w.id
    const prevW = getWordById(prevId)
    const nextW = getWordById(nextId)
    const saved = isSaved(w.id)
    const cover = getCoverForWord(w)
    const wm = getWordMeta(w.id)
    const enabledCount = state.reminders.filter(r => r.enabled).length
    const schedLabel = activeOverlay.schedLabel || getScheduledSlotLabel(Math.max(0, idx))

    const buildDetailCard = item => {
      const c = getCoverForWord(item)
      const m = getWordMeta(item.id)
      return `
        <div class="src-row">
          ${c ? `<img class="src-cover" src="${c}" alt="">` : ''}
          <div>
            <div class="app-eyebrow">${escapeHtml(item.source)}</div>
            ${item.loc && item.loc.toLowerCase() !== (item.source || '').toLowerCase() ? `<div class="app-pos">${escapeHtml(item.loc)}</div>` : ''}
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
            <div class="app-word">${escapeHtml(item.word)}</div>
            <div class="app-pos">${escapeHtml(item.pos)}</div>
          </div>
          <button class="speak-btn" data-action="speak" data-word="${escapeHtml(item.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
        </div>
        ${m.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(m.pron)}/</div>` : ''}
        <div class="app-def">${escapeHtml(item.def)}</div>
        ${item.quote ? `<div class="quote-box"><i>"${escapeHtml(item.quote)}"</i></div>` : ''}
        <div class="app-syn"><b>Synonyms:</b> ${escapeHtml(item.synonyms.join(', '))}</div>
        ${m.root ? `<div class="root-note"><b>Origin</b>${escapeHtml(m.root)}</div>` : ''}
      `
    }

    el.innerHTML = `
      <div class="app-head">
        <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
        <div class="app-pill">${escapeHtml(schedLabel)}</div>
      </div>
      <div class="swipe-deck" id="detailSwipeDeck">
        <div class="app-card swipe-ghost" id="detailGhostPrev">${buildDetailCard(prevW)}</div>
        <div class="app-card swipe-ghost" id="detailGhostNext">${buildDetailCard(nextW)}</div>
        <div class="app-card swipe-card" id="detailWordCard">${buildDetailCard(w)}</div>
      </div>
      <div class="app-item" data-action="open-reminders">
        <div>
          <div class="w" style="font-size:16px">Reminders</div>
          <div class="s">${enabledCount} active</div>
        </div>
        <span class="tag">EDIT</span>
      </div>
      <div class="app-item" data-action="toggle-save" data-id="${w.id}">
        <div>
          <div class="w" style="font-size:16px">${saved ? 'Saved' : 'Save Word'}</div>
          <div class="s">${state.recalledIds.includes(w.id) ? 'Recalled' : escapeHtml(w.source)}</div>
        </div>
        <span class="saved-status-ic ${state.recalledIds.includes(w.id) ? 'done' : ''}"><span class="ic">${state.recalledIds.includes(w.id) ? ICONS.check : ICONS.saved}</span></span>
      </div>
      <div class="app-btns" style="margin-top:2px">
        <button class="app-btn p" data-action="quiz" data-id="${w.id}">Test Recall</button>
        <button class="app-btn" id="detailNextBtn">Next Word</button>
      </div>
    `
    el.querySelector('#detailNextBtn').onclick = () => {
      activeOverlay = { type: 'detail', wordId: nextW.id, listIds }
      renderOverlay()
    }
    attachDetailDeckSwipe(el.querySelector('#detailSwipeDeck'), listIds.length > 1, dir => {
      activeOverlay = { type: 'detail', wordId: dir > 0 ? nextW.id : prevW.id, listIds }
      renderOverlay()
    })
    bindCommonHandlers(el)
  } else if (activeOverlay.type === 'teacher') {
    const book = getActiveBook()
    el.innerHTML = `
      <div class="app-head">
        <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
        <div class="app-pill ${state.districtContract ? 'red' : ''}">${state.districtContract ? 'DISTRICT' : 'FREE'}</div>
      </div>
      <div class="app-brand" style="font-size:26px">Teacher Studio</div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="app-eyebrow">Book Sync</div>
          <button class="chip-btn ${state.districtContract ? 'on' : ''}" data-taction="toggle-tier">
            ${state.districtContract ? 'District Sync ✓' : 'Manual ($0)'}
          </button>
        </div>
        ${state.districtContract ? `
          <select class="app-select" data-taction="pick-book">
            ${Object.values(BOOK_LIBRARY).map(b => `<option value="${b.id}" ${b.id === state.activeBookId ? 'selected' : ''}>${escapeHtml(b.title)} (${escapeHtml(b.chapters)})</option>`).join('')}
          </select>
        ` : `<div class="app-pos">Book auto-sync requires District Sync. Add words manually below.</div>`}
        <div>
          <div class="app-pos" style="margin-bottom:5px">DELIVERY</div>
          <div class="app-seg">
            <button class="${state.deliveryMode === 'random' ? 'on' : ''}" data-taction="delivery" data-mode="random">Random</button>
            <button class="${state.deliveryMode === 'ordered' ? 'on' : ''}" data-taction="delivery" data-mode="ordered">In Order</button>
            <button class="${state.deliveryMode === 'scheduled' ? 'on' : ''}" data-taction="delivery" data-mode="scheduled">Scheduled</button>
          </div>
        </div>
        <button class="app-btn p" data-taction="send-class" style="width:100%">Send to Class (${book.words.length})</button>
        <details style="border-top:1px solid var(--line);padding-top:10px">
          <summary class="app-pos" style="cursor:pointer;color:var(--ink)">Extract from passage ▾</summary>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
            <textarea class="app-textarea" id="tPassage" placeholder="Paste a paragraph..."></textarea>
            <button class="app-btn" data-taction="extract-passage" style="width:100%">Extract Words</button>
          </div>
        </details>
      </div>
      <div class="app-eyebrow" style="color:var(--mute)">Add Word</div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:9px">
        <input class="app-input" id="tWord" placeholder="Word">
        <input class="app-input" id="tDef" placeholder="Definition">
        <input class="app-input" id="tSyn" placeholder="Simpler synonyms (comma separated)">
        <button class="app-btn saved" data-taction="add-word" style="width:100%;margin-top:2px">Add to Class</button>
      </div>
      ${state.customWords.length ? `
        <div class="app-eyebrow" style="color:var(--mute)">Custom Book Words (${state.customWords.length})</div>
        <div class="app-list" id="teacherCustomList">
          ${state.customWords.map(w => `
            <div class="swipe-del-wrap" data-swipe-id="${w.id}">
              <div class="swipe-del-bg" data-del-btn="${w.id}">Delete</div>
              <div class="app-item swipe-del-fg" style="cursor:default">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(w.word)}</div>
                  <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</div>
                </div>
                <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Play audio"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `
    bindCommonHandlers(el)
    bindTeacherHandlers(el)
  } else if (activeOverlay.type === 'school') {
    el.innerHTML = `
      <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
      <div class="app-brand" style="font-size:26px">Find School</div>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="schoolSearchInput" placeholder="Search U.S. schools..." value="${escapeHtml(schoolQuery)}">
        <button class="app-btn p" id="schoolSearchBtn" style="flex:none;padding:0 16px">Go</button>
      </div>
      <button class="app-btn" id="schoolNearBtn" style="width:100%">Use My Location (Nearest Schools)</button>
      ${schoolLoading ? `<div class="app-pos" style="text-align:center;padding:14px">Searching U.S. schools...</div>` : ''}
      ${schoolError ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(schoolError)}</div>` : ''}
      <div class="school-results" style="max-height:none">
        ${schoolResults.map((s, i) => `
          <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-sidx="${i}">
            <div>
              <b>${escapeHtml(s.name)}</b>
              <small>${escapeHtml(s.city || 'United States')}</small>
            </div>
            ${s.dist != null ? `<span class="mono" style="font-size:12px;color:var(--red)">${s.dist.toFixed(1)} mi</span>` : ''}
          </button>
        `).join('')}
      </div>
      ${state.profile.school ? `<button class="app-btn" id="clearSchoolBtn" style="width:100%">Remove School (Independent)</button>` : ''}
    `
    bindCommonHandlers(el)
    bindSchoolPickerHandlers(el, () => {
      closeOverlay()
      renderAll()
    })
    const clr = el.querySelector('#clearSchoolBtn')
    if (clr) clr.onclick = () => {
      state.profile.school = ''
      state.profile.schoolCity = ''
      state.schoolConnected = false
      state.activeClass = 'ind'
      saveState()
      closeOverlay()
      renderAll()
    }
  }
}

function bindSchoolPickerHandlers(root, onPick) {
  const inp = root.querySelector('#schoolSearchInput')
  const go = root.querySelector('#schoolSearchBtn')
  const near = root.querySelector('#schoolNearBtn')
  if (inp) {
    inp.oninput = e => { schoolQuery = e.target.value }
    inp.onkeydown = e => { if (e.key === 'Enter') searchUSSchools(inp.value) }
  }
  if (go) go.onclick = () => searchUSSchools(inp?.value || schoolQuery)
  if (near) near.onclick = () => findNearbyUSSchools()
  root.querySelectorAll('[data-sidx]').forEach(btn => {
    btn.onclick = () => {
      const s = schoolResults[Number(btn.dataset.sidx)]
      if (!s) return
      state.profile.school = s.name
      state.profile.schoolCity = s.city || ''
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      showToast(s.name)
      onPick()
    }
  })
}

/* ---------- Avatar Upload & Bottom Dock Profile Circle ---------- */
function cleanUsername(v) {
  return String(v || '').replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 24)
}

function syncDockAvatar() {
  const el = document.getElementById('dockAvatar')
  if (!el) return
  if (state.profile.avatar) {
    el.classList.add('has-photo')
    el.innerHTML = `<img src="${state.profile.avatar}" alt="">`
  } else {
    el.classList.remove('has-photo')
    el.innerHTML = `<span class="ic">${ICONS.prof}</span>`
  }
}

function triggerAvatarUpload() {
  const inp = document.getElementById('avatarFileInput')
  if (inp) {
    inp.value = ''
    inp.click()
  }
}

function openCropSheet(img) {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:21px">Crop Photo</div>
      <button class="sheet-icon-btn" id="cropCancelBtn" aria-label="Cancel"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="crop-stage" id="cropStage">
      <canvas id="cropCanvas" width="220" height="220"></canvas>
    </div>
    <div class="crop-zoom-row">
      <span class="app-pos">ZOOM</span>
      <input type="range" id="cropZoom" min="1" max="3" step="0.02" value="1">
    </div>
    <button class="app-btn p" id="cropSaveBtn" style="width:100%">Save Photo</button>
  `

  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  const canvas = content.querySelector('#cropCanvas')
  const ctx = canvas.getContext('2d')
  const stage = content.querySelector('#cropStage')
  const zoomInp = content.querySelector('#cropZoom')

  const S = 220
  const baseScale = Math.max(S / img.width, S / img.height)
  let zoom = 1
  let ox = 0
  let oy = 0

  const clampOffsets = () => {
    const dw = img.width * baseScale * zoom
    const dh = img.height * baseScale * zoom
    const maxX = Math.max(0, (dw - S) / 2)
    const maxY = Math.max(0, (dh - S) / 2)
    ox = Math.max(-maxX, Math.min(maxX, ox))
    oy = Math.max(-maxY, Math.min(maxY, oy))
  }

  const draw = () => {
    clampOffsets()
    const dw = img.width * baseScale * zoom
    const dh = img.height * baseScale * zoom
    ctx.clearRect(0, 0, S, S)
    ctx.drawImage(img, (S - dw) / 2 + ox, (S - dh) / 2 + oy, dw, dh)
  }

  draw()

  let dragging = false, sx = 0, sy = 0, sox = 0, soy = 0
  stage.addEventListener('pointerdown', e => {
    e.stopPropagation()
    dragging = true
    sx = e.clientX; sy = e.clientY
    sox = ox; soy = oy
    stage.setPointerCapture?.(e.pointerId)
  })
  stage.addEventListener('pointermove', e => {
    if (!dragging) return
    e.stopPropagation()
    ox = sox + (e.clientX - sx)
    oy = soy + (e.clientY - sy)
    draw()
  })
  const stopDrag = () => { dragging = false }
  stage.addEventListener('pointerup', stopDrag)
  stage.addEventListener('pointercancel', stopDrag)

  zoomInp.oninput = e => {
    zoom = Number(e.target.value)
    draw()
  }

  content.querySelector('#cropCancelBtn').onclick = closeSheet
  content.querySelector('#cropSaveBtn').onclick = () => {
    state.profile.avatar = canvas.toDataURL('image/jpeg', 0.86)
    saveState()
    syncDockAvatar()
    renderProfilePane()
    closeSheet()
    showToast('Photo saved')
  }
}

function handleAvatarFile(file) {
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => openCropSheet(img)
    img.src = reader.result
  }
  reader.readAsDataURL(file)
}

/* ---------- Interactive Notification Landing Sheet ---------- */
function openNotificationWordSheet(wordId) {
  const w = getWordById(wordId)
  if (!w) return
  const wm = getWordMeta(w.id)
  const saved = isSaved(w.id)
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(w.source)}</div>
      <button class="sheet-icon-btn" id="notifCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
        <div class="serif" style="font-size:32px;line-height:1.1">${escapeHtml(w.word)}</div>
        <div class="app-pos">${escapeHtml(w.pos)}</div>
      </div>
      <button class="speak-btn" id="notifSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
    </div>
    ${wm.pron ? `<div class="app-pos" style="margin-top:-8px">/${escapeHtml(wm.pron)}/</div>` : ''}
    <div class="app-def" style="margin:2px 0">${escapeHtml(w.def)}</div>
    <div class="app-syn" style="padding-top:10px"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
    <div class="app-btns" style="margin-top:4px">
      <button class="app-btn ${saved ? 'saved' : ''}" id="notifSaveBtn"><span class="ic">${ICONS.saved}</span>${saved ? 'Saved' : 'Save'}</button>
      <button class="app-btn p" id="notifGoBtn">Open Word →</button>
    </div>
  `

  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#notifCloseBtn').onclick = closeSheet
  const sp = content.querySelector('#notifSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)
  content.querySelector('#notifSaveBtn').onclick = () => {
    toggleSave(w.id)
    openNotificationWordSheet(w.id)
  }
  content.querySelector('#notifGoBtn').onclick = () => {
    closeSheet()
    const now = new Date()
    let h = now.getHours()
    const ap = h >= 12 ? 'PM' : 'AM'
    h = h % 12 || 12
    const nowStr = `Today · ${h}:${String(now.getMinutes()).padStart(2, '0')} ${ap}`
    openOverlay({ type: 'detail', wordId: w.id, listIds: getFeedWords().map(x => x.id), schedLabel: nowStr })
  }
}

function formatLiveTimeInput(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '')
  if (!digits) return ''
  let out = ''
  for (let i = 0; i < digits.length; i++) {
    const ch = digits[i]
    const n = parseInt(ch, 10)
    if (out.length === 0) {
      if (n === 0) continue // no leading zero hour
      out += ch
    } else if (out.length === 1) {
      const first = parseInt(out[0], 10)
      if (first === 1 && n <= 2) {
        out += ch // 10, 11, 12
      } else if (n <= 5) {
        out += ':' + ch // e.g. 5 + 3 -> 5:3
      }
      // else ignore invalid minute tens (6-9) like 5:9!
    } else if (!out.includes(':')) {
      // out is 10, 11, or 12 -> next digit must be 0..5
      if (n <= 5) out += ':' + ch
    } else {
      const afterColon = out.split(':')[1]
      if (afterColon.length === 0) {
        if (n <= 5) out += ch
      } else if (afterColon.length === 1) {
        out += ch
      }
    }
  }
  return out
}

function parseTypedTime(raw) {
  const formatted = formatLiveTimeInput(raw)
  if (!formatted) return
  if (formatted.includes(':')) {
    const [hs, ms] = formatted.split(':')
    const h = parseInt(hs, 10)
    const m = parseInt((ms || '0').padEnd(2, '0').slice(0, 2), 10)
    if (h >= 1 && h <= 12) remHour = h
    if (m >= 0 && m <= 59) remMin = m
  } else {
    const h = parseInt(formatted, 10)
    if (h >= 1 && h <= 12) { remHour = h; remMin = 0 }
  }
}

function attachReminderSwipe(wrap, remId) {
  const row = wrap.querySelector('.rem-row')
  const delBg = wrap.querySelector('.rem-delete-bg')
  if (!row) return
  let sx = 0, sy = 0, dx = 0, active = false, locked = null, revealed = false

  const deleteNow = () => {
    row.style.transform = 'translateX(-110%)'
    wrap.style.transition = 'max-height .2s ease, opacity .2s ease'
    wrap.style.maxHeight = wrap.offsetHeight + 'px'
    requestAnimationFrame(() => {
      wrap.style.maxHeight = '0px'
      wrap.style.opacity = '0'
    })
    setTimeout(() => {
      state.reminders = state.reminders.filter(x => x.id !== remId)
      saveState()
      renderAll()
      openRemindersModal()
    }, 200)
  }

  if (delBg) delBg.onclick = deleteNow

  const start = (x, y, target) => {
    if (target?.closest('.sq-toggle')) return
    sx = x; sy = y; dx = revealed ? -78 : 0; active = true; locked = null
  }
  const move = (x, y, e) => {
    if (!active) return
    const curDx = x - sx
    const curDy = y - sy
    if (locked === null && (Math.abs(curDx) > 7 || Math.abs(curDy) > 10)) {
      locked = Math.abs(curDx) >= Math.abs(curDy) * 0.7 ? 'h' : 'v'
      if (locked === 'h') row.classList.add('dragging')
    }
    if (locked === 'h') {
      if (e && e.cancelable) e.preventDefault()
      const base = revealed ? -78 : 0
      dx = Math.min(0, Math.max(-wrap.offsetWidth, base + curDx))
      row.style.transform = `translateX(${dx}px)`
    }
  }
  const end = () => {
    if (!active) return
    active = false
    row.classList.remove('dragging')
    if (locked === 'h') {
      const w = wrap.offsetWidth || 320
      if (dx < -w * 0.42) {
        deleteNow()
      } else if (dx < -46) {
        revealed = true
        row.style.transform = 'translateX(-78px)'
      } else {
        revealed = false
        row.style.transform = 'translateX(0)'
      }
    }
    locked = null
  }

  row.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
  row.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
  row.addEventListener('touchend', end)
  row.addEventListener('touchcancel', end)
  row.addEventListener('mousedown', e => start(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (active && e.buttons === 1) move(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', end)
}

/* ---------- Compact Redesigned Reminders Sheet ---------- */
function openRemindersModal() {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const perm = getNotifState()
  const showHint = !state.seenRemSwipeHint && state.reminders.length > 0

  const topicChoices = [
    { id: 'all', label: 'All Topics' },
    ...(state.schoolConnected ? [{ id: 'school', label: getActiveBook().title }] : []),
    ...INTEREST_OPTIONS
  ]

  sheet.classList.add('tall', 'fixed-scroll')
  sheet.classList.remove('lock-scroll')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex:none">
      <div class="serif" style="font-size:22px">Reminders</div>
      <button class="sheet-icon-btn confirm" id="closeRemBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    ${perm === 'needs-install' ? `<div class="notif-status" style="flex:none"><b>iOS Alerts:</b> Share → <b>Add to Home Screen</b>, then open from your Home Screen.</div>` : ''}
    ${perm === 'default' ? `<button class="app-btn p" id="enableNotifBtn" style="width:100%;flex:none">Enable iOS Notifications</button>` : ''}

    <div class="rem-composer" style="flex:none">
      <div class="rem-composer-top">
        ${!remWheelOpen ? `
          <button class="rem-time-pill" id="openTimeEditBtn">
            <b>${formatTime(remHour, remMin, remAmpm)}</b>
            <small>Edit</small>
          </button>
        ` : `
          <div class="rem-time-edit">
            <input class="rem-time-input" id="remTimeInput" inputmode="numeric" maxlength="5" value="${remHour}:${String(remMin).padStart(2, '0')}" aria-label="Time">
            <button class="ampm-btn" id="ampmToggleBtn" type="button">${remAmpm}</button>
            <button class="sheet-icon-btn confirm" id="saveTypedTimeBtn" style="width:28px;height:28px" aria-label="Save time"><span class="ic" style="height:12px">${ICONS.checkmark}</span></button>
          </div>
        `}
        <button class="app-btn p" id="addRemBtn" style="padding:10px 18px;border-radius:14px">+ Add</button>
      </div>

      <div>
        <div class="app-pos" style="margin-bottom:6px;text-align:center">TOPICS</div>
        <div class="topic-strip">
          ${topicChoices.map(t => `
            <button class="subset-chip ${remTopics.includes(t.id) ? 'on' : ''}" data-rtopic="${t.id}">${escapeHtml(t.label)}</button>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="app-pos" style="flex:none">ACTIVE (${state.reminders.length})</div>
    <div class="rem-list-scroll" id="remListScroll">
      ${state.reminders.length ? state.reminders.map((r, idx) => `
        <div class="rem-swipe-wrap ${showHint && idx === 0 ? 'hint-demo' : ''}" data-remwrap="${r.id}">
          <div class="rem-delete-bg">Delete</div>
          <div class="rem-row">
            <div>
              <div class="rtime">${escapeHtml(r.time)}</div>
              <div class="rmeta">${escapeHtml(describeReminderRule(r))}</div>
            </div>
            <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-toggle-rem="${r.id}" aria-label="Toggle reminder"></button>
          </div>
          ${showHint && idx === 0 ? '<span class="rem-finger-dot" aria-hidden="true"></span>' : ''}
        </div>
      `).join('') : `<div class="app-pos" style="text-align:center;padding:12px">No reminders yet</div>`}
    </div>
  `

  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  if (showHint) {
    state.seenRemSwipeHint = true
    saveState()
  }

  content.querySelector('#closeRemBtn').onclick = closeSheet
  const enBtn = content.querySelector('#enableNotifBtn')
  if (enBtn) enBtn.onclick = async () => { await requestNotifPermission(); openRemindersModal() }

  const openEditBtn = content.querySelector('#openTimeEditBtn')
  if (openEditBtn) openEditBtn.onclick = () => { remWheelOpen = true; openRemindersModal() }

  if (remWheelOpen) {
    const inp = content.querySelector('#remTimeInput')
    const apBtn = content.querySelector('#ampmToggleBtn')
    const okBtn = content.querySelector('#saveTypedTimeBtn')
    if (inp) {
      inp.focus()
      inp.select()
      inp.oninput = () => {
        const clean = formatLiveTimeInput(inp.value)
        if (inp.value !== clean) inp.value = clean
      }
      inp.onkeydown = e => {
        if (e.key === 'Enter') {
          parseTypedTime(inp.value)
          remWheelOpen = false
          openRemindersModal()
        }
      }
    }
    if (apBtn) apBtn.onclick = () => {
      if (inp) parseTypedTime(inp.value)
      remAmpm = remAmpm === 'AM' ? 'PM' : 'AM'
      apBtn.textContent = remAmpm
    }
    if (okBtn) okBtn.onclick = () => {
      if (inp) parseTypedTime(inp.value)
      remWheelOpen = false
      openRemindersModal()
    }
  }

  content.querySelectorAll('[data-rtopic]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.rtopic
      if (id === 'all') {
        remTopics = ['all']
      } else {
        const next = remTopics.filter(x => x !== 'all')
        if (next.includes(id)) {
          const filtered = next.filter(x => x !== id)
          remTopics = filtered.length ? filtered : ['all']
        } else {
          remTopics = [...next, id]
        }
      }
      // Update chip active states in place without rebuilding/resetting horizontal scroll!
      content.querySelectorAll('[data-rtopic]').forEach(b => {
        b.classList.toggle('on', remTopics.includes(b.dataset.rtopic))
      })
    }
  })

  const addBtn = content.querySelector('#addRemBtn')
  if (addBtn) {
    addBtn.onclick = () => {
      const inp = content.querySelector('#remTimeInput')
      if (inp) parseTypedTime(inp.value)
      state.reminders = [
        ...state.reminders,
        {
          id: 'r-' + Date.now(),
          time: formatTime(remHour, remMin, remAmpm),
          topics: [...remTopics],
          enabled: true
        }
      ]
      remWheelOpen = false
      saveState()
      renderAll()
      openRemindersModal()
    }
  }

  content.querySelectorAll('[data-toggle-rem]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const r = state.reminders.find(x => x.id === btn.dataset.toggleRem)
      if (r) {
        r.enabled = !r.enabled
        btn.classList.toggle('on', r.enabled)
        saveState()
        renderAll()
      }
    }
  })

  content.querySelectorAll('[data-remwrap]').forEach(wrap => {
    attachReminderSwipe(wrap, wrap.dataset.remwrap)
  })
}

/* ---------- Settings Bottom Sheet (Account + Dev Section) ---------- */
async function checkForAppUpdate() {
  updateStatus = 'Checking for updates…'
  updateAvailable = false
  openSettingsSheet()
  try {
    if (swReg) await swReg.update().catch(() => {})
    let remoteBuild = ''
    try {
      const resp = await fetch(`./sw.js?t=${Date.now()}`, { cache: 'no-store' })
      if (resp.ok) {
        const txt = await resp.text()
        const m = txt.match(/CACHE_NAME\s*=\s*['"]([^'"]+)['"]/)
        if (m) remoteBuild = m[1]
      }
    } catch {}
    const hasWaiting = Boolean(swReg?.waiting || swReg?.installing)
    const newerRemote = Boolean(remoteBuild && remoteBuild !== APP_BUILD)
    if (hasWaiting || newerRemote) {
      updateAvailable = true
      const tag = remoteBuild ? remoteBuild.replace('vocabulum-pwa-', '') : 'new'
      updateStatus = `Update ready (${tag})`
    } else {
      updateAvailable = false
      updateStatus = `Up to date (v${APP_VERSION})`
    }
  } catch {
    updateStatus = 'Could not check for updates (offline)'
  }
  openSettingsSheet()
}

async function applyAppUpdate() {
  showToast('Updating Vocabulum…')
  try {
    if (swReg?.waiting) {
      swReg.waiting.postMessage({ type: 'SKIP_WAITING' })
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.filter(k => k !== CUSTOM_AUDIO_CACHE).map(k => caches.delete(k)))
    }
    if (swReg) await swReg.update().catch(() => {})
  } catch {}
  setTimeout(() => location.reload(), 250)
}

function openSettingsSheet() {
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  const perm = getNotifState()

  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-brand" style="font-size:26px">Settings</div>
      <button class="sheet-icon-btn confirm" id="closeSetBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div>
      <div class="app-pos" style="margin-bottom:6px">APPEARANCE</div>
      <div class="app-seg">
        <button class="${(state.theme || 'system') === 'system' ? 'on' : ''}" data-theme-opt="system">System</button>
        <button class="${state.theme === 'light' ? 'on' : ''}" data-theme-opt="light">Light</button>
        <button class="${state.theme === 'dark' ? 'on' : ''}" data-theme-opt="dark">Dark</button>
      </div>
    </div>

    <div>
      <div class="app-pos" style="margin-bottom:5px">USERNAME</div>
      <div class="at-input-wrap">
        <span>@</span>
        <input id="setUsername" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
      </div>
    </div>

    <div class="name-row">
      <div>
        <div class="app-pos" style="margin-bottom:5px">FIRST NAME</div>
        <input class="app-input" id="setFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
      </div>
      <div>
        <div class="app-pos" style="margin-bottom:5px">LAST NAME</div>
        <input class="app-input" id="setLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
      </div>
    </div>

    <div class="app-btns" style="margin-top:0">
      <button class="app-btn" id="setPhotoBtn">${state.profile.avatar ? 'Change Photo' : 'Upload Photo'}</button>
      <button class="app-btn" id="setSchoolBtn">${state.profile.school ? 'Change School' : 'Find School'}</button>
    </div>
    ${state.profile.avatar ? `<button class="app-btn" id="rmPhotoBtn" style="width:100%">Remove Photo</button>` : ''}

    <div class="dev-section">
      <div class="app-eyebrow">About</div>
      <div class="about-card">
        <div style="display:flex;align-items:center;gap:12px">
          <img src="assets/icon-192.png" alt="Vocabulum" style="width:42px;height:42px;border-radius:11px;border:1px solid var(--line)">
          <div>
            <div class="serif" style="font-size:18px;line-height:1.15">Vocabulum</div>
            <div class="app-pos" style="margin-top:2px">Daily English &amp; curriculum vocabulary</div>
          </div>
        </div>
        <div class="about-row"><span>Version</span><span class="mono">v${APP_VERSION}</span></div>
        <div class="about-row"><span>Build</span><span class="mono">${APP_BUILD.replace('vocabulum-pwa-', '')}</span></div>
        <div class="about-row"><span>Voice Engine</span><span>Piper Neural (On-Device)</span></div>
        <div class="about-row"><span>Storage</span><span>100% Local &amp; Private</span></div>
        ${updateStatus ? `<div class="app-pos" style="color:${updateAvailable ? 'var(--red)' : 'var(--mute)'}">${escapeHtml(updateStatus)}</div>` : ''}
        <div class="app-btns" style="margin-top:2px">
          <button class="app-btn" id="checkUpdateBtn">Check for Updates</button>
          ${updateAvailable ? `<button class="app-btn p" id="applyUpdateBtn">Update Now</button>` : ''}
        </div>
      </div>
    </div>

    <div class="dev-section">
      <div class="app-eyebrow">Dev</div>
      <button class="app-btn" id="devIntroBtn" style="width:100%">Redo Intro</button>
      ${perm === 'granted' ? `
        <div class="app-btns" style="margin-top:0">
          <button class="app-btn" id="devNotifNow">Test Notif Now</button>
          <button class="app-btn p" id="devNotif5s">Test in 5s</button>
        </div>
      ` : `
        <button class="app-btn p" id="devEnableNotif" style="width:100%">Enable iOS Notifications</button>
      `}
      <div class="app-btns" style="margin-top:0">
        <button class="app-btn" id="devNotifSheet">Preview Alert UI</button>
        <button class="app-btn" id="devWelcomeBtn">Test Welcome</button>
      </div>
      <button class="app-btn" id="devResetBtn" style="width:100%;color:var(--red)">Reset Local Data</button>
    </div>
  `

  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#closeSetBtn').onclick = closeSheet
  content.querySelectorAll('[data-theme-opt]').forEach(btn => {
    btn.onclick = () => {
      state.theme = btn.dataset.themeOpt
      saveState()
      applyTheme()
      openSettingsSheet()
    }
  })
  content.querySelector('#checkUpdateBtn').onclick = checkForAppUpdate
  const appUpd = content.querySelector('#applyUpdateBtn')
  if (appUpd) appUpd.onclick = applyAppUpdate
  content.querySelector('#setUsername').oninput = e => {
    state.profile.username = cleanUsername(e.target.value)
    e.target.value = state.profile.username
    saveState()
    renderProfilePane()
  }
  content.querySelector('#setFirst').oninput = e => {
    state.profile.firstName = e.target.value
    saveState()
    renderProfilePane()
  }
  content.querySelector('#setLast').oninput = e => {
    state.profile.lastName = e.target.value
    saveState()
    renderProfilePane()
  }
  content.querySelector('#setPhotoBtn').onclick = () => { closeSheet(); triggerAvatarUpload() }
  content.querySelector('#setSchoolBtn').onclick = () => { closeSheet(); openOverlay({ type: 'school' }) }
  const rmBtn = content.querySelector('#rmPhotoBtn')
  if (rmBtn) rmBtn.onclick = () => {
    state.profile.avatar = ''
    saveState()
    syncDockAvatar()
    renderProfilePane()
    openSettingsSheet()
  }

  content.querySelector('#devIntroBtn').onclick = () => {
    closeSheet()
    onboardStep = 0
    state.onboarded = false
    renderOnboarding()
  }
  const dnNow = content.querySelector('#devNotifNow')
  if (dnNow) dnNow.onclick = () => { closeSheet(); sendRealNotification(null, 0) }
  const dn5s = content.querySelector('#devNotif5s')
  if (dn5s) dn5s.onclick = () => { closeSheet(); sendRealNotification(null, 5000) }
  const dnEn = content.querySelector('#devEnableNotif')
  if (dnEn) dnEn.onclick = async () => { await requestNotifPermission(); openSettingsSheet() }
  content.querySelector('#devNotifSheet').onclick = () => {
    const w = pickWordForReminder(state.reminders[0]) || getFeedWords()[0]
    if (w) openNotificationWordSheet(w.id)
  }
  content.querySelector('#devWelcomeBtn').onclick = () => {
    closeSheet()
    showToast(`Welcome back${state.profile.firstName ? ', ' + state.profile.firstName : ''}`)
  }

  content.querySelector('#devResetBtn').onclick = () => {
    localStorage.removeItem(STORAGE_KEY)
    state = structuredClone(DEFAULT_STATE)
    saveState()
    closeSheet()
    syncDockAvatar()
    onboardStep = 0
    renderAll()
    renderOnboarding()
    showToast('Reset complete')
  }
}

/* ---------- Recall Quiz & Review Deck (Full-Screen Practice) ---------- */
function closeSheet() {
  const bd = document.getElementById('sheetBackdrop')
  bd.classList.remove('open', 'fullscreen-mode')
  const sheet = document.getElementById('sheet')
  sheet.classList.remove('dragging', 'tall', 'lock-scroll', 'fixed-scroll', 'fullscreen')
  sheet.style.transform = ''
  remWheelOpen = false
}

function getExampleSentence(w, maskWord = false) {
  let text = (w.quote || '').trim()
  if (!text) {
    const word = String(w.word || '').trim()
    const lower = word.toLowerCase()
    const pos = String(w.pos || '').toLowerCase()
    if (pos.startsWith('adj')) text = `Their ${lower} approach stood out right away.`
    else if (pos.startsWith('v')) text = `We decided to ${lower} before making the final call.`
    else if (pos.startsWith('adv')) text = `She handled the situation ${lower}.`
    else text = `The ${lower} became the main focus of the discussion.`
  }
  if (maskWord && w.word) {
    const esc = String(w.word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    text = text.replace(new RegExp(`\\b${esc}\\w*\\b`, 'gi'), '______')
  }
  return text
}

function openRecallQuiz(wordId) {
  const w = getWordById(wordId)
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')

  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode')

  const letters = ['A', 'B', 'C', 'D']
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">Test Recall</div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="speak-btn" id="quizSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
        <button class="sheet-icon-btn" id="rqCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
    </div>
    <div class="prac-stage" style="gap:12px">
      <div class="app-pos">PICK SIMPLER SYNONYMS</div>
      <div class="sheet-title" style="font-size:34px;margin:0">${escapeHtml(w.word)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="app-pos">${escapeHtml(w.pos)}</div>
        <button class="example-btn" id="rqExampleBtn">Example</button>
      </div>
      <div id="rqExampleWrap"></div>
      <div class="quiz-grid" style="margin-top:4px">
        ${options.map((opt, i) => `
          <button class="quiz-tile" data-oid="${opt.id}">
            <span class="qt-letter">${letters[i]}</span>
            <span>${escapeHtml(opt.synonyms.slice(0, 3).join(', '))}</span>
          </button>
        `).join('')}
      </div>
      <div id="quizFeedback" style="margin-top:6px;font-size:14px;min-height:22px;color:var(--mute);line-height:1.45"></div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#rqCloseBtn').onclick = closeSheet
  const sp = content.querySelector('#quizSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)

  const exBtn = content.querySelector('#rqExampleBtn')
  const exWrap = content.querySelector('#rqExampleWrap')
  exBtn.onclick = () => {
    const showing = exBtn.classList.toggle('on')
    exBtn.textContent = showing ? 'Hide Example' : 'Example'
    exWrap.innerHTML = showing ? `<div class="example-box">"${escapeHtml(getExampleSentence(w, false))}"</div>` : ''
  }

  content.querySelectorAll('.quiz-tile').forEach(btn => {
    btn.onclick = () => {
      const ok = btn.dataset.oid === w.id
      btn.classList.add(ok ? 'correct' : 'wrong')
      const fb = document.getElementById('quizFeedback')
      if (ok) {
        if (!state.recalledIds.includes(w.id)) {
          state.recalledIds.push(w.id)
          saveState()
        }
        fb.innerHTML = `<b style="color:var(--green)">Correct.</b> ${escapeHtml(w.def)}`
        renderAll()
      } else {
        fb.innerHTML = `<b style="color:var(--red)">Try again.</b>`
      }
    }
  })
}

function openPracticeMenu(wordIds, title = 'Saved Words') {
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div class="app-eyebrow">${escapeHtml(title)} · ${words.length}</div>
        <div class="sheet-title" style="margin:2px 0 0">Practice</div>
      </div>
      <button class="sheet-icon-btn" id="pracCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="mode-grid">
      <button class="mode-card" id="pickFlashcards">
        <div class="app-eyebrow">FLIP CARDS</div>
        <div class="mc-title">Flashcards</div>
        <div class="mc-sub">Tap to flip for definition, synonyms &amp; quote</div>
      </button>
      <button class="mode-card" id="pickQuiz">
        <div class="app-eyebrow">MULTIPLE CHOICE</div>
        <div class="mc-title">Quiz</div>
        <div class="mc-sub">Mix of meanings, synonyms &amp; reverse match</div>
      </button>
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#pracCloseBtn').onclick = closeSheet
  content.querySelector('#pickFlashcards').onclick = () => openFlashcards(words.map(w => w.id), title, 0, 0)
  content.querySelector('#pickQuiz').onclick = () => openMixedQuiz(words.map(w => w.id), title, 0, 0)
}

function openFlashcards(wordIds, title = 'Saved', idx = 0, known = 0) {
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode', 'open')
  sheet.style.transform = ''

  if (idx >= words.length) {
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Flashcards Done</div>
        <div class="sheet-title" style="font-size:32px;margin:2px 0">${known} / ${words.length} mastered</div>
        <div class="app-btns" style="margin-top:4px">
          <button class="app-btn" id="fcAgainBtn">Again</button>
          <button class="app-btn p" id="fcDoneBtn">Done</button>
        </div>
      </div>
    `
    content.querySelector('#fcAgainBtn').onclick = () => openFlashcards(wordIds, title, 0, 0)
    content.querySelector('#fcDoneBtn').onclick = closeSheet
    return
  }

  const w = words[idx]
  const wm = getWordMeta(w.id)
  const pct = Math.round((idx / words.length) * 100)

  content.innerHTML = `
    <div class="prac-bar"><i style="width:${pct}%"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
      <button class="sheet-icon-btn" id="fcExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="prac-stage">
      <div class="fc-wrap" id="fcWrap">
        <span class="fc-stamp got" id="fcStampGot">Got It ✓</span>
        <span class="fc-stamp still" id="fcStampStill">Again</span>
        <div class="fc-drag-shell" id="fcDragShell">
          <div class="fc-scene" id="fcScene">
            <div class="fc-card" id="fcCard">
              <div class="fc-face fc-front">
                <button class="speak-btn" id="fcSpeakBtn" aria-label="Listen" style="margin-bottom:4px"><span class="ic">${ICONS.speaker}</span></button>
                <div class="serif" style="font-size:34px;line-height:1.1">${escapeHtml(w.word)}</div>
                <div class="app-pos">${escapeHtml(w.pos)}${wm.pron ? ' · /' + escapeHtml(wm.pron) + '/' : ''}</div>
                <div class="fc-hint">Tap to flip · Swipe left or right</div>
              </div>
              <div class="fc-face fc-back">
                <div>
                  <div class="app-eyebrow">${escapeHtml(w.word)} · ${escapeHtml(w.pos)}</div>
                  <div class="app-def" style="margin:6px 0 8px;font-size:15px">${escapeHtml(w.def)}</div>
                  ${w.quote ? `<div class="quote-box" style="margin:6px 0;font-size:13px"><i>"${escapeHtml(w.quote)}"</i></div>` : ''}
                  ${wm.root ? `<div class="root-note" style="margin-top:6px;padding-top:6px;font-size:12px"><b>Origin</b>${escapeHtml(wm.root)}</div>` : ''}
                </div>
                <div class="app-syn" style="padding-top:8px"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="app-btns" style="margin-top:4px">
      <button class="app-btn" id="fcStillBtn">Still Learning</button>
      <button class="app-btn p" id="fcGotBtn">Got It ✓</button>
    </div>
  `

  const wrap = content.querySelector('#fcWrap')
  const dragShell = content.querySelector('#fcDragShell')
  const card = content.querySelector('#fcCard')
  const stampGot = content.querySelector('#fcStampGot')
  const stampStill = content.querySelector('#fcStampStill')

  content.querySelector('#fcExitBtn').onclick = closeSheet
  const sp = content.querySelector('#fcSpeakBtn')
  sp.onclick = e => { e.stopPropagation(); speakWord(w.word, sp) }

  let advancing = false
  const advance = (gotIt) => {
    if (advancing) return
    advancing = true
    if (gotIt && !state.recalledIds.includes(w.id)) {
      state.recalledIds.push(w.id)
      saveState()
      renderSavedPane()
    }
    dragShell.classList.remove('dragging')
    dragShell.style.transform = `translateX(${gotIt ? 150 : -150}px) scale(.86)`
    dragShell.style.opacity = '0'
    setTimeout(() => openFlashcards(wordIds, title, idx + 1, known + (gotIt ? 1 : 0)), 210)
  }

  // Interactive tap-to-flip + 1:1 swipe left/right to rate (with touch/mouse dedupe so iOS Safari never double-flips!)
  let sx = 0, sy = 0, dx = 0, active = false, moved = false, lastTouchTs = 0
  const onStart = (x, y, target) => {
    if (target?.closest('button')) return
    sx = x; sy = y; dx = 0; active = true; moved = false
    dragShell.classList.add('dragging')
  }
  const onMove = (x, y, e) => {
    if (!active) return
    const curDx = x - sx
    const curDy = y - sy
    if (Math.abs(curDx) > 10 || Math.abs(curDy) > 10) moved = true
    if (moved && Math.abs(curDx) >= Math.abs(curDy) * 0.6) {
      if (e && e.cancelable) e.preventDefault()
      dx = curDx
      const p = Math.min(1, Math.abs(dx) / 110)
      dragShell.style.transform = `translateX(${dx * 0.85}px) scale(${1 - p * 0.08})`
      stampGot.style.opacity = dx > 12 ? String(p) : '0'
      stampStill.style.opacity = dx < -12 ? String(p) : '0'
    }
  }
  const onEnd = () => {
    if (!active) return
    active = false
    dragShell.classList.remove('dragging')
    stampGot.style.opacity = '0'
    stampStill.style.opacity = '0'
    if (!moved) {
      card.classList.toggle('flipped')
      dragShell.style.transform = ''
    } else if (dx > 72) {
      advance(true)
    } else if (dx < -72) {
      advance(false)
    } else {
      dragShell.style.transform = ''
    }
  }

  wrap.addEventListener('touchstart', e => {
    lastTouchTs = Date.now()
    if (e.touches.length === 1) { e.stopPropagation(); onStart(e.touches[0].clientX, e.touches[0].clientY, e.target) }
  }, { passive: true })
  wrap.addEventListener('touchmove', e => {
    lastTouchTs = Date.now()
    if (e.touches.length === 1) { e.stopPropagation(); onMove(e.touches[0].clientX, e.touches[0].clientY, e) }
  }, { passive: false })
  wrap.addEventListener('touchend', e => {
    lastTouchTs = Date.now()
    e.stopPropagation()
    onEnd()
  })
  wrap.addEventListener('touchcancel', onEnd)
  wrap.addEventListener('mousedown', e => {
    if (Date.now() - lastTouchTs < 600) return
    e.stopPropagation()
    onStart(e.clientX, e.clientY, e.target)
  })
  const onWinMove = e => { if (active && e.buttons === 1) onMove(e.clientX, e.clientY, null) }
  const onWinUp = () => { if (active) onEnd() }
  window.addEventListener('mousemove', onWinMove)
  window.addEventListener('mouseup', onWinUp)

  content.querySelector('#fcStillBtn').onclick = () => advance(false)
  content.querySelector('#fcGotBtn').onclick = () => advance(true)
}

function openMixedQuiz(wordIds, title = 'Saved', idx = 0, score = 0) {
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode', 'open')
  sheet.style.transform = ''

  if (idx >= words.length) {
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Quiz Complete</div>
        <div class="sheet-title" style="font-size:34px;margin:2px 0">${score} / ${words.length}</div>
        <div class="app-btns" style="margin-top:4px">
          <button class="app-btn" id="qzAgainBtn">Try Again</button>
          <button class="app-btn p" id="qzDoneBtn">Done</button>
        </div>
      </div>
    `
    content.querySelector('#qzAgainBtn').onclick = () => openMixedQuiz(wordIds, title, 0, 0)
    content.querySelector('#qzDoneBtn').onclick = closeSheet
    return
  }

  const w = words[idx]
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)
  const qTypes = ['syn', 'def', 'rev']
  const qType = qTypes[idx % qTypes.length]
  const pct = Math.round((idx / words.length) * 100)

  let promptLabel = 'PICK SIMPLER SYNONYMS'
  let headline = escapeHtml(w.word)
  let sub = escapeHtml(w.pos)
  let optLabel = opt => escapeHtml(opt.synonyms.slice(0, 3).join(', '))

  const letters = ['A', 'B', 'C', 'D']
  const trimDef = s => s.length > 64 ? s.slice(0, 61).trim() + '…' : s
  if (qType === 'def') {
    promptLabel = 'WHAT DOES IT MEAN?'
    optLabel = opt => escapeHtml(trimDef(opt.def))
  } else if (qType === 'rev') {
    promptLabel = 'WHICH WORD MATCHES?'
    headline = escapeHtml(w.synonyms.slice(0, 3).join(', '))
    sub = escapeHtml(w.def)
    optLabel = opt => `<span class="serif" style="font-size:18px">${escapeHtml(opt.word)}</span><span class="mono" style="font-size:11px;color:var(--mute);margin-top:3px">${escapeHtml(opt.pos)}</span>`
  }

  content.innerHTML = `
    <div class="prac-bar"><i style="width:${pct}%"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
      <div style="display:flex;gap:8px;align-items:center">
        ${qType !== 'rev' ? `<button class="speak-btn" id="deckSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>` : ''}
        <button class="sheet-icon-btn" id="qzExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
    </div>
    <div class="prac-stage" style="display:flex;flex-direction:column;gap:10px">
      <div class="app-pos">${promptLabel}</div>
      <div class="sheet-title" style="font-size:${qType === 'rev' ? '22px' : '34px'};margin:0">${headline}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="app-pos" style="line-height:1.4">${sub}</div>
        <button class="example-btn" id="qzExampleBtn" style="flex:none">Example</button>
      </div>
      <div id="qzExampleWrap"></div>
      <div class="quiz-grid" style="margin-top:4px">
        ${options.map((opt, i) => `
          <button class="quiz-tile" data-oid="${opt.id}">
            <span class="qt-letter">${letters[i]}</span>
            ${optLabel(opt)}
          </button>
        `).join('')}
      </div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#qzExitBtn').onclick = closeSheet
  const sp = content.querySelector('#deckSpeakBtn')
  if (sp) sp.onclick = () => speakWord(w.word, sp)

  const qzExBtn = content.querySelector('#qzExampleBtn')
  const qzExWrap = content.querySelector('#qzExampleWrap')
  qzExBtn.onclick = () => {
    const showing = qzExBtn.classList.toggle('on')
    qzExBtn.textContent = showing ? 'Hide Example' : 'Example'
    qzExWrap.innerHTML = showing ? `<div class="example-box">"${escapeHtml(getExampleSentence(w, qType === 'rev'))}"</div>` : ''
  }

  let answered = false
  content.querySelectorAll('[data-oid]').forEach(btn => {
    btn.onclick = () => {
      if (answered) return
      answered = true
      const ok = btn.dataset.oid === w.id
      btn.classList.add(ok ? 'correct' : 'wrong')
      if (!ok) {
        const right = content.querySelector(`[data-oid="${w.id}"]`)
        if (right) right.classList.add('correct')
      } else if (!state.recalledIds.includes(w.id)) {
        state.recalledIds.push(w.id)
        saveState()
        renderSavedPane()
      }
      setTimeout(() => openMixedQuiz(wordIds, title, idx + 1, score + (ok ? 1 : 0)), 620)
    }
  })
}

function toggleInterest(id) {
  const cur = Array.isArray(state.profile.interests) ? [...state.profile.interests] : []
  if (cur.includes(id)) {
    if (cur.length > 1) state.profile.interests = cur.filter(x => x !== id)
  } else {
    state.profile.interests = [...cur, id]
  }
  saveState()
}

function openInterestsSheet() {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []
  sheet.classList.add('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Interests</div>
      <button class="sheet-icon-btn confirm" id="intDoneBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>
    <div class="interest-grid">
      ${INTEREST_OPTIONS.map(opt => `
        <button class="interest-box ${chosen.includes(opt.id) ? 'on' : ''}" data-int="${opt.id}">${escapeHtml(opt.label)}</button>
      `).join('')}
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#intDoneBtn').onclick = () => { closeSheet(); renderAll() }
  content.querySelectorAll('[data-int]').forEach(btn => {
    btn.onclick = () => {
      toggleInterest(btn.dataset.int)
      openInterestsSheet()
      renderHomePane()
      renderProfilePane()
    }
  })
}

/* ---------- Onboarding / Introduction Screen ---------- */
function renderOnboarding() {
  const el = document.getElementById('onboardOverlay')
  if (state.onboarded) {
    el.classList.remove('open')
    return
  }
  el.classList.add('open')

  const totalSteps = 5
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []
  let bodyHtml = ''

  if (onboardStep === 0) {
    bodyHtml = `
      <div class="onboard-hero">
        <img src="assets/icon-192.png" alt="Vocabulum">
        <div class="serif" style="font-size:34px;line-height:1.1">Vocabulum</div>
        <p class="onboard-desc">Daily advanced English and class vocabulary, defined clearly with simpler synonyms you already know.</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        <div class="name-row">
          <div>
            <div class="app-pos" style="margin-bottom:6px">FIRST NAME</div>
            <input class="app-input" id="obFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:6px">LAST NAME</div>
            <input class="app-input" id="obLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
          </div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:6px">USERNAME</div>
          <div class="at-input-wrap">
            <span>@</span>
            <input id="obUsername" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
          </div>
        </div>
      </div>
    `
  } else if (onboardStep === 1) {
    bodyHtml = `
      <div class="serif" style="font-size:28px;line-height:1.15">Where are you at?</div>
      <p class="onboard-desc">Pick your stage so your words match your level.</p>
      <div class="stage-grid">
        ${STAGES.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-obstage="${st}">${st}</button>`).join('')}
      </div>
    `
  } else if (onboardStep === 2) {
    bodyHtml = `
      <div class="serif" style="font-size:28px;line-height:1.15">What are you into?</div>
      <p class="onboard-desc">Tap any interests you want your daily words tailored to.</p>
      <div class="interest-grid">
        ${INTEREST_OPTIONS.map(opt => `
          <button class="interest-box ${chosen.includes(opt.id) ? 'on' : ''}" data-obint="${opt.id}">${escapeHtml(opt.label)}</button>
        `).join('')}
      </div>
    `
  } else if (onboardStep === 3) {
    bodyHtml = `
      <div class="serif" style="font-size:28px;line-height:1.15">Find your school</div>
      <p class="onboard-desc">Connect your school to sync vocabulary with your class books, or skip to use Vocabulum on your own.</p>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="schoolSearchInput" placeholder="Search U.S. schools..." value="${escapeHtml(schoolQuery)}">
        <button class="app-btn p" id="schoolSearchBtn" style="flex:none;padding:0 16px">Go</button>
      </div>
      <button class="app-btn" id="schoolNearBtn" style="width:100%">Use My Location (Nearest)</button>
      ${state.profile.school ? `<div class="app-pill red" style="align-self:flex-start">Selected: ${escapeHtml(state.profile.school)}</div>` : ''}
      ${schoolLoading ? `<div class="app-pos">Searching U.S. schools...</div>` : ''}
      ${schoolError ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(schoolError)}</div>` : ''}
      <div class="school-results">
        ${schoolResults.map((s, i) => `
          <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-sidx="${i}">
            <div>
              <b>${escapeHtml(s.name)}</b>
              <small>${escapeHtml(s.city || 'United States')}</small>
            </div>
            ${s.dist != null ? `<span class="mono" style="font-size:12px;color:var(--red)">${s.dist.toFixed(1)} mi</span>` : ''}
          </button>
        `).join('')}
      </div>
    `
  } else {
    const perm = getNotifState()
    bodyHtml = `
      <div class="serif" style="font-size:28px;line-height:1.15">Daily reminders</div>
      <p class="onboard-desc">Get your words and simpler synonyms right on your iPhone lock screen throughout the day.</p>
      <div class="notif-anim" aria-label="How to enable iOS notifications">
        <div class="na-step na-s1">
          <div class="na-ic">↑<span class="na-ring"></span></div>
          <div class="na-txt"><b>1. Tap Share in Safari</b><small>Bottom bar on your iPhone</small></div>
        </div>
        <div class="na-step na-s2">
          <div class="na-ic">+<span class="na-ring"></span></div>
          <div class="na-txt"><b>2. Add to Home Screen</b><small>Installs Vocabulum as an app</small></div>
        </div>
        <div class="na-step na-s3">
          <div class="na-ic"><span class="ic" style="height:15px">${ICONS.bell}</span><span class="na-ring"></span></div>
          <div class="na-txt"><b>3. Open &amp; Tap Allow</b><small>Enables daily lock-screen alerts</small></div>
        </div>
      </div>
      ${perm === 'granted' ? `<div class="notif-status"><b>Enabled.</b> You're all set for daily word reminders.</div>` :
        perm === 'default' ? `<button class="app-btn p" id="obNotifBtn" style="width:100%">Enable iOS Notifications</button>` : ''}
    `
  }

  const stepChanged = onboardStep !== lastOnboardStep
  lastOnboardStep = onboardStep

  el.innerHTML = `
    <div class="onboard-dots">
      ${Array.from({ length: totalSteps }, (_, i) => `<span class="onboard-dot ${i === onboardStep ? 'on' : ''}"></span>`).join('')}
    </div>
    <div class="onboard-body ${onboardStep === 0 || onboardStep === 2 ? 'top-aligned' : ''} ${stepChanged ? 'slide-swap' : ''}">${bodyHtml}</div>
    <div class="onboard-nav">
      <button class="app-btn" id="obBack" style="${onboardStep === 0 ? 'visibility:hidden' : ''}">Back</button>
      <button class="app-btn p" id="obNext">${onboardStep === totalSteps - 1 ? 'Start' : 'Next'}</button>
    </div>
  `

  const firstInp = el.querySelector('#obFirst')
  if (firstInp) firstInp.oninput = e => { state.profile.firstName = e.target.value; saveState() }
  const lastInp = el.querySelector('#obLast')
  if (lastInp) lastInp.oninput = e => { state.profile.lastName = e.target.value; saveState() }
  const userInp = el.querySelector('#obUsername')
  if (userInp) userInp.oninput = e => {
    state.profile.username = cleanUsername(e.target.value)
    e.target.value = state.profile.username
    saveState()
  }

  el.querySelectorAll('[data-obstage]').forEach(btn => {
    btn.onclick = () => {
      state.profile.ageGroup = btn.dataset.obstage
      saveState()
      el.querySelectorAll('[data-obstage]').forEach(b => b.classList.toggle('on', b.dataset.obstage === state.profile.ageGroup))
    }
  })
  el.querySelectorAll('[data-obint]').forEach(btn => {
    btn.onclick = () => {
      toggleInterest(btn.dataset.obint)
      const activeSet = new Set(state.profile.interests || [])
      el.querySelectorAll('[data-obint]').forEach(b => b.classList.toggle('on', activeSet.has(b.dataset.obint)))
    }
  })

  if (onboardStep === 3) {
    bindSchoolPickerHandlers(el, () => renderOnboarding())
  }
  const nBtn = el.querySelector('#obNotifBtn')
  if (nBtn) nBtn.onclick = async () => { await requestNotifPermission(); renderOnboarding() }

  el.querySelector('#obBack').onclick = () => {
    if (onboardStep > 0) { onboardStep--; renderOnboarding() }
  }
  el.querySelector('#obNext').onclick = () => {
    if (onboardStep < totalSteps - 1) {
      onboardStep++
      renderOnboarding()
    } else {
      state.onboarded = true
      saveState()
      el.classList.remove('open')
      renderAll()
    }
  }
}

/* ---------- Render All 4 Pager Panes ---------- */
function buildWordCardHtml(w, meta, saved, activeRems) {
  const wm = getWordMeta(w.id)
  const cover = meta.cover || getCoverForWord(w)
  return `
    <div class="src-row" data-action="open-word" data-id="${w.id}">
      ${cover ? `<img class="src-cover" src="${cover}" alt="">` : ''}
      <div>
        <div class="app-eyebrow">${escapeHtml(w.source)}</div>
        ${w.loc && w.loc.toLowerCase() !== (w.source || '').toLowerCase() ? `<div class="app-pos">${escapeHtml(w.loc)}</div>` : ''}
      </div>
    </div>
    <div data-action="open-word" data-id="${w.id}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
          <div class="app-word">${escapeHtml(w.word)}</div>
          <div class="app-pos">${escapeHtml(w.pos)}</div>
        </div>
        <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
      </div>
      ${wm.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(wm.pron)}/</div>` : ''}
      <div class="app-def">${escapeHtml(w.def)}</div>
      <div class="app-syn"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
    </div>
    <div class="app-btns">
      <button class="app-btn ${saved ? 'saved' : 'p'}" data-action="toggle-save" data-id="${w.id}">
        <span class="ic">${ICONS.saved}</span>${saved ? 'Saved' : 'Save'}
      </button>
      <button class="app-btn" data-action="open-reminders">
        <span class="ic">${ICONS.bell}</span>${activeRems}x / day
      </button>
    </div>
  `
}

function renderHomePane() {
  const pane = document.getElementById('pane-home')
  const cls = getEffectiveClass()
  const meta = getClassMeta(cls)
  const feed = getFeedWords()
  homeIndex = ((homeIndex % feed.length) + feed.length) % feed.length
  const main = feed[homeIndex]
  const prevW = feed[(homeIndex - 1 + feed.length) % feed.length]
  const nextW = feed[(homeIndex + 1) % feed.length]
  const upNextLimit = cls === 'all' ? 16 : 4
  const upNext = feed.filter((_, i) => i !== homeIndex).slice(0, upNextLimit)
  const saved = isSaved(main.id)
  const activeRems = state.reminders.filter(r => r.enabled).length

  pane.innerHTML = `
    <div class="ptr-indicator ${ptrRefreshing ? 'refreshing' : ''}" id="ptrIndicator">
      <div class="ptr-spinner" id="ptrSpinner">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="3.5" r="2.1" opacity="1"/>
          <circle cx="18" cy="6" r="2" opacity="0.86"/>
          <circle cx="20.5" cy="12" r="1.9" opacity="0.72"/>
          <circle cx="18" cy="18" r="1.8" opacity="0.58"/>
          <circle cx="12" cy="20.5" r="1.7" opacity="0.44"/>
          <circle cx="6" cy="18" r="1.6" opacity="0.32"/>
          <circle cx="3.5" cy="12" r="1.5" opacity="0.22"/>
          <circle cx="6" cy="6" r="1.4" opacity="0.14"/>
        </svg>
      </div>
    </div>
    <div class="app-head">
      <div class="app-brand">Vocabulum</div>
      <div class="class-wrap">
        <span>${escapeHtml(meta.label)}</span>
        <span class="ic class-chev">${ICONS.chevDown}</span>
        <select class="class-select-native" id="classSelect" aria-label="Select class or track">
          <option value="all" ${cls === 'all' ? 'selected' : ''}>All</option>
          ${state.schoolConnected ? `
            <option value="ela" ${cls === 'ela' ? 'selected' : ''}>${escapeHtml(getActiveBook().subject)}</option>
            <option value="bio" ${cls === 'bio' ? 'selected' : ''}>AP Biology</option>
          ` : ''}
          <option value="ind" ${cls === 'ind' ? 'selected' : ''}>Independent</option>
        </select>
      </div>
    </div>

    <div class="swipe-deck" id="swipeDeck">
      <div class="app-card swipe-ghost" id="swipeGhostPrev">${buildWordCardHtml(prevW, meta, isSaved(prevW.id), activeRems)}</div>
      <div class="app-card swipe-ghost" id="swipeGhostNext">${buildWordCardHtml(nextW, meta, isSaved(nextW.id), activeRems)}</div>
      <div class="app-card swipe-card" id="swipeCard">${buildWordCardHtml(main, meta, saved, activeRems)}</div>
    </div>

    <div class="swipe-dots">
      ${(() => {
        const count = Math.min(6, feed.length)
        const activeDot = homeIndex % count
        return Array.from({ length: count }, (_, i) => `<span class="swipe-dot ${i === activeDot ? 'on' : ''}" data-dot="${i}"></span>`).join('')
      })()}
    </div>

    <div class="app-eyebrow" style="color:var(--mute)">${cls === 'ela' || cls === 'bio' ? 'Next 48 Hours' : 'Up Next'}</div>
    <div class="app-list ${cls === 'all' ? 'up-next-scroll' : ''}" id="upNextList">
      ${upNext.map((w, i) => {
        const slot = getScheduledSlotLabel(i + 1)
        return cls === 'all' ? `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(slot)}" style="padding:10px 14px">
            <div class="w" style="font-size:17px">${escapeHtml(w.word)}</div>
            <span class="tag">${escapeHtml(slot)}</span>
          </div>
        ` : `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(slot)}">
            <div>
              <div class="w">${escapeHtml(w.word)}</div>
              <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}${w.loc && w.loc.toLowerCase() !== (w.source || '').toLowerCase() ? ' · ' + escapeHtml(w.loc) : ''}</div>
            </div>
            <span class="tag">${escapeHtml(slot)}</span>
          </div>
        `
      }).join('')}
    </div>
  `

  const classSel = pane.querySelector('#classSelect')
  if (classSel) {
    classSel.onchange = e => {
      state.activeClass = e.target.value
      homeIndex = 0
      saveState()
      renderHomePane()
    }
  }
  pane.querySelectorAll('[data-dot]').forEach(dot => {
    dot.onclick = () => {
      const count = Math.min(6, feed.length)
      const base = Math.floor(homeIndex / count) * count
      homeIndex = (base + Number(dot.dataset.dot)) % feed.length
      renderHomePane()
    }
  })
  attachCardSwipe(pane.querySelector('#swipeDeck'), feed.length)
  bindCommonHandlers(pane)
}

function openManageCollectionsSheet(allCollNames) {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Manage Saved</div>
      <button class="sheet-icon-btn confirm" id="mngDoneBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div>
      <div class="app-pos" style="margin-bottom:6px">SORT WORDS</div>
      <div class="app-seg">
        <button class="${savedWordSort === 'recent' ? 'on' : ''}" data-wsort="recent">Recent</button>
        <button class="${savedWordSort === 'az' ? 'on' : ''}" data-wsort="az">A – Z</button>
        <button class="${savedWordSort === 'review' ? 'on' : ''}" data-wsort="review">Unrecalled</button>
      </div>
    </div>

    <div>
      <div class="app-pos" style="margin-bottom:6px">SORT COLLECTIONS</div>
      <div class="app-seg">
        <button class="${savedCollSort === 'default' ? 'on' : ''}" data-csort="default">Default</button>
        <button class="${savedCollSort === 'count' ? 'on' : ''}" data-csort="count">Most Words</button>
        <button class="${savedCollSort === 'az' ? 'on' : ''}" data-csort="az">A – Z</button>
      </div>
    </div>

    <div class="app-btns" style="margin-top:2px">
      <button class="app-btn" id="mngExpandBtn">Expand All</button>
      <button class="app-btn" id="mngCollapseBtn">Collapse All</button>
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#mngDoneBtn').onclick = closeSheet
  content.querySelectorAll('[data-wsort]').forEach(btn => {
    btn.onclick = () => {
      savedWordSort = btn.dataset.wsort
      renderSavedPane()
      openManageCollectionsSheet(allCollNames)
    }
  })
  content.querySelectorAll('[data-csort]').forEach(btn => {
    btn.onclick = () => {
      savedCollSort = btn.dataset.csort
      renderSavedPane()
      openManageCollectionsSheet(allCollNames)
    }
  })
  content.querySelector('#mngExpandBtn').onclick = () => {
    collapsedColls.clear()
    renderSavedPane()
    closeSheet()
  }
  content.querySelector('#mngCollapseBtn').onclick = () => {
    collapsedColls = new Set(allCollNames)
    renderSavedPane()
    closeSheet()
  }
}

function renderSavedPane() {
  const pane = document.getElementById('pane-saved')
  const savedWords = state.savedIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  const filtered = savedSearch
    ? savedWords.filter(w => w.word.toLowerCase().includes(savedSearch.toLowerCase()) || w.synonyms.join(' ').toLowerCase().includes(savedSearch.toLowerCase()))
    : savedWords

  // Group saved words automatically into Book & Interest collections
  const groups = new Map()
  for (const w of filtered) {
    const key = getCollectionName(w)
    if (!groups.has(key)) groups.set(key, { name: key, cover: getCoverForWord(w), words: [] })
    groups.get(key).words.push(w)
  }

  let groupList = [...groups.values()]
  for (const g of groupList) {
    if (savedWordSort === 'az') g.words.sort((a, b) => a.word.localeCompare(b.word))
    else if (savedWordSort === 'review') g.words.sort((a, b) => Number(state.recalledIds.includes(a.id)) - Number(state.recalledIds.includes(b.id)))
  }
  if (savedCollSort === 'count') groupList.sort((a, b) => b.words.length - a.words.length)
  else if (savedCollSort === 'az') groupList.sort((a, b) => a.name.localeCompare(b.name))

  const allCollNames = groupList.map(g => g.name)

  pane.innerHTML = `
    <div class="app-head">
      <div class="app-brand">Saved</div>
      <button class="chip-btn" id="manageSavedBtn">Manage</button>
    </div>
    <input class="app-input" id="savedSearchInput" placeholder="Search saved..." value="${escapeHtml(savedSearch)}">
    ${savedWords.length ? `<button class="app-btn p" data-action="practice-all" style="width:100%">Practice All (${savedWords.length})</button>` : ''}
    ${groupList.length ? groupList.map(g => {
      const isOpen = !collapsedColls.has(g.name)
      return `
        <div class="coll-card ${isOpen ? 'open' : ''}">
          <button class="coll-trigger" data-toggle-coll="${escapeHtml(g.name)}">
            <div class="coll-head-left">
              ${g.cover ? `<img class="coll-cover" src="${g.cover}" alt="">` : ''}
              <span class="coll-title">${escapeHtml(g.name)}</span>
              <span class="coll-count">${g.words.length}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <span class="chip-btn" data-practice-coll="${escapeHtml(g.name)}">Practice</span>
              <span class="ic coll-chev">${ICONS.chevDown}</span>
            </div>
          </button>
          <div class="coll-body">
            ${g.words.map(w => {
              const done = state.recalledIds.includes(w.id)
              return `
                <div class="swipe-del-wrap compact" data-swipe-id="${w.id}">
                  <div class="swipe-del-bg" data-del-btn="${w.id}">Remove</div>
                  <div class="saved-row swipe-del-fg" data-action="open-word" data-id="${w.id}" data-coll="${escapeHtml(g.name)}">
                    <div class="saved-row-main">
                      <span class="w">${escapeHtml(w.word)}</span>
                      <span class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</span>
                    </div>
                    <span class="saved-status-ic ${done ? 'done' : ''}"><span class="ic">${done ? ICONS.check : ICONS.saved}</span></span>
                  </div>
                </div>
              `
            }).join('')}
          </div>
        </div>
      `
    }).join('') : `<div class="app-card" style="text-align:center;color:var(--mute)">No saved words</div>`}
  `

  pane.querySelector('#manageSavedBtn').onclick = () => openManageCollectionsSheet(allCollNames)
  const inp = pane.querySelector('#savedSearchInput')
  inp.oninput = e => {
    savedSearch = e.target.value
    renderSavedPane()
    const n = document.getElementById('savedSearchInput')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const pracAll = pane.querySelector('[data-action="practice-all"]')
  if (pracAll) pracAll.onclick = () => openPracticeMenu([...state.savedIds], 'All Saved')
  pane.querySelectorAll('[data-practice-coll]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const g = groups.get(btn.dataset.practiceColl)
      if (g) openPracticeMenu(g.words.map(w => w.id), g.name)
    }
  })
  pane.querySelectorAll('[data-toggle-coll]').forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.toggleColl
      if (collapsedColls.has(name)) collapsedColls.delete(name)
      else collapsedColls.add(name)
      renderSavedPane()
    }
  })
  pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
    el.onclick = () => {
      if (Date.now() < suppressClickUntil) return
      const g = groups.get(el.dataset.coll)
      const listIds = g ? g.words.map(x => x.id) : state.savedIds
      openOverlay({ type: 'detail', wordId: el.dataset.id, listIds })
    }
  })
  attachSwipeToDelete(pane, id => {
    state.savedIds = state.savedIds.filter(x => x !== id)
    saveState()
    renderAll()
    showToast('Removed from Saved')
  })
  bindCommonHandlers(pane, true)
}

function renderCurriculumPane() {
  const pane = document.getElementById('pane-curriculum')
  const classes = getCurriculumClasses()
  const activeCls = classes[currClass] || classes.ela
  if (!activeCls.bookIds.includes(state.activeBookId)) {
    state.activeBookId = activeCls.bookIds[0]
  }
  const book = BOOK_LIBRARY[state.activeBookId] || BOOK_LIBRARY[activeCls.bookIds[0]]
  const delLabel = state.deliveryMode === 'random' ? 'Random per student' : state.deliveryMode === 'ordered' ? 'In order daily' : 'Scheduled'
  const titleChars = 'Curriculum'.split('').map(ch => `<span class="curr-ch">${ch}</span>`).join('')

  pane.innerHTML = `
    <div class="app-head curr-head">
      <div class="app-brand curr-brand" id="currBrand">${titleChars}</div>
      ${state.schoolConnected ? `
        <div class="curr-dropdowns">
          ${activeCls.bookIds.length > 1 ? `
            <div class="class-wrap" style="padding:5px 10px 5px 12px;font-size:13px">
              <span>${escapeHtml(book.title)}</span>
              <span class="ic class-chev">${ICONS.chevDown}</span>
              <select class="class-select-native" id="currBookSelect" aria-label="Select book">
                ${activeCls.bookIds.map(bid => {
                  const b = BOOK_LIBRARY[bid]
                  return `<option value="${bid}" ${bid === book.id ? 'selected' : ''}>${escapeHtml(b.title)}</option>`
                }).join('')}
              </select>
            </div>
          ` : ''}
          <div class="class-wrap" style="padding:5px 10px 5px 12px;font-size:13px">
            <span>${escapeHtml(activeCls.label)}</span>
            <span class="ic class-chev">${ICONS.chevDown}</span>
            <select class="class-select-native" id="currClassSelect" aria-label="Select class">
              ${Object.values(classes).map(c => `<option value="${c.id}" ${c.id === activeCls.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>
        </div>
      ` : `<div class="app-pill red">OFF</div>`}
    </div>
    ${state.schoolConnected ? `
      <div class="app-card curr-book">
        ${book.cover
          ? `<img class="curr-cover" src="${book.cover}" alt="">`
          : `<div class="book-placeholder"><div class="mono" style="font-size:10px;opacity:.75">${escapeHtml(book.subject)}</div><div class="serif" style="font-size:14px;line-height:1.15">${escapeHtml(book.title)}</div></div>`}
        <div>
          <div class="app-eyebrow">${escapeHtml(schoolAbbrev(state.profile.school))} · ${escapeHtml(activeCls.label)}</div>
          <div class="app-word" style="font-size:22px;margin:2px 0">${escapeHtml(book.title)}</div>
          <div class="app-pos" style="margin-bottom:4px">${escapeHtml(book.author)}</div>
          <div class="app-pos">${escapeHtml(book.chapters)} · ${delLabel}</div>
        </div>
      </div>
      <div class="app-eyebrow" style="color:var(--mute)">Assigned (${book.words.length})</div>
      <div class="app-list">
        ${book.words.map((w, i) => `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(getScheduledSlotLabel(i))}">
            <div>
              <div class="w" style="font-size:17px">${escapeHtml(w.word)}</div>
              <div class="s">${escapeHtml(w.loc)} · ${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</div>
            </div>
            <span class="tag">${i === 0 ? 'TODAY' : w.chapter || 'NEXT'}</span>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="app-card">
        <div class="app-eyebrow">Independent</div>
        <div class="app-word" style="font-size:24px;margin:4px 0 12px">${escapeHtml(getIndependentLabel())}</div>
        <button class="app-btn p" data-action="find-school" style="width:100%">Find &amp; Connect School</button>
      </div>
    `}
    ${state.schoolConnected && state.profile.school ? `<button class="app-btn" data-action="open-teacher" style="width:100%">Teacher Studio →</button>` : ''}
  `
  const syncCurriculumTitleFit = () => {
    const head = pane.querySelector('.curr-head')
    const brand = pane.querySelector('#currBrand')
    const drops = pane.querySelector('.curr-dropdowns')
    if (!head || !brand) return
    const avail = drops ? Math.max(20, head.clientWidth - drops.offsetWidth - 10) : head.clientWidth
    brand.querySelectorAll('.curr-ch').forEach((ch, idx) => {
      const rightEdge = ch.offsetLeft + ch.offsetWidth
      ch.classList.toggle('covered', idx > 0 && rightEdge > avail)
    })
  }
  requestAnimationFrame(syncCurriculumTitleFit)
  const clsSel = pane.querySelector('#currClassSelect')
  if (clsSel) clsSel.onchange = e => {
    currClass = e.target.value
    const nextCls = classes[currClass]
    if (nextCls) state.activeBookId = nextCls.bookIds[0]
    saveState()
    renderCurriculumPane()
    renderHomePane()
  }
  const bkSel = pane.querySelector('#currBookSelect')
  if (bkSel) bkSel.onchange = e => {
    state.activeBookId = e.target.value
    saveState()
    renderCurriculumPane()
    renderHomePane()
  }
  pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
    el.onclick = () => {
      if (Date.now() < suppressClickUntil) return
      openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: book.words.map(x => x.id), schedLabel: el.dataset.sched })
    }
  })
  bindCommonHandlers(pane, true)
}

function renderProfilePane() {
  const pane = document.getElementById('pane-profile')
  const activeRems = state.reminders.filter(r => r.enabled).length

  pane.innerHTML = `
    <div class="app-head">
      <div class="app-brand">Profile</div>
      <button class="gear-btn" id="openSettingsBtn" aria-label="Settings"><span class="ic">${ICONS.gear}</span></button>
    </div>

    <div class="profile-hero">
      <div class="profile-hero-info">
        <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(getDisplayName())}</div>
        ${state.profile.username ? `<div class="app-pos">@${escapeHtml(state.profile.username)}</div>` : ''}
      </div>
      <button class="avatar-btn ${state.profile.avatar ? 'has-photo' : ''}" id="avatarUploadBtn" aria-label="Upload profile photo">
        ${state.profile.avatar ? `<img src="${state.profile.avatar}" alt="">` : `<span class="ic" style="height:30px;opacity:.55">${ICONS.prof}</span>`}
        <span class="avatar-badge">${state.profile.avatar ? `<span class="ic" style="height:12px">${ICONS.pencil}</span>` : '+'}</span>
      </button>
    </div>

    <div class="app-list">
      <div class="app-item" style="cursor:default">
        <div style="flex:1">
          <div class="w" style="font-size:16px">Level</div>
          <div class="s">${escapeHtml(state.profile.ageGroup)}</div>
        </div>
        <select class="app-select" id="ageSel" style="width:auto;padding:7px 10px;font-size:13.5px">
          ${STAGES.map(g => `<option value="${g}" ${state.profile.ageGroup === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select>
      </div>
      <div class="app-item" id="openInterestsBtn">
        <div>
          <div class="w" style="font-size:16px">Interests</div>
          <div class="s">${escapeHtml(getIndependentLabel())}</div>
        </div>
        <span class="tag">EDIT</span>
      </div>
      <div class="app-item" data-action="find-school">
        <div>
          <div class="w" style="font-size:16px">School</div>
          <div class="s">${state.profile.school ? escapeHtml(state.profile.school) : 'Not connected'}</div>
        </div>
        <span class="tag">${state.profile.school ? 'CHANGE' : 'FIND'}</span>
      </div>
      <div class="app-item" data-action="open-reminders">
        <div>
          <div class="w" style="font-size:16px">Reminders</div>
          <div class="s">${activeRems} active</div>
        </div>
        <span class="tag">EDIT</span>
      </div>
    </div>
  `

  pane.querySelector('#openSettingsBtn').onclick = openSettingsSheet
  pane.querySelector('#avatarUploadBtn').onclick = triggerAvatarUpload
  pane.querySelector('#openInterestsBtn').onclick = openInterestsSheet
  pane.querySelector('#ageSel').onchange = e => { state.profile.ageGroup = e.target.value; saveState(); renderHomePane(); renderProfilePane(); showToast('Updated') }
  bindCommonHandlers(pane)
}

function renderAll() {
  renderHomePane()
  renderSavedPane()
  renderCurriculumPane()
  renderProfilePane()
  setPagerPosition(getTabIndex(), false)
  if (activeOverlay) renderOverlay()
}

/* ---------- Common & Teacher Handlers ---------- */
function bindCommonHandlers(root, skipOpenWord = false) {
  if (!skipOpenWord) {
    root.querySelectorAll('[data-action="open-word"]').forEach(el => {
      el.onclick = () => {
        if (Date.now() < suppressClickUntil) return
        openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: getFeedWords().map(x => x.id), schedLabel: el.dataset.sched })
      }
    })
  }
  root.querySelectorAll('[data-action="close-overlay"]').forEach(el => {
    el.onclick = () => closeOverlay()
  })
  root.querySelectorAll('[data-action="toggle-save"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); toggleSave(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="open-reminders"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openRemindersModal() }
  })
  root.querySelectorAll('[data-action="quiz"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openRecallQuiz(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="speak"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); speakWord(el.dataset.word, el) }
  })
  root.querySelectorAll('[data-action="review-deck"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openPracticeMenu([...state.savedIds], 'All Saved') }
  })
  root.querySelectorAll('[data-action="open-teacher"]').forEach(el => {
    el.onclick = () => openOverlay({ type: 'teacher' })
  })
  root.querySelectorAll('[data-action="find-school"]').forEach(el => {
    el.onclick = () => openOverlay({ type: 'school' })
  })
  root.querySelectorAll('[data-action="notif-action"]').forEach(el => {
    el.onclick = async () => {
      const perm = getNotifState()
      if (perm === 'granted') openRemindersModal()
      else await requestNotifPermission()
    }
  })
}

function bindTeacherHandlers(root) {
  const sel = root.querySelector('[data-taction="pick-book"]')
  if (sel) sel.onchange = e => { state.activeBookId = e.target.value; saveState(); renderAll() }

  root.querySelectorAll('[data-taction="delivery"]').forEach(btn => {
    btn.onclick = () => { state.deliveryMode = btn.dataset.mode; saveState(); renderAll() }
  })
  root.querySelectorAll('[data-taction="toggle-tier"]').forEach(btn => {
    btn.onclick = () => { state.districtContract = !state.districtContract; saveState(); renderOverlay() }
  })
  const sendBtn = root.querySelector('[data-taction="send-class"]')
  if (sendBtn) {
    sendBtn.onclick = () => {
      state.schoolConnected = true
      state.activeClass = 'ela'
      homeIndex = 0
      saveState()
      closeOverlay()
      switchTab('home')
      renderAll()
      showToast(`Sent ${getActiveBook().title}`)
    }
  }
  const extBtn = root.querySelector('[data-taction="extract-passage"]')
  if (extBtn) {
    extBtn.onclick = () => {
      const txt = (root.querySelector('#tPassage')?.value || '').trim()
      const words = extractWordsFromPassage(txt)
      if (!words.length) { showToast('Paste a paragraph first'); return }
      const added = words.map((w, i) => ({
        id: 'ext-' + Date.now() + '-' + i,
        word: w, pos: 'vocab',
        def: 'Extracted from classroom reading passage.',
        synonyms: ['from passage'],
        source: 'Reading Passage', loc: 'Extracted', chapter: 'Passage',
        quote: txt.slice(0, 110) + (txt.length > 110 ? '...' : ''),
        schedule: i === 0 ? 'NOW' : 'NEXT', track: 'ela'
      }))
      state.customWords = [...added, ...state.customWords]
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      showToast(`Extracted ${words.length} words + generating audio…`)
      renderAll()
      Promise.all(words.map(w => generateWordAudio(w))).then(() => showToast(`Audio ready for ${words.length} words`))
    }
  }
  const addBtn = root.querySelector('[data-taction="add-word"]')
  if (addBtn) {
    addBtn.onclick = async () => {
      const word = (root.querySelector('#tWord')?.value || '').trim()
      const def = (root.querySelector('#tDef')?.value || '').trim()
      const synRaw = (root.querySelector('#tSyn')?.value || '').trim()
      if (!word || !def) { showToast('Enter word and definition'); return }
      const synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : ['term']
      state.customWords = [{
        id: 'custom-' + Date.now(),
        word, pos: 'word', def, synonyms,
        source: 'Class List', loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
      }, ...state.customWords]
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      renderAll()
      generateWordAudio(word).then(u => {
        showToast(u ? `Added ${word} + audio` : `Added ${word}`)
      })
    }
  }
  const customList = root.querySelector('#teacherCustomList')
  if (customList) {
    attachSwipeToDelete(customList, id => {
      state.customWords = state.customWords.filter(w => w.id !== id)
      saveState()
      renderAll()
      showToast('Deleted custom word')
    })
  }
}

/* ---------- Reusable Swipe-Left-to-Delete & Word Detail Swipe ---------- */
function attachSwipeToDelete(container, onDelete) {
  if (!container) return
  container.querySelectorAll('.swipe-del-wrap').forEach(wrap => {
    const id = wrap.dataset.swipeId
    const fg = wrap.querySelector('.swipe-del-fg')
    const delBg = wrap.querySelector('[data-del-btn]')
    if (!fg || !id) return

    const doDelete = () => {
      fg.classList.remove('dragging')
      fg.style.transform = 'translateX(-110%)'
      setTimeout(() => onDelete(id), 180)
    }
    if (delBg) delBg.onclick = e => { e.stopPropagation(); doDelete() }

    let sx = 0, sy = 0, curX = 0, baseX = 0, active = false, locked = null
    const start = (x, y, target) => {
      if (target?.closest('button')) return
      sx = x; sy = y; active = true; locked = null
      baseX = wrap.dataset.open === '1' ? -84 : 0
      curX = baseX
    }
    const move = (x, y, e) => {
      if (!active) return
      const dx = x - sx
      const dy = y - sy
      if (locked === null && (Math.abs(dx) > 6 || Math.abs(dy) > 8)) {
        // Only hijack left swipe (or right swipe when already open) so horizontal pager still works
        if (Math.abs(dx) >= Math.abs(dy) * 0.7 && (dx < 0 || baseX < 0)) {
          locked = 'h'
          fg.classList.add('dragging')
        } else {
          locked = 'v'
        }
      }
      if (locked === 'h') {
        if (e && e.cancelable) e.preventDefault()
        if (e) e.stopPropagation()
        curX = Math.min(0, Math.max(-180, baseX + dx))
        fg.style.transform = `translateX(${curX}px)`
      }
    }
    const end = () => {
      if (!active) return
      active = false
      fg.classList.remove('dragging')
      if (locked === 'h') {
        suppressClickUntil = Date.now() + 260
        if (curX < -128) {
          doDelete()
        } else if (curX < -44) {
          fg.style.transform = 'translateX(-84px)'
          wrap.dataset.open = '1'
        } else {
          fg.style.transform = ''
          wrap.dataset.open = '0'
        }
      }
      locked = null
    }

    fg.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
    fg.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
    fg.addEventListener('touchend', end)
    fg.addEventListener('touchcancel', end)
    fg.addEventListener('mousedown', e => start(e.clientX, e.clientY, e.target))
    window.addEventListener('mousemove', e => { if (active && e.buttons === 1) move(e.clientX, e.clientY, null) })
    window.addEventListener('mouseup', end)
  })
}

function attachDetailDeckSwipe(deck, canSwipe, onStep) {
  if (!deck || !canSwipe) return
  const card = deck.querySelector('#detailWordCard')
  const ghostPrev = deck.querySelector('#detailGhostPrev')
  const ghostNext = deck.querySelector('#detailGhostNext')
  if (!card) return

  let sx = 0, sy = 0, dx = 0, active = false, locked = null
  const resetAll = () => {
    card.style.transform = ''
    card.style.opacity = ''
    if (ghostPrev) { ghostPrev.style.transform = ''; ghostPrev.style.opacity = '' }
    if (ghostNext) { ghostNext.style.transform = ''; ghostNext.style.opacity = '' }
  }
  const start = (x, y, target) => {
    if (target?.closest('button')) return
    sx = x; sy = y; dx = 0; active = true; locked = null
  }
  const move = (x, y, e) => {
    if (!active) return
    const curDx = x - sx
    const curDy = y - sy
    if (locked === null && (Math.abs(curDx) > 6 || Math.abs(curDy) > 10)) {
      locked = Math.abs(curDx) >= Math.abs(curDy) * 0.55 ? 'h' : 'v'
      if (locked === 'h') {
        card.classList.add('dragging')
        ghostPrev?.classList.add('dragging')
        ghostNext?.classList.add('dragging')
      }
    }
    if (locked === 'h') {
      if (e && e.cancelable) e.preventDefault()
      if (e) e.stopPropagation()
      dx = curDx
      const w = deck.offsetWidth || 350
      const p = Math.min(1, Math.abs(dx) / (w * 0.72))
      card.style.transform = `translateX(${dx * 0.78}px) scale(${1 - p * 0.16})`
      card.style.opacity = String(1 - p * 0.75)

      const incoming = dx < 0 ? ghostNext : ghostPrev
      const other = dx < 0 ? ghostPrev : ghostNext
      if (other) {
        other.style.opacity = '0'
        other.style.transform = 'scale(.84)'
      }
      if (incoming) {
        const sign = dx < 0 ? 1 : -1
        incoming.style.transform = `translateX(${sign * (1 - p) * 56}px) scale(${0.84 + p * 0.16})`
        incoming.style.opacity = String(p)
      }
    }
  }
  const end = () => {
    if (!active) return
    active = false
    card.classList.remove('dragging')
    ghostPrev?.classList.remove('dragging')
    ghostNext?.classList.remove('dragging')
    if (locked === 'h' && Math.abs(dx) > 48) {
      const dir = dx < 0 ? 1 : -1
      const incoming = dir === 1 ? ghostNext : ghostPrev
      card.style.transform = `translateX(${-dir * 130}px) scale(.82)`
      card.style.opacity = '0'
      if (incoming) {
        incoming.style.transform = 'translateX(0px) scale(1)'
        incoming.style.opacity = '1'
      }
      setTimeout(() => onStep(dir), 220)
    } else if (locked === 'h') {
      resetAll()
    }
    locked = null
  }
  deck.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
  deck.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
  deck.addEventListener('touchend', end)
  deck.addEventListener('touchcancel', end)
  deck.addEventListener('mousedown', e => start(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (active && e.buttons === 1) move(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', end)
}

/* ---------- Gestures: Word Card, Live 4-Page Pager, Draggable Dock Pill, Overlay Back ---------- */
function attachCardSwipe(deck, total) {
  if (!deck || total <= 1) return
  const card = deck.querySelector('#swipeCard')
  const ghostPrev = deck.querySelector('#swipeGhostPrev')
  const ghostNext = deck.querySelector('#swipeGhostNext')
  if (!card) return

  let startX = 0, startY = 0, dx = 0, active = false, locked = null

  const resetAll = () => {
    card.style.transform = ''
    card.style.opacity = ''
    if (ghostPrev) { ghostPrev.style.transform = ''; ghostPrev.style.opacity = '' }
    if (ghostNext) { ghostNext.style.transform = ''; ghostNext.style.opacity = '' }
  }

  const onStart = (x, y, target) => {
    if (target?.closest('button')) return
    startX = x; startY = y; dx = 0; active = true; locked = null
  }

  const onMove = (x, y, e) => {
    if (!active) return
    const curDx = x - startX
    const curDy = y - startY
    if (locked === null && (Math.abs(curDx) > 6 || Math.abs(curDy) > 10)) {
      // Generous horizontal cone so natural thumb swipes don't accidentally scroll vertically
      locked = Math.abs(curDx) >= Math.abs(curDy) * 0.55 ? 'h' : 'v'
      if (locked === 'h') {
        card.classList.add('dragging')
        ghostPrev?.classList.add('dragging')
        ghostNext?.classList.add('dragging')
      }
    }
    if (locked === 'h') {
      if (e && e.cancelable) e.preventDefault()
      dx = curDx
      const w = deck.offsetWidth || 350
      const p = Math.min(1, Math.abs(dx) / (w * 0.72))
      const curScale = 1 - p * 0.16
      const curOpacity = 1 - p * 0.75
      card.style.transform = `translateX(${dx * 0.78}px) scale(${curScale})`
      card.style.opacity = String(curOpacity)

      const incoming = dx < 0 ? ghostNext : ghostPrev
      const other = dx < 0 ? ghostPrev : ghostNext
      if (other) {
        other.style.opacity = '0'
        other.style.transform = 'scale(.84)'
      }
      if (incoming) {
        const sign = dx < 0 ? 1 : -1
        const inScale = 0.84 + p * 0.16
        const inX = sign * (1 - p) * 56
        incoming.style.transform = `translateX(${inX}px) scale(${inScale})`
        incoming.style.opacity = String(p)
      }
    }
  }

  const onEnd = () => {
    if (!active) return
    active = false
    card.classList.remove('dragging')
    ghostPrev?.classList.remove('dragging')
    ghostNext?.classList.remove('dragging')

    if (locked === 'h' && Math.abs(dx) > 48) {
      suppressClickUntil = Date.now() + 280
      const dir = dx < 0 ? 1 : -1
      const incoming = dir === 1 ? ghostNext : ghostPrev
      card.style.transform = `translateX(${-dir * 130}px) scale(.82)`
      card.style.opacity = '0'
      if (incoming) {
        incoming.style.transform = 'translateX(0px) scale(1)'
        incoming.style.opacity = '1'
      }
      setTimeout(() => {
        homeIndex = (homeIndex + dir + total) % total
        renderHomePane()
      }, 220)
    } else {
      resetAll()
    }
    locked = null
  }

  // Native touch events so e.preventDefault() locks vertical scroll immediately on iPhone
  deck.addEventListener('touchstart', e => {
    if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target)
  }, { passive: true })
  deck.addEventListener('touchmove', e => {
    if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e)
  }, { passive: false })
  deck.addEventListener('touchend', onEnd)
  deck.addEventListener('touchcancel', onEnd)

  // Mouse fallback
  deck.addEventListener('mousedown', e => onStart(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (active && e.buttons === 1) onMove(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', onEnd)
}

function initGestures() {
  // 1. Live 4-Page Horizontal Pager (shows next page in real time + syncs dock pill!)
  const viewport = document.getElementById('pagerViewport')
  const track = document.getElementById('pagerTrack')
  const pill = document.getElementById('dockPill')
  let pStartX = 0, pStartY = 0, pDx = 0, pLocked = null, pActive = false, pStartIdx = 0

  viewport.addEventListener('pointerdown', e => {
    if (e.target.closest('#swipeDeck, .swipe-del-wrap, input, select, textarea, button')) return
    pStartX = e.clientX; pStartY = e.clientY; pDx = 0; pLocked = null; pActive = true
    pStartIdx = getTabIndex()
  })
  viewport.addEventListener('pointermove', e => {
    if (!pActive) return
    const curDx = e.clientX - pStartX
    const curDy = e.clientY - pStartY
    if (pLocked === null && (Math.abs(curDx) > 9 || Math.abs(curDy) > 9)) {
      pLocked = Math.abs(curDx) > Math.abs(curDy) * 1.2 ? 'h' : 'v'
      if (pLocked === 'h') {
        track.classList.add('dragging')
        pill.classList.add('dragging')
      }
    }
    if (pLocked === 'h') {
      const w = viewport.offsetWidth || 390
      let rawDx = curDx
      if ((pStartIdx === 0 && rawDx > 0) || (pStartIdx === 3 && rawDx < 0)) rawDx *= 0.25
      pDx = rawDx
      const progress = pStartIdx - (pDx / w) // fractional page index 0..3
      const clamped = Math.max(-0.25, Math.min(3.25, progress))
      track.style.transform = `translateX(${-clamped * 25}%)`
      pill.style.transform = `translateX(${Math.max(0, Math.min(3, clamped)) * 100}%)`
    }
  })
  const finishPager = () => {
    if (!pActive) return
    pActive = false
    if (pLocked === 'h') {
      const w = viewport.offsetWidth || 390
      let target = pStartIdx
      if (pDx < -w * 0.18 && pStartIdx < 3) target = pStartIdx + 1
      else if (pDx > w * 0.18 && pStartIdx > 0) target = pStartIdx - 1
      if (target !== pStartIdx) suppressClickUntil = Date.now() + 250
      state.tab = TABS[target]
      saveState()
      setPagerPosition(target, true)
    }
    pLocked = null
  }
  viewport.addEventListener('pointerup', finishPager)
  viewport.addEventListener('pointercancel', finishPager)

  // 2. Draggable Liquid Glass Dock Pill (enlarges while sliding, animates page only on release!)
  const dock = document.getElementById('appDock')
  let dActive = false, dTargetIdx = 0

  const updateDockDrag = clientX => {
    const rect = dock.getBoundingClientRect()
    const innerW = rect.width - 10
    const slotW = innerW / 4
    const relX = Math.max(0, Math.min(innerW - slotW, clientX - rect.left - 5 - slotW / 2))
    const frac = relX / slotW // 0..3
    pill.style.transform = `translateX(${frac * 100}%) scale(1.12, 1.14)`
    dTargetIdx = Math.max(0, Math.min(3, Math.round(frac)))
    document.querySelectorAll('#appDock .dock-btn').forEach((b, i) => b.classList.toggle('on', i === dTargetIdx))
  }

  dock.addEventListener('pointerdown', e => {
    dActive = true
    dTargetIdx = getTabIndex()
    dock.setPointerCapture?.(e.pointerId)
    pill.classList.add('dragging')
    updateDockDrag(e.clientX)
  })
  dock.addEventListener('pointermove', e => {
    if (!dActive) return
    updateDockDrag(e.clientX)
  })
  const finishDock = () => {
    if (!dActive) return
    dActive = false
    state.tab = TABS[dTargetIdx]
    saveState()
    setPagerPosition(dTargetIdx, true)
  }
  dock.addEventListener('pointerup', finishDock)
  dock.addEventListener('pointercancel', finishDock)

  // 3. Overlay View 1:1 Swipe-Right Back Gesture (ignore swipe-delete rows & detail card)
  const overlay = document.getElementById('overlayView')
  let oStartX = 0, oStartY = 0, oDx = 0, oLocked = null, oActive = false
  overlay.addEventListener('pointerdown', e => {
    if (e.target.closest('input, select, textarea, button, #detailSwipeDeck, .swipe-del-wrap')) return
    oStartX = e.clientX; oStartY = e.clientY; oDx = 0; oLocked = null; oActive = true
  })
  overlay.addEventListener('pointermove', e => {
    if (!oActive) return
    const curDx = e.clientX - oStartX
    const curDy = e.clientY - oStartY
    if (oLocked === null && (Math.abs(curDx) > 10 || Math.abs(curDy) > 10)) {
      oLocked = (curDx > 0 && Math.abs(curDx) > Math.abs(curDy) * 1.2) ? 'h' : 'v'
      if (oLocked === 'h') overlay.classList.add('dragging')
    }
    if (oLocked === 'h') {
      oDx = Math.max(0, curDx)
      overlay.style.transform = `translateX(${oDx}px)`
    }
  })
  const finishOverlay = () => {
    if (!oActive) return
    oActive = false
    overlay.classList.remove('dragging')
    if (oLocked === 'h' && oDx > 80) {
      closeOverlay()
    } else if (oLocked === 'h') {
      overlay.style.transform = ''
    }
    oLocked = null
  }
  overlay.addEventListener('pointerup', finishOverlay)
  overlay.addEventListener('pointercancel', finishOverlay)

  // 4. Recall Bottom Sheet swipe-down to dismiss
  const sheet = document.getElementById('sheet')
  const grabber = document.getElementById('sheetGrabber')
  let sStartY = 0, sDy = 0, sActive = false
  sheet.addEventListener('pointerdown', e => {
    if (remWheelOpen || sheet.classList.contains('fullscreen')) return
    if (e.target.closest('#remListScroll') && (document.getElementById('remListScroll')?.scrollTop || 0) > 0) return
    if (e.target !== grabber && !grabber.contains(e.target) && sheet.scrollTop > 0) return
    if (e.target.closest('button, input, label, .rem-swipe-wrap')) return
    sStartY = e.clientY; sDy = 0; sActive = true
    sheet.classList.add('dragging')
  })
  sheet.addEventListener('pointermove', e => {
    if (!sActive) return
    sDy = Math.max(0, e.clientY - sStartY)
    if (sDy > 0) sheet.style.transform = `translateY(${sDy}px)`
  })
  const finishSheet = () => {
    if (!sActive) return
    sActive = false
    sheet.classList.remove('dragging')
    if (sDy > 65) closeSheet()
    else sheet.style.transform = ''
  }
  sheet.addEventListener('pointerup', finishSheet)
  sheet.addEventListener('pointercancel', finishSheet)

  // 5. Pull-to-Refresh on Home pane (native touchmove preventDefault for iOS + mouse fallback)
  const paneHome = document.getElementById('pane-home')
  let rStartY = 0, rStartX = 0, rPull = 0, rActive = false

  const startPtr = (x, y, target) => {
    if (ptrRefreshing || paneHome.scrollTop > 2) return
    if (target?.closest('select, input')) return
    const upEl = target?.closest('#upNextList')
    if (upEl && upEl.scrollTop > 0) return
    rStartY = y
    rStartX = x
    rPull = 0
    rActive = true
  }

  const movePtr = (x, y, e) => {
    if (!rActive || ptrRefreshing) return
    if (paneHome.scrollTop > 2) { rActive = false; return }
    const dy = y - rStartY
    const dx = x - rStartX
    if (dy <= 6 || Math.abs(dx) > dy * 0.9) return
    if (e && e.cancelable) e.preventDefault()
    rPull = Math.min(82, dy * 0.55)
    const ind = document.getElementById('ptrIndicator')
    const sp = document.getElementById('ptrSpinner')
    if (ind) {
      ind.classList.add('dragging')
      ind.style.height = `${rPull}px`
      ind.style.opacity = String(Math.min(1, rPull / 36))
    }
    if (sp) sp.style.transform = `rotate(${rPull * 5}deg)`
  }

  const finishPtr = () => {
    if (!rActive) return
    rActive = false
    const ind = document.getElementById('ptrIndicator')
    if (!ind) return
    ind.classList.remove('dragging')
    if (rPull >= 46) {
      ptrRefreshing = true
      ind.style.height = ''
      ind.style.opacity = ''
      ind.classList.add('refreshing')
      setTimeout(() => {
        feedShift += 1
        homeIndex = 0
        ptrRefreshing = false
        renderHomePane()
        showToast('Words refreshed')
      }, 650)
    } else {
      ind.style.height = '0px'
      ind.style.opacity = '0'
    }
    rPull = 0
  }

  // Native Touch Events (required on iPhone Safari so pull-down isn't cancelled by overscroll!)
  paneHome.addEventListener('touchstart', e => {
    if (e.touches.length === 1) startPtr(e.touches[0].clientX, e.touches[0].clientY, e.target)
  }, { passive: true })
  paneHome.addEventListener('touchmove', e => {
    if (e.touches.length === 1) movePtr(e.touches[0].clientX, e.touches[0].clientY, e)
  }, { passive: false })
  paneHome.addEventListener('touchend', finishPtr)
  paneHome.addEventListener('touchcancel', finishPtr)

  // 5. Onboarding Horizontal Swipe (Next / Back)
  const obEl = document.getElementById('onboardOverlay')
  let obSx = 0, obSy = 0, obDx = 0, obActive = false, obLocked = null
  obEl.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea, select, button')) return
    obSx = e.touches[0].clientX; obSy = e.touches[0].clientY; obDx = 0; obActive = true; obLocked = null
  }, { passive: true })
  obEl.addEventListener('touchmove', e => {
    if (!obActive || e.touches.length !== 1) return
    const dx = e.touches[0].clientX - obSx
    const dy = e.touches[0].clientY - obSy
    if (obLocked === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      obLocked = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'h' : 'v'
    }
    if (obLocked === 'h') obDx = dx
  }, { passive: true })
  obEl.addEventListener('touchend', () => {
    if (!obActive) return
    obActive = false
    if (obLocked === 'h' && Math.abs(obDx) > 58) {
      if (obDx < 0 && onboardStep < 4) { onboardStep++; renderOnboarding() }
      else if (obDx > 0 && onboardStep > 0) { onboardStep--; renderOnboarding() }
    }
    obLocked = null
  })

  // Mouse fallback (for desktop/touchpad testing)
  paneHome.addEventListener('mousedown', e => startPtr(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (rActive && e.buttons === 1) movePtr(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', finishPtr)
}

/* ---------- Modal Backdrops & Global Clicks ---------- */
document.getElementById('sheetBackdrop').onclick = e => {
  if (e.target.id === 'sheetBackdrop') closeSheet()
}
document.getElementById('avatarFileInput').onchange = e => {
  handleAvatarFile(e.target.files?.[0])
}
document.addEventListener('click', () => {
  const m = document.getElementById('classMenu')
  if (m) m.classList.remove('open')
})

/* ---------- Boot ---------- */
async function init() {
  await registerSW()
  await loadSFSymbols()

  document.getElementById('ic-home').innerHTML = ICONS.home
  document.getElementById('ic-saved').innerHTML = ICONS.saved
  document.getElementById('ic-curr').innerHTML = ICONS.curr
  syncDockAvatar()

  initGestures()
  renderAll()
  renderOnboarding()

  const params = new URLSearchParams(location.search)
  const wParam = params.get('word')
  if (wParam) {
    state.onboarded = true
    renderOnboarding()
    openNotificationWordSheet(wParam)
  } else if (state.onboarded && state.profile.firstName && state.lastActiveAt && (Date.now() - state.lastActiveAt) > 12 * 60 * 60 * 1000) {
    setTimeout(() => showToast(`Welcome back, ${state.profile.firstName}`), 450)
  }

  state.lastActiveAt = Date.now()
  saveState()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      state.lastActiveAt = Date.now()
      saveState()
    }
  })

  checkScheduledReminders()
  setInterval(checkScheduledReminders, 1000)

  // Warm up Piper neural voice + cached slug index in background
  loadCachedPiperIndex()
  setTimeout(() => getPiperSession(false), 1500)
}

init()
})()
