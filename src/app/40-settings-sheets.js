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
  const isDesk = document.body.classList.contains('desktop-mode')
  if (!isDesk) {
    saveState()
    window.location.href = '/settings'
    return
  }
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')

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

      <div class="dk-modal-col" style="justify-content:space-between">
        <div style="display:flex;flex-direction:column;gap:8px">
          <div class="app-pos set-label">${ms('settings', 'ms-xs')} ACCOUNT &amp; PREFERENCES</div>
          <div class="app-pos" style="font-size:12.5px;line-height:1.45">Manage your profile, interests, reminders, accessibility, security, and offline packs in Settings.</div>
          <button class="app-btn p" id="qsOpenFullBtn" style="width:100%">${ms('settings', 'ms-sm')} All Settings →</button>
        </div>
        ${(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin) ? `
          <div style="padding-top:10px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px">
            ${adminStatus.isPlatformAdmin ? `
              <button type="button" class="app-btn" id="qsSwitchRoleBtn" style="width:100%">${ms(state.role === 'teacher' ? 'school' : 'co_present', 'ms-sm')} Switch to ${state.role === 'teacher' ? 'Student' : 'Teacher'} UI</button>
            ` : ''}
            <a class="app-btn" href="${adminStatus.isPlatformAdmin ? '/admin' : '/school-admin'}" style="width:100%;text-decoration:none;color:var(--red);border-color:var(--red)">${ms('admin_panel_settings', 'ms-sm')} ${adminStatus.isPlatformAdmin ? 'Owner Admin Console' : 'School Admin Console'}</a>
          </div>
        ` : ''}
      </div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#qsCloseBtn').onclick = closeSheet
  content.querySelectorAll('[data-qs-icon]').forEach(btn => {
    btn.onclick = () => { selectAppIcon(btn.dataset.qsIcon); renderAll(); openSettingsSheet() }
  })
  const qsSwitchRoleBtn = content.querySelector('#qsSwitchRoleBtn')
  if (qsSwitchRoleBtn) qsSwitchRoleBtn.onclick = () => {
    switchRoleWithReload(state.role === 'teacher' ? 'student' : 'teacher')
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

