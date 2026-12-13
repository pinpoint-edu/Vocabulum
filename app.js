;(() => {
const { BOOK_LIBRARY, INDEPENDENT_TRACKS, SAMPLE_STUDENTS, DEFAULT_STATE, WORD_META } = window.VOCABULUM_DATA

const STORAGE_KEY = 'vocabulum_pwa_v1'

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_STATE)
    const parsed = JSON.parse(raw)
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) }
    }
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

let state = loadState()
let savedSearch = ''
let homeIndex = 0
let toastTimer = null
let suppressClickUntil = 0
let swReg = null
let lastNotifSlot = ''

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
}

/* ---------- Icons (SF Symbols via jsdelivr with inline SVG fallback) ---------- */
const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 3 10.5V21h6.5v-6.5h5V21H21V10.5L12 3Z"/></svg>',
  saved: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>',
  curr: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v2h8V7H7Zm0 4v2h8v-2H7Z"/></svg>',
  prof: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>',
  chevDown: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3.2 5.5 8 10.3l4.8-4.8 1.2 1.2L8 12.7 2 6.7l1.2-1.2Z"/></svg>',
  chevLeft: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M10.5 3.2 5.7 8l4.8 4.8-1.2 1.2L3.3 8l6-6 1.2 1.2Z"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Zm-2.5-8.5v2.1a7 7 0 0 1 0 12.8v2.1a9 9 0 0 0 0-17Z"/></svg>'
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
    speaker: ['sfSpeakerWave2Fill.js', 'sfSpeakerWave2Fill']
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

/* ---------- Service Worker & Real iOS PWA Notifications ---------- */
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
}

function getNotifState() {
  if (!('Notification' in window)) {
    return isStandalone() ? 'unsupported' : 'needs-install'
  }
  return Notification.permission // 'default' | 'granted' | 'denied'
}

async function registerSW() {
  if (!('serviceWorker' in navigator)) return
  try {
    swReg = await navigator.serviceWorker.register('./sw.js', { scope: './' })
    navigator.serviceWorker.addEventListener('message', event => {
      if (event.data?.type === 'OPEN_WORD' && event.data.wordId) {
        state.role = 'student'
        state.detailWordId = event.data.wordId
        saveState()
        render()
      }
    })
  } catch {}
}

async function requestNotifPermission() {
  if (!('Notification' in window)) {
    showToast('Add to Home Screen first for iOS alerts')
    return false
  }
  try {
    const res = await Notification.requestPermission()
    if (res === 'granted') {
      showToast('Notifications enabled')
      render()
      return true
    }
    showToast(res === 'denied' ? 'Blocked in iOS Settings' : 'Permission dismissed')
    render()
    return false
  } catch {
    showToast('Could not request permission')
    return false
  }
}

async function sendRealNotification(wordObj, delayMs = 0) {
  const feed = getFeedWords()
  const w = wordObj || feed[homeIndex] || feed[0]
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
    showToast('Enable notifications in iOS Settings → Vocabulum')
    return
  }

  const payload = {
    title: `${w.word} (${w.pos})`,
    body: `${w.synonyms.slice(0, 3).join(', ')} — ${w.def}`,
    wordId: w.id,
    tag: 'vocabulum-' + w.id
  }

  try {
    const reg = swReg || (await navigator.serviceWorker.ready)
    if (delayMs > 0) {
      showToast(`Sending in ${Math.round(delayMs / 1000)}s — lock your iPhone`)
      if (reg.active) {
        reg.active.postMessage({ type: 'SCHEDULE_NOTIFICATION', delayMs, payload })
      } else {
        setTimeout(() => reg.showNotification(payload.title, {
          body: payload.body,
          icon: './assets/icon-192.png',
          badge: './assets/icon-192.png',
          tag: payload.tag,
          renotify: true,
          data: { wordId: payload.wordId }
        }), delayMs)
      }
      return
    }

    await reg.showNotification(payload.title, {
      body: payload.body,
      icon: './assets/icon-192.png',
      badge: './assets/icon-192.png',
      tag: payload.tag,
      renotify: true,
      data: { wordId: payload.wordId }
    })
    showToast(`Sent: ${w.word}`)
  } catch {
    showToast(`${w.word}: ${w.synonyms.slice(0, 3).join(', ')}`)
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
  if (state.reminders.includes(slot) && lastNotifSlot !== daySlot) {
    lastNotifSlot = daySlot
    const pool = state.multiWordMode && state.savedIds.length
      ? state.savedIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
      : getFeedWords()
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (pick) sendRealNotification(pick, 0)
  }
}

