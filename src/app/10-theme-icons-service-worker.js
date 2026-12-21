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
  home: ms('home'),
  saved: ms('bookmark'),
  curr: ms('menu_book'),
  prof: ms('account_circle'),
  bell: ms('notifications'),
  chevDown: ms('expand_more'),
  chevLeft: ms('chevron_left'),
  speaker: ms('volume_up'),
  gear: ms('settings'),
  check: ms('check_circle'),
  pencil: ms('edit'),
  checkmark: ms('check'),
  xmark: ms('close'),
  close: ms('close')
}

async function loadSFSymbols() {
  // All UI icons now use Google Material Symbols Rounded natively.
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

