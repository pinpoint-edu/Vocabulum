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
                <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}-512.png?v=153" alt="${ic.label}" width="64" height="64" decoding="async">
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
          ${adminStatus.isPlatformAdmin ? `
            <button type="button" class="app-btn" id="qsSwitchRoleBtn" style="width:100%">${ms(state.role === 'teacher' ? 'school' : 'co_present', 'ms-sm')} Switch to ${state.role === 'teacher' ? 'Student' : 'Teacher'} UI</button>
          ` : ''}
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
  const qsSwitchRoleBtn = content.querySelector('#qsSwitchRoleBtn')
  if (qsSwitchRoleBtn) qsSwitchRoleBtn.onclick = () => {
    switchRoleWithReload(state.role === 'teacher' ? 'student' : 'teacher')
  }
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
              <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}-512.png?v=153" alt="${ic.label}" width="64" height="64" decoding="async">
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