/* ---------- Data Helpers ---------- */
function getActiveBook() {
  return BOOK_LIBRARY[state.activeBookId] || BOOK_LIBRARY.gatsby
}

function getIndependentTrack() {
  if (state.profile.ageGroup === 'Elementary (1–5)') return INDEPENDENT_TRACKS.elementary
  return INDEPENDENT_TRACKS[state.profile.careerTrack] || INDEPENDENT_TRACKS.general
}

function getAllWords() {
  const all = [
    ...state.customWords,
    ...getActiveBook().words,
    ...BOOK_LIBRARY.apbio.words,
    ...getIndependentTrack().words
  ]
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
  return state.schoolConnected ? state.activeClass : 'ind'
}

function getFeedWords() {
  const cls = getEffectiveClass()
  if (cls === 'ela') return [...state.customWords.filter(w => w.track === 'ela'), ...getActiveBook().words]
  if (cls === 'bio') return [...state.customWords.filter(w => w.track === 'bio'), ...BOOK_LIBRARY.apbio.words]
  return getIndependentTrack().words
}

function getClassMeta(cls) {
  if (cls === 'ela') {
    const b = getActiveBook()
    return { label: b.subject || 'ELA 9', cover: b.cover }
  }
  if (cls === 'bio') return { label: 'AP Biology', cover: null }
  return { label: 'Independent', cover: null }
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
  render()
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

function showToast(msg) {
  const el = document.getElementById('toast')
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400)
}

