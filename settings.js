;(() => {
const { DEFAULT_STATE, INTEREST_OPTIONS } = window.VOCABULUM_DATA
const DB = window.VOCABULUM_DB
const LEGAL = window.VOCABULUM_LEGAL

const STORAGE_KEY = 'vocabulum_pwa_v2'
const APP_VERSION = '1.1.12'
const APP_BUILD = 'vocabulum-pwa-v122'
const STAGES = ['Foundational', 'Developing', 'Intermediate', 'Proficient', 'Advanced', 'Mastery']
const APP_ICONS = [
  { id: 'terracotta', label: 'Terracotta' },
  { id: 'dark', label: 'Dark' },
  { id: 'classic', label: 'Ink' },
  { id: 'mesa', label: 'Mesa' }
]

let state = loadState()
let activeTab = (new URLSearchParams(window.location.search).get('tab') || 'account').toLowerCase()
if (!['account', 'personalization', 'notifications', 'classes', 'about'].includes(activeTab)) activeTab = 'account'
let updateStatus = ''
let updateAvailable = false
let devTapCount = 0
let devUnlocked = false
let legalView = '' // '' | 'privacy' | 'terms'
let mfaState = { loaded: false, enabled: false, factorId: '', enroll: null }

function ms(name, cls = '') {
  return `<span class="material-symbols-rounded ${cls}" aria-hidden="true">${name}</span>`
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

function showToast(msg) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(showToast._t)
  showToast._t = setTimeout(() => el.classList.remove('show'), 2400)
}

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

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  if (DB?.getUser?.()) DB.pushUserState(state)
}

function getAppIconUrl(size = 192) {
  const id = state.appIcon || 'terracotta'
  return `assets/icon-${id}-${size}.png?v=122`
}
function getSealLogoUrl(size = 192) {
  const id = state.appIcon || 'terracotta'
  return `assets/logos/seal/${id}/vocabulum-${id}-${size}.png?v=122`
}

function applyTheme() {
  const pref = state.theme || 'system'
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  const hex = dark ? '#161310' : '#efe5cf'
  document.documentElement.style.backgroundColor = hex
  document.body.style.backgroundColor = hex
  const fav = document.querySelector('link[rel="icon"]')
  if (fav) fav.href = getAppIconUrl(192)
}

function getDisplayName() {
  const full = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ').trim()
  return full || 'Your Name'
}

function getNotifState() {
  if (!('Notification' in window)) return 'unsupported'
  return Notification.permission
}

function render() {
  applyTheme()
  const root = document.getElementById('settingsPageRoot')
  if (!root) return
  const isDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
  document.body.classList.toggle('desktop-mode', isDesk)
  const isTeacher = state.role === 'teacher'
  const user = DB?.getUser?.()
  const perm = getNotifState()
  const chosenIds = Array.isArray(state.profile.interests) ? state.profile.interests : []
  const backUrl = isTeacher ? '/teacher' : '/app'

  const appLinks = isTeacher ? [
    { href: '/teacher', icon: 'groups', label: 'Classes' },
    { href: '/teacher/add', icon: 'add_circle', label: 'Assign' }
  ] : [
    { href: '/app', icon: 'home', label: 'Home' },
    { href: '/app/saved', icon: 'bookmark', label: 'Saved' },
    { href: '/app/classes', icon: 'groups', label: 'Classes' },
    { href: '/app/profile', icon: 'person', label: 'Profile' }
  ]

  const setTabs = [
    { id: 'account', icon: 'person', label: 'Account' },
    { id: 'personalization', icon: 'palette', label: 'Personalization' },
    { id: 'notifications', icon: 'notifications_active', label: 'Notifications' },
    { id: 'classes', icon: 'groups', label: 'Classes & School' },
    { id: 'about', icon: 'info', label: 'About & Legal' }
  ]

  const titles = {
    account: ['ACCOUNT', 'Account & Security'],
    personalization: ['PERSONALIZATION', 'Appearance & Learning'],
    notifications: ['NOTIFICATIONS', 'Alerts & Reminders'],
    classes: ['CLASSES & SCHOOL', 'School & Sync'],
    about: ['ABOUT & LEGAL', 'About Vocabulum']
  }
  const [eyebrow, title] = titles[activeTab] || titles.account

  let bodyHtml = ''
  if (legalView) {
    const html = legalView === 'terms' ? (LEGAL?.getTermsOfServiceHtml?.() || '') : (LEGAL?.getPrivacyPolicyHtml?.() || '')
    bodyHtml = `
      <div class="dk-top">
        <div>
          <div class="app-eyebrow">LEGAL</div>
          <h1 class="dk-h1">${legalView === 'terms' ? 'Terms of Service' : 'Privacy Policy'}</h1>
        </div>
        <button class="app-btn" id="setCloseLegalBtn" style="flex:none;padding:9px 15px">${ms('arrow_back', 'ms-sm')} Back to Settings</button>
      </div>
      <div class="app-card" style="padding:22px 24px;line-height:1.6">${html}</div>
    `
  } else if (activeTab === 'account') {
    bodyHtml = `
      <div class="dk-home-grid">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
            <div class="app-eyebrow set-label">${ms('verified_user', 'ms-xs')} Signed-In Account</div>
            <div class="prof-info-row"><span class="k">${ms('mail', 'ms-xs')} Email</span><span class="v">${escapeHtml(user?.email || 'Not signed in')}</span></div>
            <div class="prof-info-row"><span class="k">${ms('person', 'ms-xs')} Display Name</span><span class="v">${escapeHtml(getDisplayName())}</span></div>
            <div class="prof-info-row"><span class="k">${ms('alternate_email', 'ms-xs')} Username</span><span class="v">@${escapeHtml(state.profile.username || 'none')}</span></div>
            <div class="app-btns" style="margin-top:2px">
              <button class="app-btn" id="setSyncNowBtn">${ms('sync', 'ms-sm')} Sync Now</button>
              <button class="app-btn" id="setSignOutBtn" style="color:var(--red)">${ms('logout', 'ms-sm')} Sign Out</button>
            </div>
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('lock', 'ms-xs')} Change Password</div>
            <div class="app-pos">Update your Vocabulum password (minimum 6 characters).</div>
            <input class="app-input" id="setNewPassInp" type="password" placeholder="New password">
            <input class="app-input" id="setConfPassInp" type="password" placeholder="Confirm new password">
            <button class="app-btn p" id="setSavePassBtn" style="align-self:flex-start;flex:none;padding:9px 18px">${ms('key', 'ms-sm')} Update Password</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div class="app-eyebrow set-label">${ms('security', 'ms-xs')} Two-Factor Authentication (MFA)</div>
              <span class="app-pill ${mfaState.enabled ? '' : 'red'}" style="font-size:11px">${mfaState.enabled ? 'Enabled' : 'Off'}</span>
            </div>
            ${mfaState.enroll ? `
              <div class="app-pos" style="line-height:1.45">Scan this QR code with Google Authenticator, Apple Passwords, or Authy, then enter the 6-digit code below:</div>
              <div style="display:flex;justify-content:center;padding:10px;background:#fff;border-radius:14px;border:1px solid var(--line);align-self:center">
                <img src="${mfaState.enroll.qrCode}" alt="2FA QR Code" style="width:164px;height:164px;display:block">
              </div>
              <div class="app-pos" style="font-size:11.5px;word-break:break-all">Manual key: <b class="mono">${escapeHtml(mfaState.enroll.secret)}</b></div>
              <div style="display:flex;gap:8px">
                <input class="app-input mono" id="setMfaCodeInp" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="flex:1">
                <button class="app-btn p" id="setMfaVerifyBtn" style="flex:none;padding:0 16px">Verify</button>
              </div>
              <button class="app-btn" id="setMfaCancelBtn" style="width:100%">Cancel Setup</button>
            ` : mfaState.enabled ? `
              <div class="app-pos" style="line-height:1.5">Your account is protected with an authenticator app. You'll be prompted for a 6-digit code whenever you sign in.</div>
              <button class="app-btn" id="setMfaDisableBtn" style="align-self:flex-start;flex:none;padding:9px 16px;color:var(--red);border-color:rgba(184,74,54,.35)">${ms('gpp_bad', 'ms-sm')} Disable 2FA</button>
            ` : `
              <div class="app-pos" style="line-height:1.5">Add an extra layer of protection with a 6-digit authenticator app code on sign-in.</div>
              <button class="app-btn p" id="setMfaEnableBtn" style="align-self:flex-start;flex:none;padding:9px 16px">${ms('verified_user', 'ms-sm')} Enable 2FA</button>
            `}
          </div>

          <div class="app-card danger-zone-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Danger Zone</div>
            <div class="serif" style="font-size:21px;line-height:1.2">Delete Account</div>
            <div class="app-pos" style="line-height:1.5">Permanently deletes your account, saved sets, progress, and <b>every class you created as a teacher</b>. Students will immediately stop seeing deleted classes.</div>
            <input class="app-input" id="setDelAcctInp" placeholder="Type DELETE to confirm">
            <button class="app-btn" id="setDelAcctBtn" style="width:100%;color:var(--red);border-color:var(--red)">${ms('delete_forever', 'ms-sm')} Delete Account Permanently</button>
          </div>
        </div>
      </div>
    `
  } else if (activeTab === 'personalization') {
    bodyHtml = `
      <div class="dk-home-grid">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('palette', 'ms-xs')} Appearance</div>
            <div class="app-seg">
              <button class="${(state.theme || 'system') === 'system' ? 'on' : ''}" data-set-theme="system">${ms('contrast', 'ms-xs')}System</button>
              <button class="${state.theme === 'light' ? 'on' : ''}" data-set-theme="light">${ms('light_mode', 'ms-xs')}Light</button>
              <button class="${state.theme === 'dark' ? 'on' : ''}" data-set-theme="dark">${ms('dark_mode', 'ms-xs')}Dark</button>
            </div>
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('apps', 'ms-xs')} ${isDesk ? 'Website Icon' : 'App Icon'}</div>
            <div class="icon-picker-grid">
              ${APP_ICONS.map(ic => `
                <button class="icon-opt ${(state.appIcon || 'terracotta') === ic.id ? 'on' : ''}" data-set-icon="${ic.id}">
                  <img src="assets/icon-${ic.id}-192.png?v=122" alt="${ic.label}">
                  <span>${ic.label}</span>
                </button>
              `).join('')}
            </div>
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('speed', 'ms-xs')} ${state.role === 'teacher' ? 'Grade Level Taught' : 'English Level'}</div>
            <select class="app-select" id="setStageSel">
              ${(state.role === 'teacher' ? ['Elementary', 'Middle School', 'High School', 'College'] : STAGES).map(s => `<option value="${s}" ${(state.profile.ageGroup || (state.role === 'teacher' ? 'High School' : 'Intermediate')) === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
          <div class="app-eyebrow set-label">${ms('interests', 'ms-xs')} Interests (${chosenIds.length} Selected)</div>
          <div class="dk-int-grid" style="grid-template-columns:repeat(${isDesk ? 3 : 2},1fr)">
            ${INTEREST_OPTIONS.map(opt => `
              <button class="interest-box ${chosenIds.includes(opt.id) ? 'on' : ''}" data-set-int="${opt.id}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(opt.label)}</button>
            `).join('')}
          </div>
        </div>
      </div>
    `
  } else if (activeTab === 'notifications') {
    bodyHtml = `
      <div class="dk-home-grid">
        <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
          <div class="app-eyebrow set-label">${ms('notifications_active', 'ms-xs')} Daily Reminders (${(state.reminders || []).filter(r => r.enabled).length} Active)</div>
          ${(state.reminders || []).length ? state.reminders.map(r => `
            <div class="about-row">
              <span><b>${escapeHtml(r.time)}</b> <small style="color:var(--mute)">${escapeHtml(r.wordLabel ? `Word: ${r.wordLabel}` : (Array.isArray(r.topics) ? r.topics.join(', ') : 'All topics'))}</small></span>
              <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-set-remtog="${escapeHtml(r.id)}" aria-label="Toggle reminder"></button>
            </div>
          `).join('') : `<div class="app-pos">No reminders configured yet. Open Reminders from Home to add one.</div>`}
        </div>
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
          <div class="app-eyebrow set-label">${ms('notifications', 'ms-xs')} Push Notification Status</div>
          <div class="prof-info-row"><span class="k">Permission</span><span class="v" style="text-transform:capitalize">${escapeHtml(perm)}</span></div>
          ${perm !== 'granted' ? `<button class="app-btn p" id="setEnableNotifBtn" style="width:100%">${ms('notifications_active', 'ms-sm')} Enable Notifications</button>` : `<div class="app-pos">Background reminders and class invitations are enabled on this device.</div>`}
        </div>
      </div>
    `
  } else if (activeTab === 'classes') {
    bodyHtml = `
      <div class="dk-home-grid">
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
          <div class="app-eyebrow set-label">${ms('account_balance', 'ms-xs')} School &amp; Role</div>
          <div class="prof-info-row"><span class="k">School</span><span class="v">${escapeHtml(state.profile.school || 'Not connected')}</span></div>
          <div class="prof-info-row"><span class="k">Account Role</span><span class="v" style="text-transform:capitalize">${escapeHtml(state.role || 'student')}</span></div>
          <div class="prof-info-row"><span class="k">${isTeacher ? 'Active Classes' : 'Joined Classes'}</span><span class="v">${isTeacher ? (state.teacherClasses || []).length : (state.joinedClasses || []).length}</span></div>
          <a class="app-btn p" href="${isTeacher ? '/teacher' : '/app/classes'}" style="text-decoration:none;width:100%">${ms('groups', 'ms-sm')} Open Classes</a>
        </div>
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
          <div class="app-eyebrow set-label">${ms('sync', 'ms-xs')} Class Sync</div>
          <div class="app-pos" style="line-height:1.5">Books, sets, syllabus groups, and rosters sync with Supabase. If a teacher removes you from a class or deletes their account, those classes are automatically cleared from your account.</div>
        </div>
      </div>
    `
  } else {
    bodyHtml = `
      <div class="dk-home-grid">
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;align-items:center;gap:12px">
            <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="width:48px;height:48px;border:none;border-radius:0;background:transparent">
            <div>
              <div class="serif" style="font-size:20px;line-height:1.15">Vocabulum</div>
              <div class="app-pos" style="margin-top:2px">Daily English &amp; curriculum vocabulary</div>
            </div>
          </div>
          <div class="about-row" id="setVerRow" style="cursor:pointer"><span>${ms('tag', 'ms-sm ms-mute')} Version</span><span class="mono">v${APP_VERSION}</span></div>
          <div class="about-row"><span>${ms('build', 'ms-sm ms-mute')} Build</span><span class="mono">${APP_BUILD.replace('vocabulum-pwa-', '')}</span></div>
          <div class="about-row"><span>${ms('cloud', 'ms-sm ms-mute')} Cloud</span><span>${escapeHtml(DB ? DB.getStatusLabel() : 'Local Only')}</span></div>
          ${updateStatus ? `<div class="app-pos" style="color:${updateAvailable ? 'var(--red)' : 'var(--mute)'}">${escapeHtml(updateStatus)}</div>` : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
            <button class="app-btn" id="setChkUpdBtn" style="flex:1">${ms('refresh', 'ms-sm')} Check for Updates</button>
            ${updateAvailable ? `<button class="app-btn p" id="setAppUpdBtn" style="flex:1">${ms('system_update', 'ms-sm')} Update Now</button>` : ''}
          </div>
          <div class="app-btns" style="margin-top:2px">
            <button class="app-btn" id="setPrivBtn">${ms('shield', 'ms-xs')} Privacy Policy</button>
            <button class="app-btn" id="setTermsBtn">${ms('gavel', 'ms-xs')} Terms of Service</button>
          </div>
        </div>
        ${devUnlocked ? `
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow set-label">${ms('terminal', 'ms-xs')} Dev Tools</div>
              <button class="chip-btn" id="setHideDevBtn">Hide</button>
            </div>
            <button class="app-btn p" id="setSwitchRoleBtn" style="width:100%">${ms(isTeacher ? 'school' : 'co_present', 'ms-sm')} Switch to ${isTeacher ? 'Student' : 'Teacher'} UI</button>
            ${isTeacher ? `<button class="app-btn ${state.districtPlan ? 'saved' : ''}" id="setDistPlanBtn" style="width:100%">District Plan: ${state.districtPlan ? 'ON' : 'OFF'}</button>` : ''}
          </div>
        ` : `
          <div class="app-card" style="display:flex;flex-direction:column;gap:8px;justify-content:center">
            <div class="app-eyebrow set-label">${ms('verified', 'ms-xs')} Zero-Bloat Learning</div>
            <div class="app-pos" style="line-height:1.5">Vocabulum is free for teachers and students, with zero ads and U.S. student privacy compliance (FERPA / COPPA).</div>
          </div>
        `}
      </div>
    `
  }

  if (isDesk) {
    root.innerHTML = `
      <div class="desktop-shell active">
        <aside class="dk-sidebar">
          <div class="dk-brand">
            <a class="dk-logo-btn" href="${backUrl}" style="text-decoration:none">
              <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="border:none;border-radius:0;background:transparent">
            </a>
            <div class="dk-brand-text">
              <div class="serif" style="font-size:20px;line-height:1.1">Vocabulum</div>
              <div class="app-pos" style="font-size:11px">${isTeacher ? 'Teacher Studio' : 'for Desktop'}</div>
            </div>
          </div>
          <nav class="dk-nav">
            ${appLinks.map(l => `
              <a class="dk-nav-btn" href="${l.href}" style="text-decoration:none">
                ${ms(l.icon, 'ms-sm')}
                <span class="dk-nav-label" style="flex:1;text-align:left">${l.label}</span>
              </a>
            `).join('')}
            <div class="dk-side-divider"></div>
            <div class="dk-side-subhead">Settings</div>
            ${setTabs.map(t => `
              <button class="dk-nav-btn ${!legalView && activeTab === t.id ? 'on' : ''}" data-tab="${t.id}">
                ${ms(t.icon, 'ms-sm')}
                <span class="dk-nav-label" style="flex:1;text-align:left">${t.label}</span>
              </button>
            `).join('')}
          </nav>
        </aside>
        <main class="dk-main">
          <div class="dk-inner">
            ${!legalView ? `
              <div class="dk-top">
                <div>
                  <div class="app-eyebrow">${eyebrow}</div>
                  <h1 class="dk-h1">${title}</h1>
                </div>
                <a class="app-btn" href="${backUrl}" style="flex:none;padding:9px 15px;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back to App</a>
              </div>
            ` : ''}
            ${bodyHtml}
          </div>
        </main>
      </div>
    `
  } else {
    root.innerHTML = `
      <div class="mob-set-shell">
        <div class="mob-set-head">
          <a class="detail-back" href="${backUrl}" style="margin:0;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back</a>
          <div class="app-brand" style="font-size:21px">Settings</div>
          <span style="width:54px"></span>
        </div>
        ${!legalView ? `
          <div class="mob-set-tabs" role="tablist">
            ${setTabs.map(t => `<button class="unit-tab ${activeTab === t.id ? 'on' : ''}" data-tab="${t.id}">${ms(t.icon, 'ms-xs')} ${t.label}</button>`).join('')}
          </div>
          <div>
            <div class="app-eyebrow">${eyebrow}</div>
            <div class="serif" style="font-size:25px;line-height:1.15;margin-top:2px">${title}</div>
          </div>
        ` : ''}
        <div class="mob-set-body">${bodyHtml}</div>
      </div>
    `
  }

  root.querySelectorAll('[data-tab]').forEach(btn => {
    btn.onclick = () => {
      legalView = ''
      activeTab = btn.dataset.tab
      history.replaceState(null, '', `/settings?tab=${activeTab}`)
      render()
    }
  })
  const closeLegal = root.querySelector('#setCloseLegalBtn')
  if (closeLegal) closeLegal.onclick = () => { legalView = ''; render() }
  const syncBtn = root.querySelector('#setSyncNowBtn')
  if (syncBtn) syncBtn.onclick = async () => {
    if (!DB?.getUser?.()) return showToast('Not signed in')
    await DB.pushUserState(state)
    showToast('Synced to cloud')
  }
  const outBtn = root.querySelector('#setSignOutBtn')
  if (outBtn) outBtn.onclick = async () => {
    await DB?.signOut?.()
    window.location.href = '/'
  }
  const passBtn = root.querySelector('#setSavePassBtn')
  if (passBtn) passBtn.onclick = async () => {
    const p1 = root.querySelector('#setNewPassInp')?.value || ''
    const p2 = root.querySelector('#setConfPassInp')?.value || ''
    if (p1.length < 6) return showToast('Password must be 6+ characters')
    if (p1 !== p2) return showToast('Passwords do not match')
    passBtn.disabled = true; passBtn.textContent = 'Updating...'
    const res = await DB.updatePassword(p1)
    passBtn.disabled = false; passBtn.innerHTML = `${ms('key', 'ms-sm')} Update Password`
    if (res?.error) showToast(res.error)
    else {
      if (root.querySelector('#setNewPassInp')) root.querySelector('#setNewPassInp').value = ''
      if (root.querySelector('#setConfPassInp')) root.querySelector('#setConfPassInp').value = ''
      showToast('Password updated! Security alert sent to your email')
    }
  }
  const mfaEnBtn = root.querySelector('#setMfaEnableBtn')
  if (mfaEnBtn) mfaEnBtn.onclick = async () => {
    mfaEnBtn.disabled = true
    const res = await DB.enrollMfa()
    mfaEnBtn.disabled = false
    if (res?.error) return showToast(res.error)
    mfaState.enroll = res
    render()
  }
  const mfaCanBtn = root.querySelector('#setMfaCancelBtn')
  if (mfaCanBtn) mfaCanBtn.onclick = () => { mfaState.enroll = null; render() }
  const mfaVerBtn = root.querySelector('#setMfaVerifyBtn')
  if (mfaVerBtn) mfaVerBtn.onclick = async () => {
    const code = (root.querySelector('#setMfaCodeInp')?.value || '').trim()
    if (code.length < 6) return showToast('Enter the 6-digit code')
    mfaVerBtn.disabled = true
    const res = await DB.verifyMfaEnrollment(mfaState.enroll?.factorId, code)
    mfaVerBtn.disabled = false
    if (res?.error) return showToast(res.error)
    mfaState = { loaded: true, enabled: true, factorId: mfaState.enroll?.factorId || '', enroll: null }
    render()
    showToast('2FA enabled! Security alert sent to your email')
  }
  const mfaDisBtn = root.querySelector('#setMfaDisableBtn')
  if (mfaDisBtn) mfaDisBtn.onclick = async () => {
    mfaDisBtn.disabled = true
    const res = await DB.unenrollMfa(mfaState.factorId)
    mfaDisBtn.disabled = false
    if (res?.error) return showToast(res.error)
    mfaState = { loaded: true, enabled: false, factorId: '', enroll: null }
    render()
    showToast('2FA disabled')
  }
  if (!mfaState.loaded && DB?.getUser?.() && DB?.getMfaStatus) {
    mfaState.loaded = true
    DB.getMfaStatus().then(st => {
      mfaState.enabled = Boolean(st?.enabled)
      mfaState.factorId = st?.factorId || ''
      render()
    }).catch(() => {})
  }
  const delBtn = root.querySelector('#setDelAcctBtn')
  if (delBtn) delBtn.onclick = async () => {
    const v = (root.querySelector('#setDelAcctInp')?.value || '').trim()
    if (v !== 'DELETE') return showToast('Type DELETE to confirm')
    if (typeof DB?.deleteAccount !== 'function') {
      showToast('App updating - reloading...')
      window.location.reload()
      return
    }
    delBtn.disabled = true; delBtn.textContent = 'Deleting...'
    const res = await DB.deleteAccount()
    if (res?.error) { delBtn.disabled = false; delBtn.textContent = 'Delete Account Permanently'; showToast(res.error); return }
    localStorage.removeItem(STORAGE_KEY)
    window.location.href = '/'
  }
  root.querySelectorAll('[data-set-theme]').forEach(btn => {
    btn.onclick = () => { state.theme = btn.dataset.setTheme; saveState(); render() }
  })
  root.querySelectorAll('[data-set-icon]').forEach(btn => {
    btn.onclick = () => { state.appIcon = btn.dataset.setIcon; saveState(); render() }
  })
  const stgSel = root.querySelector('#setStageSel')
  if (stgSel) stgSel.onchange = e => { state.profile.ageGroup = e.target.value; saveState(); showToast('Level updated') }
  root.querySelectorAll('[data-set-int]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.setInt
      const cur = Array.isArray(state.profile.interests) ? state.profile.interests : []
      state.profile.interests = cur.includes(id) ? (cur.length > 1 ? cur.filter(x => x !== id) : cur) : [...cur, id]
      saveState(); render()
    }
  })
  root.querySelectorAll('[data-set-remtog]').forEach(btn => {
    btn.onclick = () => {
      const r = (state.reminders || []).find(x => x.id === btn.dataset.setRemtog)
      if (r) { r.enabled = !r.enabled; saveState(); render() }
    }
  })
  const enN = root.querySelector('#setEnableNotifBtn')
  if (enN) enN.onclick = async () => {
    if ('Notification' in window) await Notification.requestPermission()
    render()
  }
  const chkUpd = root.querySelector('#setChkUpdBtn')
  if (chkUpd) chkUpd.onclick = async () => {
    updateStatus = 'Checking...'
    render()
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.()
      if (reg) await reg.update()
      if (reg?.waiting) { updateAvailable = true; updateStatus = 'Update ready to install.' }
      else { updateAvailable = false; updateStatus = `Up to date (v${APP_VERSION}).` }
    } catch {
      updateStatus = `Running v${APP_VERSION}.`
    }
    render()
  }
  const appUpd = root.querySelector('#setAppUpdBtn')
  if (appUpd) appUpd.onclick = async () => {
    const reg = await navigator.serviceWorker?.getRegistration?.()
    if (reg?.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' })
    setTimeout(() => window.location.reload(), 300)
  }
  const pBtn = root.querySelector('#setPrivBtn')
  if (pBtn) pBtn.onclick = () => { legalView = 'privacy'; render() }
  const tBtn = root.querySelector('#setTermsBtn')
  if (tBtn) tBtn.onclick = () => { legalView = 'terms'; render() }
  const vRow = root.querySelector('#setVerRow')
  if (vRow) vRow.onclick = () => {
    devTapCount++
    if (devTapCount >= 5) { devTapCount = 0; devUnlocked = true; showToast('Dev Tools unlocked'); render() }
  }
  const hDev = root.querySelector('#setHideDevBtn')
  if (hDev) hDev.onclick = () => { devUnlocked = false; render() }
  const swRole = root.querySelector('#setSwitchRoleBtn')
  if (swRole) swRole.onclick = () => {
    state.role = state.role === 'teacher' ? 'student' : 'teacher'
    saveState()
    window.location.href = state.role === 'teacher' ? '/teacher' : '/app'
  }
  const dPlan = root.querySelector('#setDistPlanBtn')
  if (dPlan) dPlan.onclick = () => { state.districtPlan = !state.districtPlan; saveState(); render() }
}

async function boot() {
  applyTheme()
  if (DB?.initAuth) {
    await DB.initAuth(() => render())
  }
  render()
  window.addEventListener('resize', render)
}

boot()
})()
