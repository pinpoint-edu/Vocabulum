;(() => {
const { DEFAULT_STATE, INTEREST_OPTIONS } = window.VOCABULUM_DATA
const DB = window.VOCABULUM_DB
const LEGAL = window.VOCABULUM_LEGAL

const STORAGE_KEY = 'vocabulum_pwa_v2'
const OFFLINE_PACKS_KEY = 'vocabulum_offline_packs_v1'
const OFFLINE_CACHE_NAME = 'vocabulum-offline-packs-v1'
const APP_VERSION = '1.4.21'
const APP_BUILD = 'vocabulum-pwa-v269'
const STAGES = ['Foundational', 'Developing', 'Intermediate', 'Proficient', 'Advanced', 'Mastery']
const TEACHER_STAGES = ['Elementary', 'Middle School', 'High School', 'College']
const APP_ICONS = [
  { id: 'mesa', label: 'Mesa' },
  { id: 'classic', label: 'Ink' },
  { id: 'terracotta', label: 'Terracotta' },
  { id: 'dark', label: 'Dark' }
]
const VALID_TABS = ['account', 'auth', 'personalization', 'accessibility', 'notifications', 'classes', 'about']

let state = loadState()
const initParams = new URLSearchParams(window.location.search)
const rawTabParam = (initParams.get('tab') || '').toLowerCase()
let activeTab = VALID_TABS.includes(rawTabParam) ? rawTabParam : 'account'
let mobSection = VALID_TABS.includes(rawTabParam) ? rawTabParam : ''
const linkedProviderParam = initParams.get('linked') || ''
if (linkedProviderParam) {
  history.replaceState(null, '', `/settings?tab=${activeTab}`)
}

let lastIsDesk = null
let updateStatus = ''
let updateAvailable = false
let legalView = ''
let adminStatus = { isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
let secEvents = []
let offlinePacks = loadOfflinePacks()
let authState = {
  loaded: false,
  loading: false,
  email: '',
  identities: [],
  hasEmailIdentity: false,
  hasGoogle: false,
  googleIdentity: null,
  emailIdentity: null,
  passkeys: []
}

function ms(name, cls = '') {
  return `<span class="material-symbols-rounded ${cls}" data-ic="${name}" aria-hidden="true">${name}</span>`
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

function cleanUsername(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)
}

function showToast(msg) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(showToast._t)
  showToast._t = setTimeout(() => el.classList.remove('show'), 2600)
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
  try {
    localStorage.setItem('vocabulum_shared_device', Number(state.idleLockMin || 0) > 0 ? '1' : '0')
  } catch {}
  if (DB?.getUser?.()) DB.pushUserState(state)
}

function loadOfflinePacks() {
  try {
    const raw = JSON.parse(localStorage.getItem(OFFLINE_PACKS_KEY) || '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

function saveOfflinePacks() {
  try { localStorage.setItem(OFFLINE_PACKS_KEY, JSON.stringify(offlinePacks)) } catch {}
}

function getResolvedTheme() {
  const pref = state.theme || 'system'
  if (pref === 'mesa') return 'mesa'
  if (pref === 'dark' || (pref === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) return 'dark'
  return 'light'
}

function getActiveIconId() {
  const resolved = getResolvedTheme()
  if (resolved === 'dark') return 'dark'
  if (resolved === 'mesa') return 'terracotta'
  return state.appIcon === 'classic' ? 'classic' : 'mesa'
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
  return `assets/logos/seal/${id}/vocabulum-${id}.svg?v=153`
}

function getWordmarkHtml(height = 36) {
  const id = getActiveIconId()
  if (window.VOCABULUM_WORDMARK?.renderWordmark) return window.VOCABULUM_WORDMARK.renderWordmark(id, height)
  return `<span class="serif">Vocabulum</span>`
}

function applyAccessibility() {
  const doc = document.documentElement
  doc.dataset.dyslexia = state.dyslexiaMode ? '1' : '0'
  doc.dataset.fontScale = String(state.fontScale || 100)
  doc.dataset.highContrast = state.highContrast ? '1' : '0'
  doc.dataset.reducedMotion = state.reducedMotion ? '1' : '0'
}

function applyTheme() {
  const resolved = getResolvedTheme()
  document.documentElement.setAttribute('data-theme', resolved)
  document.documentElement.setAttribute('data-accent', (resolved === 'light' && state.appIcon === 'classic') ? 'ink' : 'mesa')
  const hex = resolved === 'dark' ? '#161310' : (resolved === 'mesa' ? '#8a3122' : '#efe5cf')
  document.documentElement.style.backgroundColor = hex
  document.body.style.backgroundColor = hex
  const favSvg = document.querySelector('link[rel="icon"][type="image/svg+xml"]')
  if (favSvg) favSvg.href = getAppIconSvgUrl()
  const favPng = document.querySelector('link[rel="icon"][type="image/png"]')
  if (favPng) favPng.href = getAppIconUrl(192)
  applyAccessibility()
}

function getDisplayName() {
  const full = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ').trim()
  return full || 'Your Name'
}

function getInitials() {
  const f = (state.profile.firstName || '').trim()[0] || ''
  const l = (state.profile.lastName || '').trim()[0] || ''
  return (f + l).toUpperCase() || 'V'
}

function getNotifState() {
  if (!('Notification' in window)) return 'unsupported'
  return Notification.permission
}

function isDesktopLayout() {
  return window.innerWidth >= 860 && !(window.navigator.standalone === true)
}

async function refreshAuthMethods(silent = false) {
  if (!DB?.getUser?.() || !DB?.getAuthMethods) return
  if (authState.loading) return
  authState.loading = true
  try {
    const [info, events] = await Promise.all([
      DB.getAuthMethods(),
      DB.getSecurityEvents ? DB.getSecurityEvents(15) : Promise.resolve([])
    ])
    authState = { ...info, loaded: true, loading: false }
    secEvents = Array.isArray(events) ? events : []
    if (!silent) render()
  } catch {
    authState.loading = false
  }
}

function renderAccountTab(user) {
  const avatar = state.profile.avatar
    ? `<img src="${escapeHtml(state.profile.avatar)}" alt="${escapeHtml(getDisplayName())}" class="set-avatar-img">`
    : `<div class="set-avatar-fallback">${escapeHtml(getInitials())}</div>`

  if (!user) {
    return `
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px;max-width:520px">
        <div class="app-eyebrow set-label">${ms('lock', 'ms-xs')} Not Signed In</div>
        <div class="serif" style="font-size:24px;line-height:1.15">Sign in to manage your account</div>
        <div class="app-pos" style="line-height:1.5">Sign in on Vocabulum to sync your profile, connected login methods, classes, and reminders.</div>
        <a class="app-btn p" href="/login" style="text-decoration:none;align-self:flex-start;padding:10px 18px">${ms('login', 'ms-sm')} Go to Sign In</a>
      </div>
    `
  }

  return `
    <div class="set-stack">
      <div class="app-card set-profile-banner">
        <div class="set-profile-id">
          ${avatar}
          <div style="min-width:0">
            <div class="serif" style="font-size:22px;line-height:1.15">${escapeHtml(getDisplayName())}</div>
            <div class="app-pos" style="font-size:13px;margin-top:2px">@${escapeHtml(state.profile.username || 'none')} · ${escapeHtml(user.email || '')}</div>
          </div>
        </div>
        <div class="set-profile-actions">
          ${(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin) ? `
            <a class="app-btn p" href="/admin" style="text-decoration:none">${ms('admin_panel_settings', 'ms-sm')} ${adminStatus.isPlatformAdmin ? 'Admin' : 'District'}</a>
          ` : ''}
          <button type="button" class="app-btn" id="setSyncNowBtn">${ms('sync', 'ms-sm')} Sync</button>
          <button type="button" class="app-btn" id="setSignOutBtn" style="color:var(--red)">${ms('logout', 'ms-sm')} Sign Out</button>
        </div>
      </div>

      <div class="set-grid-2">
        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('badge', 'ms-xs')} Edit Profile</div>
          <div class="set-field-row">
            <label class="set-field">
              <span>First Name</span>
              <input class="app-input" id="setFirstInp" value="${escapeHtml(state.profile.firstName || '')}" placeholder="First name">
            </label>
            <label class="set-field">
              <span>Last Name</span>
              <input class="app-input" id="setLastInp" value="${escapeHtml(state.profile.lastName || '')}" placeholder="Last name">
            </label>
          </div>
          <label class="set-field">
            <span>Username (max 14, letters &amp; numbers)</span>
            <div class="at-input-wrap">
              <span>@</span>
              <input id="setUserInp" maxlength="14" value="${escapeHtml(state.profile.username || '')}" placeholder="username">
            </div>
            <small id="setUserStatus" class="app-pos" style="font-size:11.5px;min-height:15px"></small>
          </label>
          <button type="button" class="app-btn p" id="setSaveProfileBtn" style="align-self:flex-start;padding:9px 18px">${ms('check', 'ms-sm')} Save Profile</button>
        </div>

        <div class="set-stack">
          <div class="app-card set-card">
            <div class="app-eyebrow set-label">${ms('mail', 'ms-xs')} Email Address</div>
            <div class="app-pos" style="line-height:1.5">Current email: <b>${escapeHtml(user.email || '')}</b>. Changing your email sends a confirmation link to both addresses.</div>
            <input class="app-input" id="setNewEmailInp" type="email" placeholder="New email address">
            <button type="button" class="app-btn" id="setSaveEmailBtn" style="align-self:flex-start;padding:9px 16px">${ms('mark_email_unread', 'ms-sm')} Update Email</button>
          </div>

          <div class="app-card set-card">
            <div class="app-eyebrow set-label">${ms('download', 'ms-xs')} Your Data</div>
            <button type="button" class="app-btn" id="setExportDataBtn" style="align-self:flex-start;padding:9px 16px">${ms('file_download', 'ms-sm')} Download My Data</button>
          </div>
        </div>
      </div>

      <div class="app-card danger-zone-card set-card">
        <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Danger Zone</div>
        <div class="serif" style="font-size:20px;line-height:1.2">Delete Account</div>
        <div class="app-pos" style="line-height:1.5">Permanently deletes your account, saved sets, progress, passkeys, and <b>every class you created as a teacher</b>.</div>
        <div class="set-danger-row">
          <input class="app-input" id="setDelAcctInp" placeholder="Type DELETE to confirm">
          <button type="button" class="app-btn" id="setDelAcctBtn" style="color:var(--red);border-color:var(--red);flex:none;padding:10px 18px">${ms('delete_forever', 'ms-sm')} Delete Account</button>
        </div>
      </div>
    </div>
  `
}

function renderAuthTab(user) {
  if (!user) {
    return `
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px;max-width:520px">
        <div class="app-eyebrow set-label">${ms('verified_user', 'ms-xs')} Sign-in Methods</div>
        <div class="app-pos">Sign in first to manage your connected login methods, passkeys, and password.</div>
        <a class="app-btn p" href="/login" style="text-decoration:none;align-self:flex-start;padding:10px 18px">${ms('login', 'ms-sm')} Go to Sign In</a>
      </div>
    `
  }

  const hasGoogle = authState.hasGoogle
  const hasEmail = authState.hasEmailIdentity
  const pkCount = authState.passkeys.length
  const canUnlinkGoogle = hasGoogle && (hasEmail || pkCount > 0)
  const googleEmail = authState.googleIdentity?.identity_data?.email || user.email || ''
  const idleMin = Number(state.idleLockMin || 0)

  return `
    <div class="set-stack">
      <div class="set-summary-bar">
        <div class="set-sum-pill ${hasGoogle ? 'on' : ''}">${ms('account_circle', 'ms-xs')} Google ${hasGoogle ? 'Linked' : 'Not Linked'}</div>
        <div class="set-sum-pill ${pkCount ? 'on' : ''}">${ms('passkey', 'ms-xs')} ${pkCount} Passkey${pkCount === 1 ? '' : 's'}</div>
      </div>

      <div class="set-grid-2">
        <div class="set-stack">
          <div class="app-card set-card">
            <div class="set-card-head">
              <div class="app-eyebrow set-label">${ms('link', 'ms-xs')} Connected Accounts</div>
              <span class="app-pill ${hasGoogle ? '' : 'red'}" style="font-size:11px">${hasGoogle ? 'Connected' : 'Not Connected'}</span>
            </div>
            <div class="set-method-row">
              <div class="set-method-left">
                <div class="set-method-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-6-2.2-7-5.1H1.1v3.1C3.1 21.3 7.2 24 12 24z"/><path fill="#FBBC05" d="M5 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V6.8H1.1C.4 8.3 0 10.1 0 12s.4 3.7 1.1 5.2L5 14.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.2 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.8L5 9.9c1-3 3.8-5.1 7-5.1z"/></svg>
                </div>
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:14px">Google</div>
                  <div class="app-pos" style="font-size:12px">${hasGoogle ? escapeHtml(googleEmail) : 'Sign in with 1 click using Google'}</div>
                </div>
              </div>
              ${hasGoogle ? `
                <button type="button" class="app-btn" id="setUnlinkGoogleBtn" style="flex:none;padding:7px 12px;font-size:12.5px;${canUnlinkGoogle ? 'color:var(--red)' : ''}" ${canUnlinkGoogle ? '' : 'disabled title="Set a password or add a passkey before unlinking Google"'}>Unlink</button>
              ` : `
                <button type="button" class="app-btn p" id="setLinkGoogleBtn" style="flex:none;padding:8px 14px;font-size:12.5px">Connect</button>
              `}
            </div>
            ${hasGoogle && !canUnlinkGoogle ? `<div class="app-pos" style="font-size:11.5px">Set a password or add a passkey before unlinking Google so you never get locked out.</div>` : ''}
          </div>

          <div class="app-card set-card">
            <div class="set-card-head">
              <div class="app-eyebrow set-label">${ms('lock', 'ms-xs')} ${hasEmail ? 'Update Password' : 'Set a Password'}</div>
              <span class="app-pill ${hasEmail ? '' : 'red'}" style="font-size:11px">${hasEmail ? 'Set' : 'Not Set'}</span>
            </div>
            <div class="app-pos" style="line-height:1.45">${hasEmail ? 'Change your Vocabulum password (minimum 6 characters).' : 'Add a password so you can also sign in with email and password.'}</div>
            <input class="app-input" id="setNewPassInp" type="password" autocomplete="new-password" placeholder="New password (6+ characters)">
            <input class="app-input" id="setConfPassInp" type="password" autocomplete="new-password" placeholder="Confirm new password">
            <button type="button" class="app-btn p" id="setSavePassBtn" style="align-self:flex-start;padding:9px 18px">${ms('key', 'ms-sm')} ${hasEmail ? 'Update Password' : 'Set Password'}</button>
          </div>

          <div class="app-card set-card">
            <div class="set-card-head">
              <div class="app-eyebrow set-label">${ms('devices', 'ms-xs')} Sessions</div>
            </div>
            <div class="set-method-row">
              <div class="set-method-left">
                <div class="set-method-icon">${ms('laptop_chromebook', 'ms-sm')}</div>
                <div>
                  <div style="font-weight:600;font-size:13.5px">This Device (${escapeHtml(DB?.getDeviceLabel?.() || 'Browser')})</div>
                  <div class="app-pos" style="font-size:11.5px">Active now</div>
                </div>
              </div>
              <button type="button" class="app-btn" id="setSignOutOthersBtn" style="flex:none;padding:7px 12px;font-size:12px">Sign Out Others</button>
            </div>
            <div class="app-pos" style="font-size:12px;line-height:1.45"><b>Shared Chromebook Auto-Lock:</b> Automatically signs you out after inactivity and skips saving your account to this device.</div>
            <div class="app-seg">
              <button type="button" class="${idleMin === 0 ? 'on' : ''}" data-set-idle="0">Off</button>
              <button type="button" class="${idleMin === 15 ? 'on' : ''}" data-set-idle="15">15 min</button>
              <button type="button" class="${idleMin === 30 ? 'on' : ''}" data-set-idle="30">30 min</button>
            </div>
          </div>
        </div>

        <div class="set-stack">
          <div class="app-card set-card">
            <div class="set-card-head">
              <div class="app-eyebrow set-label">${ms('passkey', 'ms-xs')} Passkeys</div>
              <span class="app-pill ${pkCount ? '' : 'red'}" style="font-size:11px">${pkCount ? `${pkCount} Active` : 'None'}</span>
            </div>
            <div class="app-pos" style="line-height:1.5">Sign in instantly with Face ID, Touch ID, Windows Hello, or your Chromebook PIN without typing a password.</div>
            ${pkCount ? `
              <div class="set-pk-list">
                ${authState.passkeys.map(pk => `
                  <div class="set-method-row">
                    <div class="set-method-left">
                      <div class="set-method-icon">${ms('fingerprint', 'ms-sm')}</div>
                      <div style="min-width:0">
                        <div style="font-weight:600;font-size:13.5px">${escapeHtml(pk.device_name || 'Device Passkey')}</div>
                        <div class="app-pos" style="font-size:11.5px">Added ${new Date(pk.created_at).toLocaleDateString()}${pk.last_used_at ? ` · Last used ${new Date(pk.last_used_at).toLocaleDateString()}` : ''}</div>
                      </div>
                    </div>
                    <button type="button" class="sq-del-btn icon-only" data-set-delpk="${escapeHtml(pk.id)}" title="Remove passkey" aria-label="Remove passkey">${ms('delete', 'ms-xs')}</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            ${DB?.isPasskeySupported?.() ? `
              <button type="button" class="app-btn p" id="setAddPasskeyBtn" style="align-self:flex-start;padding:9px 16px">${ms('fingerprint', 'ms-sm')} Add Passkey</button>
            ` : `<div class="app-pos" style="font-size:12px">Passkeys are not supported in this browser.</div>`}
          </div>

          <div class="app-card set-card">
            <div class="set-card-head">
              <div class="app-eyebrow set-label">${ms('history', 'ms-xs')} Security Activity Log</div>
            </div>
            ${secEvents.length ? `
              <div class="set-pk-list">
                ${secEvents.slice(0, 8).map(ev => `
                  <div class="about-row" style="font-size:12.5px">
                    <span style="min-width:0"><b>${escapeHtml(ev.detail || ev.event_type)}</b> <small style="color:var(--mute)">· ${escapeHtml(ev.device || 'Web')}</small></span>
                    <span class="mono" style="font-size:11px;color:var(--mute);flex:none">${new Date(ev.created_at).toLocaleDateString()}</span>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-pos" style="font-size:12.5px">Recent sign-ins, password changes, passkey updates, and session revocations appear here.</div>`}
          </div>
        </div>
      </div>
    </div>
  `
}

function renderPersonalizationTab(isDesk, isTeacher, chosenIds) {
  const activeIcon = getActiveIconId()
  const stageList = isTeacher ? TEACHER_STAGES : STAGES
  const curStage = state.profile.ageGroup || (isTeacher ? 'High School' : 'Intermediate')

  return `
    <div class="set-grid-2">
      <div class="set-stack">
        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('palette', 'ms-xs')} Theme</div>
          <div class="icon-picker-grid">
            ${APP_ICONS.map(ic => `
              <button type="button" class="icon-opt ${activeIcon === ic.id ? 'on' : ''}" data-set-icon="${ic.id}">
                <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}-512.png?v=153" alt="${ic.label}" width="64" height="64" decoding="async">
                <span>${ic.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('speed', 'ms-xs')} ${isTeacher ? 'Grade Level Taught' : 'English Level'}</div>
          <select class="app-select" id="setStageSel">
            ${stageList.map(s => `<option value="${s}" ${curStage === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="app-card set-card" style="align-self:start">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('interests', 'ms-xs')} Interests (${chosenIds.length} Selected)</div>
          <span class="app-pos" style="font-size:12px">Tailors your daily words</span>
        </div>
        <div class="dk-pill-cloud">
          ${INTEREST_OPTIONS.map(opt => `
            <button type="button" class="dk-int-pill ${chosenIds.includes(opt.id) ? 'on' : ''}" data-set-int="${opt.id}">${escapeHtml(opt.label)}</button>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

function renderAccessibilityTab() {
  const scale = Number(state.fontScale || 100)
  return `
    <div class="set-grid-2">
      <div class="set-stack">
        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('format_size', 'ms-xs')} Text Size</div>
          <div class="app-pos" style="font-size:12.5px">Scale text across word cards, quizzes, and book chapters.</div>
          <div class="app-seg">
            <button type="button" class="${scale === 100 ? 'on' : ''}" data-set-scale="100">100%</button>
            <button type="button" class="${scale === 115 ? 'on' : ''}" data-set-scale="115">115%</button>
            <button type="button" class="${scale === 130 ? 'on' : ''}" data-set-scale="130">130%</button>
          </div>
        </div>

        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('accessibility_new', 'ms-xs')} Reading</div>
          <div class="about-row">
            <span><b>Dyslexia-Friendly Reading</b><br><small style="color:var(--mute)">Wider letter &amp; line spacing for easier tracking</small></span>
            <button type="button" class="sq-toggle ${state.dyslexiaMode ? 'on' : ''}" id="setDyslexiaTog" aria-label="Toggle dyslexia-friendly mode"></button>
          </div>
          <div class="about-row">
            <span><b>High-Contrast Mode</b><br><small style="color:var(--mute)">WCAG AAA borders and stronger text contrast</small></span>
            <button type="button" class="sq-toggle ${state.highContrast ? 'on' : ''}" id="setContrastTog" aria-label="Toggle high contrast"></button>
          </div>
          <div class="about-row">
            <span><b>Reduced Motion</b><br><small style="color:var(--mute)">Disables card flips and slide animations</small></span>
            <button type="button" class="sq-toggle ${state.reducedMotion ? 'on' : ''}" id="setMotionTog" aria-label="Toggle reduced motion"></button>
          </div>
        </div>
      </div>

      <div class="app-card set-card" style="align-self:start">
        <div class="app-eyebrow set-label">${ms('record_voice_over', 'ms-xs')} Audio</div>
        <div class="about-row">
          <span><b>Slow Pronunciation (0.75x)</b><br><small style="color:var(--mute)">Speaks words and definitions more slowly</small></span>
          <button type="button" class="sq-toggle ${state.slowAudio ? 'on' : ''}" id="setSlowAudioTog" aria-label="Toggle slow pronunciation"></button>
        </div>
        <div class="app-pos" style="font-size:12.5px;line-height:1.5">Vocabulum also supports full keyboard navigation (Tab, Enter, Space, Arrow keys, 1-4 in quizzes) and screen-reader announcements.</div>
      </div>
    </div>
  `
}

function renderNotificationsTab(perm) {
  const rems = Array.isArray(state.reminders) ? state.reminders : []
  return `
    <div class="set-grid-2">
      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('notifications_active', 'ms-xs')} Daily Reminders (${rems.filter(r => r.enabled).length} Active)</div>
        </div>
        ${rems.length ? rems.map(r => `
          <div class="about-row">
            <span><b>${escapeHtml(r.time)}</b> <small style="color:var(--mute)">${escapeHtml(r.wordLabel ? `Word: ${r.wordLabel}` : (Array.isArray(r.topics) ? r.topics.join(', ') : 'All topics'))}</small></span>
            <button type="button" class="sq-toggle ${r.enabled ? 'on' : ''}" data-set-remtog="${escapeHtml(r.id)}" aria-label="Toggle reminder"></button>
          </div>
        `).join('') : `<div class="app-pos" style="line-height:1.5">No reminders configured yet. Open the bell icon on Home to schedule daily words.</div>`}
      </div>

      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('notifications', 'ms-xs')} Push Notifications</div>
          <span class="app-pill ${perm === 'granted' ? '' : 'red'}" style="font-size:11px;text-transform:capitalize">${escapeHtml(perm)}</span>
        </div>
        ${perm !== 'granted' ? `
          <div class="app-pos" style="line-height:1.5">Allow notifications to receive daily vocabulary words and class invitations even when Vocabulum is closed.</div>
          <button type="button" class="app-btn p" id="setEnableNotifBtn" style="align-self:flex-start;padding:9px 16px">${ms('notifications_active', 'ms-sm')} Enable Notifications</button>
        ` : `
          <div class="app-pos" style="line-height:1.5">Background reminders and class invitations are enabled on this device.</div>
          <button type="button" class="app-btn" id="setTestPushBtn" style="align-self:flex-start;padding:9px 16px">${ms('send', 'ms-sm')} Send Test Push</button>
        `}
      </div>
    </div>
  `
}

function renderClassesTab(isTeacher) {
  const totalSaved = Array.isArray(state.savedIds) ? state.savedIds.length : 0
  const joinedCount = Array.isArray(state.joinedClasses) ? state.joinedClasses.length : 0
  return `
    <div class="set-grid-2">
      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('account_balance', 'ms-xs')} School</div>
        <div class="prof-info-row"><span class="k">School</span><span class="v">${escapeHtml(state.profile.school || 'Not connected')}</span></div>
        <div class="prof-info-row"><span class="k">Account Role</span><span class="v" style="text-transform:capitalize">${escapeHtml(state.role || 'student')}</span></div>
        <div class="prof-info-row"><span class="k">${isTeacher ? 'Active Classes' : 'Joined Classes'}</span><span class="v">${isTeacher ? (state.teacherClasses || []).length : joinedCount}</span></div>
        <a class="app-btn p" href="${isTeacher ? '/teacher' : '/app/classes'}" style="text-decoration:none;align-self:flex-start;padding:9px 16px">${ms('groups', 'ms-sm')} Open Classes</a>
      </div>

      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('offline_pin', 'ms-xs')} Offline Downloads</div>
          <span class="app-pill" style="font-size:11px">${offlinePacks.length} Pack${offlinePacks.length === 1 ? '' : 's'}</span>
        </div>
        <div class="app-pos" style="line-height:1.45">Save your study sets and class words to this device for studying without Wi-Fi.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="app-btn p" id="setDlOfflineBtn" style="flex:none;padding:8px 14px">${ms('download', 'ms-sm')} Download Current Words (${totalSaved} saved)</button>
          ${offlinePacks.length ? `<button type="button" class="app-btn" id="setClearOfflineBtn" style="flex:none;padding:8px 12px;color:var(--red)">Clear All</button>` : ''}
        </div>
        ${offlinePacks.length ? `
          <div class="set-pk-list" style="margin-top:4px">
            ${offlinePacks.map(pk => `
              <div class="set-method-row">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:13.5px">${escapeHtml(pk.title)}</div>
                  <div class="app-pos" style="font-size:11.5px">${pk.wordCount} words · ${pk.sizeKb} KB · ${new Date(pk.downloadedAt).toLocaleDateString()}</div>
                </div>
                <button type="button" class="sq-del-btn icon-only" data-del-pack="${escapeHtml(pk.id)}" title="Delete download" aria-label="Delete download">${ms('delete', 'ms-xs')}</button>
              </div>
            `).join('')}
          </div>
        ` : `<div class="app-pos" style="font-size:12px">No offline packs saved on this device yet.</div>`}
      </div>
    </div>
  `
}

function renderAboutTab() {
  return `
    <div class="set-stack">
      <div class="set-grid-2">
        <div class="app-card set-card">
          <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start">
            ${getWordmarkHtml(44)}
            <div class="app-pos" style="margin-top:2px">Daily English &amp; curriculum vocabulary</div>
          </div>
          <div class="about-row"><span>${ms('tag', 'ms-sm ms-mute')} Version</span><span class="mono">v${APP_VERSION}</span></div>
          <div class="about-row"><span>${ms('build', 'ms-sm ms-mute')} Build</span><span class="mono">${APP_BUILD.replace('vocabulum-pwa-', '')}</span></div>
          <div class="about-row"><span>${ms('cloud', 'ms-sm ms-mute')} Cloud</span><span>${escapeHtml(DB ? DB.getStatusLabel() : 'Local Only')}</span></div>
          ${updateStatus ? `<div class="app-pos" style="color:${updateAvailable ? 'var(--red)' : 'var(--mute)'}">${escapeHtml(updateStatus)}</div>` : ''}
          <div class="app-btns" style="margin-top:4px">
            <button type="button" class="app-btn" id="setChkUpdBtn">${ms('refresh', 'ms-sm')} Check Updates</button>
            ${updateAvailable ? `<button type="button" class="app-btn p" id="setAppUpdBtn">${ms('system_update', 'ms-sm')} Update Now</button>` : ''}
          </div>
        </div>

        <div class="app-card set-card" style="justify-content:center">
          <div class="app-eyebrow set-label">${ms('verified', 'ms-xs')} Vocabulum</div>
          <div class="app-pos" style="line-height:1.5">Free for teachers and students, with zero ads.</div>
        </div>
      </div>

      <div class="set-about-legal-row">
        <button type="button" class="app-btn set-legal-sm-btn" data-set-legal="privacy">${ms('shield', 'ms-xs')} Privacy Policy</button>
        <button type="button" class="app-btn set-legal-sm-btn" data-set-legal="terms">${ms('gavel', 'ms-xs')} Terms of Service</button>
      </div>
    </div>
  `
}

function render() {
  applyTheme()
  const root = document.getElementById('settingsPageRoot')
  if (!root) return
  const isDesk = isDesktopLayout()
  lastIsDesk = isDesk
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

  const activeRemCount = (state.reminders || []).filter(r => r.enabled).length
  const setTabs = [
    { id: 'account', icon: 'person', label: 'Account' },
    { id: 'auth', icon: 'passkey', label: 'Security' },
    { id: 'personalization', icon: 'palette', label: 'Appearance' },
    { id: 'accessibility', icon: 'accessibility_new', label: 'Accessibility' },
    { id: 'notifications', icon: 'notifications_active', label: 'Alerts', badge: activeRemCount ? `${activeRemCount}` : '' },
    { id: 'classes', icon: 'download', label: 'Offline', badge: offlinePacks.length ? `${offlinePacks.length}` : '' },
    { id: 'about', icon: 'info', label: 'About', badge: updateAvailable ? 'New' : '' }
  ]

  const titles = {
    account: ['Account', 'Account & Profile'],
    auth: ['Security', 'Sign-In & Security'],
    personalization: ['Appearance', 'Theme & Study'],
    accessibility: ['Accessibility', 'Reading & Audio'],
    notifications: ['Alerts', 'Reminders & Push'],
    classes: ['Offline', 'Offline Packs'],
    about: ['About', 'Vocabulum']
  }
  const [eyebrow, title] = titles[activeTab] || titles.account

  let bodyHtml = ''
  if (legalView) {
    const html = legalView === 'terms'
      ? (LEGAL?.getTermsOfServiceHtml?.() || '')
      : (legalView === 'about' ? (LEGAL?.getAboutUsHtml?.() || '') : (LEGAL?.getPrivacyPolicyHtml?.() || ''))
    const lTitle = legalView === 'terms' ? 'Terms of Service' : (legalView === 'about' ? 'About Us' : 'Privacy Policy')
    bodyHtml = `
      <div class="dk-top" style="flex-wrap:wrap;gap:10px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="app-btn" id="setCloseLegalBtn" style="flex:none;padding:8px 14px">${ms('arrow_back', 'ms-sm')} Back</button>
          <button type="button" class="app-btn ${legalView === 'privacy' ? 'p' : ''}" data-set-legal="privacy" style="flex:none;padding:8px 14px">Privacy Policy</button>
          <button type="button" class="app-btn ${legalView === 'terms' ? 'p' : ''}" data-set-legal="terms" style="flex:none;padding:8px 14px">Terms of Service</button>
          <button type="button" class="app-btn ${legalView === 'about' ? 'p' : ''}" data-set-legal="about" style="flex:none;padding:8px 14px">About Us</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="app-btn" id="setLegalPdfOne" style="flex:none;padding:8px 14px">${ms('picture_as_pdf', 'ms-sm')} Download PDF</button>
          <button type="button" class="app-btn" id="setLegalPdfAll" style="flex:none;padding:8px 14px">${ms('download', 'ms-sm')} All (PDF)</button>
        </div>
      </div>
      <div style="padding:8px 0 24px">${html}</div>
    `
  } else if (activeTab === 'account') {
    bodyHtml = renderAccountTab(user)
  } else if (activeTab === 'auth') {
    bodyHtml = renderAuthTab(user)
  } else if (activeTab === 'personalization') {
    bodyHtml = renderPersonalizationTab(isDesk, isTeacher, chosenIds)
  } else if (activeTab === 'accessibility') {
    bodyHtml = renderAccessibilityTab()
  } else if (activeTab === 'notifications') {
    bodyHtml = renderNotificationsTab(perm)
  } else if (activeTab === 'classes') {
    bodyHtml = renderClassesTab(isTeacher)
  } else {
    bodyHtml = renderAboutTab()
  }

  const legalFooterHtml = !legalView ? `
    <footer class="set-legal-foot">
      <button type="button" data-set-legal="privacy">Privacy Policy</button>
      <span>·</span>
      <button type="button" data-set-legal="terms">Terms of Service</button>
      <span>·</span>
      <button type="button" data-set-legal="about">About Us</button>
      <span>·</span>
      <span>© 2026 Vocabulum</span>
    </footer>
  ` : ''

  if (isDesk) {
    root.innerHTML = `
      <div class="desktop-shell active">
        <aside class="dk-sidebar set-sidebar">
          <div class="dk-brand">
            <a href="${backUrl}" style="display:flex;flex-direction:column;gap:3px;text-decoration:none;color:inherit;align-items:flex-start">
              ${getWordmarkHtml(34)}
              <div class="app-pos" style="font-size:11px;padding-left:2px;text-align:left">Settings</div>
            </a>
          </div>
          <a class="set-side-back" href="${backUrl}">
            ${ms('arrow_back', 'ms-xs')}
            <span>Back to ${isTeacher ? 'Studio' : 'App'}</span>
          </a>
          <nav class="dk-nav">
            <div class="dk-side-subhead">Preferences</div>
            ${setTabs.map(t => `
              <button type="button" class="dk-nav-btn ${!legalView && activeTab === t.id ? 'on' : ''}" data-tab="${t.id}">
                ${ms(t.icon, 'ms-sm')}
                <span class="dk-nav-label" style="flex:1;text-align:left">${t.label}</span>
                ${t.badge ? `<span class="set-nav-badge ${t.badge === 'New' ? 'accent' : ''}">${escapeHtml(t.badge)}</span>` : ''}
              </button>
            `).join('')}
            ${(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin) ? `
              <div class="dk-side-divider"></div>
              <a class="dk-nav-btn" href="/admin" style="text-decoration:none;color:var(--red)">
                ${ms('admin_panel_settings', 'ms-sm')}
                <span class="dk-nav-label" style="flex:1;text-align:left">${adminStatus.isPlatformAdmin ? 'Admin Console' : 'School Admin'}</span>
              </a>
            ` : ''}
          </nav>
          <div class="dk-side-foot">
            <div class="dk-side-foot-row">
              <div class="dk-foot-user" title="${escapeHtml(getDisplayName())}">
                <span class="dk-foot-name">${escapeHtml(state.profile.firstName || getDisplayName())}</span>
                <span class="dk-foot-handle">${escapeHtml(state.profile.username ? `@${state.profile.username}` : (user?.email || 'Local'))}</span>
              </div>
              <div class="dk-foot-btns">
                <a class="dk-foot-sq dk-foot-avatar" href="${backUrl}" title="${escapeHtml(getDisplayName())}">
                  ${state.profile.avatar ? `<img src="${escapeHtml(state.profile.avatar)}" alt="">` : ms('person', 'ms-sm')}
                </a>
              </div>
            </div>
          </div>
        </aside>
        <main class="dk-main">
          <div class="dk-inner set-desk-inner dk-nav-enter">
            ${!legalView ? `
              <div class="dk-top set-desk-top">
                <div>
                  <div class="app-eyebrow">${eyebrow}</div>
                  <h1 class="dk-h1">${title}</h1>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <span class="app-pill" style="font-size:11px">v${APP_VERSION}</span>
                  <a class="app-btn" href="${backUrl}" style="flex:none;padding:8px 14px;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back to App</a>
                </div>
              </div>
            ` : ''}
            ${bodyHtml}
            ${legalFooterHtml}
          </div>
        </main>
      </div>
    `
  } else {
    const themeLabel = (state.theme || 'system').replace(/^./, c => c.toUpperCase())
    const iconLabel = (APP_ICONS.find(i => i.id === (state.appIcon || 'mesa')) || APP_ICONS[0]).label
    const mobAvatar = state.profile.avatar
      ? `<img src="${escapeHtml(state.profile.avatar)}" alt="" class="set-avatar-img" style="width:48px;height:48px;border-radius:15px">`
      : `<div class="set-avatar-fallback" style="width:48px;height:48px;border-radius:15px;font-size:17px">${escapeHtml(getInitials())}</div>`
    const roleLbl = adminStatus.isPlatformAdmin ? 'Owner' : (adminStatus.isDistrictAdmin ? 'School Admin' : (isTeacher ? 'Teacher' : 'Student'))

    if (!legalView && !mobSection) {
      root.innerHTML = `
        <div class="mob-set-shell">
          <div class="mob-set-head">
            <a class="detail-back" href="${backUrl}" style="margin:0;text-decoration:none">${ms('arrow_back', 'ms-sm')} App</a>
            <div class="app-brand" style="font-size:20px">Settings</div>
            <span style="width:54px"></span>
          </div>

          <button type="button" class="mob-set-prof-row" data-mob-sec="account">
            ${mobAvatar}
            <div style="min-width:0;flex:1;text-align:left">
              <div style="display:flex;align-items:center;gap:6px">
                <span class="serif" style="font-size:18px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(getDisplayName())}</span>
                <span class="app-pill" style="font-size:10px;padding:2px 7px">${escapeHtml(roleLbl)}</span>
              </div>
              <div class="app-pos" style="font-size:12px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${user ? escapeHtml(user.email || `@${state.profile.username || 'account'}`) : 'Not signed in'}</div>
            </div>
            <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
          </button>

          ${(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin) ? `
            <div class="mob-set-group">
              <a class="mob-set-row" href="/admin" style="text-decoration:none">
                <span class="mob-set-ic accent">${ms('admin_panel_settings', 'ms-sm')}</span>
                <span class="mob-set-txt"><b>${adminStatus.isPlatformAdmin ? 'Owner Admin Console' : 'School Admin'}</b><small>${adminStatus.isPlatformAdmin ? 'Mail, Reports, Districts & Dev' : escapeHtml(adminStatus.districtSchool || 'School overview')}</small></span>
                <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
              </a>
            </div>
          ` : ''}

          <div class="mob-set-group">
            <button type="button" class="mob-set-row" data-mob-sec="auth">
              <span class="mob-set-ic">${ms('passkey', 'ms-sm')}</span>
              <span class="mob-set-txt"><b>Security</b><small>Google, Passkeys, Sessions</small></span>
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
            <button type="button" class="mob-set-row" data-mob-sec="personalization">
              <span class="mob-set-ic">${ms('palette', 'ms-sm')}</span>
              <span class="mob-set-txt"><b>Appearance</b><small>${escapeHtml(iconLabel)} · ${escapeHtml(themeLabel)}</small></span>
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
            <button type="button" class="mob-set-row" data-mob-sec="accessibility">
              <span class="mob-set-ic">${ms('accessibility_new', 'ms-sm')}</span>
              <span class="mob-set-txt"><b>Accessibility</b><small>Dyslexia, Text size, Slow audio</small></span>
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
            <button type="button" class="mob-set-row" data-mob-sec="notifications">
              <span class="mob-set-ic">${ms('notifications_active', 'ms-sm')}</span>
              <span class="mob-set-txt"><b>Alerts</b><small>Push ${escapeHtml(perm)}</small></span>
              ${activeRemCount ? `<span class="set-nav-badge">${activeRemCount}</span>` : ''}
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
            <button type="button" class="mob-set-row" data-mob-sec="classes">
              <span class="mob-set-ic">${ms('download', 'ms-sm')}</span>
              <span class="mob-set-txt"><b>Offline</b><small>Saved audio &amp; sets</small></span>
              ${offlinePacks.length ? `<span class="set-nav-badge">${offlinePacks.length}</span>` : ''}
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
          </div>

          <div class="mob-set-group">
            <button type="button" class="mob-set-row" data-mob-sec="about">
              <span class="mob-set-ic">${ms('info', 'ms-sm')}</span>
              <span class="mob-set-txt"><b>About</b><small>Vocabulum v${APP_VERSION}</small></span>
              ${updateAvailable ? `<span class="set-nav-badge accent">Update</span>` : ''}
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
          </div>
          ${legalFooterHtml}
        </div>
      `
    } else {
      root.innerHTML = `
        <div class="mob-set-shell">
          <div class="mob-set-head">
            <button type="button" class="detail-back" id="mobSetBackList" style="margin:0">${ms('arrow_back', 'ms-sm')} Settings</button>
            <div class="app-brand" style="font-size:19px">${legalView ? (legalView === 'terms' ? 'Terms' : (legalView === 'about' ? 'About Us' : 'Privacy')) : escapeHtml(eyebrow)}</div>
            <span style="width:62px"></span>
          </div>
          <div class="mob-set-body dk-nav-enter">${bodyHtml}${legalFooterHtml}</div>
        </div>
      `
    }
  }

  bindEvents(root)
}

function bindEvents(root) {
  root.querySelectorAll('[data-tab]').forEach(btn => {
    btn.onclick = () => {
      legalView = ''
      activeTab = btn.dataset.tab
      mobSection = activeTab
      history.replaceState(null, '', `/settings?tab=${activeTab}`)
      render()
      if (activeTab === 'auth' && !authState.loaded) refreshAuthMethods()
    }
  })
  root.querySelectorAll('[data-mob-sec]').forEach(btn => {
    btn.onclick = () => {
      legalView = ''
      mobSection = btn.dataset.mobSec
      activeTab = mobSection
      history.replaceState(null, '', `/settings?tab=${activeTab}`)
      render()
      if (activeTab === 'auth' && !authState.loaded) refreshAuthMethods()
    }
  })
  const mobBack = root.querySelector('#mobSetBackList')
  if (mobBack) mobBack.onclick = () => {
    if (legalView) { legalView = ''; render(); return }
    mobSection = ''
    history.replaceState(null, '', '/settings')
    render()
  }

  const closeLegal = root.querySelector('#setCloseLegalBtn')
  if (closeLegal) closeLegal.onclick = () => { legalView = ''; render() }
  const setPdfOne = root.querySelector('#setLegalPdfOne')
  if (setPdfOne) setPdfOne.onclick = () => LEGAL?.downloadLegalPdf?.(legalView || 'privacy')
  const setPdfAll = root.querySelector('#setLegalPdfAll')
  if (setPdfAll) setPdfAll.onclick = () => LEGAL?.downloadLegalPdf?.('all')

  // Account tab
  const syncBtn = root.querySelector('#setSyncNowBtn')
  if (syncBtn) syncBtn.onclick = async () => {
    if (!DB?.getUser?.()) return showToast('Not signed in')
    syncBtn.disabled = true
    await DB.pushUserState(state)
    const remote = await DB.pullUserState?.()
    if (remote && remote.profile) {
      state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
    }
    syncBtn.disabled = false
    render()
    showToast('Synced with cloud')
  }

  const outBtn = root.querySelector('#setSignOutBtn')
  if (outBtn) outBtn.onclick = async () => {
    await DB?.signOut?.()
    window.location.href = '/'
  }

  const exportBtn = root.querySelector('#setExportDataBtn')
  if (exportBtn) exportBtn.onclick = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      appVersion: APP_VERSION,
      email: DB?.getUser?.()?.email || '',
      role: state.role,
      profile: state.profile,
      savedIds: state.savedIds,
      recalledIds: state.recalledIds,
      wordProgress: state.wordProgress,
      wordNotes: state.wordNotes,
      customWords: state.customWords,
      customSets: state.customSets,
      joinedClasses: state.joinedClasses,
      streak: state.streak
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vocabulum-my-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('Personal data exported (JSON)')
  }

  const userInp = root.querySelector('#setUserInp')
  const userStatus = root.querySelector('#setUserStatus')
  let uTimer = null
  if (userInp && userStatus) {
    userInp.oninput = () => {
      const clean = cleanUsername(userInp.value)
      if (userInp.value !== clean) userInp.value = clean
      clearTimeout(uTimer)
      if (!clean || clean === (state.profile.username || '').toLowerCase()) {
        userStatus.textContent = ''
        return
      }
      userStatus.style.color = 'var(--mute)'
      userStatus.textContent = 'Checking availability...'
      uTimer = setTimeout(async () => {
        const avail = await DB?.isUsernameAvailable?.(clean)
        if (cleanUsername(userInp.value) !== clean) return
        userStatus.style.color = avail ? 'var(--green)' : 'var(--red)'
        userStatus.textContent = avail ? `@${clean} is available` : `@${clean} is already taken`
      }, 280)
    }
  }

  const saveProfBtn = root.querySelector('#setSaveProfileBtn')
  if (saveProfBtn) saveProfBtn.onclick = async () => {
    const first = (root.querySelector('#setFirstInp')?.value || '').trim()
    const last = (root.querySelector('#setLastInp')?.value || '').trim()
    const uname = cleanUsername(root.querySelector('#setUserInp')?.value || '')
    if (!first) return showToast('First name is required')
    if (uname && uname !== (state.profile.username || '').toLowerCase()) {
      saveProfBtn.disabled = true
      const avail = await DB?.isUsernameAvailable?.(uname)
      saveProfBtn.disabled = false
      if (!avail) return showToast(`@${uname} is already taken`)
    }
    state.profile.firstName = first
    state.profile.lastName = last
    if (uname) state.profile.username = uname
    saveState()
    render()
    showToast('Profile saved')
  }

  const saveEmailBtn = root.querySelector('#setSaveEmailBtn')
  if (saveEmailBtn) saveEmailBtn.onclick = async () => {
    const em = (root.querySelector('#setNewEmailInp')?.value || '').trim().toLowerCase()
    if (!em || !em.includes('@')) return showToast('Enter a valid email address')
    saveEmailBtn.disabled = true
    const res = await DB.updateEmail(em)
    saveEmailBtn.disabled = false
    if (res?.error) return showToast(res.error)
    if (root.querySelector('#setNewEmailInp')) root.querySelector('#setNewEmailInp').value = ''
    showToast('Confirmation sent to your old and new email')
  }

  const delBtn = root.querySelector('#setDelAcctBtn')
  const delInp = root.querySelector('#setDelAcctInp')
  if (delInp && delBtn) delInp.onkeydown = e => { if (e.key === 'Enter') delBtn.click() }
  if (delBtn) delBtn.onclick = async () => {
    const v = (delInp?.value || '').trim()
    if (v !== 'DELETE') return showToast('Type DELETE to confirm')
    if (typeof DB?.deleteAccount !== 'function') {
      showToast('App updating - reloading...')
      window.location.reload()
      return
    }
    delBtn.disabled = true; delBtn.textContent = 'Deleting...'
    const res = await DB.deleteAccount()
    if (res?.error) { delBtn.disabled = false; delBtn.innerHTML = `${ms('delete_forever', 'ms-sm')} Delete Account`; showToast(res.error); return }
    localStorage.removeItem(STORAGE_KEY)
    window.location.href = '/'
  }

  // Auth Methods tab
  const linkGBtn = root.querySelector('#setLinkGoogleBtn')
  if (linkGBtn) linkGBtn.onclick = async () => {
    linkGBtn.disabled = true; linkGBtn.textContent = 'Connecting...'
    const res = await DB.linkGoogleIdentity()
    if (res?.error) {
      linkGBtn.disabled = false; linkGBtn.textContent = 'Connect'
      showToast(res.error)
    }
  }

  const unlinkGBtn = root.querySelector('#setUnlinkGoogleBtn')
  if (unlinkGBtn) unlinkGBtn.onclick = async () => {
    if (!authState.googleIdentity) return
    unlinkGBtn.disabled = true; unlinkGBtn.textContent = 'Unlinking...'
    const res = await DB.unlinkIdentity(authState.googleIdentity)
    if (res?.error) {
      unlinkGBtn.disabled = false; unlinkGBtn.textContent = 'Unlink'
      return showToast(res.error)
    }
    await DB.logSecurityEvent?.('google_unlinked', 'Unlinked Google sign-in')
    await refreshAuthMethods()
    showToast('Google account unlinked')
  }

  const outOthersBtn = root.querySelector('#setSignOutOthersBtn')
  if (outOthersBtn) outOthersBtn.onclick = async () => {
    outOthersBtn.disabled = true; outOthersBtn.textContent = 'Signing out...'
    const res = await DB.signOutOtherDevices()
    outOthersBtn.disabled = false; outOthersBtn.textContent = 'Sign Out Others'
    if (res?.error) return showToast(res.error)
    await refreshAuthMethods()
    showToast('Signed out all other devices')
  }

  root.querySelectorAll('[data-set-idle]').forEach(btn => {
    btn.onclick = () => {
      state.idleLockMin = Number(btn.dataset.setIdle || 0)
      saveState()
      render()
      showToast(state.idleLockMin ? `Shared Device Auto-Lock: ${state.idleLockMin} min` : 'Auto-Lock turned off')
    }
  })

  const passBtn = root.querySelector('#setSavePassBtn')
  const confPassInp = root.querySelector('#setConfPassInp')
  if (confPassInp && passBtn) confPassInp.onkeydown = e => { if (e.key === 'Enter') passBtn.click() }
  if (passBtn) passBtn.onclick = async () => {
    const p1 = root.querySelector('#setNewPassInp')?.value || ''
    const p2 = root.querySelector('#setConfPassInp')?.value || ''
    if (p1.length < 6) return showToast('Password must be 6+ characters')
    if (p1 !== p2) return showToast('Passwords do not match')
    const origHtml = passBtn.innerHTML
    passBtn.disabled = true; passBtn.textContent = 'Saving...'
    const res = await DB.updatePassword(p1)
    passBtn.disabled = false; passBtn.innerHTML = origHtml
    if (res?.error) return showToast(res.error)
    if (root.querySelector('#setNewPassInp')) root.querySelector('#setNewPassInp').value = ''
    if (root.querySelector('#setConfPassInp')) root.querySelector('#setConfPassInp').value = ''
    await DB.logSecurityEvent?.('password_changed', 'Updated account password')
    await refreshAuthMethods()
    showToast('Password saved! Security alert sent to your email')
  }

  const addPkBtn = root.querySelector('#setAddPasskeyBtn')
  if (addPkBtn) addPkBtn.onclick = async () => {
    addPkBtn.disabled = true
    const res = await DB.registerPasskey()
    addPkBtn.disabled = false
    if (res?.error) return showToast(res.error)
    await DB.logSecurityEvent?.('passkey_added', 'Added a device passkey')
    await refreshAuthMethods()
    showToast('Passkey added! Security alert sent to your email')
  }

  root.querySelectorAll('[data-set-delpk]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await DB.deletePasskey(btn.dataset.setDelpk)
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      await DB.logSecurityEvent?.('passkey_removed', 'Removed a device passkey')
      await refreshAuthMethods()
      showToast('Passkey removed')
    }
  })

  // Personalization tab
  root.querySelectorAll('[data-set-icon]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.setIcon
      state.appIcon = id
      state.theme = id === 'terracotta' ? 'mesa' : (id === 'dark' ? 'dark' : 'light')
      saveState(); render(); showToast('Theme & icon updated')
    }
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

  // Accessibility tab
  root.querySelectorAll('[data-set-scale]').forEach(btn => {
    btn.onclick = () => { state.fontScale = Number(btn.dataset.setScale || 100); saveState(); render() }
  })
  const dys = root.querySelector('#setDyslexiaTog')
  if (dys) dys.onclick = () => { state.dyslexiaMode = !state.dyslexiaMode; dys.classList.toggle('on', state.dyslexiaMode); saveState(); applyAccessibility() }
  const hc = root.querySelector('#setContrastTog')
  if (hc) hc.onclick = () => { state.highContrast = !state.highContrast; hc.classList.toggle('on', state.highContrast); saveState(); applyAccessibility() }
  const rm = root.querySelector('#setMotionTog')
  if (rm) rm.onclick = () => { state.reducedMotion = !state.reducedMotion; rm.classList.toggle('on', state.reducedMotion); saveState(); applyAccessibility() }
  const sa = root.querySelector('#setSlowAudioTog')
  if (sa) sa.onclick = () => { state.slowAudio = !state.slowAudio; sa.classList.toggle('on', state.slowAudio); saveState() }

  // Notifications tab
  root.querySelectorAll('[data-set-remtog]').forEach(btn => {
    btn.onclick = () => {
      const r = (state.reminders || []).find(x => x.id === btn.dataset.setRemtog)
      if (r) {
        r.enabled = !r.enabled
        btn.classList.toggle('on', r.enabled)
        saveState()
        navigator.serviceWorker?.ready?.then(reg => DB?.schedulePushSync?.(reg, state.reminders)).catch(() => {})
        const head = btn.closest('.set-card')?.querySelector('.set-card-head .app-eyebrow')
        if (head) {
          const activeCnt = (state.reminders || []).filter(x => x.enabled).length
          head.innerHTML = `${ms('notifications_active', 'ms-xs')} Daily Reminders (${activeCnt} Active)`
        }
      }
    }
  })
  const enN = root.querySelector('#setEnableNotifBtn')
  if (enN) enN.onclick = async () => {
    if (!('Notification' in window)) return showToast('Notifications not supported in this browser')
    enN.disabled = true
    const res = await Notification.requestPermission()
    if (res === 'granted') {
      try {
        const reg = await navigator.serviceWorker?.ready
        if (reg && DB?.registerWebPush) await DB.registerWebPush(reg, state.reminders || [])
      } catch {}
      showToast('Push notifications enabled!')
    } else {
      showToast('Notification permission denied')
    }
    enN.disabled = false
    render()
  }
  const testPush = root.querySelector('#setTestPushBtn')
  if (testPush) testPush.onclick = async () => {
    testPush.disabled = true
    const res = await DB?.sendTestBackgroundPush?.()
    testPush.disabled = false
    showToast(res?.ok ? 'Test push notification sent!' : (res?.error || 'Could not send test push'))
  }

  // Offline Downloads Manager
  const dlOffBtn = root.querySelector('#setDlOfflineBtn')
  if (dlOffBtn) dlOffBtn.onclick = async () => {
    dlOffBtn.disabled = true; dlOffBtn.textContent = 'Downloading...'
    try {
      const packId = `pack-${Date.now()}`
      const savedList = (state.savedIds || []).length
      const classWords = (state.joinedClasses || []).reduce((acc, c) => acc + (c.words?.length || 0), 0)
      const packData = {
        savedIds: state.savedIds || [],
        customWords: state.customWords || [],
        customSets: state.customSets || [],
        joinedClasses: state.joinedClasses || []
      }
      const jsonStr = JSON.stringify(packData)
      if ('caches' in window) {
        const cache = await caches.open(OFFLINE_CACHE_NAME)
        await cache.put(`/offline-pack/${packId}.json`, new Response(jsonStr, { headers: { 'Content-Type': 'application/json' } }))
      }
      const wordCount = savedList + classWords + (state.customWords || []).length
      offlinePacks.unshift({
        id: packId,
        title: `Study Pack (${new Date().toLocaleDateString()})`,
        wordCount,
        sizeKb: Math.max(1, Math.round(jsonStr.length / 1024)),
        downloadedAt: Date.now()
      })
      saveOfflinePacks()
      showToast('Study pack downloaded for offline use')
    } catch {
      showToast('Offline download failed')
    }
    dlOffBtn.disabled = false
    render()
  }
  const clrOffBtn = root.querySelector('#setClearOfflineBtn')
  if (clrOffBtn) clrOffBtn.onclick = async () => {
    if ('caches' in window) await caches.delete(OFFLINE_CACHE_NAME).catch(() => {})
    offlinePacks = []
    saveOfflinePacks()
    render()
    showToast('Offline downloads cleared')
  }
  root.querySelectorAll('[data-del-pack]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.delPack
      if ('caches' in window) {
        const cache = await caches.open(OFFLINE_CACHE_NAME).catch(() => null)
        if (cache) await cache.delete(`/offline-pack/${id}.json`).catch(() => {})
      }
      offlinePacks = offlinePacks.filter(p => p.id !== id)
      saveOfflinePacks()
      render()
      showToast('Download removed')
    }
  })

  // About & Legal tab
  const chkUpd = root.querySelector('#setChkUpdBtn')
  if (chkUpd) chkUpd.onclick = async () => {
    updateStatus = 'Checking...'
    render()
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.()
      if (reg) await reg.update().catch(() => {})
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
      const hasNewer = Boolean((remoteVer && remoteVer !== APP_VERSION) || (remoteBuild && remoteBuild !== APP_BUILD) || reg?.waiting)
      if (hasNewer) {
        updateAvailable = true
        updateStatus = remoteVer ? `Update ready (v${remoteVer}).` : 'Update ready to install.'
      } else {
        updateAvailable = false
        updateStatus = `Up to date (v${APP_VERSION}).`
      }
    } catch {
      updateStatus = `Running v${APP_VERSION}.`
    }
    render()
  }
  const appUpd = root.querySelector('#setAppUpdBtn')
  if (appUpd) appUpd.onclick = async () => {
    showToast('Updating Vocabulum...')
    try {
      const reg = await navigator.serviceWorker?.getRegistration?.()
      if (reg?.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' })
      if ('caches' in window) {
        const keys = await caches.keys()
        await Promise.all(keys.filter(k => k !== 'vocabulum-piper-audio-v3' && k !== 'vocabulum-piper-model-v1').map(k => caches.delete(k)))
      }
    } catch {}
    setTimeout(() => {
      window.location.replace(`/settings?tab=about&v=${Date.now()}`)
    }, 350)
  }
  root.querySelectorAll('[data-set-legal]').forEach(btn => {
    btn.onclick = () => { legalView = btn.dataset.setLegal; render() }
  })
}

async function boot() {
  applyTheme()
  render()
  if (DB?.initAuth) {
    await DB.initAuth(user => {
      if (user && !authState.loaded) refreshAuthMethods()
      render()
    })
  }
  if (DB?.getUser?.()) {
    const [remote, adm] = await Promise.all([
      DB.pullUserState?.().catch(() => null),
      DB.getAdminStatus?.().catch(() => ({ isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }))
    ])
    if (remote && remote.profile) {
      state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
    }
    if (adm) adminStatus = adm
    await refreshAuthMethods(true)
    render()
    if (linkedProviderParam === 'google') {
      await DB.logSecurityEvent?.('google_linked', 'Connected Google sign-in')
      showToast('Google account connected!')
    }
  }
  window.addEventListener('resize', () => {
    const nowDesk = isDesktopLayout()
    if (nowDesk !== lastIsDesk) render()
  })
}

boot()
})()