function speakWord(word, btn) {
  if (!('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(word)
    u.lang = 'en-US'
    u.rate = 0.9
    if (btn) {
      btn.classList.add('speaking')
      u.onend = u.onerror = () => btn.classList.remove('speaking')
    }
    window.speechSynthesis.speak(u)
  } catch {}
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

/* ---------- Bottom Sheets (Reminders / Recall Quiz / Review Deck) ---------- */
function closeSheet() {
  document.getElementById('sheetBackdrop').classList.remove('open')
  const sheet = document.getElementById('sheet')
  sheet.classList.remove('dragging')
  sheet.style.transform = ''
}

function openRemindersSheet() {
  const presets = ['7:30 AM', '8:00 AM', '12:30 PM', '3:30 PM', '4:00 PM', '7:30 PM', '9:00 PM']
  const perm = getNotifState()
  const content = document.getElementById('sheetContent')

  let statusHtml = ''
  if (perm === 'needs-install') {
    statusHtml = `<div class="notif-status"><b>iOS Notifications:</b> Tap Share → <b>Add to Home Screen</b>, then open Vocabulum from your Home Screen to enable alerts.</div>`
  } else if (perm === 'denied') {
    statusHtml = `<div class="notif-status"><b>Notifications Blocked:</b> Enable in iOS Settings → Notifications → Vocabulum.</div>`
  }

  content.innerHTML = `
    <div class="sheet-title">Reminders</div>
    ${statusHtml}
    <div class="app-pos">${state.reminders.length}X / DAY</div>
    <div class="sheet-chips">
      ${presets.map(t => `<button class="sheet-chip ${state.reminders.includes(t) ? 'on' : ''}" data-time="${t}">${t}</button>`).join('')}
    </div>
    <label class="sheet-toggle">
      <b>Multiple words per day</b>
      <input type="checkbox" id="multiWordToggle" ${state.multiWordMode ? 'checked' : ''}>
    </label>
    ${perm === 'granted' ? `
      <div class="app-btns" style="margin-top:0">
        <button class="app-btn" id="testNowBtn">Send Now</button>
        <button class="app-btn p" id="test5sBtn">Send in 5s</button>
      </div>
    ` : perm === 'default' ? `
      <button class="app-btn p" id="enableNotifBtn" style="width:100%">Enable iOS Notifications</button>
    ` : `
      <button class="app-btn saved" id="doneRemBtn" style="width:100%">Done</button>
    `}
  `

  document.getElementById('sheet').style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelectorAll('[data-time]').forEach(btn => {
    btn.onclick = () => {
      const t = btn.dataset.time
      if (state.reminders.includes(t)) {
        if (state.reminders.length > 1) state.reminders = state.reminders.filter(x => x !== t)
      } else {
        state.reminders = [...state.reminders, t]
      }
      saveState()
      openRemindersSheet()
      render()
    }
  })
  content.querySelector('#multiWordToggle').onchange = e => {
    state.multiWordMode = e.target.checked
    saveState()
  }
  const enBtn = content.querySelector('#enableNotifBtn')
  if (enBtn) enBtn.onclick = async () => { await requestNotifPermission(); openRemindersSheet() }
  const nowBtn = content.querySelector('#testNowBtn')
  if (nowBtn) nowBtn.onclick = () => { closeSheet(); sendRealNotification(null, 0) }
  const s5Btn = content.querySelector('#test5sBtn')
  if (s5Btn) s5Btn.onclick = () => { closeSheet(); sendRealNotification(null, 5000) }
  const doneBtn = content.querySelector('#doneRemBtn')
  if (doneBtn) doneBtn.onclick = closeSheet
}

function openRecallQuiz(wordId) {
  const w = getWordById(wordId)
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)
  const content = document.getElementById('sheetContent')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">Recall</div>
      <button class="speak-btn" id="quizSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
    </div>
    <div class="sheet-title" style="font-size:30px;margin-bottom:4px">${escapeHtml(w.word)}</div>
    <div class="app-pos" style="margin-bottom:14px">${escapeHtml(w.pos)}</div>
    <div style="display:flex;flex-direction:column;gap:9px">
      ${options.map(opt => `<button class="quiz-opt" data-oid="${opt.id}">${escapeHtml(opt.synonyms.slice(0, 3).join(', '))}</button>`).join('')}
    </div>
    <div id="quizFeedback" style="margin-top:14px;font-size:14px;min-height:22px;color:var(--mute);line-height:1.4"></div>
  `
  document.getElementById('sheet').style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  const sp = content.querySelector('#quizSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)

  content.querySelectorAll('.quiz-opt').forEach(btn => {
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
        render()
      } else {
        fb.innerHTML = `<b style="color:var(--red)">Try again.</b>`
      }
    }
  })
}

function openReviewDeck(wordIds, idx = 0, score = 0) {
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const content = document.getElementById('sheetContent')

  if (idx >= words.length) {
    content.innerHTML = `
      <div class="app-eyebrow">Done</div>
      <div class="sheet-title" style="font-size:32px;margin:6px 0 18px">${score} / ${words.length}</div>
      <button class="app-btn p" id="deckDoneBtn" style="width:100%">Close</button>
    `
    document.getElementById('sheet').style.transform = ''
    document.getElementById('sheetBackdrop').classList.add('open')
    content.querySelector('#deckDoneBtn').onclick = closeSheet
    return
  }

  const w = words[idx]
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${idx + 1} / ${words.length}</div>
      <button class="speak-btn" id="deckSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
    </div>
    <div class="sheet-title" style="font-size:30px;margin-bottom:4px">${escapeHtml(w.word)}</div>
    <div class="app-pos" style="margin-bottom:14px">${escapeHtml(w.pos)}</div>
    <div style="display:flex;flex-direction:column;gap:9px">
      ${options.map(opt => `<button class="quiz-opt" data-oid="${opt.id}">${escapeHtml(opt.synonyms.slice(0, 3).join(', '))}</button>`).join('')}
    </div>
  `
  document.getElementById('sheet').style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  const sp = content.querySelector('#deckSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)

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
      }
      setTimeout(() => openReviewDeck(wordIds, idx + 1, score + (ok ? 1 : 0)), 650)
    }
  })
}

