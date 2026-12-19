;(() => {
const { BOOK_LIBRARY, INDEPENDENT_TRACKS, LEVEL_WORDS, SAMPLE_STUDENTS, DEFAULT_STATE, WORD_META, INTEREST_OPTIONS, TEACHER_SUBJECTS, COMMON_ROOTS } = window.VOCABULUM_DATA
const { CUSTOM_AUDIO_CACHE, PIPER_MODEL_CACHE, getVoiceStatus, loadCachedPiperIndex, getPiperSession, generateWordAudio, speakWord } = window.VOCABULUM_AUDIO
const { searchSchools } = window.VOCABULUM_SCHOOLS
const QUIZ = window.VOCABULUM_QUIZ
const BOOKS = window.VOCABULUM_BOOKS
const DB = window.VOCABULUM_DB
const GC = window.VOCABULUM_CLASSROOM

const STORAGE_KEY = 'vocabulum_pwa_v2'
const APP_VERSION = '1.2.56'
const APP_BUILD = 'vocabulum-pwa-v196'

// Capture ?join=CODE or ?invite=CLASS_ID immediately before desktop router replaces URL
try {
  const _sp = new URLSearchParams(window.location.search)
  const _jp = _sp.get('join')
  if (_jp) sessionStorage.setItem('vocabulum_pending_join', _jp.trim().toUpperCase())
  const _ip = _sp.get('invite')
  if (_ip) sessionStorage.setItem('vocabulum_pending_invite', _ip.trim())
} catch {}
const APP_ICONS = [
  { id: 'mesa', label: 'Mesa' },
  { id: 'dark', label: 'Dark' },
  { id: 'classic', label: 'Ink' },
  { id: 'terracotta', label: 'Terracotta' }
]
const TABS = ['home', 'saved', 'curriculum', 'profile']
const STAGES = ['Foundational', 'Developing', 'Intermediate', 'Proficient', 'Advanced', 'Mastery']

function dedupeBooksArray(list) {
  if (!Array.isArray(list) || !list.length) return []
  const byKey = new Map()
  for (const b of list) {
    if (!b || !b.title) continue
    const clsKey = String(b.remoteClassId || b.classId || b.subject || '').trim().toLowerCase()
    const titleKey = String(b.title || '').trim().toLowerCase()
    const key = `${clsKey}|${titleKey}`
    if (!byKey.has(key)) {
      byKey.set(key, { ...b, words: Array.isArray(b.words) ? [...b.words] : [] })
    } else {
      const prev = byKey.get(key)
      const seen = new Set((prev.words || []).map(w => String(w.word || '').toLowerCase()))
      for (const w of (b.words || [])) {
        const low = String(w.word || '').toLowerCase()
        if (!seen.has(low)) { seen.add(low); prev.words.push(w) }
      }
      if (!prev.cover && b.cover) prev.cover = b.cover
      if (!prev.dueDate && b.dueDate) prev.dueDate = b.dueDate
      if (!prev.unitId && b.unitId) prev.unitId = b.unitId
      if (b.chapters && prev.chapters && !prev.chapters.includes(b.chapters)) {
        prev.chapters = `${prev.chapters}, ${b.chapters}`
      }
    }
  }
  return [...byKey.values()]
}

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
    if (!Array.isArray(merged.assignedBooks)) merged.assignedBooks = []
    if (!Array.isArray(merged.teacherClasses)) merged.teacherClasses = []
    if (!Array.isArray(merged.joinedClassIds)) merged.joinedClassIds = []
    if (!Array.isArray(merged.customSets)) merged.customSets = []
    if (!Array.isArray(merged.pendingInvites)) merged.pendingInvites = []
    if (!Array.isArray(merged.declinedInviteIds)) merged.declinedInviteIds = []
    if (!merged.handledInvites || typeof merged.handledInvites !== 'object') merged.handledInvites = {}
    if (!merged.wordProgress || typeof merged.wordProgress !== 'object') merged.wordProgress = {}
    if (!merged.wordViews || typeof merged.wordViews !== 'object') merged.wordViews = {}
    if (!merged.customAudioUrls || typeof merged.customAudioUrls !== 'object') merged.customAudioUrls = {}
    const legacyStageMap = {
      'Elementary': 'Foundational',
      'Middle School': 'Developing',
      'High School': 'Intermediate',
      'College': 'Proficient',
      'Adult': 'Advanced',
      'Working Adult': 'Advanced',
      'Other': 'Intermediate'
    }
    if (legacyStageMap[merged.profile.ageGroup]) merged.profile.ageGroup = legacyStageMap[merged.profile.ageGroup]
    merged.assignedBooks = dedupeBooksArray(merged.assignedBooks)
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
let phoneStuClassTab = 'sets'
let phoneStuUnitTab = 'all'
let mobTeacherClsTab = 'sets'
let homeIndex = 0
let currClass = 'ela'
let openStudentClassId = null
let lastCurrMultiBooks = null
let lastOnboardStep = -2
let feedShift = 0
let ptrRefreshing = false
let savedWordSort = 'recent'   // 'recent' | 'az' | 'review'
let savedCollSort = 'default'  // 'default' | 'count' | 'az'
let openSavedCollName = null
let collapsedColls = new Set()
let toastTimer = null
let suppressClickUntil = 0
let swReg = null
const NOTIF_SLOT_KEY = 'vocabulum_last_notif_slot'
let lastNotifSlot = ''
try { lastNotifSlot = localStorage.getItem(NOTIF_SLOT_KEY) || '' } catch {}
let updateStatus = ''
let updateAvailable = false
let devUnlocked = false
let adminStatus = { isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
let versionTapCount = 0
let versionTapTimer = null
let returnToSettings = false

// Teacher UI state (persisted across page close/reopen)
const MOB_NAV_KEY = 'vocabulum_mob_nav_v1'
const OPEN_MODAL_KEY = 'vocabulum_open_modal_v1'
const _savedMobNav = (() => {
  try { return JSON.parse(localStorage.getItem(MOB_NAV_KEY) || '{}') || {} } catch { return {} }
})()
let teacherTab = _savedMobNav.teacherTab || 'classes' // 'classes' | 'books' | 'add' | 'words'
let openTeacherClassId = _savedMobNav.openTeacherClassId || null
function saveMobNavState() {
  try { localStorage.setItem(MOB_NAV_KEY, JSON.stringify({ teacherTab, openTeacherClassId })) } catch {}
}
function setOpenModalPersist(name) {
  try {
    if (name) localStorage.setItem(OPEN_MODAL_KEY, name)
    else localStorage.removeItem(OPEN_MODAL_KEY)
  } catch {}
}
let tFilterClassId = 'all'
let tTargetClassId = ''
let tBookQuery = ''
let tExtBooks = []
let tExtTimer = null
let tBookResults = null
let tBookSearching = false
let tSelectedBook = null
let tBookChapters = []
let tSelectedChapterIdx = 0
let tBookParagraphs = []
let tSelectedParaIdx = -1 // -1 = All Chapter, 0..N = specific paragraph
let tBookMode = 'paragraphs' // 'paragraphs' | 'reader'
let tReaderRecSet = new Set()
let tReaderPicked = new Set()
let tGeneratedWords = []
let tSelectedWordIds = new Set()
let tGenerating = false
let tMasteryRows = []
let tMasteryLoading = false

// Overlay state: null | { type: 'detail', wordId } | { type: 'teacher' } | { type: 'school' }
let activeOverlay = null

// Onboarding state
let onboardStep = -1
let preEmailModalOpen = false
let preEmailMode = 'password' // 'password' | 'code'
let preOtpEmail = ''
let preOtpCooldown = 0
let preOtpTimer = null
let usernameEditedManually = false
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
let remWordId = '' // optional pinned word ID for new reminder

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  DB?.schedulePushState(state)
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && DB?.getUser?.()) {
    DB.schedulePushSync(swReg, state.reminders)
  }
}

/* ---------- Theme (System Default / Light / Dark) ---------- */
const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
function updateStatusBarColor(hex) {
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove())
  requestAnimationFrame(() => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = hex
    document.head.appendChild(meta)
    document.documentElement.style.opacity = '0.999'
    requestAnimationFrame(() => {
      document.documentElement.style.opacity = ''
    })
  })
}
function applyTheme() {
  const pref = state.theme || 'system'
  const resolved = pref === 'system' ? (darkMediaQuery.matches ? 'dark' : 'light') : pref
  const doc = document.documentElement
  doc.dataset.theme = resolved
  doc.dataset.dyslexia = state.dyslexiaMode ? '1' : '0'
  doc.dataset.fontScale = String(state.fontScale || 100)
  doc.dataset.highContrast = state.highContrast ? '1' : '0'
  doc.dataset.reducedMotion = state.reducedMotion ? '1' : '0'
  window.VOCABULUM_AUDIO?.setSlowMode?.(Boolean(state.slowAudio))
  updateStatusBarColor(resolved === 'dark' ? '#161310' : (resolved === 'mesa' ? '#8a3122' : '#efe5cf'))
}
darkMediaQuery.addEventListener?.('change', () => {
  if ((state.theme || 'system') === 'system') applyTheme()
})
applyTheme()

function getAppIconUrl(size = 192) {
  const id = APP_ICONS.some(i => i.id === state.appIcon) ? state.appIcon : 'mesa'
  return `assets/icon-${id}-${size}.png?v=153`
}
function getAppIconSvgUrl() {
  const id = APP_ICONS.some(i => i.id === state.appIcon) ? state.appIcon : 'mesa'
  return `assets/logos/icon/${id}/vocabulum-${id}.svg?v=153`
}
function getSealLogoUrl() {
  const id = APP_ICONS.some(i => i.id === state.appIcon) ? state.appIcon : 'mesa'
  return `assets/logos/seal/${id}/vocabulum-${id}.svg?v=153`
}
function getWordmarkHtml(height = 36) {
  const id = APP_ICONS.some(i => i.id === state.appIcon) ? state.appIcon : 'mesa'
  if (window.VOCABULUM_WORDMARK?.renderWordmark) return window.VOCABULUM_WORDMARK.renderWordmark(id, height)
  return `<span class="serif">Vocabulum</span>`
}
function applyAppIcon() {
  const apple = document.querySelector('link[rel="apple-touch-icon"]')
  if (apple) apple.href = getAppIconUrl(180)
  const favSvg = document.querySelector('link[rel="icon"][type="image/svg+xml"]')
  if (favSvg) favSvg.href = getAppIconSvgUrl()
  const favPng = document.querySelector('link[rel="icon"][type="image/png"]')
  if (favPng) favPng.href = getAppIconUrl(192)
}
applyAppIcon()

/* ---------- Icons ---------- */
function ms(name, cls = '') {
  return `<span class="ms ${cls}" aria-hidden="true">${name}</span>`
}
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
  xmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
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
        if (k === 'xmark') ICONS.close = ICONS[k]
      }
    } catch {}
  }))
}

/* ---------- U.S. School & College Directory (delegated to schools.js) ---------- */
async function searchUSSchools(query) {
  const q = query.trim()
  if (q.length < 2) return
  schoolLoading = true
  schoolError = ''
  renderSchoolUi()
  const { results, error } = await searchSchools(q, 5)
  schoolResults = results
  schoolError = error
  schoolLoading = false
  renderSchoolUi()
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
        markCurrentSlotNotified()
        openNotificationWordSheet(event.data.wordId)
      } else if (event.data?.type === 'OPEN_INVITE') {
        refreshClassesFromRemote().then(() => {
          const inv = (state.pendingInvites || []).find(i => i.id === event.data.inviteClassId) || (state.pendingInvites || [])[0]
          if (inv) openClassInviteModal(inv)
        })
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
      const pushRes = await DB?.registerWebPush?.(swReg, state.reminders)
      showToast(pushRes?.ok ? 'Background push alerts enabled' : 'Notifications enabled')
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
    if (state.schoolConnected) {
      for (const b of getAssignedBooks()) add(b.words)
    }
  } else {
    for (const t of list) {
      if (t === 'school') {
        for (const b of getAssignedBooks()) add(b.words)
      } else if (INDEPENDENT_TRACKS[t]) add(INDEPENDENT_TRACKS[t].words)
    }
  }
  return pool.length ? pool : getFeedWords()
}

function pickWordForReminder(rem) {
  if (rem?.wordId) {
    const pinned = getWordById(rem.wordId)
    if (pinned) return pinned
  }
  const pool = getWordsForTopics(rem?.topics)
  if (!pool.length) return null

  const recent = new Set((state.remHistory || []).slice(-10))
  let candidates = pool.filter(w => !recent.has(w.id))
  if (!candidates.length) candidates = pool

  // Spaced Repetition priority: missed or due words resurface first in lock-screen pings
  const now = Date.now()
  const prog = state.wordProgress || {}
  const due = candidates.filter(w => prog[w.id] && prog[w.id].nextReviewAt <= now)
  if (due.length) {
    return due[Math.floor(Math.random() * due.length)]
  }

  // Otherwise least-seen algorithm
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

function getCurrentDaySlot() {
  const now = new Date()
  let h = now.getHours()
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  const slot = `${h}:${String(now.getMinutes()).padStart(2, '0')} ${ampm}`
  return { slot, daySlot: `${now.toDateString()}-${slot}` }
}

function markCurrentSlotNotified(daySlot = null) {
  const val = daySlot || getCurrentDaySlot().daySlot
  lastNotifSlot = val
  try { localStorage.setItem(NOTIF_SLOT_KEY, val) } catch {}
}

function checkScheduledReminders() {
  if (getNotifState() !== 'granted') return
  const { slot, daySlot } = getCurrentDaySlot()
  const match = state.reminders.find(r => r.enabled && r.time === slot)
  if (match && lastNotifSlot !== daySlot) {
    markCurrentSlotNotified(daySlot)
    sendRealNotification(pickWordForReminder(match), 0)
  }
}

/* ---------- Data Helpers ---------- */
function getAssignedBooks() {
  return Array.isArray(state.assignedBooks) ? state.assignedBooks : []
}

function getActiveBook() {
  const books = getAssignedBooks()
  if (!books.length) return null
  return books.find(b => b.id === state.activeBookId) || books[0]
}

function getIndependentWords() {
  const stage = state.profile.ageGroup
  if (stage === 'Foundational') return INDEPENDENT_TRACKS.elementary.words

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
  if (state.profile.ageGroup === 'Foundational') return 'Foundational'
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []
  if (!chosen.length) return 'Everyday Life'
  const labels = chosen.map(id => (INTEREST_OPTIONS.find(o => o.id === id) || {}).label).filter(Boolean)
  if (labels.length <= 2) return labels.join(', ')
  return `${labels[0]}, ${labels[1]} +${labels.length - 2}`
}

function getAllWords() {
  const all = [...(state.personalWords || []), ...state.customWords]
  for (const s of (state.customSets || [])) all.push(...(s.words || []))
  for (const b of getAssignedBooks()) all.push(...(b.words || []))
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

function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getStreakPauseInfo() {
  const now = Date.now()
  const DAY = 86400000
  const sp = state.streakPause || { active: false, startedAt: 0, usedDays: 0, cycleStartAt: 0, baseCount: 0 }
  let usedDays = Number(sp.usedDays || 0)
  let cycleStartAt = Number(sp.cycleStartAt || 0)
  // Reset 7-day pause bank after 30 days (when not actively paused)
  if (!sp.active && cycleStartAt && (now - cycleStartAt) >= 30 * DAY) {
    usedDays = 0
    cycleStartAt = 0
  }
  const active = Boolean(sp.active && sp.startedAt)
  const elapsedMs = active ? Math.max(0, now - sp.startedAt) : 0
  const elapsedDays = active ? Math.floor(elapsedMs / DAY) : 0
  const maxAllowedThisPause = Math.max(0, 7 - usedDays)
  const effectiveElapsed = Math.min(elapsedDays, maxAllowedThisPause)
  const totalUsed = Math.min(7, usedDays + effectiveElapsed)
  const remainingDays = Math.max(0, 7 - totalUsed)
  const decayDays = Math.max(0, totalUsed - 3) - Math.max(0, usedDays - 3)
  const freeDaysLeft = Math.max(0, 3 - totalUsed)
  const expired = active && elapsedDays >= maxAllowedThisPause && maxAllowedThisPause > 0
  return {
    active: active && !expired,
    expired,
    startedAt: sp.startedAt || 0,
    baseCount: Number(sp.baseCount || state.streak?.count || 0),
    usedDays,
    totalUsed,
    remainingDays,
    freeDaysLeft,
    decayDays,
    cycleStartAt
  }
}

function getStreakCount() {
  const info = getStreakPauseInfo()
  if (info.active) {
    return Math.max(0, info.baseCount - info.decayDays)
  }
  if (info.expired) {
    const decayed = Math.max(0, info.baseCount - info.decayDays)
    state.streakPause = { active: false, startedAt: 0, usedDays: 7, cycleStartAt: info.cycleStartAt || Date.now(), baseCount: 0 }
    state.streak = { count: decayed, lastDate: getLocalDateKey(new Date(Date.now() - 86400000)) }
    saveState()
    return decayed
  }
  const st = state.streak || { count: 0, lastDate: '' }
  if (!st.lastDate || !st.count) return 0
  const today = getLocalDateKey()
  const yest = getLocalDateKey(new Date(Date.now() - 86400000))
  if (st.lastDate === today || st.lastDate === yest) return st.count
  return 0
}

function pauseStreakNow() {
  const cur = getStreakCount()
  const info = getStreakPauseInfo()
  if (info.active) { showToast('Streak is already paused'); return false }
  if (info.remainingDays <= 0) { showToast('No pause days left in your 7-day bank'); return false }
  if (cur <= 0) { showToast('Build at least a 1-day streak before pausing'); return false }
  const now = Date.now()
  state.streakPause = {
    active: true,
    startedAt: now,
    usedDays: info.usedDays,
    cycleStartAt: info.cycleStartAt || now,
    baseCount: cur,
    prevLastDate: state.streak?.lastDate || ''
  }
  saveState()
  renderAll()
  showToast(`Streak paused (${info.remainingDays}d bank available)`)
  return true
}

function resumeStreakPause(silent = false) {
  const info = getStreakPauseInfo()
  if (!state.streakPause?.active) return false
  const elapsedMs = Math.max(0, Date.now() - (state.streakPause.startedAt || Date.now()))
  // Grace window of 15 min so accidental taps don't burn a day; otherwise count full/started days
  const prevUsed = info.usedDays || 0
  const prevLastDate = state.streakPause.prevLastDate || ''
  const burned = elapsedMs < 15 * 60000 ? 0 : Math.max(1, Math.ceil(elapsedMs / 86400000))
  const newUsed = Math.min(7, prevUsed + burned)
  const decay = Math.max(0, newUsed - 3) - Math.max(0, prevUsed - 3)
  const resumedCount = Math.max(0, info.baseCount - decay)
  const yestKey = getLocalDateKey(new Date(Date.now() - 86400000))
  state.streakPause = {
    active: false,
    startedAt: 0,
    usedDays: newUsed,
    cycleStartAt: info.cycleStartAt || Date.now(),
    baseCount: 0,
    prevLastDate: ''
  }
  state.streak = {
    count: resumedCount,
    lastDate: burned === 0 ? (prevLastDate || yestKey) : yestKey
  }
  saveState()
  if (!silent) {
    renderAll()
    showToast(`Streak resumed at ${resumedCount} day${resumedCount === 1 ? '' : 's'}`)
  }
  return true
}

function openMfaChallengeModal(onVerified) {
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">TWO-FACTOR AUTHENTICATION</div>
        <div class="serif" style="font-size:24px;line-height:1.15">Authenticator Code</div>
      </div>
      <button class="sheet-icon-btn" id="mfaChClose" aria-label="Cancel"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="app-pos" style="line-height:1.5">Enter the 6-digit code from your authenticator app to finish signing in.</div>
    <input class="app-input mono" id="mfaChCodeInp" inputmode="numeric" maxlength="6" placeholder="000000" style="font-size:20px;letter-spacing:6px;text-align:center">
    <button type="button" class="app-btn p" id="mfaChVerifyBtn" style="width:100%">${ms('verified_user', 'ms-sm')} Verify &amp; Sign In</button>
  `
  const cancelSignIn = async () => {
    closeSheet()
    await DB?.signOut?.()
    renderAll()
  }
  content.querySelector('#mfaChClose').onclick = cancelSignIn
  const inp = content.querySelector('#mfaChCodeInp')
  const verifyNow = async () => {
    const code = (inp.value || '').trim()
    if (code.length < 6) { showToast('Enter the 6-digit code'); return }
    const btn = content.querySelector('#mfaChVerifyBtn')
    btn.disabled = true
    const res = await DB.verifyMfaSignIn(code)
    btn.disabled = false
    if (res.error) { showToast(res.error); return }
    closeSheet()
    if (typeof onVerified === 'function') onVerified()
  }
  content.querySelector('#mfaChVerifyBtn').onclick = verifyNow
  inp.onkeydown = e => { if (e.key === 'Enter') verifyNow() }
  sheet.style.transform = ''
  bd.classList.add('open')
  requestAnimationFrame(() => inp.focus())
}

function openForgotPasswordModal(prefillEmail = '', directSetOnly = false) {
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  let step = directSetOnly ? 2 : 0
  let email = String(prefillEmail || '').trim()
  let resendTimer = null
  let secondsLeft = 0

  const stopTimer = () => {
    if (resendTimer) { clearInterval(resendTimer); resendTimer = null }
  }
  const closeClean = () => { stopTimer(); closeSheet() }

  const startCountdown = () => {
    stopTimer()
    secondsLeft = 45
    const syncLabel = () => {
      const slot = content.querySelector('#fpResendSlot')
      if (!slot) { stopTimer(); return }
      if (secondsLeft > 0) {
        slot.innerHTML = `<span class="app-pos" style="font-size:12px">Resend code in <b>${secondsLeft}s</b></span>`
      } else {
        stopTimer()
        slot.innerHTML = `<button type="button" class="dk-inline-link" id="fpResendLink" style="font-size:12.5px">Resend code</button>`
        const link = slot.querySelector('#fpResendLink')
        if (link) link.onclick = async () => {
          link.disabled = true
          const res = await DB.sendPasswordResetCode(email)
          if (res.error) { link.disabled = false; showToast(res.error); return }
          showToast('New code sent to your email')
          startCountdown()
        }
      }
    }
    syncLabel()
    resendTimer = setInterval(() => {
      secondsLeft = Math.max(0, secondsLeft - 1)
      syncLabel()
    }, 1000)
  }

  const renderReset = () => {
    stopTimer()
    if (step === 0) {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <div class="app-eyebrow">ACCOUNT RECOVERY</div>
            <div class="serif" style="font-size:24px;line-height:1.15">Reset Password</div>
          </div>
          <button class="sheet-icon-btn" id="fpCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div class="app-pos" style="line-height:1.5">Enter your account email and we'll generate a one-time recovery code to reset your password securely.</div>
        <input class="app-input" id="fpEmailInp" type="email" placeholder="Email address" value="${escapeHtml(email)}" autocomplete="email">
        <button type="button" class="app-btn p" id="fpSendCodeBtn" style="width:100%;margin-top:4px">${ms('mail', 'ms-sm')} Generate Code</button>
      `
      content.querySelector('#fpCloseBtn').onclick = closeClean
      const inp = content.querySelector('#fpEmailInp')
      const sendNow = async () => {
        email = (inp.value || '').trim()
        if (!email || !email.includes('@')) { showToast('Enter a valid email address'); return }
        const btn = content.querySelector('#fpSendCodeBtn')
        btn.disabled = true
        const res = await DB.sendPasswordResetCode(email)
        btn.disabled = false
        if (res.error) { showToast(res.error); return }
        showToast('Recovery code sent! Check your email')
        step = 1
        renderReset()
      }
      content.querySelector('#fpSendCodeBtn').onclick = sendNow
      inp.onkeydown = e => { if (e.key === 'Enter') sendNow() }
      requestAnimationFrame(() => inp.focus())
    } else if (step === 1) {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <div class="app-eyebrow">VERIFY CODE</div>
            <div class="serif" style="font-size:24px;line-height:1.15">Enter Reset Code</div>
          </div>
          <button class="sheet-icon-btn" id="fpCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div class="app-pos" style="line-height:1.45">We sent a 6-digit recovery code to <b>${escapeHtml(email)}</b>.</div>
        <div style="display:flex;flex-direction:column;gap:5px">
          <input class="app-input mono" id="fpCodeInp" inputmode="numeric" maxlength="10" placeholder="6-digit recovery code">
          <div id="fpResendSlot" style="text-align:left;min-height:18px;padding-left:2px"></div>
        </div>
        <input class="app-input" id="fpNewPassInp" type="password" placeholder="New password (6+ chars)" autocomplete="new-password">
        <input class="app-input" id="fpConfPassInp" type="password" placeholder="Confirm new password" autocomplete="new-password">
        <button type="button" class="app-btn p" id="fpVerifyBtn" style="width:100%;margin-top:4px">${ms('lock_reset', 'ms-sm')} Reset Password</button>
      `
      content.querySelector('#fpCloseBtn').onclick = closeClean
      startCountdown()
      content.querySelector('#fpVerifyBtn').onclick = async e => {
        const btn = e.currentTarget
        const code = (content.querySelector('#fpCodeInp')?.value || '').trim()
        const p1 = content.querySelector('#fpNewPassInp')?.value || ''
        const p2 = content.querySelector('#fpConfPassInp')?.value || ''
        if (!code) { showToast('Enter the recovery code'); return }
        if (p1.length < 6) { showToast('Password must be 6+ characters'); return }
        if (p1 !== p2) { showToast('Passwords do not match'); return }
        if (btn) btn.disabled = true
        const res = await DB.verifyResetCodeAndSetPassword(email, code, p1)
        if (btn) btn.disabled = false
        if (res.error) { showToast(res.error); return }
        closeClean()
        showToast('Password updated! Security alert sent to your email')
        renderAll()
      }
      requestAnimationFrame(() => content.querySelector('#fpCodeInp')?.focus())
    } else {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <div class="app-eyebrow">PASSWORD RECOVERY</div>
            <div class="serif" style="font-size:24px;line-height:1.15">Set New Password</div>
          </div>
          <button class="sheet-icon-btn" id="fpCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div class="app-pos">Your recovery link was verified. Choose a new password below.</div>
        <input class="app-input" id="fpNewPassInp" type="password" placeholder="New password (6+ chars)" autocomplete="new-password">
        <input class="app-input" id="fpConfPassInp" type="password" placeholder="Confirm new password" autocomplete="new-password">
        <button type="button" class="app-btn p" id="fpSaveNewBtn" style="width:100%">${ms('key', 'ms-sm')} Save New Password</button>
      `
      content.querySelector('#fpCloseBtn').onclick = closeClean
      content.querySelector('#fpSaveNewBtn').onclick = async e => {
        const btn = e.currentTarget
        const p1 = content.querySelector('#fpNewPassInp')?.value || ''
        const p2 = content.querySelector('#fpConfPassInp')?.value || ''
        if (p1.length < 6) { showToast('Password must be 6+ characters'); return }
        if (p1 !== p2) { showToast('Passwords do not match'); return }
        if (btn) btn.disabled = true
        const res = await DB.updatePassword(p1)
        if (btn) btn.disabled = false
        if (res.error) { showToast(res.error); return }
        closeClean()
        showToast('Password updated! Security alert sent to your email')
      }
    }
  }

  renderReset()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function openStreakPauseModal() {
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  const renderP = () => {
    const cur = getStreakCount()
    const info = getStreakPauseInfo()
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">STREAK PAUSE</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${info.active ? 'Streak is Paused' : 'Pause Your Streak'}</div>
        </div>
        <button class="sheet-icon-btn" id="spCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:8px;padding:14px 16px">
        <div class="prof-info-row"><span class="k">${ms('local_fire_department', 'ms-xs')} Current Streak</span><span class="v"><b>${cur} day${cur === 1 ? '' : 's'}</b></span></div>
        <div class="prof-info-row"><span class="k">${ms('hourglass_top', 'ms-xs')} Pause Bank Left</span><span class="v"><b>${info.remainingDays} / 7 days</b></span></div>
        <div class="prof-info-row"><span class="k">${ms('shield', 'ms-xs')} Free Grace Days Left</span><span class="v">${info.freeDaysLeft} / 3 days</span></div>
      </div>
      <div class="app-pos" style="line-height:1.5">
        Pause for up to <b>7 days</b> per 30-day cycle. Days <b>1 to 3</b> are completely free. Days <b>4 to 7</b> gently deduct <b>1 streak day per paused day</b> (max -4) so you never lose everything after a break. Your 7-day bank is cached so unpausing and re-pausing uses your remaining balance.
      </div>
      <div class="app-btns" style="margin-top:4px">
        <button type="button" class="app-btn" id="spCancelBtn">Close</button>
        ${info.active
          ? `<button type="button" class="app-btn p" id="spResumeBtn">${ms('play_arrow', 'ms-sm')} Resume Streak</button>`
          : `<button type="button" class="app-btn p" id="spStartBtn" ${info.remainingDays <= 0 || cur <= 0 ? 'disabled' : ''}>${ms('pause_circle', 'ms-sm')} Pause Streak</button>`}
      </div>
    `
    content.querySelector('#spCloseBtn').onclick = closeSheet
    content.querySelector('#spCancelBtn').onclick = closeSheet
    const stBtn = content.querySelector('#spStartBtn')
    if (stBtn) stBtn.onclick = () => { if (pauseStreakNow()) renderP() }
    const rsBtn = content.querySelector('#spResumeBtn')
    if (rsBtn) rsBtn.onclick = () => { if (resumeStreakPause()) renderP() }
  }

  renderP()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function setWordNote(wordId, text) {
  if (!wordId) return
  if (!state.wordNotes || typeof state.wordNotes !== 'object') state.wordNotes = {}
  const clean = String(text || '').trim().slice(0, 140)
  if (clean) state.wordNotes[wordId] = clean
  else delete state.wordNotes[wordId]
  saveState()
}

function bumpStreak() {
  if (state.streakPause?.active) resumeStreakPause(true)
  const today = getLocalDateKey()
  const yest = getLocalDateKey(new Date(Date.now() - 86400000))
  const st = state.streak || { count: 0, lastDate: '' }
  if (st.lastDate === today) return
  const nextCount = st.lastDate === yest ? (st.count || 0) + 1 : 1
  state.streak = { count: nextCount, lastDate: today }
}

function getDueReviewIds() {
  const wp = state.wordProgress || {}
  const now = Date.now()
  const allIds = new Set(getAllWords().map(w => w.id))
  return Object.entries(wp)
    .filter(([id, rec]) => allIds.has(id) && rec && Number(rec.nextReviewAt) <= now)
    .sort((a, b) => Number(a[1].nextReviewAt) - Number(b[1].nextReviewAt))
    .map(([id]) => id)
}

async function lookupAndSavePersonalWord(rawWord) {
  const clean = String(rawWord || '').trim()
  if (!clean) return null
  const existing = getAllWords().find(w => w.word.toLowerCase() === clean.toLowerCase())
  if (existing) {
    if (!state.savedIds.includes(existing.id)) {
      state.savedIds = [existing.id, ...state.savedIds]
      saveState()
    }
    return existing
  }
  const info = await BOOKS.lookupWordDetails(clean)
  const wObj = {
    id: 'my-' + Date.now() + '-' + clean.toLowerCase().replace(/[^a-z0-9]/g, ''),
    word: clean[0].toUpperCase() + clean.slice(1),
    pos: info.pos || 'word',
    pron: info.pron || '',
    def: info.def || `Looked up term: ${clean}.`,
    synonyms: Array.isArray(info.synonyms) && info.synonyms.length ? info.synonyms : ['notable term'],
    source: 'My Lookups',
    loc: 'Dictionary Lookup',
    chapter: 'Personal',
    quote: '',
    schedule: 'SAVED',
    track: 'everyday'
  }
  state.personalWords = [wObj, ...(state.personalWords || [])]
  if (!state.savedIds.includes(wObj.id)) state.savedIds = [wObj.id, ...state.savedIds]
  saveState()
  generateWordAudio(wObj.word)
  return wObj
}

function toggleTeacherSubject(subj) {
  const cur = Array.isArray(state.profile.subjects) ? state.profile.subjects : []
  state.profile.subjects = cur.includes(subj) ? cur.filter(s => s !== subj) : [...cur, subj]
  saveState()
}

function formatDueDate(isoStr) {
  const raw = String(isoStr || '').trim()
  if (!raw) return ''
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return raw
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(d.getTime())) return raw
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const dayNum = d.getDate()
  const mod100 = dayNum % 100
  const suf = (mod100 >= 11 && mod100 <= 13) ? 'th' : (dayNum % 10 === 1 ? 'st' : dayNum % 10 === 2 ? 'nd' : dayNum % 10 === 3 ? 'rd' : 'th')
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${dayNum}${suf}${sameYear ? '' : `, ${d.getFullYear()}`}`
}

function getClassInviteUrl(cls) {
  const code = String(cls?.joinCode || '').trim().toUpperCase()
  if (!code) return 'https://v.demopendium.org/app/classes'
  return `https://v.demopendium.org/?join=${encodeURIComponent(code)}`
}

async function regenerateClassCode(classId) {
  const classes = getTeacherClasses()
  const cls = classes.find(c => c.id === classId)
  if (!cls) return
  const oldCode = String(cls.joinCode || '').toUpperCase()
  let nextCode = (DB?.makeJoinCode?.() || 'CLS101').toUpperCase()
  for (let i = 0; i < 6 && nextCode === oldCode; i++) {
    nextCode = (DB?.makeJoinCode?.() || ('CLS' + Math.floor(100 + Math.random() * 900))).toUpperCase()
  }
  cls.joinCode = nextCode
  saveState()
  renderAll()
  showToast(`New class code: ${nextCode}`)
  await syncPublishedTeacherClasses([cls])
}

function copyClassInviteLink(cls) {
  const url = getClassInviteUrl(cls)
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url).catch(() => {})
  }
  showToast(`Invite link copied for ${cls?.name || 'class'}`)
}

async function joinClassFromInviteCode(rawCode) {
  if (state.role === 'teacher') {
    showToast("Teachers can't join classes as students")
    return false
  }
  const code = String(rawCode || '').trim().toUpperCase()
  if (!code || code.length < 4 || !DB?.joinClassByCode) return false
  const alreadyByCode = (state.joinedClasses || []).find(x => String(x.code || '').trim().toUpperCase() === code)
  if (alreadyByCode) {
    showToast(`You're already in ${alreadyByCode.name || 'this class'}`)
    return false
  }
  const { cls, error } = await DB.joinClassByCode(code)
  if (error || !cls) { showToast(error || `Class ${code} not found`); return false }
  if ((state.joinedClassIds || []).includes(cls.id) || (state.joinedClasses || []).some(x => x.id === cls.id)) {
    showToast(`You're already in ${cls.name || 'this class'}`)
    return false
  }
  const incomingBooks = (Array.isArray(cls.books_json) ? cls.books_json : []).map(b => ({ ...b, remoteClassId: cls.id }))
  const incomingWords = (Array.isArray(cls.custom_words_json) ? cls.custom_words_json : []).map(w => ({ ...w, remoteClassId: cls.id }))
  const incomingSets = (Array.isArray(cls.sets_json) ? cls.sets_json : []).map(s => ({ ...s, remoteClassId: cls.id, shared: true }))
  const incomingRoster = (Array.isArray(cls.roster_json) ? cls.roster_json : []).filter(r => r && !r.removed)
  const existingIds = new Set(getAssignedBooks().map(b => b.id))
  const merged = [...incomingBooks.filter(b => !existingIds.has(b.id)), ...getAssignedBooks()]
  state.assignedBooks = merged
  if (incomingWords.length) {
    const wIds = new Set(state.customWords.map(w => w.id))
    state.customWords = [...incomingWords.filter(w => !wIds.has(w.id)), ...state.customWords]
  }
  if (incomingSets.length) {
    const otherSets = (state.customSets || []).filter(s => s.remoteClassId !== cls.id)
    state.customSets = [...incomingSets, ...otherSets]
  }
  if (!Array.isArray(state.joinedClassIds)) state.joinedClassIds = []
  if (!state.joinedClassIds.includes(cls.id)) state.joinedClassIds = [...state.joinedClassIds, cls.id]
  state.joinedClasses = [...(state.joinedClasses || []).filter(x => x.id !== cls.id), {
    id: cls.id, name: cls.name, code: cls.join_code || code,
    color: cls.color || 'terracotta',
    teacherName: cls.teacher_name || incomingBooks[0]?.teacherName || 'Teacher',
    period: cls.period || incomingBooks[0]?.period || '',
    room: cls.room || incomingBooks[0]?.room || '',
    roster: incomingRoster,
    units: Array.isArray(cls.units_json) ? cls.units_json : []
  }]
  if (cls.school && !state.profile.school) state.profile.school = cls.school
  state.schoolConnected = true
  state.tab = 'curriculum'
  openStudentClassId = cls.id
  if (merged[0]) state.activeBookId = merged[0].id
  saveState()
  startRealtimeClassSync()
  renderAll()
  showToast(`Joined ${cls.name}!`)
  return true
}

function getStudentClasses() {
  const books = getAssignedBooks()
  const joined = Array.isArray(state.joinedClasses) ? state.joinedClasses : []
  const map = new Map()
  const nameToId = new Map()

  for (const jc of joined) {
    const id = jc.id || jc.code || jc.name
    map.set(id, {
      id,
      name: jc.name || jc.code || 'Class',
      code: jc.code || '',
      color: jc.color || 'terracotta',
      teacherName: jc.teacherName || 'Teacher',
      period: jc.period || '',
      room: jc.room || '',
      subject: jc.subject || '',
      roster: Array.isArray(jc.roster) ? jc.roster.filter(r => r && !r.removed) : [],
      units: Array.isArray(jc.units) ? jc.units : [],
      sets: [],
      books: [],
      recentWords: []
    })
    if (jc.name) nameToId.set(String(jc.name).trim().toLowerCase(), id)
  }

  const resolveKey = (remoteId, localId, subjectName) => {
    if (remoteId && map.has(remoteId)) return remoteId
    if (localId && map.has(localId)) return localId
    const norm = String(subjectName || '').trim().toLowerCase()
    if (norm && nameToId.has(norm)) return nameToId.get(norm)
    return remoteId || localId || norm.replace(/[^a-z0-9]+/g, '-') || 'class'
  }

  for (const b of books) {
    const key = resolveKey(b.remoteClassId, b.classId, b.subject)
    if (!map.has(key)) {
      const tCls = getTeacherClasses().find(c => c.id === b.classId || c.name === b.subject)
      map.set(key, {
        id: key,
        name: tCls?.name || b.subject || 'Class',
        code: tCls?.joinCode || '',
        color: tCls?.color || 'terracotta',
        teacherName: b.teacherName || tCls?.teacherName || (state.profile.school ? schoolAbbrev(state.profile.school) + ' Teacher' : 'Class Teacher'),
        period: b.period || tCls?.period || '',
        room: b.room || tCls?.room || '',
        subject: b.classSubject || tCls?.subject || '',
        roster: Array.isArray(tCls?.roster) ? tCls.roster.filter(r => r && !r.removed) : [],
        units: Array.isArray(tCls?.units) ? tCls.units : [],
        sets: [],
        books: [],
        recentWords: []
      })
      if (b.subject) nameToId.set(String(b.subject).trim().toLowerCase(), key)
    }
    const cls = map.get(key)
    cls.books.push(b)
    for (const w of (b.words || [])) cls.recentWords.push(w)
  }

  for (const s of (state.customSets || [])) {
    if (!s.shared) continue
    const key = resolveKey(s.remoteClassId, s.classId, '')
    if (key && map.has(key)) {
      const cls = map.get(key)
      cls.sets.push(s)
      for (const w of (s.words || [])) cls.recentWords.unshift(w)
    }
  }

  for (const w of (state.customWords || [])) {
    const key = resolveKey(w.remoteClassId, w.classId, w.source)
    if (map.has(key)) map.get(key).recentWords.unshift(w)
  }

  for (const cls of map.values()) {
    cls.sets.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    const seenW = new Set()
    cls.recentWords = cls.recentWords.filter(w => {
      if (!w || seenW.has(w.id)) return false
      seenW.add(w.id)
      return true
    })
  }

  return [...map.values()]
}

function exportMasteryCsv(rows, label = 'vocabulum-mastery') {
  const list = Array.isArray(rows) ? rows : []
  if (!list.length) { showToast('No mastery data to export yet'); return }
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header = ['Word', 'Students', 'Attempts', 'Correct', 'Mastery %', 'Missed %'].join(',')
  const body = list.map(r => [esc(r.word), r.students, r.attempts, r.correct, `${r.masteryPct}%`, `${r.missPct}%`].join(',')).join('\n')
  const blob = new Blob([header + '\n' + body], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${getLocalDateKey()}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  showToast('Exported gradebook CSV')
}

function shouldHighlightWordInQuotes(wordObj) {
  if (!wordObj) return true
  const cid = wordObj.classId || wordObj.remoteClassId || ''
  if (cid) {
    const tCls = getTeacherClasses().find(c => c.id === cid)
    if (tCls && tCls.highlightWordsInQuotes === false) return false
    const sCls = (state.joinedClasses || []).find(c => c.id === cid)
    if (sCls && sCls.highlightWordsInQuotes === false) return false
  }
  return true
}

function highlightQuoteWord(text, wordOrObj) {
  const raw = String(text || '')
  if (!raw) return ''
  const wordObj = (wordOrObj && typeof wordOrObj === 'object') ? wordOrObj : null
  const target = String(wordObj ? (wordObj.word || '') : (wordOrObj || '')).trim()
  if (!target || (wordObj && !shouldHighlightWordInQuotes(wordObj))) return escapeHtml(raw)
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const stem = target.length >= 6 && /[ey]$/i.test(target) ? target.slice(0, -1) : target
  const pat = stem.toLowerCase() !== target.toLowerCase()
    ? `\\b(?:${esc(target)}[a-z]*|${esc(stem)}[a-z]+)\\b`
    : `\\b${esc(target)}[a-z]*\\b`
  try {
    const re = new RegExp(pat, 'gi')
    let out = ''
    let last = 0
    let m
    while ((m = re.exec(raw)) !== null) {
      out += escapeHtml(raw.slice(last, m.index))
      out += `<mark class="q-word-hl">${escapeHtml(m[0])}</mark>`
      last = m.index + m[0].length
    }
    return out + escapeHtml(raw.slice(last))
  } catch {
    return escapeHtml(raw)
  }
}

function buildBookQuoteAttributionHtml(w) {
  if (!w) return ''
  const cover = w.bookCover || getCoverForWord(w) || ''
  const assignedBk = getAssignedBooks().find(b =>
    (b.words || []).some(x => x && x.id === w.id) ||
    (w.source && b.title && b.title.toLowerCase() === String(w.source).toLowerCase())
  )
  const isFromBook = w.quoteFromBook === true || Boolean(assignedBk) || Boolean(cover && w.source && w.chapter && w.chapter !== 'Custom' && w.chapter !== 'Set')
  if (!isFromBook || w.quoteFromBook === false) return ''
  const title = w.bookTitle || assignedBk?.title || w.source || ''
  if (!title) return ''
  const locBits = []
  if (w.loc && w.loc.toLowerCase() !== title.toLowerCase()) locBits.push(w.loc)
  else if (w.chapter && w.chapter !== 'Custom' && w.chapter !== 'Set') locBits.push(w.chapter)
  if (w.pageNum && !locBits.join(' ').includes(`p. ${w.pageNum}`)) locBits.push(`p. ${w.pageNum}`)
  const attrClsId = assignedBk?.classId || w.classId || ''
  const attrCls = [...getStudentClasses(), ...getTeacherClasses()].find(c => c.id === attrClsId)
  const coverSrc = cover || assignedBk?.cover || BOOKS.generateGenericBookCover(title, assignedBk?.author || '', attrCls?.color || '')
  return `
    <div class="quote-book-attr">
      ${coverSrc ? `<img src="${escapeHtml(coverSrc)}" alt="">` : ''}
      <div class="quote-book-attr-meta">
        <span class="quote-book-attr-title">${escapeHtml(title)}</span>
        ${locBits.length ? `<span class="quote-book-attr-loc">${escapeHtml(locBits.join(' · '))}</span>` : ''}
      </div>
    </div>
  `
}

function getWordById(id) {
  return getAllWords().find(w => w.id === id) || getFeedWords()[0]
}

function getEffectiveClass() {
  const books = getAssignedBooks()
  if (!state.schoolConnected || !books.length) return state.activeClass === 'all' ? 'all' : 'ind'
  if (state.activeClass === 'all' || state.activeClass === 'ind') return state.activeClass
  const classes = getCurriculumClasses()
  return classes[state.activeClass] ? state.activeClass : 'all'
}

function getFeedWords() {
  const cls = getEffectiveClass()
  const books = getAssignedBooks()
  let base
  if (cls === 'all') {
    const buckets = [getIndependentWords()]
    if (state.schoolConnected && books.length) {
      for (const b of books) {
        if (b.words?.length) buckets.unshift(b.words)
      }
      if (state.customWords.length) buckets.unshift(state.customWords)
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
  } else if (cls === 'ind') {
    base = getIndependentWords()
  } else {
    const classes = getCurriculumClasses()
    const cObj = classes[cls]
    const cWords = []
    if (cObj) {
      for (const bid of cObj.bookIds) {
        const b = books.find(x => x.id === bid)
        if (b?.words?.length) cWords.push(...b.words)
      }
    }
    base = [...state.customWords, ...cWords].slice(0, 4)
    if (!base.length) base = getIndependentWords()
  }

  if (!base.length || feedShift === 0) return base
  const shift = ((feedShift % base.length) + base.length) % base.length
  return [...base.slice(shift), ...base.slice(0, shift)]
}

function getClassMeta(cls) {
  if (cls === 'all') return { label: 'All', cover: null }
  if (cls === 'ind') return { label: 'Independent', cover: null }
  const classes = getCurriculumClasses()
  const cObj = classes[cls]
  if (cObj) {
    const b = getAssignedBooks().find(x => x.id === cObj.bookIds[0])
    return { label: cObj.label, cover: b?.cover || null }
  }
  return { label: 'Independent', cover: null }
}

function getCoverForWord(w) {
  if (!w) return null
  for (const b of getAssignedBooks()) {
    if ((b.words || []).some(x => x.id === w.id) || (w.source && w.source.toLowerCase().includes(b.title.toLowerCase()))) {
      return b.cover || null
    }
  }
  return null
}

function getCollectionName(w) {
  if (!w) return 'Saved'
  for (const s of (state.customSets || [])) {
    if ((s.words || []).some(x => x.id === w.id)) return s.name
  }
  for (const b of getAssignedBooks()) {
    if ((b.words || []).some(x => x.id === w.id)) return b.title
  }
  for (const tr of Object.values(INDEPENDENT_TRACKS)) {
    if (tr.words.some(x => x.id === w.id)) return tr.label
  }
  return w.source || 'Saved'
}

function getWordMeta(id) {
  return (WORD_META && WORD_META[id]) || { pron: '', root: '' }
}

function getWordRoots(w) {
  const txt = String(w?.word || '').trim()
  if (!txt || !Array.isArray(COMMON_ROOTS)) return []
  const hits = []
  for (const r of COMMON_ROOTS) {
    if (r.match.test(txt)) hits.push(r)
    if (hits.length >= 2) break
  }
  return hits
}

function getRelatedWordsByRoot(w, limit = 5) {
  const roots = getWordRoots(w)
  if (!roots.length) return []
  const keys = new Set(roots.map(r => r.key))
  const out = []
  const seen = new Set([w.id])
  for (const cand of getAllWords()) {
    if (!cand || seen.has(cand.id)) continue
    const cRoots = getWordRoots(cand)
    if (cRoots.some(r => keys.has(r.key))) {
      seen.add(cand.id)
      out.push(cand)
      if (out.length >= limit) break
    }
  }
  return out
}

function openLevelCalibrationModal(onComplete) {
  window.VOCABULUM_MODALS?.openLevelCalibrationModal?.(onComplete)
}

async function findAvailableUsername(first, last) {
  for (let i = 0; i < 5; i++) {
    const cand = generateUsername(first, last)
    const avail = await DB.isUsernameAvailable(cand)
    if (avail) return cand
  }
  return generateUsername(first, last)
}

function printVocabQuiz(defaultTitle, words) {
  window.VOCABULUM_MODALS?.printVocabQuiz?.(defaultTitle, words)
}

function addClassUnit(classId, rawName) {
  const name = String(rawName || '').trim()
  if (!name) { showToast('Enter a unit or group name'); return null }
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return null
  if (!Array.isArray(cls.units)) cls.units = []
  const unit = { id: 'unit-' + Date.now(), name, active: true }
  cls.units.push(unit)
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast(`Added group "${name}"`)
  return unit
}

function toggleClassUnitActive(classId, unitId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.units)) return
  const u = cls.units.find(x => x.id === unitId)
  if (!u) return
  u.active = !u.active
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast(u.active ? `"${u.name}" is now visible to students` : `"${u.name}" hidden from students`)
}

function deleteClassUnit(classId, unitId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.units)) return
  cls.units = cls.units.filter(x => x.id !== unitId)
  for (const b of getAssignedBooks()) { if (b.unitId === unitId) b.unitId = '' }
  for (const s of (state.customSets || [])) { if (s.unitId === unitId) s.unitId = '' }
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast('Group removed')
}

function transferGeneralToUnit(classId, targetUnitId) {
  if (!classId || !targetUnitId || targetUnitId === 'unit-general') return
  let moved = 0
  for (const b of getAssignedBooks()) {
    if ((b.classId === classId || b.remoteClassId === classId) && (!b.unitId || b.unitId === 'unit-general')) {
      b.unitId = targetUnitId
      moved++
    }
  }
  for (const s of (state.customSets || [])) {
    if (s.shared && (s.classId === classId || s.remoteClassId === classId) && (!s.unitId || s.unitId === 'unit-general')) {
      s.unitId = targetUnitId
      moved++
    }
  }
  saveState()
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (cls) syncPublishedTeacherClasses([cls])
  renderAll()
  const targetName = cls?.units?.find(u => u.id === targetUnitId)?.name || 'group'
  showToast(moved ? `Moved ${moved} item${moved === 1 ? '' : 's'} from General to ${targetName}` : 'No items in General to move')
}

async function refreshTeacherRosters(specificClassId = '') {
  if (!DB?.getUser?.() || !DB?.fetchClassRoster) return
  const list = specificClassId
    ? getTeacherClasses().filter(c => c.id === specificClassId)
    : getTeacherClasses()
  let changed = false
  for (const cls of list) {
    const remoteId = DB.getRemoteClassId ? DB.getRemoteClassId(cls.id) : cls.id
    const joined = await DB.fetchClassRoster(remoteId)
    if (!joined.length) continue
    if (!Array.isArray(cls.roster)) cls.roster = []
    for (const st of joined) {
      const idx = cls.roster.findIndex(r =>
        (st.email && String(r.email || '').toLowerCase() === st.email) ||
        (st.userId && String(r.userId || '') === String(st.userId))
      )
      if (idx >= 0) {
        if (!cls.roster[idx].removed) {
          cls.roster[idx] = {
            ...cls.roster[idx],
            userId: st.userId || cls.roster[idx].userId,
            name: st.name || cls.roster[idx].name,
            email: st.email || cls.roster[idx].email,
            username: st.username || cls.roster[idx].username || '',
            avatar: st.avatar || cls.roster[idx].avatar || '',
            status: 'joined'
          }
          changed = true
        }
      } else {
        cls.roster.push({ ...st, status: 'joined' })
        changed = true
      }
    }
  }
  if (changed) {
    saveState()
    renderAll()
  }
}

function assignItemUnit(type, itemId, unitId, classId) {
  if (type === 'book') {
    const b = getAssignedBooks().find(x => x.id === itemId)
    if (b) b.unitId = unitId || ''
  } else if (type === 'set') {
    const s = (state.customSets || []).find(x => x.id === itemId)
    if (s) s.unitId = unitId || ''
  }
  saveState()
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (cls) syncPublishedTeacherClasses([cls])
  renderAll()
}

let seenInviteToastIds = new Set()

function openClassInviteModal(invite) {
  if (!invite) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div class="app-eyebrow set-label">${ms('mail', 'ms-xs')} CLASS INVITATION</div>
      <button class="sheet-icon-btn" id="invCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="serif" style="font-size:26px;line-height:1.15">${escapeHtml(invite.name || 'Class')}</div>
    <div class="app-pos" style="line-height:1.5">
      <b>${escapeHtml(invite.teacherName || 'Your teacher')}</b> invited you to join <b>${escapeHtml(invite.name || 'this class')}</b>${invite.school ? ` at ${escapeHtml(invite.school)}` : ''}. Accept to sync assigned books, study sets, and class words.
    </div>
    <div class="app-btns" style="margin-top:4px">
      <button class="app-btn" id="invDeclineBtn" type="button">Decline</button>
      <button class="app-btn p" id="invAcceptBtn" type="button">${ms('check', 'ms-sm')} Accept &amp; Join</button>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')
  content.querySelector('#invCloseBtn').onclick = closeSheet
  content.querySelector('#invDeclineBtn').onclick = () => { closeSheet(); declineClassInvite(invite.id) }
  content.querySelector('#invAcceptBtn').onclick = async () => {
    const btn = content.querySelector('#invAcceptBtn')
    if (btn) { btn.disabled = true; btn.textContent = 'Joining...' }
    closeSheet()
    await acceptClassInvite(invite.id)
  }
}

async function acceptClassInvite(inviteId) {
  if (state.role === 'teacher') {
    showToast("Teachers can't join classes as students")
    return false
  }
  const inv = (state.pendingInvites || []).find(i => i.id === inviteId)
  if (!inv) return false
  state.pendingInvites = (state.pendingInvites || []).filter(i => i.id !== inviteId)
  if (!Array.isArray(state.declinedInviteIds)) state.declinedInviteIds = []
  if (!state.declinedInviteIds.includes(inviteId)) state.declinedInviteIds.push(inviteId)
  if (!state.handledInvites || typeof state.handledInvites !== 'object') state.handledInvites = {}
  state.handledInvites[inviteId] = Date.now()
  saveState()
  if (inv.code) {
    return await joinClassFromInviteCode(inv.code)
  }
  renderAll()
  return false
}

function declineClassInvite(inviteId) {
  state.pendingInvites = (state.pendingInvites || []).filter(i => i.id !== inviteId)
  if (!Array.isArray(state.declinedInviteIds)) state.declinedInviteIds = []
  if (!state.declinedInviteIds.includes(inviteId)) state.declinedInviteIds.push(inviteId)
  if (!state.handledInvites || typeof state.handledInvites !== 'object') state.handledInvites = {}
  state.handledInvites[inviteId] = Date.now()
  saveState()
  renderAll()
  showToast('Class invitation declined')
}

function applyStudentSyncPayload(res, { notifyNew = false, focusInviteId = '' } = {}) {
  if (!res || !Array.isArray(res.activeClasses)) return false
  const syncedRows = res.activeClasses
  const prevInviteIds = new Set((state.pendingInvites || []).map(i => i.id))
  const nextInvites = Array.isArray(res.pendingInvites) ? res.pendingInvites : []
  const validIds = new Set(syncedRows.map(r => r.id))
  state.joinedClassIds = [...validIds]
  state.joinedClasses = syncedRows.map(r => ({
    id: r.id, name: r.name, code: r.join_code || '',
    color: r.color || 'terracotta',
    teacherName: (Array.isArray(r.books_json) && r.books_json[0]?.teacherName) || 'Teacher',
    period: (Array.isArray(r.books_json) && r.books_json[0]?.period) || '',
    room: (Array.isArray(r.books_json) && r.books_json[0]?.room) || '',
    subject: (Array.isArray(r.books_json) && r.books_json[0]?.subject) || '',
    icon: (Array.isArray(r.books_json) && r.books_json[0]?.classIcon) || '',
    roster: (Array.isArray(r.roster_json) ? r.roster_json : []).filter(x => x && !x.removed),
    units: Array.isArray(r.units_json) ? r.units_json : [],
    highlightWordsInQuotes: !(Array.isArray(r.books_json) && r.books_json[0]?.highlightWordsInQuotes === false)
  }))
  const localOnlyBooks = getAssignedBooks().filter(b => !b.remoteClassId)
  const remoteBooks = syncedRows.flatMap(r => (Array.isArray(r.books_json) ? r.books_json : []).map(b => ({ ...b, remoteClassId: r.id })))
  state.assignedBooks = dedupeBooksArray([...remoteBooks, ...localOnlyBooks])
  const localOnlyWords = state.customWords.filter(w => !w.remoteClassId)
  const remoteWords = syncedRows.flatMap(r => (Array.isArray(r.custom_words_json) ? r.custom_words_json : []).map(w => ({ ...w, remoteClassId: r.id })))
  state.customWords = [...remoteWords, ...localOnlyWords]
  const localOnlySets = (state.customSets || []).filter(s => !s.remoteClassId)
  const remoteSets = syncedRows.flatMap(r => (Array.isArray(r.sets_json) ? r.sets_json : []).map(s => ({ ...s, remoteClassId: r.id, shared: true })))
  state.customSets = [...remoteSets, ...localOnlySets]
  state.pendingInvites = nextInvites
  if (syncedRows.length) state.schoolConnected = true
  saveState()
  renderAll()

  const targetInv = focusInviteId ? nextInvites.find(i => i.id === focusInviteId) : null
  if (targetInv) {
    seenInviteToastIds.add(targetInv.id)
    openClassInviteModal(targetInv)
    return true
  }
  const freshInv = nextInvites.find(i => !seenInviteToastIds.has(i.id) && (notifyNew || !prevInviteIds.has(i.id)))
  if (freshInv) {
    seenInviteToastIds.add(freshInv.id)
    const isDesk = document.body.classList.contains('desktop-mode')
    const sheetOpen = document.getElementById('sheetBackdrop')?.classList.contains('open')
    if (!isDesk && !sheetOpen) {
      openClassInviteModal(freshInv)
    } else {
      showToast(`Invited to join "${freshInv.name}" - open Classes to accept`)
      if (!sheetOpen) openClassInviteModal(freshInv)
    }
  }
  return true
}

async function checkPendingInvitesLive() {
  if (document.hidden || state.role === 'teacher') return
  const user = DB?.getUser?.()
  if (!user?.email) return
  try {
    const res = await DB.syncStudentRemoteClasses(state.joinedClassIds || [], user.email, state.declinedInviteIds || [], state.handledInvites || {})
    if (!res) return
    // Drop any joined class that was deleted, whose teacher deleted their account, or that removed this student
    if (Array.isArray(res.activeClasses)) {
      const validIds = new Set(res.activeClasses.map(r => r.id))
      const dropped = (state.joinedClassIds || []).filter(id => !validIds.has(id))
      if (dropped.length) {
        const dropSet = new Set(dropped)
        state.joinedClassIds = [...validIds]
        state.joinedClasses = (state.joinedClasses || []).filter(c => !dropSet.has(c.id))
        state.assignedBooks = getAssignedBooks().filter(b => !dropSet.has(b.remoteClassId))
        state.customWords = state.customWords.filter(w => !dropSet.has(w.remoteClassId))
        state.customSets = (state.customSets || []).filter(s => !dropSet.has(s.remoteClassId))
        if (dropSet.has(openStudentClassId)) openStudentClassId = null
        saveState()
        renderAll()
      }
    }
    if (!Array.isArray(res.pendingInvites)) return
    const fresh = res.pendingInvites.find(i => !seenInviteToastIds.has(i.id) && !(state.pendingInvites || []).some(p => p.id === i.id))
    if (fresh) {
      state.pendingInvites = res.pendingInvites
      seenInviteToastIds.add(fresh.id)
      saveState()
      renderAll()
      const isDesk = document.body.classList.contains('desktop-mode')
      const sheetOpen = document.getElementById('sheetBackdrop')?.classList.contains('open')
      if (!isDesk && !sheetOpen) {
        openClassInviteModal(fresh)
      } else {
        showToast(`Class invite: "${fresh.name}" from ${fresh.teacherName || 'your teacher'}`)
      }
    }
  } catch {}
}

async function refreshClassesFromRemote() {
  const user = DB?.getUser?.()
  if (!user) { showToast('Sign in to sync classes'); return false }
  showToast('Refreshing classes...')
  try {
    if (state.role === 'teacher') {
      syncPublishedTeacherClasses(getTeacherClasses())
      await refreshTeacherRosters()
      await refreshTeacherMastery()
      showToast('Classes & roster synced')
      return true
    }
    const res = await DB.syncStudentRemoteClasses(state.joinedClassIds || [], user.email, state.declinedInviteIds || [], state.handledInvites || {})
    if (res && applyStudentSyncPayload(res, { notifyNew: true })) {
      showToast(res.pendingInvites.length ? `Classes refreshed (${res.pendingInvites.length} pending invite${res.pendingInvites.length === 1 ? '' : 's'})` : 'Classes refreshed')
      return true
    }
  } catch {}
  showToast('Could not refresh classes')
  return false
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

// Audio engine extracted to audio.js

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
  if (!rawTimes.length) return ''
  const slots = rawTimes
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
  const map = {}
  for (const b of getAssignedBooks()) {
    const label = (b.subject || 'Class').trim()
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'class'
    if (!map[id]) map[id] = { id, label, bookIds: [] }
    map[id].bookIds.push(b.id)
  }
  return map
}

function formatTime(h, m, ap) {
  return `${h}:${String(m).padStart(2, '0')} ${ap}`
}

function describeReminderRule(r) {
  if (r?.wordId) {
    const w = getWordById(r.wordId)
    return `Word: ${w?.word || r.wordLabel || 'Custom Word'}`
  }
  const topics = Array.isArray(r.topics) ? r.topics : ['all']
  if (topics.includes('all')) return 'All your topics'
  const labels = topics.map(t => {
    if (t === 'school') return getActiveBook()?.title || 'Class Books'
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
  const el = document.getElementById('overlayView')
  if (
    spec?.type === 'detail' &&
    activeOverlay?.type === 'detail' &&
    activeOverlay.wordId === spec.wordId &&
    el?.classList.contains('open')
  ) {
    closeOverlay()
    return
  }
  activeOverlay = spec
  renderOverlay()
  el.style.transform = ''
  requestAnimationFrame(() => el.classList.add('open'))
}

function openEditWordModal(wordId) {
  const w = getWordById(wordId)
  if (!w) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll', 'pq-fullscreen')
  bd.classList.remove('fullscreen-mode')

  const stdPos = ['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'interj.', 'phrase']
  const curPos = String(w.pos || '').trim()
  const isOtherPos = Boolean(curPos && !stdPos.includes(curPos))
  const assignedBk = getAssignedBooks().find(b => (b.words || []).some(x => x && x.id === w.id))
  const origBookQuote = String(
    w.originalBookQuote ||
    ((w.quoteFromBook === true || (w.quoteFromBook !== false && assignedBk)) ? (w.quote || '') : '')
  ).trim()
  let quoteFromBookDraft = Boolean(origBookQuote && String(w.quote || '').trim() === origBookQuote && w.quoteFromBook !== false)

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">EDIT CLASS WORD</div>
        <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(w.word)}</div>
      </div>
      <button class="sheet-icon-btn" id="ewCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="name-row">
      <div>
        <div class="app-pos" style="margin-bottom:5px">WORD</div>
        <input class="app-input" id="ewWordInp" value="${escapeHtml(w.word || '')}" placeholder="Word">
      </div>
      <div>
        <div class="app-pos" style="margin-bottom:5px">PART OF SPEECH</div>
        <select class="app-select" id="ewPosSel">
          <option value="" ${!curPos ? 'selected' : ''}>Select...</option>
          <option value="n." ${curPos === 'n.' ? 'selected' : ''}>Noun (n.)</option>
          <option value="v." ${curPos === 'v.' ? 'selected' : ''}>Verb (v.)</option>
          <option value="adj." ${curPos === 'adj.' ? 'selected' : ''}>Adjective (adj.)</option>
          <option value="adv." ${curPos === 'adv.' ? 'selected' : ''}>Adverb (adv.)</option>
          <option value="prep." ${curPos === 'prep.' ? 'selected' : ''}>Preposition (prep.)</option>
          <option value="conj." ${curPos === 'conj.' ? 'selected' : ''}>Conjunction (conj.)</option>
          <option value="interj." ${curPos === 'interj.' ? 'selected' : ''}>Interjection (interj.)</option>
          <option value="phrase" ${curPos === 'phrase' ? 'selected' : ''}>Phrase / Idiom</option>
          <option value="other" ${isOtherPos ? 'selected' : ''}>Other...</option>
        </select>
      </div>
    </div>
    <div id="ewPosOtherWrap" style="${isOtherPos ? '' : 'display:none'}">
      <div class="app-pos" style="margin-bottom:5px">CUSTOM PART OF SPEECH</div>
      <input class="app-input" id="ewPosInp" value="${escapeHtml(isOtherPos ? curPos : '')}" placeholder="e.g. pron., aux. v., prefix">
    </div>
    <div>
      <div class="app-pos" style="margin-bottom:5px">DEFINITION</div>
      <textarea class="app-textarea" id="ewDefInp" style="min-height:92px" placeholder="Enter definition...">${escapeHtml(w.def || '')}</textarea>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px">
        <span class="app-pos">QUOTE / EXAMPLE (OPTIONAL)</span>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          ${origBookQuote ? `<button type="button" class="chip-btn" id="ewRestoreBookQuoteBtn" style="padding:3px 9px;font-size:11.5px;${quoteFromBookDraft ? 'display:none' : ''}">${ms('menu_book', 'ms-xs')} Use Book Quote</button>` : ''}
          <button type="button" class="chip-btn" id="ewGenExBtn" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate Example</button>
          <button type="button" class="chip-btn" id="ewReportExBtn" style="padding:3px 8px;font-size:11.5px;color:var(--red);${(!w.quote || quoteFromBookDraft) ? 'display:none' : ''}" title="Report inappropriate example">${ms('flag', 'ms-xs')} Report</button>
        </div>
      </div>
      <textarea class="app-textarea" id="ewQuoteInp" style="min-height:68px" placeholder="Optional quote or example sentence...">${escapeHtml(w.quote || '')}</textarea>
    </div>
    <div>
      <div class="app-pos" style="margin-bottom:5px">SYNONYMS (COMMA-SEPARATED)</div>
      <input class="app-input" id="ewSynInp" value="${escapeHtml((Array.isArray(w.synonyms) ? w.synonyms : []).join(', '))}" placeholder="e.g. practical, realistic, sensible">
    </div>
    <div class="app-btns" style="margin-top:4px">
      <button type="button" class="app-btn" id="ewCancelBtn">Cancel</button>
      <button type="button" class="app-btn p" id="ewSaveBtn">${ms('check', 'ms-sm')} Save Changes</button>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#ewCloseBtn').onclick = closeSheet
  content.querySelector('#ewCancelBtn').onclick = closeSheet
  const ewPosSel = content.querySelector('#ewPosSel')
  const ewPosOtherWrap = content.querySelector('#ewPosOtherWrap')
  if (ewPosSel && ewPosOtherWrap) {
    ewPosSel.onchange = () => {
      ewPosOtherWrap.style.display = ewPosSel.value === 'other' ? '' : 'none'
      if (ewPosSel.value === 'other') content.querySelector('#ewPosInp')?.focus()
    }
  }
  const ewQuoteEl = content.querySelector('#ewQuoteInp')
  const ewRestoreBtn = content.querySelector('#ewRestoreBookQuoteBtn')
  const ewReportBtn = content.querySelector('#ewReportExBtn')
  const ewGenExBtn = content.querySelector('#ewGenExBtn')
  let ewCachedEx = ''

  const syncGenLabel = async () => {
    if (!ewGenExBtn) return
    const wTxt = (content.querySelector('#ewWordInp')?.value || '').trim()
    const dTxt = (content.querySelector('#ewDefInp')?.value || '').trim()
    if (!wTxt || !dTxt) {
      ewCachedEx = ''
      ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
      return
    }
    const hit = await DB.peekCachedExample?.(wTxt, dTxt)
    ewCachedEx = hit || ''
    ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} ${ewCachedEx ? 'Use Example' : 'Generate Example'}`
  }

  const syncRestoreVisibility = () => {
    const curVal = (ewQuoteEl?.value || '').trim()
    quoteFromBookDraft = Boolean(origBookQuote && curVal && curVal === origBookQuote)
    if (ewRestoreBtn && origBookQuote) ewRestoreBtn.style.display = quoteFromBookDraft ? 'none' : ''
    if (ewReportBtn) ewReportBtn.style.display = (curVal && !quoteFromBookDraft) ? '' : 'none'
  }
  if (ewQuoteEl) ewQuoteEl.oninput = syncRestoreVisibility
  content.querySelector('#ewWordInp')?.addEventListener('blur', syncGenLabel)
  content.querySelector('#ewDefInp')?.addEventListener('blur', syncGenLabel)
  syncGenLabel()

  if (ewRestoreBtn) ewRestoreBtn.onclick = () => {
    if (ewQuoteEl && origBookQuote) {
      ewQuoteEl.value = origBookQuote
      quoteFromBookDraft = true
      syncRestoreVisibility()
    }
  }
  if (ewReportBtn) ewReportBtn.onclick = async () => {
    const curVal = (ewQuoteEl?.value || '').trim()
    if (!curVal) return
    const wTxt = (content.querySelector('#ewWordInp')?.value || w.word || '').trim()
    const dTxt = (content.querySelector('#ewDefInp')?.value || w.def || '').trim()
    const reason = window.prompt('Report this example sentence as inappropriate? (Optional reason):', '')
    if (reason === null) return
    ewReportBtn.disabled = true
    const res = await DB.reportWordExample?.({ word: wTxt, def: dTxt, example: curVal, reason })
    ewReportBtn.disabled = false
    if (!res?.ok) return showToast(res?.error || 'Could not send report')
    showToast('Reported example to admin review')
  }
  if (ewGenExBtn) ewGenExBtn.onclick = async () => {
    const wTxt = (content.querySelector('#ewWordInp')?.value || '').trim()
    const dTxt = (content.querySelector('#ewDefInp')?.value || '').trim()
    const pSel = content.querySelector('#ewPosSel')?.value || ''
    const pTxt = pSel === 'other' ? (content.querySelector('#ewPosInp')?.value || '').trim() : pSel
    if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
    if (ewCachedEx) {
      if (ewQuoteEl) ewQuoteEl.value = ewCachedEx
      quoteFromBookDraft = false
      syncRestoreVisibility()
      return
    }
    ewGenExBtn.disabled = true
    ewGenExBtn.textContent = 'Generating...'
    const res = await DB.generateWordExamples([{ word: wTxt, def: dTxt, pos: pTxt }])
    ewGenExBtn.disabled = false
    if (!res.ok) {
      ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
      return showToast(res.error || 'Could not generate example')
    }
    const list = res.results[DB.makeExampleKey(wTxt, dTxt)] || []
    if (!list.length) {
      ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
      return showToast('No example returned')
    }
    ewCachedEx = list[0]
    ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
    if (ewQuoteEl) ewQuoteEl.value = ewCachedEx
    quoteFromBookDraft = false
    syncRestoreVisibility()
  }
  content.querySelector('#ewSaveBtn').onclick = () => {
    const nextWord = (content.querySelector('#ewWordInp')?.value || '').trim()
    const selPosVal = content.querySelector('#ewPosSel')?.value || ''
    const nextPos = selPosVal === 'other'
      ? (content.querySelector('#ewPosInp')?.value || '').trim()
      : selPosVal.trim()
    const nextDef = (content.querySelector('#ewDefInp')?.value || '').trim()
    const nextQuote = (content.querySelector('#ewQuoteInp')?.value || '').trim()
    const nextSyns = (content.querySelector('#ewSynInp')?.value || '').split(',').map(s => s.trim()).filter(Boolean)
    if (!nextWord) return showToast('Word cannot be empty')
    if (!nextDef) return showToast('Definition cannot be empty')

    const patch = item => {
      item.word = nextWord
      item.pos = nextPos || item.pos || ''
      item.def = nextDef
      if (origBookQuote && !item.originalBookQuote) item.originalBookQuote = origBookQuote
      item.quote = nextQuote
      item.quoteFromBook = Boolean(origBookQuote && nextQuote && nextQuote === origBookQuote)
      item.synonyms = nextSyns
    }

    let updated = false
    for (const cw of (state.customWords || [])) {
      if (cw && cw.id === wordId) { patch(cw); updated = true }
    }
    for (const bk of getAssignedBooks()) {
      for (const bw of (bk.words || [])) {
        if (bw && bw.id === wordId) { patch(bw); updated = true }
      }
    }
    for (const st of (state.customSets || [])) {
      for (const sw of (st.words || [])) {
        if (sw && sw.id === wordId) { patch(sw); updated = true }
      }
    }
    if (!updated) {
      // Fallback: also patch base object if it came from built-in catalog
      patch(w)
    }

    saveState()
    if (state.role === 'teacher') syncPublishedTeacherClasses(getTeacherClasses())
    closeSheet()
    renderAll()
    if (activeOverlay?.type === 'detail') renderOverlay()
    showToast(`Updated "${nextWord}"`)
  }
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
            <div class="app-pos">${escapeHtml(item.pos || '')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex:none">
            ${state.role === 'teacher' ? `<button class="speak-btn" data-action="edit-word-def" data-id="${escapeHtml(item.id)}" title="Edit definition" aria-label="Edit word">${ms('edit', 'ms-sm')}</button>` : ''}
            <button class="speak-btn" data-action="speak" data-word="${escapeHtml(item.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
          </div>
        </div>
        ${m.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(m.pron)}/</div>` : ''}
        <div class="app-def">${escapeHtml(item.def || '')}</div>
        ${(() => {
          const exTxt = String(item.quote || item.example || '').trim()
          return exTxt ? `<div class="quote-box"><i>"${highlightQuoteWord(exTxt, item)}"</i>${buildBookQuoteAttributionHtml(item)}</div>` : ''
        })()}
        ${Array.isArray(item.synonyms) && item.synonyms.length ? `<div class="app-syn"><b>Synonyms:</b> ${escapeHtml(item.synonyms.join(', '))}</div>` : ''}
        ${m.root ? `<div class="root-note"><b>Origin</b>${escapeHtml(m.root)}</div>` : ''}
        ${(() => {
          const roots = getWordRoots(item)
          const related = getRelatedWordsByRoot(item, 4)
          if (!roots.length) return ''
          return `
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:7px">
              <div class="root-chip-row">
                ${roots.map(r => `<span class="root-chip"><b>${escapeHtml(r.label)}</b> ${escapeHtml(r.meaning)}</span>`).join('')}
              </div>
              ${related.length ? `
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="app-pos" style="font-size:11.5px">Same root:</span>
                  ${related.map(rw => `<button class="chip-btn" data-root-jump="${escapeHtml(rw.id)}" style="font-size:11.5px;padding:3px 9px">${escapeHtml(rw.word)}</button>`).join('')}
                </div>
              ` : ''}
            </div>
          `
        })()}
      `
    }

    el.innerHTML = `
      <div class="app-head">
        <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
        ${schedLabel ? `<div class="app-pill">${escapeHtml(schedLabel)}</div>` : ''}
      </div>
      <div class="swipe-deck" id="detailSwipeDeck">
        <div class="app-card swipe-ghost" id="detailGhostPrev">${buildDetailCard(prevW)}</div>
        <div class="app-card swipe-ghost" id="detailGhostNext">${buildDetailCard(nextW)}</div>
        <div class="app-card swipe-card" id="detailWordCard">${buildDetailCard(w)}</div>
      </div>
      <div class="app-card" style="padding:10px 14px;display:flex;align-items:center;gap:10px">
        ${ms('edit_note', 'ms-sm ms-mute')}
        <input class="note-inline-inp" id="detailWordNoteInp" maxlength="140" placeholder="Add a personal memory note (shows on flashcards)..." value="${escapeHtml(state.wordNotes?.[w.id] || '')}">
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
    const noteInp = el.querySelector('#detailWordNoteInp')
    if (noteInp) noteInp.oninput = e => setWordNote(w.id, e.target.value)
    el.querySelector('#detailNextBtn').onclick = () => {
      activeOverlay = { type: 'detail', wordId: nextW.id, listIds }
      renderOverlay()
    }
    el.querySelectorAll('[data-root-jump]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        activeOverlay = { type: 'detail', wordId: btn.dataset.rootJump, listIds }
        renderOverlay()
      }
    })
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
            ${getAssignedBooks().map(b => `<option value="${b.id}" ${b.id === state.activeBookId ? 'selected' : ''}>${escapeHtml(b.title)} (${escapeHtml(b.chapters || 'Class')})</option>`).join('')}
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
        <button class="app-btn p" data-taction="send-class" style="width:100%">Send to Class (${(book?.words || []).length})</button>
        <details style="border-top:1px solid var(--line);padding-top:10px">
          <summary class="app-pos" style="cursor:pointer;color:var(--ink)">Extract from passage ▾</summary>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
            <textarea class="app-textarea" id="tPassage" placeholder="Paste a paragraph..."></textarea>
            <button class="app-btn" data-taction="extract-passage" style="width:100%">Extract Words</button>
          </div>
        </details>
      </div>
      <div class="app-eyebrow" style="color:var(--mute)"><span class="set-label">${ms('add_circle', 'ms-xs')} Add Word</span></div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:9px">
        <input class="app-input" id="tWord" placeholder="Word">
        <input class="app-input" id="tDef" placeholder="Definition">
        <input class="app-input" id="tSyn" placeholder="Simpler synonyms (comma separated)">
        <button class="app-btn saved" data-taction="add-word" style="width:100%;margin-top:2px">${ms('add_circle', 'ms-sm')} Add to Class</button>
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
        <input class="app-input" id="schoolSearchInput" placeholder="Search school, district, or state..." value="${escapeHtml(schoolQuery)}">
        <button class="app-btn p" id="schoolSearchBtn" style="flex:none;padding:0 16px">Go</button>
      </div>
      ${schoolLoading ? `<div class="app-pos" style="text-align:center;padding:14px"><span class="search-dots">Searching</span></div>` : ''}
      ${schoolError ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(schoolError)}</div>` : ''}
      <div class="school-results" style="max-height:none">
        ${schoolResults.map((s, i) => `
          <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-sidx="${i}">
            <div>
              <b>${escapeHtml(s.name)}</b>
              <small>${escapeHtml(s.city || 'United States')}</small>
            </div>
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
  if (inp) {
    inp.oninput = e => { schoolQuery = e.target.value }
    inp.onkeydown = e => { if (e.key === 'Enter') searchUSSchools(inp.value) }
  }
  if (go) go.onclick = () => searchUSSchools(inp?.value || schoolQuery)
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
  return String(v || '').replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)
}

function generateUsername(first, last) {
  const f = String(first || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const l = String(last || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const num = String(Math.floor(10 + Math.random() * 90)) // 2-digit number (10..99)
  let base = ''
  if (f && l) base = f[0] + l
  else if (l) base = l
  else if (f) base = f
  else {
    const words = ['lexicon', 'scholar', 'reader', 'quill', 'folio', 'verbum', 'scribe']
    base = words[Math.floor(Math.random() * words.length)]
  }
  const maxBase = Math.max(1, 14 - num.length)
  return (base.slice(0, maxBase) + num).slice(0, 14)
}

function applyGoogleUserMeta(user) {
  if (!user) return false
  const meta = user.user_metadata || {}
  let changed = false
  let first = meta.given_name || ''
  let last = meta.family_name || ''
  if ((!first || !last) && (meta.full_name || meta.name)) {
    const parts = String(meta.full_name || meta.name).trim().split(/\s+/)
    if (!first && parts[0]) first = parts[0]
    if (!last && parts.length > 1) last = parts.slice(1).join(' ')
  }
  if (first && !state.profile.firstName) { state.profile.firstName = first; changed = true }
  if (last && !state.profile.lastName) { state.profile.lastName = last; changed = true }
  if (!state.profile.username && (state.profile.firstName || state.profile.lastName)) {
    state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
    changed = true
  }
  if ((meta.avatar_url || meta.picture) && !state.profile.avatar) {
    state.profile.avatar = meta.avatar_url || meta.picture
    changed = true
  }
  return changed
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
  const isDesk = document.body.classList.contains('desktop-mode')
  const showHint = !isDesk && !state.seenRemSwipeHint && state.reminders.length > 0

  const topicChoices = [
    { id: 'all', label: 'All Topics' },
    ...(state.schoolConnected && getActiveBook() ? [{ id: 'school', label: getActiveBook().title }] : []),
    ...INTEREST_OPTIONS
  ]
  const savedPool = state.savedIds.map(id => getWordById(id)).filter(Boolean)
  if (remWordId && !savedPool.some(w => w.id === remWordId)) {
    const extra = getWordById(remWordId)
    if (extra) savedPool.unshift(extra)
  }

  sheet.classList.add('tall', 'fixed-scroll')
  sheet.classList.remove('lock-scroll', 'fullscreen')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex:none">
      <div class="serif" style="font-size:22px">Reminders</div>
      <button class="sheet-icon-btn confirm" id="closeRemBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    ${perm === 'needs-install' ? `<div class="notif-status" style="flex:none"><b>iOS Alerts:</b> Share → <b>Add to Home Screen</b>, then open from your Home Screen.</div>` : ''}
    ${perm === 'default' ? `<button class="app-btn p" id="enableNotifBtn" style="width:100%;flex:none">${isDesk ? 'Enable Browser Notifications' : 'Enable iOS Notifications'}</button>` : ''}

    <div class="dk-modal-2col" style="min-height:0">
      <div class="dk-modal-col">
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
            <div class="app-pos" style="margin-bottom:6px;text-align:${isDesk ? 'left' : 'center'}">TOPICS</div>
            <div class="topic-strip">
              ${topicChoices.map(t => `
                <button class="subset-chip ${!remWordId && remTopics.includes(t.id) ? 'on' : ''}" data-rtopic="${t.id}">${escapeHtml(t.label)}</button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="app-pos" style="margin-bottom:6px">ASSIGN SPECIFIC WORD (OPTIONAL)</div>
            <div style="display:flex;gap:8px;align-items:center">
              <select class="app-select" id="remWordSel" style="flex:1">
                <option value="">Random from selected topics</option>
                ${savedPool.map(w => `<option value="${escapeHtml(w.id)}" ${remWordId === w.id ? 'selected' : ''}>${escapeHtml(w.word)} (${escapeHtml(getCollectionName(w))})</option>`).join('')}
              </select>
              <button class="app-btn" id="remCreateWordBtn" type="button" style="flex:none;padding:0 12px;height:42px">${ms('add', 'ms-sm')} New Word</button>
            </div>
          </div>
        </div>
      </div>

      <div class="dk-modal-col" style="min-height:0">
        <div class="app-pos" style="flex:none">ACTIVE (${state.reminders.length})</div>
        <div class="rem-list-scroll" id="remListScroll">
          ${state.reminders.length ? state.reminders.map((r, idx) => isDesk ? `
            <div class="rem-row" style="margin-bottom:8px">
              <div>
                <div class="rtime">${escapeHtml(r.time)}</div>
                <div class="rmeta">${escapeHtml(describeReminderRule(r))}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-toggle-rem="${r.id}" aria-label="Toggle reminder"></button>
                <button class="sq-del-btn" data-del-rem="${r.id}" aria-label="Delete reminder">${ms('delete', 'ms-xs')} Delete</button>
              </div>
            </div>
          ` : `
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
      </div>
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
      remWordId = ''
      const wordSel = content.querySelector('#remWordSel')
      if (wordSel) wordSel.value = ''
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

  const remWordSel = content.querySelector('#remWordSel')
  if (remWordSel) {
    remWordSel.onchange = e => {
      remWordId = e.target.value || ''
      content.querySelectorAll('[data-rtopic]').forEach(b => {
        b.classList.toggle('on', !remWordId && remTopics.includes(b.dataset.rtopic))
      })
    }
  }
  const remCreateWordBtn = content.querySelector('#remCreateWordBtn')
  if (remCreateWordBtn) {
    remCreateWordBtn.onclick = () => {
      openCreateWordModal('', createdWord => {
        if (createdWord?.id) remWordId = createdWord.id
        openRemindersModal()
      })
    }
  }

  const addBtn = content.querySelector('#addRemBtn')
  if (addBtn) {
    addBtn.onclick = () => {
      const inp = content.querySelector('#remTimeInput')
      if (inp) parseTypedTime(inp.value)
      const pinned = remWordId ? getWordById(remWordId) : null
      state.reminders = [
        ...state.reminders,
        {
          id: 'r-' + Date.now(),
          time: formatTime(remHour, remMin, remAmpm),
          topics: [...remTopics],
          wordId: pinned ? pinned.id : '',
          wordLabel: pinned ? pinned.word : '',
          enabled: true
        }
      ]
      remWordId = ''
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

  if (isDesk) {
    content.querySelectorAll('[data-del-rem]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        state.reminders = state.reminders.filter(r => r.id !== btn.dataset.delRem)
        saveState()
        renderAll()
        openRemindersModal()
        showToast('Reminder deleted')
      }
    })
  } else {
    content.querySelectorAll('[data-remwrap]').forEach(wrap => {
      attachReminderSwipe(wrap, wrap.dataset.remwrap)
    })
  }
}

/* ---------- Settings Bottom Sheet (Account + Dev Section) ---------- */
async function checkForAppUpdate() {
  updateStatus = 'Checking for updates...'
  updateAvailable = false
  openSettingsSheet()
  try {
    if (swReg) await swReg.update().catch(() => {})
    let remoteVer = ''
    let remoteBuild = ''
    try {
      const resp = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' })
      if (resp.ok) {
        const data = await resp.json()
        remoteVer = data?.version || ''
        remoteBuild = data?.build || ''
      }
    } catch {}
    const hasWaiting = Boolean(swReg?.waiting || swReg?.installing)
    const newerRemote = Boolean((remoteVer && remoteVer !== APP_VERSION) || (remoteBuild && remoteBuild !== APP_BUILD))
    if (hasWaiting || newerRemote) {
      updateAvailable = true
      updateStatus = remoteVer ? `Update ready (v${remoteVer})` : 'Update ready'
    } else {
      updateAvailable = false
      updateStatus = `Up to date (v${APP_VERSION})`
    }
  } catch {
    updateStatus = 'Offline - cannot check updates'
  }
  openSettingsSheet()
}

async function applyAppUpdate() {
  showToast('Updating Vocabulum...')
  try {
    if (swReg?.waiting) {
      swReg.waiting.postMessage({ type: 'SKIP_WAITING' })
    }
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.filter(k => k !== CUSTOM_AUDIO_CACHE && k !== PIPER_MODEL_CACHE).map(k => caches.delete(k)))
    }
    setTimeout(() => window.location.replace(`${window.location.pathname}?v=${Date.now()}`), 350)
  } catch {
    window.location.reload()
  }
}

function openEditProfileSheet() {
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')

  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Edit Profile</div>
      <button class="sheet-icon-btn confirm" id="closeEditProfBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div class="dk-modal-2col">
      <div class="dk-modal-col">
        <div class="app-card" style="display:flex;align-items:center;gap:14px;padding:14px">
          <button type="button" class="avatar-btn ${state.profile.avatar ? 'has-photo' : ''}" id="epAvatarPreview" style="width:70px;height:70px;flex:none;cursor:pointer" aria-label="Change profile photo">
            ${state.profile.avatar ? `<img src="${state.profile.avatar}" alt="">` : `<span class="ic" style="height:30px;opacity:.55">${ICONS.prof}</span>`}
          </button>
          <div style="min-width:0;flex:1">
            <div class="serif" style="font-size:19px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(getDisplayName())}</div>
            <div class="app-pos" style="margin-top:2px">${state.profile.username ? '@' + escapeHtml(state.profile.username) : 'Tap photo to update'}</div>
          </div>
        </div>
        <div class="app-btns" style="margin-top:0">
          <button class="app-btn" id="epPhotoBtn">${ms('photo_camera', 'ms-sm')} ${state.profile.avatar ? 'Change Photo' : 'Upload Photo'}</button>
          <button class="app-btn" id="epSchoolBtn">${ms('account_balance', 'ms-sm')} ${state.profile.school ? 'Change School' : 'Find School'}</button>
        </div>
        ${state.profile.avatar ? `<button class="app-btn" id="epRmPhotoBtn" style="width:100%">${ms('delete', 'ms-sm')} Remove Photo</button>` : ''}
      </div>

      <div class="dk-modal-col">
        <div>
          <div class="app-pos set-label" style="margin-bottom:5px">${ms('alternate_email', 'ms-xs')} USERNAME (MAX 14)</div>
          <div style="display:flex;gap:8px;align-items:center">
            <div class="at-input-wrap" style="flex:1">
              <span>@</span>
              <input id="epUsername" maxlength="14" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
            </div>
            <button class="app-btn" id="epRandUser" style="flex:none;padding:0 12px;height:42px" aria-label="Randomize username">${ms('casino', 'ms-sm')}</button>
          </div>
          <div id="epUserStatus" class="app-pos" style="font-size:12px;margin-top:4px;min-height:16px"></div>
        </div>

        <div class="name-row">
          <div>
            <div class="app-pos set-label" style="margin-bottom:5px">${ms('badge', 'ms-xs')} FIRST NAME</div>
            <input class="app-input" id="epFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
          </div>
          <div>
            <div class="app-pos set-label" style="margin-bottom:5px">LAST NAME</div>
            <input class="app-input" id="epLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
          </div>
        </div>

        <div>
          <div class="app-pos set-label" style="margin-bottom:5px">${ms('school', 'ms-xs')} ${state.role === 'teacher' ? 'GRADE LEVEL TAUGHT' : 'ENGLISH LEVEL'}</div>
          <select class="app-select" id="epStageSel">
            ${(state.role === 'teacher' ? ['Elementary', 'Middle School', 'High School', 'College'] : STAGES).map(g => `<option value="${g}" ${state.profile.ageGroup === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>
  `

  sheet.style.transform = ''
  bd.classList.add('open')

  let epUserValid = true
  let epCheckTimer = null
  const epUserInp = content.querySelector('#epUsername')
  const epUserStatus = content.querySelector('#epUserStatus')
  const checkEpUser = async (val) => {
    const clean = cleanUsername(val)
    if (!clean) {
      epUserValid = true
      if (epUserStatus) epUserStatus.textContent = ''
      return true
    }
    if (epUserStatus) { epUserStatus.style.color = 'var(--mute)'; epUserStatus.textContent = 'Checking availability...' }
    const avail = await DB.isUsernameAvailable(clean)
    if (cleanUsername(epUserInp.value) !== clean) return avail
    epUserValid = avail
    if (avail) {
      state.profile.username = clean
      saveState()
      renderProfilePane()
      if (epUserStatus) { epUserStatus.style.color = 'var(--green)'; epUserStatus.textContent = `@${clean} is available` }
    } else {
      if (epUserStatus) { epUserStatus.style.color = 'var(--red)'; epUserStatus.textContent = `@${clean} is already taken` }
    }
    return avail
  }

  content.querySelector('#closeEditProfBtn').onclick = async () => {
    const typed = cleanUsername(epUserInp.value)
    if (typed && typed !== state.profile.username) {
      const ok = await checkEpUser(typed)
      if (!ok) { showToast(`@${typed} is already taken`); return }
    } else if (!epUserValid) {
      showToast('Pick an available username first')
      return
    }
    closeSheet()
  }
  content.querySelector('#epAvatarPreview').onclick = () => { closeSheet(); triggerAvatarUpload() }
  epUserInp.oninput = e => {
    const clean = cleanUsername(e.target.value)
    e.target.value = clean
    clearTimeout(epCheckTimer)
    epCheckTimer = setTimeout(() => checkEpUser(clean), 300)
  }
  content.querySelector('#epRandUser').onclick = async () => {
    const next = await findAvailableUsername(state.profile.firstName, state.profile.lastName)
    epUserInp.value = next
    await checkEpUser(next)
  }
  content.querySelector('#epFirst').oninput = e => { state.profile.firstName = e.target.value; saveState(); renderProfilePane() }
  content.querySelector('#epLast').oninput = e => { state.profile.lastName = e.target.value; saveState(); renderProfilePane() }
  content.querySelector('#epStageSel').onchange = e => {
    state.profile.ageGroup = e.target.value
    saveState()
    renderHomePane()
    renderProfilePane()
    showToast('Level updated')
  }
  content.querySelector('#epPhotoBtn').onclick = () => { closeSheet(); triggerAvatarUpload() }
  content.querySelector('#epSchoolBtn').onclick = () => { closeSheet(); openOverlay({ type: 'school' }) }
  const rmBtn = content.querySelector('#epRmPhotoBtn')
  if (rmBtn) rmBtn.onclick = () => {
    state.profile.avatar = ''
    saveState()
    syncDockAvatar()
    renderProfilePane()
    openEditProfileSheet()
  }
}

async function deleteMyAccountFlow() {
  if (!DB?.getUser()) { showToast('Sign in first'); return false }
  const res = await DB.deleteAccount()
  if (res?.error) { showToast(res.error); return false }
  localStorage.removeItem(STORAGE_KEY)
  state = structuredClone(DEFAULT_STATE)
  saveState()
  closeSheet()
  syncDockAvatar()
  if (window.VOCABULUM_DESKTOP?.isDesktopViewport?.()) {
    window.VOCABULUM_DESKTOP.onSignOut()
  } else {
    onboardStep = -1
    renderAll()
    renderOnboarding()
  }
  showToast('Account and associated classes deleted')
  return true
}

function openSettingsSheet() {
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  const isDesk = document.body.classList.contains('desktop-mode')

  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">QUICK SETTINGS</div>
        <div class="serif" style="font-size:24px;line-height:1.15">Quick Settings</div>
      </div>
      <button class="sheet-icon-btn confirm" id="qsCloseBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div class="dk-modal-2col">
      <div class="dk-modal-col">
        <div>
          <div class="app-pos set-label" style="margin-bottom:6px">${ms('palette', 'ms-xs')} APPEARANCE</div>
          <div class="app-seg">
            <button class="${(state.theme || 'system') === 'system' ? 'on' : ''}" data-qs-theme="system">${ms('contrast', 'ms-xs')}System</button>
            <button class="${state.theme === 'light' ? 'on' : ''}" data-qs-theme="light">${ms('light_mode', 'ms-xs')}Light</button>
            <button class="${state.theme === 'dark' ? 'on' : ''}" data-qs-theme="dark">${ms('dark_mode', 'ms-xs')}Dark</button>
            <button class="${state.theme === 'mesa' ? 'on' : ''}" data-qs-theme="mesa">${ms('landscape', 'ms-xs')}Mesa</button>
          </div>
        </div>
        <div>
          <div class="app-pos set-label" style="margin-bottom:6px">${ms('apps', 'ms-xs')} ${isDesk ? 'WEBSITE ICON' : 'APP ICON'}</div>
          <div class="icon-picker-grid">
            ${APP_ICONS.map(ic => `
              <button class="icon-opt ${(state.appIcon || 'mesa') === ic.id ? 'on' : ''}" data-qs-icon="${ic.id}">
                <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}.svg?v=153" alt="${ic.label}">
                <span>${ic.label}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="dk-modal-col">
        <div>
          <div class="app-pos set-label" style="margin-bottom:6px">${ms('tune', 'ms-xs')} QUICK ACTIONS</div>
          <div class="app-btns" style="margin-top:0">
            <button class="app-btn" id="qsIntBtn">${ms('interests', 'ms-sm')} Interests</button>
            <button class="app-btn" id="qsRemBtn">${ms('notifications_active', 'ms-sm')} Reminders</button>
          </div>
          <button class="app-btn" id="qsEditProfBtn" style="width:100%;margin-top:8px">${ms('edit', 'ms-sm')} Edit Profile</button>
        </div>
        <div style="margin-top:auto;padding-top:8px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px">
          ${(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin) ? `
            <a class="app-btn" href="/admin" style="width:100%;text-decoration:none;color:var(--red);border-color:var(--red)">${ms('admin_panel_settings', 'ms-sm')} ${adminStatus.isPlatformAdmin ? 'Owner Admin Console' : 'District Console'}</a>
          ` : ''}
          <div class="app-pos" style="font-size:12px">Account, security, accessibility, offline downloads &amp; more:</div>
          <button class="app-btn p" id="qsOpenFullBtn" style="width:100%">${ms('settings', 'ms-sm')} Open Full Settings →</button>
        </div>
      </div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#qsCloseBtn').onclick = closeSheet
  content.querySelectorAll('[data-qs-theme]').forEach(btn => {
    btn.onclick = () => { state.theme = btn.dataset.qsTheme; saveState(); applyTheme(); openSettingsSheet() }
  })
  content.querySelectorAll('[data-qs-icon]').forEach(btn => {
    btn.onclick = () => { state.appIcon = btn.dataset.qsIcon; saveState(); applyAppIcon(); renderAll(); openSettingsSheet() }
  })
  content.querySelector('#qsIntBtn').onclick = () => { returnToSettings = false; openInterestsSheet() }
  content.querySelector('#qsRemBtn').onclick = () => { returnToSettings = false; openRemindersModal() }
  content.querySelector('#qsEditProfBtn').onclick = () => { returnToSettings = false; openEditProfileSheet() }
  content.querySelector('#qsOpenFullBtn').onclick = () => {
    closeSheet()
    window.location.href = '/settings'
  }
}

let mobFullSetTab = 'account'

function openFullSettingsSheet(tab = mobFullSetTab) {
  mobFullSetTab = tab || 'account'
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  const perm = getNotifState()
  const isDesk = document.body.classList.contains('desktop-mode')
  const wasOpen = bd.classList.contains('open') && sheet.classList.contains('fullscreen')
  const prevScroll = wasOpen ? sheet.scrollTop : 0

  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-brand" style="font-size:26px">Settings</div>
      <button class="sheet-icon-btn confirm" id="closeSetBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div class="mob-set-tabs">
      ${[
        ['account', 'Account'],
        ['personalization', 'Personalization'],
        ['classes', 'Classes'],
        ['about', 'About']
      ].map(([id, lbl]) => `<button class="unit-tab ${mobFullSetTab === id ? 'on' : ''}" data-mset-tab="${id}">${lbl}</button>`).join('')}
    </div>

    ${mobFullSetTab === 'account' ? `
      <div class="about-card">
        ${DB?.getUser() ? `
          <div class="about-row"><span>${ms('verified_user', 'ms-sm ms-mute')} Signed in</span><span style="font-size:12.5px">${escapeHtml(DB.getUser().email || '')}</span></div>
          <div class="app-btns" style="margin-top:2px">
            <button class="app-btn" id="sbSyncNowBtn">${ms('sync', 'ms-sm')} Sync Now</button>
            <button class="app-btn" id="sbSignOutBtn" style="color:var(--red)">${ms('logout', 'ms-sm')} Sign Out</button>
          </div>
        ` : `<div class="app-pos">Not signed in.</div>`}
      </div>
      ${DB?.getUser() ? `
        <div class="about-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="app-eyebrow set-label">${ms('lock', 'ms-xs')} Change Password</div>
          <input class="app-input" id="mobNewPass" type="password" placeholder="New password (6+ chars)">
          <input class="app-input" id="mobConfPass" type="password" placeholder="Confirm new password">
          <button class="app-btn p" id="mobSavePassBtn" style="width:100%">Update Password</button>
        </div>
        <div class="about-card danger-zone-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Delete Account</div>
          <div class="app-pos" style="font-size:12.5px;line-height:1.4">Permanently deletes your account, saved progress, and any classes you created as a teacher.</div>
          <input class="app-input" id="mobDelConfirmInp" placeholder="Type DELETE to confirm">
          <button class="app-btn" id="mobDelAcctBtn" style="width:100%;color:var(--red);border-color:var(--red)">${ms('delete_forever', 'ms-sm')} Delete Account</button>
        </div>
      ` : ''}
    ` : mobFullSetTab === 'personalization' ? `
      <div>
        <div class="app-pos set-label" style="margin-bottom:6px">${ms('palette', 'ms-xs')} APPEARANCE</div>
        <div class="app-seg">
          <button class="${(state.theme || 'system') === 'system' ? 'on' : ''}" data-theme-opt="system">${ms('contrast', 'ms-xs')}System</button>
          <button class="${state.theme === 'light' ? 'on' : ''}" data-theme-opt="light">${ms('light_mode', 'ms-xs')}Light</button>
          <button class="${state.theme === 'dark' ? 'on' : ''}" data-theme-opt="dark">${ms('dark_mode', 'ms-xs')}Dark</button>
          <button class="${state.theme === 'mesa' ? 'on' : ''}" data-theme-opt="mesa">${ms('landscape', 'ms-xs')}Mesa</button>
        </div>
      </div>
      <div>
        <div class="app-pos set-label" style="margin-bottom:6px">${ms('apps', 'ms-xs')} APP ICON</div>
        <div class="icon-picker-grid">
          ${APP_ICONS.map(ic => `
            <button class="icon-opt ${(state.appIcon || 'terracotta') === ic.id ? 'on' : ''}" data-icon-opt="${ic.id}">
              <img src="assets/icon-${ic.id}-192.png" alt="${ic.label}">
              <span>${ic.label}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="app-btns" style="margin-top:0">
        <button class="app-btn" id="setInterestsBtn">${ms('interests', 'ms-sm')} Interests</button>
        <button class="app-btn" id="setRemindersBtn">${ms('notifications_active', 'ms-sm')} Reminders</button>
      </div>
    ` : mobFullSetTab === 'classes' ? `
      <div class="about-card" style="display:flex;flex-direction:column;gap:8px">
        <div class="app-eyebrow set-label">${ms('account_balance', 'ms-xs')} School &amp; Classes</div>
        <div class="about-row"><span>School</span><span>${escapeHtml(state.profile.school || 'Not connected')}</span></div>
        <div class="about-row"><span>Role</span><span style="text-transform:capitalize">${escapeHtml(state.role || 'student')}</span></div>
        <button class="app-btn" id="setSchoolBtn" style="width:100%">${ms('search', 'ms-sm')} ${state.profile.school ? 'Change School' : 'Find School'}</button>
        <button class="app-btn" id="setRefreshClsBtn" style="width:100%">${ms('refresh', 'ms-sm')} Refresh Classes</button>
      </div>
    ` : `
      <div class="about-card">
        <div style="display:flex;align-items:center;gap:12px">
          <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="width:44px;height:44px;border:none;border-radius:0;background:transparent">
          <div>
            <div class="serif" style="font-size:18px;line-height:1.15">Vocabulum</div>
            <div class="app-pos" style="margin-top:2px">Daily English &amp; curriculum vocabulary</div>
          </div>
        </div>
        <div class="about-row" id="aboutVersionRow" style="cursor:pointer"><span>${ms('tag', 'ms-sm ms-mute')} Version</span><span class="mono">v${APP_VERSION}</span></div>
        <div class="about-row"><span>${ms('build', 'ms-sm ms-mute')} Build</span><span class="mono">${APP_BUILD.replace('vocabulum-pwa-', '')}</span></div>
        <div class="about-row"><span>${ms('record_voice_over', 'ms-sm ms-mute')} Voice Engine</span><span>${escapeHtml(getVoiceStatus())}</span></div>
        <div class="about-row"><span>${ms('cloud', 'ms-sm ms-mute')} Cloud</span><span>${escapeHtml(DB ? DB.getStatusLabel() : 'Local Only')}</span></div>
        ${updateStatus ? `<div class="app-pos" style="color:${updateAvailable ? 'var(--red)' : 'var(--mute)'}">${escapeHtml(updateStatus)}</div>` : ''}
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px">
          <button class="app-btn" id="checkUpdateBtn" style="width:100%;flex:none;padding:10px 14px">${ms('refresh', 'ms-sm')} Check for Updates</button>
          ${updateAvailable ? `<button class="app-btn p" id="applyUpdateBtn" style="width:100%;flex:none;padding:10px 14px">${ms('system_update', 'ms-sm')} Update Now</button>` : ''}
        </div>
        <div class="app-btns" style="margin-top:4px">
          <button class="app-btn" id="openPrivacyBtn" style="padding:9px 10px;font-size:12.5px">${ms('shield', 'ms-xs')} Privacy Policy</button>
          <button class="app-btn" id="openTermsBtn" style="padding:9px 10px;font-size:12.5px">${ms('gavel', 'ms-xs')} Terms of Service</button>
        </div>
      </div>

      ${devUnlocked ? `
        <div class="dev-section">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="app-eyebrow set-label">${ms('terminal', 'ms-xs')} Dev Tools</div>
            <button class="chip-btn" id="hideDevBtn">Hide</button>
          </div>
          <button class="app-btn p" id="devSwitchRoleBtn" style="width:100%">${ms(state.role === 'teacher' ? 'school' : 'co_present', 'ms-sm')} Switch to ${state.role === 'teacher' ? 'Student' : 'Teacher'} UI</button>
          ${state.role === 'teacher' ? `
            <button class="app-btn ${state.districtPlan ? 'saved' : ''}" id="devDistrictBtn" style="width:100%">${ms(state.districtPlan ? 'verified' : 'lock', 'ms-sm')} District Paid Plan: ${state.districtPlan ? 'ON (Book Sync Unlocked)' : 'OFF (Free Teacher Plan)'}</button>
          ` : ''}
          <button class="app-btn" id="devIntroBtn" style="width:100%">${ms('replay', 'ms-sm')} Redo Intro</button>
          ${perm === 'granted' ? `
            <div class="app-btns" style="margin-top:0">
              <button class="app-btn" id="devNotifNow">${ms('notifications', 'ms-sm')} Test Now</button>
              <button class="app-btn p" id="devNotif5s">${ms('timer', 'ms-sm')} Test in 5s</button>
            </div>
            <button class="app-btn" id="devServerPush" style="width:100%">${ms('cloud_upload', 'ms-sm')} Test Background Push (Server)</button>
          ` : `
            <button class="app-btn p" id="devEnableNotif" style="width:100%">${ms('notifications_active', 'ms-sm')} Enable iOS Notifications</button>
          `}
          <div class="app-btns" style="margin-top:0">
            <button class="app-btn" id="devNotifSheet">${ms('preview', 'ms-sm')} Preview Alert</button>
            <button class="app-btn" id="devWelcomeBtn">${ms('waving_hand', 'ms-sm')} Test Welcome</button>
          </div>
          <button class="app-btn" id="devResetBtn" style="width:100%;color:var(--red)">${ms('delete_forever', 'ms-sm')} Reset Local Data</button>
        </div>
      ` : ''}
    `}
  `

  sheet.style.transform = ''
  bd.classList.add('open')
  if (wasOpen) sheet.scrollTop = prevScroll

  content.querySelector('#closeSetBtn').onclick = () => { returnToSettings = false; closeSheet() }
  content.querySelectorAll('[data-mset-tab]').forEach(b => {
    b.onclick = () => openFullSettingsSheet(b.dataset.msetTab)
  })
  const savePassBtn = content.querySelector('#mobSavePassBtn')
  if (savePassBtn) savePassBtn.onclick = async () => {
    const p1 = content.querySelector('#mobNewPass')?.value || ''
    const p2 = content.querySelector('#mobConfPass')?.value || ''
    if (p1.length < 6) { showToast('Password must be 6+ characters'); return }
    if (p1 !== p2) { showToast('Passwords do not match'); return }
    savePassBtn.disabled = true; savePassBtn.textContent = 'Updating...'
    const res = await DB.updatePassword(p1)
    savePassBtn.disabled = false; savePassBtn.textContent = 'Update Password'
    if (res?.error) showToast(res.error)
    else { showToast('Password updated'); openFullSettingsSheet('account') }
  }
  const delAcctBtn = content.querySelector('#mobDelAcctBtn')
  if (delAcctBtn) delAcctBtn.onclick = async () => {
    const val = (content.querySelector('#mobDelConfirmInp')?.value || '').trim()
    if (val !== 'DELETE') { showToast('Type DELETE to confirm'); return }
    delAcctBtn.disabled = true; delAcctBtn.textContent = 'Deleting...'
    await deleteMyAccountFlow()
  }
  const refClsBtn = content.querySelector('#setRefreshClsBtn')
  if (refClsBtn) refClsBtn.onclick = () => refreshClassesFromRemote()
  content.querySelectorAll('[data-theme-opt]').forEach(btn => {
    btn.onclick = () => {
      state.theme = btn.dataset.themeOpt
      saveState()
      applyTheme()
      openFullSettingsSheet('personalization')
    }
  })
  content.querySelectorAll('[data-icon-opt]').forEach(btn => {
    btn.onclick = () => {
      state.appIcon = btn.dataset.iconOpt
      saveState()
      applyAppIcon()
      openFullSettingsSheet('personalization')
      showToast(`${APP_ICONS.find(i => i.id === state.appIcon)?.label || 'App'} ${isDesk ? 'website ' : ''}icon selected`)
    }
  })
  const intBtn = content.querySelector('#setInterestsBtn')
  if (intBtn) intBtn.onclick = () => { returnToSettings = true; openInterestsSheet() }
  const remBtn = content.querySelector('#setRemindersBtn')
  if (remBtn) remBtn.onclick = () => { returnToSettings = true; openRemindersModal() }
  const schBtn = content.querySelector('#setSchoolBtn')
  if (schBtn) schBtn.onclick = () => { closeSheet(); openOverlay({ type: 'school' }) }
  const chkBtn = content.querySelector('#checkUpdateBtn')
  if (chkBtn) chkBtn.onclick = async () => { await checkForAppUpdate(); openFullSettingsSheet('about') }
  const appUpd = content.querySelector('#applyUpdateBtn')
  if (appUpd) appUpd.onclick = applyAppUpdate
  const privBtn = content.querySelector('#openPrivacyBtn')
  if (privBtn) privBtn.onclick = () => openLegalSheet('privacy', true)
  const termsBtn = content.querySelector('#openTermsBtn')
  if (termsBtn) termsBtn.onclick = () => openLegalSheet('terms', true)

  // Supabase Auth & Sync handlers
  const sbG = content.querySelector('#sbGoogleBtn')
  if (sbG) sbG.onclick = async () => {
    sbG.disabled = true
    const res = await DB.signInWithGoogle()
    if (res.error) { sbG.disabled = false; showToast(res.error) }
  }
  const sbIn = content.querySelector('#sbSignInBtn')
  if (sbIn) sbIn.onclick = async () => {
    const email = (content.querySelector('#sbEmailInp')?.value || '').trim()
    const pass = (content.querySelector('#sbPassInp')?.value || '')
    if (!email || pass.length < 6) { showToast('Enter email & 6+ char password'); return }
    sbIn.disabled = true
    const res = await DB.signIn(email, pass)
    sbIn.disabled = false
    if (res.error) { showToast(res.error); return }
    const remote = await DB.pullUserState()
    if (remote) {
      state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      saveState()
    } else {
      await DB.pushUserState(state)
    }
    showToast('Signed in & synced')
    renderAll()
    openSettingsSheet()
  }
  const sbUp = content.querySelector('#sbSignUpBtn')
  if (sbUp) sbUp.onclick = async () => {
    const email = (content.querySelector('#sbEmailInp')?.value || '').trim()
    const pass = (content.querySelector('#sbPassInp')?.value || '')
    if (!email || pass.length < 6) { showToast('Enter email & 6+ char password'); return }
    sbUp.disabled = true
    const res = await DB.signUp(email, pass)
    sbUp.disabled = false
    if (res.error) { showToast(res.error); return }
    if (res.needsConfirm) {
      showToast('Check your email to confirm account')
    } else {
      await DB.pushUserState(state)
      showToast('Account created & synced')
    }
    openSettingsSheet()
  }
  const sbSync = content.querySelector('#sbSyncNowBtn')
  if (sbSync) sbSync.onclick = async () => {
    sbSync.disabled = true
    const r = await DB.pushUserState(state)
    sbSync.disabled = false
    showToast(r.ok ? 'Synced to Supabase' : (r.error || 'Sync failed (run schema.sql)'))
    openSettingsSheet()
  }
  const sbOut = content.querySelector('#sbSignOutBtn')
  if (sbOut) sbOut.onclick = async () => {
    await DB.signOut()
    returnToSettings = false
    closeSheet()
    closeOverlay()
    onboardStep = -1
    preEmailModalOpen = false
    renderOnboarding()
    window.VOCABULUM_DESKTOP?.openHome?.()
    showToast('Signed out')
  }

  // Secret 5-tap on Version row unlocks Dev Tools
  content.querySelector('#aboutVersionRow').onclick = () => {
    if (devUnlocked) return
    versionTapCount += 1
    clearTimeout(versionTapTimer)
    versionTapTimer = setTimeout(() => { versionTapCount = 0 }, 2200)
    if (versionTapCount >= 5) {
      versionTapCount = 0
      devUnlocked = true
      showToast('Dev tools unlocked')
      openSettingsSheet()
    }
  }

  if (devUnlocked) {
    content.querySelector('#hideDevBtn').onclick = () => { devUnlocked = false; openSettingsSheet() }
    content.querySelector('#devSwitchRoleBtn').onclick = () => {
      switchRoleWithReload(state.role === 'teacher' ? 'student' : 'teacher')
    }
    const devDist = content.querySelector('#devDistrictBtn')
    if (devDist) devDist.onclick = () => {
      state.districtPlan = !state.districtPlan
      saveState()
      renderAll()
      openSettingsSheet()
      showToast(state.districtPlan ? 'District Paid Plan enabled' : 'Switched to Free Teacher Plan')
    }
    content.querySelector('#devIntroBtn').onclick = () => {
      closeSheet()
      onboardStep = -1
      state.onboarded = false
      saveState()
      renderOnboarding()
      window.VOCABULUM_DESKTOP?.openHome?.()
    }
    const dnNow = content.querySelector('#devNotifNow')
    if (dnNow) dnNow.onclick = () => { closeSheet(); sendRealNotification(null, 0) }
    const dn5s = content.querySelector('#devNotif5s')
    if (dn5s) dn5s.onclick = () => { closeSheet(); sendRealNotification(null, 5000) }
    const dnSrv = content.querySelector('#devServerPush')
    if (dnSrv) dnSrv.onclick = async () => {
      dnSrv.disabled = true
      const regRes = await DB?.registerWebPush?.(swReg, state.reminders)
      if (!regRes?.ok) {
        dnSrv.disabled = false
        showToast(regRes?.error || 'Could not subscribe to Web Push')
        return
      }
      const w = pickWordForReminder(state.reminders[0]) || getFeedWords()[0]
      const res = await DB?.sendTestBackgroundPush?.(w)
      dnSrv.disabled = false
      showToast(res?.ok ? 'Server push sent!' : (res?.error || 'Deploy send-reminders Edge Function first'))
    }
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
      onboardStep = -1
      renderAll()
      renderOnboarding()
      window.VOCABULUM_DESKTOP?.openHome?.()
      showToast('Reset complete')
    }
  }
}

/* ---------- Recall Quiz & Review Deck (Full-Screen Practice) ---------- */
function closeSheet() {
  setOpenModalPersist('')
  remWheelOpen = false
  if (returnToSettings) {
    returnToSettings = false
    openSettingsSheet()
    return
  }
  const bd = document.getElementById('sheetBackdrop')
  bd.classList.remove('open', 'fullscreen-mode')
  const sheet = document.getElementById('sheet')
  sheet.classList.remove('dragging', 'tall', 'lock-scroll', 'fixed-scroll', 'fullscreen', 'pq-fullscreen')
  sheet.style.transform = ''
}

function openRecallQuiz(wordId) { QUIZ.openRecallQuiz(wordId) }
function openPracticeMenu(wordIds, title) { QUIZ.openPracticeMenu(wordIds, title) }
function openFlashcards(wordIds, title, idx, known) { QUIZ.openFlashcards(wordIds, title, idx, known) }
function openMixedQuiz(wordIds, title, idx, score) { QUIZ.openMixedQuiz(wordIds, title, idx, score) }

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

/* ---------- Legal Sheet (Privacy Policy & Terms of Service) ---------- */
function openLegalSheet(type = 'privacy', backToSettings = false) {
  if (window.VOCABULUM_DESKTOP?.isDesktopViewport?.()) {
    returnToSettings = false
    closeSheet()
    window.VOCABULUM_DESKTOP.openLegal(type)
    return
  }
  const LEGAL = window.VOCABULUM_LEGAL
  const html = type === 'terms'
    ? (LEGAL?.getTermsOfServiceHtml?.() || '')
    : (LEGAL?.getPrivacyPolicyHtml?.() || '')
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  returnToSettings = Boolean(backToSettings)
  sheet.classList.add('full')
  sheet.classList.remove('tall', 'fixed-scroll', 'lock-scroll')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;background:var(--paper);padding:4px 0 10px;z-index:2;border-bottom:1px solid var(--line)">
      <div style="display:flex;gap:6px">
        <button class="chip-btn ${type === 'privacy' ? 'on' : ''}" id="legTabPriv">Privacy</button>
        <button class="chip-btn ${type === 'terms' ? 'on' : ''}" id="legTabTerms">Terms</button>
      </div>
      <button class="sheet-icon-btn" id="legCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div style="padding:8px 0 32px">${html}</div>
  `
  sheet.style.transform = ''
  sheet.scrollTop = 0
  bd.classList.add('open')
  content.querySelector('#legCloseBtn').onclick = () => closeSheet()
  content.querySelector('#legTabPriv').onclick = () => openLegalSheet('privacy', backToSettings)
  content.querySelector('#legTabTerms').onclick = () => openLegalSheet('terms', backToSettings)
}

/* ---------- Onboarding / Introduction Screen ---------- */
function isLoggedIn() {
  return Boolean(DB?.isAuthenticated?.())
}

function renderOnboarding() {
  const el = document.getElementById('onboardOverlay')
  const authed = isLoggedIn()
  if (authed && state.onboarded) {
    el.classList.remove('open')
    return
  }
  el.classList.add('open')

  // Require login before entering onboarding or the app
  if (!authed) onboardStep = -1

  // Pre-Intro Phone Home Screen (no scroll, logo/title top, features middle, Google/Email auth bottom)
  if (onboardStep === -1) {
    el.innerHTML = `
      <div class="pre-intro-wrap">
        <div class="pre-intro-top">
          <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="border:none;border-radius:0;background:transparent;box-shadow:none">
          <div class="serif" style="font-size:32px;line-height:1.1">Vocabulum</div>
          <p class="pre-intro-sub">Advanced English, defined in words you already know.</p>
        </div>

        <div class="pre-intro-feats">
          <div class="pre-feat-row">
            <span class="pre-feat-ic">${ms('volunteer_activism', 'ms-sm')}</span>
            <div>
              <b>100% Free for Students &amp; Teachers</b>
              <small>Daily words, class books, quizzes &amp; reminders with zero ads or paywalls.</small>
            </div>
          </div>
          <div class="pre-feat-row">
            <span class="pre-feat-ic">${ms('auto_stories', 'ms-sm')}</span>
            <div>
              <b>Tailored to Class &amp; Life</b>
              <small>Learn from the books you read in school or the topics you care about.</small>
            </div>
          </div>
          <div class="pre-feat-row">
            <span class="pre-feat-ic">${ms('domain', 'ms-sm')}</span>
            <div>
              <b>District Plan for Schools</b>
              <small>Multi-class book syncing &amp; admin tools for districts. <a href="/districts" style="color:var(--red);font-weight:600;text-decoration:none">Contact Us →</a></small>
            </div>
          </div>
        </div>

        <div class="pre-intro-actions">
          <button class="app-btn" id="preGoogleBtn" style="width:100%;padding:13px 14px;font-weight:600">
            <svg viewBox="0 0 24 24" width="17" height="17" style="flex:none"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-6-2.2-7-5.1H1.1v3.1C3.1 21.3 7.2 24 12 24z"/><path fill="#FBBC05" d="M5 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V6.8H1.1C.4 8.3 0 10.1 0 12s.4 3.7 1.1 5.2L5 14.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.2 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.8L5 9.9c1-3 3.8-5.1 7-5.1z"/></svg>
            Continue with Google
          </button>
          <button class="app-btn p" id="preEmailBtn" style="width:100%;padding:13px 14px">${ms('mail', 'ms-sm')} Continue with Email</button>
          ${DB?.isPasskeySupported?.() ? `<button class="app-btn" id="prePasskeyBtn" style="width:100%;padding:11px 14px;font-weight:600">${ms('fingerprint', 'ms-sm')} Sign in with Passkey</button>` : ''}
          <div class="pre-legal-links">
            <button type="button" id="prePrivacyBtn">Privacy Policy</button>
            <span>·</span>
            <button type="button" id="preTermsBtn">Terms of Service</button>
          </div>
        </div>

        ${preEmailModalOpen ? `
          <div class="pre-modal-bd" id="preEmailModalBd">
            <div class="app-card pre-modal-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="serif" style="font-size:22px">Sign in with Email</div>
                <button class="sheet-icon-btn" id="preEmailClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
              </div>
              <div class="app-seg" style="margin-bottom:2px">
                <button type="button" class="${preEmailMode === 'password' ? 'on' : ''}" data-pre-lm="password">${ms('lock', 'ms-xs')}Password</button>
                <button type="button" class="${preEmailMode === 'code' ? 'on' : ''}" data-pre-lm="code">${ms('pin', 'ms-xs')}Email Code</button>
              </div>
              ${preEmailMode === 'password' ? `
                <input class="app-input" id="preEmailInp" type="email" placeholder="Email address" autocomplete="email" value="${escapeHtml(preOtpEmail)}">
                <input class="app-input" id="prePassInp" type="password" placeholder="Password (6+ characters)" autocomplete="current-password">
                <button type="button" class="dk-inline-link" id="preForgotBtn" style="align-self:flex-end;font-size:12.5px">Forgot password?</button>
                <div class="app-btns" style="margin-top:2px">
                  <button class="app-btn p" id="preEmailSignIn">${ms('login', 'ms-sm')} Sign In</button>
                  <button class="app-btn" id="preEmailSignUp">${ms('person_add', 'ms-sm')} Sign Up</button>
                </div>
              ` : (!preOtpEmail ? `
                <div class="app-pos" style="font-size:12.5px;line-height:1.45">We'll email you a 6-digit one-time code to sign in without a password.</div>
                <input class="app-input" id="preEmailInp" type="email" placeholder="Email address" autocomplete="email">
                <button class="app-btn p" id="preSendOtpBtn" style="width:100%">${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code</button>
              ` : `
                <div class="app-pos" style="font-size:12.5px;line-height:1.45">Enter the 6-digit code sent to <b>${escapeHtml(preOtpEmail)}</b>.</div>
                <input class="app-input" id="preOtpCodeInp" type="text" inputmode="numeric" maxlength="6" placeholder="000000" style="text-align:center;letter-spacing:0.35em;font-family:var(--mono);font-size:18px;font-weight:700">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
                  <button type="button" class="dk-inline-link" id="preResendOtpBtn" ${preOtpCooldown > 0 ? 'disabled' : ''}>${preOtpCooldown > 0 ? `Resend in ${preOtpCooldown}s` : 'Resend code'}</button>
                  <button type="button" class="dk-inline-link" id="preChangeOtpEm">Use another email</button>
                </div>
                <button class="app-btn p" id="preVerifyOtpBtn" style="width:100%">${ms('login', 'ms-sm')} Verify &amp; Sign In</button>
              `)}
            </div>
          </div>
        ` : ''}
      </div>
    `

    el.querySelector('#preGoogleBtn').onclick = async e => {
      e.currentTarget.disabled = true
      const res = await DB.signInWithGoogle()
      if (res.error) { e.currentTarget.disabled = false; showToast(res.error) }
    }
    el.querySelector('#preEmailBtn').onclick = () => {
      preEmailModalOpen = true
      renderOnboarding()
    }
    const prePkBtn = el.querySelector('#prePasskeyBtn')
    if (prePkBtn) prePkBtn.onclick = async () => {
      prePkBtn.disabled = true
      const res = await DB.signInWithPasskey()
      prePkBtn.disabled = false
      if (res.error) { showToast(res.error); return }
      const remote = await DB.pullUserState()
      if (remote && remote.profile) {
        state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      }
      if (state.onboarded) { saveState(); renderOnboarding(); renderAll(); showToast('Signed in with Passkey') }
      else { onboardStep = 0; saveState(); renderOnboarding(); showToast('Signed in with Passkey') }
    }
    const prePriv = el.querySelector('#prePrivacyBtn')
    if (prePriv) prePriv.onclick = () => openLegalSheet('privacy', false)
    const preTerms = el.querySelector('#preTermsBtn')
    if (preTerms) preTerms.onclick = () => openLegalSheet('terms', false)
    if (preEmailModalOpen) {
      el.querySelector('#preEmailClose').onclick = () => { preEmailModalOpen = false; preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0; renderOnboarding() }
      el.querySelector('#preEmailModalBd').onclick = e => {
        if (e.target.id === 'preEmailModalBd') { preEmailModalOpen = false; preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0; renderOnboarding() }
      }
      el.querySelectorAll('[data-pre-lm]').forEach(btn => {
        btn.onclick = () => {
          preEmailMode = btn.dataset.preLm
          if (preEmailMode === 'password') { preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0 }
          renderOnboarding()
        }
      })
      const startPreOtpTimer = () => {
        clearInterval(preOtpTimer)
        preOtpCooldown = 45
        preOtpTimer = setInterval(() => {
          preOtpCooldown--
          const rb = document.getElementById('preResendOtpBtn')
          if (preOtpCooldown <= 0) {
            clearInterval(preOtpTimer)
            preOtpTimer = null
            if (rb) { rb.disabled = false; rb.textContent = 'Resend code' }
          } else if (rb) {
            rb.disabled = true
            rb.textContent = `Resend in ${preOtpCooldown}s`
          }
        }, 1000)
      }
      const sendOtpBtn = el.querySelector('#preSendOtpBtn')
      if (sendOtpBtn) sendOtpBtn.onclick = async () => {
        const em = (el.querySelector('#preEmailInp')?.value || '').trim()
        if (!em || !em.includes('@')) return showToast('Enter a valid email address')
        sendOtpBtn.disabled = true; sendOtpBtn.textContent = 'Sending...'
        const res = await DB.sendEmailOtp(em)
        sendOtpBtn.disabled = false
        if (res.error) { sendOtpBtn.innerHTML = `${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code`; return showToast(res.error) }
        preOtpEmail = em
        startPreOtpTimer()
        renderOnboarding()
        showToast('6-digit code sent to your email')
      }
      const resendOtpBtn = el.querySelector('#preResendOtpBtn')
      if (resendOtpBtn) resendOtpBtn.onclick = async () => {
        if (preOtpCooldown > 0 || !preOtpEmail) return
        resendOtpBtn.disabled = true
        const res = await DB.sendEmailOtp(preOtpEmail)
        if (res.error) { resendOtpBtn.disabled = false; return showToast(res.error) }
        startPreOtpTimer()
        showToast('New code sent')
      }
      const chgOtpEm = el.querySelector('#preChangeOtpEm')
      if (chgOtpEm) chgOtpEm.onclick = () => { preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0; renderOnboarding() }
      const verOtpBtn = el.querySelector('#preVerifyOtpBtn')
      if (verOtpBtn) verOtpBtn.onclick = async () => {
        const code = (el.querySelector('#preOtpCodeInp')?.value || '').trim()
        if (code.length < 6) return showToast('Enter the 6-digit code')
        verOtpBtn.disabled = true; verOtpBtn.textContent = 'Verifying...'
        const res = await DB.verifyEmailOtp(preOtpEmail, code)
        verOtpBtn.disabled = false
        if (res.error) { verOtpBtn.innerHTML = `${ms('login', 'ms-sm')} Verify & Sign In`; return showToast(res.error) }
        preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0
        const remote = await DB.pullUserState()
        if (remote && remote.profile) {
          state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
        }
        preEmailModalOpen = false
        if (state.onboarded) { saveState(); renderOnboarding(); renderAll(); showToast('Signed in') }
        else { onboardStep = 0; saveState(); renderOnboarding(); showToast('Signed in') }
      }
      const preForgot = el.querySelector('#preForgotBtn')
      if (preForgot) preForgot.onclick = () => {
        const em = (el.querySelector('#preEmailInp')?.value || '').trim()
        preEmailModalOpen = false
        renderOnboarding()
        openForgotPasswordModal(em)
      }
      const preSignInBtn = el.querySelector('#preEmailSignIn')
      if (preSignInBtn) preSignInBtn.onclick = async e => {
        const email = (el.querySelector('#preEmailInp')?.value || '').trim()
        const pass = el.querySelector('#prePassInp')?.value || ''
        if (!email || pass.length < 6) { showToast('Enter email & 6+ char password'); return }
        const btn = e.currentTarget
        btn.disabled = true
        const res = await DB.signIn(email, pass)
        btn.disabled = false
        if (res.error) { showToast(res.error); return }
        const finishPhoneSignIn = async () => {
          const remote = await DB.pullUserState()
          if (remote && remote.profile) {
            state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
          } else {
            await DB.pushUserState(state)
          }
          preEmailModalOpen = false
          if (state.onboarded) { saveState(); renderOnboarding(); renderAll(); showToast('Signed in') }
          else { onboardStep = 0; saveState(); renderOnboarding(); showToast('Signed in') }
        }
        if (res.mfaRequired) {
          preEmailModalOpen = false
          renderOnboarding()
          openMfaChallengeModal(finishPhoneSignIn)
          return
        }
        await finishPhoneSignIn()
      }
      const preSignUpBtn = el.querySelector('#preEmailSignUp')
      if (preSignUpBtn) preSignUpBtn.onclick = async e => {
        const email = (el.querySelector('#preEmailInp')?.value || '').trim()
        const pass = el.querySelector('#prePassInp')?.value || ''
        if (!email || pass.length < 6) { showToast('Enter email & 6+ char password'); return }
        const btn = e.currentTarget
        btn.disabled = true
        const res = await DB.signUp(email, pass)
        btn.disabled = false
        if (res.error) { showToast(res.error); return }
        preEmailModalOpen = false
        if (res.needsConfirm) {
          renderOnboarding()
          showToast('Check your email to confirm account')
        } else {
          onboardStep = 0
          renderOnboarding()
          showToast('Account created')
        }
      }
    }
    return
  }

  const totalSteps = 5
  const isTeacherRole = state.role === 'teacher'
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []
  const chosenSubjects = Array.isArray(state.profile.subjects) ? state.profile.subjects : []
  const teacherStages = ['Elementary', 'Middle School', 'High School', 'College']
  let bodyHtml = ''

  if (onboardStep === 0) {
    bodyHtml = `
      <div class="onboard-hero" style="margin-bottom:4px">
        <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="width:60px;height:60px;border:none;border-radius:0;background:transparent;box-shadow:none">
        <div class="serif" style="font-size:30px;line-height:1.1">Vocabulum</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:11px">
        <div>
          <div class="app-pos" style="margin-bottom:5px">I AM A</div>
          <div class="app-seg">
            <button class="${!isTeacherRole ? 'on' : ''}" data-obrole="student">${ms('school', 'ms-xs')}Student</button>
            <button class="${isTeacherRole ? 'on' : ''}" data-obrole="teacher">${ms('co_present', 'ms-xs')}Teacher</button>
          </div>
        </div>
        <div class="name-row">
          <div>
            <div class="app-pos" style="margin-bottom:5px">FIRST NAME</div>
            <input class="app-input" id="obFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:5px">LAST NAME</div>
            <input class="app-input" id="obLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
          </div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:5px">USERNAME (MAX 14)</div>
          <div style="display:flex;gap:8px;align-items:center">
            <div class="at-input-wrap" style="flex:1">
              <span>@</span>
              <input id="obUsername" maxlength="14" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
            </div>
            <button class="app-btn" id="obRandUser" style="flex:none;padding:0 12px;height:42px" aria-label="Randomize username">${ms('casino', 'ms-sm')}</button>
          </div>
          <div id="obUserStatus" class="app-pos" style="font-size:12px;margin-top:4px;min-height:16px"></div>
        </div>
      </div>
    `
  } else if (onboardStep === 1) {
    bodyHtml = isTeacherRole ? `
      <div class="serif" style="font-size:28px;line-height:1.15">What grade level do you teach?</div>
      <p class="onboard-desc">Select the primary grade level for your classrooms.</p>
      <div class="stage-grid">
        ${teacherStages.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-obstage="${st}">${st}</button>`).join('')}
      </div>
    ` : `
      <div class="serif" style="font-size:28px;line-height:1.15">How well do you speak English?</div>
      <p class="onboard-desc">Pick your English level so your daily words fit just right.</p>
      <div class="stage-grid">
        ${STAGES.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-obstage="${st}">${st}</button>`).join('')}
      </div>
      <button class="app-btn" id="obPlaceQuizBtn" type="button" style="width:100%;margin-top:4px">${ms('quiz', 'ms-sm')} Not sure? Take a 10-question placement quiz</button>
    `
  } else if (onboardStep === 2) {
    bodyHtml = isTeacherRole ? `
      <div class="serif" style="font-size:28px;line-height:1.15">What subjects do you teach?</div>
      <p class="onboard-desc">Select the subjects you teach so Vocabulum tailors your Teacher Studio.</p>
      <div class="interest-grid">
        ${TEACHER_SUBJECTS.map(subj => `
          <button class="interest-box ${chosenSubjects.includes(subj) ? 'on' : ''}" data-obsubj="${escapeHtml(subj)}">${escapeHtml(subj)}</button>
        `).join('')}
      </div>
    ` : `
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
      <div class="serif" style="font-size:28px;line-height:1.15">${isTeacherRole ? 'Where do you teach?' : 'Find your school'}</div>
      <p class="onboard-desc">${isTeacherRole ? 'Connect your school so students can see your school & classroom details.' : 'Connect your school to sync vocabulary with your class books, or skip to use Vocabulum on your own.'}</p>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="schoolSearchInput" placeholder="Search school, district, or state..." value="${escapeHtml(schoolQuery)}">
        <button class="app-btn p" id="schoolSearchBtn" style="flex:none;padding:0 16px">Go</button>
      </div>
      ${isTeacherRole ? `
        <input class="app-input" id="obTeacherRoom" placeholder="Optional: Room or Dept (e.g. Room 204 · English)" value="${escapeHtml(state.profile.room || '')}">
      ` : ''}
      ${schoolLoading ? `<div class="app-pos"><span class="search-dots">Searching</span></div>` : ''}
      ${schoolError ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(schoolError)}</div>` : ''}
      <div class="school-results">
        ${schoolResults.map((s, i) => `
          <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-sidx="${i}">
            <div>
              <b>${escapeHtml(s.name)}</b>
              <small>${escapeHtml(s.city || 'United States')}</small>
            </div>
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
      <button class="app-btn" id="obBack">Back</button>
      <button class="app-btn p" id="obNext">${onboardStep === totalSteps - 1 ? 'Start' : (onboardStep === 3 && !state.profile.school ? 'Skip' : 'Next')}</button>
    </div>
  `

  const obUserStatus = el.querySelector('#obUserStatus')
  let obUserTimer = null
  const checkObUser = async (val) => {
    const clean = cleanUsername(val)
    if (!clean) {
      if (obUserStatus) obUserStatus.textContent = ''
      return true
    }
    if (obUserStatus) { obUserStatus.style.color = 'var(--mute)'; obUserStatus.textContent = 'Checking...' }
    const avail = await DB.isUsernameAvailable(clean)
    if (userInp && cleanUsername(userInp.value) !== clean) return avail
    if (obUserStatus) {
      obUserStatus.style.color = avail ? 'var(--green)' : 'var(--red)'
      obUserStatus.textContent = avail ? `@${clean} is available` : `@${clean} is already taken`
    }
    return avail
  }

  const autoFillObUsername = () => {
    if (usernameEditedManually) return
    if (state.profile.firstName || state.profile.lastName) {
      state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
      const u = el.querySelector('#obUsername')
      if (u) u.value = state.profile.username
    }
  }
  const firstInp = el.querySelector('#obFirst')
  if (firstInp) firstInp.oninput = e => { state.profile.firstName = e.target.value; autoFillObUsername(); saveState() }
  const lastInp = el.querySelector('#obLast')
  if (lastInp) lastInp.oninput = e => { state.profile.lastName = e.target.value; autoFillObUsername(); saveState() }
  const userInp = el.querySelector('#obUsername')
  if (userInp) userInp.oninput = e => {
    usernameEditedManually = true
    state.profile.username = cleanUsername(e.target.value)
    e.target.value = state.profile.username
    saveState()
    clearTimeout(obUserTimer)
    obUserTimer = setTimeout(() => checkObUser(state.profile.username), 300)
  }
  const randBtn = el.querySelector('#obRandUser')
  if (randBtn) randBtn.onclick = async () => {
    usernameEditedManually = false
    state.profile.username = await findAvailableUsername(state.profile.firstName, state.profile.lastName)
    if (userInp) userInp.value = state.profile.username
    saveState()
    checkObUser(state.profile.username)
  }
  const obPlaceBtn = el.querySelector('#obPlaceQuizBtn')
  if (obPlaceBtn) obPlaceBtn.onclick = () => openLevelCalibrationModal(() => renderOnboarding())

  el.querySelectorAll('[data-obrole]').forEach(btn => {
    btn.onclick = () => {
      state.role = btn.dataset.obrole
      saveState()
      renderOnboarding()
    }
  })
  el.querySelectorAll('[data-obsubj]').forEach(btn => {
    btn.onclick = () => {
      toggleTeacherSubject(btn.dataset.obsubj)
      const activeSet = new Set(state.profile.subjects || [])
      el.querySelectorAll('[data-obsubj]').forEach(b => b.classList.toggle('on', activeSet.has(b.dataset.obsubj)))
    }
  })
  const roomInp = el.querySelector('#obTeacherRoom')
  if (roomInp) roomInp.oninput = e => { state.profile.room = e.target.value; saveState() }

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
    if (onboardStep > -1) { onboardStep--; renderOnboarding() }
  }
  el.querySelector('#obNext').onclick = async () => {
    if (onboardStep === 0 && state.profile.username) {
      const avail = await checkObUser(state.profile.username)
      if (!avail) {
        showToast(`@${state.profile.username} is already taken`)
        return
      }
    }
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

function ptrMarkup() {
  return `
    <div class="ptr-indicator" data-ptr-ind>
      <div class="ptr-spinner" data-ptr-spin>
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
  `
}

function attachPullToRefresh(scrollEl, onRefresh) {
  if (!scrollEl || scrollEl.dataset.ptrBound === '1') return
  scrollEl.dataset.ptrBound = '1'
  let rStartY = 0, rStartX = 0, rPull = 0, rActive = false

  const startPtr = (x, y, target) => {
    if (ptrRefreshing || scrollEl.scrollTop > 2) return
    if (target?.closest('select, input, textarea')) return
    const upEl = target?.closest('#upNextList')
    if (upEl && upEl.scrollTop > 0) return
    rStartY = y
    rStartX = x
    rPull = 0
    rActive = true
  }

  const movePtr = (x, y, e) => {
    if (!rActive || ptrRefreshing) return
    if (scrollEl.scrollTop > 2) { rActive = false; return }
    const dy = y - rStartY
    const dx = x - rStartX
    if (dy <= 6 || Math.abs(dx) > dy * 0.9) return
    if (e && e.cancelable) e.preventDefault()
    rPull = Math.min(82, dy * 0.55)
    const ind = scrollEl.querySelector('[data-ptr-ind]')
    const sp = scrollEl.querySelector('[data-ptr-spin]')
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
    const ind = scrollEl.querySelector('[data-ptr-ind]')
    if (!ind) return
    ind.classList.remove('dragging')
    if (rPull >= 46) {
      ptrRefreshing = true
      ind.style.height = ''
      ind.style.opacity = ''
      ind.classList.add('refreshing')
      const startedAt = Date.now()
      Promise.resolve(onRefresh?.())
        .catch(() => {})
        .finally(() => {
          const wait = Math.max(0, 320 - (Date.now() - startedAt))
          setTimeout(() => {
            ptrRefreshing = false
            document.querySelectorAll('[data-ptr-ind]').forEach(el => {
              el.classList.remove('refreshing', 'dragging')
              el.style.height = '0px'
              el.style.opacity = '0'
            })
          }, wait)
        })
    } else {
      ind.style.height = '0px'
      ind.style.opacity = '0'
    }
    rPull = 0
  }

  scrollEl.addEventListener('touchstart', e => {
    if (e.touches.length === 1) startPtr(e.touches[0].clientX, e.touches[0].clientY, e.target)
  }, { passive: true })
  scrollEl.addEventListener('touchmove', e => {
    if (e.touches.length === 1) movePtr(e.touches[0].clientX, e.touches[0].clientY, e)
  }, { passive: false })
  scrollEl.addEventListener('touchend', finishPtr)
  scrollEl.addEventListener('touchcancel', finishPtr)
  scrollEl.addEventListener('mousedown', e => startPtr(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (rActive && e.buttons === 1) movePtr(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', finishPtr)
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
  const upNext = feed.slice(0, upNextLimit)
  const saved = isSaved(main.id)
  const activeRems = state.reminders.filter(r => r.enabled).length

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand app-brand-logo">${getWordmarkHtml(34)}</div>
      <div style="display:flex;align-items:center;gap:8px">
        <div class="class-wrap">
          <span>${escapeHtml(meta.label)}</span>
          <span class="ic class-chev">${ICONS.chevDown}</span>
          <select class="class-select-native" id="classSelect" aria-label="Select class or track">
            <option value="all" ${cls === 'all' ? 'selected' : ''}>All</option>
            ${state.schoolConnected ? Object.values(getCurriculumClasses()).map(c => `<option value="${c.id}" ${cls === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('') : ''}
            <option value="ind" ${cls === 'ind' ? 'selected' : ''}>Independent</option>
          </select>
        </div>
        <div class="cls-dots-wrap">
          <button class="cls-dots-btn" id="phoneCreateBtn" aria-label="Create word or set">${ms('add', 'ms-sm')}</button>
          <div class="cls-dots-menu" id="phoneCreateMenu">
            <button type="button" id="phoneCreateWordOpt">${ms('spellcheck', 'ms-xs')} Individual Word</button>
            <button type="button" id="phoneCreateSetOpt">${ms('library_books', 'ms-xs')} Study Set</button>
          </div>
        </div>
      </div>
    </div>

    ${(() => {
      const due = getDueReviewIds()
      return due.length ? `
        <button class="due-review-bar" id="phoneDueReviewBtn">
          <span>${ms('schedule', 'ms-sm')} <b>${due.length} word${due.length === 1 ? '' : 's'} due for review</b></span>
          <span class="app-pos" style="color:var(--red);font-weight:600">Review →</span>
        </button>
      ` : ''
    })()}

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
        const slot = getScheduledSlotLabel(i)
        return cls === 'all' ? `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(slot)}" style="padding:10px 14px">
            <div class="w" style="font-size:17px">${escapeHtml(w.word)}</div>
            ${slot ? `<span class="tag">${escapeHtml(slot)}</span>` : ''}
          </div>
        ` : `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(slot)}">
            <div>
              <div class="w">${escapeHtml(w.word)}</div>
              <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}${w.loc && w.loc.toLowerCase() !== (w.source || '').toLowerCase() ? ' · ' + escapeHtml(w.loc) : ''}</div>
            </div>
            ${slot ? `<span class="tag">${escapeHtml(slot)}</span>` : ''}
          </div>
        `
      }).join('')}
    </div>
  `

  const pCreateBtn = pane.querySelector('#phoneCreateBtn')
  const pCreateMenu = pane.querySelector('#phoneCreateMenu')
  if (pCreateBtn && pCreateMenu) {
    pCreateBtn.onclick = e => {
      e.stopPropagation()
      document.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== pCreateMenu) x.classList.remove('open') })
      pCreateMenu.classList.toggle('open')
    }
  }
  const pCreateWord = pane.querySelector('#phoneCreateWordOpt')
  if (pCreateWord) pCreateWord.onclick = e => { e.stopPropagation(); pCreateMenu?.classList.remove('open'); openCreateWordModal() }
  const pCreateSet = pane.querySelector('#phoneCreateSetOpt')
  if (pCreateSet) pCreateSet.onclick = e => { e.stopPropagation(); pCreateMenu?.classList.remove('open'); openCreateSetModal() }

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
  const dueBtn = pane.querySelector('#phoneDueReviewBtn')
  if (dueBtn) dueBtn.onclick = () => {
    const due = getDueReviewIds()
    if (due.length) openMixedQuiz(due, 'Due for Review', 0, 0)
  }
  attachCardSwipe(pane.querySelector('#swipeDeck'), feed.length)
  bindCommonHandlers(pane)
}

function openManageCollectionsSheet(allCollNames) {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Manage Sets</div>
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
      <div class="app-pos" style="margin-bottom:6px">SORT SETS</div>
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
  const openColl = openSavedCollName ? groupList.find(g => g.name === openSavedCollName) : null

  if (openColl) {
    pane.innerHTML = `
      ${ptrMarkup()}
      <div class="app-head">
        <button class="detail-back" id="savedBackColls" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>Saved</button>
        <span class="app-pill" style="font-size:11px">${openColl.words.length} WORD${openColl.words.length === 1 ? '' : 'S'}</span>
      </div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;gap:12px">
          ${openColl.cover ? `<img class="curr-cover" src="${openColl.cover}" style="width:46px;height:66px" alt="">` : ''}
          <div style="min-width:0">
            <div class="app-eyebrow">SET</div>
            <div class="serif" style="font-size:24px;line-height:1.15;margin-top:2px">${escapeHtml(openColl.name)}</div>
          </div>
        </div>
        <div class="app-btns" style="margin-top:0">
          <button class="app-btn" id="collFcBtn">${ms('style', 'ms-sm')} Flashcards</button>
          <button class="app-btn p" id="collQzBtn">${ms('quiz', 'ms-sm')} Quiz</button>
        </div>
        ${(() => {
          const customMatch = (state.customSets || []).find(s => !s.remoteClassId && s.name === openColl.name)
          return customMatch ? `
            <div class="app-btns" style="margin-top:0">
              <button class="app-btn" id="collEditSetBtn" data-edit-set="${escapeHtml(customMatch.id)}">${ms('edit', 'ms-sm')} Edit Set</button>
              <button class="app-btn" id="collPrintBtn">${ms('print', 'ms-sm')} Print Quiz</button>
            </div>
          ` : ''
        })()}
      </div>
      <div class="app-list">
        ${openColl.words.map(w => {
          const done = state.recalledIds.includes(w.id)
          return `
            <div class="swipe-del-wrap compact" data-swipe-id="${w.id}">
              <div class="swipe-del-bg" data-del-btn="${w.id}">Remove</div>
              <div class="saved-row swipe-del-fg" data-action="open-word" data-id="${w.id}" data-coll="${escapeHtml(openColl.name)}">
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
    `
    pane.querySelector('#savedBackColls').onclick = () => { openSavedCollName = null; renderSavedPane() }
    pane.querySelector('#collFcBtn').onclick = () => openFlashcards(openColl.words.map(x => x.id), openColl.name, 0, 0)
    pane.querySelector('#collQzBtn').onclick = () => openMixedQuiz(openColl.words.map(x => x.id), openColl.name, 0, 0)
    const editSetBtn = pane.querySelector('#collEditSetBtn')
    if (editSetBtn) editSetBtn.onclick = () => openCreateSetModal('', editSetBtn.dataset.editSet)
    const printSetBtn = pane.querySelector('#collPrintBtn')
    if (printSetBtn) printSetBtn.onclick = () => printVocabQuiz(openColl.name, openColl.words)
    pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
      el.onclick = () => {
        if (Date.now() < suppressClickUntil) return
        openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: openColl.words.map(x => x.id) })
      }
    })
    attachSwipeToDelete(pane, id => {
      state.savedIds = state.savedIds.filter(x => x !== id)
      saveState()
      renderAll()
      showToast('Removed from Saved')
    })
    bindCommonHandlers(pane, true)
    return
  }

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand">Saved</div>
      <button class="chip-btn set-label" id="manageSavedBtn">${ms('tune', 'ms-xs')} Manage</button>
    </div>
    <input class="app-input" id="savedSearchInput" placeholder="Search saved..." value="${escapeHtml(savedSearch)}">
    <div style="display:flex;gap:8px">
      <input class="app-input" id="phoneLookupInp" placeholder="Look up any word...">
      <button class="app-btn p" id="phoneLookupBtn" style="flex:none;padding:0 14px">${ms('add', 'ms-sm')} Save</button>
    </div>
    ${savedWords.length ? `<button class="app-btn p" data-action="practice-all" style="width:100%">Practice All (${savedWords.length})</button>` : ''}
    ${groupList.length ? `
      <div style="display:flex;flex-direction:column;gap:9px">
        ${groupList.map(g => `
          <div class="saved-coll-row" data-open-coll="${escapeHtml(g.name)}">
            <div class="saved-coll-left">
              ${g.cover ? `<img class="saved-coll-thumb" src="${g.cover}" alt="">` : ''}
              <div style="min-width:0">
                <div class="saved-coll-name">${escapeHtml(g.name)}</div>
                <div class="app-pos" style="font-size:11px">${g.words.length} word${g.words.length === 1 ? '' : 's'}</div>
              </div>
            </div>
            <div class="saved-coll-pills-wrap">
              <div class="saved-coll-pills">
                ${g.words.slice(0, 6).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
              </div>
              <span class="saved-coll-fade" aria-hidden="true"></span>
            </div>
            <button class="saved-coll-open" data-open-coll="${escapeHtml(g.name)}">Open</button>
          </div>
        `).join('')}
      </div>
    ` : `<div class="app-card" style="text-align:center;color:var(--mute)">No saved words</div>`}
  `

  const pLookBtn = pane.querySelector('#phoneLookupBtn')
  const pLookInp = pane.querySelector('#phoneLookupInp')
  const runPhoneLookup = async () => {
    const raw = (pLookInp?.value || '').trim()
    if (!raw) return
    if (pLookBtn) pLookBtn.disabled = true
    showToast(`Looking up "${raw}"…`)
    const w = await lookupAndSavePersonalWord(raw)
    if (pLookBtn) pLookBtn.disabled = false
    if (w) {
      if (pLookInp) pLookInp.value = ''
      renderAll()
      showToast(`Saved "${w.word}"`)
    }
  }
  if (pLookBtn) pLookBtn.onclick = runPhoneLookup
  if (pLookInp) pLookInp.onkeydown = e => { if (e.key === 'Enter') runPhoneLookup() }

  pane.querySelectorAll('[data-open-coll]').forEach(el => {
    el.onclick = e => {
      e.stopPropagation()
      openSavedCollName = el.dataset.openColl
      renderSavedPane()
    }
  })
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
  const studentClasses = getStudentClasses()
  const openCls = openStudentClassId ? studentClasses.find(c => c.id === openStudentClassId) : null
  const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

  if (openCls) {
    const metaBits = [openCls.teacherName, openCls.period, openCls.room, openCls.subject].filter(Boolean).join(' · ')
    const clsWordIds = openCls.recentWords.map(w => w.id)
    const themeKey = openCls.color || gcThemes[Math.max(0, studentClasses.findIndex(c => c.id === openCls.id)) % gcThemes.length]
    const isArch = (state.archivedClassIds || []).includes(openCls.id)

    pane.innerHTML = `
      ${ptrMarkup()}
      <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:14px">
      <div class="app-head">
        <button class="detail-back" id="stuBackClasses" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>All Classes</button>
        <div class="cls-dots-wrap">
          <button class="cls-dots-btn" data-cls-menu-btn="${escapeHtml(openCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
          <div class="cls-dots-menu" data-cls-menu="${escapeHtml(openCls.id)}">
            <button type="button" class="danger" data-leave-scls="${escapeHtml(openCls.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
          </div>
        </div>
      </div>

      <div class="stu-cls-hero ${escapeHtml(themeKey)}">
        <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${escapeHtml(state.profile.school ? schoolAbbrev(state.profile.school) : 'CLASS')} · ${(openCls.sets || []).length} SET${(openCls.sets || []).length === 1 ? '' : 'S'} · ${openCls.books.length} BOOK${openCls.books.length === 1 ? '' : 'S'}</div>
        <div class="serif" style="font-size:26px;line-height:1.15;color:#fff;margin:3px 0 4px">${escapeHtml(openCls.name)}</div>
        ${metaBits ? `<div style="font-size:12.5px;color:rgba(255,255,255,.88)">${escapeHtml(metaBits)}</div>` : ''}
        ${clsWordIds.length ? `
          <div class="app-btns" style="margin-top:12px">
            <button class="app-btn" id="currFlashcardsBtn" style="background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.32);color:#fff">${ms('style', 'ms-sm')} Flashcards</button>
            <button class="app-btn" id="currQuizBtn" style="background:#fff;border-color:#fff;color:#1e1814">${ms('quiz', 'ms-sm')} Quiz (${clsWordIds.length})</button>
          </div>
        ` : ''}
        <div class="dk-gc-tabs" style="margin-top:12px">
          <button class="${phoneStuClassTab === 'sets' ? 'on' : ''}" data-pcls-tab="sets">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
          <button class="${phoneStuClassTab === 'words' ? 'on' : ''}" data-pcls-tab="words">${ms('spellcheck', 'ms-xs')} Words (${openCls.recentWords.length})</button>
          <button class="${phoneStuClassTab === 'people' ? 'on' : ''}" data-pcls-tab="people">${ms('groups', 'ms-xs')} People (${(openCls.roster || []).length + 1})</button>
        </div>
      </div>

      ${phoneStuClassTab === 'sets' ? `
        ${(() => {
          const allUnits = Array.isArray(openCls.units) ? openCls.units : []
          const activeUnits = allUnits.filter(u => u.active)
          const useCustomUnits = allUnits.length > 0
          const activeIds = new Set(activeUnits.map(u => u.id))
          const autoBookTabs = !useCustomUnits && openCls.books.length > 1
            ? openCls.books.map(b => ({ id: 'bk:' + b.id, name: b.title }))
            : []
          const stuTabs = useCustomUnits ? activeUnits : autoBookTabs
          if (phoneStuUnitTab !== 'all' && !stuTabs.some(t => t.id === phoneStuUnitTab)) phoneStuUnitTab = 'all'
          let visSets = openCls.sets || []
          let visBooks = openCls.books || []
          if (useCustomUnits) {
            visSets = visSets.filter(s => !s.unitId || activeIds.has(s.unitId))
            visBooks = visBooks.filter(b => !b.unitId || activeIds.has(b.unitId))
            if (phoneStuUnitTab !== 'all') {
              visSets = visSets.filter(s => s.unitId === phoneStuUnitTab)
              visBooks = visBooks.filter(b => b.unitId === phoneStuUnitTab)
            }
          } else if (phoneStuUnitTab.startsWith('bk:')) {
            const bid = phoneStuUnitTab.slice(3)
            visBooks = visBooks.filter(b => b.id === bid)
            visSets = []
          }
          return `
            ${stuTabs.length ? `
              <div class="unit-pill-bar">
                <button class="unit-tab ${phoneStuUnitTab === 'all' ? 'on' : ''}" data-pcls-unit="all">All</button>
                ${stuTabs.map(t => `<button class="unit-tab ${phoneStuUnitTab === t.id ? 'on' : ''}" data-pcls-unit="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`).join('')}
              </div>
            ` : ''}
            ${visSets.length ? `
              <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${visSets.length})</div>
              <div style="display:flex;flex-direction:column;gap:9px">
                ${visSets.map(s => `
                  <div class="app-card" style="display:flex;flex-direction:column;gap:10px;padding:14px">
                    <div>
                      <div class="app-eyebrow">TEACHER SET · ${(s.words || []).length} WORD${(s.words || []).length === 1 ? '' : 'S'}</div>
                      <div class="serif" style="font-size:19px;margin-top:2px">${escapeHtml(s.name)}</div>
                      ${s.description ? `<div class="app-pos" style="margin-top:2px">${escapeHtml(s.description)}</div>` : ''}
                    </div>
                    ${(s.words || []).length ? `
                      <div class="dk-syn-chips">
                        ${s.words.slice(0, 6).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                      </div>
                      <div class="app-btns" style="margin-top:0">
                        <button class="app-btn" data-set-fc="${escapeHtml(s.id)}">${ms('style', 'ms-sm')} Flashcards</button>
                        <button class="app-btn p" data-set-qz="${escapeHtml(s.id)}">${ms('quiz', 'ms-sm')} Quiz</button>
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${visBooks.length ? `
              <div class="app-eyebrow" style="color:var(--mute)">Books in ${escapeHtml(openCls.name)} (${visBooks.length})</div>
              <div class="cls-hscroll-row">
                ${visBooks.map(b => `
                  <div class="app-card cls-hbook-card">
                    <div class="curr-book-top">
                      <img class="curr-cover" src="${escapeHtml(BOOKS.getBookCover(b, openCls?.color))}" alt="">
                      <div style="min-width:0;flex:1">
                        <div class="app-eyebrow">${(b.words || []).length} WORDS</div>
                        <div class="app-word" style="font-size:18px;margin:2px 0">${escapeHtml(b.title)}</div>
                        <div class="app-pos">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                        ${b.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600;margin-top:3px">Due ${escapeHtml(formatDueDate(b.dueDate))}</div>` : ''}
                      </div>
                    </div>
                    ${(b.words || []).length ? `
                      <div class="app-btns" style="margin-top:0">
                        <button class="app-btn" data-bk-fc="${b.id}">${ms('style', 'ms-sm')} Flashcards</button>
                        <button class="app-btn p" data-bk-qz="${b.id}">${ms('quiz', 'ms-sm')} Quiz</button>
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${!visSets.length && !visBooks.length ? `<div class="app-card"><div class="app-pos">No sets or books in this section yet.</div></div>` : ''}
          `
        })()}
      ` : phoneStuClassTab === 'words' ? `
        ${openCls.recentWords.length ? `
          <div class="app-list">
            ${openCls.recentWords.map((w, i) => `
              <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(getScheduledSlotLabel(i))}">
                <div style="min-width:0">
                  <div class="w">${escapeHtml(w.word)} <span class="app-pos" style="font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                  <div class="s">${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}${w.source ? ' · ' + escapeHtml(w.source) : ''}</div>
                </div>
                <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            `).join('')}
          </div>
        ` : `<div class="app-card"><div class="app-pos">No vocabulary words posted in this class yet.</div></div>`}
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="app-eyebrow">Teacher</div>
          <div class="app-item" style="cursor:default">
            <div style="min-width:0">
              <div class="w" style="font-size:16px">${escapeHtml(openCls.teacherName || 'Teacher')}</div>
              <div class="s">${escapeHtml(openCls.subject || openCls.name)}</div>
            </div>
            <span class="app-pill" style="font-size:11px">Teacher</span>
          </div>
        </div>
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="app-eyebrow">Classmates (${(openCls.roster || []).length})</div>
          ${(openCls.roster || []).length ? `
            <div class="app-list">
              ${openCls.roster.map(s => `
                <div class="app-item" style="cursor:default">
                  <div style="min-width:0">
                    <div class="w" style="font-size:15.5px">${escapeHtml(s.name || s.email || 'Student')}</div>
                    ${s.email ? `<div class="s">${escapeHtml(s.email)}</div>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No classmates listed on the roster yet.</div>`}
        </div>
      `}
      </div>
    `

    pane.querySelector('#stuBackClasses').onclick = () => { openStudentClassId = null; phoneStuClassTab = 'sets'; renderCurriculumPane() }
    pane.querySelectorAll('[data-pcls-tab]').forEach(btn => {
      btn.onclick = () => { phoneStuClassTab = btn.dataset.pclsTab; renderCurriculumPane() }
    })
    pane.querySelectorAll('[data-pcls-unit]').forEach(btn => {
      btn.onclick = () => { phoneStuUnitTab = btn.dataset.pclsUnit; renderCurriculumPane() }
    })
    pane.querySelectorAll('[data-set-fc]').forEach(btn => {
      btn.onclick = () => {
        const s = (openCls.sets || []).find(x => x.id === btn.dataset.setFc)
        if (s) openFlashcards((s.words || []).map(x => x.id), s.name, 0, 0)
      }
    })
    pane.querySelectorAll('[data-set-qz]').forEach(btn => {
      btn.onclick = () => {
        const s = (openCls.sets || []).find(x => x.id === btn.dataset.setQz)
        if (s) openMixedQuiz((s.words || []).map(x => x.id), s.name, 0, 0)
      }
    })
    pane.querySelectorAll('[data-cls-menu-btn]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        const m = pane.querySelector(`[data-cls-menu="${btn.dataset.clsMenuBtn}"]`)
        pane.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
        if (m) m.classList.toggle('open')
      }
    })
    pane.querySelectorAll('[data-leave-scls]').forEach(btn => {
      btn.onclick = e => { e.stopPropagation(); leaveStudentClassById(btn.dataset.leaveScls) }
    })
    const fcBtn = pane.querySelector('#currFlashcardsBtn')
    if (fcBtn) fcBtn.onclick = () => openFlashcards(clsWordIds, openCls.name, 0, 0)
    const qzBtn = pane.querySelector('#currQuizBtn')
    if (qzBtn) qzBtn.onclick = () => openMixedQuiz(clsWordIds, openCls.name, 0, 0)
    pane.querySelectorAll('[data-bk-fc]').forEach(btn => {
      btn.onclick = () => {
        const bk = openCls.books.find(x => x.id === btn.dataset.bkFc)
        if (bk) openFlashcards((bk.words || []).map(x => x.id), bk.title, 0, 0)
      }
    })
    pane.querySelectorAll('[data-bk-qz]').forEach(btn => {
      btn.onclick = () => {
        const bk = openCls.books.find(x => x.id === btn.dataset.bkQz)
        if (bk) openMixedQuiz((bk.words || []).map(x => x.id), bk.title, 0, 0)
      }
    })
    pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
      el.onclick = () => {
        if (Date.now() < suppressClickUntil) return
        openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: clsWordIds, schedLabel: el.dataset.sched })
      }
    })
    bindCommonHandlers(pane, true)
    return
  }

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand">Classes</div>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="gear-btn" id="phoneRefreshClsBtn" aria-label="Refresh classes" style="width:34px;height:34px">${ms('refresh', 'ms-sm')}</button>
        <div class="app-pill ${state.schoolConnected ? '' : 'red'}">${state.profile.school ? escapeHtml(schoolAbbrev(state.profile.school)) : (studentClasses.length ? `${studentClasses.length} JOINED` : 'JOIN')}</div>
      </div>
    </div>

    ${(state.pendingInvites || []).length ? `
      <div class="app-card trouble-card" style="display:flex;flex-direction:column;gap:10px">
        <div class="app-eyebrow set-label" style="color:var(--red)">${ms('mail', 'ms-xs')} Class Invitations (${state.pendingInvites.length})</div>
        ${state.pendingInvites.map(inv => `
          <div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--line)">
            <div>
              <div class="serif" style="font-size:18px;line-height:1.2">${escapeHtml(inv.name)}</div>
              <div class="app-pos">Invited by ${escapeHtml(inv.teacherName || 'Teacher')}${inv.school ? ' · ' + escapeHtml(inv.school) : ''}</div>
            </div>
            <div class="app-btns" style="margin-top:0">
              <button class="app-btn" data-p-declineinv="${escapeHtml(inv.id)}">Decline</button>
              <button class="app-btn p" data-p-acceptinv="${escapeHtml(inv.id)}">${ms('check', 'ms-sm')} Accept</button>
            </div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    ${studentClasses.length ? `
      <div style="display:flex;flex-direction:column;gap:12px">
        ${studentClasses.map((c, idx) => {
          const metaBits = [c.teacherName, c.period, c.room].filter(Boolean).join(' · ')
          return `
            <div class="dk-gc-card" data-open-scls="${escapeHtml(c.id)}" style="cursor:pointer;overflow:visible">
              <div class="dk-gc-card-head ${escapeHtml(c.color || gcThemes[idx % gcThemes.length])}" style="padding:14px 16px;border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                <div style="min-width:0">
                  <div style="font-size:11px;opacity:.88;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(metaBits || 'Class')}</div>
                  <div class="serif" style="font-size:21px;line-height:1.15;color:#fff;margin-top:2px">${escapeHtml(c.name)}</div>
                </div>
                <div class="cls-dots-wrap">
                  <button class="cls-dots-btn on-dark" data-cls-menu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                  <div class="cls-dots-menu" data-cls-menu="${escapeHtml(c.id)}">
                    <button type="button" class="danger" data-leave-scls="${escapeHtml(c.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
                  </div>
                </div>
              </div>
              <div class="dk-gc-card-body" style="padding:12px 14px">
                <div class="app-pos">${c.books.length} book${c.books.length === 1 ? '' : 's'} · ${c.recentWords.length} word${c.recentWords.length === 1 ? '' : 's'}</div>
                ${c.recentWords.length ? `
                  <div class="dk-syn-chips">
                    ${c.recentWords.slice(0, 4).map(w => `<span class="prof-tag">${escapeHtml(w.word)}</span>`).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          `
        }).join('')}
      </div>
    ` : ''}

    <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
      <div class="app-eyebrow">${state.profile.school ? escapeHtml(state.profile.school) : 'JOIN A CLASS'}</div>
      <div class="serif" style="font-size:20px;line-height:1.2">Enter class join code</div>
      <div class="app-pos" style="line-height:1.45">Sync books, recent words, and assignments directly from your teacher.</div>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="joinClassCodeInp" placeholder="Class code (e.g. A7K9P2)" style="text-transform:uppercase">
        <button class="app-btn p" id="joinClassCodeBtn" style="flex:none;padding:0 16px">Join</button>
      </div>
      ${!state.schoolConnected ? `<button class="app-btn" data-action="find-school" style="width:100%">Find &amp; Connect School</button>` : ''}
    </div>

    ${(() => {
      const pack = Array.isArray(BOOKS?.PUBLIC_DOMAIN_PACK) ? BOOKS.PUBLIC_DOMAIN_PACK.slice(0, 6) : []
      return pack.length ? `
        <div class="app-eyebrow set-label" style="color:var(--mute);margin-top:4px">${ms('local_library', 'ms-xs')} Built-In Classics Library</div>
        <div class="cls-hscroll-row">
          ${pack.map(b => `
            <button class="dk-lib-card" data-phone-libbook="${escapeHtml(b.id)}" style="flex:0 0 215px">
              <img src="${escapeHtml(b.cover)}" alt="" loading="lazy">
              <div style="min-width:0;flex:1">
                <div class="app-eyebrow" style="font-size:10px">${escapeHtml(b.subject || 'Classic')}</div>
                <div class="serif" style="font-size:14.5px;line-height:1.2;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                <div class="app-pos" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author)}</div>
              </div>
            </button>
          `).join('')}
        </div>
      ` : ''
    })()}
  `
  const pRefCls = pane.querySelector('#phoneRefreshClsBtn')
  if (pRefCls) pRefCls.onclick = () => refreshClassesFromRemote()
  pane.querySelectorAll('[data-p-acceptinv]').forEach(btn => {
    btn.onclick = () => acceptClassInvite(btn.dataset.pAcceptinv)
  })
  pane.querySelectorAll('[data-p-declineinv]').forEach(btn => {
    btn.onclick = () => declineClassInvite(btn.dataset.pDeclineinv)
  })
  pane.querySelectorAll('[data-phone-libbook]').forEach(btn => {
    btn.onclick = async () => {
      const book = (BOOKS?.PUBLIC_DOMAIN_PACK || []).find(b => b.id === btn.dataset.phoneLibbook)
      if (!book) return
      const sheet = document.getElementById('sheet')
      const content = document.getElementById('sheetContent')
      const bd = document.getElementById('sheetBackdrop')
      sheet.classList.remove('tall', 'full', 'fullscreen')
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <img src="${escapeHtml(book.cover)}" style="width:38px;height:54px;object-fit:cover;border-radius:7px;border:1px solid var(--line)" alt="">
            <div style="min-width:0">
              <div class="app-eyebrow">${escapeHtml(book.subject || 'CLASSIC')}</div>
              <div class="serif" style="font-size:20px;line-height:1.15">${escapeHtml(book.title)}</div>
            </div>
          </div>
          <button class="sheet-icon-btn" id="pLibClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div id="pLibBody" class="app-pos" style="padding:14px 0;text-align:center">Loading vocabulary from Chapter 1...</div>
      `
      sheet.style.transform = ''
      bd.classList.add('open')
      content.querySelector('#pLibClose').onclick = closeSheet
      try {
        const chapters = await BOOKS.loadBookChapters(book.id)
        const ch = chapters[0]
        const words = ch ? await BOOKS.generateVocabFromText(ch.text, { bookTitle: book.title, chapterLabel: ch.label, limit: 6 }) : []
        const body = content.querySelector('#pLibBody')
        if (!body) return
        if (!words.length) { body.textContent = 'Could not load preview words.'; return }
        body.style.textAlign = 'left'; body.style.padding = '0'
        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;max-height:50dvh;overflow-y:auto">
            ${words.map((w, idx) => `
              <div style="padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid var(--line);display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div><b class="serif" style="font-size:15.5px">${escapeHtml(w.word)}</b> <span class="app-pos">${escapeHtml(w.pos || '')}</span></div>
                  <button class="chip-btn" data-plib-save="${idx}">${ms('bookmark', 'ms-xs')} Save</button>
                </div>
                <div style="font-size:13px;line-height:1.4">${escapeHtml(w.def || '')}</div>
              </div>
            `).join('')}
          </div>
        `
        body.querySelectorAll('[data-plib-save]').forEach(sb => {
          sb.onclick = () => {
            const w = words[Number(sb.dataset.plibSave)]
            if (!w) return
            if (!state.personalWords) state.personalWords = []
            if (!state.personalWords.some(x => x.id === w.id)) state.personalWords.unshift(w)
            if (!state.savedIds.includes(w.id)) state.savedIds.unshift(w.id)
            saveState(); sb.textContent = 'Saved'; sb.disabled = true; renderAll()
            showToast(`Saved "${w.word}"`)
          }
        })
      } catch {
        const body = content.querySelector('#pLibBody')
        if (body) body.textContent = 'Could not load preview words.'
      }
    }
  })
  pane.querySelectorAll('[data-open-scls]').forEach(card => {
    card.onclick = e => {
      if (e.target.closest('.cls-dots-wrap')) return
      openStudentClassId = card.dataset.openScls
      renderCurriculumPane()
    }
  })
  pane.querySelectorAll('[data-cls-menu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = pane.querySelector(`[data-cls-menu="${btn.dataset.clsMenuBtn}"]`)
      pane.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  pane.querySelectorAll('[data-leave-scls]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); leaveStudentClassById(btn.dataset.leaveScls) }
  })
  const joinBtn = pane.querySelector('#joinClassCodeBtn')
  if (joinBtn) joinBtn.onclick = async () => {
    if (state.role === 'teacher') { showToast("Teachers can't join classes as students"); return }
    const code = (pane.querySelector('#joinClassCodeInp')?.value || '').trim().toUpperCase()
    if (!code) { showToast('Enter a class code'); return }
    const alreadyByCode = (state.joinedClasses || []).find(x => String(x.code || '').trim().toUpperCase() === code)
    if (alreadyByCode) { showToast(`You're already in ${alreadyByCode.name || 'this class'}`); return }
    joinBtn.disabled = true
    const { cls, error } = await DB.joinClassByCode(code)
    joinBtn.disabled = false
    if (error || !cls) { showToast(error || 'Class not found'); return }
    if ((state.joinedClassIds || []).includes(cls.id) || (state.joinedClasses || []).some(x => x.id === cls.id)) {
      showToast(`You're already in ${cls.name || 'this class'}`)
      return
    }
    const incomingBooks = (Array.isArray(cls.books_json) ? cls.books_json : []).map(b => ({ ...b, remoteClassId: cls.id }))
    const incomingWords = (Array.isArray(cls.custom_words_json) ? cls.custom_words_json : []).map(w => ({ ...w, remoteClassId: cls.id }))
    const incomingSets = (Array.isArray(cls.sets_json) ? cls.sets_json : []).map(s => ({ ...s, remoteClassId: cls.id, shared: true }))
    const incomingRoster = (Array.isArray(cls.roster_json) ? cls.roster_json : []).filter(r => r && !r.removed)
    const existingIds = new Set(getAssignedBooks().map(b => b.id))
    const merged = [...incomingBooks.filter(b => !existingIds.has(b.id)), ...getAssignedBooks()]
    state.assignedBooks = merged
    if (incomingWords.length) {
      const wIds = new Set(state.customWords.map(w => w.id))
      state.customWords = [...incomingWords.filter(w => !wIds.has(w.id)), ...state.customWords]
    }
    if (incomingSets.length) {
      const otherSets = (state.customSets || []).filter(s => s.remoteClassId !== cls.id)
      state.customSets = [...incomingSets, ...otherSets]
    }
    if (!state.joinedClassIds.includes(cls.id)) state.joinedClassIds = [...state.joinedClassIds, cls.id]
    state.joinedClasses = [...(state.joinedClasses || []).filter(x => x.id !== cls.id), {
      id: cls.id, name: cls.name, code: cls.join_code || code,
      teacherName: cls.teacher_name || incomingBooks[0]?.teacherName || 'Teacher',
      period: cls.period || incomingBooks[0]?.period || '',
      room: cls.room || incomingBooks[0]?.room || '',
      roster: incomingRoster
    }]
    if (cls.school && !state.profile.school) state.profile.school = cls.school
    state.schoolConnected = true
    if (merged[0]) state.activeBookId = merged[0].id
    saveState()
    startRealtimeClassSync()
    renderAll()
    showToast(`Joined ${cls.name} (live sync on)`)
  }
  bindCommonHandlers(pane, true)
}

function renderProfilePane() {
  const pane = document.getElementById('pane-profile')
  const activeRems = state.reminders.filter(r => r.enabled).length
  const chosenInterests = (Array.isArray(state.profile.interests) ? state.profile.interests : [])
    .map(id => (INTEREST_OPTIONS.find(o => o.id === id) || {}).label)
    .filter(Boolean)
  const classBooks = state.schoolConnected ? getAssignedBooks() : []

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand">Profile</div>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="gear-btn" id="editProfileBtn" aria-label="Edit Profile">${ms('edit', 'ms-sm')}</button>
        <button class="gear-btn" id="openSettingsBtn" aria-label="Settings"><span class="ic">${ICONS.gear}</span></button>
      </div>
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

    <div class="prof-stats">
      <div class="prof-stat">${ms('bookmark', 'ms-sm')}<b>${state.savedIds.length}</b><small>Saved</small></div>
      <div class="prof-stat">${ms('verified', 'ms-sm')}<b>${state.recalledIds.length}</b><small>Mastered</small></div>
      <div class="prof-stat">${ms('local_fire_department', 'ms-sm')}<b>${getStreakCount()}d</b><small>Streak</small></div>
    </div>

    <div class="prof-info-card">
      <div class="prof-info-row">
        <span class="k">${ms('account_balance', 'ms-xs')} School</span>
        <span class="v">
          ${state.profile.school ? escapeHtml(state.profile.school) : 'Independent'}
          ${state.profile.school && state.profile.schoolCity ? `<span class="sub">${escapeHtml(state.profile.schoolCity)}</span>` : ''}
        </span>
      </div>
      <div class="prof-info-row" style="border-top:1px solid var(--line);padding-top:10px">
        <span class="k">${ms('school', 'ms-xs')} Level</span>
        <span class="v">${escapeHtml(state.profile.ageGroup || 'Intermediate')}</span>
      </div>
      <button class="app-btn" id="phoneCalibBtn" style="width:100%;margin-top:4px">${ms('speed', 'ms-sm')} 30-Second Level Check</button>
    </div>

    ${classBooks.length ? `
      <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('menu_book', 'ms-xs')} Reading in Class</div>
      <div class="prof-books">
        ${classBooks.map(b => `
          <button class="prof-book-card" data-prof-book="${b.id}">
            ${b.cover ? `<img src="${b.cover}" alt="${escapeHtml(b.title)}">` : ''}
            <span class="bs">${escapeHtml(b.subject)}</span>
            <span class="bt">${escapeHtml(b.title)}</span>
          </button>
        `).join('')}
      </div>
    ` : ''}

    ${chosenInterests.length ? `
      <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('interests', 'ms-xs')} Interests</div>
      <div class="prof-tags">
        ${chosenInterests.map(label => `<span class="prof-tag">${escapeHtml(label)}</span>`).join('')}
      </div>
    ` : ''}
  `

  const pCalBtn = pane.querySelector('#phoneCalibBtn')
  if (pCalBtn) pCalBtn.onclick = () => openLevelCalibrationModal()
  pane.querySelector('#editProfileBtn').onclick = openEditProfileSheet
  pane.querySelector('#openSettingsBtn').onclick = openSettingsSheet
  pane.querySelector('#avatarUploadBtn').onclick = triggerAvatarUpload
  pane.querySelectorAll('[data-prof-book]').forEach(btn => {
    btn.onclick = () => {
      const bid = btn.dataset.profBook
      const classes = getCurriculumClasses()
      for (const c of Object.values(classes)) {
        if (c.bookIds.includes(bid)) { currClass = c.id; break }
      }
      state.activeBookId = bid
      saveState()
      renderCurriculumPane()
      switchTab('curriculum')
    }
  })
  bindCommonHandlers(pane)
}

function getTeacherClasses() {
  if (!Array.isArray(state.teacherClasses)) state.teacherClasses = []
  let patched = false
  for (const c of state.teacherClasses) {
    if (!c.joinCode) { c.joinCode = DB?.makeJoinCode() || 'CLS101'; patched = true }
    if (!Array.isArray(c.syncedWith)) {
      c.syncedWith = []
      delete c.syncGroup
      patched = true
    }
    if (!Array.isArray(c.roster)) { c.roster = []; patched = true }
  }
  if (patched) saveState()
  return state.teacherClasses
}

function deleteTeacherClassById(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return
  const remoteId = DB?.getRemoteClassId ? DB.getRemoteClassId(classId) : classId
  const deadIds = new Set([classId, remoteId].filter(Boolean))

  // Gather every word ID created inside this class (books, custom words, and sets)
  const deadWordIds = new Set()
  const deadBooks = getAssignedBooks().filter(b => deadIds.has(b.classId) || deadIds.has(b.remoteClassId) || b.subject === cls.name)
  for (const b of deadBooks) {
    for (const w of (b.words || [])) if (w?.id) deadWordIds.add(w.id)
  }
  const deadWords = (state.customWords || []).filter(w => deadIds.has(w.classId) || deadIds.has(w.remoteClassId) || w.source === cls.name)
  for (const w of deadWords) if (w?.id) deadWordIds.add(w.id)
  const deadSets = (state.customSets || []).filter(s => deadIds.has(s.classId) || deadIds.has(s.remoteClassId))
  for (const s of deadSets) {
    for (const w of (s.words || [])) if (w?.id) deadWordIds.add(w.id)
  }

  state.teacherClasses = getTeacherClasses()
    .filter(c => !deadIds.has(c.id))
    .map(c => ({ ...c, syncedWith: (c.syncedWith || []).filter(x => !deadIds.has(x)) }))
  state.assignedBooks = getAssignedBooks().filter(b => !deadIds.has(b.classId) && !deadIds.has(b.remoteClassId) && b.subject !== cls.name)
  state.customWords = (state.customWords || []).filter(w => !deadIds.has(w.classId) && !deadIds.has(w.remoteClassId) && w.source !== cls.name)
  state.customSets = (state.customSets || []).filter(s => !deadIds.has(s.classId) && !deadIds.has(s.remoteClassId))

  if (deadWordIds.size) {
    state.savedIds = (state.savedIds || []).filter(id => !deadWordIds.has(id))
    state.recalledIds = (state.recalledIds || []).filter(id => !deadWordIds.has(id))
    if (state.wordProgress && typeof state.wordProgress === 'object') {
      for (const id of deadWordIds) delete state.wordProgress[id]
    }
    if (state.wordNotes && typeof state.wordNotes === 'object') {
      for (const id of deadWordIds) delete state.wordNotes[id]
    }
  }
  if (Array.isArray(tMasteryRows)) {
    tMasteryRows = tMasteryRows.filter(r => !deadIds.has(r.class_id))
  }

  if (deadIds.has(tTargetClassId)) tTargetClassId = state.teacherClasses[0]?.id || ''
  if (deadIds.has(tFilterClassId)) tFilterClassId = 'all'
  if (deadIds.has(openTeacherClassId)) openTeacherClassId = null
  if (deadIds.has(state.activeClass)) state.activeClass = 'all'

  saveState()
  DB?.deleteTeacherClass?.(classId)
  renderAll()
  showToast(`Deleted ${cls.name} and all class data`)
}

function leaveStudentClassById(classId) {
  if (!classId) return
  const cls = getStudentClasses().find(c => c.id === classId)
  const name = cls?.name || 'class'
  state.joinedClassIds = (state.joinedClassIds || []).filter(id => id !== classId)
  state.joinedClasses = (state.joinedClasses || []).filter(c => c.id !== classId)
  state.assignedBooks = getAssignedBooks().filter(b => b.remoteClassId !== classId && b.classId !== classId && b.subject !== cls?.name)
  state.customWords = state.customWords.filter(w => w.remoteClassId !== classId && w.classId !== classId && w.source !== cls?.name)
  state.customSets = (state.customSets || []).filter(s => s.remoteClassId !== classId && s.classId !== classId)
  if (!Array.isArray(state.declinedInviteIds)) state.declinedInviteIds = []
  if (!state.declinedInviteIds.includes(classId)) state.declinedInviteIds.push(classId)
  if (!state.handledInvites || typeof state.handledInvites !== 'object') state.handledInvites = {}
  state.handledInvites[classId] = Date.now()
  if (openStudentClassId === classId) openStudentClassId = null
  saveState()
  DB?.leaveStudentClass?.(classId)
  renderAll()
  showToast(`Left ${name}`)
}

async function addStudentToClassByEmail(classId, rawIdentifier, rawName = '') {
  const input = String(rawIdentifier || '').trim()
  if (!input) { showToast('Enter a student email or @username'); return false }
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return false
  let email = input.includes('@') && input.includes('.') ? input.toLowerCase() : ''
  let foundProfile = null
  if (DB?.lookupStudentByIdentifier) {
    foundProfile = await DB.lookupStudentByIdentifier(input)
    if (foundProfile?.email) email = foundProfile.email.toLowerCase()
  }
  if (!email) {
    showToast(`No Vocabulum account found for "${input}". Try their email address.`)
    return false
  }
  if (!Array.isArray(cls.roster)) cls.roster = []
  const teacherName = cls.teacherName || getDisplayName() || 'Teacher'
  const existing = cls.roster.find(r => String(r.email || '').toLowerCase() === email)
  if (existing) {
    existing.removed = false
    existing.status = 'invited'
    existing.teacherName = teacherName
    existing.invitedAt = Date.now()
    if (rawName.trim()) existing.name = rawName.trim()
    else if (foundProfile?.name) existing.name = foundProfile.name
    if (foundProfile?.username) existing.username = foundProfile.username
    if (foundProfile?.avatar) existing.avatar = foundProfile.avatar
  } else {
    cls.roster.push({
      userId: foundProfile?.userId || ('email-' + Date.now()),
      name: rawName.trim() || foundProfile?.name || email.split('@')[0],
      email,
      username: foundProfile?.username || '',
      avatar: foundProfile?.avatar || '',
      source: 'email',
      status: 'invited',
      teacherName,
      invitedAt: Date.now(),
      removed: false
    })
  }
  saveState()
  syncPublishedTeacherClasses([cls])
  DB?.sendClassInvitePush?.({
    email,
    classId: DB.getRemoteClassId ? DB.getRemoteClassId(cls.id) : cls.id,
    className: cls.name,
    teacherName,
    joinCode: cls.joinCode || ''
  })
  renderAll()
  showToast(`Invitation sent to ${foundProfile?.username ? '@' + foundProfile.username : email} for ${cls.name}`)
  return true
}

function removeStudentFromClass(classId, emailOrId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.roster)) return
  const target = String(emailOrId || '').toLowerCase()
  cls.roster = cls.roster.map(r => {
    const match = String(r.email || '').toLowerCase() === target || String(r.userId || '').toLowerCase() === target
    return match ? { ...r, removed: true } : r
  })
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast('Student removed from class')
}

function recordWordAttempt(w, isCorrect) {
  if (!w) return
  if (!state.wordProgress || typeof state.wordProgress !== 'object') state.wordProgress = {}
  const next = DB.computeNextSrs(state.wordProgress[w.id], isCorrect)
  state.wordProgress[w.id] = next
  bumpStreak()
  saveState()
  // Find associated remoteClassId if word belongs to a joined class
  let remoteClassId = w.remoteClassId || ''
  if (!remoteClassId) {
    const b = getAssignedBooks().find(bk => (bk.words || []).some(x => x.id === w.id))
    if (b?.remoteClassId) remoteClassId = b.remoteClassId
  }
  DB?.syncWordProgress(w, next, remoteClassId)
}

function dropRemoteClassLocally(remoteClassId, toastMsg = '') {
  if (!remoteClassId) return
  state.joinedClassIds = (state.joinedClassIds || []).filter(id => id !== remoteClassId)
  state.joinedClasses = (state.joinedClasses || []).filter(c => c.id !== remoteClassId)
  state.archivedClassIds = (state.archivedClassIds || []).filter(id => id !== remoteClassId)
  state.assignedBooks = getAssignedBooks().filter(b => b.remoteClassId !== remoteClassId)
  state.customWords = state.customWords.filter(w => w.remoteClassId !== remoteClassId)
  state.customSets = (state.customSets || []).filter(s => s.remoteClassId !== remoteClassId)
  if (openStudentClassId === remoteClassId) openStudentClassId = null
  saveState()
  renderAll()
  if (toastMsg) showToast(toastMsg)
}

function startRealtimeClassSync() {
  // Fast real-time listener for critical student removals, class deletions, and live roster changes.
  if (!DB || !Array.isArray(state.joinedClassIds) || !state.joinedClassIds.length) return
  const myEmail = (DB.getUser?.()?.email || '').toLowerCase()
  DB.subscribeToJoinedClasses(state.joinedClassIds, row => {
    const roster = Array.isArray(row.roster_json) ? row.roster_json : []
    if (myEmail && roster.some(r => r && r.removed && String(r.email || '').trim().toLowerCase() === myEmail)) {
      dropRemoteClassLocally(row.id, `Removed from ${row.name}`)
      return
    }
    const target = (state.joinedClasses || []).find(c => c.id === row.id)
    if (target) {
      target.roster = roster.filter(r => r && !r.removed)
      saveState()
      renderAll()
    }
  }, deletedId => {
    dropRemoteClassLocally(deletedId, 'A class was deleted by its teacher')
  }, async changedClassId => {
    const fresh = await DB.fetchClassRoster?.(changedClassId)
    const target = (state.joinedClasses || []).find(c => c.id === changedClassId)
    if (target && Array.isArray(fresh)) {
      target.roster = fresh.filter(r => r && !r.removed)
      saveState()
      renderAll()
    }
  })
}

function startTeacherRosterRealtime() {
  if (!DB?.subscribeToTeacherRosters || state.role !== 'teacher') return
  const remoteIds = getTeacherClasses().map(c => DB.getRemoteClassId?.(c.id)).filter(Boolean)
  if (!remoteIds.length) return
  DB.subscribeToTeacherRosters(remoteIds, () => {
    refreshTeacherRosters()
  })
}

async function refreshTeacherMastery() {
  if (!DB?.getUser()) return
  tMasteryLoading = true
  renderTeacherShell()
  window.VOCABULUM_DESKTOP?.render()
  tMasteryRows = await DB.fetchClassMastery(getTeacherClasses().map(c => c.id))
  tMasteryLoading = false
  renderTeacherShell()
  window.VOCABULUM_DESKTOP?.render()
}

function syncPublishedTeacherClasses(classList) {
  if (!DB?.getUser()) return
  const books = getAssignedBooks()
  const sets = Array.isArray(state.customSets) ? state.customSets : []
  for (const cls of (classList || [])) {
    const clsBooks = books.filter(b => b.classId === cls.id || b.subject === cls.name)
    const clsWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
    const clsSets = sets.filter(s => s.shared && s.classId === cls.id)
    DB.publishTeacherClass(cls, clsBooks, clsWords, state.profile.school || '', clsSets)
  }
}

function deleteCustomSet(setId) {
  const existing = (state.customSets || []).find(s => s.id === setId)
  if (!existing) return
  state.customSets = (state.customSets || []).filter(s => s.id !== setId)
  if (openSavedCollName === existing.name) openSavedCollName = null
  saveState()
  if (existing.shared && existing.classId && state.role === 'teacher') {
    const cls = getTeacherClasses().find(c => c.id === existing.classId)
    if (cls) syncPublishedTeacherClasses([cls])
  }
  renderAll()
  showToast(`Deleted set "${existing.name}"`)
}

function openCreateWordModal(defaultSetId = '', onCreated = null) {
  const CW_DRAFT_KEY = 'vocabulum_create_word_draft_v1'
  const savedCw = (() => { try { return JSON.parse(localStorage.getItem(CW_DRAFT_KEY) || '{}') || {} } catch { return {} } })()
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const editableSets = (state.customSets || []).filter(s => !s.remoteClassId)
  sheet.classList.remove('tall', 'full', 'fullscreen')
  if (typeof onCreated !== 'function') setOpenModalPersist('create-word')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">CREATE</div>
        <div class="serif" style="font-size:24px;line-height:1.15">Add Word</div>
      </div>
      <button class="sheet-icon-btn" id="cwCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div id="cwAlert" style="display:none;padding:10px 12px;border-radius:12px;background:rgba(184,74,54,.12);border:1px solid var(--red);color:var(--red);font-size:13px;line-height:1.4"></div>
    <div class="dk-modal-2col">
      <div class="dk-modal-col">
        <div style="display:flex;gap:8px">
          <input class="app-input" id="cwWordInp" placeholder="Word (e.g. Pragmatic)" style="flex:1">
          <button class="app-btn" id="cwLookupBtn" type="button" style="flex:none;padding:0 14px">${ms('search', 'ms-sm')} Look Up</button>
        </div>
        <input class="app-input" id="cwDefInp" placeholder="Definition (auto-filled if in dictionary, required if not)">
        <input class="app-input" id="cwQuoteInp" placeholder="Example sentence (optional)">
      </div>
      <div class="dk-modal-col">
        <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:8px">
          <input class="app-input" id="cwPosInp" placeholder="Part of speech (n., v., adj.)">
          <input class="app-input" id="cwSynInp" placeholder="Synonyms (comma separated)">
        </div>
        ${editableSets.length ? `
          <div>
            <div class="app-pos" style="margin-bottom:5px">ADD TO SET (OPTIONAL)</div>
            <select class="app-select" id="cwSetSel">
              <option value="">Personal Words</option>
              ${editableSets.map(s => `<option value="${escapeHtml(s.id)}" ${defaultSetId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
        ` : ''}
        <div class="app-btns" style="margin-top:auto">
          <button class="app-btn" id="cwCancelBtn" type="button">Cancel</button>
          <button class="app-btn p" id="cwSaveBtn" type="button">${ms('add_circle', 'ms-sm')} Save Word</button>
        </div>
      </div>
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  const alertEl = content.querySelector('#cwAlert')
  const wordInp = content.querySelector('#cwWordInp')
  const defInp = content.querySelector('#cwDefInp')
  const posInp = content.querySelector('#cwPosInp')
  const synInp = content.querySelector('#cwSynInp')
  const quoteInp = content.querySelector('#cwQuoteInp')
  const lookupBtn = content.querySelector('#cwLookupBtn')
  const saveBtn = content.querySelector('#cwSaveBtn')
  const setSel = content.querySelector('#cwSetSel')
  if (savedCw.word) wordInp.value = savedCw.word
  if (savedCw.def) defInp.value = savedCw.def
  if (savedCw.pos) posInp.value = savedCw.pos
  if (savedCw.syn) synInp.value = savedCw.syn
  if (savedCw.quote) quoteInp.value = savedCw.quote
  if (setSel && savedCw.setId) setSel.value = savedCw.setId
  const saveCwDraft = () => {
    try {
      localStorage.setItem(CW_DRAFT_KEY, JSON.stringify({
        word: wordInp?.value || '',
        def: defInp?.value || '',
        pos: posInp?.value || '',
        syn: synInp?.value || '',
        quote: quoteInp?.value || '',
        setId: setSel?.value || ''
      }))
    } catch {}
  }
  ;[wordInp, defInp, posInp, synInp, quoteInp, setSel].forEach(el => {
    if (!el) return
    el.addEventListener('input', saveCwDraft)
    el.addEventListener('change', saveCwDraft)
  })

  const showWarn = msg => {
    if (!alertEl) return
    alertEl.style.display = msg ? 'block' : 'none'
    alertEl.textContent = msg || ''
    if (msg) {
      alertEl.classList.remove('alert-shake')
      void alertEl.offsetWidth
      alertEl.classList.add('alert-shake')
    }
  }
  setTimeout(() => wordInp?.focus(), 60)

  const dismissModal = () => {
    if (typeof onCreated === 'function') { openRemindersModal(); return }
    closeSheet()
  }
  content.querySelector('#cwCloseBtn').onclick = dismissModal
  content.querySelector('#cwCancelBtn').onclick = dismissModal

  const runLookup = async () => {
    const raw = (wordInp?.value || '').trim()
    if (!raw) { showToast('Enter a word first'); return }
    showWarn('')
    lookupBtn.disabled = true
    lookupBtn.textContent = 'Checking...'
    const info = await BOOKS.lookupWordDetails(raw)
    lookupBtn.disabled = false
    lookupBtn.innerHTML = `${ms('search', 'ms-sm')} Look Up`
    if (info.found && info.def) {
      defInp.value = info.def
      posInp.value = info.pos && info.pos !== 'word' ? info.pos : ''
      synInp.value = Array.isArray(info.synonyms) ? info.synonyms.join(', ') : ''
      defInp.style.borderColor = ''
      saveCwDraft()
      showToast(`Found "${raw}" in dictionary`)
    } else {
      defInp.value = ''
      posInp.value = ''
      synInp.value = ''
      defInp.style.borderColor = 'var(--red)'
      showWarn(`"${raw}" was not found in the dictionary. Enter a definition manually to save it.`)
      defInp.focus()
    }
  }
  lookupBtn.onclick = runLookup

  const runSave = async () => {
    const raw = (wordInp?.value || '').trim()
    if (!raw) { showToast('Enter a word'); return }
    let defIn = (defInp?.value || '').trim()
    let posIn = (posInp?.value || '').trim()
    let synIn = (synInp?.value || '').trim()
    const quoteIn = (quoteInp?.value || '').trim()
    const targetSetId = content.querySelector('#cwSetSel')?.value || ''
    showWarn('')
    saveBtn.disabled = true
    saveBtn.textContent = 'Checking...'
    let info = { found: Boolean(defIn), pos: posIn || 'word', def: defIn, synonyms: [], pron: '' }
    if (!defIn || !synIn) {
      try {
        const looked = await BOOKS.lookupWordDetails(raw)
        if (!defIn && looked.found && looked.def) {
          info.def = looked.def
          info.found = true
        }
        if (!posIn && looked.pos) info.pos = looked.pos
        if (!synIn && Array.isArray(looked.synonyms)) info.synonyms = looked.synonyms
        if (looked.pron) info.pron = looked.pron
      } catch {}
    }
    if (!info.def) {
      saveBtn.disabled = false
      saveBtn.innerHTML = `${ms('add_circle', 'ms-sm')} Save Word`
      defInp.style.borderColor = 'var(--red)'
      const msg = `"${raw}" is not in the dictionary. Add a definition manually before saving.`
      showWarn(msg)
      defInp.focus()
      return
    }
    const parsedSyns = synIn ? synIn.split(',').map(x => x.trim()).filter(Boolean) : (info.synonyms.length ? info.synonyms : [])
    const targetSet = targetSetId ? (state.customSets || []).find(s => s.id === targetSetId) : null
    const wObj = {
      id: 'cw-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos || 'word',
      pron: info.pron || '',
      def: info.def,
      synonyms: parsedSyns,
      source: targetSet ? targetSet.name : 'My Words',
      loc: targetSet ? targetSet.name : 'Personal Word',
      chapter: 'Custom',
      quote: quoteIn,
      schedule: 'SAVED',
      track: 'everyday'
    }
    if (targetSet) {
      targetSet.words = [wObj, ...(targetSet.words || [])]
      if (targetSet.shared && targetSet.classId && state.role === 'teacher') {
        const cls = getTeacherClasses().find(c => c.id === targetSet.classId)
        if (cls) syncPublishedTeacherClasses([cls])
      }
    } else {
      state.personalWords = [wObj, ...(state.personalWords || [])]
    }
    if (!state.savedIds.includes(wObj.id)) state.savedIds = [wObj.id, ...state.savedIds]
    try { localStorage.removeItem(CW_DRAFT_KEY) } catch {}
    saveState()
    if (typeof onCreated === 'function') {
      renderAll()
      showToast(`Created "${wObj.word}" for reminder`)
      onCreated(wObj)
      setTimeout(() => generateWordAudio(wObj.word), 200)
      return
    }
    closeSheet()
    renderAll()
    showToast(targetSet ? `Added "${wObj.word}" to ${targetSet.name}` : `Saved "${wObj.word}"`)
    setTimeout(() => generateWordAudio(wObj.word), 200)
  }
  saveBtn.onclick = runSave
  wordInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runLookup() } }
}

function openCreateSetModal(defaultClassId = '', editSetId = '') {
  const CS_DRAFT_KEY = 'vocabulum_create_set_draft_v1'
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const isTeacher = state.role === 'teacher'
  const tClasses = isTeacher ? getTeacherClasses() : []
  const editingSet = editSetId ? (state.customSets || []).find(s => s.id === editSetId) : null
  sheet.classList.remove('tall', 'full', 'fullscreen')
  if (!editingSet) setOpenModalPersist('create-set')
  const savedCs = !editingSet ? (() => { try { return JSON.parse(localStorage.getItem(CS_DRAFT_KEY) || '{}') || {} } catch { return {} } })() : {}

  let draftName = editingSet ? (editingSet.name || '') : (savedCs.name || '')
  let draftDesc = editingSet ? (editingSet.description || '') : (savedCs.desc || '')
  let draftClassId = editingSet ? (editingSet.classId || '') : (savedCs.classId || (isTeacher ? defaultClassId : ''))
  let draftWords = editingSet
    ? (editingSet.words || []).map(w => ({ word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '', synonyms: Array.isArray(w.synonyms) ? w.synonyms : [], found: true }))
    : (Array.isArray(savedCs.words) ? savedCs.words : [])
  const saveCsDraft = () => {
    if (editingSet) return
    try { localStorage.setItem(CS_DRAFT_KEY, JSON.stringify({ name: draftName, desc: draftDesc, classId: draftClassId, words: draftWords })) } catch {}
  }
  let draftWarn = ''
  let busyMsg = ''

  const renderBuilder = () => {
    saveCsDraft()
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">${editingSet ? 'EDIT STUDY SET' : 'CREATE STUDY SET'}</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${editingSet ? escapeHtml(editingSet.name) : 'New Study Set'}</div>
        </div>
        <button class="sheet-icon-btn" id="csCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>

      ${draftWarn ? `<div class="alert-shake" style="padding:10px 12px;border-radius:12px;background:rgba(184,74,54,.12);border:1px solid var(--red);color:var(--red);font-size:13px;line-height:1.4">${escapeHtml(draftWarn)}</div>` : ''}

      <div class="dk-modal-2col">
        <div class="dk-modal-col">
          <div style="display:flex;gap:8px">
            <input class="app-input" id="csNameInp" placeholder="Set topic or name (e.g. Biology, Finance)" value="${escapeHtml(draftName)}" style="flex:1">
            <button class="app-btn" id="csGenBtn" type="button" ${busyMsg ? 'disabled' : ''} style="flex:none;padding:0 13px">${ms('auto_awesome', 'ms-sm')} ${busyMsg === 'gen' ? 'Generating...' : 'Generate'}</button>
          </div>
          <input class="app-input" id="csDescInp" placeholder="Short description (optional)" value="${escapeHtml(draftDesc)}">

          <div style="display:flex;gap:8px">
            <input class="app-input" id="csAddWordInp" placeholder="Add word(s), comma separated" style="flex:1">
            <button class="app-btn" id="csAddWordBtn" type="button" ${busyMsg ? 'disabled' : ''} style="flex:none;padding:0 14px">${ms('add', 'ms-sm')} ${busyMsg === 'add' ? 'Checking...' : 'Add'}</button>
          </div>

          <details style="border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--inset)">
            <summary style="cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ink)">${ms('content_paste', 'ms-xs')} Paste List (Quizlet / CSV)</summary>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
              <textarea class="app-input" id="csPasteInp" rows="4" placeholder="Paste one per line:&#10;Pragmatic - Dealing with things sensibly&#10;Eloquent	Fluent or persuasive in speaking" style="padding:8px 10px;font-size:12.5px;resize:vertical"></textarea>
              <button class="app-btn" id="csImportPasteBtn" type="button" style="align-self:flex-start;padding:7px 12px;font-size:12.5px">${ms('download', 'ms-xs')} Import Lines</button>
            </div>
          </details>

          ${(() => {
            const curSet = new Set(draftWords.map(w => String(w.word || '').toLowerCase()))
            const availSaved = state.savedIds.map(id => getWordById(id)).filter(w => w && !curSet.has(String(w.word || '').toLowerCase()))
            return availSaved.length ? `
              <div>
                <div class="app-pos" style="margin-bottom:5px">ADD FROM SAVED WORDS</div>
                <select class="app-select" id="csPickSavedSel">
                  <option value="">Pick a saved word to add...</option>
                  ${availSaved.map(w => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.word)} (${escapeHtml(getCollectionName(w))})</option>`).join('')}
                </select>
              </div>
            ` : ''
          })()}

          ${isTeacher && tClasses.length ? `
            <div>
              <div class="app-pos" style="margin-bottom:5px">SHARE WITH CLASS (TEACHER ONLY)</div>
              <select class="app-select" id="csClassSel">
                <option value="" ${!draftClassId ? 'selected' : ''}>Private Set (Only Me)</option>
                ${tClasses.map(c => `<option value="${escapeHtml(c.id)}" ${draftClassId === c.id ? 'selected' : ''}>Share with ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          ` : `
            <div class="app-pos" style="font-size:12px">Private study set. Only teachers can share sets to classes.</div>
          `}

          <div class="app-btns" style="margin-top:4px">
            <button class="app-btn" id="csCancelBtn" type="button">Cancel</button>
            <button class="app-btn p" id="csSaveBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('library_books', 'ms-sm')} ${editingSet ? 'Save Changes' : 'Create Set'}</button>
          </div>
        </div>

        <div class="dk-modal-col">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="app-pos">WORDS IN SET (${draftWords.length})</div>
            ${draftWords.length ? `<button class="chip-btn" id="csClearWordsBtn" type="button">Clear</button>` : ''}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;max-height:min(44dvh, 360px);overflow-y:auto;padding-right:2px">
            ${draftWords.length ? draftWords.map((w, idx) => `
              <div style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid ${!w.def ? 'var(--red)' : 'var(--line)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div style="font-weight:600;font-size:15px">
                    ${escapeHtml(w.word)}
                    <span class="app-pos" style="font-weight:400;margin-left:4px">${escapeHtml(w.pos || 'word')}</span>
                    ${!w.found ? `<span style="font-size:11px;color:var(--red);font-weight:600;margin-left:6px">Not in dictionary</span>` : ''}
                  </div>
                  <button class="sheet-icon-btn" type="button" data-cs-rm="${idx}" style="width:26px;height:26px" aria-label="Remove word"><span class="ic">${ICONS.close}</span></button>
                </div>
                <input class="app-input" data-cs-def="${idx}" value="${escapeHtml(w.def || '')}" placeholder="${!w.found ? 'Not in dictionary - enter definition (required)' : 'Definition'}" style="padding:7px 10px;font-size:13px;${!w.def ? 'border-color:var(--red)' : ''}">
              </div>
            `).join('') : `
              <div class="app-pos" style="padding:16px;text-align:center;border:1px dashed var(--line);border-radius:12px">
                Enter a set name and click <b>Generate</b>, or add words on the left.
              </div>
            `}
          </div>
        </div>
      </div>
    `

    content.querySelector('#csCloseBtn').onclick = closeSheet
    content.querySelector('#csCancelBtn').onclick = closeSheet

    const nameInp = content.querySelector('#csNameInp')
    const descInp = content.querySelector('#csDescInp')
    const addInp = content.querySelector('#csAddWordInp')
    const clsSel = content.querySelector('#csClassSel')

    nameInp.oninput = e => { draftName = e.target.value; saveCsDraft() }
    descInp.oninput = e => { draftDesc = e.target.value; saveCsDraft() }
    if (clsSel) clsSel.onchange = e => { draftClassId = e.target.value; saveCsDraft() }

    content.querySelectorAll('[data-cs-def]').forEach(inp => {
      inp.oninput = e => {
        const i = Number(inp.dataset.csDef)
        if (draftWords[i]) {
          draftWords[i].def = e.target.value
          if (e.target.value.trim()) inp.style.borderColor = ''
          saveCsDraft()
        }
      }
    })
    content.querySelectorAll('[data-cs-rm]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.csRm)
        draftWords.splice(i, 1)
        draftWarn = ''
        renderBuilder()
      }
    })
    const clearBtn = content.querySelector('#csClearWordsBtn')
    if (clearBtn) clearBtn.onclick = () => { draftWords = []; draftWarn = ''; renderBuilder() }

    content.querySelector('#csGenBtn').onclick = async () => {
      const topic = draftName.trim()
      if (!topic) { showToast('Enter a set topic or name first'); nameInp.focus(); return }
      busyMsg = 'gen'
      draftWarn = ''
      renderBuilder()
      const generated = await BOOKS.generateTopicWords(topic, 8)
      busyMsg = ''
      if (!generated.length) {
        draftWarn = `Could not auto-generate dictionary words for "${topic}". Add words manually below.`
      } else {
        const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
        const fresh = generated.filter(g => !existing.has(g.word.toLowerCase()))
        draftWords = [...draftWords, ...fresh]
        if (!draftDesc.trim()) draftDesc = `${draftWords.length} words for ${topic}`
        showToast(`Added ${fresh.length} dictionary words`)
      }
      renderBuilder()
    }

    const runAddWords = async () => {
      const rawText = (addInp?.value || '').trim()
      if (!rawText) return
      const parts = rawText.split(/[,\n]+/).map(s => s.trim()).filter(Boolean)
      if (!parts.length) return
      busyMsg = 'add'
      draftWarn = ''
      renderBuilder()
      const notFound = []
      const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
      for (const rawW of parts) {
        if (existing.has(rawW.toLowerCase())) continue
        existing.add(rawW.toLowerCase())
        const info = await BOOKS.lookupWordDetails(rawW)
        const cap = rawW[0].toUpperCase() + rawW.slice(1)
        if (!info.found) notFound.push(cap)
        draftWords.push({
          word: cap,
          pos: info.pos || 'word',
          pron: info.pron || '',
          def: info.found ? info.def : '',
          synonyms: info.synonyms || [],
          found: info.found
        })
      }
      busyMsg = ''
      if (notFound.length) {
        draftWarn = `Not in dictionary: ${notFound.join(', ')}. Enter a definition manually for ${notFound.length === 1 ? 'this word' : 'these words'} before saving.`
      }
      renderBuilder()
    }
    content.querySelector('#csAddWordBtn').onclick = runAddWords
    addInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runAddWords() } }
    const impPasteBtn = content.querySelector('#csImportPasteBtn')
    if (impPasteBtn) impPasteBtn.onclick = () => {
      const raw = (content.querySelector('#csPasteInp')?.value || '').trim()
      if (!raw) return showToast('Paste word - definition lines first')
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      const existing = new Set(draftWords.map(w => String(w.word || '').toLowerCase()))
      let added = 0
      for (const line of lines) {
        let parts = line.split('\t')
        if (parts.length < 2) parts = line.split(/\s+[-:]\s+/)
        if (parts.length < 2 && line.includes(',')) {
          const idx = line.indexOf(',')
          parts = [line.slice(0, idx), line.slice(idx + 1)]
        }
        const rawW = String(parts[0] || '').replace(/^["']|["']$/g, '').trim()
        const rawD = String(parts.slice(1).join(' - ') || '').replace(/^["']|["']$/g, '').trim()
        if (!rawW || existing.has(rawW.toLowerCase())) continue
        existing.add(rawW.toLowerCase())
        draftWords.push({
          word: rawW[0].toUpperCase() + rawW.slice(1),
          pos: 'word',
          pron: '',
          def: rawD,
          synonyms: [],
          found: Boolean(rawD)
        })
        added++
      }
      if (!added) return showToast('No new words found in pasted text')
      renderBuilder()
      showToast(`Imported ${added} word${added === 1 ? '' : 's'}`)
    }
    const pickSavedSel = content.querySelector('#csPickSavedSel')
    if (pickSavedSel) {
      pickSavedSel.onchange = e => {
        const w = getWordById(e.target.value)
        if (!w) return
        if (!draftWords.some(x => x.word.toLowerCase() === w.word.toLowerCase())) {
          draftWords.push({
            word: w.word,
            pos: w.pos || 'word',
            pron: w.pron || '',
            def: w.def || '',
            synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
            found: true
          })
        }
        renderBuilder()
      }
    }

    content.querySelector('#csSaveBtn').onclick = () => {
      const name = draftName.trim()
      if (!name) { showToast('Enter a name for this set'); nameInp.focus(); return }
      if (!draftWords.length) {
        draftWarn = 'Add at least one word or click Generate.'
        renderBuilder()
        return
      }
      const missing = draftWords.filter(w => !String(w.def || '').trim())
      if (missing.length) {
        draftWarn = `Definition required for: ${missing.map(w => w.word).join(', ')}. Enter a definition manually before saving.`
        renderBuilder()
        return
      }
      const desc = draftDesc.trim()
      const now = Date.now()
      const builtWords = draftWords.map((w, i) => ({
        id: 'set-' + now + '-' + i + '-' + w.word.toLowerCase().replace(/[^a-z0-9]/g, ''),
        word: w.word,
        pos: w.pos || 'word',
        pron: w.pron || '',
        def: w.def.trim(),
        synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
        source: name,
        loc: name,
        chapter: 'Set',
        quote: '',
        schedule: 'SAVED',
        track: 'everyday'
      }))
      if (editingSet) {
        const oldIds = new Set((editingSet.words || []).map(w => w.id))
        editingSet.name = name
        editingSet.description = desc
        editingSet.words = editingSet.classId ? builtWords.map(w => ({ ...w, classId: editingSet.classId })) : builtWords
        editingSet.updatedAt = now
        if (!editingSet.shared) {
          state.savedIds = [...builtWords.map(w => w.id), ...state.savedIds.filter(id => !oldIds.has(id))]
        } else if (editingSet.classId && isTeacher) {
          const cls = getTeacherClasses().find(c => c.id === editingSet.classId)
          if (cls) syncPublishedTeacherClasses([cls])
        }
        if (openSavedCollName) openSavedCollName = name
        saveState()
        closeSheet()
        renderAll()
        showToast(`Updated set "${name}"`)
        return
      }
      if (isTeacher && draftClassId) {
        try { localStorage.removeItem(CS_DRAFT_KEY) } catch {}
        const targets = getSyncedClasses(draftClassId)
        const list = targets.length ? targets : getTeacherClasses().filter(c => c.id === draftClassId)
        for (const cls of list) {
          const setObj = {
            id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
            name,
            description: desc,
            words: builtWords.map(w => ({ ...w, classId: cls.id })),
            classId: cls.id,
            shared: true,
            createdAt: now
          }
          state.customSets = [setObj, ...(state.customSets || [])]
        }
        saveState()
        syncPublishedTeacherClasses(list)
        closeSheet()
        renderAll()
        showToast(`Shared "${name}" (${builtWords.length} words) with ${list.map(c => c.name).join(', ')}`)
      } else {
        try { localStorage.removeItem(CS_DRAFT_KEY) } catch {}
        const setObj = {
          id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
          name,
          description: desc,
          words: builtWords,
          classId: '',
          shared: false,
          createdAt: now
        }
        state.customSets = [setObj, ...(state.customSets || [])]
        for (const w of builtWords) {
          if (!state.savedIds.includes(w.id)) state.savedIds = [w.id, ...state.savedIds]
        }
        saveState()
        closeSheet()
        renderAll()
        showToast(`Created set "${name}" (${builtWords.length} words)`)
      }
    }
  }

  renderBuilder()
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')
  setTimeout(() => content.querySelector('#csNameInp')?.focus(), 60)
}

function getSyncedClasses(classId) {
  const list = getTeacherClasses()
  const base = list.find(c => c.id === classId) || list[0]
  if (!base) return []
  if (!state.districtPlan) return [base]
  const linked = new Set(Array.isArray(base.syncedWith) ? base.syncedWith : [])
  return list.filter(c => c.id === base.id || linked.has(c.id) || (Array.isArray(c.syncedWith) && c.syncedWith.includes(base.id)))
}

function toggleClassSyncLink(idA, idB) {
  if (!idA || !idB || idA === idB) return
  const list = getTeacherClasses()
  const a = list.find(c => c.id === idA)
  const b = list.find(c => c.id === idB)
  if (!a || !b) return
  const aHas = Array.isArray(a.syncedWith) && a.syncedWith.includes(idB)
  if (aHas) {
    a.syncedWith = a.syncedWith.filter(x => x !== idB)
    b.syncedWith = (b.syncedWith || []).filter(x => x !== idA)
  } else {
    a.syncedWith = [...new Set([...(a.syncedWith || []), idB])]
    b.syncedWith = [...new Set([...(b.syncedWith || []), idA])]
  }
  saveState()
}

function openClassSyncSheet(classId) {
  const list = getTeacherClasses()
  const cls = list.find(c => c.id === classId)
  if (!cls) return
  const others = list.filter(c => c.id !== cls.id)
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  const renderSyncBody = () => {
    const linked = new Set(cls.syncedWith || [])
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">${ms('sync', 'ms-xs')} DIRECT BOOK SYNC</div>
          <div class="serif" style="font-size:22px;margin-top:2px">${escapeHtml(cls.name)}</div>
        </div>
        <button class="sheet-icon-btn confirm" id="closeSyncSheetBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
      </div>
      <div class="app-pos" style="line-height:1.45">Select any classes to keep directly synced with <b>${escapeHtml(cls.name)}</b>. Adding or removing a book mirrors across linked classes automatically.</div>
      ${others.length ? `
        <div class="app-list">
          ${others.map(o => {
            const on = linked.has(o.id)
            return `
              <button class="app-item" data-toggle-link="${o.id}" style="text-align:left;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'}">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(o.name)}</div>
                  <div class="s">${escapeHtml([o.period, o.room, o.subject].filter(Boolean).join(' · ') || 'Class')}</div>
                </div>
                <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
              </button>
            `
          }).join('')}
        </div>
      ` : `<div class="app-card" style="color:var(--mute)">Create another class first to link books between classes.</div>`}
    `
    content.querySelector('#closeSyncSheetBtn').onclick = () => { closeSheet(); renderAll() }
    content.querySelectorAll('[data-toggle-link]').forEach(btn => {
      btn.onclick = () => {
        toggleClassSyncLink(cls.id, btn.dataset.toggleLink)
        renderSyncBody()
        renderAll()
      }
    })
  }
  renderSyncBody()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function openAddClassWizard() {
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')
  const CLS_DRAFT_KEY = 'vocabulum_create_cls_draft_v1'
  const savedCls = (() => { try { return JSON.parse(localStorage.getItem(CLS_DRAFT_KEY) || '{}') || {} } catch { return {} } })()
  setOpenModalPersist('create-class')

  let step = Number.isInteger(savedCls.step) ? Math.max(0, Math.min(2, savedCls.step)) : 0
  const CLASS_COLORS = [
    { id: 'terracotta', label: 'Mesa Red', hex: '#b84a36' },
    { id: 'forest', label: 'Forest', hex: '#2f6b4f' },
    { id: 'amber', label: 'Gold', hex: '#9c6b1f' },
    { id: 'navy', label: 'Navy', hex: '#2a4c73' },
    { id: 'plum', label: 'Plum', hex: '#872b59' },
    { id: 'teal', label: 'Deep Teal', hex: '#1f6870' },
    { id: 'indigo', label: 'Indigo', hex: '#3c3f87' },
    { id: 'crimson', label: 'Crimson', hex: '#8f2430' },
    { id: 'espresso', label: 'Espresso', hex: '#5c4033' },
    { id: 'charcoal', label: 'Charcoal', hex: '#3a3d42' }
  ]
  const PRESET_SUBJS = TEACHER_SUBJECTS.slice(0, 7)
  const draft = {
    name: '', subject: PRESET_SUBJS[0] || 'English / ELA', isOther: false, customSubject: '', icon: '', iconQ: '', period: '', room: '', color: 'terracotta', linkedIds: [],
    ...(savedCls.draft && typeof savedCls.draft === 'object' ? savedCls.draft : {})
  }
  const saveClsDraft = () => {
    try { localStorage.setItem(CLS_DRAFT_KEY, JSON.stringify({ step, draft })) } catch {}
  }
  const existing = getTeacherClasses()

  const renderWiz = () => {
    saveClsDraft()
    const total = 3
    let panel = ''
    if (step === 0) {
      panel = `
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
          <div>
            <div class="serif" style="font-size:24px;line-height:1.15">Create a Classroom</div>
            <div class="app-pos" style="margin-top:2px">Give your class a name, banner color, and subject.</div>
          </div>
          ${state.districtPlan ? `
            <button type="button" class="chip-btn" id="wizGcImportBtn" style="padding:7px 12px">${ms('download', 'ms-xs')} Import from Google Classroom</button>
          ` : ''}
        </div>
        <div class="dk-modal-2col" style="margin-top:2px">
          <div class="dk-modal-col">
            <div>
              <div class="app-pos" style="margin-bottom:5px">CLASS NAME</div>
              <input class="app-input" id="wizClsName" placeholder="e.g. Honors ELA 11" value="${escapeHtml(draft.name)}" style="font-size:15px;padding:10px 13px">
            </div>
            <div>
              <div class="app-pos" style="margin-bottom:6px">BANNER &amp; ACCENT COLOR</div>
              <div class="cls-color-row">
                ${CLASS_COLORS.map(c => `
                  <button type="button" class="cls-color-swatch ${draft.color === c.id ? 'on' : ''}" data-wiz-color="${c.id}">
                    <span class="cls-color-dot" style="background:${c.hex}"></span>
                    <span>${c.label}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
          <div class="dk-modal-col">
            <div>
              <div class="app-pos" style="margin-bottom:6px">SUBJECT</div>
              <div class="interest-grid" style="grid-template-columns:repeat(2,1fr)">
                ${PRESET_SUBJS.map(s => `
                  <button type="button" class="interest-box ${!draft.isOther && draft.subject === s ? 'on' : ''}" data-wiz-subj="${escapeHtml(s)}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(s)}</button>
                `).join('')}
                <button type="button" class="interest-box ${draft.isOther ? 'on' : ''}" data-wiz-subj="__other__" style="padding:9px 8px;font-size:12.5px">Other</button>
              </div>
            </div>
            ${draft.isOther ? `
              <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
                <div class="name-row">
                  <input class="app-input" id="wizCustomSubj" placeholder="Subject name (e.g. Drama)" value="${escapeHtml(draft.customSubject)}">
                  <input class="app-input" id="wizIconQ" placeholder="Search icon (e.g. space, sports)" value="${escapeHtml(draft.iconQ)}">
                </div>
                <div class="cls-icon-pick-grid" id="wizIconGrid">
                  ${searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6).map(ic => `
                    <button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-wiz-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `
    } else if (step === 1) {
      panel = `
        <div class="serif" style="font-size:26px;line-height:1.15">When &amp; where does it meet?</div>
        <div class="app-pos">Optional details shown on your classroom banner for students.</div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <div>
            <div class="app-pos" style="margin-bottom:5px">PERIOD / SECTION</div>
            <input class="app-input" id="wizClsPer" placeholder="e.g. Period 3" value="${escapeHtml(draft.period)}">
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:5px">ROOM NUMBER</div>
            <input class="app-input" id="wizClsRoom" placeholder="e.g. Room 204" value="${escapeHtml(draft.room || state.profile.room || '')}">
          </div>
        </div>
      `
    } else {
      panel = `
        <div class="serif" style="font-size:26px;line-height:1.15">Sync books with another class?</div>
        ${state.districtPlan ? `
          <div class="app-pos">Select any existing classes to directly share books &amp; assignments with <b>${escapeHtml(draft.name || 'this class')}</b>.</div>
          ${existing.length ? `
            <div class="app-list" style="max-height:220px;overflow-y:auto">
              ${existing.map(c => {
                const on = draft.linkedIds.includes(c.id)
                return `
                  <button class="app-item" data-wiz-link="${c.id}" style="text-align:left;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'}">
                    <div>
                      <div class="w" style="font-size:15.5px">${escapeHtml(c.name)}</div>
                      <div class="s">${escapeHtml([c.period, c.room, c.subject].filter(Boolean).join(' · ') || 'Class')}</div>
                    </div>
                    <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
                  </button>
                `
              }).join('')}
            </div>
          ` : `<div class="app-pos">You can link classes anytime once you have more than one class.</div>`}
        ` : `
          <div class="district-lock-pill" style="margin:6px 0">${ms('lock', 'ms-xs')} Direct multi-class book syncing is part of the District Plan.</div>
          <div class="app-pos">You're all set to create <b>${escapeHtml(draft.name || 'your class')}</b> on the Free Teacher Plan.</div>
        `}
      `
    }

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="display:flex;gap:6px;align-items:center">
          ${Array.from({ length: total }, (_, i) => `<span class="onboard-dot ${i === step ? 'on' : ''}" style="width:${i === step ? '20px' : '7px'}"></span>`).join('')}
        </div>
        <button class="sheet-icon-btn" id="wizCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;padding:4px 0;overflow-y:auto;max-height:calc(82vh - 135px)">${panel}</div>
      <div class="app-btns" style="margin-top:4px">
        <button class="app-btn" id="wizBackBtn" style="${step === 0 ? 'visibility:hidden' : ''}">Back</button>
        <button class="app-btn p" id="wizNextBtn">${step === 2 ? 'Create Class' : (step === 1 && !draft.period && !draft.room ? 'Skip →' : 'Next →')}</button>
      </div>
    `

    content.querySelector('#wizCloseBtn').onclick = closeSheet
    const wizGcBtn = content.querySelector('#wizGcImportBtn')
    if (wizGcBtn) wizGcBtn.onclick = () => { closeSheet(); openGoogleClassroomImportModal() }
    const nInp = content.querySelector('#wizClsName')
    if (nInp) {
      nInp.focus()
      nInp.oninput = e => { draft.name = e.target.value; saveClsDraft() }
      nInp.onkeydown = e => { if (e.key === 'Enter') content.querySelector('#wizNextBtn').click() }
    }
    content.querySelectorAll('[data-wiz-subj]').forEach(b => {
      b.onclick = () => {
        if (b.dataset.wizSubj === '__other__') {
          draft.isOther = true
          if (!draft.icon) draft.icon = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 1)[0]?.id || 'school'
        } else {
          draft.isOther = false
          draft.subject = b.dataset.wizSubj
          draft.icon = ''
        }
        renderWiz()
      }
    })
    const wCs = content.querySelector('#wizCustomSubj')
    if (wCs) wCs.oninput = e => { draft.customSubject = e.target.value; saveClsDraft() }
    const wIq = content.querySelector('#wizIconQ')
    if (wIq) wIq.oninput = e => {
      draft.iconQ = e.target.value; saveClsDraft()
      const grid = content.querySelector('#wizIconGrid')
      if (grid) {
        const hits = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6)
        grid.innerHTML = hits.map(ic => `<button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-wiz-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>`).join('')
        grid.querySelectorAll('[data-wiz-icon]').forEach(ib => {
          ib.onclick = () => { draft.icon = ib.dataset.wizIcon; saveClsDraft(); grid.querySelectorAll('[data-wiz-icon]').forEach(x => x.classList.toggle('on', x.dataset.wizIcon === draft.icon)) }
        })
      }
    }
    content.querySelectorAll('[data-wiz-icon]').forEach(ib => {
      ib.onclick = () => {
        draft.icon = ib.dataset.wizIcon
        saveClsDraft()
        content.querySelectorAll('[data-wiz-icon]').forEach(x => x.classList.toggle('on', x.dataset.wizIcon === draft.icon))
      }
    })
    content.querySelectorAll('[data-wiz-color]').forEach(b => {
      b.onclick = () => { draft.color = b.dataset.wizColor; renderWiz() }
    })
    const pInp = content.querySelector('#wizClsPer')
    if (pInp) pInp.oninput = e => { draft.period = e.target.value; saveClsDraft() }
    const rInp = content.querySelector('#wizClsRoom')
    if (rInp) rInp.oninput = e => { draft.room = e.target.value; saveClsDraft() }
    content.querySelectorAll('[data-wiz-link]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.wizLink
        draft.linkedIds = draft.linkedIds.includes(id) ? draft.linkedIds.filter(x => x !== id) : [...draft.linkedIds, id]
        renderWiz()
      }
    })
    content.querySelector('#wizBackBtn').onclick = () => { if (step > 0) { step--; renderWiz() } }
    content.querySelector('#wizNextBtn').onclick = () => {
      if (step === 0) {
        if (!draft.name.trim()) { showToast('Enter a class name first'); return }
        step = 1; renderWiz(); return
      }
      if (step === 1) { step = 2; renderWiz(); return }
      const newId = 'cls-' + Date.now()
      const newCls = {
        id: newId,
        name: draft.name.trim(),
        period: draft.period.trim(),
        room: (draft.room || state.profile.room || '').trim(),
        subject: draft.isOther ? (draft.customSubject.trim() || 'Other') : draft.subject,
        icon: draft.isOther ? (draft.icon || '') : '',
        color: draft.color || 'terracotta',
        teacherName: getDisplayName(),
        joinCode: DB?.makeJoinCode() || 'CLS101',
        units: [{ id: 'unit-general', name: 'General', active: true }],
        syncedWith: state.districtPlan ? [...draft.linkedIds] : []
      }
      const nextList = [...getTeacherClasses(), newCls]
      if (state.districtPlan && draft.linkedIds.length) {
        for (const c of nextList) {
          if (draft.linkedIds.includes(c.id)) {
            c.syncedWith = [...new Set([...(c.syncedWith || []), newId])]
          }
        }
      }
      state.teacherClasses = nextList
      try { localStorage.removeItem(CLS_DRAFT_KEY) } catch {}
      saveState()
      syncPublishedTeacherClasses([newCls])
      closeSheet()
      renderAll()
      showToast(`Created ${newCls.name}`)
    }
  }

  renderWiz()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function openEditClassModal(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  const CLASS_COLORS = [
    { id: 'terracotta', label: 'Mesa Red', hex: '#b84a36' },
    { id: 'forest', label: 'Forest', hex: '#2f6b4f' },
    { id: 'amber', label: 'Gold', hex: '#9c6b1f' },
    { id: 'navy', label: 'Navy', hex: '#2a4c73' },
    { id: 'plum', label: 'Plum', hex: '#872b59' },
    { id: 'teal', label: 'Deep Teal', hex: '#1f6870' },
    { id: 'indigo', label: 'Indigo', hex: '#3c3f87' },
    { id: 'crimson', label: 'Crimson', hex: '#8f2430' },
    { id: 'espresso', label: 'Espresso', hex: '#5c4033' },
    { id: 'charcoal', label: 'Charcoal', hex: '#3a3d42' }
  ]
  const PRESET_SUBJS = TEACHER_SUBJECTS.slice(0, 7)
  const initIsOther = Boolean(cls.icon || (cls.subject && !PRESET_SUBJS.includes(cls.subject)))
  const draft = {
    name: cls.name || '',
    subject: initIsOther ? 'Other' : (cls.subject || 'English / ELA'),
    isOther: initIsOther,
    customSubject: initIsOther ? (cls.subject || '') : '',
    icon: cls.icon || '',
    iconQ: '',
    period: cls.period || '',
    room: cls.room || '',
    color: cls.color || 'terracotta',
    highlightWordsInQuotes: cls.highlightWordsInQuotes !== false
  }

  const renderEdit = () => {
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">EDIT CLASSROOM</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(cls.name)}</div>
        </div>
        <button class="sheet-icon-btn" id="ecCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="dk-modal-2col">
        <div class="dk-modal-col">
          <div>
            <div class="app-pos" style="margin-bottom:5px">CLASS NAME</div>
            <input class="app-input" id="ecNameInp" value="${escapeHtml(draft.name)}" placeholder="Class name">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div>
              <div class="app-pos" style="margin-bottom:5px">PERIOD / SECTION</div>
              <input class="app-input" id="ecPerInp" value="${escapeHtml(draft.period)}" placeholder="e.g. Period 3">
            </div>
            <div>
              <div class="app-pos" style="margin-bottom:5px">ROOM</div>
              <input class="app-input" id="ecRoomInp" value="${escapeHtml(draft.room)}" placeholder="e.g. Room 204">
            </div>
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:6px">BANNER &amp; ACCENT COLOR</div>
            <div class="cls-color-row">
              ${CLASS_COLORS.map(c => `
                <button type="button" class="cls-color-swatch ${draft.color === c.id ? 'on' : ''}" data-ec-color="${c.id}">
                  <span class="cls-color-dot" style="background:${c.hex}"></span>
                  <span>${c.label}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="dk-modal-col">
          <div>
            <div class="app-pos" style="margin-bottom:6px">SUBJECT</div>
            <div class="interest-grid" style="grid-template-columns:repeat(2,1fr)">
              ${PRESET_SUBJS.map(s => `
                <button type="button" class="interest-box ${!draft.isOther && draft.subject === s ? 'on' : ''}" data-ec-subj="${escapeHtml(s)}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(s)}</button>
              `).join('')}
              <button type="button" class="interest-box ${draft.isOther ? 'on' : ''}" data-ec-subj="__other__" style="padding:9px 8px;font-size:12.5px">Other</button>
            </div>
          </div>
          ${draft.isOther ? `
            <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
              <div class="name-row">
                <input class="app-input" id="ecCustomSubj" placeholder="Subject name (e.g. Drama)" value="${escapeHtml(draft.customSubject)}">
                <input class="app-input" id="ecIconQ" placeholder="Search icon (e.g. theater, music)" value="${escapeHtml(draft.iconQ)}">
              </div>
              <div class="cls-icon-pick-grid" id="ecIconGrid">
                ${searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6).map(ic => `
                  <button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-ec-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
            <div>
              <div style="font-weight:600;font-size:13px">Highlight Word in Examples</div>
              <div class="app-pos" style="font-size:11.5px">Highlight vocabulary words inside quotes &amp; examples</div>
            </div>
            <button type="button" class="sq-toggle ${draft.highlightWordsInQuotes ? 'on' : ''}" id="ecHlToggle" aria-label="Toggle word highlight in examples"></button>
          </div>
          <div class="app-btns" style="margin-top:auto">
            <button type="button" class="app-btn" id="ecCancelBtn">Cancel</button>
            <button type="button" class="app-btn p" id="ecSaveBtn">${ms('check', 'ms-sm')} Save Class</button>
          </div>
        </div>
      </div>
    `
    content.querySelector('#ecCloseBtn').onclick = closeSheet
    content.querySelector('#ecCancelBtn').onclick = closeSheet
    const nInp = content.querySelector('#ecNameInp')
    if (nInp) nInp.oninput = e => { draft.name = e.target.value }
    const pInp = content.querySelector('#ecPerInp')
    if (pInp) pInp.oninput = e => { draft.period = e.target.value }
    const rInp = content.querySelector('#ecRoomInp')
    if (rInp) rInp.oninput = e => { draft.room = e.target.value }
    content.querySelectorAll('[data-ec-color]').forEach(b => {
      b.onclick = () => { draft.color = b.dataset.ecColor; renderEdit() }
    })
    content.querySelectorAll('[data-ec-subj]').forEach(b => {
      b.onclick = () => {
        if (b.dataset.ecSubj === '__other__') {
          draft.isOther = true
          if (!draft.icon) draft.icon = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 1)[0]?.id || 'school'
        } else {
          draft.isOther = false
          draft.subject = b.dataset.ecSubj
          draft.icon = ''
        }
        renderEdit()
      }
    })
    const ecCs = content.querySelector('#ecCustomSubj')
    if (ecCs) ecCs.oninput = e => { draft.customSubject = e.target.value }
    const ecIq = content.querySelector('#ecIconQ')
    if (ecIq) ecIq.oninput = e => {
      draft.iconQ = e.target.value
      const grid = content.querySelector('#ecIconGrid')
      if (grid) {
        const hits = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6)
        grid.innerHTML = hits.map(ic => `<button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-ec-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>`).join('')
        grid.querySelectorAll('[data-ec-icon]').forEach(ib => {
          ib.onclick = () => { draft.icon = ib.dataset.ecIcon; grid.querySelectorAll('[data-ec-icon]').forEach(x => x.classList.toggle('on', x.dataset.ecIcon === draft.icon)) }
        })
      }
    }
    content.querySelectorAll('[data-ec-icon]').forEach(ib => {
      ib.onclick = () => {
        draft.icon = ib.dataset.ecIcon
        content.querySelectorAll('[data-ec-icon]').forEach(x => x.classList.toggle('on', x.dataset.ecIcon === draft.icon))
      }
    })
    const hlTog = content.querySelector('#ecHlToggle')
    if (hlTog) hlTog.onclick = () => { draft.highlightWordsInQuotes = !draft.highlightWordsInQuotes; renderEdit() }
    content.querySelector('#ecSaveBtn').onclick = () => {
      if (!draft.name.trim()) { showToast('Class name cannot be empty'); return }
      const oldName = cls.name
      cls.name = draft.name.trim()
      cls.period = draft.period.trim()
      cls.room = draft.room.trim()
      cls.subject = draft.isOther ? (draft.customSubject.trim() || 'Other') : draft.subject
      cls.icon = draft.isOther ? (draft.icon || '') : ''
      cls.color = draft.color || 'terracotta'
      cls.highlightWordsInQuotes = draft.highlightWordsInQuotes
      for (const b of getAssignedBooks()) {
        if (b.classId === cls.id) {
          b.highlightWordsInQuotes = cls.highlightWordsInQuotes
          b.classIcon = cls.icon || ''
        }
      }
      if (oldName !== cls.name) {
        for (const b of getAssignedBooks()) {
          if (b.classId === cls.id) b.subject = cls.name
        }
      }
      saveState()
      syncPublishedTeacherClasses([cls])
      closeSheet()
      renderAll()
      showToast(`Saved ${cls.name}`)
    }
  }

  renderEdit()
  sheet.style.transform = ''
  bd.classList.add('open')
}

/* ---------- Google Classroom API Integration (District Plan) ---------- */
async function openGoogleClassroomImportModal() {
  if (!GC || !DB) return
  const token = DB.getGoogleToken?.()
  if (!token) {
    showToast('Connecting to Google Classroom…')
    const res = await DB.connectGoogleClassroom()
    if (res?.error) showToast(res.error)
    return
  }

  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Google Classroom</div>
      <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="app-pos" style="padding:18px 0;text-align:center">Loading your active Google Classroom courses…</div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')
  content.querySelector('#gcCloseBtn').onclick = closeSheet

  const res = await GC.fetchTeacherCourses(token)
  if (res.needsAuth) {
    DB.clearGoogleToken?.()
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="serif" style="font-size:22px">Connect Google Classroom</div>
        <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="app-pos" style="line-height:1.45">${escapeHtml(res.error || 'Grant Google Classroom permissions to import classes and student rosters.')}</div>
      <button class="app-btn p" id="gcReconnectBtn" style="width:100%">${ms('download', 'ms-sm')} Connect Google Classroom</button>
    `
    content.querySelector('#gcCloseBtn').onclick = closeSheet
    content.querySelector('#gcReconnectBtn').onclick = () => DB.connectGoogleClassroom()
    return
  }
  if (res.error) {
    showToast(res.error)
    closeSheet()
    return
  }

  // Automatic Teacher Verification!
  state.gcTeacherVerified = Boolean(res.verified)
  saveState()

  const courses = res.courses || []
  const existingGcIds = new Set(getTeacherClasses().map(c => c.gcCourseId).filter(Boolean))
  const selectedIds = new Set(courses.map(c => c.id))

  const renderCourses = () => {
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow" style="color:var(--green)">${res.verified ? 'VERIFIED TEACHER · GOOGLE CLASSROOM' : 'GOOGLE CLASSROOM'}</div>
          <div class="serif" style="font-size:22px;margin-top:2px">Import Classes</div>
        </div>
        <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      ${courses.length ? `
        <div class="app-pos">Select courses to import with their student rosters into Vocabulum.</div>
        <div class="app-list" style="max-height:280px;overflow-y:auto">
          ${courses.map(c => {
            const on = selectedIds.has(c.id)
            const imported = existingGcIds.has(c.id)
            return `
              <button class="app-item" data-gc-pick="${c.id}" style="text-align:left;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'}">
                <div style="min-width:0">
                  <div class="w" style="font-size:15.5px">${escapeHtml(c.name)} ${imported ? '<span class="app-pill" style="font-size:10px;padding:2px 6px">Imported</span>' : ''}</div>
                  <div class="s">${escapeHtml([c.section, c.room, c.enrollmentCode ? `Code ${c.enrollmentCode}` : ''].filter(Boolean).join(' · ') || 'Active Course')}</div>
                </div>
                <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
              </button>
            `
          }).join('')}
        </div>
        <button class="app-btn p" id="gcImportNowBtn" style="width:100%" ${!selectedIds.size ? 'disabled' : ''}>${ms('download', 'ms-sm')} Import ${selectedIds.size} Class${selectedIds.size === 1 ? '' : 'es'} &amp; Rosters</button>
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="serif" style="font-size:18px">No active teacher courses found</div>
          <div class="app-pos">Create a class at <b>classroom.google.com</b> with this Google account, then click Refresh below.</div>
          <button class="app-btn p" id="gcRetryBtn" style="width:100%">Refresh Courses</button>
        </div>
      `}
    `
    content.querySelector('#gcCloseBtn').onclick = closeSheet
    const retry = content.querySelector('#gcRetryBtn')
    if (retry) retry.onclick = openGoogleClassroomImportModal
    content.querySelectorAll('[data-gc-pick]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.gcPick
        if (selectedIds.has(id)) selectedIds.delete(id)
        else selectedIds.add(id)
        renderCourses()
      }
    })
    const impBtn = content.querySelector('#gcImportNowBtn')
    if (impBtn) impBtn.onclick = async () => {
      impBtn.disabled = true
      impBtn.textContent = 'Importing classes & rosters…'
      const picked = courses.filter(c => selectedIds.has(c.id))
      const curList = [...getTeacherClasses()]
      let totalStudents = 0

      for (const course of picked) {
        const rosterRes = await GC.fetchCourseRoster(token, course.id)
        const roster = rosterRes.ok ? rosterRes.students : []
        totalStudents += roster.length
        const existingIdx = curList.findIndex(x => x.gcCourseId === course.id)
        if (existingIdx >= 0) {
          curList[existingIdx] = {
            ...curList[existingIdx],
            name: course.name,
            period: course.section || curList[existingIdx].period || '',
            room: course.room || curList[existingIdx].room || '',
            roster,
            gcSyncedAt: Date.now()
          }
        } else {
          curList.push({
            id: 'gc-' + course.id,
            gcCourseId: course.id,
            gcLink: course.alternateLink || '',
            name: course.name,
            period: course.section || '',
            room: course.room || '',
            subject: course.subject || 'English / ELA',
            teacherName: getDisplayName(),
            joinCode: (course.enrollmentCode || DB?.makeJoinCode() || 'CLS101').toUpperCase(),
            syncedWith: [],
            roster,
            gcSyncedAt: Date.now()
          })
        }
      }
      state.teacherClasses = curList
      saveState()
      syncPublishedTeacherClasses(curList.filter(c => picked.some(p => p.id === c.gcCourseId)))
      closeSheet()
      renderAll()
      showToast(`Imported ${picked.length} class${picked.length === 1 ? '' : 'es'} (${totalStudents} student${totalStudents === 1 ? '' : 's'})`)
    }
  }
  renderCourses()
}

async function resyncGoogleClassroomRoster(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return
  const token = DB?.getGoogleToken?.()
  if (!token) {
    showToast('Reconnect Google Classroom first')
    DB?.connectGoogleClassroom?.()
    return
  }
  showToast(`Syncing roster for ${cls.name}…`)
  const res = await GC.fetchCourseRoster(token, cls.gcCourseId)
  if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
  if (res.error) { showToast(res.error); return }
  const incoming = Array.isArray(res.students) ? res.students : []
  if (!Array.isArray(cls.roster)) cls.roster = []
  const teacherName = cls.teacherName || getDisplayName() || 'Teacher'
  let added = 0
  for (const s of incoming) {
    const email = String(s.email || '').trim().toLowerCase()
    const uid = String(s.userId || '')
    const exists = cls.roster.some(r =>
      (email && String(r.email || '').trim().toLowerCase() === email) ||
      (uid && String(r.userId || '') === uid)
    )
    if (!exists) {
      cls.roster.push({
        ...s,
        email,
        source: 'google_classroom',
        status: 'invited',
        teacherName,
        invitedAt: Date.now(),
        removed: false
      })
      added++
      if (email) {
        DB?.sendClassInvitePush?.({
          email,
          classId: DB.getRemoteClassId ? DB.getRemoteClassId(cls.id) : cls.id,
          className: cls.name,
          teacherName,
          joinCode: cls.joinCode || ''
        })
      }
    }
  }
  cls.gcSyncedAt = Date.now()
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  const activeCount = cls.roster.filter(r => !r.removed).length
  showToast(added ? `Added ${added} new student${added === 1 ? '' : 's'} (${activeCount} total)` : `Roster up to date (${activeCount} student${activeCount === 1 ? '' : 's'})`)
}

async function postBookToGoogleClassroom(cls, book) {
  if (!cls?.gcCourseId || !book) return null
  const token = DB?.getGoogleToken?.()
  if (!token) return null
  const wordList = (book.words || []).map(w => w.word).slice(0, 8).join(', ')
  const res = await GC.postAssignment(token, cls.gcCourseId, {
    title: `Vocabulum: ${book.title} (${book.chapters || 'Vocabulary'})`,
    description: `Study ${(book.words || []).length} assigned words (${wordList}) in Vocabulum and complete the Recall Quiz.`,
    maxPoints: 100,
    dueDate: book.dueDate || '',
    linkUrl: 'https://v.demopendium.org/app/classes'
  })
  if (res.ok && res.courseWork?.id) {
    book.gcCourseWorkId = res.courseWork.id
    book.gcLink = res.courseWork.alternateLink || ''
    saveState()
    return res.courseWork
  }
  return null
}

async function passbackClassGradesToGoogleClassroom(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return showToast('Class is not linked to Google Classroom')
  const token = DB?.getGoogleToken?.()
  if (!token) { DB?.connectGoogleClassroom?.(); return }
  const clsBooks = getAssignedBooks().filter(b => (b.classId === cls.id || b.subject === cls.name) && b.gcCourseWorkId)
  if (!clsBooks.length) return showToast('Post a book assignment to Google Classroom first')
  const latestBook = clsBooks[0]
  const roster = Array.isArray(cls.roster) ? cls.roster : []
  if (!roster.length) return showToast('Sync Roster first so student IDs are matched')

  // Compute gradebook score from class mastery rows (or 100% if mastered)
  const avgPct = tMasteryRows.length
    ? Math.round(tMasteryRows.reduce((a, r) => a + (r.masteryPct || 0), 0) / tMasteryRows.length)
    : 100
  const gradeMap = {}
  for (const stu of roster) {
    gradeMap[stu.userId] = avgPct
  }
  showToast('Sending grades to Google Classroom…')
  const res = await GC.passbackGrades(token, cls.gcCourseId, latestBook.gcCourseWorkId, gradeMap, 100)
  if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
  if (res.error) return showToast(res.error)
  showToast(`Passed back ${res.updated} grade${res.updated === 1 ? '' : 's'} to Google Classroom`)
}

function switchRoleWithReload(nextRole) {
  returnToSettings = false
  closeSheet()
  closeOverlay()
  const overlay = document.getElementById('roleReloadOverlay')
  const label = nextRole === 'teacher' ? 'Switching to Teacher UI…' : 'Switching to Student UI…'
  overlay.innerHTML = `
    <img src="${getAppIconUrl(192)}" alt="Vocabulum">
    <svg class="rr-spin" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="3.5" r="2.1" opacity="1"/>
      <circle cx="18" cy="6" r="2" opacity="0.86"/>
      <circle cx="20.5" cy="12" r="1.9" opacity="0.72"/>
      <circle cx="18" cy="18" r="1.8" opacity="0.58"/>
      <circle cx="12" cy="20.5" r="1.7" opacity="0.44"/>
      <circle cx="6" cy="18" r="1.6" opacity="0.32"/>
      <circle cx="3.5" cy="12" r="1.5" opacity="0.22"/>
      <circle cx="6" cy="6" r="1.4" opacity="0.14"/>
    </svg>
    <div class="rr-label">${label}</div>
  `
  overlay.classList.add('open')
  setTimeout(() => {
    state.role = nextRole
    if (nextRole === 'teacher') teacherTab = 'classes'
    saveState()
    renderAll()
    setTimeout(() => overlay.classList.remove('open'), 260)
  }, 560)
}

function renderTeacherShell() {
  const shell = document.getElementById('teacherShell')
  if (!shell) return
  const isTeacher = state.role === 'teacher'
  shell.classList.toggle('active', isTeacher)
  if (!isTeacher) return

  const tClasses = getTeacherClasses()
  if (!tTargetClassId || !tClasses.some(c => c.id === tTargetClassId)) {
    tTargetClassId = tClasses[0]?.id || ''
  }
  const targetCls = tClasses.find(c => c.id === tTargetClassId) || tClasses[0]
  const syncedTargets = targetCls ? getSyncedClasses(targetCls.id) : []
  const syncedPeers = syncedTargets.filter(c => c.id !== targetCls?.id)

  const books = getAssignedBooks()
  const visibleBooks = tFilterClassId === 'all'
    ? books
    : books.filter(b => b.classId === tFilterClassId || b.subject === tClasses.find(c => c.id === tFilterClassId)?.name)
  const displayResults = [...BOOKS.searchBooks(tBookQuery), ...(tBookQuery.trim().length >= 2 ? tExtBooks : [])]
  const syncGroups = ['', 'Group 1', 'Group 2', 'Group 3']

  const renderReaderHtml = () => {
    const paras = tBookParagraphs.slice(0, 18)
    if (!paras.length) return '<div class="app-pos">No paragraphs in this chapter.</div>'
    return paras.map(p => {
      const tokens = p.text.split(/(\b[A-Za-z]{4,}\b)/g)
      const body = tokens.map(tok => {
        if (!/^[A-Za-z]{4,}$/.test(tok)) return escapeHtml(tok)
        const low = tok.toLowerCase()
        const isPicked = tReaderPicked.has(low)
        const isRec = tReaderRecSet.has(low)
        const cls = isPicked ? 'rw-tok rw-picked' : (isRec ? 'rw-tok rw-rec' : 'rw-tok')
        return `<span class="${cls}" data-rword="${low}">${escapeHtml(tok)}</span>`
      }).join('')
      return `<p class="cr-para"><span class="cr-pnum">¶${p.index}</span>${body}</p>`
    }).join('')
  }

  let bodyHtml = ''
  if (teacherTab === 'classes') {
    const openTCls = openTeacherClassId ? tClasses.find(c => c.id === openTeacherClassId) : null
    const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

    if (openTCls) {
      const clsBooks = books.filter(b => b.classId === openTCls.id || b.subject === openTCls.name)
      const clsSets = (state.customSets || []).filter(s => s.shared && s.classId === openTCls.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      const clsWords = [
        ...clsSets.flatMap(s => s.words || []),
        ...state.customWords.filter(w => w.classId === openTCls.id || w.source === openTCls.name),
        ...clsBooks.flatMap(b => b.words || [])
      ]
      const peers = getSyncedClasses(openTCls.id).filter(c => c.id !== openTCls.id)
      const themeKey = openTCls.color || gcThemes[Math.max(0, tClasses.findIndex(c => c.id === openTCls.id)) % gcThemes.length]
      const metaBits = [openTCls.teacherName || getDisplayName(), openTCls.period, openTCls.room, openTCls.subject].filter(Boolean).join(' · ')
      const activeRoster = (openTCls.roster || []).filter(r => !r.removed)

      bodyHtml = `
        <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:14px">
          <div class="app-head">
            <button class="detail-back" id="tBackClassesBtn" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>All Classes</button>
            <div style="display:flex;align-items:center;gap:8px">
              <span class="app-pill mono" style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px">${escapeHtml(openTCls.joinCode || '')}${openTCls.joinLocked ? ms('lock', 'ms-xs') : ''}</span>
              <div class="cls-dots-wrap">
                <button class="cls-dots-btn" data-tcls-menu-btn="${escapeHtml(openTCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                <div class="cls-dots-menu" data-tcls-menu="${escapeHtml(openTCls.id)}">
                  <button type="button" data-t-copyinv="${escapeHtml(openTCls.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                  <button type="button" data-t-regencode="${escapeHtml(openTCls.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                  <button type="button" data-t-editcls="${escapeHtml(openTCls.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                  <button type="button" class="danger" data-t-delcls="${escapeHtml(openTCls.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                </div>
              </div>
            </div>
          </div>

          <div class="stu-cls-hero ${escapeHtml(themeKey)}">
            <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${openTCls.gcCourseId ? `GOOGLE CLASSROOM · ${activeRoster.length} STUDENTS` : escapeHtml(state.profile.school ? schoolAbbrev(state.profile.school) : 'CLASSROOM')} · ${clsSets.length} SET${clsSets.length === 1 ? '' : 'S'} · ${clsBooks.length} BOOK${clsBooks.length === 1 ? '' : 'S'}</div>
            <div class="serif" style="font-size:26px;line-height:1.15;color:#fff;margin:3px 0 4px">${escapeHtml(openTCls.name)}</div>
            ${metaBits ? `<div style="font-size:12.5px;color:rgba(255,255,255,.88)">${escapeHtml(metaBits)}</div>` : ''}
            <div class="app-btns" style="margin-top:12px">
              ${clsWords.length ? `<button class="app-btn" id="tMobSmartboardBtn" style="background:rgba(255,255,255,.24);border-color:rgba(255,255,255,.45);color:#fff;font-size:13px;font-weight:700">${ms('cast', 'ms-xs')} Smartboard</button>` : ''}
              <button class="app-btn" id="tMobToggleLockBtn" style="${openTCls.joinLocked ? 'background:#fff;color:#8a3122;border-color:#fff' : 'background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.32);color:#fff'};font-size:13px;font-weight:700">${ms(openTCls.joinLocked ? 'lock' : 'lock_open', 'ms-xs')} ${openTCls.joinLocked ? 'Join Locked' : 'Lock Join'}</button>
            </div>
            ${state.districtPlan ? `
              <div class="app-btns" style="margin-top:12px">
                <button class="app-btn" data-open-sync="${openTCls.id}" style="background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.32);color:#fff;font-size:13px">${ms('sync', 'ms-xs')} ${peers.length ? `Synced (${peers.length})` : 'Sync Books'}</button>
              </div>
            ` : ''}
            ${openTCls.gcCourseId ? `
              <div class="app-btns" style="margin-top:8px">
                <button class="app-btn" id="tMobileGcResync" style="background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.3);color:#fff;font-size:12.5px">${ms('group_add', 'ms-xs')} Sync Roster</button>
                <button class="app-btn" id="tMobileGcPassback" style="background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.3);color:#fff;font-size:12.5px">${ms('publish', 'ms-xs')} Passback Grades</button>
              </div>
            ` : ''}
            <div class="dk-gc-tabs" style="margin-top:12px">
              <button class="${mobTeacherClsTab === 'sets' ? 'on' : ''}" data-tcls-tab="sets">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
              <button class="${mobTeacherClsTab === 'words' ? 'on' : ''}" data-tcls-tab="words">${ms('spellcheck', 'ms-xs')} Words (${clsWords.length})</button>
              <button class="${mobTeacherClsTab === 'students' ? 'on' : ''}" data-tcls-tab="students">${ms('groups', 'ms-xs')} Students (${activeRoster.length})</button>
            </div>
          </div>

          ${mobTeacherClsTab === 'sets' ? `
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${clsSets.length})</div>
              <button class="chip-btn on" id="tOpenClsCreateSet">+ Share Set</button>
            </div>
            ${clsSets.length ? `
              <div style="display:flex;flex-direction:column;gap:9px">
                ${clsSets.map(s => `
                  <div class="app-card" style="display:flex;flex-direction:column;gap:8px;padding:13px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                      <div style="min-width:0">
                        <div class="app-eyebrow">SHARED SET · ${(s.words || []).length} WORDS</div>
                        <div class="serif" style="font-size:18px;margin-top:2px">${escapeHtml(s.name)}</div>
                      </div>
                      <div style="display:flex;gap:5px;flex:none">
                        <button class="chip-btn" data-mob-editset="${escapeHtml(s.id)}">Edit</button>
                        <button class="chip-btn" data-mob-delset="${escapeHtml(s.id)}" style="color:var(--red)">Delete</button>
                      </div>
                    </div>
                    ${(s.words || []).length ? `<div class="dk-syn-chips">${s.words.slice(0, 5).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}</div>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card"><div class="app-pos">No study sets shared with ${escapeHtml(openTCls.name)} yet.</div></div>`}

            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow" style="color:var(--mute)">Books (${clsBooks.length})</div>
              <button class="chip-btn on" id="tOpenClsAddBook">+ Assign Book</button>
            </div>
            ${clsBooks.length ? `
              <div class="cls-hscroll-row">
                ${clsBooks.map(b => `
                  <div class="app-card cls-hbook-card">
                    <div class="curr-book-top">
                      <img class="curr-cover" src="${escapeHtml(BOOKS.getBookCover(b, openCls?.color))}" alt="">
                      <div style="min-width:0;flex:1">
                        <div class="app-eyebrow">${(b.words || []).length} WORDS</div>
                        <div class="app-word" style="font-size:18px;margin:2px 0">${escapeHtml(b.title)}</div>
                        <div class="app-pos">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                        ${b.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600;margin-top:3px">Due ${escapeHtml(formatDueDate(b.dueDate))}</div>` : ''}
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card"><div class="app-pos">No books assigned to ${escapeHtml(openTCls.name)} yet.</div></div>`}
          ` : mobTeacherClsTab === 'words' ? `
            ${clsWords.length ? `
              <div class="app-list">
                ${clsWords.map(w => `
                  <div class="app-item" style="cursor:default">
                    <div style="min-width:0">
                      <div class="w" style="font-size:16px">${escapeHtml(w.word)} <span class="app-pos" style="font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                      <div class="s">${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}${w.source ? ' · ' + escapeHtml(w.source) : ''}</div>
                    </div>
                    <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card"><div class="app-pos">No words added to ${escapeHtml(openTCls.name)} yet.</div></div>`}
          ` : `
            <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
              <div class="app-eyebrow">Invite Student by Email or @Username</div>
              <div style="display:flex;gap:8px">
                <input class="app-input" id="tMobAddStuEmail" placeholder="Email or @username">
                <button class="app-btn p" id="tMobAddStuBtn" style="flex:none;padding:0 14px">Invite</button>
              </div>
              ${activeRoster.length ? activeRoster.map(s => `
                <div class="about-row">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden">
                    <div class="avatar-btn ${s.avatar ? 'has-photo' : ''}" style="width:30px;height:30px;flex:none;cursor:default">
                      ${s.avatar ? `<img src="${escapeHtml(s.avatar)}" alt="">` : `<span class="ic" style="height:13px;opacity:.55">${ICONS.prof}</span>`}
                    </div>
                    <span style="min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${escapeHtml(s.name || s.email)}</b> ${s.username ? `<small style="color:var(--mute)">@${escapeHtml(s.username)}</small>` : ''}</span>
                  </div>
                  <button class="chip-btn" data-mob-rmstu="${escapeHtml(s.email || s.userId)}" style="color:var(--red);flex:none">Remove</button>
                </div>
              `).join('') : `<div class="app-pos">No students on roster yet. Invite by email or @username, or share the invite link.</div>`}
            </div>
          `}
        </div>
      `
    } else {
      bodyHtml = `
        <div class="app-head">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${getSealLogoUrl(192)}" alt="" class="app-brand-seal" style="width:32px;height:32px">
            <div>
              ${state.profile.school ? `<div class="app-eyebrow">${escapeHtml(state.profile.school)}</div>` : ''}
              <div class="app-brand" style="font-size:25px;line-height:1.1">Classes</div>
            </div>
          </div>
          <button class="gear-btn" id="tOpenSettingsBtn" aria-label="Settings"><span class="ic">${ICONS.gear}</span></button>
        </div>
        <div class="app-btns" style="margin-top:0">
          <button class="app-btn p" id="tOpenAddClassWiz">${ms('add_circle', 'ms-sm')} Add Class</button>
          ${state.districtPlan ? `<button class="app-btn" id="tGcImportBtn">${ms('download', 'ms-sm')} Google Classroom</button>` : ''}
        </div>
        <div class="app-eyebrow set-label" style="color:var(--mute)">${ms(state.districtPlan ? 'sync' : 'groups', 'ms-xs')} Your Classes (${tClasses.length})</div>
        ${tClasses.length ? `
          <div style="display:flex;flex-direction:column;gap:12px" id="tClassesList">
            ${tClasses.map((c, idx) => {
              const cBooks = books.filter(b => b.classId === c.id || b.subject === c.name).length
              const cSets = (state.customSets || []).filter(s => s.shared && s.classId === c.id).length
              const peers = getSyncedClasses(c.id).length - 1
              const theme = c.color || gcThemes[idx % gcThemes.length]
              const metaBits = [c.period, c.room, c.subject].filter(Boolean).join(' · ')
              return `
                <div class="dk-gc-card" data-open-tcls="${escapeHtml(c.id)}" style="cursor:pointer;overflow:visible">
                  <div class="dk-gc-card-head ${escapeHtml(theme)}" style="padding:14px 16px;border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                    <div style="min-width:0">
                      <div style="font-size:11px;opacity:.88;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(metaBits || 'Classroom')}</div>
                      <div class="serif" style="font-size:21px;line-height:1.15;color:#fff;margin-top:2px">${escapeHtml(c.name)}</div>
                    </div>
                    <div class="cls-dots-wrap">
                      <button class="cls-dots-btn on-dark" data-tcls-menu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                      <div class="cls-dots-menu" data-tcls-menu="${escapeHtml(c.id)}">
                        <button type="button" data-t-copyinv="${escapeHtml(c.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                        <button type="button" data-t-regencode="${escapeHtml(c.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                        <button type="button" data-t-editcls="${escapeHtml(c.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                        <button type="button" class="danger" data-t-delcls="${escapeHtml(c.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                      </div>
                    </div>
                  </div>
                  <div class="dk-gc-card-body" style="padding:12px 14px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                      <div class="app-pos">${cSets} set${cSets === 1 ? '' : 's'} · ${cBooks} book${cBooks === 1 ? '' : 's'} · Code <b class="mono">${escapeHtml(c.joinCode || '')}</b>${c.joinLocked ? ` ${ms('lock', 'ms-xs')}` : ''}</div>
                      ${state.districtPlan && peers > 0 ? `<span class="chip-btn on" style="font-size:11px;padding:3px 8px">Synced (${peers})</span>` : ''}
                    </div>
                  </div>
                </div>
              `
            }).join('')}
          </div>
        ` : `<div class="app-card" style="text-align:center;color:var(--mute);padding:24px">No classes yet. Tap <b>Add Class</b> above to create your first classroom.</div>`}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
          <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('insights', 'ms-xs')} Class Mastery Analytics</div>
          <div style="display:flex;gap:6px">
            ${tMasteryRows.length ? `<button class="chip-btn" id="tExportCsvBtn">CSV</button>` : ''}
            <button class="chip-btn" id="tRefreshMasteryBtn">${tMasteryLoading ? 'Loading…' : 'Refresh'}</button>
          </div>
        </div>
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          ${!isLoggedIn() ? `<div class="app-pos">Sign in via Settings to view live student mastery across your classes.</div>`
            : tMasteryRows.length ? tMasteryRows.slice(0, 6).map(r => `
              <div class="about-row">
                <span><b>${escapeHtml(r.word)}</b> <small style="color:var(--mute)">(${r.attempts} tries)</small></span>
                <span class="mono" style="color:${r.masteryPct >= 70 ? 'var(--green)' : 'var(--red)'}">${r.masteryPct}% mastered</span>
              </div>
            `).join('')
            : `<div class="app-pos">Signed in &amp; connected. No student quiz attempts recorded yet. Tap Refresh once students practice.</div>`}
        </div>
      `
    }
  } else if (teacherTab === 'books') {
    const dedupMap = new Map()
    for (const b of visibleBooks) {
      const k = `${String(b.title || '').trim().toLowerCase()}|${String(b.author || '').trim().toLowerCase()}`
      if (!dedupMap.has(k)) {
        dedupMap.set(k, { ...b, allIds: [b.id], subjects: [b.subject || 'Class'] })
      } else {
        const g = dedupMap.get(k)
        g.allIds.push(b.id)
        if (b.subject && !g.subjects.includes(b.subject)) g.subjects.push(b.subject)
      }
    }
    const dedupBooks = [...dedupMap.values()]
    const sharedSets = (state.customSets || []).filter(s => s.shared && (tFilterClassId === 'all' || s.classId === tFilterClassId))
    bodyHtml = `
      <div class="app-head">
        <div class="app-brand" style="font-size:26px">Books &amp; Sets</div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="class-wrap" style="padding:5px 10px 5px 12px;font-size:12.5px">
            <span>${tFilterClassId === 'all' ? 'All Classes' : escapeHtml(tClasses.find(c => c.id === tFilterClassId)?.name || 'Class')}</span>
            <span class="ic class-chev">${ICONS.chevDown}</span>
            <select class="class-select-native" id="tFilterClassSel" aria-label="Filter class">
              <option value="all" ${tFilterClassId === 'all' ? 'selected' : ''}>All Classes</option>
              ${tClasses.map(c => `<option value="${c.id}" ${tFilterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <button class="app-btn p" id="tMobCreateSetBtn" style="width:100%">${ms('library_books', 'ms-sm')} Create &amp; Share Study Set</button>
      ${sharedSets.length ? `
        <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('library_books', 'ms-xs')} Shared Sets (${sharedSets.length})</div>
        <div class="app-list">
          ${sharedSets.map(s => `
            <div class="app-item" style="cursor:default">
              <div style="min-width:0">
                <div class="w" style="font-size:16px">${escapeHtml(s.name)}</div>
                <div class="s">${(s.words || []).length} word${(s.words || []).length === 1 ? '' : 's'}</div>
              </div>
              <div style="display:flex;gap:6px">
                <button class="chip-btn" data-mob-editset="${escapeHtml(s.id)}">Edit</button>
                <button class="chip-btn" data-mob-delset="${escapeHtml(s.id)}" style="color:var(--red)">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${dedupBooks.length ? `
        <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('auto_stories', 'ms-xs')} Assigned Books (${dedupBooks.length}) · swipe to delete</div>
        <div class="app-list" id="tAssignedBooksList">
          ${dedupBooks.map(b => `
            <div class="swipe-del-wrap" data-swipe-id="${b.id}">
              <div class="swipe-del-bg" data-del-btn="${b.id}">Delete</div>
              <div class="book-pick-row swipe-del-fg" style="cursor:default">
                <img src="${escapeHtml(BOOKS.getBookCover(b, (tClasses.find(c => c.id === b.classId) || {}).color))}" alt="">
                <div style="flex:1;min-width:0">
                  <div class="app-eyebrow">${escapeHtml(b.subjects.join(', '))} · ${(b.words || []).length} words${b.syncKey ? ' · SYNCED' : ''}</div>
                  <div class="w" style="font-size:16px;font-weight:600;margin-top:1px">${escapeHtml(b.title)}</div>
                  <div class="s" style="font-size:12px;color:var(--mute)">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px;text-align:center;padding:24px 18px">
          <div class="serif" style="font-size:22px">No books assigned yet</div>
          <div class="app-pos" style="line-height:1.45">Pick a book, choose a chapter and paragraph, and auto-generate vocabulary for your classes.</div>
          <button class="app-btn p" id="tEmptyAddBtn" style="width:100%;margin-top:4px">${ms('add_circle', 'ms-sm')} Add a Book</button>
        </div>
      `}
    `
  } else if (teacherTab === 'add') {
    bodyHtml = `
      <div class="app-head">
        <div>
          <div class="app-eyebrow">BOOK &amp; PARAGRAPH PICKER</div>
          <div class="app-brand" style="font-size:26px">Add Book</div>
        </div>
      </div>
      ${tSelectedBook ? `
        <button class="detail-back" id="tBackSearchBtn"><span class="ic">${ICONS.chevLeft}</span>All Books</button>
        <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;gap:12px;align-items:center">
            <img src="${escapeHtml(BOOKS.getBookCover(tSelectedBook, targetCls?.color))}" style="width:48px;height:68px;object-fit:cover;border-radius:8px;border:1px solid var(--line)" alt="">
            <div style="min-width:0">
              <div class="app-eyebrow">${tSelectedBook.hasFullText ? 'FULL-TEXT CLASSIC' : escapeHtml(tSelectedBook.sourceType || 'BOOK')}</div>
              <div class="serif" style="font-size:19px;line-height:1.2">${escapeHtml(tSelectedBook.title)}</div>
              <div class="app-pos">${escapeHtml(tSelectedBook.author || '')}</div>
            </div>
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:5px">ASSIGN TO CLASS</div>
            <select class="app-select" id="tTargetClassSel">
              ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
            </select>
            ${syncedPeers.length ? `<div class="app-pos set-label" style="margin-top:5px;color:var(--red)">${ms('sync', 'ms-xs')} Also syncs to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}
          </div>
          ${state.districtPlan ? `
            <div>
              <div class="app-pos" style="margin-bottom:5px">CHAPTER (${tBookChapters.length} available)</div>
              <select class="app-select" id="tChapterSel">
                ${tBookChapters.map((c, idx) => `<option value="${idx}" ${idx === tSelectedChapterIdx ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="app-seg">
              <button class="${tBookMode === 'paragraphs' ? 'on' : ''}" data-tbmode="paragraphs">${ms('format_list_numbered', 'ms-xs')}Paragraphs</button>
              <button class="${tBookMode === 'reader' ? 'on' : ''}" data-tbmode="reader">${ms('auto_stories', 'ms-xs')}Read Chapter</button>
            </div>
            ${tBookMode === 'paragraphs' ? `
              <div>
                <div class="app-pos" style="margin-bottom:5px">PARAGRAPH (${tBookParagraphs.length} in chapter)</div>
                <select class="app-select" id="tParaSel">
                  <option value="-1" ${tSelectedParaIdx === -1 ? 'selected' : ''}>All of ${escapeHtml(tBookChapters[tSelectedChapterIdx]?.label || 'Chapter')}</option>
                  ${tBookParagraphs.map((p, idx) => `<option value="${idx}" ${idx === tSelectedParaIdx ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
                </select>
              </div>
              <button class="app-btn p" id="tGenVocabBtn" style="width:100%" ${tGenerating ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} ${tGenerating ? 'Generating Vocab…' : 'Auto-Generate Vocab'}</button>
            ` : `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div class="app-pos" style="font-size:11.5px">Highlighted = recommended · Tap any word</div>
                ${tReaderPicked.size ? `<button class="chip-btn" id="tClearPickedBtn">Clear (${tReaderPicked.size})</button>` : ''}
              </div>
              <div class="chapter-reader" id="tChapterReader">${renderReaderHtml()}</div>
              <button class="app-btn p" id="tUseReaderWordsBtn" style="width:100%" ${tGenerating || !tReaderPicked.size ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} ${tGenerating ? 'Looking Up Words…' : `Use Tapped Words (${tReaderPicked.size})`}</button>
            `}
            <details style="border-top:1px solid var(--line);padding-top:10px">
              <summary class="app-pos" style="cursor:pointer;color:var(--mute)">Paste passage manually ▾</summary>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
                <textarea class="app-textarea" id="tPassageInp" placeholder="Optional: paste a passage to extract words..."></textarea>
                <button class="app-btn" id="tGenPassageBtn" style="width:100%" ${tGenerating ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} Extract from Passage</button>
              </div>
            </details>
          ` : `
            <div class="district-lock-pill">${ms('lock', 'ms-xs')} Full-text chapters are on the District Plan. Add words &amp; quotes manually for free:</div>
            <input class="app-input" id="tFreeWordInp" placeholder="Word (e.g. Supercilious)">
            <input class="app-input" id="tFreeChInp" placeholder="Chapter / Page (e.g. Ch. 1 · p. 7)">
            <textarea class="app-textarea" id="tFreeQuoteInp" placeholder="Book quote containing this word (optional)..." style="min-height:66px"></textarea>
            <button class="app-btn p" id="tFreeAddWordBtn" style="width:100%" ${tGenerating ? 'disabled' : ''}>${ms('add_circle', 'ms-sm')} ${tGenerating ? 'Looking Up…' : 'Add Word & Quote to Book'}</button>
          `}
        </div>
        ${tGeneratedWords.length ? `
          <div class="app-eyebrow" style="color:var(--mute)">Words Ready (${tSelectedWordIds.size}/${tGeneratedWords.length} selected)</div>
          <div class="app-list">
            ${tGeneratedWords.map(w => {
              const on = tSelectedWordIds.has(w.id)
              return `
                <div class="gen-word-row">
                  <button class="gen-word-chk ${on ? 'on' : ''}" data-gchk="${w.id}" aria-label="Toggle word">${on ? ms('check', 'ms-xs') : ''}</button>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;align-items:baseline;gap:6px">
                      <span class="serif" style="font-size:17px">${escapeHtml(w.word)}</span>
                      <span class="app-pos">${escapeHtml(w.pos)}</span>
                    </div>
                    <div style="font-size:12.5px;line-height:1.35;margin-top:2px">${escapeHtml(w.def)}</div>
                    <div class="app-pos" style="margin-top:3px">Synonyms: ${escapeHtml((w.synonyms || []).join(', '))}</div>
                    ${w.quote ? `<div class="app-pos" style="margin-top:3px;font-style:italic">"${highlightQuoteWord(w.quote.slice(0, 120), w)}${w.quote.length > 120 ? '…' : ''}"</div>` : ''}
                  </div>
                  <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                </div>
              `
            }).join('')}
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:4px">DUE DATE (OPTIONAL)</div>
            <input class="app-input" id="tDueDateInp" type="date">
          </div>
          <button class="app-btn saved" id="tAssignBookBtn" style="width:100%">${ms('check_circle', 'ms-sm')} Assign to ${syncedTargets.length > 1 ? `${syncedTargets.length} Synced Classes` : escapeHtml(targetCls?.name || 'Class')} (${tSelectedWordIds.size})</button>
        ` : ''}
      ` : `
        <input class="app-input" id="tBookSearchInp" placeholder="Search 70,000+ classics & Open Library books..." value="${escapeHtml(tBookQuery)}">
        <div class="app-eyebrow" style="color:var(--mute)">Public Domain Classics (${displayResults.length})</div>
        <div class="app-list">
          ${displayResults.length ? displayResults.map((b, i) => `
            <button class="book-pick-row" data-bpick="${i}">
              <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
              <div style="flex:1;min-width:0">
                <div class="app-eyebrow">${escapeHtml(b.subject)} · FULL TEXT</div>
                <div class="w" style="font-size:16px;font-weight:600;margin-top:1px">${escapeHtml(b.title)}</div>
                <div class="s" style="font-size:12px;color:var(--mute)">${escapeHtml(b.author || '')}${b.year ? ' · ' + (b.year < 0 ? Math.abs(b.year) + ' BC' : b.year) : ''}</div>
              </div>
            </button>
          `).join('') : `<div class="app-pos">No matching classics found.</div>`}
        </div>
      `}
    `
  } else {
    bodyHtml = `
      <div class="app-head">
        <div>
          <div class="app-eyebrow">ASSIGNED VOCABULARY</div>
          <div class="app-brand" style="font-size:26px">Words</div>
        </div>
      </div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:9px">
        <div class="app-eyebrow set-label">${ms('add_circle', 'ms-xs')} Add Custom Word</div>
        <select class="app-select" id="tWordClassSel">
          ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
        </select>
        ${syncedPeers.length ? `<div class="app-pos set-label" style="color:var(--red)">${ms('sync', 'ms-xs')} Mirrors to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}
        <input class="app-input" id="tWordInp" placeholder="Word (auto-fills definition if left blank)">
        <input class="app-input" id="tDefInp" placeholder="Definition (optional)">
        <input class="app-input" id="tSynInp" placeholder="Simpler synonyms (optional)">
        <button class="app-btn saved" id="tAddWordBtn" style="width:100%">${ms('add_circle', 'ms-sm')} Add to ${syncedTargets.length > 1 ? `${syncedTargets.length} Synced Classes` : escapeHtml(targetCls?.name || 'Class')}</button>
      </div>
      <div class="app-eyebrow" style="color:var(--mute)">Custom Words (${state.customWords.length})</div>
      ${state.customWords.length ? `
        <div class="app-list" id="tCustomWordsList">
          ${state.customWords.map(w => `
            <div class="swipe-del-wrap" data-swipe-id="${w.id}">
              <div class="swipe-del-bg" data-del-btn="${w.id}">Delete</div>
              <div class="app-item swipe-del-fg" style="cursor:default">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(w.word)}</div>
                  <div class="s">${escapeHtml(w.source || 'Class')} · ${escapeHtml((w.synonyms || []).slice(0, 2).join(', '))}</div>
                </div>
                <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="app-pos">No custom words added yet.</div>`}
    `
  }

  const T_TABS = ['classes', 'books', 'add', 'words']
  const tDockIdx = Math.max(0, T_TABS.indexOf(teacherTab))
  shell.innerHTML = `
    <div class="teacher-body" id="teacherBody">${ptrMarkup()}${bodyHtml}</div>
    <nav class="teacher-dock" id="teacherDock" aria-label="Teacher Navigation">
      <div class="dock-pill" id="teacherDockPill" aria-hidden="true" style="transform:translateX(${tDockIdx * 100}%)"></div>
      <button class="t-dock-btn ${teacherTab === 'classes' ? 'on' : ''}" data-ttab="classes" data-tidx="0">${ms('groups', 'ms-sm')}<span>Classes</span></button>
      <button class="t-dock-btn ${teacherTab === 'books' ? 'on' : ''}" data-ttab="books" data-tidx="1">${ms('menu_book', 'ms-sm')}<span>Books</span></button>
      <button class="t-dock-btn ${teacherTab === 'add' ? 'on' : ''}" data-ttab="add" data-tidx="2">${ms('add_circle', 'ms-sm')}<span>Add Book</span></button>
      <button class="t-dock-btn ${teacherTab === 'words' ? 'on' : ''}" data-ttab="words" data-tidx="3">${ms('spellcheck', 'ms-sm')}<span>Words</span></button>
    </nav>
  `

  const tSetBtn = shell.querySelector('#tOpenSettingsBtn')
  if (tSetBtn) tSetBtn.onclick = openSettingsSheet

  const tBodyEl = shell.querySelector('#teacherBody')
  attachPullToRefresh(tBodyEl, async () => {
    if (DB?.getUser?.()) {
      const remote = await DB.pullUserState?.()
      if (remote && remote.profile) {
        state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      }
    }
    if (openTeacherClassId) await refreshTeacherRosters(openTeacherClassId)
    else await refreshTeacherRosters()
    saveState()
    renderTeacherShell()
    showToast('Classes refreshed')
  })

  // Draggable Liquid Glass Pill Slider for Teacher Dock (matches Student Dock!)
  const tDock = shell.querySelector('#teacherDock')
  const tPill = shell.querySelector('#teacherDockPill')
  if (tDock && tPill) {
    let tdActive = false
    let tdTargetIdx = tDockIdx
    const updateTeacherDockDrag = clientX => {
      const rect = tDock.getBoundingClientRect()
      const innerW = rect.width - 10
      const slotW = innerW / 4
      const relX = Math.max(0, Math.min(innerW - slotW, clientX - rect.left - 5 - slotW / 2))
      const frac = relX / slotW
      tPill.style.transform = `translateX(${frac * 100}%) scale(1.12, 1.14)`
      tdTargetIdx = Math.max(0, Math.min(3, Math.round(frac)))
      tDock.querySelectorAll('.t-dock-btn').forEach((b, i) => b.classList.toggle('on', i === tdTargetIdx))
    }
    tDock.addEventListener('pointerdown', e => {
      tdActive = true
      tdTargetIdx = tDockIdx
      tDock.setPointerCapture?.(e.pointerId)
      tPill.classList.add('dragging')
      updateTeacherDockDrag(e.clientX)
    })
    tDock.addEventListener('pointermove', e => {
      if (!tdActive) return
      updateTeacherDockDrag(e.clientX)
    })
    const finishTeacherDock = () => {
      if (!tdActive) return
      tdActive = false
      tPill.classList.remove('dragging')
      tPill.style.transform = `translateX(${tdTargetIdx * 100}%)`
      const nextTab = T_TABS[tdTargetIdx] || 'classes'
      if (nextTab !== teacherTab) {
        teacherTab = nextTab
        renderTeacherShell()
      }
    }
    tDock.addEventListener('pointerup', finishTeacherDock)
    tDock.addEventListener('pointercancel', finishTeacherDock)
  }
  const emptyAdd = shell.querySelector('#tEmptyAddBtn')
  if (emptyAdd) emptyAdd.onclick = () => { teacherTab = 'add'; renderTeacherShell() }

  // Classes tab handlers
  const addWizBtn = shell.querySelector('#tOpenAddClassWiz')
  if (addWizBtn) addWizBtn.onclick = openAddClassWizard
  const tGcBtn = shell.querySelector('#tGcImportBtn')
  if (tGcBtn) tGcBtn.onclick = openGoogleClassroomImportModal
  shell.querySelectorAll('[data-open-tcls]').forEach(row => {
    row.onclick = e => {
      if (e.target.closest('button') || e.target.closest('.cls-dots-wrap') || Date.now() < suppressClickUntil) return
      openTeacherClassId = row.dataset.openTcls
      mobTeacherClsTab = 'sets'
      renderTeacherShell()
      refreshTeacherRosters(openTeacherClassId)
    }
  })
  shell.querySelectorAll('[data-tcls-tab]').forEach(btn => {
    btn.onclick = () => { mobTeacherClsTab = btn.dataset.tclsTab; renderTeacherShell() }
  })
  const tOpenClsSet = shell.querySelector('#tOpenClsCreateSet')
  if (tOpenClsSet) tOpenClsSet.onclick = () => openCreateSetModal(openTeacherClassId || '')
  shell.querySelectorAll('[data-tcls-menu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-tcls-menu="${btn.dataset.tclsMenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-t-copyinv]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const c = getTeacherClasses().find(x => x.id === btn.dataset.tCopyinv)
      if (c) copyClassInviteLink(c)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
    }
  })
  shell.querySelectorAll('[data-t-regencode]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      regenerateClassCode(btn.dataset.tRegencode)
    }
  })
  shell.querySelectorAll('[data-t-editcls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      openEditClassModal(btn.dataset.tEditcls)
    }
  })
  shell.querySelectorAll('[data-t-delcls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      const id = btn.dataset.tDelcls
      if (openTeacherClassId === id) openTeacherClassId = null
      deleteTeacherClassById(id)
    }
  })
  const tBackCls = shell.querySelector('#tBackClassesBtn')
  if (tBackCls) tBackCls.onclick = () => { openTeacherClassId = null; renderTeacherShell() }
  const tCopyInv = shell.querySelector('#tCopyInviteBtn')
  if (tCopyInv) tCopyInv.onclick = () => {
    const cls = getTeacherClasses().find(c => c.id === openTeacherClassId)
    if (cls) copyClassInviteLink(cls)
  }
  const tMobAddBk = shell.querySelector('#tOpenClsAddBook')
  if (tMobAddBk) tMobAddBk.onclick = () => {
    if (openTeacherClassId) tTargetClassId = openTeacherClassId
    teacherTab = 'add'
    renderTeacherShell()
  }
  const tMobResync = shell.querySelector('#tMobileGcResync')
  if (tMobResync) tMobResync.onclick = () => resyncGoogleClassroomRoster(openTeacherClassId)
  const tMobLock = shell.querySelector('#tMobToggleLockBtn')
  if (tMobLock && openTeacherClassId) tMobLock.onclick = () => toggleClassJoinLock(openTeacherClassId)
  const tMobSb = shell.querySelector('#tMobSmartboardBtn')
  if (tMobSb && openTeacherClassId) tMobSb.onclick = () => {
    const cls = getTeacherClasses().find(c => c.id === openTeacherClassId)
    if (!cls) return
    const bks = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
    const sts = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
    const words = [
      ...sts.flatMap(s => s.words || []),
      ...state.customWords.filter(w => w.classId === cls.id || w.source === cls.name),
      ...bks.flatMap(b => b.words || [])
    ]
    openSmartboardWordModal(words, 0)
  }
  const tMobPass = shell.querySelector('#tMobileGcPassback')
  if (tMobPass) tMobPass.onclick = () => passbackClassGradesToGoogleClassroom(openTeacherClassId)
  const tMobAddStu = shell.querySelector('#tMobAddStuBtn')
  if (tMobAddStu) tMobAddStu.onclick = () => {
    const email = (shell.querySelector('#tMobAddStuEmail')?.value || '').trim()
    if (addStudentToClassByEmail(openTeacherClassId, email)) renderTeacherShell()
  }
  shell.querySelectorAll('[data-mob-rmstu]').forEach(btn => {
    btn.onclick = () => { removeStudentFromClass(openTeacherClassId, btn.dataset.mobRmstu); renderTeacherShell() }
  })
  shell.querySelectorAll('[data-open-sync]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); openClassSyncSheet(btn.dataset.openSync) }
  })

  attachSwipeToDelete(shell.querySelector('#tClassesList'), id => {
    deleteTeacherClassById(id)
    renderTeacherShell()
  })

  const expCsvBtn = shell.querySelector('#tExportCsvBtn')
  if (expCsvBtn) expCsvBtn.onclick = () => exportMasteryCsv(tMasteryRows, 'vocabulum-class-mastery')
  const refMast = shell.querySelector('#tRefreshMasteryBtn')
  if (refMast) refMast.onclick = refreshTeacherMastery

  // Books tab filter + synced delete
  const filterSel = shell.querySelector('#tFilterClassSel')
  if (filterSel) filterSel.onchange = e => { tFilterClassId = e.target.value; renderTeacherShell() }
  const mobCreateSet = shell.querySelector('#tMobCreateSetBtn')
  if (mobCreateSet) mobCreateSet.onclick = () => openCreateSetModal(tFilterClassId !== 'all' ? tFilterClassId : '')
  shell.querySelectorAll('[data-mob-editset]').forEach(btn => {
    btn.onclick = () => openCreateSetModal('', btn.dataset.mobEditset)
  })
  shell.querySelectorAll('[data-mob-delset]').forEach(btn => {
    btn.onclick = () => deleteCustomSet(btn.dataset.mobDelset)
  })

  attachSwipeToDelete(shell.querySelector('#tAssignedBooksList'), id => {
    const target = getAssignedBooks().find(b => b.id === id)
    if (target?.syncKey) {
      const before = getAssignedBooks().length
      state.assignedBooks = getAssignedBooks().filter(b => b.syncKey !== target.syncKey)
      const diff = before - state.assignedBooks.length
      showToast(diff > 1 ? `Removed from ${diff} synced classes` : 'Removed book')
    } else {
      state.assignedBooks = getAssignedBooks().filter(b => b.id !== id)
      showToast('Removed book')
    }
    if (!state.assignedBooks.some(b => b.id === state.activeBookId)) {
      state.activeBookId = state.assignedBooks[0]?.id || ''
    }
    saveState()
    renderAll()
  })

  // Add Book tab handlers (instant live search, 0ms!)
  const bsInp = shell.querySelector('#tBookSearchInp')
  if (bsInp) {
    bsInp.oninput = e => {
      tBookQuery = e.target.value
      clearTimeout(tExtTimer)
      const q = tBookQuery.trim()
      if (q.length < 2) {
        tExtBooks = []
      } else {
        tExtTimer = setTimeout(async () => {
          const hits = await BOOKS.searchExternalBooks(q)
          if (tBookQuery.trim() !== q) return
          tExtBooks = hits
          renderTeacherShell()
          const ni = document.getElementById('tBookSearchInp')
          if (ni) { ni.focus(); ni.selectionStart = ni.selectionEnd = ni.value.length }
        }, 360)
      }
      renderTeacherShell()
      const n = document.getElementById('tBookSearchInp')
      if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
    }
  }

  const loadChapterData = chIdx => {
    const ch = tBookChapters[chIdx]
    tBookParagraphs = ch ? BOOKS.splitChapterParagraphs(ch.text) : []
    tReaderRecSet = ch ? BOOKS.getRecommendedWordSet(ch.text, 32) : new Set()
    tReaderPicked = new Set()
  }

  shell.querySelectorAll('[data-bpick]').forEach(btn => {
    btn.onclick = async () => {
      const picked = displayResults[Number(btn.dataset.bpick)]
      if (!picked) return
      tSelectedBook = picked
      tGeneratedWords = []
      tSelectedWordIds = new Set()
      tSelectedChapterIdx = 0
      tSelectedParaIdx = -1
      tBookMode = 'paragraphs'
      tBookChapters = await BOOKS.loadBookChapters(picked.id)
      loadChapterData(0)
      renderTeacherShell()
    }
  })

  const backSearch = shell.querySelector('#tBackSearchBtn')
  if (backSearch) backSearch.onclick = () => { tSelectedBook = null; tGeneratedWords = []; tReaderPicked = new Set(); renderTeacherShell() }

  const targetSel = shell.querySelector('#tTargetClassSel')
  if (targetSel) targetSel.onchange = e => { tTargetClassId = e.target.value; renderTeacherShell() }

  shell.querySelectorAll('[data-tbmode]').forEach(btn => {
    btn.onclick = () => { tBookMode = btn.dataset.tbmode; renderTeacherShell() }
  })

  const chSel = shell.querySelector('#tChapterSel')
  if (chSel) chSel.onchange = e => {
    tSelectedChapterIdx = Number(e.target.value)
    tSelectedParaIdx = -1
    loadChapterData(tSelectedChapterIdx)
    renderTeacherShell()
  }
  const paraSel = shell.querySelector('#tParaSel')
  if (paraSel) paraSel.onchange = e => { tSelectedParaIdx = Number(e.target.value) }

  // Interactive Chapter Reader: tap ANY word to toggle selection without losing scroll position!
  const readerEl = shell.querySelector('#tChapterReader')
  if (readerEl) {
    readerEl.onclick = e => {
      const tok = e.target.closest('[data-rword]')
      if (!tok) return
      const w = tok.dataset.rword
      if (tReaderPicked.has(w)) tReaderPicked.delete(w)
      else tReaderPicked.add(w)
      const isPicked = tReaderPicked.has(w)
      // Update all instances of this word in the reader in-place (zero scroll jump!)
      readerEl.querySelectorAll(`[data-rword="${w}"]`).forEach(sp => {
        sp.classList.toggle('rw-picked', isPicked)
      })
      const useBtn = shell.querySelector('#tUseReaderWordsBtn')
      if (useBtn) {
        useBtn.disabled = tReaderPicked.size === 0
        useBtn.innerHTML = `${ms('auto_awesome', 'ms-sm')} Use Tapped Words (${tReaderPicked.size})`
      }
      const clrBtn = shell.querySelector('#tClearPickedBtn')
      if (clrBtn) clrBtn.textContent = `Clear (${tReaderPicked.size})`
    }
  }
  const clrPicked = shell.querySelector('#tClearPickedBtn')
  if (clrPicked) clrPicked.onclick = () => { tReaderPicked = new Set(); renderTeacherShell() }

  const useReaderBtn = shell.querySelector('#tUseReaderWordsBtn')
  if (useReaderBtn) useReaderBtn.onclick = async () => {
    const ch = tBookChapters[tSelectedChapterIdx]
    if (!ch || !tReaderPicked.size) return
    tGenerating = true
    renderTeacherShell()
    const pickedEntries = [...tReaderPicked].map(w => ({
      word: w,
      quote: BOOKS.findSentenceForWord(ch.text, w)
    }))
    tGeneratedWords = await BOOKS.enrichPickedWords(pickedEntries, {
      bookTitle: tSelectedBook.title,
      chapterLabel: ch.label
    })
    tSelectedWordIds = new Set(tGeneratedWords.map(w => w.id))
    tGenerating = false
    renderTeacherShell()
  }

  const genBtn = shell.querySelector('#tGenVocabBtn')
  if (genBtn) genBtn.onclick = async () => {
    const ch = tBookChapters[tSelectedChapterIdx]
    if (!ch) return
    const para = tSelectedParaIdx >= 0 ? tBookParagraphs[tSelectedParaIdx] : null
    const srcText = para ? para.text : ch.text
    const locLabel = para ? `${ch.label} · ¶ ${para.index}` : ch.label
    tGenerating = true
    renderTeacherShell()
    tGeneratedWords = await BOOKS.generateVocabFromText(srcText, {
      bookTitle: tSelectedBook.title,
      chapterLabel: locLabel,
      limit: 6
    })
    tSelectedWordIds = new Set(tGeneratedWords.map(w => w.id))
    tGenerating = false
    renderTeacherShell()
  }

  const freeAddBtn = shell.querySelector('#tFreeAddWordBtn')
  if (freeAddBtn) freeAddBtn.onclick = async () => {
    const raw = (shell.querySelector('#tFreeWordInp')?.value || '').trim()
    if (!raw) { showToast('Enter a word first'); return }
    const chTxt = (shell.querySelector('#tFreeChInp')?.value || 'Ch. 1').trim()
    const qTxt = (shell.querySelector('#tFreeQuoteInp')?.value || '').trim()
    tGenerating = true
    renderTeacherShell()
    const info = await BOOKS.lookupWordDetails(raw)
    const wObj = {
      id: 'bk-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms,
      source: tSelectedBook.title, loc: chTxt, chapter: chTxt, quote: qTxt, schedule: 'NEXT', track: 'ela'
    }
    tGeneratedWords = [wObj, ...tGeneratedWords]
    tSelectedWordIds.add(wObj.id)
    tGenerating = false
    renderTeacherShell()
  }

  const quickWordBtn = shell.querySelector('#tQuickAddWordBtn')
  if (quickWordBtn) quickWordBtn.onclick = async () => {
    const raw = (shell.querySelector('#tQuickWordInp')?.value || '').trim()
    if (!raw) { showToast('Type a word first'); return }
    const chTxt = (shell.querySelector('#tManualChInp')?.value || 'Ch. 1').trim()
    const pTxt = (shell.querySelector('#tManualParaInp')?.value || '').trim()
    const locLabel = [chTxt, pTxt].filter(Boolean).join(' · ')
    tGenerating = true
    renderTeacherShell()
    const info = await BOOKS.lookupWordDetails(raw)
    const wObj = {
      id: 'bk-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms,
      source: tSelectedBook.title, loc: locLabel, chapter: chTxt, quote: '', schedule: 'NEXT', track: 'ela'
    }
    tGeneratedWords = [wObj, ...tGeneratedWords]
    tSelectedWordIds.add(wObj.id)
    tGenerating = false
    renderTeacherShell()
  }

  const genPassBtn = shell.querySelector('#tGenPassageBtn')
  if (genPassBtn) genPassBtn.onclick = async () => {
    const txt = (shell.querySelector('#tPassageInp')?.value || '').trim()
    if (txt.length < 20) { showToast('Paste a paragraph first'); return }
    tGenerating = true
    renderTeacherShell()
    tGeneratedWords = await BOOKS.generateVocabFromText(txt, {
      bookTitle: tSelectedBook.title,
      chapterLabel: 'Passage',
      limit: 6
    })
    tSelectedWordIds = new Set(tGeneratedWords.map(w => w.id))
    tGenerating = false
    renderTeacherShell()
  }

  shell.querySelectorAll('[data-gchk]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.gchk
      if (tSelectedWordIds.has(id)) tSelectedWordIds.delete(id)
      else tSelectedWordIds.add(id)
      renderTeacherShell()
    }
  })

  const assignBtn = shell.querySelector('#tAssignBookBtn')
  if (assignBtn) assignBtn.onclick = () => {
    const chosen = tGeneratedWords.filter(w => tSelectedWordIds.has(w.id))
    if (!chosen.length) { showToast('Select at least 1 word'); return }
    const ch = tBookChapters[tSelectedChapterIdx]
    const para = tSelectedParaIdx >= 0 ? tBookParagraphs[tSelectedParaIdx] : null
    const chLabel = para ? `${ch.label} · ¶ ${para.index}` : (ch ? ch.label : 'Assigned Reading')
    const dueDate = (shell.querySelector('#tDueDateInp')?.value || '').trim()
    const syncKey = syncedTargets.length > 1 ? ('sync-' + Date.now()) : ''

    const created = syncedTargets.map((cls, idx) => ({
      id: `${tSelectedBook.id}-${cls.id}-${Date.now()}-${idx}`,
      classId: cls.id,
      syncKey,
      title: tSelectedBook.title,
      author: tSelectedBook.author || '',
      subject: cls.name,
      chapters: chLabel,
      dueDate,
      cover: tSelectedBook.cover || '',
      words: chosen.map(w => ({ ...w, id: `${w.id}-${cls.id}` }))
    }))
    state.assignedBooks = [...created, ...getAssignedBooks()]
    state.activeBookId = created[0].id
    state.schoolConnected = true
    saveState()
    syncPublishedTeacherClasses(syncedTargets)
    tSelectedBook = null
    tGeneratedWords = []
    teacherTab = 'books'
    renderAll()
    showToast(created.length > 1 ? `Assigned to ${created.length} synced classes` : `Assigned to ${created[0].subject}`)
  }

  // Words tab: custom word with synced class mirroring
  const wordClsSel = shell.querySelector('#tWordClassSel')
  if (wordClsSel) wordClsSel.onchange = e => { tTargetClassId = e.target.value; renderTeacherShell() }

  const addWBtn = shell.querySelector('#tAddWordBtn')
  if (addWBtn) addWBtn.onclick = async () => {
    const word = (shell.querySelector('#tWordInp')?.value || '').trim()
    let def = (shell.querySelector('#tDefInp')?.value || '').trim()
    const synRaw = (shell.querySelector('#tSynInp')?.value || '').trim()
    if (!word) { showToast('Enter a word'); return }
    let synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : []
    let pos = 'word'
    if (!def || !synonyms.length) {
      showToast(`Looking up "${word}"…`)
      const info = await BOOKS.lookupWordDetails(word)
      if (!def) def = info.def
      if (!synonyms.length) synonyms = info.synonyms
      pos = info.pos
    }
    const syncKey = syncedTargets.length > 1 ? ('wsync-' + Date.now()) : ''
    const added = syncedTargets.map((cls, idx) => ({
      id: `custom-${Date.now()}-${idx}`,
      classId: cls.id,
      syncKey,
      word: word[0].toUpperCase() + word.slice(1),
      pos, def, synonyms,
      source: cls.name, loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
    }))
    state.customWords = [...added, ...state.customWords]
    state.schoolConnected = true
    saveState()
    renderAll()
    generateWordAudio(word)
    showToast(added.length > 1 ? `Added to ${added.length} synced classes` : `Added ${word}`)
  }

  attachSwipeToDelete(shell.querySelector('#tCustomWordsList'), id => {
    const target = state.customWords.find(w => w.id === id)
    if (target?.syncKey) {
      const before = state.customWords.length
      state.customWords = state.customWords.filter(w => w.syncKey !== target.syncKey)
      const diff = before - state.customWords.length
      showToast(diff > 1 ? `Deleted from ${diff} synced classes` : 'Deleted word')
    } else {
      state.customWords = state.customWords.filter(w => w.id !== id)
      showToast('Deleted word')
    }
    saveState()
    renderAll()
  })

  bindCommonHandlers(shell, true)
}

function renderAll() {
  renderHomePane()
  renderSavedPane()
  renderCurriculumPane()
  renderProfilePane()
  renderTeacherShell()
  window.VOCABULUM_DESKTOP?.render()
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
  root.querySelectorAll('[data-action="edit-word-def"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openEditWordModal(el.dataset.id) }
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
      showToast(`Sent ${getActiveBook()?.title || 'Class Words'}`)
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

  // 5. Universal Pull-to-Refresh on ALL Student Phone Panes
  const pullCloudAndRender = async (paneFn, label) => {
    if (DB?.getUser?.()) {
      const remote = await DB.pullUserState?.()
      if (remote && remote.profile) {
        state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      }
    }
    saveState()
    paneFn()
    showToast(label)
  }
  attachPullToRefresh(document.getElementById('pane-home'), async () => {
    feedShift += 1
    homeIndex = 0
    await pullCloudAndRender(renderHomePane, 'Words refreshed')
  })
  attachPullToRefresh(document.getElementById('pane-saved'), async () => {
    await pullCloudAndRender(renderSavedPane, 'Saved refreshed')
  })
  attachPullToRefresh(document.getElementById('pane-curriculum'), async () => {
    await syncStudentRemoteClasses?.()
    await pullCloudAndRender(renderCurriculumPane, 'Classes synced')
  })
  attachPullToRefresh(document.getElementById('pane-profile'), async () => {
    await pullCloudAndRender(renderProfilePane, 'Profile synced')
  })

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
}

/* ---------- Modal Backdrops & Global Clicks ---------- */
document.getElementById('sheetBackdrop').onclick = e => {
  if (e.target.id === 'sheetBackdrop') closeSheet()
}
document.getElementById('avatarFileInput').onchange = e => {
  handleAvatarFile(e.target.files?.[0])
}

const CLASS_ICON_CATALOG = [
  // Humanities, Reading, Writing & Social Studies
  { id: 'auto_stories', label: 'Books & Reading', tags: 'english ela reading literature novel book story library fiction' },
  { id: 'history_edu', label: 'Literature & Quill', tags: 'ap honors rhetoric classic literature poetry writing quill humanities' },
  { id: 'edit_note', label: 'Writing & Composition', tags: 'writing essay composition creative notes grammar journal' },
  { id: 'local_library', label: 'Library & Research', tags: 'library research study reading reference literacy' },
  { id: 'account_balance', label: 'History & Civics', tags: 'history social studies civics government politics constitution museum' },
  { id: 'public', label: 'World & Geography', tags: 'geography global world earth culture international map travel' },
  { id: 'explore', label: 'Exploration & Maps', tags: 'geography compass navigation adventure map orienteering' },
  { id: 'gavel', label: 'Law & Debate', tags: 'law legal debate mock trial forensics court justice argument' },
  { id: 'balance', label: 'Ethics & Philosophy', tags: 'ethics philosophy justice law civics morality logic' },
  { id: 'psychology', label: 'Psychology & Mind', tags: 'psychology philosophy sociology mind brain behavior cognitive' },
  { id: 'groups', label: 'Sociology & Leadership', tags: 'sociology leadership student council club community teamwork' },
  { id: 'campaign', label: 'Speech & Communications', tags: 'speech public speaking communications debate rhetoric broadcast' },
  { id: 'newspaper', label: 'Journalism & Press', tags: 'journalism newspaper press yearbook media reporting writing' },
  { id: 'translate', label: 'World Languages', tags: 'spanish french german latin chinese japanese korean italian arabic esl ell language foreign' },
  { id: 'sign_language', label: 'Sign Language (ASL)', tags: 'asl sign language deaf communication interpreter' },
  { id: 'church', label: 'Religion & Theology', tags: 'religion theology world religions faith ethics humanities' },
  { id: 'castle', label: 'Medieval & Ancient History', tags: 'ancient medieval history mythology archaeology classics' },
  // STEM, Math & Sciences
  { id: 'calculate', label: 'Mathematics', tags: 'math algebra calculus geometry trigonometry precalc numbers' },
  { id: 'functions', label: 'Calculus & Algebra', tags: 'calculus algebra functions equations math stem' },
  { id: 'bar_chart', label: 'Statistics & Data', tags: 'statistics data analytics probability graphs math research' },
  { id: 'science', label: 'Chemistry & Lab', tags: 'chemistry science lab beaker experiment chemical stem' },
  { id: 'biotech', label: 'Biology & Microscope', tags: 'biology anatomy microscope genetics microbiology life science' },
  { id: 'bolt', label: 'Physics & Energy', tags: 'physics energy electricity magnetism mechanics quantum stem' },
  { id: 'rocket_launch', label: 'Astronomy & Space', tags: 'astronomy space astrophysics aerospace rocket planet stars cosmos' },
  { id: 'eco', label: 'Environmental Science', tags: 'environment ecology botany plant nature sustainability earth green' },
  { id: 'terrain', label: 'Geology & Earth Science', tags: 'geology earth science mountains rocks volcano geography' },
  { id: 'water_drop', label: 'Oceanography & Marine', tags: 'ocean marine biology water hydrology climate sea' },
  { id: 'cloud', label: 'Meteorology & Weather', tags: 'weather meteorology climate atmosphere clouds earth' },
  { id: 'pets', label: 'Zoology & Vet Science', tags: 'animal zoology veterinary wildlife biology pets agriculture' },
  { id: 'agriculture', label: 'Agriculture & FFA', tags: 'agriculture farming ffa horticulture tractor crops gardening' },
  { id: 'yard', label: 'Botany & Gardening', tags: 'garden botany plants flowers horticulture biology nature' },
  { id: 'code', label: 'Computer Science', tags: 'coding programming computer software web python java javascript cs tech' },
  { id: 'terminal', label: 'Systems & Scripting', tags: 'terminal linux command coding computer science cybersecurity' },
  { id: 'security', label: 'Cybersecurity', tags: 'cybersecurity security networking privacy defense tech computer' },
  { id: 'smart_toy', label: 'Robotics & AI', tags: 'robotics robot ai machine learning automation engineering stem' },
  { id: 'memory', label: 'Electronics & Hardware', tags: 'electronics circuits hardware microchip computer engineering' },
  { id: 'precision_manufacturing', label: 'Mechanical Engineering', tags: 'engineering mechanical manufacturing cad robotics stem' },
  { id: 'architecture', label: 'Architecture & Drafting', tags: 'architecture drafting cad design blueprint geometry building' },
  { id: 'flight', label: 'Aviation & Aerospace', tags: 'aviation flight pilot aerospace plane drones engineering' },
  // Arts, Music & Media
  { id: 'palette', label: 'Visual Art & Painting', tags: 'art painting drawing studio illustration fine arts color' },
  { id: 'brush', label: 'Drawing & Design', tags: 'drawing sketching graphic design art calligraphy crafts' },
  { id: 'music_note', label: 'Music & Choir', tags: 'music band choir orchestra singing theory concert' },
  { id: 'piano', label: 'Piano & Keyboard', tags: 'piano keyboard music composition theory instrument' },
  { id: 'headphones', label: 'Audio & Production', tags: 'audio podcast music production sound engineering dj radio' },
  { id: 'mic', label: 'Podcasting & Vocals', tags: 'podcast choir singing microphone broadcast speech radio' },
  { id: 'theater_comedy', label: 'Drama & Theater', tags: 'drama theater acting stage play improv comedy musical' },
  { id: 'movie', label: 'Film & Cinema', tags: 'film cinema video directing editing media production' },
  { id: 'photo_camera', label: 'Photography & Yearbook', tags: 'photography camera photo yearbook visual media journalism' },
  { id: 'checkroom', label: 'Fashion & Textiles', tags: 'fashion sewing textiles design clothing apparel home ec' },
  // Business, Career, Trades & Health
  { id: 'trending_up', label: 'Economics & Finance', tags: 'economics finance investing stocks accounting wealth business' },
  { id: 'account_balance_wallet', label: 'Personal Finance', tags: 'personal finance budgeting money banking literacy economics' },
  { id: 'storefront', label: 'Business & Marketing', tags: 'business marketing entrepreneurship commerce retail deca fbla' },
  { id: 'medical_services', label: 'Health & Medicine', tags: 'health medicine nursing first aid anatomy wellness hosa' },
  { id: 'favorite', label: 'Wellness & Counseling', tags: 'wellness mental health counseling care life skills' },
  { id: 'restaurant', label: 'Culinary & Cooking', tags: 'culinary cooking food baking chef nutrition hospitality home ec' },
  { id: 'bakery_dining', label: 'Baking & Pastry', tags: 'baking pastry culinary cooking food' },
  { id: 'construction', label: 'Woodshop & Trades', tags: 'woodshop shop carpentry construction trades tools welding' },
  { id: 'directions_car', label: 'Automotive & Driver Ed', tags: 'auto automotive mechanic car driver ed driving engine' },
  { id: 'child_care', label: 'Early Childhood Ed', tags: 'childcare child development teaching education parenting family' },
  // Athletics, Sports, Games & Clubs
  { id: 'fitness_center', label: 'PE & Weightlifting', tags: 'pe gym fitness weightlifting strength athletics workout' },
  { id: 'sports_soccer', label: 'Soccer', tags: 'soccer football sports athletics pe club' },
  { id: 'sports_basketball', label: 'Basketball', tags: 'basketball sports athletics pe gym' },
  { id: 'sports_football', label: 'Football', tags: 'football sports athletics pe' },
  { id: 'sports_baseball', label: 'Baseball & Softball', tags: 'baseball softball sports athletics pe' },
  { id: 'sports_tennis', label: 'Tennis & Racket Sports', tags: 'tennis badminton pickleball sports athletics' },
  { id: 'sports_volleyball', label: 'Volleyball', tags: 'volleyball sports athletics pe' },
  { id: 'pool', label: 'Swimming & Aquatics', tags: 'swimming swim pool water polo diving sports' },
  { id: 'directions_run', label: 'Track & Cross Country', tags: 'track running cross country marathon sports pe' },
  { id: 'self_improvement', label: 'Yoga & Mindfulness', tags: 'yoga mindfulness meditation stretching wellness health' },
  { id: 'sports_esports', label: 'Esports & Game Design', tags: 'esports gaming video games game design club coding' },
  { id: 'extension', label: 'Chess, Logic & Puzzles', tags: 'chess logic puzzle board games strategy critical thinking' },
  { id: 'hiking', label: 'Outdoors & Hiking', tags: 'hiking outdoors camping scouts nature adventure' },
  { id: 'volunteer_activism', label: 'Service & Volunteering', tags: 'volunteer service key club nhs charity community leadership' },
  { id: 'emoji_events', label: 'Honors & Competitions', tags: 'honors quiz bowl academic decathlon olympiad awards nhs' },
  { id: 'school', label: 'General Classroom', tags: 'school class homeroom advisory seminar study' },
  { id: 'menu_book', label: 'Study Hall & Course', tags: 'study hall textbook reading course seminar' }
]

function searchClassIcons(query = '', limit = 6) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return CLASS_ICON_CATALOG.slice(0, limit)
  const toks = q.split(/[\s,/&-]+/).filter(Boolean)
  const scored = CLASS_ICON_CATALOG.map((item, idx) => {
    const tagWords = item.tags.split(/\s+/)
    const hay = `${item.id.replace(/_/g, ' ')} ${item.label.toLowerCase()} ${item.tags}`
    let score = 0
    if (item.label.toLowerCase() === q || tagWords.includes(q)) score += 50
    else if (hay.includes(q)) score += 32
    for (const t of toks) {
      if (tagWords.includes(t)) score += 24
      else if (tagWords.some(w => w.startsWith(t))) score += 16
      else if (hay.includes(t)) score += 12
      else if (t.length >= 3 && tagWords.some(w => w.startsWith(t.slice(0, 3)) || t.startsWith(w.slice(0, 3)))) score += 5
    }
    return { item, score, idx }
  })
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx)
  return scored.slice(0, limit).map(s => s.item)
}

function getSubjectIcon(subject = '', customIcon = '') {
  if (customIcon && String(customIcon).trim()) return String(customIcon).trim()
  const s = String(subject || '').toLowerCase()
  if (/ap |honors|rhetoric|literature/.test(s)) return 'history_edu'
  if (/writing|composition|journalism|essay/.test(s)) return 'edit_note'
  if (/english|ela|reading|lang/.test(s)) return 'auto_stories'
  if (/history|social|civics|gov/.test(s)) return 'account_balance'
  if (/bio|anatomy|life/.test(s)) return 'biotech'
  if (/chem|science|lab/.test(s)) return 'science'
  if (/phys|engineer/.test(s)) return 'bolt'
  if (/math|alg|calc|geom|stat/.test(s)) return 'calculate'
  if (/span|fren|latin|german|world lang|esl|ell/.test(s)) return 'translate'
  if (/comp|code|tech|cs/.test(s)) return 'code'
  if (/art|music|drama|theater/.test(s)) return 'palette'
  if (/psych|socio|phil/.test(s)) return 'psychology'
  if (/econ|bus|fin/.test(s)) return 'trending_up'
  return 'menu_book'
}

async function addCoTeacherToClass(clsId, rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase()
  if (!email || !email.includes('@')) { showToast('Enter a valid co-teacher email'); return false }
  const tClasses = getTeacherClasses()
  const cls = tClasses.find(c => c.id === clsId)
  if (!cls) return false
  if (cls.isCoTeacher) { showToast('Only the primary teacher can add co-teachers'); return false }
  if (!Array.isArray(cls.coTeachers)) cls.coTeachers = []
  if (cls.coTeachers.some(ct => String(ct.email || '').toLowerCase() === email)) {
    showToast('Already a co-teacher')
    return false
  }
  cls.coTeachers.push({ email, addedAt: Date.now() })
  saveState()
  const books = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
  const customWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
  const sharedSets = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
  await DB?.publishTeacherClass?.(cls, books, customWords, state.profile.school || '', sharedSets)
  renderAll()
  showToast(`Added ${email} as co-teacher`)
  return true
}

async function removeCoTeacherFromClass(clsId, rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase()
  const tClasses = getTeacherClasses()
  const cls = tClasses.find(c => c.id === clsId)
  if (!cls || cls.isCoTeacher) return false
  cls.coTeachers = (cls.coTeachers || []).filter(ct => String(ct.email || '').toLowerCase() !== email)
  saveState()
  const books = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
  const customWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
  const sharedSets = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
  await DB?.publishTeacherClass?.(cls, books, customWords, state.profile.school || '', sharedSets)
  renderAll()
  showToast(`Removed co-teacher ${email}`)
  return true
}

async function syncCoTaughtClasses() {
  const user = DB?.getUser?.()
  if (!user?.email || !DB?.fetchCoTaughtClasses) return
  const rows = await DB.fetchCoTaughtClasses(user.email)
  if (!Array.isArray(state.teacherClasses)) state.teacherClasses = []
  const remoteIds = new Set(rows.map(r => r.id))
  // Remove stale co-taught classes if removed by owner
  state.teacherClasses = state.teacherClasses.filter(c => !c.isCoTeacher || remoteIds.has(c.remoteId || c.id))
  for (const r of rows) {
    const existing = state.teacherClasses.find(c => (c.remoteId || c.id) === r.id)
    if (existing) {
      existing.name = r.name || existing.name
      existing.subject = r.subject || existing.subject || ''
      existing.color = r.color || existing.color || 'terracotta'
      existing.joinCode = r.join_code || existing.joinCode
      existing.joinLocked = Boolean(r.join_locked)
      existing.coTeachers = Array.isArray(r.co_teachers_json) ? r.co_teachers_json : []
      existing.roster = Array.isArray(r.roster_json) ? r.roster_json : existing.roster
      existing.units = Array.isArray(r.units_json) ? r.units_json : existing.units
    } else {
      state.teacherClasses.push({
        id: r.id,
        remoteId: r.id,
        name: r.name,
        subject: r.subject || '',
        color: r.color || 'terracotta',
        joinCode: r.join_code,
        joinLocked: Boolean(r.join_locked),
        coTeachers: Array.isArray(r.co_teachers_json) ? r.co_teachers_json : [],
        roster: Array.isArray(r.roster_json) ? r.roster_json : [],
        units: Array.isArray(r.units_json) ? r.units_json : [],
        isCoTeacher: true
      })
    }
  }
  saveState()
  renderAll()
}

function readCardAloud(wordObj, btn) {
  window.VOCABULUM_AUDIO?.readCardAloud?.(wordObj, btn)
}

function toggleSlowAudio() {
  state.slowAudio = !state.slowAudio
  window.VOCABULUM_AUDIO?.setSlowMode?.(Boolean(state.slowAudio))
  saveState()
  renderAll()
  showToast(state.slowAudio ? 'Slow pronunciation (0.75x) ON' : 'Normal pronunciation speed')
}

async function toggleClassJoinLock(clsId) {
  const tClasses = getTeacherClasses()
  const cls = tClasses.find(c => c.id === clsId)
  if (!cls) return
  cls.joinLocked = !cls.joinLocked
  saveState()
  const books = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
  const customWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
  const sharedSets = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
  await DB?.publishTeacherClass?.(cls, books, customWords, state.profile.school || '', sharedSets)
  renderAll()
  showToast(cls.joinLocked ? `Locked joining for ${cls.name}` : `Unlocked joining for ${cls.name}`)
}

function openSmartboardWordModal(words, startIdx = 0) {
  const list = Array.isArray(words) ? words.filter(Boolean) : []
  if (!list.length) return showToast('No words to project')
  let idx = Math.max(0, Math.min(list.length - 1, Number(startIdx) || 0))
  const savedSb = state.smartboardPrefs || {}
  let showDef = savedSb.showDef !== false
  let showEx = savedSb.showEx !== false
  let showPronBtn = Boolean(savedSb.showPronBtn)
  const persistSbPrefs = () => {
    state.smartboardPrefs = { showDef, showEx, showPronBtn }
    saveState()
  }

  const overlay = document.createElement('div')
  overlay.className = 'dk-code-fs'
  overlay.id = 'smartboardWordOverlay'

  const renderSlide = () => {
    const w = list[idx]
    const exTxt = String(w.quote || w.example || '').trim()
    const hasRight = showDef || (showEx && Boolean(exTxt))
    const wLen = String(w.word || '').length
    const wordSize = wLen >= 16
      ? 'clamp(26px, 3vw, 44px)'
      : wLen >= 13
        ? 'clamp(30px, 3.6vw, 54px)'
        : wLen >= 10
          ? 'clamp(36px, 4.4vw, 66px)'
          : 'clamp(44px, 5.8vw, 84px)'
    overlay.innerHTML = `
      <div class="dk-code-fs-top">
        <div>
          <div class="app-eyebrow" style="color:var(--red)">WORD ${idx + 1} OF ${list.length}</div>
          ${w.source ? `<div class="app-pos">${escapeHtml(w.source)}</div>` : ''}
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <div class="cls-dots-wrap">
            <button type="button" class="cls-dots-btn" id="sbMenuBtn" style="width:38px;height:38px;border-radius:11px" aria-label="Smartboard options">${ms('more_vert', 'ms-sm')}</button>
            <div class="cls-dots-menu translucent" id="sbMenuDrop" style="min-width:210px">
              <button type="button" id="sbOptDef">${ms(showDef ? 'visibility_off' : 'visibility', 'ms-xs')} ${showDef ? 'Hide Definition' : 'Show Definition'}</button>
              <button type="button" id="sbOptEx">${ms(showEx ? 'visibility_off' : 'format_quote', 'ms-xs')} ${showEx ? 'Hide Example' : 'Show Example'}</button>
              <button type="button" id="sbOptPron">${ms(showPronBtn ? 'volume_off' : 'volume_up', 'ms-xs')} ${showPronBtn ? 'Hide Pronounce Button' : 'Show Pronounce Button'}</button>
              <button type="button" id="sbOptSlow">${ms('speed', 'ms-xs')} Slow Speed (0.75x): ${state.slowAudio ? 'ON' : 'OFF'}</button>
            </div>
          </div>
          <button type="button" class="app-btn" id="sbCloseBtn" style="flex:none;padding:9px 16px">${ms('close', 'ms-sm')} Close</button>
        </div>
      </div>
      <div class="dk-code-fs-center" style="width:100%;padding:0 clamp(16px, 4vw, 48px)">
        <div class="sb-split-grid ${hasRight ? '' : 'single'}">
          <div class="sb-left-col">
            <div class="serif" style="font-size:${wordSize};line-height:1.08;color:var(--ink);overflow-wrap:break-word;max-width:100%">${escapeHtml(w.word)}</div>
            ${(w.pos || w.pron) ? `<div class="app-pos" style="font-size:clamp(18px, 2vw, 26px)">${escapeHtml(w.pos || '')}${w.pron ? ' · ' + escapeHtml(w.pron) : ''}</div>` : ''}
            ${showPronBtn ? `
              <div style="margin-top:10px">
                <button type="button" class="app-btn p" id="sbSpeakBtn" style="flex:none;padding:11px 20px;font-size:15px">${ms('volume_up', 'ms-sm')} Pronounce</button>
              </div>
            ` : ''}
          </div>
          ${hasRight ? `
            <div class="sb-right-col">
              ${showDef ? `<div class="sb-def-card">${escapeHtml(w.def || 'No definition set.')}</div>` : ''}
              ${showEx && exTxt ? `<div class="sb-ex-card">"${escapeHtml(exTxt)}"${buildBookQuoteAttributionHtml(w)}</div>` : ''}
            </div>
          ` : ''}
        </div>
        <div style="display:flex;gap:12px;margin-top:26px">
          <button type="button" class="app-btn" id="sbPrevBtn" style="flex:none;padding:10px 18px">← Prev</button>
          <button type="button" class="app-btn" id="sbNextBtn" style="flex:none;padding:10px 18px">Next →</button>
        </div>
      </div>
    `
    overlay.querySelector('#sbCloseBtn').onclick = cleanup
    const menuBtn = overlay.querySelector('#sbMenuBtn')
    const menuDrop = overlay.querySelector('#sbMenuDrop')
    if (menuBtn && menuDrop) {
      menuBtn.onclick = e => {
        e.stopPropagation()
        menuDrop.classList.toggle('open')
      }
    }
    overlay.onclick = e => {
      if (!e.target.closest('.cls-dots-wrap') && menuDrop) menuDrop.classList.remove('open')
    }
    overlay.querySelector('#sbOptDef').onclick = () => { showDef = !showDef; persistSbPrefs(); renderSlide() }
    overlay.querySelector('#sbOptEx').onclick = () => { showEx = !showEx; persistSbPrefs(); renderSlide() }
    overlay.querySelector('#sbOptPron').onclick = () => { showPronBtn = !showPronBtn; persistSbPrefs(); renderSlide() }
    overlay.querySelector('#sbOptSlow').onclick = () => { toggleSlowAudio(); renderSlide() }
    const spBtn = overlay.querySelector('#sbSpeakBtn')
    if (spBtn) spBtn.onclick = e => speakWord(w.word, e.currentTarget)
    overlay.querySelector('#sbPrevBtn').onclick = () => { idx = (idx - 1 + list.length) % list.length; renderSlide() }
    overlay.querySelector('#sbNextBtn').onclick = () => { idx = (idx + 1) % list.length; renderSlide() }
  }

  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); cleanup() }
    else if (e.key === ' ') { e.preventDefault(); const cur = list[idx]; if (cur) speakWord(cur.word, overlay.querySelector('#sbSpeakBtn')) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); idx = (idx + 1) % list.length; renderSlide() }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); idx = (idx - 1 + list.length) % list.length; renderSlide() }
  }
  const cleanup = () => {
    window.removeEventListener('keydown', onKey)
    overlay.remove()
  }
  window.addEventListener('keydown', onKey)
  renderSlide()
  document.body.appendChild(overlay)
}

/* ---------- Boot ---------- */
async function init() {
  window.VOCABULUM_AUDIO.configure({ showToast })
  QUIZ.init({
    getState: () => state,
    saveState,
    getAllWords,
    getWordById,
    getWordMeta,
    highlightQuoteWord,
    renderAll,
    renderSavedPane,
    closeSheet,
    showToast,
    speakWord,
    onWordAttempt: recordWordAttempt,
    ICONS,
    ms,
    escapeHtml
  })
  window.VOCABULUM_MODALS?.init({
    getState: () => state,
    saveState,
    renderAll,
    getAllWords,
    closeSheet,
    showToast,
    ICONS,
    ms,
    escapeHtml
  })
  window.VOCABULUM_DESKTOP?.init({
    getState: () => state,
    saveState,
    renderAll,
    bumpFeedShift: () => { feedShift += 1 },
    syncPublishedTeacherClasses,
    refreshTeacherMastery,
    getMasteryRows: () => tMasteryRows,
    getAppIconUrl,
    getSealLogoUrl,
    getWordmarkHtml,
    getDisplayName,
    getEffectiveClass,
    getClassMeta,
    getFeedWords,
    getAllWords,
    getWordById,
    getWordMeta,
    getCoverForWord,
    getCollectionName,
    getAssignedBooks,
    getCurriculumClasses,
    getTeacherClasses,
    getSyncedClasses,
    getIndependentLabel,
    getScheduledSlotLabel,
    isSaved,
    toggleSave,
    schoolAbbrev,
    openSettingsSheet,
    openEditProfileSheet,
    openRemindersModal,
    openInterestsSheet,
    openRecallQuiz,
    openFlashcards,
    openMixedQuiz,
    openPracticeMenu,
    openOverlay,
    speakWord,
    generateWordAudio,
    switchRoleWithReload,
    applyTheme,
    cleanUsername,
    generateUsername,
    toggleInterest,
    describeReminderRule,
    getMasteryRows: () => tMasteryRows,
    isMasteryLoading: () => tMasteryLoading,
    refreshTeacherMastery,
    startRealtimeClassSync,
    getStreakCount,
    getStreakPauseInfo,
    openStreakPauseModal,
    openForgotPasswordModal,
    openMfaChallengeModal,
    setWordNote,
    getDueReviewIds,
    lookupAndSavePersonalWord,
    exportMasteryCsv,
    TEACHER_SUBJECTS,
    toggleTeacherSubject,
    getStudentClasses,
    formatDueDate,
    openAddClassWizard,
    openEditClassModal,
    openEditWordModal,
    openClassSyncSheet,
    openGoogleClassroomImportModal,
    resyncGoogleClassroomRoster,
    postBookToGoogleClassroom,
    passbackClassGradesToGoogleClassroom,
    getClassInviteUrl,
    copyClassInviteLink,
    regenerateClassCode,
    deleteTeacherClassById,
    leaveStudentClassById,
    addStudentToClassByEmail,
    removeStudentFromClass,
    openCreateWordModal,
    openCreateSetModal,
    deleteCustomSet,
    getWordRoots,
    getRelatedWordsByRoot,
    openLevelCalibrationModal,
    printVocabQuiz,
    refreshClassesFromRemote,
    acceptClassInvite,
    declineClassInvite,
    openClassInviteModal,
    addClassUnit,
    toggleClassUnitActive,
    deleteClassUnit,
    assignItemUnit,
    transferGeneralToUnit,
    refreshTeacherRosters,
    dedupeBooksArray,
    deleteMyAccountFlow,
    openFullSettingsSheet,
    applyAppIcon,
    checkForAppUpdate,
    applyAppUpdate,
    getUpdateInfo: () => ({ updateAvailable, updateStatus }),
    getAdminStatus: () => adminStatus,
    getSubjectIcon,
    addCoTeacherToClass,
    removeCoTeacherFromClass,
    syncCoTaughtClasses,
    readCardAloud,
    toggleSlowAudio,
    openSmartboardWordModal,
    toggleClassJoinLock,
    getNotifState,
    requestNotifPermission,
    getVoiceStatus,
    APP_VERSION,
    APP_BUILD,
    APP_ICONS,
    openLegalSheet,
    STAGES,
    INTEREST_OPTIONS,
    ICONS,
    ms,
    escapeHtml,
    highlightQuoteWord,
    buildBookQuoteAttributionHtml,
    getExampleSentence: (w, mask) => QUIZ?.getExampleSentence ? QUIZ.getExampleSentence(w, mask) : '',
    showToast,
    BOOKS,
    DB,
    SCHOOLS: window.VOCABULUM_SCHOOLS
  })
  registerSW()

  document.getElementById('ic-home').innerHTML = ICONS.home
  document.getElementById('ic-saved').innerHTML = ICONS.saved
  document.getElementById('ic-curr').innerHTML = ICONS.curr
  syncDockAvatar()

  initGestures()
  initCustomDropdowns()
  renderAll()
  renderOnboarding()

  // Load SF Symbols asynchronously in background so slow/offline Wi-Fi never stalls startup
  loadSFSymbols().then(() => {
    document.getElementById('ic-home').innerHTML = ICONS.home
    document.getElementById('ic-saved').innerHTML = ICONS.saved
    document.getElementById('ic-curr').innerHTML = ICONS.curr
    syncDockAvatar()
    renderAll()
  })

  const params = new URLSearchParams(location.search)
  const joinParam = params.get('join')
  if (joinParam) {
    try { sessionStorage.setItem('vocabulum_pending_join', joinParam.trim().toUpperCase()) } catch {}
  }
  const wParam = params.get('word')
  if (wParam) {
    markCurrentSlotNotified()
    try { history.replaceState(null, '', location.pathname) } catch {}
    state.onboarded = true
    renderOnboarding()
    openNotificationWordSheet(wParam)
  } else if (state.onboarded && state.profile.firstName && state.lastActiveAt && (Date.now() - state.lastActiveAt) > 12 * 60 * 60 * 1000) {
    setTimeout(() => showToast(`Welcome back, ${state.profile.firstName}`), 450)
  }

  state.lastActiveAt = Date.now()
  saveState()
  // Restore any modal that was open when the page was closed/refreshed
  if (state.onboarded && DB?.isAuthenticated?.() && !wParam) {
    try {
      const pendingModal = localStorage.getItem(OPEN_MODAL_KEY) || ''
      if (pendingModal === 'create-class' && state.role === 'teacher') openCreateClassModal()
      else if (pendingModal === 'create-word') openCreateWordModal()
      else if (pendingModal === 'create-set') openCreateSetModal()
    } catch {}
  }
  window.addEventListener('pagehide', saveMobNavState)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveMobNavState()
      state.lastActiveAt = Date.now()
      saveState()
    }
  })

  checkScheduledReminders()
  setInterval(checkScheduledReminders, 1000)

  // Shared Device Mode idle auto-lock watcher
  let lastUserActionAt = Date.now()
  const bumpActivity = () => { lastUserActionAt = Date.now() }
  window.addEventListener('pointerdown', bumpActivity, { passive: true })
  window.addEventListener('keydown', bumpActivity, { passive: true })
  setInterval(async () => {
    const mins = Number(state.idleLockMin || 0)
    if (mins > 0 && DB?.getUser?.() && (Date.now() - lastUserActionAt) >= mins * 60000) {
      lastUserActionAt = Date.now()
      await DB.signOut()
      showToast('Signed out due to inactivity (Shared Device Mode)')
    }
  }, 15000)

  // Fade out boot splash only after fonts (including Material Symbols icons) and initial render are ready
  const dismissBootSplash = () => {
    const sp = document.getElementById('appBootSplash')
    if (!sp || sp.classList.contains('hide')) return
    sp.classList.add('hide')
    setTimeout(() => sp.remove(), 260)
  }
  const fontsReady = document.fonts?.ready || Promise.resolve()
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 900))]).then(() => {
    requestAnimationFrame(() => requestAnimationFrame(dismissBootSplash))
  })

  // Warm up cached audio slug index + Piper neural voice (background) + Supabase auth + Realtime + Web Push
  loadCachedPiperIndex()
  setTimeout(() => getPiperSession(false), 2200)
  startRealtimeClassSync()
  DB?.onPasswordRecovery?.(() => {
    openForgotPasswordModal('', true)
  })
  DB?.initAuth(async user => {
    if (!user) {
      adminStatus = { isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
      returnToSettings = false
      closeSheet()
      closeOverlay()
      onboardStep = -1
      renderOnboarding()
      if (window.VOCABULUM_DESKTOP?.isDesktopViewport?.()) {
        window.VOCABULUM_DESKTOP.render()
      }
      return
    }
    // Clean OAuth hash/code params from address bar once session is established
    if (window.location.hash.includes('access_token=') || window.location.search.includes('code=')) {
      try { history.replaceState(null, '', window.location.pathname) } catch {}
    }
    const remote = await DB.pullUserState()
    if (remote && remote.profile) {
      state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
    }
    const metaApplied = applyGoogleUserMeta(user)
    if (remote?.profile || metaApplied) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
      applyTheme()
      applyAppIcon()
      syncDockAvatar()
      startRealtimeClassSync()
    }
    if (user.email) {
      DB.getAdminStatus?.().then(st => {
        if (st) { adminStatus = st; renderAll() }
      }).catch(() => {})
      DB.rememberKnownAccount?.({
        email: user.email,
        name: getDisplayName(),
        username: state.profile.username || '',
        avatar: state.profile.avatar || ''
      })
      DB.pruneExpiredVaultAccounts?.()
      DB.saveCurrentSessionToVault?.()
    }
    if (!state.onboarded && onboardStep < 0) onboardStep = 0
    renderOnboarding()
    renderAll()
    if (getNotifState() === 'granted') {
      DB.registerWebPush(swReg, state.reminders)
    }
    try {
      const pendingJoin = sessionStorage.getItem('vocabulum_pending_join')
      const pendingInvite = sessionStorage.getItem('vocabulum_pending_invite') || ''
      if (pendingInvite) sessionStorage.removeItem('vocabulum_pending_invite')
      if (state.role === 'teacher') {
        syncPublishedTeacherClasses(getTeacherClasses().filter(c => !c.isCoTeacher))
        syncCoTaughtClasses()
        refreshTeacherRosters()
        startTeacherRosterRealtime()
      } else if (user.email) {
        const res = await DB.syncStudentRemoteClasses(state.joinedClassIds || [], user.email, state.declinedInviteIds || [], state.handledInvites || {})
        if (res) {
          applyStudentSyncPayload(res, { notifyNew: true, focusInviteId: pendingInvite })
          startRealtimeClassSync()
        }
      }
      if (!window._vocabInvitePoll) {
        window._vocabInvitePoll = setInterval(checkPendingInvitesLive, 25000)
      }
      if (pendingJoin) {
        sessionStorage.removeItem('vocabulum_pending_join')
        joinClassFromInviteCode(pendingJoin)
      }
      if (sessionStorage.getItem('vocabulum_gc_pending') === '1' && DB.getGoogleToken?.()) {
        sessionStorage.removeItem('vocabulum_gc_pending')
        setTimeout(() => openGoogleClassroomImportModal(), 350)
      }
    } catch {}
  })
}

/* ---------- Custom Editorial Dropdowns for Non-iPhone Devices ---------- */
function initCustomDropdowns() {
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return
  let openMenu = null
  const closeMenu = () => {
    if (openMenu) { openMenu.remove(); openMenu = null }
  }
  document.addEventListener('mousedown', e => {
    const sel = e.target.closest('select.class-select-native, select.app-select')
    if (!sel) {
      if (openMenu && !e.target.closest('.v-dd-menu')) closeMenu()
      return
    }
    e.preventDefault()
    if (openMenu && openMenu._sel === sel) { closeMenu(); return }
    closeMenu()

    const anchor = sel.closest('.class-wrap') || sel
    const rect = anchor.getBoundingClientRect()
    const menu = document.createElement('div')
    menu.className = 'v-dd-menu'
    menu._sel = sel
    menu.innerHTML = [...sel.options].map((opt, idx) => `
      <button type="button" class="v-dd-opt ${idx === sel.selectedIndex ? 'on' : ''}" data-dd-idx="${idx}">
        <span>${escapeHtml(opt.textContent || '')}</span>
        ${idx === sel.selectedIndex ? `<span class="v-dd-chk">${ms('check', 'ms-xs')}</span>` : ''}
      </button>
    `).join('')

    document.body.appendChild(menu)
    const mRect = menu.getBoundingClientRect()
    const left = Math.max(10, Math.min(window.innerWidth - mRect.width - 10, rect.left))
    const fitsBelow = rect.bottom + 6 + mRect.height < window.innerHeight - 10
    const top = fitsBelow ? (rect.bottom + 6) : Math.max(10, rect.top - mRect.height - 6)
    menu.style.left = `${left}px`
    menu.style.top = `${top}px`
    menu.style.minWidth = `${Math.max(160, rect.width)}px`

    menu.querySelectorAll('[data-dd-idx]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.ddIdx)
        if (sel.selectedIndex !== i) {
          sel.selectedIndex = i
          sel.dispatchEvent(new Event('change', { bubbles: true }))
        }
        closeMenu()
      }
    })
    openMenu = menu
  })
  document.addEventListener('click', e => {
    if (!e.target.closest('.cls-dots-wrap')) {
      document.querySelectorAll('.cls-dots-menu.open').forEach(m => m.classList.remove('open'))
    }
  })
  document.addEventListener('mousedown', e => {
    if (!activeOverlay) return
    const ov = document.getElementById('overlayView')
    if (!ov || !ov.classList.contains('open')) return
    if (e.target.closest('#overlayView') || e.target.closest('.sheet-backdrop') || e.target.closest('[data-dk-open]') || e.target.closest('[data-action="open-word"]')) return
    closeOverlay()
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu() })
  window.addEventListener('resize', closeMenu)
  window.addEventListener('scroll', e => {
    if (openMenu && (e.target === openMenu || openMenu.contains(e.target))) return
    closeMenu()
  }, true)
}

init()
})()
