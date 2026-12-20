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