/* ---------- Render ---------- */
function render() {
  const body = document.getElementById('appBody')
  const dock = document.getElementById('appDock')
  dock.style.display = state.role === 'teacher' ? 'none' : 'grid'

  document.querySelectorAll('#appDock .dock-btn').forEach(b => {
    b.classList.toggle('on', b.dataset.tab === state.tab)
  })

  if (state.role === 'teacher') {
    body.innerHTML = renderTeacher()
    bindTeacherHandlers(body)
    return
  }

  if (state.detailWordId) {
    const w = getWordById(state.detailWordId)
    const feed = getFeedWords()
    const idx = feed.findIndex(x => x.id === w.id)
    const nextW = feed[(idx + 1) % feed.length] || feed[0]
    const saved = isSaved(w.id)
    const cover = w.track === 'ela' ? getActiveBook().cover : null
    const wm = getWordMeta(w.id)

    body.innerHTML = `
      <button class="detail-back" data-action="close-detail"><span class="ic">${ICONS.chevLeft}</span>Back</button>
      <div class="app-card">
        <div class="src-row">
          ${cover ? `<img class="src-cover" src="${cover}" alt="">` : ''}
          <div>
            <div class="app-eyebrow">${escapeHtml(w.source)}</div>
            <div class="app-pos">${escapeHtml(w.loc)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
            <div class="app-word">${escapeHtml(w.word)}</div>
            <div class="app-pos">${escapeHtml(w.pos)}</div>
          </div>
          <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
        </div>
        ${wm.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(wm.pron)}/</div>` : ''}
        <div class="app-def">${escapeHtml(w.def)}</div>
        ${w.quote ? `<div class="quote-box"><i>"${escapeHtml(w.quote)}"</i></div>` : ''}
        <div class="app-syn"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
        ${wm.root ? `<div class="root-note"><b>Origin</b>${escapeHtml(wm.root)}</div>` : ''}
      </div>
      <div class="app-item" data-action="open-reminders">
        <div>
          <div class="w" style="font-size:16px">Reminders</div>
          <div class="s">${escapeHtml(state.reminders.slice(0, 3).join(' · '))}</div>
        </div>
        <span class="tag">${state.reminders.length}X / DAY</span>
      </div>
      <div class="app-item" data-action="toggle-save" data-id="${w.id}">
        <div>
          <div class="w" style="font-size:16px">${saved ? 'Saved' : 'Save Word'}</div>
          <div class="s">${state.recalledIds.includes(w.id) ? 'Recalled ✓' : escapeHtml(w.source)}</div>
        </div>
        <span class="tag">${saved ? 'SAVED' : 'SAVE'}</span>
      </div>
      <div class="app-btns" style="margin-top:2px">
        <button class="app-btn p" data-action="quiz" data-id="${w.id}">Test Recall</button>
        <button class="app-btn" data-action="open-word" data-id="${nextW.id}">Next Word</button>
      </div>
    `
    bindCommonHandlers(body)
    return
  }

  if (state.tab === 'home') {
    const cls = getEffectiveClass()
    const meta = getClassMeta(cls)
    const feed = getFeedWords()
    homeIndex = ((homeIndex % feed.length) + feed.length) % feed.length
    const main = feed[homeIndex]
    const upNext = feed.filter((_, i) => i !== homeIndex).slice(0, 4)
    const saved = isSaved(main.id)
    const wm = getWordMeta(main.id)

    body.innerHTML = `
      <div class="app-head">
        <div class="app-brand">Vocabulum</div>
        <div class="class-wrap">
          <button class="class-btn" id="classBtn">
            <span>${escapeHtml(meta.label)}</span>
            <span class="ic">${ICONS.chevDown}</span>
          </button>
          <div class="class-menu" id="classMenu">
            ${state.schoolConnected ? `
              <button class="class-opt ${cls === 'ela' ? 'on' : ''}" data-cls="ela"><span>${escapeHtml(getActiveBook().subject)}</span><small>${escapeHtml(getActiveBook().title.split(' ').slice(0, 2).join(' '))}</small></button>
              <button class="class-opt ${cls === 'bio' ? 'on' : ''}" data-cls="bio"><span>AP Biology</span><small>Unit 2</small></button>
            ` : ''}
            <button class="class-opt ${cls === 'ind' ? 'on' : ''}" data-cls="ind"><span>Independent</span><small>${escapeHtml(getIndependentTrack().label.split(' ')[0])}</small></button>
          </div>
        </div>
      </div>

      <div class="app-card swipe-card" id="swipeCard">
        <div class="src-row" data-action="open-word" data-id="${main.id}">
          ${meta.cover ? `<img class="src-cover" src="${meta.cover}" alt="">` : ''}
          <div>
            <div class="app-eyebrow">${escapeHtml(main.source)}</div>
            <div class="app-pos">${escapeHtml(main.loc)}</div>
          </div>
        </div>
        <div data-action="open-word" data-id="${main.id}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
              <div class="app-word">${escapeHtml(main.word)}</div>
              <div class="app-pos">${escapeHtml(main.pos)}</div>
            </div>
            <button class="speak-btn" data-action="speak" data-word="${escapeHtml(main.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
          </div>
          ${wm.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(wm.pron)}/</div>` : ''}
          <div class="app-def">${escapeHtml(main.def)}</div>
          <div class="app-syn"><b>Synonyms:</b> ${escapeHtml(main.synonyms.join(', '))}</div>
        </div>
        <div class="app-btns">
          <button class="app-btn ${saved ? 'saved' : 'p'}" data-action="toggle-save" data-id="${main.id}">
            <span class="ic">${ICONS.saved}</span>${saved ? 'Saved' : 'Save'}
          </button>
          <button class="app-btn" data-action="open-reminders">
            <span class="ic">${ICONS.bell}</span>${state.reminders.length}x / day
          </button>
        </div>
      </div>

      <div class="swipe-dots">
        ${feed.slice(0, 6).map((_, i) => `<span class="swipe-dot ${i === homeIndex ? 'on' : ''}" data-dot="${i}"></span>`).join('')}
      </div>

      <div class="app-eyebrow" style="color:var(--mute)">Up Next</div>
      <div class="app-list">
        ${upNext.map(w => `
          <div class="app-item" data-action="open-word" data-id="${w.id}">
            <div>
              <div class="w">${escapeHtml(w.word)}</div>
              <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))} · ${escapeHtml(w.loc)}</div>
            </div>
            <span class="tag">${escapeHtml(w.schedule || 'TODAY')}</span>
          </div>
        `).join('')}
      </div>
    `

    const classBtn = body.querySelector('#classBtn')
    const classMenu = body.querySelector('#classMenu')
    classBtn.onclick = e => { e.stopPropagation(); classMenu.classList.toggle('open') }
    body.querySelectorAll('.class-opt').forEach(opt => {
      opt.onclick = () => {
        state.activeClass = opt.dataset.cls
        homeIndex = 0
        saveState()
        render()
      }
    })
    body.querySelectorAll('[data-dot]').forEach(dot => {
      dot.onclick = () => { homeIndex = Number(dot.dataset.dot); render() }
    })
    attachCardSwipe(body.querySelector('#swipeCard'), feed.length)
  } else if (state.tab === 'saved') {
    const savedWords = state.savedIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
    const filtered = savedSearch
      ? savedWords.filter(w => w.word.toLowerCase().includes(savedSearch.toLowerCase()) || w.synonyms.join(' ').toLowerCase().includes(savedSearch.toLowerCase()))
      : savedWords

    body.innerHTML = `
      <div class="app-head">
        <div class="app-brand">Saved</div>
        <div class="app-pill">${savedWords.length}</div>
      </div>
      <input class="app-input" id="savedSearchInput" placeholder="Search saved..." value="${escapeHtml(savedSearch)}">
      ${savedWords.length ? `<button class="app-btn p" data-action="review-deck" style="width:100%">Practice (${savedWords.length})</button>` : ''}
      <div class="app-list">
        ${filtered.length ? filtered.map(w => `
          <div class="app-item" data-action="open-word" data-id="${w.id}">
            <div>
              <div class="w">${escapeHtml(w.word)}</div>
              <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))} · ${escapeHtml(w.source)}</div>
            </div>
            <span class="tag">${state.recalledIds.includes(w.id) ? '✓' : 'SAVED'}</span>
          </div>
        `).join('') : `<div class="app-card" style="text-align:center;color:var(--mute)">No saved words</div>`}
      </div>
    `
    const inp = body.querySelector('#savedSearchInput')
    inp.oninput = e => {
      savedSearch = e.target.value
      render()
      const n = document.getElementById('savedSearchInput')
      if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
    }
  } else if (state.tab === 'curriculum') {
    const book = getActiveBook()
    const delLabel = state.deliveryMode === 'random' ? 'Random per student' : state.deliveryMode === 'ordered' ? 'In order daily' : 'Scheduled'

    body.innerHTML = `
      <div class="app-head">
        <div class="app-brand">Curriculum</div>
        <div class="app-pill ${state.schoolConnected ? '' : 'red'}">${state.schoolConnected ? 'MINERVA HS' : 'OFF'}</div>
      </div>
      ${state.schoolConnected ? `
        <div class="app-card curr-book">
          ${book.cover
            ? `<img class="curr-cover" src="${book.cover}" alt="">`
            : `<div class="book-placeholder"><div class="mono" style="font-size:10px;opacity:.75">${escapeHtml(book.subject)}</div><div class="serif" style="font-size:14px;line-height:1.15">${escapeHtml(book.title)}</div></div>`}
          <div>
            <div class="app-eyebrow">${escapeHtml(book.subject)}</div>
            <div class="app-word" style="font-size:22px;margin:2px 0">${escapeHtml(book.title)}</div>
            <div class="app-pos" style="margin-bottom:4px">${escapeHtml(book.author)}</div>
            <div class="app-pos">${escapeHtml(book.chapters)} · ${delLabel}</div>
          </div>
        </div>
        <div class="app-eyebrow" style="color:var(--mute)">Assigned (${book.words.length})</div>
        <div class="app-list">
          ${book.words.map((w, i) => `
            <div class="app-item" data-action="open-word" data-id="${w.id}">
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
          <div class="app-eyebrow">Independent Mode</div>
          <div class="app-word" style="font-size:24px;margin:4px 0 12px">${escapeHtml(getIndependentTrack().label)}</div>
          <button class="app-btn p" data-action="toggle-school" style="width:100%">Connect School</button>
        </div>
      `}
      <button class="app-btn" data-action="open-teacher" style="width:100%">Teacher Studio →</button>
    `
  } else if (state.tab === 'profile') {
    const perm = getNotifState()
    const notifLabel = perm === 'granted' ? 'ON' : perm === 'denied' ? 'BLOCKED' : perm === 'needs-install' ? 'INSTALL' : 'ENABLE'

    body.innerHTML = `
      <div class="app-head">
        <div class="app-brand">Profile</div>
      </div>
      <div class="app-card">
        <div class="app-word" style="font-size:26px;margin:0">${escapeHtml(state.profile.name)}</div>
        <div class="app-pos" style="margin-top:4px">${escapeHtml(state.profile.ageGroup)}${state.schoolConnected ? ' · ' + escapeHtml(state.profile.school) : ''}</div>
      </div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
        <div>
          <div class="app-pos" style="margin-bottom:5px">Grade / Level</div>
          <select class="app-select" id="ageSel">
            ${['Elementary (1–5)', 'Middle School (6–8)', 'High School (9–12)', 'College', 'Working Adult'].map(g =>
              `<option value="${g}" ${state.profile.ageGroup === g ? 'selected' : ''}>${g}</option>`
            ).join('')}
          </select>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:5px">Independent Focus</div>
          <select class="app-select" id="careerSel">
            ${Object.values(INDEPENDENT_TRACKS).filter(t => t.id !== 'elementary').map(t =>
              `<option value="${t.id}" ${state.profile.careerTrack === t.id ? 'selected' : ''}>${t.label}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div class="app-list">
        <div class="app-item" data-action="notif-action">
          <div>
            <div class="w" style="font-size:16px">iOS Notifications</div>
            <div class="s">${perm === 'granted' ? 'Tap to send a test alert' : perm === 'needs-install' ? 'Add to Home Screen to enable' : 'Tap to enable alerts'}</div>
          </div>
          <span class="tag">${notifLabel}</span>
        </div>
        <div class="app-item" data-action="open-reminders">
          <div>
            <div class="w" style="font-size:16px">Reminders</div>
            <div class="s">${escapeHtml(state.reminders.join(' · '))}</div>
          </div>
          <span class="tag">${state.reminders.length}X / DAY</span>
        </div>
        <div class="app-item" data-action="toggle-school">
          <div>
            <div class="w" style="font-size:16px">School Sync</div>
            <div class="s">${state.schoolConnected ? escapeHtml(state.profile.school) : 'Off'}</div>
          </div>
          <span class="tag">${state.schoolConnected ? 'ON' : 'OFF'}</span>
        </div>
      </div>
    `
    body.querySelector('#ageSel').onchange = e => { state.profile.ageGroup = e.target.value; saveState(); showToast('Updated'); render() }
    body.querySelector('#careerSel').onchange = e => { state.profile.careerTrack = e.target.value; saveState(); showToast('Updated'); render() }
  }

  bindCommonHandlers(body)
}

function renderTeacher() {
  const book = getActiveBook()
  return `
    <div class="app-head">
      <button class="detail-back" data-taction="back-student"><span class="ic">${ICONS.chevLeft}</span>Student</button>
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
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
        ${SAMPLE_STUDENTS.map((st, idx) => {
          const assigned = state.deliveryMode === 'random' ? book.words[idx % book.words.length] : book.words[0]
          return `<div style="background:var(--inset);border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;justify-content:space-between;font-size:12.5px"><b>${st.name}</b><span class="mono" style="color:var(--red)">${escapeHtml(assigned.word)}</span></div>`
        }).join('')}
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
      <button class="app-btn saved" data-taction="add-word" style="width:100%">Add to Class</button>
    </div>
  `
}

/* ---------- Event Bindings ---------- */
function bindCommonHandlers(root) {
  root.querySelectorAll('[data-action="open-word"]').forEach(el => {
    el.onclick = () => {
      if (Date.now() < suppressClickUntil) return
      state.detailWordId = el.dataset.id
      saveState()
      render()
    }
  })
  root.querySelectorAll('[data-action="close-detail"]').forEach(el => {
    el.onclick = () => { state.detailWordId = null; saveState(); render() }
  })
  root.querySelectorAll('[data-action="toggle-save"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); toggleSave(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="open-reminders"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openRemindersSheet() }
  })
  root.querySelectorAll('[data-action="quiz"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openRecallQuiz(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="speak"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); speakWord(el.dataset.word, el) }
  })
  root.querySelectorAll('[data-action="review-deck"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openReviewDeck([...state.savedIds]) }
  })
  root.querySelectorAll('[data-action="toggle-school"]').forEach(el => {
    el.onclick = () => {
      state.schoolConnected = !state.schoolConnected
      if (!state.schoolConnected) state.activeClass = 'ind'
      saveState()
      render()
    }
  })
  root.querySelectorAll('[data-action="open-teacher"]').forEach(el => {
    el.onclick = () => { state.role = 'teacher'; saveState(); render() }
  })
  root.querySelectorAll('[data-action="notif-action"]').forEach(el => {
    el.onclick = async () => {
      const perm = getNotifState()
      if (perm === 'granted') openRemindersSheet()
      else await requestNotifPermission()
    }
  })
}

