;(() => {
const { BOOK_LIBRARY, INDEPENDENT_TRACKS, LEVEL_WORDS, SAMPLE_STUDENTS, DEFAULT_STATE, WORD_META, INTEREST_OPTIONS, TEACHER_SUBJECTS, COMMON_ROOTS } = window.VOCABULUM_DATA
const { CUSTOM_AUDIO_CACHE, PIPER_MODEL_CACHE, getVoiceStatus, loadCachedPiperIndex, getPiperSession, generateWordAudio, speakWord } = window.VOCABULUM_AUDIO
const { searchSchools } = window.VOCABULUM_SCHOOLS
const QUIZ = window.VOCABULUM_QUIZ
const BOOKS = window.VOCABULUM_BOOKS
const DB = window.VOCABULUM_DB
const GC = window.VOCABULUM_CLASSROOM

const STORAGE_KEY = 'vocabulum_pwa_v2'
const APP_VERSION = '1.4.13'
const APP_BUILD = 'vocabulum-pwa-v261'

// Capture ?join=CODE, ?invite=CLASS_ID, or ?school=...&role=teacher immediately before desktop router replaces URL
try {
  const _sp = new URLSearchParams(window.location.search)
  const _jp = _sp.get('join')
  if (_jp) sessionStorage.setItem('vocabulum_pending_join', _jp.trim().toUpperCase())
  const _ip = _sp.get('invite')
  if (_ip) sessionStorage.setItem('vocabulum_pending_invite', _ip.trim())
  const _sch = _sp.get('school')
  if (_sch) {
    sessionStorage.setItem('vocabulum_pending_school_invite', JSON.stringify({
      school: _sch.trim(),
      role: _sp.get('role') === 'teacher' ? 'teacher' : ''
    }))
  }
} catch {}
const APP_ICONS = [
  { id: 'mesa', label: 'Mesa' },
  { id: 'classic', label: 'Ink' },
  { id: 'terracotta', label: 'Terracotta' },
  { id: 'dark', label: 'Dark' }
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

