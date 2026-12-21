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
function getResolvedTheme() {
  const pref = state.theme || 'system'
  return pref === 'system' ? (darkMediaQuery.matches ? 'dark' : 'light') : pref
}
function getActiveIconId() {
  const resolved = getResolvedTheme()
  if (resolved === 'dark') return 'dark'
  if (resolved === 'mesa') return 'terracotta'
  return state.appIcon === 'classic' ? 'classic' : 'mesa'
}
function applyTheme() {
  const resolved = getResolvedTheme()
  const doc = document.documentElement
  doc.dataset.theme = resolved
  doc.dataset.accent = (resolved === 'light' && state.appIcon === 'classic') ? 'ink' : 'mesa'
  doc.dataset.dyslexia = state.dyslexiaMode ? '1' : '0'
  doc.dataset.fontScale = String(state.fontScale || 100)
  doc.dataset.highContrast = state.highContrast ? '1' : '0'
  doc.dataset.reducedMotion = state.reducedMotion ? '1' : '0'
  window.VOCABULUM_AUDIO?.setSlowMode?.(Boolean(state.slowAudio))
  updateStatusBarColor(resolved === 'dark' ? '#161310' : (resolved === 'mesa' ? '#8a3122' : '#efe5cf'))
  applyAppIcon()
}
darkMediaQuery.addEventListener?.('change', () => {
  if ((state.theme || 'system') === 'system') {
    applyTheme()
    if (typeof renderAll === 'function') renderAll()
  }
})

function themeForAppIcon(id) {
  if (id === 'terracotta') return 'mesa'
  if (id === 'dark') return 'dark'
  return 'light'
}
function selectAppIcon(id) {
  const valid = APP_ICONS.some(i => i.id === id) ? id : 'classic'
  state.appIcon = valid
  state.theme = themeForAppIcon(valid)
  saveState()
  applyTheme()
}

function getAppIconUrl(size = 192) {
  const id = getActiveIconId()
  return `assets/icon-${id}-${size}.png?v=153`
}
function getAppIconSvgUrl() {
  const id = getActiveIconId()
  return `assets/logos/icon/${id}/vocabulum-${id}.svg?v=153`
}
function getSealLogoUrl() {
  const id = getActiveIconId()
  return `assets/logos/seal/${id}/vocabulum-${id}-512.png?v=153`
}
function getWordmarkHtml(height = 36) {
  const id = getActiveIconId()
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
applyTheme()

/* ---------- Icons ---------- */
function ms(name, cls = '') {
  return `<span class="ms ${cls}" data-ic="${name}" aria-hidden="true">${name}</span>`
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

  const cleanDef = String(w.def || '').trim().replace(/\s+/g, ' ')
  const shortDef = cleanDef.length > 88 ? cleanDef.slice(0, 85).replace(/\s+\S*$/, '') + '...' : cleanDef
  const synLine = Array.isArray(w.synonyms) && w.synonyms.length ? `Synonyms: ${w.synonyms.slice(0, 2).join(', ')}` : ''
  const payload = {
    title: `${w.word}${w.pos ? ` (${w.pos})` : ''}`,
    body: [shortDef, synLine].filter(Boolean).join('\n'),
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
  // When Web Push is active, the server cron delivers the single reminder push (prevents duplicate notifications)
  if (DB?.isPushSubscribed?.()) return
  const { slot, daySlot } = getCurrentDaySlot()
  const match = state.reminders.find(r => r.enabled && r.time === slot)
  if (match && lastNotifSlot !== daySlot) {
    markCurrentSlotNotified(daySlot)
    sendRealNotification(pickWordForReminder(match), 0)
  }
}