function bindTeacherHandlers(root) {
  const back = root.querySelector('[data-taction="back-student"]')
  if (back) back.onclick = () => { state.role = 'student'; saveState(); render() }

  const sel = root.querySelector('[data-taction="pick-book"]')
  if (sel) sel.onchange = e => { state.activeBookId = e.target.value; saveState(); render() }

  root.querySelectorAll('[data-taction="delivery"]').forEach(btn => {
    btn.onclick = () => { state.deliveryMode = btn.dataset.mode; saveState(); render() }
  })
  root.querySelectorAll('[data-taction="toggle-tier"]').forEach(btn => {
    btn.onclick = () => { state.districtContract = !state.districtContract; saveState(); render() }
  })
  const sendBtn = root.querySelector('[data-taction="send-class"]')
  if (sendBtn) {
    sendBtn.onclick = () => {
      state.schoolConnected = true
      state.activeClass = 'ela'
      state.role = 'student'
      state.tab = 'home'
      state.detailWordId = null
      homeIndex = 0
      saveState()
      render()
      showToast(`Sent ${getActiveBook().title}`)
      if (getNotifState() === 'granted') sendRealNotification(getFeedWords()[0], 0)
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
        word: w,
        pos: 'vocab',
        def: 'Extracted from classroom reading passage.',
        synonyms: ['from passage'],
        source: 'Reading Passage',
        loc: 'Extracted',
        chapter: 'Passage',
        quote: txt.slice(0, 110) + (txt.length > 110 ? '...' : ''),
        schedule: i === 0 ? 'NOW' : 'NEXT',
        track: 'ela'
      }))
      state.customWords = [...added, ...state.customWords]
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      showToast(`Extracted ${words.length} words`)
      render()
    }
  }
  const addBtn = root.querySelector('[data-taction="add-word"]')
  if (addBtn) {
    addBtn.onclick = () => {
      const word = (root.querySelector('#tWord')?.value || '').trim()
      const def = (root.querySelector('#tDef')?.value || '').trim()
      const synRaw = (root.querySelector('#tSyn')?.value || '').trim()
      if (!word || !def) { showToast('Enter word and definition'); return }
      const synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : ['term']
      state.customWords = [{
        id: 'custom-' + Date.now(),
        word, pos: 'word', def, synonyms,
        source: 'ELA 9', loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
      }, ...state.customWords]
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      showToast(`Added ${word}`)
      render()
    }
  }
}

