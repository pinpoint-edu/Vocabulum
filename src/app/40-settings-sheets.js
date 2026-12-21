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
      const resp = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } })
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

  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  const isTeacher = state.role === 'teacher'
  const isDesk = document.body.classList.contains('desktop-mode')
  const activeRems = (state.reminders || []).filter(r => r.enabled).length
  const pauseInfo = !isTeacher ? getStreakPauseInfo() : null
  const voiceInfo = typeof getVoiceStatus === 'function' ? getVoiceStatus() : { ready: false }
  const signedIn = Boolean(DB?.getUser?.())

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">Quick Settings</div>
        <div class="serif" style="font-size:24px;line-height:1.15">Quick Settings</div>
      </div>
      <button class="sheet-icon-btn confirm" id="qsCloseBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div class="dk-modal-2col qs-layout">
      <div class="dk-modal-col">
        <div>
          <div class="app-pos set-label" style="margin-bottom:8px">${ms('palette', 'ms-xs')} THEME</div>
          <div class="icon-picker-grid qs-icon-grid">
            ${APP_ICONS.map(ic => `
              <button class="icon-opt ${getActiveIconId() === ic.id ? 'on' : ''}" data-qs-icon="${ic.id}">
                <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}-512.png?v=153" alt="${ic.label}" width="64" height="64" decoding="async">
                <span>${ic.label}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="dk-modal-col qs-controls-col">
        <div class="qs-section">
          <div class="app-pos set-label">${ms('tune', 'ms-xs')} QUICK CONTROLS</div>
          <div class="qs-list">
            <button type="button" class="qs-row" id="qsSlowToggle">
              <span class="qs-row-l">${ms('slow_motion_video', 'ms-sm')} <span><b>Slow Audio</b><small>0.75x pronunciation speed</small></span></span>
              <span class="sq-toggle ${state.slowAudio ? 'on' : ''}" aria-hidden="true"></span>
            </button>
            <button type="button" class="qs-row" id="qsVoiceBtn">
              <span class="qs-row-l">${ms('record_voice_over', 'ms-sm')} <span><b>Neural Voice</b><small>${voiceInfo.ready ? 'Piper ready · tap to test' : 'Tap to test or download'}</small></span></span>
              <span class="qs-pill ${voiceInfo.ready ? 'ok' : ''}">${voiceInfo.ready ? 'Ready' : 'Test'}</span>
            </button>
            ${!isTeacher ? `
              <button type="button" class="qs-row" id="qsRemBtn">
                <span class="qs-row-l">${ms('notifications_active', 'ms-sm')} <span><b>Daily Reminders</b><small>${activeRems ? `${activeRems} active per day` : 'Off'}</small></span></span>
                <span class="qs-pill">${activeRems ? `${activeRems}x` : 'Set'}</span>
              </button>
              <button type="button" class="qs-row" id="qsStreakPauseBtn">
                <span class="qs-row-l">${ms(pauseInfo?.active ? 'play_circle' : 'pause_circle', 'ms-sm')} <span><b>${pauseInfo?.active ? 'Resume Streak' : 'Pause Streak'}</b><small>${pauseInfo?.active ? 'Paused · tap to resume' : `${pauseInfo?.remainingDays ?? 7}d pause bank left`}</small></span></span>
                <span class="sq-toggle ${pauseInfo?.active ? 'on' : ''}" aria-hidden="true"></span>
              </button>
            ` : ''}
            ${isDesk && !isTeacher ? `
              <button type="button" class="qs-row" id="qsKbdBtn">
                <span class="qs-row-l">${ms('keyboard', 'ms-sm')} <span><b>Keyboard Shortcuts</b><small>Arrows, Space, Alt</small></span></span>
                <span class="qs-pill">View</span>
              </button>
            ` : ''}
          </div>
        </div>

        <div class="qs-footer">
          <div class="app-btns" style="gap:8px">
            ${signedIn ? `<button type="button" class="app-btn" id="qsSyncBtn">${ms('sync', 'ms-sm')} Sync</button>` : ''}
            <button type="button" class="app-btn p" id="qsOpenFullBtn">${ms('settings', 'ms-sm')} All Settings</button>
          </div>
          ${(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin) ? `
            <a class="app-btn" href="${adminStatus.isPlatformAdmin ? '/admin' : '/school-admin'}" style="width:100%;text-decoration:none;color:var(--red);border-color:var(--red)">${ms('admin_panel_settings', 'ms-sm')} ${adminStatus.isPlatformAdmin ? 'Owner Admin Console' : 'School Admin Console'}</a>
          ` : ''}
        </div>
      </div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#qsCloseBtn').onclick = closeSheet
  content.querySelectorAll('[data-qs-icon]').forEach(btn => {
    btn.onclick = () => { selectAppIcon(btn.dataset.qsIcon); renderAll(); openSettingsSheet() }
  })
  content.querySelector('#qsSlowToggle').onclick = e => {
    state.slowAudio = !state.slowAudio
    window.VOCABULUM_AUDIO?.setSlowMode?.(state.slowAudio)
    saveState()
    e.currentTarget.querySelector('.sq-toggle')?.classList.toggle('on', state.slowAudio)
    renderAll()
    showToast(state.slowAudio ? 'Slow audio (0.75x) on' : 'Normal audio speed')
  }
  content.querySelector('#qsVoiceBtn').onclick = () => {
    speakWord('Eloquent', content.querySelector('#qsVoiceBtn'))
  }
  const qsRem = content.querySelector('#qsRemBtn')
  if (qsRem) qsRem.onclick = () => {
    returnToSettings = true
    openRemindersModal()
  }
  const qsPause = content.querySelector('#qsStreakPauseBtn')
  if (qsPause) qsPause.onclick = e => {
    const wasActive = getStreakPauseInfo().active
    const ok = wasActive ? resumeStreakPause() : pauseStreakNow()
    if (!ok) return
    const nextInfo = getStreakPauseInfo()
    const row = e.currentTarget
    row.querySelector('.sq-toggle')?.classList.toggle('on', Boolean(nextInfo.active))
    const b = row.querySelector('b')
    const sm = row.querySelector('small')
    const ic = row.querySelector('[data-ic]')
    if (b) b.textContent = nextInfo.active ? 'Resume Streak' : 'Pause Streak'
    if (sm) sm.textContent = nextInfo.active ? 'Paused · tap to resume' : `${nextInfo.remainingDays ?? 7}d pause bank left`
    if (ic) { ic.textContent = nextInfo.active ? 'play_circle' : 'pause_circle'; ic.dataset.ic = nextInfo.active ? 'play_circle' : 'pause_circle' }
  }
  const qsKbd = content.querySelector('#qsKbdBtn')
  if (qsKbd) qsKbd.onclick = () => {
    closeSheet()
    document.getElementById('dkKbdHelpBtn')?.click()
  }
  const qsSync = content.querySelector('#qsSyncBtn')
  if (qsSync) qsSync.onclick = async () => {
    qsSync.disabled = true
    qsSync.classList.add('spinning')
    try {
      await DB?.pushUserState?.(state)
      showToast('Synced to cloud')
    } catch {
      showToast('Sync failed')
    } finally {
      if (qsSync.isConnected) {
        qsSync.disabled = false
        qsSync.classList.remove('spinning')
      }
    }
  }
  content.querySelector('#qsOpenFullBtn').onclick = () => {
    closeSheet()
    saveState()
    window.location.href = '/settings'
  }
}

function openFullSettingsSheet(tab = 'account') {
  saveState()
  window.location.href = `/settings?tab=${encodeURIComponent(tab || 'account')}`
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
    : (type === 'about' ? (LEGAL?.getAboutUsHtml?.() || '') : (LEGAL?.getPrivacyPolicyHtml?.() || ''))
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  returnToSettings = Boolean(backToSettings)
  sheet.classList.add('full')
  sheet.classList.remove('tall', 'fixed-scroll', 'lock-scroll')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;position:sticky;top:0;background:var(--paper);padding:4px 0 10px;z-index:2;border-bottom:1px solid var(--line)">
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button class="chip-btn ${type === 'privacy' ? 'on' : ''}" id="legTabPriv">Privacy</button>
        <button class="chip-btn ${type === 'terms' ? 'on' : ''}" id="legTabTerms">Terms</button>
        <button class="chip-btn ${type === 'about' ? 'on' : ''}" id="legTabAbout">About</button>
        <button class="chip-btn" id="legPdfBtn" title="Download PDF">${ms('picture_as_pdf', 'ms-xs')} PDF</button>
      </div>
      <button class="sheet-icon-btn" id="legCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div style="padding:10px 0 32px">${html}</div>
  `
  sheet.style.transform = ''
  sheet.scrollTop = 0
  bd.classList.add('open')
  content.querySelector('#legCloseBtn').onclick = () => closeSheet()
  content.querySelector('#legTabPriv').onclick = () => openLegalSheet('privacy', backToSettings)
  content.querySelector('#legTabTerms').onclick = () => openLegalSheet('terms', backToSettings)
  content.querySelector('#legTabAbout').onclick = () => openLegalSheet('about', backToSettings)
  content.querySelector('#legPdfBtn').onclick = () => LEGAL?.downloadLegalPdf?.(type)
}