/* ---------- Native Touch Gestures ---------- */
function attachCardSwipe(card, total) {
  if (!card || total <= 1) return
  let startX = 0, startY = 0, dx = 0, active = false, locked = null

  card.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return
    startX = e.clientX; startY = e.clientY; dx = 0; active = true; locked = null
  })
  card.addEventListener('pointermove', e => {
    if (!active) return
    const curDx = e.clientX - startX
    const curDy = e.clientY - startY
    if (locked === null && (Math.abs(curDx) > 8 || Math.abs(curDy) > 8)) {
      locked = Math.abs(curDx) > Math.abs(curDy) ? 'h' : 'v'
      if (locked === 'h') {
        card.classList.add('dragging')
        card.setPointerCapture?.(e.pointerId)
      }
    }
    if (locked === 'h') {
      dx = curDx
      const rot = Math.max(-5, Math.min(5, dx * 0.03))
      card.style.transform = `translateX(${dx}px) rotate(${rot}deg)`
    }
  })
  const finish = () => {
    if (!active) return
    active = false
    card.classList.remove('dragging')
    if (locked === 'h' && Math.abs(dx) > 48) {
      suppressClickUntil = Date.now() + 260
      const dir = dx < 0 ? 1 : -1
      card.style.transform = `translateX(${dir * -120}px) rotate(${dir * -4}deg)`
      card.style.opacity = '0'
      setTimeout(() => {
        homeIndex = (homeIndex + dir + total) % total
        render()
      }, 150)
    } else {
      card.style.transform = ''
    }
    locked = null
  }
  card.addEventListener('pointerup', finish)
  card.addEventListener('pointercancel', finish)
}

function initGestures() {
  const TABS = ['home', 'saved', 'curriculum', 'profile']
  const body = document.getElementById('appBody')
  let bStartX = 0, bStartY = 0, bDx = 0, bLocked = null, bActive = false

  body.addEventListener('pointerdown', e => {
    if (e.target.closest('#swipeCard, input, select, textarea, button')) return
    bStartX = e.clientX; bStartY = e.clientY; bDx = 0; bLocked = null; bActive = true
  })
  body.addEventListener('pointermove', e => {
    if (!bActive || state.role !== 'student') return
    const curDx = e.clientX - bStartX
    const curDy = e.clientY - bStartY
    if (bLocked === null && (Math.abs(curDx) > 10 || Math.abs(curDy) > 10)) {
      bLocked = Math.abs(curDx) > Math.abs(curDy) * 1.25 ? 'h' : 'v'
      if (bLocked === 'h') body.classList.add('dragging')
    }
    if (bLocked === 'h') {
      bDx = curDx
      let vis = bDx
      if (state.detailWordId) vis = Math.max(0, bDx)
      else {
        const idx = TABS.indexOf(state.tab)
        if ((idx === 0 && bDx > 0) || (idx === TABS.length - 1 && bDx < 0)) vis = bDx * 0.22
      }
      body.style.transform = `translateX(${vis}px)`
    }
  })
  const finishBody = () => {
    if (!bActive) return
    bActive = false
    body.classList.remove('dragging')
    if (bLocked === 'h' && state.role === 'student') {
      if (state.detailWordId && bDx > 60) {
        suppressClickUntil = Date.now() + 250
        body.style.transform = ''
        state.detailWordId = null
        saveState()
        render()
        bLocked = null
        return
      }
      if (!state.detailWordId && Math.abs(bDx) > 58) {
        const idx = TABS.indexOf(state.tab)
        const nextIdx = bDx < 0 ? idx + 1 : idx - 1
        if (nextIdx >= 0 && nextIdx < TABS.length) {
          suppressClickUntil = Date.now() + 250
          body.style.transform = ''
          state.tab = TABS[nextIdx]
          saveState()
          render()
          bLocked = null
          return
        }
      }
    }
    body.style.transform = ''
    bLocked = null
  }
  body.addEventListener('pointerup', finishBody)
  body.addEventListener('pointercancel', finishBody)

  // Bottom Sheet swipe-down to dismiss
  const sheet = document.getElementById('sheet')
  const grabber = document.getElementById('sheetGrabber')
  let sStartY = 0, sDy = 0, sActive = false
  sheet.addEventListener('pointerdown', e => {
    if (e.target !== grabber && !grabber.contains(e.target) && sheet.scrollTop > 0) return
    if (e.target.closest('button, input, label')) return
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
}

/* ---------- Dock & Global Clicks ---------- */
document.querySelectorAll('#appDock .dock-btn').forEach(btn => {
  btn.onclick = () => {
    state.tab = btn.dataset.tab
    state.detailWordId = null
    saveState()
    render()
  }
})
document.getElementById('sheetBackdrop').onclick = e => {
  if (e.target.id === 'sheetBackdrop') closeSheet()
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
  document.getElementById('ic-prof').innerHTML = ICONS.prof

  const params = new URLSearchParams(location.search)
  const wParam = params.get('word')
  if (wParam) {
    state.role = 'student'
    state.detailWordId = wParam
  }

  initGestures()
  render()
  setInterval(checkScheduledReminders, 30000)
}

init()
})()
