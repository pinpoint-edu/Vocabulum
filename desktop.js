;(() => {
let deps = null
let activeDetailId = null
let desktopBookQuery = ''
let dExtBooks = []
let dExtBusy = false
let dExtTimer = null
let dSelectedBook = null
let dChapters = []
let dChapterIdx = 0
let dParagraphs = []
let dParaIdx = -1
let dReaderMode = 'reader' // desktop defaults to side-by-side reader!
let dRecSet = new Set()
let dPickedWords = new Set()
let dGenWords = []
let dSelWordIds = new Set()
let dBusy = false
let dTargetClassId = ''
let dFilterClassId = 'all'
let dSavedSearch = ''
let dSavedWordSort = 'recent' // 'recent' | 'az' | 'review'
let dSavedCollSort = 'default' // 'default' | 'count' | 'az'
let dSavedMasteryFilter = 'all' // 'all' | 'learning' | 'mastered'
let dOpenSavedColl = null
let dEntryMode = 'home'  // 'home' | 'login' | 'setup' | 'terms' | 'privacy'
let dLoginMethod = 'password' // 'password' | 'code'
let dOtpSentEmail = ''
let dOtpCooldown = 0
let dOtpTimer = null
let dSetupStep = 0       // 0 = Name/Role, 1 = Stage & Interests, 2 = School
let dSchoolQ = ''
let dSchoolRes = []
let dSchoolErr = ''
let dForceEntry = false
let dUserManualEdit = false
const DESK_DRAFTS_KEY = 'vocabulum_ui_drafts_v1'
const PERSIST_FORM_IDS = [
  'dkClsWWord', 'dkClsWPosSel', 'dkClsWPosOther', 'dkClsWDef', 'dkClsWQuote',
  'dkWWord', 'dkWDef', 'dkWSyn',
  'dkAddStuEmail', 'dkAddStuName',
  'dkFreeWord', 'dkFreeLoc', 'dkFreeQuote'
]
const _savedDeskDrafts = (() => {
  try { return JSON.parse(localStorage.getItem(DESK_DRAFTS_KEY) || '{}') || {} } catch { return {} }
})()
let dFormDrafts = (_savedDeskDrafts.forms && typeof _savedDeskDrafts.forms === 'object') ? { ..._savedDeskDrafts.forms } : {}
let dOpenClassId = _savedDeskDrafts.dOpenClassId || null
let dOpenStuClassId = _savedDeskDrafts.dOpenStuClassId || null
let dStuClassSubTab = _savedDeskDrafts.dStuClassSubTab || (() => { try { return localStorage.getItem('vocabulum_scls_tab') || 'sets' } catch { return 'sets' } })() // 'sets' | 'words' | 'people'
let dStuUnitTab = _savedDeskDrafts.dStuUnitTab || 'all'
let dTeacherUnitTab = _savedDeskDrafts.dTeacherUnitTab || 'all'
let dSettingsTab = 'account'
let dPasskeyState = { loaded: false, list: [] } // 'account' | 'personalization' | 'notifications' | 'classes' | 'about'
let dDevTapCount = 0
let dClassSubTab = _savedDeskDrafts.dClassSubTab || (() => { try { return localStorage.getItem('vocabulum_tcls_tab') || 'books' } catch { return 'books' } })() // 'books' | 'words' | 'students' | 'grades'
let dFullscreenCode = null // { name, code }
let dLibExpanded = false
let dCreateBookMode = Boolean(_savedDeskDrafts.dCreateBookMode)
let dCreateBook = {
  title: '', author: '', cover: '', pdfName: '', numPages: 0, pages: [], chapters: [], analyzing: false, progress: '', lookupQ: '', lookupRes: [], lookupBusy: false,
  ...(_savedDeskDrafts.dCreateBook && typeof _savedDeskDrafts.dCreateBook === 'object' ? _savedDeskDrafts.dCreateBook : {}),
  pages: [], chapters: [], analyzing: false, progress: '', lookupRes: [], lookupBusy: false
}
let dCreateLookupTimer = null
let dCreateSetMode = Boolean(_savedDeskDrafts.dCreateSetMode)
let dCreateSet = {
  name: '', description: '', classId: '', unitId: '', dueDate: '',
  tab: 'list', // 'list' | 'manual' | 'csv' | 'book' | 'existing'
  wordInp: '', posSel: '', posOther: '', defInp: '', quoteInp: '',
  pasteInp: '', csvInp: '', existingQ: '',
  bookQ: '', bookExt: [], bookBusy: false, bookSel: null, bookChs: [], bookChIdx: 0, bookLimit: 10,
  editingIdx: -1, busy: false, words: [], returnTab: 'add',
  ...(_savedDeskDrafts.dCreateSet && typeof _savedDeskDrafts.dCreateSet === 'object' ? _savedDeskDrafts.dCreateSet : {}),
  bookExt: [], bookBusy: false, bookSel: null, bookChs: [], busy: false, editingIdx: -1
}
let dCsBookTimer = null
let dClsWordSearch = ''
let dClsWPosSel = dFormDrafts.dkClsWPosSel || ''

function saveDesktopDrafts() {
  try {
    const safeCover = (dCreateBook.cover && String(dCreateBook.cover).length < 220000) ? dCreateBook.cover : ''
    const payload = {
      dOpenClassId,
      dOpenStuClassId,
      dClassSubTab,
      dStuClassSubTab,
      dTeacherUnitTab,
      dStuUnitTab,
      dCreateBookMode,
      dCreateBook: {
        title: dCreateBook.title || '',
        author: dCreateBook.author || '',
        cover: safeCover,
        lookupQ: dCreateBook.lookupQ || ''
      },
      dCreateSetMode,
      dCreateSet: {
        name: dCreateSet.name || '',
        description: dCreateSet.description || '',
        classId: dCreateSet.classId || '',
        unitId: dCreateSet.unitId || '',
        dueDate: dCreateSet.dueDate || '',
        tab: dCreateSet.tab || 'list',
        wordInp: dCreateSet.wordInp || '',
        posSel: dCreateSet.posSel || '',
        posOther: dCreateSet.posOther || '',
        defInp: dCreateSet.defInp || '',
        quoteInp: dCreateSet.quoteInp || '',
        pasteInp: dCreateSet.pasteInp || '',
        csvInp: dCreateSet.csvInp || '',
        existingQ: dCreateSet.existingQ || '',
        bookQ: dCreateSet.bookQ || '',
        bookLimit: dCreateSet.bookLimit || 10,
        words: Array.isArray(dCreateSet.words) ? dCreateSet.words.slice(0, 120) : [],
        returnTab: dCreateSet.returnTab || 'add'
      },
      forms: dFormDrafts
    }
    localStorage.setItem(DESK_DRAFTS_KEY, JSON.stringify(payload))
    localStorage.setItem('vocabulum_tcls_tab', dClassSubTab || 'books')
    localStorage.setItem('vocabulum_scls_tab', dStuClassSubTab || 'sets')
  } catch {}
}

function clearFormDrafts(ids) {
  for (const id of ids) delete dFormDrafts[id]
  saveDesktopDrafts()
}

function bindAndRestoreFormDrafts(root) {
  if (!root) return
  for (const id of PERSIST_FORM_IDS) {
    const el = root.querySelector(`#${id}`)
    if (!el) continue
    if (dFormDrafts[id] !== undefined && el.value !== dFormDrafts[id]) {
      el.value = dFormDrafts[id]
      if (id === 'dkClsWPosSel') {
        dClsWPosSel = dFormDrafts[id]
        const wrap = root.querySelector('#dkClsWPosOtherWrap')
        if (wrap) wrap.style.display = dClsWPosSel === 'other' ? '' : 'none'
      }
    }
    const saveEl = () => {
      dFormDrafts[id] = el.value
      saveDesktopDrafts()
    }
    el.addEventListener('input', saveEl)
    el.addEventListener('change', saveEl)
  }
}

window.addEventListener('pagehide', saveDesktopDrafts)
document.addEventListener('visibilitychange', () => { if (document.hidden) saveDesktopDrafts() })
let dShowPassage = false
let dPdfScope = 'chapters' // 'chapters' | 'pages'
let dPdfPagesInp = ''
let dPdfSelectedChIdxs = new Set([0])
let dWordCount = 10

function isDesktopViewport() {
  return window.innerWidth >= 860 && !(window.navigator.standalone === true)
}

function isDesktopAuthed() {
  return Boolean(deps?.DB?.isAuthenticated?.())
}

function getDesktopUrlForState(state, isTeacher, activeTab) {
  if (dEntryMode === 'terms' && dForceEntry) return '/terms'
  if (dEntryMode === 'privacy' && dForceEntry) return '/privacy'
  if (!isDesktopAuthed()) {
    if (dEntryMode === 'terms') return '/terms'
    if (dEntryMode === 'privacy') return '/privacy'
    return dEntryMode === 'login' ? '/login' : '/'
  }
  if (!state.onboarded || dForceEntry) {
    if (dEntryMode === 'login') return '/login'
    if (dEntryMode === 'setup') return '/setup'
    if (dEntryMode === 'terms') return '/terms'
    if (dEntryMode === 'privacy') return '/privacy'
    return '/'
  }
  if (isTeacher) {
    if (activeTab === 'classes' && dOpenClassId) return `/teacher/class/${encodeURIComponent(dOpenClassId)}`
    return activeTab === 'classes' ? '/teacher' : `/teacher/${activeTab}`
  }
  if (activeTab === 'curriculum') {
    return dOpenStuClassId ? `/app/classes/${encodeURIComponent(dOpenStuClassId)}` : '/app/classes'
  }
  return activeTab === 'home' ? '/app' : `/app/${activeTab}`
}

function syncRouteFromUrl() {
  if (!deps || !isDesktopViewport()) return
  const state = deps.getState()
  const p = (window.location.pathname || '/').replace(/\/+$/, '') || '/'
  if (p.startsWith('/teacher/class/')) {
    const cid = decodeURIComponent(p.split('/')[3] || '').trim()
    if (cid) {
      state._deskTeacherTab = 'classes'
      dOpenClassId = cid
    }
  } else if (p === '/teacher' || p === '/teacher/classes') {
    dOpenClassId = null
  } else if (p.startsWith('/app/classes/')) {
    const sid = decodeURIComponent(p.split('/')[3] || '').trim()
    if (sid) {
      state.tab = 'curriculum'
      dOpenStuClassId = sid
    }
  } else if (p === '/app/classes') {
    dOpenStuClassId = null
  }
  if (p === '/terms') {
    dEntryMode = 'terms'
    dForceEntry = true
    return
  }
  if (p === '/privacy') {
    dEntryMode = 'privacy'
    dForceEntry = true
    return
  }
  if (!isDesktopAuthed()) {
    dEntryMode = p === '/login' ? 'login' : 'home'
    dForceEntry = false
    return
  }
  if (p === '/login') {
    dEntryMode = 'login'
    dForceEntry = true
  } else if (p === '/setup') {
    dEntryMode = 'setup'
    dForceEntry = true
  } else if (p === '/' && !state.onboarded) {
    dEntryMode = 'home'
    dForceEntry = false
  } else if (p.startsWith('/app')) {
    dForceEntry = false
    const sub = p.split('/')[2] || 'home'
    if (sub === 'classes') state.tab = 'curriculum'
    else if (['home', 'saved', 'curriculum', 'profile', 'settings'].includes(sub)) state.tab = sub
  } else if (p.startsWith('/teacher')) {
    dForceEntry = false
    const sub = p.split('/')[2] || 'classes'
    if (sub === 'class') state._deskTeacherTab = 'classes'
    else if (['classes', 'books', 'add', 'words', 'settings'].includes(sub)) state._deskTeacherTab = sub
  }
}

function pushDesktopUrl(url, replace = false) {
  if (!isDesktopViewport()) return
  try {
    const cur = (window.location.pathname || '/').replace(/\/+$/, '') || '/'
    const target = (url || '/').replace(/\/+$/, '') || '/'
    if (cur !== target) {
      if (replace) history.replaceState(null, '', target)
      else history.pushState(null, '', target)
    }
  } catch {}
}

function init(d) {
  deps = d
  syncRouteFromUrl()
  // Global unclippable floating tooltip for collapsed sidebar items
  const getTipEl = () => {
    let el = document.getElementById('dkFloatTip')
    if (!el) {
      el = document.createElement('div')
      el.id = 'dkFloatTip'
      el.className = 'dk-float-tip'
      document.body.appendChild(el)
    }
    return el
  }
  const hideFloatTip = () => {
    const el = document.getElementById('dkFloatTip')
    if (el) el.classList.remove('show')
  }
  const showFloatTipFor = target => {
    const host = target?.closest?.('.dk-sidebar.collapsed [data-tip]')
    if (!host) { hideFloatTip(); return }
    const txt = (host.getAttribute('data-tip') || '').trim()
    if (!txt) { hideFloatTip(); return }
    const r = host.getBoundingClientRect()
    const tip = getTipEl()
    tip.textContent = txt
    tip.style.left = Math.round(r.right + 12) + 'px'
    tip.style.top = Math.round(r.top + r.height / 2) + 'px'
    tip.classList.add('show')
  }
  document.addEventListener('mouseover', e => showFloatTipFor(e.target))
  document.addEventListener('focusin', e => showFloatTipFor(e.target))
  document.addEventListener('mouseout', e => {
    if (!e.relatedTarget || !e.relatedTarget.closest?.('.dk-sidebar.collapsed [data-tip]')) hideFloatTip()
  })
  document.addEventListener('focusout', hideFloatTip)
  document.addEventListener('scroll', hideFloatTip, true)
  document.addEventListener('click', hideFloatTip, true)
  window.addEventListener('popstate', () => {
    syncRouteFromUrl()
    if (isDesktopViewport()) render()
  })
  window.addEventListener('resize', () => {
    syncModeVisibility()
    if (isDesktopViewport()) render()
  })
  window.addEventListener('keydown', e => {
    if (!isDesktopViewport() || !deps) return
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      const st = deps.getState()
      if (isDesktopAuthed() && st.onboarded) {
        e.preventDefault()
        openCommandPalette()
      }
      return
    }
    if (e.key === 'Escape') {
      const cp = document.getElementById('cmdPaletteBd')
      if (cp) { cp.remove(); return }
      if (dFullscreenCode) {
        dFullscreenCode = null
        render()
        return
      }
    }
    const tag = (e.target?.tagName || '').toUpperCase()
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return
    const sheetOpen = document.getElementById('sheetBackdrop')?.classList.contains('open')
    if (sheetOpen) {
      if (e.key === ' ') {
        const fc = document.querySelector('#fcStage, .fc-card')
        if (fc) { e.preventDefault(); fc.click() }
      } else if (e.key >= '1' && e.key <= '4') {
        const opts = document.querySelectorAll('.quiz-sq-opt, .quiz-opt')
        const idx = Number(e.key) - 1
        if (opts[idx] && !opts[idx].disabled) { e.preventDefault(); opts[idx].click() }
      }
      return
    }
    if (e.key === 'Escape') {
      const ov = document.getElementById('overlayView')
      if (ov && ov.classList.contains('open')) {
        ov.querySelector('.detail-back')?.click()
        return
      }
    }
    const st = deps.getState()
    if (!isDesktopAuthed() || !st.onboarded || st.role === 'teacher' || (st.tab || 'home') !== 'home') return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      document.getElementById('dkNextWordBtn')?.click()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      const feed = deps.getFeedWords()
      if (!feed.length) return
      const curIdx = feed.findIndex(w => w.id === activeDetailId)
      const prevIdx = curIdx > 0 ? curIdx - 1 : feed.length - 1
      activeDetailId = feed[prevIdx].id
      render()
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault()
      document.querySelector('[data-dk-save]')?.click()
    } else if (e.key === ' ') {
      e.preventDefault()
      document.querySelector('.dk-hero-card [data-dk-speak]')?.click()
    }
  })
  syncModeVisibility()
}

function syncModeVisibility() {
  const desk = document.getElementById('desktopShell')
  const mob = document.getElementById('appShell')
  if (!desk || !mob) return
  const onDesktop = isDesktopViewport()
  document.body.classList.toggle('desktop-mode', onDesktop)
  desk.classList.toggle('active', onDesktop)
}

function render() {
  if (!deps) return
  syncModeVisibility()
  if (!isDesktopViewport()) return

  const shell = document.getElementById('desktopShell')
  if (!shell) return

  const {
    getState, saveState, renderAll, getAppIconUrl, getSealLogoUrl, getWordmarkHtml, getDisplayName, getEffectiveClass,
    getClassMeta, getFeedWords, getAllWords, getWordById, getWordMeta, getCoverForWord,
    getCollectionName, getAssignedBooks, getCurriculumClasses, getTeacherClasses, getSyncedClasses,
    getIndependentLabel, getScheduledSlotLabel, isSaved, toggleSave, schoolAbbrev,
    openSettingsSheet, openEditProfileSheet, openRemindersModal, openInterestsSheet,
    openRecallQuiz, openFlashcards, openMixedQuiz, openPracticeMenu, openOverlay,
    speakWord, generateWordAudio, switchRoleWithReload, applyTheme,
    INTEREST_OPTIONS, ICONS, ms, escapeHtml, showToast, BOOKS
  } = deps

  const state = getState()
  const isTeacher = state.role === 'teacher'
  const activeTab = isTeacher ? (state._deskTeacherTab || 'classes') : (state.tab || 'home')

  // Sync website favicon with chosen app icon
  const fav = document.querySelector('link[rel="icon"]')
  if (fav) fav.href = getAppIconUrl(192)

  // Sync URL bar & draft/menu persistence to current desktop route
  saveDesktopDrafts()
  pushDesktopUrl(getDesktopUrlForState(state, isTeacher, activeTab), true)

  // Block app access if not logged in; always show Home or Login until authenticated
  if (!isDesktopAuthed() || !state.onboarded || dForceEntry) {
    renderDesktopEntry(shell)
    return
  }

  const validSavedCount = state.savedIds.filter(id => getAllWords().some(w => w.id === id)).length

  // Sidebar nav items
  const navItems = isTeacher ? [
    { id: 'classes', icon: 'groups', label: 'All Classes' },
    { id: 'add', icon: 'add_circle', label: 'Assign' }
  ] : [
    { id: 'home', icon: 'home', label: 'Home' },
    { id: 'saved', icon: 'bookmark', label: 'Saved', badge: validSavedCount || '' },
    { id: 'curriculum', icon: 'groups', label: 'Classes' },
    { id: 'profile', icon: 'person', label: 'Profile' }
  ]

  let mainHtml = ''
  const inSettings = activeTab === 'settings'

  if (inSettings) {
    const user = deps.DB?.getUser?.()
    const perm = deps.getNotifState ? deps.getNotifState() : 'default'
    const upd = deps.getUpdateInfo ? deps.getUpdateInfo() : { updateAvailable: false, updateStatus: '' }
    const devOn = deps.getDevUnlocked ? deps.getDevUnlocked() : false
    const chosenIds = Array.isArray(state.profile.interests) ? state.profile.interests : []
    const appIcons = deps.APP_ICONS || []
    const secTitles = {
      account: ['ACCOUNT', 'Account & Security'],
      personalization: ['PERSONALIZATION', 'Appearance & Learning'],
      notifications: ['NOTIFICATIONS', 'Alerts & Reminders'],
      classes: ['CLASSES & SCHOOL', 'School & Sync'],
      about: ['ABOUT & LEGAL', 'About Vocabulum']
    }
    const [secEye, secTitle] = secTitles[dSettingsTab] || secTitles.account

    mainHtml = `
      <div class="dk-top">
        <div>
          <div class="app-eyebrow">${secEye}</div>
          <h1 class="dk-h1">${secTitle}</h1>
        </div>
        <button class="app-btn" id="dkSetBackApp" style="flex:none;padding:9px 15px">${ms('arrow_back', 'ms-sm')} Back to ${isTeacher ? 'Classes' : 'Home'}</button>
      </div>

      ${dSettingsTab === 'account' ? `
        <div class="dk-home-grid">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
              <div class="app-eyebrow set-label">${ms('verified_user', 'ms-xs')} Signed-In Account</div>
              <div class="prof-info-row"><span class="k">${ms('mail', 'ms-xs')} Email</span><span class="v">${escapeHtml(user?.email || 'Not signed in')}</span></div>
              <div class="prof-info-row"><span class="k">${ms('person', 'ms-xs')} Display Name</span><span class="v">${escapeHtml(getDisplayName())}</span></div>
              <div class="prof-info-row"><span class="k">${ms('alternate_email', 'ms-xs')} Username</span><span class="v">@${escapeHtml(state.profile.username || 'none')}</span></div>
              <div class="app-btns" style="margin-top:2px">
                <button class="app-btn" id="dkSetEditProfBtn">${ms('edit', 'ms-sm')} Edit Profile</button>
                <button class="app-btn" id="dkSetSyncBtn">${ms('sync', 'ms-sm')} Sync Now</button>
                <button class="app-btn" id="dkSetSignOutBtn" style="color:var(--red)">${ms('logout', 'ms-sm')} Sign Out</button>
              </div>
            </div>

            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('lock', 'ms-xs')} Change Password</div>
              <div class="app-pos">Update the password for your Vocabulum account (minimum 6 characters).</div>
              <input class="app-input" id="dkNewPassInp" type="password" placeholder="New password">
              <input class="app-input" id="dkConfPassInp" type="password" placeholder="Confirm new password">
              <button class="app-btn p" id="dkSavePassBtn" style="align-self:flex-start;flex:none;padding:9px 18px">${ms('key', 'ms-sm')} Update Password</button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div class="app-eyebrow set-label">${ms('passkey', 'ms-xs')} Passkeys</div>
                <span class="app-pill ${dPasskeyState.list.length ? '' : 'red'}" style="font-size:11px">${dPasskeyState.list.length ? `${dPasskeyState.list.length} Active` : 'None'}</span>
              </div>
              <div class="app-pos" style="line-height:1.5">Sign in instantly with Face ID, Touch ID, Windows Hello, or your device PIN without typing a password.</div>
              ${dPasskeyState.list.length ? `
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${dPasskeyState.list.map(pk => `
                    <div class="about-row">
                      <div style="min-width:0">
                        <div style="font-weight:600;font-size:13.5px">${escapeHtml(pk.device_name || 'Device Passkey')}</div>
                        <div class="app-pos" style="font-size:11.5px">Added ${new Date(pk.created_at).toLocaleDateString()}</div>
                      </div>
                      <button class="sq-del-btn icon-only" data-dk-delpk="${escapeHtml(pk.id)}" title="Remove passkey" aria-label="Remove passkey">${ms('delete', 'ms-xs')}</button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              ${deps.DB?.isPasskeySupported?.() ? `
                <button class="app-btn p" id="dkAddPasskeyBtn" style="align-self:flex-start;flex:none;padding:9px 16px">${ms('fingerprint', 'ms-sm')} Add Passkey</button>
              ` : `<div class="app-pos" style="font-size:12px">Passkeys are not supported in this browser.</div>`}
            </div>
            <div class="app-card danger-zone-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Danger Zone</div>
              <div class="serif" style="font-size:21px;line-height:1.2">Delete Account</div>
              <div class="app-pos" style="line-height:1.5">Permanently deletes your account, saved sets, progress, and <b>every class you created as a teacher</b> (students will no longer see those classes). This cannot be undone.</div>
              <input class="app-input" id="dkDelAcctInp" placeholder="Type DELETE to confirm">
              <button class="app-btn" id="dkDelAcctBtn" style="width:100%;color:var(--red);border-color:var(--red)">${ms('delete_forever', 'ms-sm')} Delete Account Permanently</button>
            </div>
          </div>
        </div>
      ` : dSettingsTab === 'personalization' ? `
        <div class="dk-home-grid">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('palette', 'ms-xs')} Appearance</div>
              <div class="app-seg">
                <button class="${(state.theme || 'system') === 'system' ? 'on' : ''}" data-dk-settheme="system">${ms('contrast', 'ms-xs')}System</button>
                <button class="${state.theme === 'light' ? 'on' : ''}" data-dk-settheme="light">${ms('light_mode', 'ms-xs')}Light</button>
                <button class="${state.theme === 'dark' ? 'on' : ''}" data-dk-settheme="dark">${ms('dark_mode', 'ms-xs')}Dark</button>
                <button class="${state.theme === 'mesa' ? 'on' : ''}" data-dk-settheme="mesa">${ms('landscape', 'ms-xs')}Mesa</button>
              </div>
            </div>
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('apps', 'ms-xs')} Website Icon</div>
              <div class="icon-picker-grid">
                ${appIcons.map(ic => `
                  <button class="icon-opt ${(state.appIcon || 'mesa') === ic.id ? 'on' : ''}" data-dk-seticon="${ic.id}">
                    <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}-512.png?v=153" alt="${ic.label}" width="64" height="64" decoding="async">
                    <span>${ic.label}</span>
                  </button>
                `).join('')}
              </div>
              <div class="app-pos" style="font-size:12px">Updates the browser tab favicon and sidebar logo immediately.</div>
            </div>
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('speed', 'ms-xs')} Vocabulary Level</div>
              <div class="prof-info-row"><span class="k">Current Level</span><span class="v">${escapeHtml(state.profile.ageGroup || 'Intermediate')}</span></div>
              <button class="app-btn" id="dkSetCalibBtn" style="width:100%">${ms('speed', 'ms-sm')} Take 30-Second Level Check</button>
            </div>
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('interests', 'ms-xs')} Interests (${chosenIds.length} Selected)</div>
            <div class="dk-int-grid" style="grid-template-columns:repeat(3,1fr)">
              ${INTEREST_OPTIONS.map(opt => `
                <button class="interest-box ${chosenIds.includes(opt.id) ? 'on' : ''}" data-dk-profint="${opt.id}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(opt.label)}</button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : dSettingsTab === 'notifications' ? `
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow set-label">${ms('notifications_active', 'ms-xs')} Daily Reminders (${state.reminders.filter(r => r.enabled).length} Active)</div>
              <button class="app-btn p" id="dkSetManageRemBtn" style="flex:none;padding:7px 14px">Manage Reminders</button>
            </div>
            ${state.reminders.length ? state.reminders.map(r => `
              <div class="about-row">
                <span><b>${escapeHtml(r.time)}</b> <small style="color:var(--mute)">${escapeHtml(deps.describeReminderRule ? deps.describeReminderRule(r) : '')}</small></span>
                <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-dk-remtog="${r.id}" aria-label="Toggle reminder"></button>
              </div>
            `).join('') : `<div class="app-pos">No reminders configured yet.</div>`}
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('notifications', 'ms-xs')} Browser Push Status</div>
            <div class="prof-info-row"><span class="k">Permission</span><span class="v" style="text-transform:capitalize">${escapeHtml(perm)}</span></div>
            ${perm !== 'granted' ? `<button class="app-btn p" id="dkSetEnableNotifBtn" style="width:100%">${ms('notifications_active', 'ms-sm')} Enable Browser Notifications</button>` : `<div class="app-pos">Background reminders and class invitation notifications are active on this browser.</div>`}
          </div>
        </div>
      ` : dSettingsTab === 'classes' ? `
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('account_balance', 'ms-xs')} School &amp; Role</div>
            <div class="prof-info-row"><span class="k">School</span><span class="v">${escapeHtml(state.profile.school || 'Not connected')}</span></div>
            <div class="prof-info-row"><span class="k">Account Role</span><span class="v" style="text-transform:capitalize">${escapeHtml(state.role || 'student')}</span></div>
            <div class="prof-info-row"><span class="k">${isTeacher ? 'Active Classes' : 'Joined Classes'}</span><span class="v">${isTeacher ? getTeacherClasses().length : (state.joinedClasses || []).length}</span></div>
            <div class="app-btns" style="margin-top:4px">
              <button class="app-btn" id="dkSetSchoolBtn">${ms('search', 'ms-sm')} ${state.profile.school ? 'Change School' : 'Find School'}</button>
              <button class="app-btn p" id="dkSetRefreshClsBtn">${ms('refresh', 'ms-sm')} Sync Classes</button>
            </div>
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('sync', 'ms-xs')} Sync Behavior</div>
            <div class="app-pos" style="line-height:1.5">Your classes, books, study sets, and syllabus units sync automatically on sign-in and whenever you click Sync Classes. If a teacher removes you from a class or deletes their account, those classes are automatically cleared from your view.</div>
          </div>
        </div>
      ` : `
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;align-items:center;gap:12px">
              <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="width:48px;height:48px;border:none;border-radius:0;background:transparent">
              <div>
                <div class="serif" style="font-size:20px;line-height:1.15">Vocabulum</div>
                <div class="app-pos" style="margin-top:2px">Daily English &amp; curriculum vocabulary</div>
              </div>
            </div>
            <div class="about-row" id="dkSetVerRow" style="cursor:pointer"><span>${ms('tag', 'ms-sm ms-mute')} Version</span><span class="mono">v${escapeHtml(deps.APP_VERSION || '')}</span></div>
            <div class="about-row"><span>${ms('build', 'ms-sm ms-mute')} Build</span><span class="mono">${escapeHtml(String(deps.APP_BUILD || '').replace('vocabulum-pwa-', ''))}</span></div>
            <div class="about-row"><span>${ms('record_voice_over', 'ms-sm ms-mute')} Voice Engine</span><span>${escapeHtml(deps.getVoiceStatus ? deps.getVoiceStatus() : '')}</span></div>
            <div class="about-row"><span>${ms('cloud', 'ms-sm ms-mute')} Cloud</span><span>${escapeHtml(deps.DB ? deps.DB.getStatusLabel() : 'Local Only')}</span></div>
            ${upd.updateStatus ? `<div class="app-pos" style="color:${upd.updateAvailable ? 'var(--red)' : 'var(--mute)'}">${escapeHtml(upd.updateStatus)}</div>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
              <button class="app-btn" id="dkSetCheckUpdBtn" style="flex:1">${ms('refresh', 'ms-sm')} Check for Updates</button>
              ${upd.updateAvailable ? `<button class="app-btn p" id="dkSetApplyUpdBtn" style="flex:1">${ms('system_update', 'ms-sm')} Update Now</button>` : ''}
            </div>
            <div class="app-btns" style="margin-top:2px">
              <button class="app-btn" id="dkSetPrivacyBtn">${ms('shield', 'ms-xs')} Privacy Policy</button>
              <button class="app-btn" id="dkSetTermsBtn">${ms('gavel', 'ms-xs')} Terms of Service</button>
            </div>
          </div>

          ${devOn ? `
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="app-eyebrow set-label">${ms('terminal', 'ms-xs')} Dev Tools</div>
                <button class="chip-btn" id="dkHideDevBtn">Hide</button>
              </div>
              <button class="app-btn p" id="dkDevSwitchRoleBtn" style="width:100%">${ms(isTeacher ? 'school' : 'co_present', 'ms-sm')} Switch to ${isTeacher ? 'Student' : 'Teacher'} UI</button>
              ${isTeacher ? `
                <button class="app-btn ${state.districtPlan ? 'saved' : ''}" id="dkDevDistBtn" style="width:100%">${ms(state.districtPlan ? 'verified' : 'lock', 'ms-sm')} District Plan: ${state.districtPlan ? 'ON' : 'OFF'}</button>
              ` : ''}
            </div>
          ` : `
            <div class="app-card" style="display:flex;flex-direction:column;gap:8px;justify-content:center">
              <div class="app-eyebrow set-label">${ms('verified', 'ms-xs')} Free for Students &amp; Teachers</div>
              <div class="app-pos" style="line-height:1.5">Vocabulum is built with zero ads, zero clutter, and full U.S. student privacy compliance (FERPA / COPPA).</div>
            </div>
          `}
        </div>
      `}
    `
  } else if (!isTeacher) {
    /* ==================== STUDENT DESKTOP VIEWS ==================== */
    if (activeTab === 'home') {
      const cls = getEffectiveClass()
      const meta = getClassMeta(cls)
      const feed = getFeedWords()
      const mainW = (activeDetailId && getWordById(activeDetailId)) || feed[0]
      const wm = getWordMeta(mainW.id)
      const saved = isSaved(mainW.id)
      const cover = meta.cover || getCoverForWord(mainW)
      const activeRems = state.reminders.filter(r => r.enabled).length
      const upNext = feed.slice(0, 14)
      const isMastered = state.recalledIds.includes(mainW.id)
      const curPos = Math.max(1, feed.findIndex(w => w.id === mainW.id) + 1)
      const streakDays = deps.getStreakCount ? deps.getStreakCount() : 0
      const dueIds = deps.getDueReviewIds ? deps.getDueReviewIds() : []

      mainHtml = `
        <div class="dk-top">
          <div>
            <h1 class="dk-h1">Today's Words</h1>
            <div class="dk-inline-stats">
              <span><b>${validSavedCount}</b> Saved</span>
              <span>·</span>
              <span><b>${state.recalledIds.length}</b> Mastered</span>
              <span>·</span>
              <span><b>${streakDays}d</b> Streak</span>
              <span>·</span>
              <span>${escapeHtml(meta.label)} (${curPos}/${feed.length})</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <div class="class-wrap">
              <span>${escapeHtml(meta.label)}</span>
              <span class="ic class-chev">${ICONS.chevDown}</span>
              <select class="class-select-native" id="dkClassSelect">
                <option value="all" ${cls === 'all' ? 'selected' : ''}>All</option>
                ${state.schoolConnected ? Object.values(getCurriculumClasses()).map(c => `<option value="${c.id}" ${cls === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('') : ''}
                <option value="ind" ${cls === 'ind' ? 'selected' : ''}>Independent</option>
              </select>
            </div>
            <button class="app-btn" id="dkRefreshBtn" style="flex:none;padding:8px 14px">${ms('refresh', 'ms-sm')} Shuffle</button>
            <div class="cls-dots-wrap">
              <button class="app-btn p" id="dkCreateBtn" style="flex:none;padding:8px 14px">${ms('add', 'ms-sm')} Create ${ms('expand_more', 'ms-xs')}</button>
              <div class="cls-dots-menu" id="dkCreateMenu">
                <button type="button" id="dkCreateWordOpt">${ms('spellcheck', 'ms-xs')} Individual Word</button>
                <button type="button" id="dkCreateSetOpt">${ms('library_books', 'ms-xs')} Study Set</button>
              </div>
            </div>
          </div>
        </div>

        ${dueIds.length ? `
          <button class="due-review-bar" id="dkDueReviewBtn">
            <span>${ms('schedule', 'ms-sm')} <b>${dueIds.length} word${dueIds.length === 1 ? '' : 's'} due for spaced-repetition review</b></span>
            <span class="app-pos" style="color:var(--red);font-weight:600">Review Now →</span>
          </button>
        ` : ''}

        <div class="dk-home-grid">
          <div class="app-card dk-hero-card">
            <div class="dk-hero-top">
              <div class="src-row" style="min-width:0;flex:1">
                ${cover ? `<img class="src-cover" src="${cover}" alt="">` : ''}
                <div style="min-width:0">
                  <div class="app-eyebrow">${escapeHtml(mainW.source)}</div>
                  ${mainW.loc && mainW.loc.toLowerCase() !== (mainW.source || '').toLowerCase() ? `<div class="app-pos">${escapeHtml(mainW.loc)}</div>` : ''}
                </div>
              </div>
              <div class="dk-hero-top-actions">
                <button class="app-btn ${saved ? 'saved' : 'p'}" data-dk-save="${mainW.id}" style="flex:none;padding:8px 14px">${ms(saved ? 'bookmark_added' : 'bookmark', 'ms-sm')} ${saved ? 'Saved' : 'Save'}</button>
                <button class="app-btn" id="dkNextWordBtn" style="flex:none;padding:8px 14px">${ms('arrow_forward', 'ms-sm')} Next</button>
                <button class="icon-sq-btn" id="dkRemindersBtn" title="Daily Reminders (${activeRems}x / day)" aria-label="Daily Reminders">${ms('notifications_active', 'ms-sm')}</button>
                <button class="icon-sq-btn" id="dkKbdHelpBtn" title="Keyboard shortcuts" aria-label="Keyboard shortcuts">${ms('help_outline', 'ms-sm')}</button>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">
                <div class="serif" style="font-size:40px;line-height:1.1">${escapeHtml(mainW.word)}</div>
                <div class="app-pos" style="font-size:14px">${escapeHtml(mainW.pos)}</div>
                <span class="app-pill ${isMastered ? '' : 'red'}" style="font-size:11px;padding:3px 9px">${isMastered ? 'Mastered' : 'Learning'}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex:none">
                <button class="chip-btn ${state.slowAudio ? 'on' : ''}" id="dkSlowAudioBtn" title="Slow pronunciation (0.75x)" style="padding:5px 9px;font-size:11.5px;font-weight:700">0.75x</button>
                <button class="chip-btn" id="dkReadCardBtn" title="Read whole card aloud" style="padding:5px 9px;font-size:11.5px">${ms('record_voice_over', 'ms-xs')} Read</button>
                <button class="speak-btn" data-dk-speak="${escapeHtml(mainW.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            </div>
            ${wm.pron ? `<div class="app-pos">/${escapeHtml(wm.pron)}/</div>` : ''}
            <div class="app-def" style="font-size:17px;line-height:1.55">${escapeHtml(mainW.def)}</div>
            ${(() => {
              const exTxt = String(mainW.quote || mainW.example || '').trim()
              const attr = deps.buildBookQuoteAttributionHtml ? deps.buildBookQuoteAttributionHtml(mainW) : ''
              return exTxt ? `<div class="quote-box"><i>"${deps.highlightQuoteWord ? deps.highlightQuoteWord(exTxt, mainW) : escapeHtml(exTxt)}"</i>${attr}</div>` : ''
            })()}
            <div class="dk-syn-block">
              <div class="app-pos" style="margin-bottom:6px">SIMPLER SYNONYMS</div>
              <div class="dk-syn-chips">
                ${(mainW.synonyms || []).map(s => `<span class="prof-tag">${escapeHtml(s)}</span>`).join('')}
              </div>
            </div>
            ${wm.root ? `<div class="root-note"><b>Origin</b>${escapeHtml(wm.root)}</div>` : ''}
            ${(() => {
              const roots = deps.getWordRoots ? deps.getWordRoots(mainW) : []
              const related = deps.getRelatedWordsByRoot ? deps.getRelatedWordsByRoot(mainW, 5) : []
              if (!roots.length) return ''
              return `
                <div style="display:flex;flex-direction:column;gap:7px">
                  <div class="root-chip-row">
                    ${roots.map(r => `<span class="root-chip"><b>${escapeHtml(r.label)}</b> ${escapeHtml(r.meaning)}</span>`).join('')}
                  </div>
                  ${related.length ? `
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <span class="app-pos" style="font-size:11.5px">Same root:</span>
                      ${related.map(rw => `<button class="chip-btn" data-dk-open="${escapeHtml(rw.id)}" style="font-size:11.5px;padding:3px 9px">${escapeHtml(rw.word)}</button>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `
            })()}
            <div class="dk-hero-note-row">
              ${ms('edit_note', 'ms-sm ms-mute')}
              <input class="note-inline-inp" id="dkHeroNoteInp" data-note-wid="${escapeHtml(mainW.id)}" maxlength="140" placeholder="Add a personal memory note (shows on flashcards)..." value="${escapeHtml(state.wordNotes?.[mainW.id] || '')}">
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
              <button class="app-btn p" id="dkHeroPracticeBtn" style="flex:none;padding:10px 22px">${ms('school', 'ms-sm')} Practice</button>
              <button class="app-btn" data-dk-recall="${mainW.id}" style="flex:none;padding:10px 16px">${ms('quiz', 'ms-sm')} Test This Word</button>
            </div>
          </div>

          <div class="dk-upnext-col" style="display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow" style="color:var(--mute)">Up Next (${upNext.length})</div>
            <div class="dk-flat-list dk-upnext-list" style="max-height:500px">
              ${upNext.map((w, i) => {
                const slotLbl = getScheduledSlotLabel(i)
                return `
                  <button class="dk-flat-row ${w.id === mainW.id ? 'on' : ''}" data-dk-word="${w.id}">
                    <div style="min-width:0;flex:1">
                      <div class="w" style="font-size:15.5px">${escapeHtml(w.word)} <span class="app-pos" style="font-size:11.5px;font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                      <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</div>
                    </div>
                    ${slotLbl ? `<span class="tag">${escapeHtml(slotLbl)}</span>` : ''}
                  </button>
                `
              }).join('')}
            </div>
          </div>
        </div>
      `
    } else if (activeTab === 'saved') {
      const savedWords = state.savedIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
      const filtered = dSavedSearch
        ? savedWords.filter(w => w.word.toLowerCase().includes(dSavedSearch.toLowerCase()) || w.synonyms.join(' ').toLowerCase().includes(dSavedSearch.toLowerCase()))
        : savedWords
      const groups = new Map()
      for (const w of filtered) {
        const key = getCollectionName(w)
        if (!groups.has(key)) groups.set(key, { name: key, cover: getCoverForWord(w), words: [] })
        groups.get(key).words.push(w)
      }
      for (const g of groups.values()) {
        if (dSavedWordSort === 'az') g.words.sort((a, b) => a.word.localeCompare(b.word))
        else if (dSavedWordSort === 'review') g.words.sort((a, b) => Number(state.recalledIds.includes(a.id)) - Number(state.recalledIds.includes(b.id)))
      }
      const groupList = [...groups.values()]
      if (dSavedCollSort === 'count') groupList.sort((a, b) => b.words.length - a.words.length)
      else if (dSavedCollSort === 'az') groupList.sort((a, b) => a.name.localeCompare(b.name))
      const masteredCount = savedWords.filter(w => state.recalledIds.includes(w.id)).length
      const masteryPct = savedWords.length ? Math.round((masteredCount / savedWords.length) * 100) : 0
      const openColl = dOpenSavedColl ? groupList.find(g => g.name === dOpenSavedColl) : null

      if (openColl) {
        mainHtml = `
          <div class="dk-top">
            <div style="display:flex;align-items:center;gap:14px">
              <button class="app-btn" id="dkSavedBackColls" style="flex:none;padding:8px 14px">${ms('arrow_back', 'ms-sm')} All Sets</button>
              ${openColl.cover ? `<img src="${openColl.cover}" style="width:42px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--line)" alt="">` : ''}
              <div>
                <div class="app-eyebrow">SAVED SET · ${openColl.words.length} WORD${openColl.words.length === 1 ? '' : 'S'}</div>
                <h1 class="dk-h1" style="font-size:28px">${escapeHtml(openColl.name)}</h1>
              </div>
            </div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
              ${(() => {
                const cm = (state.customSets || []).find(s => !s.remoteClassId && s.name === openColl.name)
                return cm ? `<button class="app-btn" id="dkOpenCollEdit" data-dk-editset="${escapeHtml(cm.id)}" style="flex:none;padding:9px 14px">${ms('edit', 'ms-sm')} Edit Set</button>` : ''
              })()}
              <button class="app-btn" id="dkOpenCollPrint" style="flex:none;padding:9px 14px">${ms('print', 'ms-sm')} Print Quiz</button>
              <button class="app-btn" id="dkOpenCollFc" style="flex:none;padding:9px 15px">${ms('style', 'ms-sm')} Flashcards</button>
              <button class="app-btn p" id="dkOpenCollQz" style="flex:none;padding:9px 15px">${ms('quiz', 'ms-sm')} Quiz</button>
            </div>
          </div>
          <div class="dk-word-grid">
            ${openColl.words.map(w => `
              <div class="app-card" style="display:flex;flex-direction:column;gap:8px;cursor:pointer" data-dk-open="${w.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div class="serif" style="font-size:20px">${escapeHtml(w.word)}</div>
                  <div style="display:flex;gap:6px;align-items:center">
                    <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                    <button class="sq-del-btn icon-only" data-dk-unsave="${w.id}" aria-label="Remove">${ms('delete', 'ms-xs')}</button>
                  </div>
                </div>
                <div class="app-pos">${escapeHtml(w.pos || '')}${w.loc ? ' · ' + escapeHtml(w.loc) : ''}</div>
                <div style="font-size:13.5px;line-height:1.45">${escapeHtml(w.def || '')}</div>
                <div class="app-pos"><b>Simpler:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
              </div>
            `).join('')}
          </div>
        `
      } else {
        mainHtml = `
          <div class="dk-top">
            <div style="min-width:0">
              <h1 class="dk-h1">Saved Sets</h1>
              <div class="dk-slim-progress-row">
                <span class="app-pos">${savedWords.length} word${savedWords.length === 1 ? '' : 's'} · ${groupList.length} set${groupList.length === 1 ? '' : 's'} · <b>${masteryPct}% mastered</b> (${masteredCount}/${savedWords.length})</span>
                <div class="dk-slim-bar"><i style="width:${masteryPct}%"></i></div>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input class="app-input" id="dkSavedSearch" placeholder="Search saved..." value="${escapeHtml(dSavedSearch)}" style="width:190px">
              <select class="app-select" id="dkSavedSortSel" style="width:auto;min-width:130px;padding:8px 28px 8px 12px;font-size:13px">
                <option value="recent" ${dSavedWordSort === 'recent' ? 'selected' : ''}>Sort: Recent</option>
                <option value="az" ${dSavedWordSort === 'az' ? 'selected' : ''}>Sort: A-Z</option>
                <option value="review" ${dSavedWordSort === 'review' ? 'selected' : ''}>Sort: Needs Review</option>
              </select>
              <button class="app-btn" id="dkOpenLookupModal" style="flex:none;padding:9px 14px">${ms('add', 'ms-sm')} Look Up Word</button>
              ${savedWords.length ? `
                <button class="app-btn p" id="dkSavedPracAll" style="flex:none;padding:9px 15px">${ms('school', 'ms-sm')} Practice All</button>
              ` : ''}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:20px">
            ${groupList.length ? `
              <div class="dk-sets-grid">
                ${groupList.map(g => `
                  <div class="saved-coll-row" data-dk-opencoll="${escapeHtml(g.name)}">
                    <div class="saved-coll-left">
                      ${g.cover ? `<img class="saved-coll-thumb" src="${g.cover}" alt="">` : ''}
                      <div style="min-width:0">
                        <div class="saved-coll-name">${escapeHtml(g.name)}</div>
                        <div class="app-pos" style="font-size:11.5px">${g.words.length} word${g.words.length === 1 ? '' : 's'}</div>
                      </div>
                    </div>
                    <div class="saved-coll-pills-wrap">
                      <div class="saved-coll-pills">
                        ${g.words.slice(0, 6).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                      </div>
                      <span class="saved-coll-fade" aria-hidden="true"></span>
                    </div>
                    <button class="saved-coll-open" data-dk-opencoll="${escapeHtml(g.name)}">Open</button>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="dk-empty-box" style="padding:36px"><div class="app-eyebrow">NO SAVED WORDS YET</div><div class="app-pos">Save words from Home or Classes, or click <b>+ Look Up Word</b> above to add any English word.</div></div>`}

            ${filtered.length ? `
              ${(() => {
                const gridWords = dSavedMasteryFilter === 'mastered'
                  ? filtered.filter(w => state.recalledIds.includes(w.id))
                  : dSavedMasteryFilter === 'learning'
                    ? filtered.filter(w => !state.recalledIds.includes(w.id))
                    : filtered
                return `
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap">
                      <div class="app-eyebrow" style="color:var(--mute)">All Saved Words (${gridWords.length})</div>
                      <div style="display:flex;gap:6px">
                        <button class="chip-btn ${dSavedMasteryFilter === 'all' ? 'on' : ''}" data-dk-mfilt="all">All</button>
                        <button class="chip-btn ${dSavedMasteryFilter === 'learning' ? 'on' : ''}" data-dk-mfilt="learning">Still Learning</button>
                        <button class="chip-btn ${dSavedMasteryFilter === 'mastered' ? 'on' : ''}" data-dk-mfilt="mastered">Mastered</button>
                      </div>
                    </div>
                    ${gridWords.length ? `
                      <div class="dk-flat-list">
                        ${gridWords.map(w => {
                          const mastered = state.recalledIds.includes(w.id)
                          return `
                            <div class="dk-flat-word-row" data-dk-open="${w.id}">
                              <div style="min-width:0;flex:1">
                                <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
                                  <span class="serif" style="font-size:19px;font-weight:600">${escapeHtml(w.word)}</span>
                                  <span class="app-pos" style="font-size:12px">${escapeHtml(w.pos || '')} · ${escapeHtml(getCollectionName(w))}</span>
                                  <span class="app-pill ${mastered ? '' : 'red'}" style="font-size:10px;padding:2px 7px">${mastered ? 'Mastered' : 'Learning'}</span>
                                </div>
                                <div style="font-size:13.5px;color:var(--ink-2);margin-top:2px;line-height:1.4">${escapeHtml(w.def || '')}</div>
                              </div>
                              <div style="display:flex;gap:6px;align-items:center;flex:none">
                                <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                                <button class="sq-del-btn icon-only" data-dk-unsave="${w.id}" aria-label="Remove">${ms('delete', 'ms-xs')}</button>
                              </div>
                            </div>
                          `
                        }).join('')}
                      </div>
                    ` : `<div class="app-pos" style="padding:18px 0">No words match this filter yet.</div>`}
                  </div>
                `
              })()}
            ` : ''}
          </div>
        `
      }
    } else if (activeTab === 'curriculum') {
      const studentClasses = deps.getStudentClasses ? deps.getStudentClasses() : []
      const openStuCls = dOpenStuClassId ? studentClasses.find(c => c.id === dOpenStuClassId) : null
      const joinedCodes = Array.isArray(state.joinedClasses) ? state.joinedClasses : []
      const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

      if (openStuCls) {
        const metaBits = [openStuCls.teacherName, openStuCls.period, openStuCls.room, openStuCls.subject].filter(Boolean).join(' · ')
        const clsWordIds = openStuCls.recentWords.map(w => w.id)
        const themeKey = openStuCls.color || gcThemes[Math.max(0, studentClasses.findIndex(c => c.id === openStuCls.id)) % gcThemes.length]

        mainHtml = `
          <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:20px">
          <div class="dk-gc-banner ${escapeHtml(themeKey)}">
            <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(openStuCls.subject || openStuCls.name, openStuCls.icon) : 'menu_book')}</span></div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap">
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="dk-gc-back" id="dkStuBackClasses">${ms('arrow_back', 'ms-xs')} All Classes</button>
                <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${escapeHtml(state.profile.school ? schoolAbbrev(state.profile.school) : 'CLASS')} · ${(openStuCls.sets || []).length} SET${(openStuCls.sets || []).length === 1 ? '' : 'S'} · ${openStuCls.books.length} BOOK${openStuCls.books.length === 1 ? '' : 'S'} · ${openStuCls.recentWords.length} WORD${openStuCls.recentWords.length === 1 ? '' : 'S'}</div>
                <h1 class="serif" style="font-size:34px;line-height:1.1;margin:0;color:#fff">${escapeHtml(openStuCls.name)}</h1>
                ${metaBits ? `<div style="font-size:14px;color:rgba(255,255,255,.9)">${escapeHtml(metaBits)}</div>` : ''}
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                ${clsWordIds.length ? `
                  <button class="app-btn" id="dkCurrFc" style="flex:none;padding:9px 15px;background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.32);color:#fff">${ms('style', 'ms-sm')} Flashcards</button>
                  <button class="app-btn" id="dkCurrQz" style="flex:none;padding:9px 16px;background:#fff;border-color:#fff;color:#1e1814">${ms('quiz', 'ms-sm')} Quiz (${clsWordIds.length})</button>
                ` : ''}
                <div class="cls-dots-wrap">
                  <button class="cls-dots-btn on-dark" data-dk-clsmenu-btn="${escapeHtml(openStuCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                  <div class="cls-dots-menu" data-dk-clsmenu="${escapeHtml(openStuCls.id)}">
                    <button type="button" class="danger" data-dk-leavescls="${escapeHtml(openStuCls.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
                  </div>
                </div>
                <button class="cls-dots-btn on-dark" id="dkStuClsInfoBtn" title="Class Info" aria-label="Class Info">${ms('info', 'ms-sm')}</button>
              </div>
            </div>
            <div style="margin-top:14px">
              <div class="dk-gc-tabs">
                <button class="${dStuClassSubTab === 'sets' ? 'on' : ''}" data-dk-stuclstab="sets">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
                <button class="${dStuClassSubTab === 'words' ? 'on' : ''}" data-dk-stuclstab="words">${ms('spellcheck', 'ms-xs')} Words (${openStuCls.recentWords.length})</button>
                <button class="${dStuClassSubTab === 'people' ? 'on' : ''}" data-dk-stuclstab="people">${ms('groups', 'ms-xs')} People (${(openStuCls.roster || []).length + 1})</button>
              </div>
            </div>
          </div>

          ${dStuClassSubTab === 'sets' ? `
            ${(() => {
              const allUnits = Array.isArray(openStuCls.units) ? openStuCls.units : []
              const activeUnits = allUnits.filter(u => u.active)
              const useCustomUnits = allUnits.length > 0
              const activeUnitIds = new Set(activeUnits.map(u => u.id))
              const autoBookTabs = !useCustomUnits && openStuCls.books.length > 1
                ? openStuCls.books.map(b => ({ id: 'bk:' + b.id, name: b.title }))
                : []
              const stuTabs = useCustomUnits ? activeUnits : autoBookTabs
              if (dStuUnitTab !== 'all' && !stuTabs.some(t => t.id === dStuUnitTab)) dStuUnitTab = 'all'

              let visSets = openStuCls.sets || []
              let visBooks = openStuCls.books || []
              if (useCustomUnits) {
                visSets = visSets.filter(s => !s.unitId || activeUnitIds.has(s.unitId))
                visBooks = visBooks.filter(b => !b.unitId || activeUnitIds.has(b.unitId))
                if (dStuUnitTab !== 'all') {
                  visSets = visSets.filter(s => s.unitId === dStuUnitTab)
                  visBooks = visBooks.filter(b => b.unitId === dStuUnitTab)
                }
              } else if (dStuUnitTab.startsWith('bk:')) {
                const targetBkId = dStuUnitTab.slice(3)
                visBooks = visBooks.filter(b => b.id === targetBkId)
                visSets = []
              }
              const visWords = dStuUnitTab === 'all'
                ? openStuCls.recentWords
                : [
                    ...visSets.flatMap(s => s.words || []),
                    ...visBooks.flatMap(b => b.words || [])
                  ]
              const clsMastered = visWords.filter(w => state.recalledIds.includes(w.id)).length
              const clsPct = visWords.length ? Math.round((clsMastered / visWords.length) * 100) : 0
              const isAllEmpty = !visSets.length && !visBooks.length && !visWords.length
              return `
                ${stuTabs.length ? `
                  <div class="unit-pill-bar">
                    <button class="unit-tab ${dStuUnitTab === 'all' ? 'on' : ''}" data-dk-stuunit="all">All Active</button>
                    ${stuTabs.map(t => `<button class="unit-tab ${dStuUnitTab === t.id ? 'on' : ''}" data-dk-stuunit="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`).join('')}
                  </div>
                ` : ''}
                ${isAllEmpty ? `
                  <div class="dk-empty-box" style="padding:48px 28px;text-align:center;align-items:center">
                    <div class="app-eyebrow set-label">${ms('auto_stories', 'ms-xs')} Nothing Assigned Yet</div>
                    <div class="serif" style="font-size:24px;line-height:1.2">Your teacher hasn't posted any sets or books yet</div>
                    <div class="app-pos" style="max-width:440px;line-height:1.5">Sets, reading units, and vocabulary from ${escapeHtml(openStuCls.teacherName || 'your teacher')} will appear here as soon as they're assigned.</div>
                    <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap;justify-content:center">
                      <button class="app-btn" id="dkClsBrowseLib" style="flex:none;padding:9px 16px">${ms('local_library', 'ms-sm')} Browse Classics Library</button>
                      <button class="app-btn p" id="dkClsPracSaved" style="flex:none;padding:9px 16px">${ms('style', 'ms-sm')} Practice Saved Words</button>
                    </div>
                  </div>
                ` : `
                <div class="dk-home-grid">
                  <div style="display:flex;flex-direction:column;gap:18px;min-width:0">
                    ${visSets.length ? `
                    <div>
                      <div class="cls-hscroll-head">
                        <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${visSets.length})</div>
                        ${visSets.length > 1 ? `
                          <div class="cls-hscroll-arrows">
                            <button class="cls-arrow-btn" data-hscroll-prev="dkStuSetsRow" aria-label="Scroll sets left">${ms('chevron_left', 'ms-sm')}</button>
                            <button class="cls-arrow-btn" data-hscroll-next="dkStuSetsRow" aria-label="Scroll sets right">${ms('chevron_right', 'ms-sm')}</button>
                          </div>
                        ` : ''}
                      </div>
                        <div class="cls-hscroll-row" id="dkStuSetsRow">
                          ${visSets.map(s => `
                            <div class="app-card cls-hbook-card" style="display:flex;flex-direction:column;gap:10px">
                              <div>
                                <div class="app-eyebrow">TEACHER SET · ${(s.words || []).length} WORD${(s.words || []).length === 1 ? '' : 'S'}</div>
                                <div class="serif" style="font-size:19px;margin:2px 0;line-height:1.2">${escapeHtml(s.name)}</div>
                                ${s.description ? `<div class="app-pos">${escapeHtml(s.description)}</div>` : ''}
                              </div>
                              ${(s.words || []).length ? `
                                <div class="dk-syn-chips">
                                  ${s.words.slice(0, 5).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                                </div>
                                <div class="app-btns" style="margin-top:auto">
                                  <button class="app-btn" data-dk-setfc="${escapeHtml(s.id)}">${ms('style', 'ms-sm')} Flashcards</button>
                                  <button class="app-btn p" data-dk-setqz="${escapeHtml(s.id)}">${ms('quiz', 'ms-sm')} Quiz</button>
                                </div>
                              ` : ''}
                            </div>
                          `).join('')}
                        </div>
                    </div>
                    ` : ''}

                    ${visBooks.length ? `
                    <div>
                      <div class="cls-hscroll-head">
                        <div class="app-eyebrow" style="color:var(--mute)">Books in ${escapeHtml(openStuCls.name)} (${visBooks.length})</div>
                        ${visBooks.length > 1 ? `
                          <div class="cls-hscroll-arrows">
                            <button class="cls-arrow-btn" data-hscroll-prev="dkStuBooksRow" aria-label="Scroll books left">${ms('chevron_left', 'ms-sm')}</button>
                            <button class="cls-arrow-btn" data-hscroll-next="dkStuBooksRow" aria-label="Scroll books right">${ms('chevron_right', 'ms-sm')}</button>
                          </div>
                        ` : ''}
                      </div>
                        <div class="cls-hscroll-row" id="dkStuBooksRow">
                          ${visBooks.map(b => `
                            <div class="app-card cls-hbook-card">
                              <div class="curr-book-top">
                                <img class="curr-cover" src="${escapeHtml(BOOKS.getBookCover(b, openStuCls?.color))}" alt="">
                                <div style="min-width:0;flex:1">
                                  <div class="app-eyebrow">${(b.words || []).length} WORDS</div>
                                  <div class="serif" style="font-size:19px;margin:2px 0;line-height:1.2">${escapeHtml(b.title)}</div>
                                  <div class="app-pos">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                                  ${b.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600;margin-top:4px">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(b.dueDate) : b.dueDate)}</div>` : ''}
                                </div>
                              </div>
                              ${(b.words || []).length ? `
                                <div class="app-btns" style="margin-top:0">
                                  <button class="app-btn" data-dk-bkfc="${b.id}">${ms('style', 'ms-sm')} Flashcards</button>
                                  <button class="app-btn p" data-dk-bkqz="${b.id}">${ms('quiz', 'ms-sm')} Quiz</button>
                                </div>
                              ` : ''}
                            </div>
                          `).join('')}
                        </div>
                    </div>
                    ` : ''}
                  </div>

                  <div style="display:flex;flex-direction:column;gap:14px">
                    <div class="dk-flat-panel">
                      <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} Class Mastery</div>
                      <div style="display:flex;justify-content:space-between;align-items:baseline">
                        <div class="serif" style="font-size:28px">${clsPct}%</div>
                        <div class="app-pos">${clsMastered} of ${openStuCls.recentWords.length} mastered</div>
                      </div>
                      <div class="dk-slim-bar" style="width:100%"><i style="width:${clsPct}%"></i></div>
                      ${clsWordIds.length ? `
                        <div class="app-btns" style="margin-top:4px">
                          <button class="app-btn" data-dk-cls-sidefc="1">${ms('style', 'ms-sm')} Flashcards</button>
                          <button class="app-btn p" data-dk-cls-sideqz="1">${ms('quiz', 'ms-sm')} Quiz</button>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>

                ${visWords.length ? `
                <div style="margin-top:4px">
                  <div class="cls-hscroll-head">
                    <div class="app-eyebrow" style="color:var(--mute)">Recent Class Words (${visWords.length})</div>
                    ${visWords.length > 3 ? `
                      <div class="cls-hscroll-arrows">
                        <button class="cls-arrow-btn" data-hscroll-prev="dkStuWordsRow" aria-label="Scroll words left">${ms('chevron_left', 'ms-sm')}</button>
                        <button class="cls-arrow-btn" data-hscroll-next="dkStuWordsRow" aria-label="Scroll words right">${ms('chevron_right', 'ms-sm')}</button>
                      </div>
                    ` : ''}
                  </div>
                    <div class="cls-hscroll-row" id="dkStuWordsRow">
                      ${visWords.map(w => {
                        const wCover = getCoverForWord(w)
                        return `
                          <div class="app-card cls-hword-card" data-dk-open="${w.id}" style="cursor:pointer">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                              <div style="min-width:0">
                                <div class="serif" style="font-size:20px;line-height:1.15">${escapeHtml(w.word)}</div>
                                <div class="app-pos">${escapeHtml(w.pos || '')}${w.chapter ? ' · ' + escapeHtml(w.chapter) : ''}</div>
                              </div>
                              <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                            </div>
                            <div class="app-pos" style="font-size:12.5px"><b>Simpler:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                            <div class="cls-hword-src">
                              ${wCover ? `<img src="${wCover}" alt="">` : `<span class="cls-hword-src-ic">${ms('menu_book', 'ms-xs')}</span>`}
                              <span>${escapeHtml(w.source || openStuCls.name)}</span>
                            </div>
                          </div>
                        `
                      }).join('')}
                    </div>
                </div>
                ` : ''}
                `}
              `
            })()}
          ` : dStuClassSubTab === 'words' ? `
            ${openStuCls.recentWords.length ? `
              <div class="dk-word-grid">
                ${openStuCls.recentWords.map(w => `
                  <div class="app-card" style="display:flex;flex-direction:column;gap:8px;cursor:pointer" data-dk-open="${w.id}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <div class="serif" style="font-size:20px">${escapeHtml(w.word)}</div>
                      <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                    </div>
                    <div class="app-pos">${escapeHtml(w.pos || '')}${w.source ? ' · ' + escapeHtml(w.source) : ''}</div>
                    <div style="font-size:13.5px;line-height:1.45">${escapeHtml(w.def || '')}</div>
                    <div class="app-pos"><b>Simpler:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card" style="color:var(--mute)">No vocabulary words posted in this class yet.</div>`}
          ` : `
            <div class="dk-home-grid">
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('school', 'ms-xs')} Teacher</div>
                <div class="app-item" style="cursor:default">
                  <div style="min-width:0">
                    <div class="w" style="font-size:16px">${escapeHtml(openStuCls.teacherName || 'Teacher')}</div>
                    <div class="s">${escapeHtml(openStuCls.subject || openStuCls.name)}</div>
                  </div>
                  <span class="app-pill" style="font-size:11px">Instructor</span>
                </div>
              </div>
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('groups', 'ms-xs')} Classmates (${(openStuCls.roster || []).length})</div>
                ${(openStuCls.roster || []).length ? `
                  <div class="app-list">
                    ${openStuCls.roster.map(s => `
                      <div class="app-item" style="cursor:default">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0">
                          <div class="avatar-btn ${s.avatar ? 'has-photo' : ''}" style="width:34px;height:34px;flex:none;cursor:default">
                            ${s.avatar ? `<img src="${escapeHtml(s.avatar)}" alt="">` : `<span class="ic" style="height:15px;opacity:.55">${ICONS.prof}</span>`}
                          </div>
                          <div style="min-width:0">
                            <div class="w" style="font-size:15.5px">${escapeHtml(s.name || s.email || 'Student')} ${s.username ? `<span class="app-pos" style="font-weight:500">@${escapeHtml(s.username)}</span>` : ''}</div>
                            ${s.email ? `<div class="s">${escapeHtml(s.email)}</div>` : ''}
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-pos">No classmates listed on this roster yet.</div>`}
              </div>
            </div>
          `}
          </div>
        `
      } else {
        mainHtml = `
          <div class="dk-top">
            <div>
              <h1 class="dk-h1">Classes</h1>
              <div class="dk-inline-stats">
                <span>${state.profile.school ? escapeHtml(state.profile.school) : 'Independent Learner'}</span>
                <span>·</span>
                <button type="button" class="dk-inline-link" id="dkCurrChangeSchool">${state.profile.school ? 'Change School' : 'Connect School'}</button>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="app-btn" id="dkRefreshClsBtn" style="flex:none;padding:9px 14px">${ms('refresh', 'ms-sm')} Refresh</button>
              <button class="app-btn p" id="dkOpenJoinClassModal" style="flex:none;padding:9px 16px">${ms('add', 'ms-sm')} Join Class</button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:20px">
            ${(state.pendingInvites || []).length ? `
              <div class="app-card trouble-card" style="display:flex;flex-direction:column;gap:12px">
                <div class="app-eyebrow set-label" style="color:var(--red)">${ms('mail', 'ms-xs')} Pending Class Invitations (${state.pendingInvites.length})</div>
                ${state.pendingInvites.map(inv => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--line)">
                    <div style="min-width:0">
                      <div class="serif" style="font-size:20px;line-height:1.2">${escapeHtml(inv.name)}</div>
                      <div class="app-pos">Invited by ${escapeHtml(inv.teacherName || 'Teacher')}${inv.school ? ' · ' + escapeHtml(inv.school) : ''}</div>
                    </div>
                    <div style="display:flex;gap:8px;flex:none">
                      <button class="app-btn" data-dk-declineinv="${escapeHtml(inv.id)}" style="flex:none;padding:8px 14px">Decline</button>
                      <button class="app-btn p" data-dk-acceptinv="${escapeHtml(inv.id)}" style="flex:none;padding:8px 16px">${ms('check', 'ms-sm')} Accept &amp; Join</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div class="dk-classes-grid-3">
              ${studentClasses.map((c, idx) => {
                const metaBits = [c.teacherName, c.period, c.room].filter(Boolean).join(' · ')
                return `
                  <div class="dk-gc-card" data-dk-openscls="${escapeHtml(c.id)}" style="cursor:pointer;overflow:visible">
                    <div class="dk-gc-card-head ${escapeHtml(c.color || gcThemes[idx % gcThemes.length])}" style="border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                      <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(c.subject || c.name, c.icon) : 'menu_book')}</span></div>
                      <div style="min-width:0">
                        <div style="font-size:11px;opacity:.88;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(metaBits || 'Class')}</div>
                        <div class="serif" style="font-size:22px;line-height:1.15;color:#fff;margin-top:3px">${escapeHtml(c.name)}</div>
                      </div>
                      <div class="cls-dots-wrap">
                        <button class="cls-dots-btn on-dark" data-dk-clsmenu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                        <div class="cls-dots-menu" data-dk-clsmenu="${escapeHtml(c.id)}">
                          <button type="button" class="danger" data-dk-leavescls="${escapeHtml(c.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
                        </div>
                      </div>
                    </div>
                    <div class="dk-gc-card-body">
                      <div class="app-pos">${c.books.length} book${c.books.length === 1 ? '' : 's'} · ${c.recentWords.length} word${c.recentWords.length === 1 ? '' : 's'}</div>
                      ${c.recentWords.length ? `
                        <div class="dk-syn-chips cls-card-words">
                          ${c.recentWords.slice(0, 14).map(w => `<span class="prof-tag">${escapeHtml(w.word)}</span>`).join('')}
                        </div>
                      ` : ''}
                      <button class="app-btn p" style="align-self:flex-start;padding:7px 14px;font-size:13px;margin-top:auto">Open Class →</button>
                    </div>
                  </div>
                `
              }).join('')}
              <button type="button" class="dk-join-dashed-card" id="dkJoinDashedBtn">
                ${ms('add_circle_outline', 'ms-md')}
                <span class="serif" style="font-size:18px">${studentClasses.length ? 'Join another class' : 'Join your first class'}</span>
                <span class="app-pos" style="font-size:12px">Enter a 6-character code from your teacher</span>
              </button>
            </div>

            ${(() => {
              const pack = Array.isArray(BOOKS?.PUBLIC_DOMAIN_PACK) ? BOOKS.PUBLIC_DOMAIN_PACK : []
              const shown = dLibExpanded ? pack : pack.slice(0, 12)
              return pack.length ? `
                <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
                    <div>
                      <div class="app-eyebrow set-label">${ms('local_library', 'ms-xs')} Built-In Classics Library (${pack.length} Books)</div>
                      <div class="app-pos" style="font-size:12.5px;margin-top:2px">Click any classic to preview vocabulary straight from the text.</div>
                    </div>
                    <button class="chip-btn" id="dkToggleLibBtn">${dLibExpanded ? 'Show Less' : `View All ${pack.length}`}</button>
                  </div>
                  <div class="dk-lib-grid ${dLibExpanded ? 'expanded' : 'cls-lib-clamp'}">
                    ${shown.map(b => `
                      <button class="dk-lib-card" data-dk-libbook="${escapeHtml(b.id)}">
                        <img src="${escapeHtml(b.cover)}" alt="" loading="lazy">
                        <div style="min-width:0;flex:1">
                          <div class="app-eyebrow" style="font-size:10px">${escapeHtml(b.subject || 'Classic')}</div>
                          <div class="serif" style="font-size:15px;line-height:1.2;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                          <div class="app-pos" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author)}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                </div>
              ` : ''
            })()}
          </div>
        `
      }
    } else {
      const chosenIds = Array.isArray(state.profile.interests) ? state.profile.interests : []
      const classBooks = state.schoolConnected ? getAssignedBooks() : []
      const profMeta = [
        state.profile.username ? '@' + state.profile.username : '',
        state.profile.school || 'Independent',
        state.profile.ageGroup || 'Intermediate'
      ].filter(Boolean).join(' · ')
      mainHtml = `
        <div class="dk-top">
          <h1 class="dk-h1">Profile</h1>
          <div style="display:flex;gap:8px;align-items:center">
            <button class="app-btn" id="dkProfCalibBtn" style="flex:none;padding:9px 14px">${ms('speed', 'ms-sm')} Placement Quiz</button>
            <button class="app-btn" id="dkEditProfBtn" style="flex:none;padding:9px 15px">${ms('edit', 'ms-sm')} Edit Profile</button>
          </div>
        </div>
        <div class="dk-prof-grid">
          <div class="dk-prof-banner">
            <div class="dk-prof-ident">
              <div class="avatar-btn ${state.profile.avatar ? 'has-photo' : ''}" style="cursor:default;width:76px;height:76px;flex:none">
                ${state.profile.avatar ? `<img src="${state.profile.avatar}" alt="">` : `<span class="ic" style="height:34px;opacity:.55">${ICONS.prof}</span>`}
              </div>
              <div style="min-width:0">
                <div class="serif" style="font-size:34px;line-height:1.1">${escapeHtml(getDisplayName())}</div>
                <div class="app-pos" style="font-size:14.5px;margin-top:4px">${escapeHtml(profMeta)}</div>
              </div>
            </div>
            <div class="dk-prof-stats">
              <div class="dk-prof-stat"><b>${validSavedCount}</b><small>Saved</small></div>
              <div class="dk-prof-stat"><b>${state.recalledIds.length}</b><small>Mastered</small></div>
              <div class="dk-prof-stat"><b>${deps.getStreakCount ? deps.getStreakCount() : 0}d</b><small>Streak</small></div>
            </div>
          </div>

          <div class="dk-flat-panel" style="grid-column:1 / -1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="app-eyebrow set-label">${ms('interests', 'ms-xs')} Interests (${chosenIds.length} Selected)</div>
              <span class="app-pos" style="font-size:12px">Tap any topic to tailor your daily words</span>
            </div>
            <div class="dk-pill-cloud">
              ${INTEREST_OPTIONS.map(opt => `
                <button class="dk-int-pill ${chosenIds.includes(opt.id) ? 'on' : ''}" data-dk-profint="${opt.id}">${escapeHtml(opt.label)}</button>
              `).join('')}
            </div>
          </div>

          ${classBooks.length ? `
            <div class="dk-flat-panel" style="grid-column:1 / -1">
              <div class="app-eyebrow set-label">${ms('menu_book', 'ms-xs')} Reading in Class</div>
              <div class="prof-books">
                ${classBooks.map(b => `
                  <button class="prof-book-card" data-dk-pbook="${b.id}">
                    ${b.cover ? `<img src="${b.cover}" alt="">` : ''}
                    <span class="bs">${escapeHtml(b.subject)}</span>
                    <span class="bt">${escapeHtml(b.title)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${(() => {
            const streakDays = deps.getStreakCount ? deps.getStreakCount() : 0
            const wp = state.wordProgress || {}
            const dayCounts = new Map()
            const toKey = ts => {
              const d = new Date(ts)
              if (Number.isNaN(d.getTime())) return ''
              return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
            }
            for (const rec of Object.values(wp)) {
              const k = toKey(rec?.updatedAt || rec?.lastReviewedAt || rec?.nextReviewAt)
              if (k) dayCounts.set(k, (dayCounts.get(k) || 0) + Math.max(1, Number(rec?.attempts || 1)))
            }
            // Mark recent streak days active
            if (streakDays > 0) {
              for (let i = 0; i < Math.min(30, streakDays); i++) {
                const k = toKey(Date.now() - i * 86400000)
                if (k && !dayCounts.has(k)) dayCounts.set(k, 2)
              }
            }
            if (state.lastActiveAt) {
              const k = toKey(state.lastActiveAt)
              if (k && !dayCounts.has(k)) dayCounts.set(k, 1)
            }
            const cells = []
            for (let i = 29; i >= 0; i--) {
              const d = new Date(Date.now() - i * 86400000)
              const k = toKey(d.getTime())
              const cnt = dayCounts.get(k) || 0
              const lv = cnt >= 5 ? 'lv3' : cnt >= 2 ? 'lv2' : cnt >= 1 ? 'lv1' : ''
              const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              cells.push({ label, cnt, lv })
            }
            const allW = getAllWords()
            const masteredWords = (state.recalledIds || []).map(id => allW.find(w => w.id === id)).filter(Boolean)
            return `
              <div class="dk-activity-row">
                <div class="app-card" id="dkActivityCard" style="display:flex;flex-direction:column;gap:12px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div class="app-eyebrow set-label">${ms('local_fire_department', 'ms-xs')} 30-Day Study Activity</div>
                    <div style="display:flex;align-items:center;gap:6px">
                      ${(() => {
                        const sp = deps.getStreakPauseInfo ? deps.getStreakPauseInfo() : { active: false, remainingDays: 7 }
                        return `<button class="chip-btn ${sp.active ? 'on' : ''}" id="dkStreakPauseBtn" title="Pause streak (${sp.remainingDays}/7d bank)">${ms(sp.active ? 'pause_circle' : 'pause', 'ms-xs')} ${sp.active ? 'Paused' : 'Pause'}</button>`
                      })()}
                      <span class="app-pill ${streakDays ? '' : 'red'}" style="font-size:11px">${streakDays} day streak</span>
                    </div>
                  </div>
                  <div class="dk-heatmap-grid">
                    ${cells.map(c => `<div class="dk-hm-cell ${c.lv}" title="${escapeHtml(c.label)}: ${c.cnt ? `${c.cnt} review${c.cnt === 1 ? '' : 's'}` : 'No activity'}"></div>`).join('')}
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <span class="app-pos" style="font-size:11.5px">30 days ago</span>
                    <div style="display:flex;align-items:center;gap:5px;font-size:11px;color:var(--mute)">
                      <span>Less</span>
                      <span class="dk-hm-cell" style="width:12px;height:12px"></span>
                      <span class="dk-hm-cell lv1" style="width:12px;height:12px"></span>
                      <span class="dk-hm-cell lv2" style="width:12px;height:12px"></span>
                      <span class="dk-hm-cell lv3" style="width:12px;height:12px"></span>
                      <span>More</span>
                    </div>
                    <span class="app-pos" style="font-size:11.5px">Today</span>
                  </div>
                </div>

                <div class="app-card" id="dkMasteredCard" style="display:flex;flex-direction:column;gap:12px;align-self:start">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div class="app-eyebrow set-label">${ms('verified', 'ms-xs')} Recently Mastered (${(state.recalledIds || []).length})</div>
                    <button class="chip-btn" id="dkProfQuizBtn">Quick Quiz</button>
                  </div>
                  ${masteredWords.length ? `
                    <div class="dk-mastered-strip">
                      ${masteredWords.map(w => `
                        <div class="dk-mastered-chip" data-dk-open="${w.id}">
                          <span class="serif" style="font-weight:600">${escapeHtml(w.word)}</span>
                          <span class="app-pos" style="font-size:11px">${escapeHtml(w.pos || '')}</span>
                          <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:24px;height:24px;border:none;background:transparent" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                        </div>
                      `).join('')}
                    </div>
                  ` : `
                    <div class="app-pos" style="line-height:1.5">Words you recall in quizzes or flashcards appear here as you master them.</div>
                    <button class="app-btn p" id="dkProfStartQuiz" style="align-self:flex-start;flex:none;padding:8px 16px">${ms('quiz', 'ms-sm')} Start a Quick Quiz</button>
                  `}
                </div>
              </div>
            `
          })()}
        </div>
      `
    }
  } else {
    /* ==================== TEACHER DESKTOP VIEWS ==================== */
    const tClasses = getTeacherClasses()
    if (!dTargetClassId || !tClasses.some(c => c.id === dTargetClassId)) dTargetClassId = tClasses[0]?.id || ''
    const targetCls = tClasses.find(c => c.id === dTargetClassId) || tClasses[0]
    const syncedTargets = targetCls ? getSyncedClasses(targetCls.id) : []
    const syncedPeers = syncedTargets.filter(c => c.id !== targetCls?.id)
    const books = getAssignedBooks()
    const syncGroups = ['', 'Group 1', 'Group 2', 'Group 3']

    if (activeTab === 'classes') {
      const mRows = deps.getMasteryRows?.() || []
      const mLoading = Boolean(deps.isMasteryLoading?.())
      const authed = isDesktopAuthed()
      const totalWords = books.reduce((n, b) => n + (b.words || []).length, 0) + state.customWords.length
      const openCls = dOpenClassId ? tClasses.find(c => c.id === dOpenClassId) : null
      const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

      if (openCls) {
        const rawClsBooks = books.filter(b => b.classId === openCls.id || b.subject === openCls.name)
        const clsBooks = deps.dedupeBooksArray ? deps.dedupeBooksArray(rawClsBooks) : rawClsBooks
        const clsSets = (state.customSets || []).filter(s => s.shared && s.classId === openCls.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        const clsWords = [
          ...clsSets.flatMap(s => s.words || []),
          ...state.customWords.filter(w => w.classId === openCls.id || w.source === openCls.name),
          ...clsBooks.flatMap(b => b.words || [])
        ]
        const peers = getSyncedClasses(openCls.id).filter(c => c.id !== openCls.id)
        const themeKey = openCls.color || gcThemes[Math.max(0, tClasses.findIndex(c => c.id === openCls.id)) % gcThemes.length]

        mainHtml = `
          <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:20px">
          <div class="dk-gc-banner ${escapeHtml(themeKey)}">
            <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(openCls.subject || openCls.name, openCls.icon) : 'menu_book')}</span></div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap">
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="dk-gc-back" id="dkBackClasses">${ms('arrow_back', 'ms-xs')} All Classes</button>
                <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${openCls.gcCourseId ? `GOOGLE CLASSROOM · ${(openCls.roster || []).length} STUDENT${(openCls.roster || []).length === 1 ? '' : 'S'}` : escapeHtml(state.profile.school || 'TEACHER CLASSROOM')} · ${clsBooks.length} BOOK${clsBooks.length === 1 ? '' : 'S'} · ${clsWords.length} WORD${clsWords.length === 1 ? '' : 'S'}</div>
                <h1 class="serif" style="font-size:34px;line-height:1.1;margin:0;color:#fff">${escapeHtml(openCls.name)}</h1>
                ${[openCls.teacherName || getDisplayName(), openCls.period, openCls.room, openCls.subject].filter(Boolean).length ? `<div style="font-size:13.5px;color:rgba(255,255,255,.88)">${escapeHtml([openCls.teacherName || getDisplayName(), openCls.period, openCls.room, openCls.subject].filter(Boolean).join(' · '))}</div>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                <button class="dk-gc-code-pill" data-dk-fscode="${openCls.id}" title="${openCls.joinLocked ? 'Join is locked' : 'Display fullscreen on smartboard'}">
                  <span style="font-size:11px;opacity:.8;text-transform:uppercase;letter-spacing:.06em">Class Code</span>
                  <span style="font:700 20px 'Geist',sans-serif;letter-spacing:.08em;font-variant-numeric:tabular-nums">${escapeHtml(openCls.joinCode || '')}</span>
                  ${ms(openCls.joinLocked ? 'lock' : 'fullscreen', 'ms-sm')}
                </button>
                <div class="cls-dots-wrap">
                  <button class="cls-dots-btn on-dark banner-match" data-dk-tclsmenu-btn="${escapeHtml(openCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-md')}</button>
                  <div class="cls-dots-menu translucent" data-dk-tclsmenu="${escapeHtml(openCls.id)}">
                    <button type="button" data-dk-copyinv="${escapeHtml(openCls.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                    <button type="button" data-dk-regencode="${escapeHtml(openCls.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                    <button type="button" data-dk-editcls="${escapeHtml(openCls.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                    <button type="button" class="danger" data-dk-delcls="${escapeHtml(openCls.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                  </div>
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap">
              <div class="dk-gc-tabs">
                <button class="${dClassSubTab === 'books' ? 'on' : ''}" data-dk-clstab="books">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
                <button class="${dClassSubTab === 'words' ? 'on' : ''}" data-dk-clstab="words">${ms('spellcheck', 'ms-xs')} Add Words</button>
                <button class="${dClassSubTab === 'students' ? 'on' : ''}" data-dk-clstab="students">${ms('groups', 'ms-xs')} Students (${(openCls.roster || []).filter(r => !r.removed).length})</button>
                <button class="${dClassSubTab === 'grades' ? 'on' : ''}" data-dk-clstab="grades">${ms('insights', 'ms-xs')} Mastery &amp; Grades</button>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                ${clsWords.length ? `
                  <button class="dk-gc-back" id="dkSmartboardBtn" style="margin:0;padding:8px 14px;font-size:13px;font-weight:700;background:rgba(255,255,255,.24);border-color:rgba(255,255,255,.45)" title="Project words fullscreen for smartboard">
                    ${ms('cast', 'ms-xs')} Smartboard
                  </button>
                ` : ''}
                <button class="dk-gc-back" id="dkToggleLockCls" style="margin:0;padding:8px 14px;font-size:13px;font-weight:700;${openCls.joinLocked ? 'background:#fff;color:#8a3122;border-color:#fff' : 'background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.35)'}" title="Lock or unlock new students from joining by code">
                  ${ms(openCls.joinLocked ? 'lock' : 'lock_open', 'ms-xs')} ${openCls.joinLocked ? 'Join Locked' : 'Lock Join'}
                </button>
                ${openCls.gcCourseId ? `
                  <button class="dk-gc-back" id="dkGcResyncBtn" style="margin:0;padding:7px 13px;font-size:12.5px">
                    ${ms('group_add', 'ms-xs')} Sync Roster (${(openCls.roster || []).length})
                  </button>
                ` : ''}
                ${state.districtPlan ? `
                  <button class="dk-gc-back" data-dk-opensync="${openCls.id}" style="margin:0;padding:7px 13px;font-size:12.5px">
                    ${ms('sync', 'ms-xs')} ${peers.length ? `Synced with ${peers.length} Class${peers.length === 1 ? '' : 'es'}` : 'Link / Sync Books'}
                  </button>
                ` : `<span class="dk-gc-plan-badge">${ms('lock', 'ms-xs')} Book Sync · District Plan</span>`}
              </div>
            </div>
          </div>
          ${state.districtPlan && peers.length ? `<div class="app-pos set-label" style="color:var(--red)">${ms('sync', 'ms-xs')} Synced with ${escapeHtml(peers.map(p => p.name).join(', '))}</div>` : ''}

          ${dClassSubTab === 'books' ? `
            ${(() => {
              const clsUnits = Array.isArray(openCls.units) ? openCls.units : []
              if (dTeacherUnitTab !== 'all' && !clsUnits.some(u => u.id === dTeacherUnitTab)) dTeacherUnitTab = 'all'
              const visSets = dTeacherUnitTab === 'all' ? clsSets : clsSets.filter(s => s.unitId === dTeacherUnitTab)
              const visBooks = dTeacherUnitTab === 'all' ? clsBooks : clsBooks.filter(b => b.unitId === dTeacherUnitTab)
              return `
                <div class="app-card" style="display:flex;flex-direction:column;gap:10px;padding:14px 16px;overflow:visible">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                    <div>
                      <div class="app-eyebrow set-label">${ms('folder_open', 'ms-xs')} Syllabus Groups / Units (${clsUnits.filter(u => u.active).length} active)</div>
                      <div class="app-pos" style="font-size:12px;margin-top:2px">Group books and sets by unit or book. Open a group's menu to show, hide, or remove it.</div>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center">
                      <input class="app-input" id="dkNewUnitInp" placeholder="New group (e.g. Gatsby Unit)" style="width:200px;padding:7px 11px;font-size:13px">
                      <button class="app-btn p" id="dkAddUnitBtn" style="flex:none;padding:7px 13px;font-size:12.5px">${ms('add', 'ms-xs')} Add</button>
                    </div>
                  </div>
                  ${clsUnits.length > 1 ? `
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <span class="app-pos" style="font-size:12px">Transfer General items to:</span>
                      <select class="app-select" id="dkTransferGenSel" style="width:auto;padding:5px 10px;font-size:12px">
                        <option value="">Choose target group...</option>
                        ${clsUnits.filter(u => u.id !== 'unit-general').map(u => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`).join('')}
                      </select>
                    </div>
                  ` : ''}
                  ${clsUnits.length ? `
                    <div class="unit-pill-bar">
                      <button class="unit-tab ${dTeacherUnitTab === 'all' ? 'on' : ''}" data-dk-tunit="all">All (${clsSets.length + clsBooks.length})</button>
                      ${clsUnits.map(u => `
                        <div class="unit-chip-wrap ${dTeacherUnitTab === u.id ? 'on' : ''} ${u.active ? '' : 'archived'}">
                          <button type="button" class="unit-chip-main" data-dk-tunit="${escapeHtml(u.id)}">${!u.active ? ms('visibility_off', 'ms-xs') : ''}<span>${escapeHtml(u.name)}</span></button>
                          <div class="cls-dots-wrap">
                            <button type="button" class="cls-dots-btn unit-dots-btn" data-dk-unitmenu-btn="${escapeHtml(u.id)}" title="Group options" aria-label="Group options">${ms('more_vert', 'ms-xs')}</button>
                            <div class="cls-dots-menu translucent unit-dots-menu" data-dk-unitmenu="${escapeHtml(u.id)}">
                              <button type="button" data-dk-togunit="${escapeHtml(u.id)}">${ms(u.active ? 'visibility_off' : 'visibility', 'ms-xs')} ${u.active ? 'Hide from students' : 'Show to students'}</button>
                              <button type="button" class="danger" data-dk-delunit="${escapeHtml(u.id)}">${ms('delete', 'ms-xs')} Remove group</button>
                            </div>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>

                <div class="cls-hscroll-head">
                  <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${visSets.length})</div>
                  <div style="display:flex;align-items:center;gap:8px">
                    ${visSets.length > 1 ? `
                      <div class="cls-hscroll-arrows">
                        <button class="cls-arrow-btn" data-hscroll-prev="dkTClsSetsRow" aria-label="Scroll sets left">${ms('chevron_left', 'ms-sm')}</button>
                        <button class="cls-arrow-btn" data-hscroll-next="dkTClsSetsRow" aria-label="Scroll sets right">${ms('chevron_right', 'ms-sm')}</button>
                      </div>
                    ` : ''}
                    <button class="app-btn p" id="dkClsCreateSet" style="flex:none;padding:9px 16px">${ms('library_books', 'ms-sm')} Create &amp; Share Set</button>
                  </div>
                </div>
                ${visSets.length ? `
                  <div class="cls-hscroll-row" id="dkTClsSetsRow">
                    ${visSets.map(s => `
                      <div class="app-card cls-hbook-card" style="display:flex;flex-direction:column;gap:10px">
                        <div>
                          <div class="app-eyebrow">SHARED SET · ${(s.words || []).length} WORD${(s.words || []).length === 1 ? '' : 'S'}</div>
                          <div class="serif" style="font-size:18px;margin:2px 0;line-height:1.2">${escapeHtml(s.name)}</div>
                          ${s.description ? `<div class="app-pos">${escapeHtml(s.description)}</div>` : ''}
                        </div>
                        ${(s.words || []).length ? `
                          <div class="dk-syn-chips">
                            ${s.words.slice(0, 5).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                          </div>
                        ` : ''}
                        ${clsUnits.length ? `
                          <select class="app-select" data-dk-itemunit="set:${escapeHtml(s.id)}" style="padding:5px 9px;font-size:12px">
                            <option value="">No Group (Always Visible)</option>
                            ${clsUnits.map(u => `<option value="${escapeHtml(u.id)}" ${s.unitId === u.id ? 'selected' : ''}>Group: ${escapeHtml(u.name)}</option>`).join('')}
                          </select>
                        ` : ''}
                        <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:auto;flex-wrap:wrap">
                          <button class="chip-btn" data-dk-exportset="${escapeHtml(s.id)}" title="Export CSV to share">${ms('download', 'ms-xs')} CSV</button>
                          <button class="chip-btn" data-dk-printset="${escapeHtml(s.id)}">${ms('print', 'ms-xs')} Print</button>
                          <button class="chip-btn" data-dk-editset="${escapeHtml(s.id)}">${ms('edit', 'ms-xs')} Edit</button>
                          <button class="sq-del-btn" data-dk-delset="${escapeHtml(s.id)}" aria-label="Delete set">${ms('delete', 'ms-xs')} Delete</button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-card" style="color:var(--mute);padding:20px">No sets in this group yet. Click <b>Create &amp; Share Set</b> above to push a study set to students.</div>`}

                <div class="cls-hscroll-head" style="margin-top:6px">
                  <div class="app-eyebrow" style="color:var(--mute)">Assigned Books (${visBooks.length})</div>
                  <div style="display:flex;align-items:center;gap:8px">
                    ${visBooks.length > 1 ? `
                      <div class="cls-hscroll-arrows">
                        <button class="cls-arrow-btn" data-hscroll-prev="dkTClsBooksRow" aria-label="Scroll books left">${ms('chevron_left', 'ms-sm')}</button>
                        <button class="cls-arrow-btn" data-hscroll-next="dkTClsBooksRow" aria-label="Scroll books right">${ms('chevron_right', 'ms-sm')}</button>
                      </div>
                    ` : ''}
                    <button class="app-btn p" id="dkClsAssignBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Assign Book to ${escapeHtml(openCls.name)}</button>
                  </div>
                </div>
                ${visBooks.length ? `
                  <div class="cls-hscroll-row" id="dkTClsBooksRow">
                    ${visBooks.map(b => `
                      <div class="app-card cls-hbook-card">
                        <div style="display:flex;gap:12px;align-items:flex-start">
                      <img src="${escapeHtml(BOOKS.getBookCover(b, openCls?.color))}" style="width:54px;height:78px;object-fit:cover;border-radius:8px;border:1px solid var(--line);flex:none" alt="">
                          <div style="flex:1;min-width:0">
                            <div class="app-eyebrow">${(b.words || []).length} words${b.syncKey ? ' · SYNCED' : ''}</div>
                            <div class="serif" style="font-size:18px;margin:2px 0;line-height:1.2">${escapeHtml(b.title)}</div>
                            <div class="app-pos">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                            ${b.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600;margin-top:3px">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(b.dueDate) : b.dueDate)}</div>` : ''}
                          </div>
                        </div>
                        ${clsUnits.length ? `
                          <select class="app-select" data-dk-itemunit="book:${escapeHtml(b.id)}" style="padding:5px 9px;font-size:12px">
                            <option value="">No Group (Always Visible)</option>
                            ${clsUnits.map(u => `<option value="${escapeHtml(u.id)}" ${b.unitId === u.id ? 'selected' : ''}>Group: ${escapeHtml(u.name)}</option>`).join('')}
                          </select>
                        ` : ''}
                        <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:auto">
                          <button class="chip-btn" data-dk-printbook="${escapeHtml(b.id)}">${ms('print', 'ms-xs')} Print</button>
                          <button class="sq-del-btn" data-dk-delbook="${b.id}" aria-label="Remove book">${ms('delete', 'ms-xs')} Delete</button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-card" style="text-align:center;padding:34px;color:var(--mute)">No books in this group yet. Click <b>Assign Book</b> above to get started.</div>`}
              `
            })()}

            <div class="cls-hscroll-head" style="margin-top:6px">
              <div class="app-eyebrow" style="color:var(--mute)">Class Words (${clsWords.length})</div>
              ${clsWords.length > 2 ? `
                <div class="cls-hscroll-arrows">
                  <button class="cls-arrow-btn" data-hscroll-prev="dkTClsWordsRow" aria-label="Scroll words left">${ms('chevron_left', 'ms-sm')}</button>
                  <button class="cls-arrow-btn" data-hscroll-next="dkTClsWordsRow" aria-label="Scroll words right">${ms('chevron_right', 'ms-sm')}</button>
                </div>
              ` : ''}
            </div>
            ${(() => {
              const mRows = (deps.getMasteryRows ? deps.getMasteryRows() : []).filter(r => r && Number(r.attempts || 0) > 0)
              const byWord = new Map()
              for (const r of mRows) {
                const k = String(r.word || '').toLowerCase()
                if (!k) continue
                const cur = byWord.get(k) || { word: r.word, attempts: 0, correct: 0 }
                cur.attempts += Number(r.attempts || 0)
                cur.correct += Number(r.correct || 0)
                byWord.set(k, cur)
              }
              const trouble = [...byWord.values()]
                .map(x => ({ ...x, acc: Math.round((x.correct / Math.max(1, x.attempts)) * 100) }))
                .filter(x => x.acc < 80)
                .sort((a, b) => a.acc - b.acc)
                .slice(0, 3)
              if (!trouble.length) return ''
              return `
                <div class="app-card" style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span class="app-eyebrow" style="color:var(--red)">${ms('warning', 'ms-xs')} Class Trouble Words:</span>
                    ${trouble.map(t => `<span class="app-pill red" style="font-size:11.5px">${escapeHtml(t.word)} (${t.acc}%)</span>`).join('')}
                  </div>
                  <button class="chip-btn" id="dkProjectTroubleBtn">${ms('cast', 'ms-xs')} Project Trouble Words</button>
                </div>
              `
            })()}
            ${clsWords.length ? `
              <div class="cls-hscroll-row" id="dkTClsWordsRow">
                ${clsWords.map(w => {
                  const wCover = getCoverForWord(w)
                  return `
                    <div class="app-card cls-hword-card" data-dk-open="${escapeHtml(w.id)}" style="cursor:pointer">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                        <div style="min-width:0">
                          <div class="serif" style="font-size:19px;line-height:1.15">${escapeHtml(w.word)}</div>
                          <div class="app-pos">${escapeHtml(w.pos || '')}${w.chapter ? ' · ' + escapeHtml(w.chapter) : ''}</div>
                        </div>
                        <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                      </div>
                      <div class="app-pos" style="font-size:12.5px"><b>Simpler:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                      <div class="cls-hword-src">
                        ${wCover ? `<img src="${wCover}" alt="">` : `<span class="cls-hword-src-ic">${ms('menu_book', 'ms-xs')}</span>`}
                        <span>${escapeHtml(w.source || openCls.name)}</span>
                      </div>
                    </div>
                  `
                }).join('')}
              </div>
            ` : `<div class="app-card" style="color:var(--mute)">No words in ${escapeHtml(openCls.name)} yet.</div>`}
          ` : dClassSubTab === 'words' ? (() => {
            const q = dClsWordSearch.trim().toLowerCase()
            const filteredClsWords = q
              ? clsWords.filter(w =>
                  String(w.word || '').toLowerCase().includes(q) ||
                  String(w.def || '').toLowerCase().includes(q) ||
                  String(w.pos || '').toLowerCase().includes(q)
                )
              : clsWords
            return `
            <div class="dk-simple-picker">
              <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
                <div>
                  <div class="app-eyebrow set-label">${ms('add_circle', 'ms-xs')} Add Word to ${escapeHtml(openCls.name)}</div>
                  <div class="app-pos" style="font-size:12px;margin-top:2px">Leave definition or part of speech blank to auto-fill from the dictionary.</div>
                </div>
                <div class="name-row">
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">WORD</div>
                    <input class="app-input" id="dkClsWWord" placeholder="e.g. Pragmatic">
                  </div>
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">PART OF SPEECH</div>
                    <select class="app-select" id="dkClsWPosSel">
                      <option value="" ${!dClsWPosSel ? 'selected' : ''}>Auto-detect</option>
                      <option value="n." ${dClsWPosSel === 'n.' ? 'selected' : ''}>Noun (n.)</option>
                      <option value="v." ${dClsWPosSel === 'v.' ? 'selected' : ''}>Verb (v.)</option>
                      <option value="adj." ${dClsWPosSel === 'adj.' ? 'selected' : ''}>Adjective (adj.)</option>
                      <option value="adv." ${dClsWPosSel === 'adv.' ? 'selected' : ''}>Adverb (adv.)</option>
                      <option value="prep." ${dClsWPosSel === 'prep.' ? 'selected' : ''}>Preposition (prep.)</option>
                      <option value="conj." ${dClsWPosSel === 'conj.' ? 'selected' : ''}>Conjunction (conj.)</option>
                      <option value="interj." ${dClsWPosSel === 'interj.' ? 'selected' : ''}>Interjection (interj.)</option>
                      <option value="phrase" ${dClsWPosSel === 'phrase' ? 'selected' : ''}>Phrase / Idiom</option>
                      <option value="other" ${dClsWPosSel === 'other' ? 'selected' : ''}>Other...</option>
                    </select>
                  </div>
                </div>
                <div id="dkClsWPosOtherWrap" style="${dClsWPosSel === 'other' ? '' : 'display:none'}">
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">CUSTOM PART OF SPEECH</div>
                  <input class="app-input" id="dkClsWPosOther" placeholder="e.g. pron., aux. v., prefix">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DEFINITION</div>
                  <textarea class="app-textarea" id="dkClsWDef" style="min-height:70px" placeholder="Definition (auto-fills if blank)..."></textarea>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                    <span class="app-pos" style="font-size:11.5px">EXAMPLE / QUOTE (OPTIONAL)</span>
                    <button type="button" class="chip-btn" id="dkClsGenExBtn" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate Example</button>
                  </div>
                  <textarea class="app-textarea" id="dkClsWQuote" style="min-height:64px" placeholder="Example sentence or quote from reading..."></textarea>
                </div>
                <button class="app-btn p" id="dkClsAddWordBtn" style="width:100%">${ms('add_circle', 'ms-sm')} Add Word</button>
              </div>

              <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div class="app-eyebrow set-label">${ms('spellcheck', 'ms-xs')} Class Words (${filteredClsWords.length}${q ? ` / ${clsWords.length}` : ''})</div>
                  <input class="app-input" id="dkClsWordSearchInp" value="${escapeHtml(dClsWordSearch)}" placeholder="Filter words..." style="width:180px;padding:6px 10px;font-size:12.5px">
                </div>
                ${filteredClsWords.length ? `
                  <div class="app-list" style="max-height:460px;overflow-y:auto;padding-right:4px">
                    ${filteredClsWords.map(w => `
                      <div class="app-item" data-dk-open="${escapeHtml(w.id)}" style="cursor:pointer">
                        <div style="min-width:0;flex:1">
                          <div class="w" style="font-size:15.5px">${escapeHtml(w.word)} ${w.pos ? `<span class="app-pos" style="font-weight:400">${escapeHtml(w.pos)}</span>` : ''}</div>
                          <div class="s" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${escapeHtml(w.def || (w.synonyms || []).slice(0, 3).join(', '))}</div>
                        </div>
                        <div style="display:flex;gap:5px;flex:none;align-items:center">
                          <button type="button" class="speak-btn" data-dk-editword="${escapeHtml(w.id)}" style="width:30px;height:30px" title="Edit word" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                          <button type="button" class="sq-del-btn icon-only" data-dk-delclsword="${escapeHtml(w.id)}" title="Delete word" aria-label="Delete word">${ms('delete', 'ms-xs')}</button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-pos" style="padding:24px 0;text-align:center">${q ? 'No matching words.' : 'No vocabulary words in this class yet.'}</div>`}
              </div>
            </div>
          `
          })() : dClassSubTab === 'students' ? `
            <div class="dk-home-grid">
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('person_add', 'ms-xs')} Invite Student by Email or @Username</div>
                <div class="app-pos">Invite students to <b>${escapeHtml(openCls.name)}</b> using their email or Vocabulum @username.</div>
                <input class="app-input" id="dkAddStuEmail" placeholder="Email or @username (e.g. @alex42)">
                <input class="app-input" id="dkAddStuName" placeholder="Student name (optional)">
                <button class="app-btn p" id="dkAddStuBtn" style="width:100%">${ms('person_add', 'ms-sm')} Send Invite</button>
                ${openCls.gcCourseId ? `
                  <button class="app-btn" id="dkStuGcSyncBtn" style="width:100%">${ms('sync', 'ms-sm')} Sync Roster from Google Classroom</button>
                ` : ''}
              </div>
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div class="app-eyebrow set-label">${ms('groups', 'ms-xs')} Class Roster (${(openCls.roster || []).filter(r => !r.removed).length})</div>
                  <button class="chip-btn" id="dkRefRosterBtn">${ms('refresh', 'ms-xs')} Refresh</button>
                </div>
                ${(openCls.roster || []).filter(r => !r.removed).length ? `
                  <div class="app-list">
                    ${(openCls.roster || []).filter(r => !r.removed).map(s => `
                      <div class="app-item" style="cursor:default">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0">
                          <div class="avatar-btn ${s.avatar ? 'has-photo' : ''}" style="width:36px;height:36px;flex:none;cursor:default">
                            ${s.avatar ? `<img src="${escapeHtml(s.avatar)}" alt="">` : `<span class="ic" style="height:16px;opacity:.55">${ICONS.prof}</span>`}
                          </div>
                          <div style="min-width:0">
                            <div class="w" style="font-size:15.5px">${escapeHtml(s.name || s.email)} ${s.username ? `<span class="app-pos" style="font-weight:500">@${escapeHtml(s.username)}</span>` : ''}</div>
                            <div class="s">${escapeHtml(s.email || '')}${s.status === 'joined' ? ' · Joined' : (s.source === 'google_classroom' ? ' · Google Classroom' : ' · Invited')}</div>
                          </div>
                        </div>
                        <button class="sq-del-btn" data-dk-rmstu="${escapeHtml(s.email || s.userId)}">${ms('person_remove', 'ms-xs')} Remove</button>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-pos">No students on this roster yet. Invite by email or @username on the left, share the class code, or sync from Google Classroom.</div>`}
              </div>
            </div>

            <div class="app-card" style="display:flex;flex-direction:column;gap:10px;margin-top:4px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div class="app-eyebrow set-label">${ms('co_present', 'ms-xs')} Co-Teachers (${(openCls.coTeachers || []).length})</div>
                ${openCls.isCoTeacher ? `<span class="app-pill" style="font-size:11px">You are a Co-Teacher</span>` : ''}
              </div>
              ${!openCls.isCoTeacher ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <input class="app-input" id="dkAddCoTeachInp" type="email" placeholder="Invite co-teacher by email..." style="flex:1;min-width:200px">
                  <button class="app-btn p" id="dkAddCoTeachBtn" style="flex:none;padding:9px 15px">${ms('person_add', 'ms-sm')} Add Co-Teacher</button>
                </div>
              ` : ''}
              ${(openCls.coTeachers || []).length ? `
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${(openCls.coTeachers || []).map(ct => `
                    <div class="about-row">
                      <span><b>${escapeHtml(ct.email)}</b> <small style="color:var(--mute)">· Co-Teacher</small></span>
                      ${!openCls.isCoTeacher ? `<button class="sq-del-btn icon-only" data-dk-rmcoteach="${escapeHtml(ct.email)}" title="Remove co-teacher" aria-label="Remove co-teacher">${ms('delete', 'ms-xs')}</button>` : ''}
                    </div>
                  `).join('')}
                </div>
              ` : `<div class="app-pos" style="font-size:12.5px">No co-teachers added yet. Co-teachers can manage books, sets, and words for this class.</div>`}
            </div>
          ` : `
            ${(() => {
              const trouble = mRows.filter(r => r.missPct > 0).sort((a, b) => b.missPct - a.missPct).slice(0, 3)
              return trouble.length ? `
                <div class="app-card trouble-card" style="display:flex;flex-direction:column;gap:10px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                    <div>
                      <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Class Trouble Words</div>
                      <div class="app-pos" style="margin-top:2px">Top most-missed words in ${escapeHtml(openCls.name)}.</div>
                    </div>
                    <button class="app-btn p" id="dkAssignTroubleBtn" style="flex:none;padding:8px 14px">${ms('replay', 'ms-sm')} Re-assign as Review Set</button>
                  </div>
                  <div class="dk-syn-chips">
                    ${trouble.map(r => `<span class="root-chip"><b>${escapeHtml(r.word)}</b> ${r.missPct}% missed</span>`).join('')}
                  </div>
                </div>
              ` : ''
            })()}
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} ${escapeHtml(openCls.name)} · Live Mastery &amp; Grades</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  ${openCls.gcCourseId && state.districtPlan ? `<button class="chip-btn on" id="dkGcPassbackBtn">${ms('publish', 'ms-xs')} Passback to Classroom</button>` : ''}
                  <button class="chip-btn" id="dkExportCsvBtn">${ms('download', 'ms-xs')} Export CSV</button>
                  <button class="chip-btn" id="dkRefMasteryBtn">${mLoading ? 'Loading…' : 'Refresh'}</button>
                </div>
              </div>
              ${!authed ? `<div class="app-pos">Sign in to view real student retention stats from Supabase.</div>`
                : mRows.length ? mRows.map(r => `
                  <div class="about-row">
                    <span><b>${escapeHtml(r.word)}</b> <small style="color:var(--mute)">(${r.students} student${r.students === 1 ? '' : 's'} · ${r.attempts} tries)</small></span>
                    <span class="mono" style="color:${r.masteryPct >= 70 ? 'var(--green)' : 'var(--red)'}">${r.masteryPct}% mastered · ${r.missPct}% missed</span>
                  </div>
                `).join('')
                : `<div class="app-pos">Signed in &amp; connected. Share join code <b class="mono">${escapeHtml(openCls.joinCode || '')}</b> and click Refresh once students practice.</div>`}
            </div>
          `}
          </div>
        `
      } else {
        mainHtml = `
          <div class="dk-top">
            <div>
              ${state.profile.school ? `<div class="app-eyebrow">${escapeHtml(state.profile.school)}</div>` : ''}
              <h1 class="dk-h1">Your Classrooms</h1>
              <div class="dk-inline-stats">
                <span><b>${tClasses.length}</b> Class${tClasses.length === 1 ? '' : 'es'}</span>
                <span>·</span>
                <span><b>${books.length}</b> Book${books.length === 1 ? '' : 's'}</span>
                <span>·</span>
                <span><b>${totalWords}</b> Word${totalWords === 1 ? '' : 's'}</span>
                <span>·</span>
                <span>${state.districtPlan ? 'District Plan' : 'Free Teacher Plan'}</span>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button class="app-btn" id="dkRefreshClsBtn" style="flex:none;padding:9px 14px">${ms('refresh', 'ms-sm')} Refresh</button>
              <button class="app-btn" id="dkAddClsBtn" style="flex:none;padding:9px 15px">${ms('add_circle', 'ms-sm')} Add Class</button>
              <button class="app-btn p" id="dkTeacherAssignQuickBtn" style="flex:none;padding:9px 17px">${ms('menu_book', 'ms-sm')} Assign Words</button>
            </div>
          </div>
          <div class="dk-home-grid">
            ${tClasses.length ? `
              <div class="dk-word-grid">
                ${tClasses.map((c, idx) => {
                  const cBooks = books.filter(b => b.classId === c.id || b.subject === c.name)
                  const peers = getSyncedClasses(c.id).length - 1
                  const theme = c.color || gcThemes[idx % gcThemes.length]
                  return `
                    <div class="dk-gc-card" style="overflow:visible">
                      <div class="dk-gc-card-head ${theme}" data-dk-opencls="${c.id}" style="border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                        <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(c.subject || c.name, c.icon) : 'menu_book')}</span></div>
                        <div style="min-width:0">
                          <div style="font-size:11px;opacity:.85;text-transform:uppercase;letter-spacing:.05em">${escapeHtml([c.period, c.room, `${cBooks.length} book${cBooks.length === 1 ? '' : 's'}`].filter(Boolean).join(' · '))}</div>
                          <div class="serif" style="font-size:22px;line-height:1.15;color:#fff;margin-top:3px">${escapeHtml(c.name)}</div>
                        </div>
                        <div class="cls-dots-wrap">
                          <button class="cls-dots-btn on-dark" data-dk-tclsmenu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                          <div class="cls-dots-menu" data-dk-tclsmenu="${escapeHtml(c.id)}">
                            <button type="button" data-dk-copyinv="${escapeHtml(c.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                            <button type="button" data-dk-regencode="${escapeHtml(c.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                            ${state.districtPlan ? `<button type="button" data-dk-opensync="${escapeHtml(c.id)}">${ms('sync', 'ms-xs')} ${peers > 0 ? `Synced (${peers})` : 'Sync Books'}</button>` : ''}
                            <button type="button" data-dk-editcls="${escapeHtml(c.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                            <button type="button" class="danger" data-dk-delcls="${escapeHtml(c.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                          </div>
                        </div>
                      </div>
                      <div class="dk-gc-card-body">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                          <button class="dk-code-chip" data-dk-fscode="${c.id}" title="${c.joinLocked ? 'Join is locked' : 'Display fullscreen join code'}">
                            <span>${escapeHtml(c.joinCode || '')}</span>
                            ${ms(c.joinLocked ? 'lock' : 'fullscreen', 'ms-xs')}
                          </button>
                          <button class="app-btn p" data-dk-opencls="${c.id}" style="flex:none;padding:7px 14px;font-size:13px">Open Class →</button>
                        </div>
                      </div>
                    </div>
                  `
                }).join('')}
              </div>
            ` : `
              <div class="dk-empty-box" style="padding:42px 26px;align-items:flex-start">
                <div class="app-eyebrow">0 CLASSROOMS</div>
                <div class="serif" style="font-size:24px">No classrooms yet</div>
                <div class="app-pos">Create your first class with <b>+ Add Class</b> above (or import from Google Classroom inside Add Class).</div>
              </div>
            `}
            <div class="dk-flat-panel">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} Live Class Mastery</div>
                <div style="display:flex;gap:6px">
                  ${mRows.length ? `<button class="chip-btn" id="dkExportCsvBtn">${ms('download', 'ms-xs')} CSV</button>` : ''}
                  <button class="chip-btn" id="dkRefMasteryBtn">${mLoading ? 'Loading…' : 'Refresh'}</button>
                </div>
              </div>
              ${!authed ? `<div class="app-pos">Sign in to view real student retention stats from Supabase.</div>`
                : mRows.length ? mRows.slice(0, 10).map(r => `
                  <div class="about-row">
                    <span><b>${escapeHtml(r.word)}</b> <small style="color:var(--mute)">(${r.students} student${r.students === 1 ? '' : 's'} · ${r.attempts} tries)</small></span>
                    <span class="mono" style="color:${r.masteryPct >= 70 ? 'var(--green)' : 'var(--red)'}">${r.masteryPct}% mastered · ${r.missPct}% missed</span>
                  </div>
                `).join('')
                : `<div class="app-pos">Click Refresh once students complete quizzes to see real class mastery stats.</div>`}
            </div>
          </div>
        `
      }
    } else if (activeTab === 'books') {
      const visibleBooks = dFilterClassId === 'all' ? books : books.filter(b => b.classId === dFilterClassId)
      // Group identical books so synced classes or multi-chapter assignments never show self-duplicates
      const groupedMap = new Map()
      for (const b of visibleBooks) {
        const key = `${String(b.title || '').trim().toLowerCase()}|${String(b.author || '').trim().toLowerCase()}`
        if (!groupedMap.has(key)) {
          groupedMap.set(key, {
            key,
            primaryId: b.id,
            bookIds: [b.id],
            title: b.title,
            author: b.author || '',
            cover: b.cover || '',
            dueDate: b.dueDate || '',
            chapters: b.chapters ? [b.chapters] : [],
            classes: [{ id: b.classId || '', name: b.subject || 'Class', bookId: b.id }],
            words: [...(b.words || [])],
            synced: Boolean(b.syncKey)
          })
        } else {
          const g = groupedMap.get(key)
          g.bookIds.push(b.id)
          if (b.syncKey) g.synced = true
          if (!g.cover && b.cover) g.cover = b.cover
          if (!g.dueDate && b.dueDate) g.dueDate = b.dueDate
          if (b.chapters && !g.chapters.includes(b.chapters)) g.chapters.push(b.chapters)
          if (!g.classes.some(c => c.name === (b.subject || 'Class'))) {
            g.classes.push({ id: b.classId || '', name: b.subject || 'Class', bookId: b.id })
          }
          const seenW = new Set(g.words.map(w => String(w.word || '').toLowerCase()))
          for (const w of (b.words || [])) {
            const low = String(w.word || '').toLowerCase()
            if (!seenW.has(low)) { seenW.add(low); g.words.push(w) }
          }
        }
      }
      const groupedBooks = [...groupedMap.values()]
      const totalUniqueWords = groupedBooks.reduce((n, g) => n + g.words.length, 0)
      const quickClassics = (BOOKS?.PUBLIC_DOMAIN_PACK || []).slice(0, 4)

      mainHtml = `
        <div class="dk-top">
          <div>
            <div class="app-eyebrow">${groupedBooks.length} UNIQUE BOOK${groupedBooks.length === 1 ? '' : 'S'} · ${totalUniqueWords} VOCABULARY WORD${totalUniqueWords === 1 ? '' : 'S'}</div>
            <h1 class="dk-h1">Class Books</h1>
          </div>
          <div style="display:flex;gap:10px;align-items:center">
            <select class="app-select" id="dkBookFilterSel" style="width:auto">
              <option value="all" ${dFilterClassId === 'all' ? 'selected' : ''}>All Classes</option>
              ${tClasses.map(c => `<option value="${c.id}" ${dFilterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
            <button class="app-btn p" id="dkGoAddBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Add Book</button>
          </div>
        </div>

        <div class="dk-home-grid">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
            ${groupedBooks.length ? groupedBooks.map(g => `
              <div class="app-card" style="display:flex;flex-direction:column;gap:12px;padding:18px 20px">
                <div style="display:flex;gap:16px;align-items:flex-start">
                  <img src="${escapeHtml(BOOKS.getBookCover(g, (tClasses.find(c => c.id === g.classes[0]?.id) || {}).color))}" style="width:62px;height:88px;object-fit:cover;border-radius:10px;border:1px solid var(--line);flex:none" alt="">
                  <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
                      <div style="min-width:0">
                        <div class="app-eyebrow">${g.words.length} WORD${g.words.length === 1 ? '' : 'S'}${g.synced ? ' · SYNCED' : ''}</div>
                        <div class="serif" style="font-size:22px;line-height:1.18;margin-top:2px">${escapeHtml(g.title)}</div>
                        <div class="app-pos" style="margin-top:2px">${escapeHtml(g.author)}${g.chapters.length ? ' · ' + escapeHtml(g.chapters.slice(0, 3).join(', ')) : ''}</div>
                      </div>
                      <div style="display:flex;gap:6px;flex:none">
                        <button class="chip-btn" data-dk-printbook="${escapeHtml(g.primaryId)}">${ms('print', 'ms-xs')} Print Quiz</button>
                        <button class="sq-del-btn" data-dk-delbookgroup="${escapeHtml(g.bookIds.join(','))}" aria-label="Remove book">${ms('delete', 'ms-xs')} Remove</button>
                      </div>
                    </div>
                    ${g.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(g.dueDate) : g.dueDate)}</div>` : ''}
                    <div class="dk-syn-chips" style="margin-top:2px">
                      ${g.classes.map(c => `<button class="chip-btn" data-dk-jumpcls="${escapeHtml(c.id)}" style="font-size:11.5px;padding:4px 10px">${ms('groups', 'ms-xs')} ${escapeHtml(c.name)}</button>`).join('')}
                    </div>
                  </div>
                </div>
                ${g.words.length ? `
                  <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:10px;border-top:1px solid var(--line)">
                    ${g.words.slice(0, 12).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                    ${g.words.length > 12 ? `<span class="app-pos" style="align-self:center;font-size:12px">+${g.words.length - 12} more</span>` : ''}
                  </div>
                ` : ''}
              </div>
            `).join('') : `
              <div class="dk-empty-box" style="min-height:170px">
                <div class="app-eyebrow set-label">${ms('menu_book', 'ms-xs')} No Books Assigned Yet</div>
                <div class="serif" style="font-size:22px">Assign your first class reading</div>
                <div class="app-pos">Pick a book from the built-in public-domain library or add custom words and quotes for your students.</div>
                <button class="app-btn p" id="dkEmptyAddBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Browse &amp; Add Book</button>
              </div>
            `}
          </div>

          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} Reading Overview</div>
              <div class="prof-info-row"><span class="k">${ms('menu_book', 'ms-xs')} Unique Books</span><span class="v">${groupedBooks.length}</span></div>
              <div class="prof-info-row"><span class="k">${ms('spellcheck', 'ms-xs')} Total Words</span><span class="v">${totalUniqueWords}</span></div>
              <div class="prof-info-row"><span class="k">${ms('groups', 'ms-xs')} Classes</span><span class="v">${tClasses.length}</span></div>
            </div>

            ${quickClassics.length ? `
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('local_library', 'ms-xs')} Quick Assign Classics</div>
                <div style="display:flex;flex-direction:column;gap:8px">
                  ${quickClassics.map(b => `
                    <button class="dk-lib-card" data-dk-quickbook="${escapeHtml(b.id)}" style="padding:9px 10px">
                      <img src="${escapeHtml(b.cover)}" style="width:36px;height:52px" alt="" loading="lazy">
                      <div style="min-width:0;flex:1">
                        <div class="serif" style="font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                        <div class="app-pos" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author)}</div>
                      </div>
                      <span class="app-pos" style="color:var(--red);font-weight:600;font-size:12px">+ Assign</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `
    } else if (activeTab === 'add') {
      const results = [...BOOKS.searchBooks(desktopBookQuery), ...(desktopBookQuery.trim().length >= 2 ? dExtBooks : [])]
      const renderReader = () => dParagraphs.slice(0, 24).map(p => {
        const body = p.text.split(/(\b[A-Za-z]{4,}\b)/g).map(tok => {
          if (!/^[A-Za-z]{4,}$/.test(tok)) return escapeHtml(tok)
          const low = tok.toLowerCase()
          const cls = dPickedWords.has(low) ? 'rw-tok rw-picked' : (dRecSet.has(low) ? 'rw-tok rw-rec' : 'rw-tok')
          return `<span class="${cls}" data-dk-rword="${low}">${escapeHtml(tok)}</span>`
        }).join('')
        return `<p class="cr-para"><span class="cr-pnum">¶${p.index}</span>${body}</p>`
      }).join('')

      const isPdfBook = Boolean(dSelectedBook?.isCustomPdf && Array.isArray(dSelectedBook.pages) && dSelectedBook.pages.length)
      const hasAnalyzableText = isPdfBook || (Boolean(dSelectedBook?.hasFullText) && dChapters.length > 0 && state.districtPlan)

      mainHtml = dCreateSetMode ? (() => {
        const setCls = tClasses.find(c => c.id === dCreateSet.classId) || targetCls
        const setUnits = Array.isArray(setCls?.units) ? setCls.units : []
        const eq = (dCreateSet.existingQ || '').trim().toLowerCase()
        const existingPool = getAllWords().filter(w => !eq || String(w.word || '').toLowerCase().includes(eq) || String(w.def || '').toLowerCase().includes(eq)).slice(0, 48)
        const addedLower = new Set(dCreateSet.words.map(w => String(w.word || '').toLowerCase()))
        const csBookResults = [...BOOKS.searchBooks(dCreateSet.bookQ || ''), ...((dCreateSet.bookQ || '').trim().length >= 2 ? (dCreateSet.bookExt || []) : [])].slice(0, 12)
        return `
        <div class="dk-top">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="app-btn" id="dkCancelCreateSet" style="flex:none;padding:8px 12px">${ms('arrow_back', 'ms-sm')} Back</button>
            <div>
              <div class="app-eyebrow">CUSTOM VOCABULARY SET</div>
              <h1 class="dk-h1" style="font-size:26px">Create a Set</h1>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${dCreateSet.words.length ? `<button type="button" class="app-btn" id="dkCsExportCsvBtn" style="flex:none;padding:9px 14px">${ms('download', 'ms-sm')} Export CSV</button>` : ''}
            <button class="app-btn p" id="dkSaveCreateSet" style="flex:none;padding:9px 18px" ${dCreateSet.busy || !dCreateSet.name.trim() || !dCreateSet.words.length ? 'disabled' : ''}>
              ${ms('check_circle', 'ms-sm')} Create &amp; Share Set (${dCreateSet.words.length})
            </button>
          </div>
        </div>

        <div class="dk-simple-picker">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
              <div class="app-eyebrow">SET DETAILS</div>
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">SET TITLE</div>
                  <input class="app-input" id="dkCsName" placeholder="e.g. Week 4 Vocabulary" value="${escapeHtml(dCreateSet.name)}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">ASSIGN TO CLASS</div>
                  <select class="app-select" id="dkCsClassSel">
                    ${tClasses.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === setCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="name-row">
                ${setUnits.length ? `
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">SYLLABUS GROUP</div>
                    <select class="app-select" id="dkCsUnitSel">
                      <option value="">General / No group</option>
                      ${setUnits.map(u => `<option value="${escapeHtml(u.id)}" ${dCreateSet.unitId === u.id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`).join('')}
                    </select>
                  </div>
                ` : `
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DESCRIPTION (OPTIONAL)</div>
                    <input class="app-input" id="dkCsDesc" placeholder="Short note or unit focus..." value="${escapeHtml(dCreateSet.description)}">
                  </div>
                `}
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DUE DATE (OPTIONAL)</div>
                  <input class="app-input" id="dkCsDue" type="date" value="${escapeHtml(dCreateSet.dueDate)}">
                </div>
              </div>
              ${setUnits.length ? `
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DESCRIPTION (OPTIONAL)</div>
                  <input class="app-input" id="dkCsDesc" placeholder="Short note or unit focus..." value="${escapeHtml(dCreateSet.description)}">
                </div>
              ` : ''}
            </div>

            <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
              <div class="app-eyebrow">ADD WORDS</div>
              <div class="cs-mode-tabs">
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'list' ? 'on' : ''}" data-dk-cstab="list">${ms('format_list_bulleted', 'ms-xs')} From List</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'manual' ? 'on' : ''}" data-dk-cstab="manual">${ms('edit_note', 'ms-xs')} Manual</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'csv' ? 'on' : ''}" data-dk-cstab="csv">${ms('upload_file', 'ms-xs')} Import CSV</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'book' ? 'on' : ''}" data-dk-cstab="book">${ms('menu_book', 'ms-xs')} From Book</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'existing' ? 'on' : ''}" data-dk-cstab="existing">${ms('playlist_add', 'ms-xs')} Existing</button>
              </div>

              ${dCreateSet.tab === 'list' ? `
                <div class="app-pos" style="font-size:12px;line-height:1.45">Enter one word per line. Plain words auto-fetch definitions and generate example sentences in one batch. Add <b>- definition</b> to supply your own definition.</div>
                <textarea class="app-textarea" id="dkCsPasteInp" style="min-height:148px" placeholder="Pragmatic&#10;Ephemeral&#10;Ubiquitous - present, appearing, or found everywhere">${escapeHtml(dCreateSet.pasteInp)}</textarea>
                <button type="button" class="app-btn p" id="dkCsImportBtn" style="align-self:flex-start;padding:9px 18px" ${dCreateSet.busy ? 'disabled' : ''}>
                  ${ms('add_circle', 'ms-sm')} ${dCreateSet.busy ? 'Building Words...' : 'Build Words from List'}
                </button>
              ` : dCreateSet.tab === 'manual' ? `
                <div class="name-row">
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">WORD</div>
                    <input class="app-input" id="dkCsWordInp" placeholder="e.g. Pragmatic" value="${escapeHtml(dCreateSet.wordInp)}">
                  </div>
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">PART OF SPEECH</div>
                    <select class="app-select" id="dkCsPosSel">
                      <option value="" ${!dCreateSet.posSel ? 'selected' : ''}>Auto-detect</option>
                      <option value="n." ${dCreateSet.posSel === 'n.' ? 'selected' : ''}>Noun (n.)</option>
                      <option value="v." ${dCreateSet.posSel === 'v.' ? 'selected' : ''}>Verb (v.)</option>
                      <option value="adj." ${dCreateSet.posSel === 'adj.' ? 'selected' : ''}>Adjective (adj.)</option>
                      <option value="adv." ${dCreateSet.posSel === 'adv.' ? 'selected' : ''}>Adverb (adv.)</option>
                      <option value="prep." ${dCreateSet.posSel === 'prep.' ? 'selected' : ''}>Preposition (prep.)</option>
                      <option value="conj." ${dCreateSet.posSel === 'conj.' ? 'selected' : ''}>Conjunction (conj.)</option>
                      <option value="interj." ${dCreateSet.posSel === 'interj.' ? 'selected' : ''}>Interjection (interj.)</option>
                      <option value="phrase" ${dCreateSet.posSel === 'phrase' ? 'selected' : ''}>Phrase / Idiom</option>
                      <option value="other" ${dCreateSet.posSel === 'other' ? 'selected' : ''}>Other...</option>
                    </select>
                  </div>
                </div>
                <div id="dkCsPosOtherWrap" style="${dCreateSet.posSel === 'other' ? '' : 'display:none'}">
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">CUSTOM PART OF SPEECH</div>
                  <input class="app-input" id="dkCsPosOther" placeholder="e.g. pron., aux. v., prefix" value="${escapeHtml(dCreateSet.posOther || '')}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DEFINITION (AUTO-FILLS IF BLANK)</div>
                  <input class="app-input" id="dkCsDefInp" placeholder="Optional custom definition..." value="${escapeHtml(dCreateSet.defInp)}">
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                    <span class="app-pos" style="font-size:11.5px">EXAMPLE / QUOTE (OPTIONAL)</span>
                    <button type="button" class="chip-btn" id="dkCsGenExBtn" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate Example</button>
                  </div>
                  <input class="app-input" id="dkCsQuoteInp" placeholder="Optional example sentence..." value="${escapeHtml(dCreateSet.quoteInp)}">
                </div>
                <button type="button" class="app-btn p" id="dkCsAddWordBtn" style="align-self:flex-start;padding:9px 16px" ${dCreateSet.busy ? 'disabled' : ''}>
                  ${ms('add_circle', 'ms-sm')} ${dCreateSet.busy ? 'Looking Up...' : 'Add Word'}
                </button>
              ` : dCreateSet.tab === 'csv' ? `
                <div class="app-pos" style="font-size:12px;line-height:1.45">Upload a shared Vocabulum <b>.csv</b> file (columns: <b>word, pos, definition, example</b>) or paste CSV rows below. Missing definitions and examples fill in automatically.</div>
                <label class="cb-pdf-drop" style="padding:11px 14px">
                  <input type="file" id="dkCsCsvFile" accept=".csv,text/csv" style="display:none">
                  <div style="display:flex;align-items:center;gap:9px">
                    ${ms('upload_file', 'ms-sm')}
                    <span style="font-weight:600;font-size:13px">Choose .csv File</span>
                  </div>
                  <span class="chip-btn">Browse</span>
                </label>
                <textarea class="app-textarea" id="dkCsCsvInp" style="min-height:100px;font-family:'Geist Mono',monospace;font-size:12px" placeholder="word,pos,definition,example&#10;Pragmatic,adj.,&quot;dealing with things sensibly&quot;,&quot;She took a pragmatic approach to the project.&quot;">${escapeHtml(dCreateSet.csvInp || '')}</textarea>
                <button type="button" class="app-btn p" id="dkCsCsvImportBtn" style="align-self:flex-start;padding:9px 16px" ${dCreateSet.busy ? 'disabled' : ''}>
                  ${ms('upload', 'ms-sm')} ${dCreateSet.busy ? 'Importing CSV...' : 'Import CSV'}
                </button>
              ` : dCreateSet.tab === 'book' ? `
                ${dCreateSet.bookSel ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0">
                      <img src="${escapeHtml(BOOKS.getBookCover(dCreateSet.bookSel, setCls?.color))}" style="width:32px;height:46px;object-fit:cover;border-radius:5px;border:1px solid var(--line)" alt="">
                      <div style="min-width:0">
                        <div class="serif" style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(dCreateSet.bookSel.title)}</div>
                        <div class="app-pos" style="font-size:11.5px">${escapeHtml(dCreateSet.bookSel.author || '')}</div>
                      </div>
                    </div>
                    <button type="button" class="chip-btn" id="dkCsBookClearBtn">Change Book</button>
                  </div>
                  ${dCreateSet.bookChs.length ? `
                    <div class="name-row">
                      <select class="app-select" id="dkCsBookChSel">
                        ${dCreateSet.bookChs.map((c, ci) => `<option value="${ci}" ${ci === dCreateSet.bookChIdx ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
                      </select>
                      <select class="app-select" id="dkCsBookLimitSel">
                        ${[6, 10, 15, 20].map(n => `<option value="${n}" ${(dCreateSet.bookLimit || 10) === n ? 'selected' : ''}>Top ${n} words</option>`).join('')}
                      </select>
                    </div>
                    <button type="button" class="app-btn p" id="dkCsBookPullBtn" style="align-self:flex-start;padding:9px 16px" ${dCreateSet.busy ? 'disabled' : ''}>
                      ${ms('auto_awesome', 'ms-sm')} ${dCreateSet.busy ? 'Pulling Words...' : 'Pull Words into Set'}
                    </button>
                  ` : `<div class="app-pos" style="font-size:12.5px">This book does not have full text attached. Pick a public-domain classic or upload a PDF in <b>Create Book</b>.</div>`}
                ` : `
                  <input class="app-input" id="dkCsBookSearchInp" placeholder="Search books or authors..." value="${escapeHtml(dCreateSet.bookQ || '')}">
                  ${dCreateSet.bookBusy ? `<div class="app-pos" style="font-size:12px"><span class="search-dots">Searching</span></div>` : ''}
                  <div class="cb-lookup-list" style="max-height:240px">
                    ${csBookResults.map((b, bi) => `
                      <button type="button" class="cb-lookup-item" data-dk-csbookpick="${bi}">
                        <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
                        <div style="min-width:0;flex:1">
                          <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                          <div class="app-pos" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author || '')}${b.hasFullText ? ' · Full Text' : ''}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                `}
              ` : `
                <input class="app-input" id="dkCsExistingQ" placeholder="Filter existing words..." value="${escapeHtml(dCreateSet.existingQ || '')}">
                <div class="dk-word-chip-cloud" style="max-height:220px;overflow-y:auto">
                  ${existingPool.map(w => `
                    <button type="button" class="dk-word-chip ${addedLower.has(String(w.word || '').toLowerCase()) ? 'on' : ''}" data-dk-cspick="${escapeHtml(w.id)}">${escapeHtml(w.word)}</button>
                  `).join('')}
                </div>
              `}
            </div>
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="app-eyebrow">Words in Set (${dCreateSet.words.length})</div>
              ${dCreateSet.words.some(w => w.def && !w.quote) ? `<button type="button" class="chip-btn" id="dkCsBatchExBtn" style="padding:4px 10px;font-size:11.5px" ${dCreateSet.busy ? 'disabled' : ''}>${ms('format_quote', 'ms-xs')} ${dCreateSet.busy ? 'Generating...' : 'Fill Missing Examples'}</button>` : ''}
            </div>
            ${dCreateSet.words.length ? `
              <div class="app-list" style="max-height:540px;overflow-y:auto;padding-right:4px">
                ${dCreateSet.words.map((w, idx) => {
                  const isEd = dCreateSet.editingIdx === idx
                  if (isEd) {
                    return `
                      <div style="border:1.5px solid var(--red);border-radius:12px;padding:12px;background:var(--inset);display:flex;flex-direction:column;gap:8px">
                        <div class="name-row">
                          <input class="app-input" id="dkCsEdWord" value="${escapeHtml(w.word || '')}" placeholder="Word">
                          <input class="app-input" id="dkCsEdPos" value="${escapeHtml(w.pos || '')}" placeholder="PoS (e.g. adj., n.)">
                        </div>
                        <textarea class="app-textarea" id="dkCsEdDef" style="min-height:60px" placeholder="Definition">${escapeHtml(w.def || '')}</textarea>
                        <textarea class="app-textarea" id="dkCsEdQuote" style="min-height:54px" placeholder="Example sentence (optional)">${escapeHtml(w.quote || '')}</textarea>
                        <div style="display:flex;justify-content:flex-end;gap:6px">
                          <button type="button" class="chip-btn" id="dkCsEdCancel">Cancel</button>
                          <button type="button" class="app-btn p" id="dkCsEdSave" style="flex:none;padding:6px 14px;font-size:12.5px">${ms('check', 'ms-xs')} Save</button>
                        </div>
                      </div>
                    `
                  }
                  return `
                    <div class="gen-word-row" style="align-items:flex-start">
                      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px">
                        <div style="display:flex;align-items:baseline;gap:6px">
                          <span class="serif" style="font-size:16px">${escapeHtml(w.word)}</span>
                          ${w.pos ? `<span class="app-pos">${escapeHtml(w.pos)}</span>` : ''}
                        </div>
                        <div style="font-size:12.5px;line-height:1.4;color:var(--ink)">${escapeHtml(w.def || 'No definition yet')}</div>
                        ${w.quote ? `<div class="app-pos" style="font-size:11.5px;font-style:italic;margin-top:2px">"${escapeHtml(w.quote)}"</div>` : ''}
                      </div>
                      <div style="display:flex;gap:5px;flex:none;margin-top:2px">
                        <button type="button" class="speak-btn" data-dk-csedit="${idx}" style="width:30px;height:30px" title="Edit word" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                        <button type="button" class="sq-del-btn icon-only" data-dk-csdel="${idx}" aria-label="Remove word">${ms('delete', 'ms-xs')}</button>
                      </div>
                    </div>
                  `
                }).join('')}
              </div>
            ` : `<div class="app-pos" style="padding:24px 0;text-align:center">Add words on the left from a list, manually, CSV, book, or existing class words.</div>`}
          </div>
        </div>
      `
      })() : dCreateBookMode ? `
        <div class="dk-top">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="app-btn" id="dkCancelCreateBook" style="flex:none;padding:8px 12px">${ms('arrow_back', 'ms-sm')} Back</button>
            <div>
              <div class="app-eyebrow">CUSTOM BOOK</div>
              <h1 class="dk-h1" style="font-size:26px">Create a Book</h1>
            </div>
          </div>
          <button class="app-btn p" id="dkCreateBookContinue" style="flex:none;padding:9px 18px" ${dCreateBook.analyzing || !dCreateBook.title.trim() ? 'disabled' : ''}>
            ${ms('arrow_forward', 'ms-sm')} Continue to Words
          </button>
        </div>

        <div class="app-card" style="display:flex;flex-direction:column;gap:18px;max-width:860px">
          <div class="cb-grid">
            <div style="display:flex;flex-direction:column;gap:8px;align-items:stretch">
              <label class="cb-cover-box" title="Click to upload book cover image" style="border-style:${dCreateBook.cover ? 'solid' : 'solid'}">
                <input type="file" id="dkCbCoverFile" accept="image/*" style="display:none">
                <img id="dkCbCoverPreview" src="${escapeHtml(dCreateBook.cover || BOOKS.generateGenericBookCover(dCreateBook.title, dCreateBook.author, targetCls?.color))}" alt="">
              </label>
              <div style="display:flex;gap:6px">
                <button type="button" class="chip-btn" id="dkCbUploadCoverBtn" style="flex:1;justify-content:center;font-size:11.5px;padding:5px 8px">${ms('upload', 'ms-xs')} ${dCreateBook.cover ? 'Replace' : 'Upload'}</button>
                ${dCreateBook.cover ? `<button type="button" class="chip-btn" id="dkCbRemoveCoverBtn" style="flex:1;justify-content:center;font-size:11.5px;padding:5px 8px;color:var(--red)">${ms('delete_outline', 'ms-xs')} Remove</button>` : ''}
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px">
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:5px">BOOK TITLE</div>
                  <input class="app-input" id="dkCbTitle" placeholder="e.g. The Outsiders" value="${escapeHtml(dCreateBook.title)}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px">AUTHOR (OPTIONAL)</div>
                  <input class="app-input" id="dkCbAuthor" placeholder="e.g. S. E. Hinton" value="${escapeHtml(dCreateBook.author)}">
                </div>
              </div>

              <div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:8px">
                <div class="app-eyebrow set-label">${ms('search', 'ms-xs')} Quick Cover &amp; Title Lookup</div>
                <input class="app-input" id="dkCbLookupInp" placeholder="Search for a book cover and title..." value="${escapeHtml(dCreateBook.lookupQ)}">
                ${dCreateBook.lookupBusy ? `<div class="app-pos" style="font-size:12px"><span class="search-dots">Searching</span></div>` : ''}
                ${dCreateBook.lookupRes.length ? `
                  <div class="cb-lookup-list">
                    ${dCreateBook.lookupRes.slice(0, 6).map((b, idx) => `
                      <button type="button" class="cb-lookup-item" data-dk-cblookup="${idx}">
                        <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
                        <div style="min-width:0;flex:1">
                          <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                          <div class="app-pos" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author || '')}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          </div>

          <div style="border-top:1px solid var(--line);padding-top:14px;display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow set-label">${ms('picture_as_pdf', 'ms-xs')} Book PDF (Auto-Sort Chapters &amp; Pages)</div>
            <label class="cb-pdf-drop">
              <input type="file" id="dkCbPdfFile" accept=".pdf,application/pdf" style="display:none">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                ${ms('upload_file', 'ms-md')}
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:13.5px">${dCreateBook.analyzing ? `<span class="search-dots">${escapeHtml(dCreateBook.progress || 'Analyzing PDF')}</span>` : (dCreateBook.pdfName ? escapeHtml(dCreateBook.pdfName) : 'Upload a PDF of the book')}</div>
                  <div class="app-pos" style="font-size:12px">${dCreateBook.numPages ? `${dCreateBook.numPages} page${dCreateBook.numPages === 1 ? '' : 's'} · ${dCreateBook.chapters.length} chapter${dCreateBook.chapters.length === 1 ? '' : 's'} detected` : 'We sort it by chapter and page so you can pull words from any section.'}</div>
                </div>
              </div>
              <span class="chip-btn">${dCreateBook.pdfName ? 'Replace PDF' : 'Choose PDF'}</span>
            </label>
          </div>
        </div>
      ` : dSelectedBook ? `
        <div class="dk-top">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="app-btn" id="dkBackBooks" style="flex:none;padding:8px 12px">${ms('arrow_back', 'ms-sm')} Library</button>
            <img src="${escapeHtml(BOOKS.getBookCover(dSelectedBook, targetCls?.color))}" style="width:40px;height:56px;object-fit:cover;border-radius:7px;border:1px solid var(--line)" alt="">
            <div>
              <div class="app-eyebrow">${escapeHtml(dSelectedBook.author || 'Custom Book')}${isPdfBook ? ` · ${dSelectedBook.numPages} PAGES` : ''}</div>
              <h1 class="dk-h1" style="font-size:26px">${escapeHtml(dSelectedBook.title)}</h1>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select class="app-select" id="dkTargetClsSel" style="width:auto">
              ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
            </select>
            ${!isPdfBook && hasAnalyzableText ? `
              <select class="app-select" id="dkChSel" style="width:auto">
                ${dChapters.map((c, idx) => `<option value="${idx}" ${idx === dChapterIdx ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
              </select>
            ` : ''}
          </div>
        </div>
        ${syncedPeers.length ? `<div class="app-pos set-label" style="color:var(--red);margin-top:-6px">${ms('sync', 'ms-xs')} Changes also sync to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}

        <div class="dk-simple-picker">
          <div class="app-card" style="display:flex;flex-direction:column;gap:14px">
            ${hasAnalyzableText ? `
              ${isPdfBook ? `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div class="app-seg" style="min-width:220px">
                    <button type="button" class="${dPdfScope === 'chapters' ? 'on' : ''}" data-dk-pdfscope="chapters">${ms('menu_book', 'ms-xs')} Chapters</button>
                    <button type="button" class="${dPdfScope === 'pages' ? 'on' : ''}" data-dk-pdfscope="pages">${ms('find_in_page', 'ms-xs')} Page Numbers</button>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px">
                    <select class="app-select" id="dkWordCountSel" style="width:auto;padding:7px 10px;font-size:12.5px">
                      ${[6, 10, 15, 20].map(n => `<option value="${n}" ${dWordCount === n ? 'selected' : ''}>Top ${n} words</option>`).join('')}
                    </select>
                    <button type="button" class="app-btn p" id="dkAutoGen" style="flex:none;padding:8px 14px" ${dBusy ? 'disabled' : ''}>${ms('auto_awesome', 'ms-xs')} ${dBusy ? 'Finding...' : 'Pull Words'}</button>
                  </div>
                </div>
                ${dPdfScope === 'chapters' ? `
                  <div>
                    <div class="app-pos" style="font-size:12px;margin-bottom:8px">Pick one or more chapters:</div>
                    <div class="dk-word-chip-cloud">
                      ${dChapters.map((ch, idx) => `
                        <button type="button" class="dk-word-chip ${dPdfSelectedChIdxs.has(idx) ? 'on' : ''}" data-dk-pdfch="${idx}">${escapeHtml(ch.label)}</button>
                      `).join('')}
                    </div>
                  </div>
                ` : `
                  <div>
                    <div class="app-pos" style="font-size:12px;margin-bottom:6px">Enter page number(s) from 1 to ${dSelectedBook.numPages} (e.g. 12, 14-18, 25):</div>
                    <input class="app-input" id="dkPdfPagesInp" placeholder="e.g. 1-5, 12, 18-22" value="${escapeHtml(dPdfPagesInp)}">
                  </div>
                `}
              ` : `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div class="app-eyebrow set-label">${ms('auto_awesome', 'ms-xs')} Suggested Words</div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <select class="app-select" id="dkWordCountSel" style="width:auto;padding:7px 10px;font-size:12.5px">
                      ${[6, 10, 15, 20].map(n => `<option value="${n}" ${dWordCount === n ? 'selected' : ''}>Top ${n} words</option>`).join('')}
                    </select>
                    <button type="button" class="app-btn p" id="dkAutoGen" style="flex:none;padding:8px 14px" ${dBusy ? 'disabled' : ''}>${ms('auto_awesome', 'ms-xs')} ${dBusy ? 'Finding...' : 'Auto-Pick'}</button>
                  </div>
                </div>
              `}

              ${dRecSet.size ? `
                <div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:8px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <div class="app-pos" style="font-size:12px">Tap any words below to add them:</div>
                    ${dPickedWords.size ? `<button type="button" class="app-btn p" id="dkUsePicked" style="flex:none;padding:6px 12px;font-size:12.5px" ${dBusy ? 'disabled' : ''}>${dBusy ? 'Loading...' : `Add Selected (${dPickedWords.size})`}</button>` : ''}
                  </div>
                  <div class="dk-word-chip-cloud">
                    ${[...dRecSet].slice(0, 28).map(w => `
                      <button type="button" class="dk-word-chip ${dPickedWords.has(w) ? 'on' : ''}" data-dk-rchip="${escapeHtml(w)}">${escapeHtml(w[0].toUpperCase() + w.slice(1))}</button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${dParagraphs.length ? `
                <div style="border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:8px">
                  <button type="button" class="chip-btn" id="dkTogglePassage" style="align-self:flex-start">${ms(dShowPassage ? 'expand_less' : 'menu_book', 'ms-xs')} ${dShowPassage ? 'Hide Passage Text' : 'Browse Passage Text'}</button>
                  ${dShowPassage ? `<div class="chapter-reader" id="dkReaderBox" style="max-height:360px">${renderReader()}</div>` : ''}
                </div>
              ` : ''}
            ` : `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <div class="app-eyebrow set-label">${ms('edit_note', 'ms-xs')} Add Words Manually</div>
                <label class="chip-btn" style="cursor:pointer">
                  <input type="file" id="dkAttachPdfFile" accept=".pdf,application/pdf" style="display:none">
                  ${ms('picture_as_pdf', 'ms-xs')} Upload PDF Instead
                </label>
              </div>
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:5px">WORD</div>
                  <input class="app-input" id="dkFreeWord" placeholder="e.g. Supercilious">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px">CHAPTER / PAGE</div>
                  <input class="app-input" id="dkFreeLoc" placeholder="e.g. Ch. 1 · p. 7">
                </div>
              </div>
              <div>
                <div class="app-pos" style="margin-bottom:5px">BOOK QUOTE (OPTIONAL)</div>
                <textarea class="app-textarea" id="dkFreeQuote" placeholder="Paste or type a quote from ${escapeHtml(dSelectedBook.title)}..." style="min-height:80px"></textarea>
              </div>
              <button class="app-btn p" id="dkFreeAddBtn" style="align-self:flex-start;padding:9px 16px" ${dBusy ? 'disabled' : ''}>${ms('add_circle', 'ms-sm')} ${dBusy ? 'Looking Up...' : 'Add Word'}</button>
            `}
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow">Words to Assign (${dSelWordIds.size})</div>
            ${dGenWords.length ? `
              <div class="app-list" style="max-height:420px;overflow-y:auto">
                ${dGenWords.map(w => {
                  const on = dSelWordIds.has(w.id)
                  return `
                    <div class="gen-word-row">
                      <button class="gen-word-chk ${on ? 'on' : ''}" data-dk-gchk="${w.id}">${on ? ms('check', 'ms-xs') : ''}</button>
                      <div style="flex:1;min-width:0">
                        <div class="serif" style="font-size:16px">${escapeHtml(w.word)} <span class="app-pos">${escapeHtml(w.pos)}</span></div>
                        <div style="font-size:12.5px;margin-top:2px">${escapeHtml(w.def)}</div>
                      </div>
                      <button type="button" class="sq-del-btn icon-only" data-dk-delgenw="${escapeHtml(w.id)}" title="Remove word" aria-label="Remove word">${ms('delete', 'ms-xs')}</button>
                    </div>
                  `
                }).join('')}
              </div>
              <div>
                <div class="app-pos" style="margin-bottom:4px">DUE DATE (OPTIONAL)</div>
                <input class="app-input" id="dkDueDateInp" type="date">
              </div>
              <button class="app-btn saved" id="dkAssignBtn" style="width:100%">${ms('check_circle', 'ms-sm')} Assign to ${syncedTargets.length > 1 ? `${syncedTargets.length} Synced Classes` : escapeHtml(targetCls?.name || 'Class')}</button>
            ` : `<div class="app-pos" style="padding:18px 0">Pick words on the left or click Pull Words to review and assign them.</div>`}
          </div>
        </div>
      ` : `
        <div class="dk-top">
          <div>
            <div class="app-eyebrow">LIBRARY &amp; CUSTOM BOOKS</div>
            <h1 class="dk-h1">Add Book</h1>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <input class="app-input" id="dkBookSearch" placeholder="Search books or authors..." value="${escapeHtml(desktopBookQuery)}" style="width:260px">
            <button type="button" class="app-btn" id="dkOpenCreateSet" style="flex:none;padding:9px 15px">${ms('style', 'ms-sm')} Create Set</button>
            <button type="button" class="app-btn p" id="dkOpenCreateBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Create Book</button>
          </div>
        </div>
        ${dExtBusy ? `<div class="app-pos" style="font-size:12.5px"><span class="search-dots">Searching</span></div>` : ''}
        <div class="dk-word-grid">
          ${results.map((b, i) => `
            <button class="book-pick-row" data-dk-bpick="${i}">
              <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
              <div style="flex:1;min-width:0">
                <div class="app-eyebrow">${escapeHtml(b.subject || 'Book')} · ${b.hasFullText ? 'FULL TEXT' : 'COVER & MANUAL WORDS'}</div>
                <div class="w" style="font-size:16px;font-weight:600;margin-top:2px">${escapeHtml(b.title)}</div>
                <div class="s" style="font-size:12px;color:var(--mute)">${escapeHtml(b.author)}${b.year ? ` · ${b.year}` : ''}</div>
              </div>
            </button>
          `).join('')}
        </div>
      `
    } else {
      mainHtml = `
        <div class="dk-top"><h1 class="dk-h1">Custom Class Words</h1></div>
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow">Add Custom Word</div>
            <select class="app-select" id="dkWClsSel">
              ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
            </select>
            ${syncedPeers.length ? `<div class="app-pos set-label" style="color:var(--red)">${ms('sync', 'ms-xs')} Mirrors to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}
            <input class="app-input" id="dkWWord" placeholder="Word (auto-fills definition if blank)">
            <input class="app-input" id="dkWDef" placeholder="Definition (optional)">
            <input class="app-input" id="dkWSyn" placeholder="Simpler synonyms (optional)">
            <button class="app-btn saved" id="dkWAddBtn" style="width:100%">${ms('add_circle', 'ms-sm')} Add Word</button>
          </div>
          <div class="app-list">
            ${state.customWords.length ? state.customWords.map(w => `
              <div class="app-item" style="cursor:default">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(w.word)}</div>
                  <div class="s">${escapeHtml(w.source || 'Class')} · ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                </div>
                <div style="display:flex;gap:8px;align-items:center">
                  <button type="button" class="speak-btn" data-dk-editword="${escapeHtml(w.id)}" style="width:32px;height:32px" title="Edit word" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                  <button class="sq-del-btn" data-dk-delw="${w.id}" aria-label="Delete word">${ms('delete', 'ms-xs')} Delete</button>
                </div>
              </div>
            `).join('') : `<div class="app-card" style="color:var(--mute)">No custom words added yet.</div>`}
          </div>
        </div>
      `
    }
  }

  const collapsed = !inSettings && Boolean(state.sidebarCollapsed)
  const themeLabel = (state.theme || 'system')[0].toUpperCase() + (state.theme || 'system').slice(1)
  const settingsNavItems = [
    { id: 'account', icon: 'person', label: 'Account' },
    { id: 'personalization', icon: 'palette', label: 'Personalization' },
    { id: 'notifications', icon: 'notifications_active', label: 'Notifications' },
    { id: 'classes', icon: 'groups', label: 'Classes & School' },
    { id: 'about', icon: 'info', label: 'About & Legal' }
  ]

  shell.innerHTML = `
    <aside class="dk-sidebar ${collapsed ? 'collapsed' : ''}">
      <div class="dk-brand">
        ${collapsed ? `
          <button class="dk-logo-btn" id="dkSidebarToggle" data-tip="Expand Sidebar" aria-label="Expand Sidebar">
            <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="border:none;border-radius:0;background:transparent">
            <span class="dk-logo-overlay">${ms('left_panel_open', 'ms-sm')}</span>
          </button>
        ` : (inSettings ? `
          <div style="display:flex;flex-direction:column;gap:3px;min-width:0;align-items:flex-start">
            ${getWordmarkHtml(36)}
            <div class="app-pos" style="font-size:11px;padding-left:2px;text-align:left">${isTeacher ? 'Teacher Studio' : 'for Desktop'}</div>
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;align-items:flex-start">
            <button class="dk-wm-toggle" id="dkSidebarToggle" data-tip="Collapse Sidebar" aria-label="Collapse Sidebar">
              ${getWordmarkHtml(36)}
              <span class="dk-wm-collapse-ic">${ms('left_panel_close', 'ms-sm')}</span>
            </button>
            <div class="app-pos" style="font-size:11px;padding-left:2px;text-align:left">${isTeacher ? 'Teacher Studio' : 'for Desktop'}</div>
          </div>
        `)}
      </div>

      <nav class="dk-nav">
        ${(() => {
          const tClasses = isTeacher ? getTeacherClasses() : []
          const hasOpenTeacherClass = isTeacher && activeTab === 'classes' && Boolean(dOpenClassId && tClasses.some(c => c.id === dOpenClassId))
          return navItems.map(n => {
            const isNavOn = (isTeacher && n.id === 'classes')
              ? (activeTab === 'classes' && !hasOpenTeacherClass)
              : (activeTab === n.id)
            return `
          <button class="dk-nav-btn ${isNavOn ? 'on' : ''}" data-dk-nav="${n.id}" data-tip="${escapeHtml(n.label)}">
            ${ms(n.icon, 'ms-sm')}
            <span class="dk-nav-label" style="flex:1;text-align:left">${n.label}</span>
            ${n.badge ? `<span class="dk-badge">${n.badge}</span>` : ''}
          </button>
        `
          }).join('')
        })()}
        ${(() => {
          const adm = deps.getAdminStatus ? deps.getAdminStatus() : null
          if (!adm || (!adm.isPlatformAdmin && !adm.isDistrictAdmin)) return ''
          return `
            <a class="dk-nav-btn" href="/admin" style="text-decoration:none;color:var(--red)" data-tip="${adm.isPlatformAdmin ? 'Admin Console' : 'District Console'}">
              ${ms('admin_panel_settings', 'ms-sm')}
              <span class="dk-nav-label" style="flex:1;text-align:left">${adm.isPlatformAdmin ? 'Admin Console' : 'District Console'}</span>
            </a>
          `
        })()}
        ${isTeacher && !inSettings ? (() => {
          const tList = getTeacherClasses()
          const gcPalette = ['terracotta', 'sage', 'slate', 'ochre']
          if (!tList.length) return ''
          return `
            <div class="dk-side-divider"></div>
            <div class="dk-side-subhead">Classes</div>
            <div class="dk-side-cls-list">
              ${tList.map((c, idx) => {
                const cTheme = c.color || gcPalette[idx % gcPalette.length]
                const subjIc = deps.getSubjectIcon ? deps.getSubjectIcon(c.subject || c.name, c.icon) : 'menu_book'
                const isOpen = activeTab === 'classes' && dOpenClassId === c.id
                return `
                  <button class="dk-nav-btn dk-side-cls-btn ${isOpen ? 'on' : ''}" data-dk-sidecls="${escapeHtml(c.id)}" data-tip="${escapeHtml(c.name)}${c.isCoTeacher ? ' (Co-Teacher)' : ''}">
                    <span class="dk-side-cls-ic ${escapeHtml(cTheme)}">${ms(subjIc, 'ms-xs')}</span>
                    <span class="dk-nav-label" style="flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.name)}</span>
                    ${c.isCoTeacher ? `<span class="dk-badge" title="Co-Teacher" style="font-size:9.5px;padding:1px 5px">Co</span>` : ''}
                  </button>
                `
              }).join('')}
            </div>
          `
        })() : ''}
        ${inSettings ? `
          <div class="dk-side-divider"></div>
          <div class="dk-side-subhead">Settings</div>
          ${settingsNavItems.map(s => `
            <button class="dk-nav-btn ${dSettingsTab === s.id ? 'on' : ''}" data-dk-settab="${s.id}">
              ${ms(s.icon, 'ms-sm')}
              <span class="dk-nav-label" style="flex:1;text-align:left">${s.label}</span>
            </button>
          `).join('')}
        ` : ''}
      </nav>

      <div class="dk-side-foot">
        <div class="dk-side-foot-row">
          <button class="dk-foot-sq" id="dkThemeCycleBtn" title="Theme: ${themeLabel}" data-tip="Theme: ${themeLabel}" aria-label="Switch theme">
            ${ms(state.theme === 'mesa' ? 'landscape' : (state.theme === 'dark' ? 'dark_mode' : (state.theme === 'light' ? 'light_mode' : 'contrast')), 'ms-sm')}
          </button>
          <button class="dk-foot-sq ${inSettings ? 'on' : ''}" id="dkSettingsBtn" title="Settings" data-tip="Settings" aria-label="Settings">
            ${ms('settings', 'ms-sm')}
          </button>
          <button class="dk-foot-sq dk-foot-avatar" id="dkSideAccountBtn" title="${escapeHtml(getDisplayName())}" data-tip="Account &amp; Switch" aria-label="Account menu">
            ${state.profile.avatar ? `<img src="${escapeHtml(state.profile.avatar)}" alt="">` : ms('person', 'ms-sm')}
          </button>
        </div>
      </div>
    </aside>
    <main class="dk-main">
      <div class="dk-inner">${mainHtml}</div>
    </main>
    ${dFullscreenCode ? `
      <div class="dk-code-fs" id="dkCodeFsOverlay">
        <div class="dk-code-fs-top">
          <div>
            <div class="app-eyebrow" style="color:var(--red)">JOIN CLASSROOM</div>
            <div class="serif" style="font-size:28px">${escapeHtml(dFullscreenCode.name)}</div>
          </div>
          <button class="app-btn" id="dkFsClose" style="flex:none;padding:10px 18px">${ms('close', 'ms-sm')} Close (Esc)</button>
        </div>
        <div class="dk-code-fs-center">
          <div class="dk-code-fs-val">${escapeHtml(dFullscreenCode.code)}</div>
          <div class="dk-code-fs-steps">
            <span><b>1.</b> Go to <b>v.demopendium.org</b> &amp; sign in</span>
            <span><b>2.</b> Open <b>Classes</b></span>
            <span><b>3.</b> Enter this code or open the invite link</span>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
            <button class="app-btn p" id="dkFsCopy" style="flex:none;padding:12px 24px;font-size:15px">${ms('content_copy', 'ms-sm')} Copy Join Code</button>
            <button class="app-btn" id="dkFsCopyLink" style="flex:none;padding:12px 24px;font-size:15px">${ms('link', 'ms-sm')} Copy Invite Link</button>
          </div>
        </div>
      </div>
    ` : ''}
  `

  // Sidebar collapse toggle + nav bindings
  const sbToggle = shell.querySelector('#dkSidebarToggle')
  if (sbToggle) sbToggle.onclick = () => {
    state.sidebarCollapsed = !state.sidebarCollapsed
    saveState()
    render()
  }
  shell.querySelectorAll('[data-dk-nav]').forEach(btn => {
    btn.onclick = () => {
      if (isTeacher) {
        state._deskTeacherTab = btn.dataset.dkNav
        if (btn.dataset.dkNav === 'classes') dOpenClassId = null
        pushDesktopUrl(btn.dataset.dkNav === 'classes' ? '/teacher' : `/teacher/${btn.dataset.dkNav}`)
      } else {
        state.tab = btn.dataset.dkNav
        activeDetailId = null
        pushDesktopUrl(btn.dataset.dkNav === 'home' ? '/app' : `/app/${btn.dataset.dkNav}`)
      }
      saveState()
      render()
    }
  })
  shell.querySelectorAll('[data-dk-sidecls]').forEach(btn => {
    btn.onclick = () => {
      state._deskTeacherTab = 'classes'
      dOpenClassId = btn.dataset.dkSidecls
      dClassSubTab = 'books'
      saveState()
      pushDesktopUrl('/teacher')
      render()
      deps.refreshTeacherRosters?.(dOpenClassId)
    }
  })
  const addCoBtn = shell.querySelector('#dkAddCoTeachBtn')
  const addCoInp = shell.querySelector('#dkAddCoTeachInp')
  if (addCoInp && addCoBtn) addCoInp.onkeydown = e => { if (e.key === 'Enter') addCoBtn.click() }
  if (addCoBtn && dOpenClassId) addCoBtn.onclick = async () => {
    const em = (addCoInp?.value || '').trim()
    if (await deps.addCoTeacherToClass?.(dOpenClassId, em)) {
      if (addCoInp) addCoInp.value = ''
    }
  }
  shell.querySelectorAll('[data-dk-rmcoteach]').forEach(btn => {
    btn.onclick = () => {
      if (dOpenClassId) deps.removeCoTeacherFromClass?.(dOpenClassId, btn.dataset.dkRmcoteach)
    }
  })
  const dkLogin = shell.querySelector('#dkOpenLoginBtn')
  if (dkLogin) dkLogin.onclick = () => { dEntryMode = 'login'; dForceEntry = true; pushDesktopUrl('/login'); render() }
  shell.querySelector('#dkThemeCycleBtn').onclick = () => {
    const order = ['light', 'dark', 'mesa']
    const cur = state.theme === 'system'
      ? (window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light')
      : (state.theme || 'light')
    const next = order[(order.indexOf(cur) + 1) % order.length]
    state.theme = next
    saveState()
    applyTheme()
    render()
  }
  shell.querySelector('#dkSettingsBtn').onclick = openSettingsSheet
  shell.querySelectorAll('[data-dk-settab]').forEach(btn => {
    btn.onclick = () => { dSettingsTab = btn.dataset.dkSettab; render() }
  })
  const dkSetBack = shell.querySelector('#dkSetBackApp')
  if (dkSetBack) dkSetBack.onclick = () => {
    if (isTeacher) state._deskTeacherTab = 'classes'
    else state.tab = 'home'
    saveState(); render()
  }
  const dkSetEditProf = shell.querySelector('#dkSetEditProfBtn')
  if (dkSetEditProf) dkSetEditProf.onclick = openEditProfileSheet
  const dkSetSync = shell.querySelector('#dkSetSyncBtn')
  if (dkSetSync) dkSetSync.onclick = async () => {
    await deps.DB?.pushUserState?.(state)
    await deps.refreshClassesFromRemote?.()
  }
  const dkSideAcct = shell.querySelector('#dkSideAccountBtn')
  if (dkSideAcct) dkSideAcct.onclick = e => { e.stopPropagation(); openAccountSwitcherPopover(dkSideAcct) }
  const dkSetOut = shell.querySelector('#dkSetSignOutBtn')
  if (dkSetOut) dkSetOut.onclick = async () => {
    await deps.DB?.signOut?.()
    onSignOut()
    showToast('Signed out')
  }
  const dkSavePass = shell.querySelector('#dkSavePassBtn')
  if (dkSavePass) dkSavePass.onclick = async () => {
    const p1 = shell.querySelector('#dkNewPassInp')?.value || ''
    const p2 = shell.querySelector('#dkConfPassInp')?.value || ''
    if (p1.length < 6) return showToast('Password must be at least 6 characters')
    if (p1 !== p2) return showToast('Passwords do not match')
    dkSavePass.disabled = true; dkSavePass.textContent = 'Updating...'
    const res = await deps.DB?.updatePassword?.(p1)
    dkSavePass.disabled = false; dkSavePass.innerHTML = `${ms('key', 'ms-sm')} Update Password`
    if (res?.error) showToast(res.error)
    else {
      if (shell.querySelector('#dkNewPassInp')) shell.querySelector('#dkNewPassInp').value = ''
      if (shell.querySelector('#dkConfPassInp')) shell.querySelector('#dkConfPassInp').value = ''
      showToast('Password updated! Security alert sent to your email')
    }
  }
  const dkAddPk = shell.querySelector('#dkAddPasskeyBtn')
  if (dkAddPk) dkAddPk.onclick = async () => {
    dkAddPk.disabled = true
    const res = await deps.DB?.registerPasskey?.()
    dkAddPk.disabled = false
    if (res?.error) return showToast(res.error)
    dPasskeyState.list = (await deps.DB?.listPasskeys?.()) || []
    render()
    showToast('Passkey added! Security alert sent to your email')
  }
  shell.querySelectorAll('[data-dk-delpk]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await deps.DB?.deletePasskey?.(btn.dataset.dkDelpk)
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      dPasskeyState.list = (await deps.DB?.listPasskeys?.()) || []
      render()
      showToast('Passkey removed')
    }
  })
  if (inSettings && dSettingsTab === 'account' && !dPasskeyState.loaded && deps.DB?.getUser?.() && deps.DB?.listPasskeys) {
    dPasskeyState.loaded = true
    deps.DB.listPasskeys().then(list => {
      dPasskeyState.list = list
      render()
    }).catch(() => {})
  }
  const dkDelAcct = shell.querySelector('#dkDelAcctBtn')
  if (dkDelAcct) dkDelAcct.onclick = async () => {
    const val = (shell.querySelector('#dkDelAcctInp')?.value || '').trim()
    if (val !== 'DELETE') return showToast('Type DELETE to confirm account deletion')
    dkDelAcct.disabled = true; dkDelAcct.textContent = 'Deleting account...'
    await deps.deleteMyAccountFlow?.()
  }
  shell.querySelectorAll('[data-dk-settheme]').forEach(btn => {
    btn.onclick = () => { state.theme = btn.dataset.dkSettheme; saveState(); deps.applyTheme(); render() }
  })
  shell.querySelectorAll('[data-dk-seticon]').forEach(btn => {
    btn.onclick = () => { state.appIcon = btn.dataset.dkSeticon; saveState(); deps.applyAppIcon?.(); render() }
  })
  const dkSetCalib = shell.querySelector('#dkSetCalibBtn')
  if (dkSetCalib) dkSetCalib.onclick = () => deps.openLevelCalibrationModal?.()
  const dkSetMRem = shell.querySelector('#dkSetManageRemBtn')
  if (dkSetMRem) dkSetMRem.onclick = openRemindersModal
  const dkSetEnN = shell.querySelector('#dkSetEnableNotifBtn')
  if (dkSetEnN) dkSetEnN.onclick = async () => { await deps.requestNotifPermission?.(); render() }
  const dkSetSch = shell.querySelector('#dkSetSchoolBtn')
  if (dkSetSch) dkSetSch.onclick = () => openOverlay({ type: 'school' })
  const dkSetRefCls = shell.querySelector('#dkSetRefreshClsBtn')
  if (dkSetRefCls) dkSetRefCls.onclick = () => deps.refreshClassesFromRemote?.()
  const dkSetChkUpd = shell.querySelector('#dkSetCheckUpdBtn')
  if (dkSetChkUpd) dkSetChkUpd.onclick = async () => { await deps.checkForAppUpdate?.(); render() }
  const dkSetAppUpd = shell.querySelector('#dkSetApplyUpdBtn')
  if (dkSetAppUpd) dkSetAppUpd.onclick = () => deps.applyAppUpdate?.()
  const dkSetPriv = shell.querySelector('#dkSetPrivacyBtn')
  if (dkSetPriv) dkSetPriv.onclick = () => openLegal('privacy')
  const dkSetTerms = shell.querySelector('#dkSetTermsBtn')
  if (dkSetTerms) dkSetTerms.onclick = () => openLegal('terms')
  const dkSetVer = shell.querySelector('#dkSetVerRow')
  if (dkSetVer) dkSetVer.onclick = () => {
    dDevTapCount++
    if (dDevTapCount >= 5) {
      dDevTapCount = 0
      deps.unlockDevTools?.()
      showToast('Dev Tools unlocked')
      render()
    }
  }
  const dkHideDev = shell.querySelector('#dkHideDevBtn')
  if (dkHideDev) dkHideDev.onclick = () => { deps.hideDevTools?.(); render() }
  const dkDevRole = shell.querySelector('#dkDevSwitchRoleBtn')
  if (dkDevRole) dkDevRole.onclick = () => deps.switchRoleWithReload?.(isTeacher ? 'student' : 'teacher')
  const dkDevDist = shell.querySelector('#dkDevDistBtn')
  if (dkDevDist) dkDevDist.onclick = () => { state.districtPlan = !state.districtPlan; saveState(); render() }

  // Horizontal scroll arrow bindings (Books & Words rows)
  shell.querySelectorAll('[data-hscroll-prev]').forEach(btn => {
    btn.onclick = () => {
      const row = document.getElementById(btn.dataset.hscrollPrev)
      if (row) row.scrollBy({ left: -320, behavior: 'smooth' })
    }
  })
  shell.querySelectorAll('[data-hscroll-next]').forEach(btn => {
    btn.onclick = () => {
      const row = document.getElementById(btn.dataset.hscrollNext)
      if (row) row.scrollBy({ left: 320, behavior: 'smooth' })
    }
  })

  // Common speak / save / recall / open bindings
  shell.querySelectorAll('[data-dk-speak]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); speakWord(btn.dataset.dkSpeak, btn) }
  })
  const dkSlowBtn = shell.querySelector('#dkSlowAudioBtn')
  if (dkSlowBtn) dkSlowBtn.onclick = () => deps.toggleSlowAudio?.()
  const dkReadBtn = shell.querySelector('#dkReadCardBtn')
  if (dkReadBtn) dkReadBtn.onclick = () => {
    const f = getFeedWords()
    const curW = f.find(w => w.id === activeDetailId) || f[0]
    if (curW) deps.readCardAloud?.(curW, dkReadBtn)
  }
  const dkLockCls = shell.querySelector('#dkToggleLockCls')
  if (dkLockCls && dOpenClassId) dkLockCls.onclick = () => deps.toggleClassJoinLock?.(dOpenClassId)
  const dkSbBtn = shell.querySelector('#dkSmartboardBtn')
  if (dkSbBtn && dOpenClassId) dkSbBtn.onclick = () => {
    const tCls = getTeacherClasses().find(c => c.id === dOpenClassId)
    if (!tCls) return
    const books = getAssignedBooks().filter(b => b.classId === tCls.id || b.subject === tCls.name)
    const sets = (state.customSets || []).filter(s => s.shared && s.classId === tCls.id)
    const words = [
      ...sets.flatMap(s => s.words || []),
      ...state.customWords.filter(w => w.classId === tCls.id || w.source === tCls.name),
      ...books.flatMap(b => b.words || [])
    ]
    deps.openSmartboardWordModal?.(words, 0)
  }
  const dkTrBtn = shell.querySelector('#dkProjectTroubleBtn')
  if (dkTrBtn && dOpenClassId) dkTrBtn.onclick = () => {
    const tCls = getTeacherClasses().find(c => c.id === dOpenClassId)
    if (!tCls) return
    const allW = getAllWords()
    const mRows = (deps.getMasteryRows ? deps.getMasteryRows() : []).filter(r => r && Number(r.attempts || 0) > 0)
    const byWord = new Map()
    for (const r of mRows) {
      const k = String(r.word || '').toLowerCase()
      if (!k) continue
      const cur = byWord.get(k) || { word: r.word, attempts: 0, correct: 0 }
      cur.attempts += Number(r.attempts || 0)
      cur.correct += Number(r.correct || 0)
      byWord.set(k, cur)
    }
    const troubleNames = [...byWord.values()]
      .map(x => ({ ...x, acc: x.correct / Math.max(1, x.attempts) }))
      .filter(x => x.acc < 0.8)
      .sort((a, b) => a.acc - b.acc)
      .slice(0, 3)
      .map(x => x.word.toLowerCase())
    const words = troubleNames.map(n => allW.find(w => (w.word || '').toLowerCase() === n) || { word: n, def: '' })
    deps.openSmartboardWordModal?.(words, 0)
  }
  shell.querySelectorAll('[data-dk-save]').forEach(btn => {
    btn.onclick = () => { toggleSave(btn.dataset.dkSave); render() }
  })
  shell.querySelectorAll('[data-dk-recall]').forEach(btn => {
    btn.onclick = () => openRecallQuiz(btn.dataset.dkRecall)
  })
  shell.querySelectorAll('[data-dk-word]').forEach(btn => {
    btn.onclick = () => { activeDetailId = btn.dataset.dkWord; render() }
  })
  const openEls = [...shell.querySelectorAll('[data-dk-open]')]
  const visibleListIds = [...new Set(openEls.map(x => x.dataset.dkOpen).filter(Boolean))]
  openEls.forEach(el => {
    el.onclick = e => {
      if (e.target.closest('button')) return
      openOverlay({ type: 'detail', wordId: el.dataset.dkOpen, listIds: visibleListIds.length ? visibleListIds : undefined })
    }
  })

  // Student specific bindings
  const dkCls = shell.querySelector('#dkClassSelect')
  if (dkCls) dkCls.onchange = e => { state.activeClass = e.target.value; activeDetailId = null; saveState(); renderAll() }
  const dkRef = shell.querySelector('#dkRefreshBtn')
  if (dkRef) dkRef.onclick = () => { deps.bumpFeedShift(); activeDetailId = null; renderAll(); showToast('Words refreshed') }
  const dkCreateBtn = shell.querySelector('#dkCreateBtn')
  const dkCreateMenu = shell.querySelector('#dkCreateMenu')
  if (dkCreateBtn && dkCreateMenu) {
    dkCreateBtn.onclick = e => {
      e.stopPropagation()
      document.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== dkCreateMenu) x.classList.remove('open') })
      dkCreateMenu.classList.toggle('open')
    }
  }
  const dkCreateWordOpt = shell.querySelector('#dkCreateWordOpt')
  if (dkCreateWordOpt) dkCreateWordOpt.onclick = e => { e.stopPropagation(); dkCreateMenu?.classList.remove('open'); deps.openCreateWordModal?.() }
  const dkCreateSetOpt = shell.querySelector('#dkCreateSetOpt')
  if (dkCreateSetOpt) dkCreateSetOpt.onclick = e => { e.stopPropagation(); dkCreateMenu?.classList.remove('open'); deps.openCreateSetModal?.() }
  const dkRem = shell.querySelector('#dkRemindersBtn')
  if (dkRem) dkRem.onclick = openRemindersModal
  const dkHeroPrac = shell.querySelector('#dkHeroPracticeBtn')
  if (dkHeroPrac) dkHeroPrac.onclick = () => {
    const feed = getFeedWords()
    if (feed.length) openPracticeMenu(feed.map(w => w.id), "Today's Words")
  }
  const dkKbdHelp = shell.querySelector('#dkKbdHelpBtn')
  if (dkKbdHelp) dkKbdHelp.onclick = () => {
    const sh = document.getElementById('sheet')
    const bd = document.getElementById('sheetBackdrop')
    const ct = document.getElementById('sheetContent')
    sh.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
    bd.classList.remove('fullscreen-mode')
    ct.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="serif" style="font-size:22px">Keyboard Shortcuts</div>
        <button class="sheet-icon-btn" id="kbdHelpClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="about-row"><span>Command Palette</span><span class="mono">⌘K / Ctrl+K</span></div>
      <div class="about-row"><span>Next / Previous Word</span><span class="mono">→ / ←</span></div>
      <div class="about-row"><span>Save Current Word</span><span class="mono">S</span></div>
      <div class="about-row"><span>Pronounce / Flip Flashcard</span><span class="mono">Space</span></div>
      <div class="about-row"><span>Grade Flashcard</span><span class="mono">← / →</span></div>
      <div class="about-row"><span>Pick Quiz Answer</span><span class="mono">1 · 2 · 3 · 4</span></div>
    `
    ct.querySelector('#kbdHelpClose').onclick = () => bd.classList.remove('open')
    sh.style.transform = ''
    bd.classList.add('open')
  }
  const dkSavedSortSel = shell.querySelector('#dkSavedSortSel')
  if (dkSavedSortSel) dkSavedSortSel.onchange = e => { dSavedWordSort = e.target.value; render() }
  const dkSavedPracAll = shell.querySelector('#dkSavedPracAll')
  if (dkSavedPracAll) dkSavedPracAll.onclick = () => {
    const ids = state.savedIds.filter(id => getAllWords().some(w => w.id === id))
    if (ids.length) openPracticeMenu(ids, 'All Saved Words')
  }
  const openQuickLookup = () => {
    const sh = document.getElementById('sheet')
    const bd = document.getElementById('sheetBackdrop')
    const ct = document.getElementById('sheetContent')
    sh.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
    bd.classList.remove('fullscreen-mode')
    ct.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">DICTIONARY LOOKUP</div>
          <div class="serif" style="font-size:22px">Look Up &amp; Save Word</div>
        </div>
        <button class="sheet-icon-btn" id="qlClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="app-pos">Type any English word to pull its definition, part of speech, and synonyms straight into your personal set.</div>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="qlWordInp" placeholder="e.g. Ubiquitous" style="flex:1">
        <button class="app-btn p" id="qlSaveBtn" style="flex:none;padding:0 18px">${ms('add', 'ms-sm')} Save</button>
      </div>
    `
    const closeQ = () => bd.classList.remove('open')
    ct.querySelector('#qlClose').onclick = closeQ
    const inp = ct.querySelector('#qlWordInp')
    const btn = ct.querySelector('#qlSaveBtn')
    const run = async () => {
      const raw = (inp.value || '').trim()
      if (!raw || !deps.lookupAndSavePersonalWord) return
      btn.disabled = true
      showToast(`Looking up "${raw}"…`)
      const w = await deps.lookupAndSavePersonalWord(raw)
      btn.disabled = false
      if (w) { closeQ(); renderAll(); showToast(`Saved "${w.word}"`) }
    }
    btn.onclick = run
    inp.onkeydown = e => { if (e.key === 'Enter') run() }
    sh.style.transform = ''
    bd.classList.add('open')
    requestAnimationFrame(() => inp.focus())
  }
  const dkOpenLook = shell.querySelector('#dkOpenLookupModal')
  if (dkOpenLook) dkOpenLook.onclick = openQuickLookup

  const openQuickJoinClass = () => {
    if (state.role === 'teacher') return showToast("Teachers can't join classes as students")
    const sh = document.getElementById('sheet')
    const bd = document.getElementById('sheetBackdrop')
    const ct = document.getElementById('sheetContent')
    sh.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
    bd.classList.remove('fullscreen-mode')
    ct.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">STUDENT CLASSROOM</div>
          <div class="serif" style="font-size:22px">Join a Class</div>
        </div>
        <button class="sheet-icon-btn" id="qjClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="app-pos">Enter the 6-character join code your teacher shared to sync class books, sets, and vocabulary.</div>
      <div style="display:flex;gap:8px">
        <input class="app-input mono" id="qjCodeInp" maxlength="14" placeholder="e.g. ELA94K" style="text-transform:uppercase;flex:1">
        <button class="app-btn p" id="qjJoinBtn" style="flex:none;padding:0 18px">Join</button>
      </div>
    `
    const closeQ = () => bd.classList.remove('open')
    ct.querySelector('#qjClose').onclick = closeQ
    const inp = ct.querySelector('#qjCodeInp')
    const btn = ct.querySelector('#qjJoinBtn')
    const run = async () => {
      const code = (inp.value || '').trim().toUpperCase()
      if (code.length < 4) return showToast('Enter a class join code')
      const alreadyByCode = (state.joinedClasses || []).find(x => String(x.code || '').trim().toUpperCase() === code)
      if (alreadyByCode) return showToast(`You're already in ${alreadyByCode.name || 'this class'}`)
      btn.disabled = true
      const { cls, error } = (await deps.DB?.joinClassByCode?.(code)) || {}
      btn.disabled = false
      if (error || !cls) return showToast(error || 'Class not found')
      if ((state.joinedClassIds || []).includes(cls.id) || (state.joinedClasses || []).some(x => x.id === cls.id)) {
        return showToast(`You're already in ${cls.name || 'this class'}`)
      }
      const incomingBooks = (Array.isArray(cls.books_json) ? cls.books_json : []).map(b => ({ ...b, remoteClassId: cls.id }))
      const incomingWords = (Array.isArray(cls.custom_words_json) ? cls.custom_words_json : []).map(w => ({ ...w, remoteClassId: cls.id }))
      const incomingSets = (Array.isArray(cls.sets_json) ? cls.sets_json : []).map(s => ({ ...s, remoteClassId: cls.id, shared: true }))
      const incomingRoster = (Array.isArray(cls.roster_json) ? cls.roster_json : []).filter(r => r && !r.removed)
      state.joinedClasses = [...(state.joinedClasses || []).filter(x => x.id !== cls.id), {
        id: cls.id, name: cls.name, code: cls.join_code || code,
        color: cls.color || 'terracotta',
        teacherName: cls.teacher_name || incomingBooks[0]?.teacherName || 'Teacher',
        period: cls.period || incomingBooks[0]?.period || '',
        room: cls.room || incomingBooks[0]?.room || '',
        roster: incomingRoster,
        units: Array.isArray(cls.units_json) ? cls.units_json : []
      }]
      if (!Array.isArray(state.joinedClassIds)) state.joinedClassIds = []
      if (!state.joinedClassIds.includes(cls.id)) state.joinedClassIds.push(cls.id)
      if (incomingBooks.length) {
        const existingIds = new Set(getAssignedBooks().map(b => b.id))
        const fresh = incomingBooks.filter(b => !existingIds.has(b.id))
        if (fresh.length) state.assignedBooks = [...fresh, ...getAssignedBooks()]
      }
      if (incomingWords.length) {
        const wIds = new Set(state.customWords.map(w => w.id))
        const freshW = incomingWords.filter(w => !wIds.has(w.id))
        if (freshW.length) state.customWords = [...freshW, ...state.customWords]
      }
      if (incomingSets.length) {
        const otherSets = (state.customSets || []).filter(s => s.remoteClassId !== cls.id)
        state.customSets = [...incomingSets, ...otherSets]
      }
      state.schoolConnected = true
      saveState()
      deps.startRealtimeClassSync?.()
      closeQ()
      renderAll()
      showToast(`Joined ${cls.name}`)
    }
    btn.onclick = run
    inp.onkeydown = e => { if (e.key === 'Enter') run() }
    sh.style.transform = ''
    bd.classList.add('open')
    requestAnimationFrame(() => inp.focus())
  }
  const dkOpenJoin = shell.querySelector('#dkOpenJoinClassModal')
  if (dkOpenJoin) dkOpenJoin.onclick = openQuickJoinClass
  const dkJoinDashed = shell.querySelector('#dkJoinDashedBtn')
  if (dkJoinDashed) dkJoinDashed.onclick = openQuickJoinClass
  const dkAssignQuick = shell.querySelector('#dkTeacherAssignQuickBtn')
  if (dkAssignQuick) dkAssignQuick.onclick = () => { state._deskTeacherTab = 'add'; saveState(); render() }
  const dkDue = shell.querySelector('#dkDueReviewBtn')
  if (dkDue) dkDue.onclick = () => {
    const due = deps.getDueReviewIds ? deps.getDueReviewIds() : []
    if (due.length) openMixedQuiz(due, 'Due for Review', 0, 0)
  }
  const dkLookBtn = shell.querySelector('#dkLookupBtn')
  const dkLookInp = shell.querySelector('#dkLookupInp')
  const runDeskLookup = async () => {
    const raw = (dkLookInp?.value || '').trim()
    if (!raw || !deps.lookupAndSavePersonalWord) return
    if (dkLookBtn) dkLookBtn.disabled = true
    showToast(`Looking up "${raw}"…`)
    const w = await deps.lookupAndSavePersonalWord(raw)
    if (dkLookBtn) dkLookBtn.disabled = false
    if (w) {
      if (dkLookInp) dkLookInp.value = ''
      renderAll()
      showToast(`Saved "${w.word}"`)
    }
  }
  if (dkLookBtn) dkLookBtn.onclick = runDeskLookup
  if (dkLookInp) dkLookInp.onkeydown = e => { if (e.key === 'Enter') runDeskLookup() }
  const dkMRem = shell.querySelector('#dkManageRemInline')
  if (dkMRem) dkMRem.onclick = openRemindersModal
  const dkPRem = shell.querySelector('#dkProfRemBtn')
  if (dkPRem) dkPRem.onclick = openRemindersModal
  shell.querySelectorAll('[data-dk-remtog]').forEach(btn => {
    btn.onclick = () => {
      const r = state.reminders.find(x => x.id === btn.dataset.dkRemtog)
      if (r) { r.enabled = !r.enabled; saveState(); render() }
    }
  })
  shell.querySelectorAll('[data-dk-wsort]').forEach(btn => {
    btn.onclick = () => { dSavedWordSort = btn.dataset.dkWsort; render() }
  })
  shell.querySelectorAll('[data-dk-csort]').forEach(btn => {
    btn.onclick = () => { dSavedCollSort = btn.dataset.dkCsort; render() }
  })
  shell.querySelectorAll('[data-dk-mfilt]').forEach(btn => {
    btn.onclick = () => { dSavedMasteryFilter = btn.dataset.dkMfilt; render() }
  })
  const dkRefCls = shell.querySelector('#dkRefreshClsBtn')
  if (dkRefCls) dkRefCls.onclick = () => deps.refreshClassesFromRemote?.()
  shell.querySelectorAll('[data-dk-acceptinv]').forEach(btn => {
    btn.onclick = () => deps.acceptClassInvite?.(btn.dataset.dkAcceptinv)
  })
  shell.querySelectorAll('[data-dk-declineinv]').forEach(btn => {
    btn.onclick = () => deps.declineClassInvite?.(btn.dataset.dkDeclineinv)
  })
  const dkHeroNote = shell.querySelector('#dkHeroNoteInp')
  if (dkHeroNote) dkHeroNote.oninput = e => deps.setWordNote?.(dkHeroNote.dataset.noteWid, e.target.value)
  const dkPauseBtn = shell.querySelector('#dkStreakPauseBtn')
  if (dkPauseBtn) dkPauseBtn.onclick = () => deps.openStreakPauseModal?.()
  const dkProfCal = shell.querySelector('#dkProfCalibBtn')
  if (dkProfCal) dkProfCal.onclick = () => deps.openLevelCalibrationModal?.()
  const dkJoinInp = shell.querySelector('#dkJoinCodeInp')
  if (dkJoinInp) dkJoinInp.onkeydown = e => { if (e.key === 'Enter') shell.querySelector('#dkJoinCodeBtn')?.click() }
  shell.querySelectorAll('[data-dk-profint]').forEach(btn => {
    btn.onclick = () => { deps.toggleInterest(btn.dataset.dkProfint); render() }
  })
  const dkJoinBtn = shell.querySelector('#dkJoinCodeBtn')
  if (dkJoinBtn) dkJoinBtn.onclick = async () => {
    if (state.role === 'teacher') return showToast("Teachers can't join classes as students")
    const code = (shell.querySelector('#dkJoinCodeInp')?.value || '').trim().toUpperCase()
    if (code.length < 4) return showToast('Enter a class join code')
    const alreadyByCode = (state.joinedClasses || []).find(x => String(x.code || '').trim().toUpperCase() === code)
    if (alreadyByCode) return showToast(`You're already in ${alreadyByCode.name || 'this class'}`)
    dkJoinBtn.disabled = true
    const { cls, error } = (await deps.DB?.joinClassByCode?.(code)) || {}
    dkJoinBtn.disabled = false
    if (error || !cls) return showToast(error || 'Class not found')
    if ((state.joinedClassIds || []).includes(cls.id) || (state.joinedClasses || []).some(x => x.id === cls.id)) {
      return showToast(`You're already in ${cls.name || 'this class'}`)
    }
    const incomingBooks = (Array.isArray(cls.books_json) ? cls.books_json : []).map(b => ({ ...b, remoteClassId: cls.id }))
    const incomingWords = (Array.isArray(cls.custom_words_json) ? cls.custom_words_json : []).map(w => ({ ...w, remoteClassId: cls.id }))
    const incomingSets = (Array.isArray(cls.sets_json) ? cls.sets_json : []).map(s => ({ ...s, remoteClassId: cls.id, shared: true }))
    const incomingRoster = (Array.isArray(cls.roster_json) ? cls.roster_json : []).filter(r => r && !r.removed)
    state.joinedClasses = [...(state.joinedClasses || []).filter(x => x.id !== cls.id), {
      id: cls.id, name: cls.name, code: cls.join_code || code,
      color: cls.color || 'terracotta',
      teacherName: cls.teacher_name || incomingBooks[0]?.teacherName || 'Teacher',
      period: cls.period || incomingBooks[0]?.period || '',
      room: cls.room || incomingBooks[0]?.room || '',
      roster: incomingRoster
    }]
    if (!Array.isArray(state.joinedClassIds)) state.joinedClassIds = []
    if (!state.joinedClassIds.includes(cls.id)) state.joinedClassIds.push(cls.id)
    if (incomingBooks.length) {
      const existingIds = new Set(getAssignedBooks().map(b => b.id))
      const fresh = incomingBooks.filter(b => !existingIds.has(b.id))
      if (fresh.length) state.assignedBooks = [...fresh, ...getAssignedBooks()]
    }
    if (incomingWords.length) {
      const wIds = new Set(state.customWords.map(w => w.id))
      const freshW = incomingWords.filter(w => !wIds.has(w.id))
      if (freshW.length) state.customWords = [...freshW, ...state.customWords]
    }
    if (incomingSets.length) {
      const otherSets = (state.customSets || []).filter(s => s.remoteClassId !== cls.id)
      state.customSets = [...incomingSets, ...otherSets]
    }
    state.schoolConnected = true
    saveState()
    deps.startRealtimeClassSync?.()
    renderAll()
    showToast(`Joined ${cls.name}`)
  }
  shell.querySelectorAll('[data-dk-openscls]').forEach(el => {
    el.onclick = e => {
      if (e.target.closest('.cls-dots-wrap')) return
      dOpenStuClassId = el.dataset.dkOpenscls
      render()
    }
  })
  shell.querySelectorAll('[data-dk-clsmenu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-dk-clsmenu="${btn.dataset.dkClsmenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-dk-leavescls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const cid = btn.dataset.dkLeavescls
      if (dOpenStuClassId === cid) dOpenStuClassId = null
      deps.leaveStudentClassById?.(cid)
    }
  })
  const dkStuBack = shell.querySelector('#dkStuBackClasses')
  if (dkStuBack) dkStuBack.onclick = () => { dOpenStuClassId = null; dStuClassSubTab = 'sets'; render() }
  const dkStuInfoBtn = shell.querySelector('#dkStuClsInfoBtn')
  if (dkStuInfoBtn) dkStuInfoBtn.onclick = () => {
    const cls = (deps.getStudentClasses ? deps.getStudentClasses() : []).find(c => c.id === dOpenStuClassId)
    if (!cls) return
    const sh = document.getElementById('sheet')
    const bd = document.getElementById('sheetBackdrop')
    const ct = document.getElementById('sheetContent')
    sh.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
    bd.classList.remove('fullscreen-mode')
    ct.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">CLASS INFORMATION</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(cls.name)}</div>
        </div>
        <button class="sheet-icon-btn" id="clsInfoClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:2px">
        <div class="prof-info-row"><span class="k">${ms('person', 'ms-xs')} Teacher</span><span class="v">${escapeHtml(cls.teacherName || 'Teacher')}</span></div>
        ${cls.subject ? `<div class="prof-info-row"><span class="k">${ms('auto_stories', 'ms-xs')} Subject</span><span class="v">${escapeHtml(cls.subject)}</span></div>` : ''}
        ${cls.period ? `<div class="prof-info-row"><span class="k">${ms('schedule', 'ms-xs')} Period</span><span class="v">${escapeHtml(cls.period)}</span></div>` : ''}
        ${cls.room ? `<div class="prof-info-row"><span class="k">${ms('meeting_room', 'ms-xs')} Room</span><span class="v">${escapeHtml(cls.room)}</span></div>` : ''}
        ${state.profile.school ? `<div class="prof-info-row"><span class="k">${ms('account_balance', 'ms-xs')} School</span><span class="v">${escapeHtml(state.profile.school)}</span></div>` : ''}
        <div class="prof-info-row"><span class="k">${ms('library_books', 'ms-xs')} Study Sets</span><span class="v">${(cls.sets || []).length}</span></div>
        <div class="prof-info-row"><span class="k">${ms('menu_book', 'ms-xs')} Books</span><span class="v">${(cls.books || []).length}</span></div>
        <div class="prof-info-row"><span class="k">${ms('spellcheck', 'ms-xs')} Class Words</span><span class="v">${(cls.recentWords || []).length}</span></div>
        <div class="prof-info-row"><span class="k">${ms('groups', 'ms-xs')} Classmates</span><span class="v">${(cls.roster || []).length}</span></div>
      </div>
      <div class="app-btns" style="margin-top:4px">
        <button type="button" class="app-btn" id="clsInfoPeopleBtn">${ms('groups', 'ms-sm')} View People</button>
        <button type="button" class="app-btn p" id="clsInfoDoneBtn">Done</button>
      </div>
    `
    const closeInfo = () => bd.classList.remove('open')
    ct.querySelector('#clsInfoClose').onclick = closeInfo
    ct.querySelector('#clsInfoDoneBtn').onclick = closeInfo
    ct.querySelector('#clsInfoPeopleBtn').onclick = () => {
      closeInfo()
      dStuClassSubTab = 'people'
      render()
    }
    sh.style.transform = ''
    bd.classList.add('open')
  }
  // Clamp class card word pills & collapsed 24-book library cleanly to at most 2 rows (stop before a 3rd row forms)
  requestAnimationFrame(() => {
    shell.querySelectorAll('.cls-card-words, .cls-lib-clamp').forEach(box => {
      const items = [...box.children]
      if (!items.length) return
      const rowTops = []
      for (const el of items) {
        const top = el.offsetTop
        if (!rowTops.some(t => Math.abs(t - top) <= 4)) {
          if (rowTops.length >= 2) {
            el.remove()
            continue
          }
          rowTops.push(top)
        }
      }
    })
    // Clamp Recently Mastered chips so they never stretch the container vertically past the Study Activity card
    const actCard = shell.querySelector('#dkActivityCard')
    const mastCard = shell.querySelector('#dkMasteredCard')
    const mastStrip = mastCard?.querySelector('.dk-mastered-strip')
    if (actCard && mastCard && mastStrip) {
      const maxH = Math.max(180, actCard.offsetHeight)
      while (mastStrip.children.length > 1 && mastCard.offsetHeight > maxH + 2) {
        mastStrip.lastElementChild.remove()
      }
    }
  })
  shell.querySelectorAll('[data-dk-stuclstab]').forEach(btn => {
    btn.onclick = () => { dStuClassSubTab = btn.dataset.dkStuclstab; render() }
  })
  shell.querySelectorAll('[data-dk-stuunit]').forEach(btn => {
    btn.onclick = () => { dStuUnitTab = btn.dataset.dkStuunit; render() }
  })
  shell.querySelectorAll('[data-dk-tunit]').forEach(btn => {
    btn.onclick = () => { dTeacherUnitTab = btn.dataset.dkTunit; render() }
  })
  const dkAddUnit = shell.querySelector('#dkAddUnitBtn')
  const dkNewUnitInp = shell.querySelector('#dkNewUnitInp')
  const runAddUnit = () => {
    const nm = (dkNewUnitInp?.value || '').trim()
    if (!nm || !dOpenClassId) return
    deps.addClassUnit?.(dOpenClassId, nm)
  }
  if (dkAddUnit) dkAddUnit.onclick = runAddUnit
  if (dkNewUnitInp) dkNewUnitInp.onkeydown = e => { if (e.key === 'Enter') runAddUnit() }
  shell.querySelectorAll('[data-dk-unitmenu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-dk-unitmenu="${btn.dataset.dkUnitmenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-dk-togunit]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.toggleClassUnitActive?.(dOpenClassId, btn.dataset.dkTogunit)
    }
  })
  shell.querySelectorAll('[data-dk-delunit]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.deleteClassUnit?.(dOpenClassId, btn.dataset.dkDelunit)
    }
  })
  const dkTransferGen = shell.querySelector('#dkTransferGenSel')
  if (dkTransferGen) dkTransferGen.onchange = e => {
    if (e.target.value && dOpenClassId) deps.transferGeneralToUnit?.(dOpenClassId, e.target.value)
  }
  const dkRefRoster = shell.querySelector('#dkRefRosterBtn')
  if (dkRefRoster) dkRefRoster.onclick = () => deps.refreshTeacherRosters?.(dOpenClassId)
  shell.querySelectorAll('[data-dk-itemunit]').forEach(sel => {
    sel.onchange = e => {
      const [type, itemId] = String(sel.dataset.dkItemunit || '').split(':')
      deps.assignItemUnit?.(type, itemId, e.target.value, dOpenClassId)
    }
  })
  const dkClsSideFc = shell.querySelector('[data-dk-cls-sidefc]')
  if (dkClsSideFc) dkClsSideFc.onclick = () => shell.querySelector('#dkCurrFc')?.click()
  const dkClsSideQz = shell.querySelector('[data-dk-cls-sideqz]')
  if (dkClsSideQz) dkClsSideQz.onclick = () => shell.querySelector('#dkCurrQz')?.click()
  const dkClsCreateSetP = shell.querySelector('#dkClsCreatePersonalSet')
  if (dkClsCreateSetP) dkClsCreateSetP.onclick = () => deps.openCreateSetModal?.()
  const dkClsBrowseLib = shell.querySelector('#dkClsBrowseLib')
  if (dkClsBrowseLib) dkClsBrowseLib.onclick = () => { dOpenStuClassId = null; dLibExpanded = true; render() }
  const dkClsPracSaved = shell.querySelector('#dkClsPracSaved')
  if (dkClsPracSaved) dkClsPracSaved.onclick = () => {
    const ids = state.savedIds.length ? [...state.savedIds] : getFeedWords().slice(0, 8).map(w => w.id)
    if (ids.length) openFlashcards(ids, 'Saved Words', 0, 0)
  }
  const dkToggleLib = shell.querySelector('#dkToggleLibBtn')
  if (dkToggleLib) dkToggleLib.onclick = () => { dLibExpanded = !dLibExpanded; render() }
  shell.querySelectorAll('[data-dk-libbook]').forEach(btn => {
    btn.onclick = async () => {
      const book = (BOOKS?.PUBLIC_DOMAIN_PACK || []).find(b => b.id === btn.dataset.dkLibbook)
      if (!book) return
      const sheet = document.getElementById('sheet')
      const content = document.getElementById('sheetContent')
      const bd = document.getElementById('sheetBackdrop')
      if (!sheet || !content || !bd) return
      sheet.classList.remove('tall', 'full', 'fullscreen')
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            <img src="${escapeHtml(book.cover)}" style="width:42px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--line)" alt="">
            <div style="min-width:0">
              <div class="app-eyebrow">${escapeHtml(book.subject || 'CLASSIC')} · PUBLIC DOMAIN</div>
              <div class="serif" style="font-size:22px;line-height:1.15">${escapeHtml(book.title)}</div>
              <div class="app-pos">${escapeHtml(book.author)}</div>
            </div>
          </div>
          <button class="sheet-icon-btn" id="libPrevClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div id="libPrevBody" class="app-pos" style="padding:18px 0;text-align:center">Loading vocabulary from Chapter 1...</div>
      `
      sheet.style.transform = ''
      bd.classList.add('open')
      content.querySelector('#libPrevClose').onclick = () => bd.classList.remove('open')
      try {
        const chapters = await BOOKS.loadBookChapters(book.id)
        const ch = chapters[0]
        const words = ch ? await BOOKS.generateVocabFromText(ch.text, { bookTitle: book.title, chapterLabel: ch.label, limit: 6 }) : []
        const body = content.querySelector('#libPrevBody')
        if (!body) return
        if (!words.length) {
          body.textContent = 'Could not load preview words for this book.'
          return
        }
        body.style.textAlign = 'left'
        body.style.padding = '0'
        body.innerHTML = `
          <div class="app-pos" style="margin-bottom:8px">Sample vocabulary from ${escapeHtml(ch.label)} (${words.length} words)</div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:min(48dvh, 380px);overflow-y:auto">
            ${words.map((w, idx) => `
              <div style="padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid var(--line);display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div><b class="serif" style="font-size:16px">${escapeHtml(w.word)}</b> <span class="app-pos">${escapeHtml(w.pos || '')}</span></div>
                  <div style="display:flex;gap:6px;align-items:center">
                    <button class="speak-btn" data-lib-spk="${escapeHtml(w.word)}" style="width:28px;height:28px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                    <button class="chip-btn" data-lib-save="${idx}">${ms('bookmark', 'ms-xs')} Save</button>
                  </div>
                </div>
                <div style="font-size:13px;line-height:1.4">${escapeHtml(w.def || '')}</div>
              </div>
            `).join('')}
          </div>
        `
        body.querySelectorAll('[data-lib-spk]').forEach(sb => {
          sb.onclick = () => speakWord(sb.dataset.libSpk, sb)
        })
        body.querySelectorAll('[data-lib-save]').forEach(sb => {
          sb.onclick = () => {
            const w = words[Number(sb.dataset.libSave)]
            if (!w) return
            if (!state.personalWords) state.personalWords = []
            if (!state.personalWords.some(x => x.id === w.id)) state.personalWords.unshift(w)
            if (!state.savedIds.includes(w.id)) state.savedIds.unshift(w.id)
            saveState()
            sb.textContent = 'Saved'
            sb.disabled = true
            renderAll()
            showToast(`Saved "${w.word}" from ${book.title}`)
          }
        })
      } catch {
        const body = content.querySelector('#libPrevBody')
        if (body) body.textContent = 'Could not load preview words.'
      }
    }
  })
  const runProfQuiz = () => {
    const ids = state.savedIds.length ? [...state.savedIds].slice(0, 12) : getFeedWords().slice(0, 12).map(w => w.id)
    if (ids.length) openMixedQuiz(ids, 'Quick Quiz', 0, 0)
  }
  const dkProfQz = shell.querySelector('#dkProfQuizBtn')
  if (dkProfQz) dkProfQz.onclick = runProfQuiz
  const dkProfStartQz = shell.querySelector('#dkProfStartQuiz')
  if (dkProfStartQz) dkProfStartQz.onclick = runProfQuiz
  shell.querySelectorAll('[data-dk-setfc]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkSetfc)
      if (s) openFlashcards((s.words || []).map(x => x.id), s.name, 0, 0)
    }
  })
  shell.querySelectorAll('[data-dk-setqz]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkSetqz)
      if (s) openMixedQuiz((s.words || []).map(x => x.id), s.name, 0, 0)
    }
  })
  shell.querySelectorAll('[data-dk-bkfc]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkBkfc)
      if (b) openFlashcards((b.words || []).map(x => x.id), b.title, 0, 0)
    }
  })
  shell.querySelectorAll('[data-dk-bkqz]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkBkqz)
      if (b) openMixedQuiz((b.words || []).map(x => x.id), b.title, 0, 0)
    }
  })
  const dkCurrChgSch = shell.querySelector('#dkCurrChangeSchool')
  if (dkCurrChgSch) dkCurrChgSch.onclick = () => openOverlay({ type: 'school' })
  const dkFeedFc = shell.querySelector('#dkFeedFcBtn')
  if (dkFeedFc) dkFeedFc.onclick = () => {
    const ids = getFeedWords().slice(0, 12).map(w => w.id)
    if (ids.length) openFlashcards(ids, "Today's Words", 0, 0)
  }
  const dkFeedQz = shell.querySelector('#dkFeedQzBtn')
  if (dkFeedQz) dkFeedQz.onclick = () => {
    const ids = getFeedWords().slice(0, 12).map(w => w.id)
    if (ids.length) openMixedQuiz(ids, "Today's Words", 0, 0)
  }
  const dkNext = shell.querySelector('#dkNextWordBtn')
  if (dkNext) dkNext.onclick = () => {
    const feed = getFeedWords()
    if (!feed.length) return
    const curIdx = feed.findIndex(w => w.id === activeDetailId)
    const nextIdx = curIdx >= 0 ? (curIdx + 1) % feed.length : (feed.length > 1 ? 1 : 0)
    activeDetailId = feed[nextIdx].id
    render()
  }
  const dkSS = shell.querySelector('#dkSavedSearch')
  if (dkSS) dkSS.oninput = e => {
    dSavedSearch = e.target.value; render()
    const n = document.getElementById('dkSavedSearch')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const dkSFc = shell.querySelector('#dkSavedFc')
  if (dkSFc) dkSFc.onclick = () => openFlashcards([...state.savedIds], 'Saved Words', 0, 0)
  const dkSQz = shell.querySelector('#dkSavedQz')
  if (dkSQz) dkSQz.onclick = () => openMixedQuiz([...state.savedIds], 'Saved Words', 0, 0)
  shell.querySelectorAll('[data-dk-opencoll]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); dOpenSavedColl = el.dataset.dkOpencoll; render() }
  })
  const dkBackColl = shell.querySelector('#dkSavedBackColls')
  if (dkBackColl) dkBackColl.onclick = () => { dOpenSavedColl = null; render() }
  const dkOpenPrint = shell.querySelector('#dkOpenCollPrint')
  if (dkOpenPrint && dOpenSavedColl) dkOpenPrint.onclick = () => {
    const words = state.savedIds.map(id => getAllWords().find(x => x.id === id)).filter(w => w && getCollectionName(w) === dOpenSavedColl)
    deps.printVocabQuiz?.(dOpenSavedColl, words)
  }
  shell.querySelectorAll('[data-dk-editset]').forEach(btn => {
    btn.onclick = () => deps.openCreateSetModal?.('', btn.dataset.dkEditset)
  })
  shell.querySelectorAll('[data-dk-printset]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkPrintset)
      if (s) deps.printVocabQuiz?.(s.name, s.words || [])
    }
  })
  shell.querySelectorAll('[data-dk-printbook]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkPrintbook)
      if (b) deps.printVocabQuiz?.(b.title, b.words || [])
    }
  })
  const dkTroubleBtn = shell.querySelector('#dkAssignTroubleBtn')
  if (dkTroubleBtn && dOpenClassId) dkTroubleBtn.onclick = () => {
    const cls = getTeacherClasses().find(c => c.id === dOpenClassId)
    const rows = (deps.getMasteryRows?.() || []).filter(r => r.missPct > 0).sort((a, b) => b.missPct - a.missPct).slice(0, 5)
    if (!cls || !rows.length) return
    const allW = getAllWords()
    const picked = rows.map(r => allW.find(w => w.word.toLowerCase() === String(r.word || '').toLowerCase())).filter(Boolean)
    if (!picked.length) return showToast('Could not match trouble words')
    const now = Date.now()
    const setObj = {
      id: 'cset-' + now + '-rev',
      name: `${cls.name} Review Set`,
      description: `Targeted review for most-missed words`,
      words: picked.map(w => ({ ...w, classId: cls.id })),
      classId: cls.id,
      shared: true,
      createdAt: now
    }
    state.customSets = [setObj, ...(state.customSets || [])]
    saveState()
    deps.syncPublishedTeacherClasses?.([cls])
    dClassSubTab = 'books'
    renderAll()
    showToast(`Shared "${setObj.name}" (${picked.length} words) with ${cls.name}`)
  }
  const dkOpenFc = shell.querySelector('#dkOpenCollFc')
  if (dkOpenFc && dOpenSavedColl) dkOpenFc.onclick = () => {
    const ids = state.savedIds.filter(id => { const w = getAllWords().find(x => x.id === id); return w && getCollectionName(w) === dOpenSavedColl })
    if (ids.length) openFlashcards(ids, dOpenSavedColl, 0, 0)
  }
  const dkOpenQz = shell.querySelector('#dkOpenCollQz')
  if (dkOpenQz && dOpenSavedColl) dkOpenQz.onclick = () => {
    const ids = state.savedIds.filter(id => { const w = getAllWords().find(x => x.id === id); return w && getCollectionName(w) === dOpenSavedColl })
    if (ids.length) openMixedQuiz(ids, dOpenSavedColl, 0, 0)
  }
  shell.querySelectorAll('[data-dk-unsave]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      toggleSave(btn.dataset.dkUnsave)
      render()
      showToast('Removed from Saved')
    }
  })
  shell.querySelectorAll('[data-dk-prac]').forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.dkPrac
      const ids = state.savedIds.filter(id => {
        const w = getAllWords().find(x => x.id === id)
        return w && getCollectionName(w) === name
      })
      if (ids.length) openPracticeMenu(ids, name)
    }
  })
  const dkCurrCls = shell.querySelector('#dkCurrClsSel')
  if (dkCurrCls) dkCurrCls.onchange = e => { state._deskCurrClass = e.target.value; render() }
  const dkCurrBk = shell.querySelector('#dkCurrBookSel')
  if (dkCurrBk) dkCurrBk.onchange = e => { state.activeBookId = e.target.value; saveState(); render() }
  const dkCurrFc = shell.querySelector('#dkCurrFc')
  if (dkCurrFc) dkCurrFc.onclick = () => {
    const stuCls = (deps.getStudentClasses?.() || []).find(c => c.id === dOpenStuClassId)
    if (stuCls?.recentWords?.length) openFlashcards(stuCls.recentWords.map(x => x.id), stuCls.name, 0, 0)
  }
  const dkCurrQz = shell.querySelector('#dkCurrQz')
  if (dkCurrQz) dkCurrQz.onclick = () => {
    const stuCls = (deps.getStudentClasses?.() || []).find(c => c.id === dOpenStuClassId)
    if (stuCls?.recentWords?.length) openMixedQuiz(stuCls.recentWords.map(x => x.id), stuCls.name, 0, 0)
  }
  const dkFindSch = shell.querySelector('#dkFindSchoolBtn')
  if (dkFindSch) dkFindSch.onclick = () => openOverlay({ type: 'school' })
  const dkEditP = shell.querySelector('#dkEditProfBtn')
  if (dkEditP) dkEditP.onclick = openEditProfileSheet
  shell.querySelectorAll('[data-dk-pbook]').forEach(btn => {
    btn.onclick = () => { state.activeBookId = btn.dataset.dkPbook; state.tab = 'curriculum'; saveState(); render() }
  })

  // Teacher specific bindings
  const dkAddCls = shell.querySelector('#dkAddClsBtn')
  if (dkAddCls) dkAddCls.onclick = () => deps.openAddClassWizard?.()
  const dkGcImp = shell.querySelector('#dkGcImportBtn')
  if (dkGcImp) dkGcImp.onclick = () => deps.openGoogleClassroomImportModal?.()
  const dkGcResync = shell.querySelector('#dkGcResyncBtn')
  if (dkGcResync) dkGcResync.onclick = () => deps.resyncGoogleClassroomRoster?.(dOpenClassId)
  const dkGcPass = shell.querySelector('#dkGcPassbackBtn')
  if (dkGcPass) dkGcPass.onclick = () => deps.passbackClassGradesToGoogleClassroom?.(dOpenClassId)
  shell.querySelectorAll('[data-dk-opensync]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); deps.openClassSyncSheet?.(btn.dataset.dkOpensync) }
  })
  shell.querySelectorAll('[data-dk-delcls]').forEach(btn => {
    btn.onclick = () => {
      const delId = btn.dataset.dkDelcls
      if (dOpenClassId === delId) dOpenClassId = null
      deps.deleteTeacherClassById?.(delId)
    }
  })
  const dkAddStu = shell.querySelector('#dkAddStuBtn')
  if (dkAddStu) dkAddStu.onclick = () => {
    const email = (shell.querySelector('#dkAddStuEmail')?.value || '').trim()
    const name = (shell.querySelector('#dkAddStuName')?.value || '').trim()
    if (email) clearFormDrafts(['dkAddStuEmail', 'dkAddStuName'])
    deps.addStudentToClassByEmail?.(dOpenClassId, email, name)
  }
  const dkStuGcSync = shell.querySelector('#dkStuGcSyncBtn')
  if (dkStuGcSync) dkStuGcSync.onclick = () => deps.resyncGoogleClassroomRoster?.(dOpenClassId)
  shell.querySelectorAll('[data-dk-rmstu]').forEach(btn => {
    btn.onclick = () => deps.removeStudentFromClass?.(dOpenClassId, btn.dataset.dkRmstu)
  })
  const dkRM = shell.querySelector('#dkRefMasteryBtn')
  if (dkRM) dkRM.onclick = () => deps.refreshTeacherMastery?.()
  const dkExpCsv = shell.querySelector('#dkExportCsvBtn')
  if (dkExpCsv) dkExpCsv.onclick = () => {
    const openCls = dOpenClassId ? getTeacherClasses().find(c => c.id === dOpenClassId) : null
    deps.exportMasteryCsv?.(deps.getMasteryRows?.() || [], openCls ? openCls.name : 'vocabulum-class-mastery')
  }
  shell.querySelectorAll('[data-dk-opencls]').forEach(el => {
    el.onclick = e => {
      if (e.target.closest('.cls-dots-wrap')) return
      dOpenClassId = el.dataset.dkOpencls; dClassSubTab = 'books'; render()
      deps.refreshTeacherRosters?.(dOpenClassId)
    }
  })
  shell.querySelectorAll('[data-dk-tclsmenu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-dk-tclsmenu="${btn.dataset.dkTclsmenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-dk-editcls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.openEditClassModal?.(btn.dataset.dkEditcls)
    }
  })
  const dkBackCls = shell.querySelector('#dkBackClasses')
  if (dkBackCls) dkBackCls.onclick = () => { dOpenClassId = null; render() }
  const csvCell = v => {
    const s = String(v ?? '')
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const downloadSetCsv = (name, words) => {
    const rows = [['word', 'pos', 'definition', 'example']]
    for (const w of (words || [])) {
      rows.push([w.word || '', w.pos || '', w.def || '', w.quote || ''])
    }
    const csv = rows.map(r => r.map(csvCell).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const slug = (name || 'vocabulary-set').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vocabulary-set'
    a.href = url
    a.download = `${slug}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const parseCsvRows = raw => {
    const rows = []
    let row = [], cell = '', inQ = false
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i]
      if (inQ) {
        if (ch === '"') {
          if (raw[i + 1] === '"') { cell += '"'; i++ }
          else inQ = false
        } else {
          cell += ch
        }
      } else if (ch === '"') {
        inQ = true
      } else if (ch === ',') {
        row.push(cell); cell = ''
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && raw[i + 1] === '\n') i++
        row.push(cell); cell = ''
        if (row.some(c => c.trim() !== '')) rows.push(row)
        row = []
      } else {
        cell += ch
      }
    }
    row.push(cell)
    if (row.some(c => c.trim() !== '')) rows.push(row)
    return rows
  }
  shell.querySelectorAll('[data-dk-exportset]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkExportset)
      if (!s) return
      downloadSetCsv(s.name, s.words || [])
      showToast(`Exported ${s.name}.csv`)
    }
  })
  const freshCreateSet = (clsId = '', unitId = '', returnTab = 'add') => {
    const tList = getTeacherClasses()
    return {
      name: '',
      description: '',
      classId: clsId || dTargetClassId || tList[0]?.id || '',
      unitId: unitId && unitId !== 'all' ? unitId : '',
      dueDate: '',
      tab: 'list',
      wordInp: '',
      posSel: '',
      posOther: '',
      defInp: '',
      quoteInp: '',
      pasteInp: '',
      csvInp: '',
      existingQ: '',
      bookQ: '',
      bookExt: [],
      bookBusy: false,
      bookSel: null,
      bookChs: [],
      bookChIdx: 0,
      bookLimit: 10,
      editingIdx: -1,
      busy: false,
      words: [],
      returnTab
    }
  }
  const openDesktopCreateSet = (clsId = '', unitId = '', returnTab = 'add') => {
    const hasDraft = Boolean(
      (dCreateSet.name || '').trim() ||
      (dCreateSet.words || []).length ||
      (dCreateSet.pasteInp || '').trim() ||
      (dCreateSet.csvInp || '').trim() ||
      (dCreateSet.wordInp || '').trim() ||
      (dCreateSet.description || '').trim()
    )
    if (!hasDraft) {
      dCreateSet = freshCreateSet(clsId, unitId, returnTab)
    } else {
      if (clsId && !dCreateSet.classId) dCreateSet.classId = clsId
      if (unitId && unitId !== 'all' && !dCreateSet.unitId) dCreateSet.unitId = unitId
      dCreateSet.returnTab = returnTab
    }
    dCreateBookMode = false
    dSelectedBook = null
    dCreateSetMode = true
    state._deskTeacherTab = 'add'
    saveState()
    render()
  }
  const dkClsCreateSet = shell.querySelector('#dkClsCreateSet')
  if (dkClsCreateSet) dkClsCreateSet.onclick = () => openDesktopCreateSet(dOpenClassId || '', dTeacherUnitTab || '', 'classes')
  const dkOpenCreateSetBtn = shell.querySelector('#dkOpenCreateSet')
  if (dkOpenCreateSetBtn) dkOpenCreateSetBtn.onclick = () => openDesktopCreateSet(dTargetClassId || '', '', 'add')
  const dkCancelCs = shell.querySelector('#dkCancelCreateSet')
  if (dkCancelCs) dkCancelCs.onclick = () => {
    dCreateSetMode = false
    if (dCreateSet.returnTab === 'classes') state._deskTeacherTab = 'classes'
    render()
  }
  const dkCsExportBtn = shell.querySelector('#dkCsExportCsvBtn')
  if (dkCsExportBtn) dkCsExportBtn.onclick = () => {
    if (!dCreateSet.words.length) return
    const nm = dCreateSet.name.trim() || 'vocabulary-set'
    downloadSetCsv(nm, dCreateSet.words)
    showToast(`Exported ${nm}.csv`)
  }
  const dkCsName = shell.querySelector('#dkCsName')
  if (dkCsName) dkCsName.oninput = e => {
    dCreateSet.name = e.target.value
    const btn = shell.querySelector('#dkSaveCreateSet')
    if (btn) btn.disabled = dCreateSet.busy || !dCreateSet.name.trim() || !dCreateSet.words.length
    saveDesktopDrafts()
  }
  const dkCsClsSel = shell.querySelector('#dkCsClassSel')
  if (dkCsClsSel) dkCsClsSel.onchange = e => { dCreateSet.classId = e.target.value; dCreateSet.unitId = ''; render() }
  const dkCsUnitSel = shell.querySelector('#dkCsUnitSel')
  if (dkCsUnitSel) dkCsUnitSel.onchange = e => { dCreateSet.unitId = e.target.value; saveDesktopDrafts() }
  const dkCsDue = shell.querySelector('#dkCsDue')
  if (dkCsDue) dkCsDue.onchange = e => { dCreateSet.dueDate = e.target.value; saveDesktopDrafts() }
  const dkCsDesc = shell.querySelector('#dkCsDesc')
  if (dkCsDesc) dkCsDesc.oninput = e => { dCreateSet.description = e.target.value; saveDesktopDrafts() }
  shell.querySelectorAll('[data-dk-cstab]').forEach(btn => {
    btn.onclick = () => { dCreateSet.tab = btn.dataset.dkCstab; render() }
  })
  const dkCsWInp = shell.querySelector('#dkCsWordInp')
  if (dkCsWInp) dkCsWInp.oninput = e => { dCreateSet.wordInp = e.target.value; saveDesktopDrafts() }
  const dkCsPosSel = shell.querySelector('#dkCsPosSel')
  const dkCsPosOtherWrap = shell.querySelector('#dkCsPosOtherWrap')
  if (dkCsPosSel) dkCsPosSel.onchange = e => {
    dCreateSet.posSel = e.target.value
    if (dkCsPosOtherWrap) dkCsPosOtherWrap.style.display = dCreateSet.posSel === 'other' ? '' : 'none'
    if (dCreateSet.posSel === 'other') shell.querySelector('#dkCsPosOther')?.focus()
    saveDesktopDrafts()
  }
  const dkCsPosOther = shell.querySelector('#dkCsPosOther')
  if (dkCsPosOther) dkCsPosOther.oninput = e => { dCreateSet.posOther = e.target.value; saveDesktopDrafts() }
  const dkCsDInp = shell.querySelector('#dkCsDefInp')
  if (dkCsDInp) dkCsDInp.oninput = e => { dCreateSet.defInp = e.target.value; saveDesktopDrafts() }
  const dkCsQInp = shell.querySelector('#dkCsQuoteInp')
  if (dkCsQInp) dkCsQInp.oninput = e => { dCreateSet.quoteInp = e.target.value; saveDesktopDrafts() }
  const dkCsGenExBtn = shell.querySelector('#dkCsGenExBtn')
  if (dkCsGenExBtn) {
    const syncCsGenLbl = async () => {
      const wTxt = dCreateSet.wordInp.trim()
      const dTxt = dCreateSet.defInp.trim()
      if (!wTxt || !dTxt) return
      const hit = await deps.DB?.peekCachedExample?.(wTxt, dTxt)
      if (hit) dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
    }
    syncCsGenLbl()
    dkCsGenExBtn.onclick = async () => {
      const wTxt = dCreateSet.wordInp.trim()
      const dTxt = dCreateSet.defInp.trim()
      const pTxt = dCreateSet.posSel === 'other' ? (dCreateSet.posOther || '').trim() : (dCreateSet.posSel || '').trim()
      if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
      dkCsGenExBtn.disabled = true
      dkCsGenExBtn.textContent = 'Loading...'
      const res = await deps.DB?.generateWordExamples?.([{ word: wTxt, def: dTxt, pos: pTxt }])
      dkCsGenExBtn.disabled = false
      if (!res?.ok) {
        dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
        return showToast(res?.error || 'Could not generate example')
      }
      const list = res.results[deps.DB.makeExampleKey(wTxt, dTxt)] || []
      if (!list.length) {
        dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
        return showToast('No example returned')
      }
      dCreateSet.quoteInp = list[0]
      dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
      const qi = shell.querySelector('#dkCsQuoteInp')
      if (qi) qi.value = dCreateSet.quoteInp
    }
  }
  const dkCsBatchExBtn = shell.querySelector('#dkCsBatchExBtn')
  if (dkCsBatchExBtn) dkCsBatchExBtn.onclick = async () => {
    const need = dCreateSet.words.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim())
    if (!need.length) return showToast('All words with definitions already have examples')
    dCreateSet.busy = true; render()
    const res = await deps.DB?.generateWordExamples?.(need.map(w => ({ word: w.word, def: w.def, pos: w.pos || '' })))
    dCreateSet.busy = false
    if (!res?.ok) { render(); return showToast(res?.error || 'Could not generate examples') }
    let filled = 0
    for (const w of need) {
      const arr = res.results[deps.DB.makeExampleKey(w.word, w.def)] || []
      if (arr.length) { w.quote = arr[0]; filled++ }
    }
    render()
    showToast(`Added examples for ${filled} word${filled === 1 ? '' : 's'}`)
  }
  const dkCsPInp = shell.querySelector('#dkCsPasteInp')
  if (dkCsPInp) dkCsPInp.oninput = e => { dCreateSet.pasteInp = e.target.value; saveDesktopDrafts() }
  const runAddSetWord = async () => {
    const raw = dCreateSet.wordInp.trim()
    if (!raw) return showToast('Enter a word first')
    if (dCreateSet.words.some(x => x.word.toLowerCase() === raw.toLowerCase())) return showToast('Word is already in this set')
    let def = dCreateSet.defInp.trim()
    let pos = dCreateSet.posSel === 'other' ? (dCreateSet.posOther || '').trim() : (dCreateSet.posSel || '').trim()
    let pron = '', synonyms = []
    if (!def || !pos) {
      dCreateSet.busy = true; render()
      const info = await BOOKS.lookupWordDetails(raw)
      if (!def) def = info.def || ''
      if (!pos) pos = info.pos || 'word'
      pron = info.pron || ''
      synonyms = Array.isArray(info.synonyms) ? info.synonyms : []
      dCreateSet.busy = false
    }
    dCreateSet.words = [{
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: pos || 'word', pron, def, synonyms,
      quote: dCreateSet.quoteInp.trim()
    }, ...dCreateSet.words]
    dCreateSet.wordInp = ''; dCreateSet.posSel = ''; dCreateSet.posOther = ''; dCreateSet.defInp = ''; dCreateSet.quoteInp = ''
    render()
    shell.querySelector('#dkCsWordInp')?.focus()
  }
  const dkCsAddBtn = shell.querySelector('#dkCsAddWordBtn')
  if (dkCsAddBtn) dkCsAddBtn.onclick = runAddSetWord
  if (dkCsWInp) dkCsWInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runAddSetWord() } }
  const dkCsImpBtn = shell.querySelector('#dkCsImportBtn')
  if (dkCsImpBtn) dkCsImpBtn.onclick = async () => {
    const raw = dCreateSet.pasteInp.trim()
    if (!raw) return showToast('Paste words or word - definition lines first')
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const existing = new Set(dCreateSet.words.map(x => x.word.toLowerCase()))
    const toAdd = []
    for (const line of lines) {
      let parts = line.split('\t')
      if (parts.length < 2) parts = line.split(/\s+[-:]\s+/)
      if (parts.length < 2 && line.includes(',')) {
        const idx = line.indexOf(',')
        parts = [line.slice(0, idx), line.slice(idx + 1)]
      }
      const wTxt = String(parts[0] || '').replace(/^["']|["']$/g, '').trim()
      const dTxt = String(parts.slice(1).join(' - ') || '').replace(/^["']|["']$/g, '').trim()
      if (!wTxt || existing.has(wTxt.toLowerCase())) continue
      existing.add(wTxt.toLowerCase())
      toAdd.push({ word: wTxt[0].toUpperCase() + wTxt.slice(1), def: dTxt })
    }
    if (!toAdd.length) return showToast('No new words found')
    dCreateSet.busy = true; render()
    const needDefs = toAdd.filter(i => !i.def).map(i => i.word)
    const batchDefs = needDefs.length && BOOKS.lookupWordsBatch ? await BOOKS.lookupWordsBatch(needDefs) : new Map()
    const enriched = await Promise.all(toAdd.map(async item => {
      if (item.def) return { word: item.word, pos: 'word', pron: '', def: item.def, synonyms: [], quote: '' }
      const info = batchDefs.get(item.word.toLowerCase()) || await BOOKS.lookupWordDetails(item.word)
      return { word: item.word, pos: info.pos || 'word', pron: info.pron || '', def: info.def || '', synonyms: info.synonyms || [], quote: '' }
    }))
    const needEx = enriched.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim())
    if (needEx.length && deps.DB?.generateWordExamples) {
      const exRes = await deps.DB.generateWordExamples(needEx.map(w => ({ word: w.word, def: w.def, pos: w.pos || '' })))
      if (exRes?.ok && exRes.results) {
        for (const w of needEx) {
          const arr = exRes.results[deps.DB.makeExampleKey(w.word, w.def)] || []
          if (arr.length) w.quote = arr[0]
        }
      }
    }
    dCreateSet.words = [...enriched, ...dCreateSet.words]
    dCreateSet.pasteInp = ''
    dCreateSet.busy = false
    render()
    showToast(`Added ${enriched.length} word${enriched.length === 1 ? '' : 's'} with definitions and examples`)
  }
  const dkCsCsvInp = shell.querySelector('#dkCsCsvInp')
  if (dkCsCsvInp) dkCsCsvInp.oninput = e => { dCreateSet.csvInp = e.target.value; saveDesktopDrafts() }
  const runCsvImport = async () => {
    const raw = (dCreateSet.csvInp || '').trim()
    if (!raw) return showToast('Choose a CSV file or paste CSV rows first')
    const rows = parseCsvRows(raw)
    if (!rows.length) return showToast('No CSV rows found')
    const startIdx = String(rows[0][0] || '').trim().toLowerCase() === 'word' ? 1 : 0
    const existing = new Set(dCreateSet.words.map(x => x.word.toLowerCase()))
    const toAdd = []
    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i]
      const wTxt = String(r[0] || '').trim()
      if (!wTxt || existing.has(wTxt.toLowerCase())) continue
      existing.add(wTxt.toLowerCase())
      let pos = '', def = '', quote = ''
      if (r.length === 2) {
        def = String(r[1] || '').trim()
      } else {
        pos = String(r[1] || '').trim()
        def = String(r[2] || '').trim()
        quote = String(r[3] || '').trim()
      }
      toAdd.push({ word: wTxt[0].toUpperCase() + wTxt.slice(1), pos, def, quote })
    }
    if (!toAdd.length) return showToast('No new words found in CSV')
    dCreateSet.busy = true; render()
    const needCsvDefs = toAdd.filter(i => !i.def || !i.pos).map(i => i.word)
    const batchCsvDefs = needCsvDefs.length && BOOKS.lookupWordsBatch ? await BOOKS.lookupWordsBatch(needCsvDefs) : new Map()
    const enriched = await Promise.all(toAdd.map(async item => {
      if (item.def && item.pos) return { word: item.word, pos: item.pos, pron: '', def: item.def, synonyms: [], quote: item.quote }
      const info = batchCsvDefs.get(item.word.toLowerCase()) || await BOOKS.lookupWordDetails(item.word)
      return {
        word: item.word,
        pos: item.pos || info.pos || 'word',
        pron: info.pron || '',
        def: item.def || info.def || '',
        synonyms: info.synonyms || [],
        quote: item.quote || ''
      }
    }))
    const needEx = enriched.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim())
    if (needEx.length && deps.DB?.generateWordExamples) {
      const exRes = await deps.DB.generateWordExamples(needEx.map(w => ({ word: w.word, def: w.def, pos: w.pos || '' })))
      if (exRes?.ok && exRes.results) {
        for (const w of needEx) {
          const arr = exRes.results[deps.DB.makeExampleKey(w.word, w.def)] || []
          if (arr.length) w.quote = arr[0]
        }
      }
    }
    dCreateSet.words = [...enriched, ...dCreateSet.words]
    dCreateSet.csvInp = ''
    dCreateSet.busy = false
    render()
    showToast(`Imported ${enriched.length} word${enriched.length === 1 ? '' : 's'} from CSV`)
  }
  const dkCsCsvFile = shell.querySelector('#dkCsCsvFile')
  if (dkCsCsvFile) dkCsCsvFile.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const txt = await f.text()
      dCreateSet.csvInp = txt
      if (!dCreateSet.name.trim()) dCreateSet.name = f.name.replace(/\.csv$/i, '').replace(/[_-]+/g, ' ').trim()
      await runCsvImport()
    } catch {
      showToast('Could not read that CSV file')
    }
  }
  const dkCsCsvImpBtn = shell.querySelector('#dkCsCsvImportBtn')
  if (dkCsCsvImpBtn) dkCsCsvImpBtn.onclick = runCsvImport
  const dkCsBookSearch = shell.querySelector('#dkCsBookSearchInp')
  if (dkCsBookSearch) dkCsBookSearch.oninput = e => {
    dCreateSet.bookQ = e.target.value
    clearTimeout(dCsBookTimer)
    const q = dCreateSet.bookQ.trim()
    if (q.length < 2) {
      dCreateSet.bookExt = []
      dCreateSet.bookBusy = false
      render()
    } else {
      dCreateSet.bookBusy = true
      render()
      dCsBookTimer = setTimeout(async () => {
        const hits = await BOOKS.searchExternalBooks(q)
        if ((dCreateSet.bookQ || '').trim() !== q) return
        dCreateSet.bookExt = hits
        dCreateSet.bookBusy = false
        render()
        const n = document.getElementById('dkCsBookSearchInp')
        if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
      }, 360)
    }
    const n = document.getElementById('dkCsBookSearchInp')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  shell.querySelectorAll('[data-dk-csbookpick]').forEach(btn => {
    btn.onclick = async () => {
      const list = [...BOOKS.searchBooks(dCreateSet.bookQ || ''), ...((dCreateSet.bookQ || '').trim().length >= 2 ? (dCreateSet.bookExt || []) : [])].slice(0, 12)
      const picked = list[Number(btn.dataset.dkCsbookpick)]
      if (!picked) return
      dCreateSet.bookSel = picked
      dCreateSet.bookChIdx = 0
      if (picked.hasFullText) {
        showToast(`Loading ${picked.title}...`)
        dCreateSet.bookChs = await BOOKS.loadBookChapters(picked.id)
      } else {
        dCreateSet.bookChs = []
      }
      render()
    }
  })
  const dkCsBookClear = shell.querySelector('#dkCsBookClearBtn')
  if (dkCsBookClear) dkCsBookClear.onclick = () => { dCreateSet.bookSel = null; dCreateSet.bookChs = []; dCreateSet.bookChIdx = 0; render() }
  const dkCsBookCh = shell.querySelector('#dkCsBookChSel')
  if (dkCsBookCh) dkCsBookCh.onchange = e => { dCreateSet.bookChIdx = Number(e.target.value) || 0 }
  const dkCsBookLim = shell.querySelector('#dkCsBookLimitSel')
  if (dkCsBookLim) dkCsBookLim.onchange = e => { dCreateSet.bookLimit = Number(e.target.value) || 10 }
  const dkCsBookPull = shell.querySelector('#dkCsBookPullBtn')
  if (dkCsBookPull) dkCsBookPull.onclick = async () => {
    const ch = dCreateSet.bookChs[dCreateSet.bookChIdx]
    if (!dCreateSet.bookSel || !ch?.text) return showToast('Select a chapter first')
    dCreateSet.busy = true; render()
    const pulled = await BOOKS.generateVocabFromText(ch.text, {
      bookTitle: dCreateSet.bookSel.title,
      chapterLabel: ch.label || 'Reading',
      bookCover: dCreateSet.bookSel.cover || '',
      pages: dCreateSet.bookSel.pages || null,
      limit: dCreateSet.bookLimit || 10
    })
    const existing = new Set(dCreateSet.words.map(x => x.word.toLowerCase()))
    const added = (pulled || []).filter(w => !existing.has(String(w.word || '').toLowerCase())).map(w => ({
      word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '',
      synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
      quote: w.quote || '',
      bookTitle: w.bookTitle || dCreateSet.bookSel.title,
      bookCover: w.bookCover || dCreateSet.bookSel.cover || '',
      bookChapter: w.bookChapter || ch.label || '',
      bookPage: w.bookPage || '',
      bookQuote: w.bookQuote || w.quote || ''
    }))
    dCreateSet.words = [...added, ...dCreateSet.words]
    if (!dCreateSet.name.trim()) dCreateSet.name = `${dCreateSet.bookSel.title} - ${ch.label || 'Vocabulary'}`
    dCreateSet.busy = false
    render()
    showToast(`Added ${added.length} word${added.length === 1 ? '' : 's'} from ${dCreateSet.bookSel.title}`)
  }
  const dkCsExQ = shell.querySelector('#dkCsExistingQ')
  if (dkCsExQ) dkCsExQ.oninput = e => {
    dCreateSet.existingQ = e.target.value
    render()
    const n = document.getElementById('dkCsExistingQ')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  shell.querySelectorAll('[data-dk-cspick]').forEach(btn => {
    btn.onclick = () => {
      const w = getWordById(btn.dataset.dkCspick)
      if (!w) return
      const idx = dCreateSet.words.findIndex(x => x.word.toLowerCase() === String(w.word || '').toLowerCase())
      if (idx >= 0) dCreateSet.words.splice(idx, 1)
      else dCreateSet.words.unshift({ word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '', synonyms: Array.isArray(w.synonyms) ? w.synonyms : [], quote: w.quote || '' })
      render()
    }
  })
  shell.querySelectorAll('[data-dk-csedit]').forEach(btn => {
    btn.onclick = () => {
      dCreateSet.editingIdx = Number(btn.dataset.dkCsedit)
      render()
      shell.querySelector('#dkCsEdWord')?.focus()
    }
  })
  const dkCsEdCancel = shell.querySelector('#dkCsEdCancel')
  if (dkCsEdCancel) dkCsEdCancel.onclick = () => { dCreateSet.editingIdx = -1; render() }
  const dkCsEdSave = shell.querySelector('#dkCsEdSave')
  if (dkCsEdSave) dkCsEdSave.onclick = () => {
    const idx = dCreateSet.editingIdx
    const item = dCreateSet.words[idx]
    if (!item) { dCreateSet.editingIdx = -1; render(); return }
    const wTxt = (shell.querySelector('#dkCsEdWord')?.value || '').trim()
    const pTxt = (shell.querySelector('#dkCsEdPos')?.value || '').trim()
    const dTxt = (shell.querySelector('#dkCsEdDef')?.value || '').trim()
    const qTxt = (shell.querySelector('#dkCsEdQuote')?.value || '').trim()
    if (!wTxt) return showToast('Word cannot be empty')
    item.word = wTxt[0].toUpperCase() + wTxt.slice(1)
    item.pos = pTxt || 'word'
    item.def = dTxt
    item.quote = qTxt
    dCreateSet.editingIdx = -1
    render()
  }
  shell.querySelectorAll('[data-dk-csdel]').forEach(btn => {
    btn.onclick = () => {
      const di = Number(btn.dataset.dkCsdel)
      dCreateSet.words.splice(di, 1)
      if (dCreateSet.editingIdx === di) dCreateSet.editingIdx = -1
      else if (dCreateSet.editingIdx > di) dCreateSet.editingIdx--
      render()
    }
  })
  const dkSaveCs = shell.querySelector('#dkSaveCreateSet')
  if (dkSaveCs) dkSaveCs.onclick = () => {
    const name = dCreateSet.name.trim()
    if (!name) return showToast('Enter a title for this set')
    if (!dCreateSet.words.length) return showToast('Add at least one word')
    const missing = dCreateSet.words.filter(w => !String(w.def || '').trim())
    if (missing.length) return showToast(`Add a definition for ${missing[0].word}`)
    const now = Date.now()
    const builtWords = dCreateSet.words.map((w, i) => ({
      id: 'set-' + now + '-' + i + '-' + w.word.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: w.word,
      pos: w.pos || 'word',
      pron: w.pron || '',
      def: w.def.trim(),
      synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
      source: w.bookTitle || name,
      loc: w.bookChapter || name,
      chapter: w.bookChapter || 'Set',
      quote: w.quote || '',
      ...(w.bookTitle ? { bookTitle: w.bookTitle, bookCover: w.bookCover || '', bookChapter: w.bookChapter || '', bookPage: w.bookPage || '', bookQuote: w.bookQuote || '' } : {}),
      schedule: 'SAVED',
      track: 'everyday'
    }))
    const targets = getSyncedClasses(dCreateSet.classId)
    const list = targets.length ? targets : getTeacherClasses().filter(c => c.id === dCreateSet.classId)
    for (const cls of list) {
      const setObj = {
        id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
        name,
        description: dCreateSet.description.trim(),
        dueDate: dCreateSet.dueDate || '',
        unitId: dCreateSet.unitId || '',
        words: builtWords.map(w => ({ ...w, classId: cls.id })),
        classId: cls.id,
        shared: true,
        createdAt: now
      }
      state.customSets = [setObj, ...(state.customSets || [])]
    }
    state.schoolConnected = true
    saveState()
    if (list.length) deps.syncPublishedTeacherClasses?.(list)
    const targetOpenId = dCreateSet.classId || list[0]?.id || dOpenClassId
    dCreateSet = freshCreateSet('', '', 'add')
    dCreateSetMode = false
    saveDesktopDrafts()
    state._deskTeacherTab = 'classes'
    if (targetOpenId) { dOpenClassId = targetOpenId; dClassSubTab = 'books' }
    renderAll()
    showToast(`Created set "${name}" (${builtWords.length} word${builtWords.length === 1 ? '' : 's'})`)
  }
  shell.querySelectorAll('[data-dk-delset]').forEach(btn => {
    btn.onclick = () => deps.deleteCustomSet?.(btn.dataset.dkDelset)
  })
  shell.querySelectorAll('[data-dk-clstab]').forEach(btn => {
    btn.onclick = () => { dClassSubTab = btn.dataset.dkClstab; render() }
  })
  shell.querySelectorAll('[data-dk-fscode]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const cls = getTeacherClasses().find(c => c.id === btn.dataset.dkFscode)
      if (!cls) return
      if (cls.joinLocked) return showToast('Join is locked. Unlock to project code.')
      dFullscreenCode = { id: cls.id, name: cls.name, code: cls.joinCode || '' }
      render()
    }
  })
  shell.querySelectorAll('[data-dk-copyinv]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const cls = getTeacherClasses().find(c => c.id === btn.dataset.dkCopyinv)
      if (cls) deps.copyClassInviteLink?.(cls)
    }
  })
  shell.querySelectorAll('[data-dk-regencode]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.regenerateClassCode?.(btn.dataset.dkRegencode)
    }
  })
  const dkFsClose = shell.querySelector('#dkFsClose')
  if (dkFsClose) dkFsClose.onclick = () => { dFullscreenCode = null; render() }
  const dkFsCopy = shell.querySelector('#dkFsCopy')
  if (dkFsCopy) dkFsCopy.onclick = () => {
    if (dFullscreenCode?.code) {
      navigator.clipboard?.writeText(dFullscreenCode.code).catch(() => {})
      showToast(`Copied ${dFullscreenCode.code}`)
    }
  }
  const dkFsCopyLink = shell.querySelector('#dkFsCopyLink')
  if (dkFsCopyLink) dkFsCopyLink.onclick = () => {
    if (dFullscreenCode?.code) {
      deps.copyClassInviteLink?.({ name: dFullscreenCode.name, joinCode: dFullscreenCode.code })
    }
  }
  const dkClsAssign = shell.querySelector('#dkClsAssignBook')
  if (dkClsAssign) dkClsAssign.onclick = () => {
    if (dOpenClassId) dTargetClassId = dOpenClassId
    state._deskTeacherTab = 'add'
    saveState(); render()
  }
  const dkClsWordSearch = shell.querySelector('#dkClsWordSearchInp')
  if (dkClsWordSearch) dkClsWordSearch.oninput = e => {
    dClsWordSearch = e.target.value
    render()
    const n = document.getElementById('dkClsWordSearchInp')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const dkClsWPosSelEl = shell.querySelector('#dkClsWPosSel')
  const dkClsWPosOtherWrap = shell.querySelector('#dkClsWPosOtherWrap')
  if (dkClsWPosSelEl) dkClsWPosSelEl.onchange = e => {
    dClsWPosSel = e.target.value
    if (dkClsWPosOtherWrap) dkClsWPosOtherWrap.style.display = dClsWPosSel === 'other' ? '' : 'none'
    if (dClsWPosSel === 'other') shell.querySelector('#dkClsWPosOther')?.focus()
  }
  const dkClsGenExBtn = shell.querySelector('#dkClsGenExBtn')
  if (dkClsGenExBtn) {
    const syncClsGenLbl = async () => {
      const wTxt = (shell.querySelector('#dkClsWWord')?.value || '').trim()
      const dTxt = (shell.querySelector('#dkClsWDef')?.value || '').trim()
      if (!wTxt || !dTxt) return
      const hit = await deps.DB?.peekCachedExample?.(wTxt, dTxt)
      dkClsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} ${hit ? 'Use Example' : 'Generate Example'}`
    }
    shell.querySelector('#dkClsWWord')?.addEventListener('blur', syncClsGenLbl)
    shell.querySelector('#dkClsWDef')?.addEventListener('blur', syncClsGenLbl)
    dkClsGenExBtn.onclick = async () => {
      const wTxt = (shell.querySelector('#dkClsWWord')?.value || '').trim()
      const dTxt = (shell.querySelector('#dkClsWDef')?.value || '').trim()
      const pSel = shell.querySelector('#dkClsWPosSel')?.value || ''
      const pTxt = pSel === 'other' ? (shell.querySelector('#dkClsWPosOther')?.value || '').trim() : pSel
      if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
      dkClsGenExBtn.disabled = true
      dkClsGenExBtn.textContent = 'Loading...'
      const res = await deps.DB?.generateWordExamples?.([{ word: wTxt, def: dTxt, pos: pTxt }])
      dkClsGenExBtn.disabled = false
      if (!res?.ok) {
        dkClsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
        return showToast(res?.error || 'Could not generate example')
      }
      const list = res.results[deps.DB.makeExampleKey(wTxt, dTxt)] || []
      if (!list.length) {
        dkClsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
        return showToast('No example returned')
      }
      dkClsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
      const qEl = shell.querySelector('#dkClsWQuote')
      if (qEl) qEl.value = list[0]
      dFormDrafts.dkClsWQuote = list[0]
      saveDesktopDrafts()
    }
  }
  const dkClsAddW = shell.querySelector('#dkClsAddWordBtn')
  if (dkClsAddW) dkClsAddW.onclick = async () => {
    const openCls = getTeacherClasses().find(c => c.id === dOpenClassId)
    const word = (shell.querySelector('#dkClsWWord')?.value || '').trim()
    const selPos = shell.querySelector('#dkClsWPosSel')?.value || ''
    let pos = selPos === 'other' ? (shell.querySelector('#dkClsWPosOther')?.value || '').trim() : selPos.trim()
    let def = (shell.querySelector('#dkClsWDef')?.value || '').trim()
    const quote = (shell.querySelector('#dkClsWQuote')?.value || '').trim()
    if (!openCls || !word) return showToast('Enter a word first')
    let synonyms = []
    if (!def || !pos) {
      const info = await BOOKS.lookupWordDetails(word)
      if (!def) def = info.def
      synonyms = info.synonyms
      if (!pos) pos = info.pos || 'word'
    }
    dClsWPosSel = ''
    clearFormDrafts(['dkClsWWord', 'dkClsWPosSel', 'dkClsWPosOther', 'dkClsWDef', 'dkClsWQuote'])
    const targets = getSyncedClasses(openCls.id)
    const syncKey = targets.length > 1 ? ('wsync-' + Date.now()) : ''
    const added = targets.map((cls, idx) => ({
      id: `custom-${Date.now()}-${idx}`, classId: cls.id, syncKey,
      word: word[0].toUpperCase() + word.slice(1), pos, def, synonyms,
      source: cls.name, loc: 'Class Word', chapter: 'Custom', quote, schedule: 'NOW', track: 'ela'
    }))
    state.customWords = [...added, ...state.customWords]
    state.schoolConnected = true
    saveState(); deps.syncPublishedTeacherClasses?.(targets); renderAll(); generateWordAudio(word)
    showToast(`Added ${word} to ${openCls.name}`)
  }
  const dkBF = shell.querySelector('#dkBookFilterSel')
  if (dkBF) dkBF.onchange = e => { dFilterClassId = e.target.value; render() }
  const dkGoAdd = shell.querySelector('#dkGoAddBook')
  if (dkGoAdd) dkGoAdd.onclick = () => { state._deskTeacherTab = 'add'; render() }
  const dkEmptyAdd = shell.querySelector('#dkEmptyAddBook')
  if (dkEmptyAdd) dkEmptyAdd.onclick = () => { state._deskTeacherTab = 'add'; render() }
  shell.querySelectorAll('[data-dk-jumpcls]').forEach(btn => {
    btn.onclick = () => {
      const cid = btn.dataset.dkJumpcls
      if (!cid) return
      state._deskTeacherTab = 'classes'
      dOpenClassId = cid
      dClassSubTab = 'books'
      render()
    }
  })
  shell.querySelectorAll('[data-dk-quickbook]').forEach(btn => {
    btn.onclick = () => {
      state._deskTeacherTab = 'add'
      render()
      const pick = shell.querySelector(`[data-dk-pickbook="${btn.dataset.dkQuickbook}"]`)
      if (pick) pick.click()
    }
  })
  shell.querySelectorAll('[data-dk-delbookgroup]').forEach(btn => {
    btn.onclick = () => {
      const ids = new Set(String(btn.dataset.dkDelbookgroup || '').split(',').filter(Boolean))
      if (!ids.size) return
      state.assignedBooks = getAssignedBooks().filter(b => !ids.has(b.id))
      saveState(); deps.syncPublishedTeacherClasses?.(getTeacherClasses())
      renderAll(); showToast('Removed book')
    }
  })
  shell.querySelectorAll('[data-dk-delbook]').forEach(btn => {
    btn.onclick = () => {
      const target = getAssignedBooks().find(b => b.id === btn.dataset.dkDelbook)
      state.assignedBooks = target?.syncKey
        ? getAssignedBooks().filter(b => b.syncKey !== target.syncKey)
        : getAssignedBooks().filter(b => b.id !== btn.dataset.dkDelbook)
      saveState(); renderAll(); showToast('Removed book')
    }
  })
  const dkBS = shell.querySelector('#dkBookSearch')
  if (dkBS) dkBS.oninput = e => {
    desktopBookQuery = e.target.value
    clearTimeout(dExtTimer)
    const q = desktopBookQuery.trim()
    if (q.length < 2) {
      dExtBooks = []
      dExtBusy = false
      render()
    } else {
      dExtBusy = true
      render()
      dExtTimer = setTimeout(async () => {
        const hits = await BOOKS.searchExternalBooks(q)
        if (desktopBookQuery.trim() !== q) return
        dExtBooks = hits
        dExtBusy = false
        render()
        const n = document.getElementById('dkBookSearch')
        if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
      }, 360)
    }
    const n = document.getElementById('dkBookSearch')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const getActiveBookTextAndLabel = () => {
    const isPdf = Boolean(dSelectedBook?.isCustomPdf && Array.isArray(dSelectedBook.pages) && dSelectedBook.pages.length)
    if (isPdf) {
      if (dPdfScope === 'pages') {
        const nums = BOOKS.parsePageSelection(dPdfPagesInp, dSelectedBook.numPages)
        if (!nums.length) return { text: '', label: '' }
        const set = new Set(nums)
        const text = dSelectedBook.pages.filter(p => set.has(p.page)).map(p => p.text).join('\n\n')
        return { text, label: nums.length === 1 ? `Page ${nums[0]}` : `Pages ${dPdfPagesInp.trim()}` }
      }
      const idxs = [...dPdfSelectedChIdxs].filter(i => dChapters[i]).sort((a, b) => a - b)
      if (!idxs.length && dChapters.length) idxs.push(0)
      const text = idxs.map(i => dChapters[i].text).join('\n\n')
      const label = idxs.length === 1 ? dChapters[idxs[0]].label : `${idxs.length} Chapters`
      return { text, label }
    }
    const ch = dChapters[dChapterIdx]
    return ch ? { text: ch.text, label: ch.label } : { text: '', label: '' }
  }
  const loadDeskCh = idx => {
    dChapterIdx = idx
    const { text } = getActiveBookTextAndLabel()
    dParagraphs = text ? BOOKS.splitChapterParagraphs(text) : []
    dRecSet = text ? BOOKS.getRecommendedWordSet(text, 34) : new Set()
    dPickedWords = new Set()
  }
  const compressCoverFile = file => new Promise(resolve => {
    const fr = new FileReader()
    fr.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 360, maxH = 540
        const sc = Math.min(1, maxW / img.width, maxH / img.height)
        const cv = document.createElement('canvas')
        cv.width = Math.max(1, Math.round(img.width * sc))
        cv.height = Math.max(1, Math.round(img.height * sc))
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
        resolve(cv.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = () => resolve(String(fr.result || ''))
      img.src = String(fr.result || '')
    }
    fr.onerror = () => resolve('')
    fr.readAsDataURL(file)
  })
  const dkOpenCb = shell.querySelector('#dkOpenCreateBook')
  if (dkOpenCb) dkOpenCb.onclick = () => {
    dCreateBookMode = true
    const hasDraft = Boolean((dCreateBook.title || '').trim() || (dCreateBook.author || '').trim() || dCreateBook.cover)
    if (!hasDraft) {
      dCreateBook = { title: '', author: '', cover: '', pdfName: '', numPages: 0, pages: [], chapters: [], analyzing: false, progress: '', lookupQ: '', lookupRes: [], lookupBusy: false }
    }
    render()
  }
  const dkCancelCb = shell.querySelector('#dkCancelCreateBook')
  if (dkCancelCb) dkCancelCb.onclick = () => { dCreateBookMode = false; render() }
  const syncCbGenericPreview = () => {
    if (dCreateBook.cover) return
    const img = shell.querySelector('#dkCbCoverPreview')
    const cbCls = getTeacherClasses().find(c => c.id === (dTargetClassId || dOpenClassId)) || getTeacherClasses()[0]
    if (img) img.src = BOOKS.generateGenericBookCover(dCreateBook.title, dCreateBook.author, cbCls?.color)
  }
  const dkCbTitle = shell.querySelector('#dkCbTitle')
  if (dkCbTitle) dkCbTitle.oninput = e => {
    dCreateBook.title = e.target.value
    const btn = shell.querySelector('#dkCreateBookContinue')
    if (btn) btn.disabled = dCreateBook.analyzing || !dCreateBook.title.trim()
    syncCbGenericPreview()
    saveDesktopDrafts()
  }
  const dkCbAuthor = shell.querySelector('#dkCbAuthor')
  if (dkCbAuthor) dkCbAuthor.oninput = e => {
    dCreateBook.author = e.target.value
    syncCbGenericPreview()
    saveDesktopDrafts()
  }
  const dkCbCoverFile = shell.querySelector('#dkCbCoverFile')
  if (dkCbCoverFile) dkCbCoverFile.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    dCreateBook.cover = await compressCoverFile(f)
    render()
  }
  const dkCbUploadBtn = shell.querySelector('#dkCbUploadCoverBtn')
  if (dkCbUploadBtn) dkCbUploadBtn.onclick = () => shell.querySelector('#dkCbCoverFile')?.click()
  const dkCbRemoveBtn = shell.querySelector('#dkCbRemoveCoverBtn')
  if (dkCbRemoveBtn) dkCbRemoveBtn.onclick = () => {
    dCreateBook.cover = ''
    render()
  }
  const dkCbLookup = shell.querySelector('#dkCbLookupInp')
  if (dkCbLookup) dkCbLookup.oninput = e => {
    dCreateBook.lookupQ = e.target.value
    clearTimeout(dCreateLookupTimer)
    const q = dCreateBook.lookupQ.trim()
    if (q.length < 2) {
      dCreateBook.lookupRes = []
      dCreateBook.lookupBusy = false
      render()
    } else {
      dCreateBook.lookupBusy = true
      render()
      dCreateLookupTimer = setTimeout(async () => {
        const local = BOOKS.searchBooks(q)
        const ext = await BOOKS.searchExternalBooks(q)
        if (dCreateBook.lookupQ.trim() !== q) return
        dCreateBook.lookupRes = [...local, ...ext]
        dCreateBook.lookupBusy = false
        render()
        const inp = document.getElementById('dkCbLookupInp')
        if (inp) { inp.focus(); inp.selectionStart = inp.selectionEnd = inp.value.length }
      }, 340)
    }
    const inp = document.getElementById('dkCbLookupInp')
    if (inp) { inp.focus(); inp.selectionStart = inp.selectionEnd = inp.value.length }
  }
  shell.querySelectorAll('[data-dk-cblookup]').forEach(btn => {
    btn.onclick = () => {
      const hit = dCreateBook.lookupRes[Number(btn.dataset.dkCblookup)]
      if (!hit) return
      dCreateBook.title = hit.title || dCreateBook.title
      dCreateBook.author = hit.author || dCreateBook.author
      if (hit.cover) dCreateBook.cover = hit.cover
      dCreateBook.lookupRes = []
      render()
    }
  })
  const dkCbPdf = shell.querySelector('#dkCbPdfFile')
  if (dkCbPdf) dkCbPdf.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    dCreateBook.pdfName = f.name
    if (!dCreateBook.title.trim()) dCreateBook.title = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim()
    dCreateBook.analyzing = true
    dCreateBook.progress = 'Reading PDF'
    render()
    try {
      const res = await BOOKS.analyzePdfBook(f, (cur, tot) => {
        dCreateBook.progress = `Analyzing page ${cur} of ${tot}`
        render()
      })
      dCreateBook.numPages = res.numPages
      dCreateBook.pages = res.pages
      dCreateBook.chapters = res.chapters
      showToast(`Analyzed ${res.numPages} pages and ${res.chapters.length} chapters`)
    } catch (err) {
      showToast('Could not read that PDF file')
    }
    dCreateBook.analyzing = false
    dCreateBook.progress = ''
    render()
  }
  const dkCbCont = shell.querySelector('#dkCreateBookContinue')
  if (dkCbCont) dkCbCont.onclick = () => {
    if (!dCreateBook.title.trim()) return showToast('Enter a book title first')
    const hasPdf = dCreateBook.pages.length > 0
    dSelectedBook = {
      id: 'custom-book-' + Date.now(),
      title: dCreateBook.title.trim(),
      author: dCreateBook.author.trim() || 'Custom Book',
      cover: dCreateBook.cover || '',
      subject: 'Custom Book',
      hasFullText: hasPdf,
      isCustomPdf: hasPdf,
      numPages: dCreateBook.numPages,
      pages: dCreateBook.pages
    }
    dChapters = hasPdf ? dCreateBook.chapters : []
    dPdfScope = 'chapters'
    dPdfPagesInp = hasPdf ? `1-${Math.min(10, dCreateBook.numPages)}` : ''
    dPdfSelectedChIdxs = new Set(dChapters.length ? [0] : [])
    dChapterIdx = 0; dParaIdx = -1; dShowPassage = false; dGenWords = []; dSelWordIds = new Set()
    dCreateBook = { title: '', author: '', cover: '', pdfName: '', numPages: 0, pages: [], chapters: [], analyzing: false, progress: '', lookupQ: '', lookupRes: [], lookupBusy: false }
    dCreateBookMode = false
    saveDesktopDrafts()
    loadDeskCh(0); render()
  }
  const dkAttachPdf = shell.querySelector('#dkAttachPdfFile')
  if (dkAttachPdf) dkAttachPdf.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f || !dSelectedBook) return
    showToast('Analyzing PDF...')
    try {
      const res = await BOOKS.analyzePdfBook(f)
      dSelectedBook = { ...dSelectedBook, hasFullText: true, isCustomPdf: true, numPages: res.numPages, pages: res.pages }
      dChapters = res.chapters
      dPdfScope = 'chapters'
      dPdfPagesInp = `1-${Math.min(10, res.numPages)}`
      dPdfSelectedChIdxs = new Set(dChapters.length ? [0] : [])
      dChapterIdx = 0; dShowPassage = false
      loadDeskCh(0); render()
      showToast(`Loaded ${res.numPages} pages and ${res.chapters.length} chapters`)
    } catch {
      showToast('Could not read that PDF file')
    }
  }
  shell.querySelectorAll('[data-dk-bpick]').forEach(btn => {
    btn.onclick = async () => {
      const list = [...BOOKS.searchBooks(desktopBookQuery), ...(desktopBookQuery.trim().length >= 2 ? dExtBooks : [])]
      dSelectedBook = list[Number(btn.dataset.dkBpick)]
      if (!dSelectedBook) return
      if (dSelectedBook.hasFullText) {
        showToast(`Loading ${dSelectedBook.title}...`)
        dChapters = await BOOKS.loadBookChapters(dSelectedBook.id)
      } else {
        dChapters = []
      }
      dChapterIdx = 0; dParaIdx = -1; dShowPassage = false; dGenWords = []; dSelWordIds = new Set()
      loadDeskCh(0); render()
    }
  })
  const dkBack = shell.querySelector('#dkBackBooks')
  if (dkBack) dkBack.onclick = () => { dSelectedBook = null; dGenWords = []; dShowPassage = false; render() }
  const dkTCls = shell.querySelector('#dkTargetClsSel')
  if (dkTCls) dkTCls.onchange = e => { dTargetClassId = e.target.value; render() }
  const dkCh = shell.querySelector('#dkChSel')
  if (dkCh) dkCh.onchange = e => { dChapterIdx = Number(e.target.value); dParaIdx = -1; loadDeskCh(dChapterIdx); render() }
  const dkWcSel = shell.querySelector('#dkWordCountSel')
  if (dkWcSel) dkWcSel.onchange = e => { dWordCount = Number(e.target.value) || 10 }
  shell.querySelectorAll('[data-dk-pdfscope]').forEach(btn => {
    btn.onclick = () => { dPdfScope = btn.dataset.dkPdfscope; loadDeskCh(dChapterIdx); render() }
  })
  shell.querySelectorAll('[data-dk-pdfch]').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.dkPdfch)
      if (dPdfSelectedChIdxs.has(idx) && dPdfSelectedChIdxs.size > 1) dPdfSelectedChIdxs.delete(idx)
      else dPdfSelectedChIdxs.add(idx)
      loadDeskCh(dChapterIdx); render()
    }
  })
  const dkPdfPages = shell.querySelector('#dkPdfPagesInp')
  if (dkPdfPages) dkPdfPages.oninput = e => {
    dPdfPagesInp = e.target.value
    const { text } = getActiveBookTextAndLabel()
    dParagraphs = text ? BOOKS.splitChapterParagraphs(text) : []
    dRecSet = text ? BOOKS.getRecommendedWordSet(text, 34) : new Set()
  }
  const dkTogPass = shell.querySelector('#dkTogglePassage')
  if (dkTogPass) dkTogPass.onclick = () => { dShowPassage = !dShowPassage; render() }
  shell.querySelectorAll('[data-dk-rchip]').forEach(btn => {
    btn.onclick = () => {
      const w = btn.dataset.dkRchip
      if (dPickedWords.has(w)) dPickedWords.delete(w)
      else dPickedWords.add(w)
      render()
    }
  })
  const dkRBox = shell.querySelector('#dkReaderBox')
  if (dkRBox) dkRBox.onclick = e => {
    const tok = e.target.closest('[data-dk-rword]')
    if (!tok) return
    const w = tok.dataset.dkRword
    if (dPickedWords.has(w)) dPickedWords.delete(w)
    else dPickedWords.add(w)
    render()
  }
  const dkUse = shell.querySelector('#dkUsePicked')
  if (dkUse) dkUse.onclick = async () => {
    const { text, label } = getActiveBookTextAndLabel()
    if (!text || !dPickedWords.size) return
    dBusy = true; render()
    const enriched = await BOOKS.enrichPickedWords([...dPickedWords].map(w => ({ word: w, quote: BOOKS.findSentenceForWord(text, w) })), {
      bookTitle: dSelectedBook.title, chapterLabel: label || 'Reading', bookCover: dSelectedBook.cover || '', pages: dSelectedBook.pages || null
    })
    const existingWords = new Set(dGenWords.map(x => x.word.toLowerCase()))
    const added = enriched.filter(x => !existingWords.has(x.word.toLowerCase()))
    dGenWords = [...added, ...dGenWords]
    added.forEach(w => dSelWordIds.add(w.id))
    dPickedWords = new Set()
    dBusy = false; render()
  }
  const dkFreeAdd = shell.querySelector('#dkFreeAddBtn')
  if (dkFreeAdd) dkFreeAdd.onclick = async () => {
    const raw = (shell.querySelector('#dkFreeWord')?.value || '').trim()
    if (!raw) return showToast('Enter a word first')
    const locTxt = (shell.querySelector('#dkFreeLoc')?.value || 'Ch. 1').trim()
    const qTxt = (shell.querySelector('#dkFreeQuote')?.value || '').trim()
    dBusy = true; render()
    const info = await BOOKS.lookupWordDetails(raw)
    const wObj = {
      id: 'bk-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms,
      source: dSelectedBook.title, loc: locTxt, chapter: locTxt, quote: qTxt, schedule: 'NEXT', track: 'ela'
    }
    dGenWords = [wObj, ...dGenWords]
    dSelWordIds.add(wObj.id)
    clearFormDrafts(['dkFreeWord', 'dkFreeLoc', 'dkFreeQuote'])
    dBusy = false; render()
  }
  const dkAuto = shell.querySelector('#dkAutoGen')
  if (dkAuto) dkAuto.onclick = async () => {
    const { text, label } = getActiveBookTextAndLabel()
    if (!text) return showToast(dPdfScope === 'pages' ? 'Enter valid page numbers first' : 'Select at least one chapter first')
    dBusy = true; render()
    dGenWords = await BOOKS.generateVocabFromText(text, {
      bookTitle: dSelectedBook.title, chapterLabel: label || 'Reading', bookCover: dSelectedBook.cover || '', pages: dSelectedBook.pages || null, limit: dWordCount || 10
    })
    dSelWordIds = new Set(dGenWords.map(w => w.id))
    dBusy = false; render()
  }
  shell.querySelectorAll('[data-dk-gchk]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dkGchk
      if (dSelWordIds.has(id)) dSelWordIds.delete(id)
      else dSelWordIds.add(id)
      render()
    }
  })
  const dkAssign = shell.querySelector('#dkAssignBtn')
  if (dkAssign) dkAssign.onclick = async () => {
    const chosen = dGenWords.filter(w => dSelWordIds.has(w.id))
    if (!chosen.length) return showToast('Select at least 1 word')
    const targets = getSyncedClasses(dTargetClassId)
    const ch = dChapters[dChapterIdx]
    const dueDate = (shell.querySelector('#dkDueDateInp')?.value || '').trim()
    const syncKey = targets.length > 1 ? ('sync-' + Date.now()) : ''
    const existingList = [...getAssignedBooks()]
    const touchedBooks = []
    for (let idx = 0; idx < targets.length; idx++) {
      const cls = targets[idx]
      const chLabel = ch ? ch.label : 'Assigned Reading'
      const matchIdx = existingList.findIndex(b => b.classId === cls.id && String(b.title || '').trim().toLowerCase() === String(dSelectedBook.title || '').trim().toLowerCase())
      const newWords = chosen.map(w => ({ ...w, id: `${w.id}-${cls.id}` }))
      if (matchIdx >= 0) {
        const prev = existingList[matchIdx]
        const prevWordSet = new Set((prev.words || []).map(w => String(w.word || '').toLowerCase()))
        const mergedWords = [...newWords.filter(w => !prevWordSet.has(String(w.word || '').toLowerCase())), ...(prev.words || [])]
        const mergedCh = prev.chapters && !prev.chapters.includes(chLabel) ? `${prev.chapters}, ${chLabel}` : (prev.chapters || chLabel)
        const updated = {
          ...prev,
          syncKey: prev.syncKey || syncKey,
          chapters: mergedCh,
          dueDate: dueDate || prev.dueDate || '',
          words: mergedWords
        }
        existingList[matchIdx] = updated
        touchedBooks.push(updated)
      } else {
        const createdObj = {
          id: `${dSelectedBook.id}-${cls.id}-${Date.now()}-${idx}`,
          classId: cls.id, syncKey,
          title: dSelectedBook.title, author: dSelectedBook.author || '',
          subject: cls.name, chapters: chLabel,
          dueDate,
          cover: dSelectedBook.cover || '',
          words: newWords
        }
        existingList.unshift(createdObj)
        touchedBooks.push(createdObj)
      }
    }
    state.assignedBooks = existingList
    if (touchedBooks[0]) state.activeBookId = touchedBooks[0].id
    state.schoolConnected = true
    saveState(); deps.syncPublishedTeacherClasses?.(targets)
    dSelectedBook = null; dGenWords = []; state._deskTeacherTab = 'books'
    renderAll()
    showToast(touchedBooks.length > 1 ? `Assigned to ${touchedBooks.length} synced classes` : `Assigned to ${touchedBooks[0]?.subject || 'class'}`)
  }
  const dkWC = shell.querySelector('#dkWClsSel')
  if (dkWC) dkWC.onchange = e => { dTargetClassId = e.target.value; render() }
  const dkWAdd = shell.querySelector('#dkWAddBtn')
  if (dkWAdd) dkWAdd.onclick = async () => {
    const word = (shell.querySelector('#dkWWord')?.value || '').trim()
    let def = (shell.querySelector('#dkWDef')?.value || '').trim()
    const synRaw = (shell.querySelector('#dkWSyn')?.value || '').trim()
    if (!word) return showToast('Enter a word')
    let synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : []
    let pos = 'word'
    if (!def || !synonyms.length) {
      const info = await BOOKS.lookupWordDetails(word)
      if (!def) def = info.def
      if (!synonyms.length) synonyms = info.synonyms
      pos = info.pos
    }
    const targets = getSyncedClasses(dTargetClassId)
    const syncKey = targets.length > 1 ? ('wsync-' + Date.now()) : ''
    const added = targets.map((cls, idx) => ({
      id: `custom-${Date.now()}-${idx}`, classId: cls.id, syncKey,
      word: word[0].toUpperCase() + word.slice(1), pos, def, synonyms,
      source: cls.name, loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
    }))
    state.customWords = [...added, ...state.customWords]
    state.schoolConnected = true
    clearFormDrafts(['dkWWord', 'dkWDef', 'dkWSyn'])
    saveState(); renderAll(); generateWordAudio(word)
    showToast(added.length > 1 ? `Added to ${added.length} synced classes` : `Added ${word}`)
  }
  shell.querySelectorAll('[data-dk-editword]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      deps.openEditWordModal?.(btn.dataset.dkEditword)
    }
  })
  shell.querySelectorAll('[data-dk-delclsword]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const wid = btn.dataset.dkDelclsword
      if (!wid) return
      const cw = (state.customWords || []).find(w => w.id === wid)
      state.customWords = cw?.syncKey
        ? (state.customWords || []).filter(w => w.syncKey !== cw.syncKey)
        : (state.customWords || []).filter(w => w.id !== wid)
      for (const b of (state.assignedBooks || [])) {
        if (Array.isArray(b.words)) b.words = b.words.filter(w => w && w.id !== wid)
      }
      for (const s of (state.customSets || [])) {
        if (Array.isArray(s.words)) s.words = s.words.filter(w => w && w.id !== wid)
      }
      if (activeDetailId === wid) activeDetailId = null
      saveState()
      deps.syncPublishedTeacherClasses?.(getTeacherClasses())
      renderAll()
      showToast('Deleted word')
    }
  })
  shell.querySelectorAll('[data-dk-delgenw]').forEach(btn => {
    btn.onclick = () => {
      const wid = btn.dataset.dkDelgenw
      dGenWords = dGenWords.filter(w => w.id !== wid)
      dSelWordIds.delete(wid)
      render()
    }
  })
  bindAndRestoreFormDrafts(shell)
  shell.querySelectorAll('[data-dk-delw]').forEach(btn => {
    btn.onclick = () => {
      const target = state.customWords.find(w => w.id === btn.dataset.dkDelw)
      state.customWords = target?.syncKey
        ? state.customWords.filter(w => w.syncKey !== target.syncKey)
        : state.customWords.filter(w => w.id !== btn.dataset.dkDelw)
      saveState(); deps.syncPublishedTeacherClasses?.(getTeacherClasses()); renderAll(); showToast('Deleted word')
    }
  })
}

function renderDesktopEntry(shell) {
  const {
    getState, saveState, renderAll, getAppIconUrl, getSealLogoUrl, getWordmarkHtml, applyTheme, cleanUsername,
    generateUsername, toggleInterest, STAGES, INTEREST_OPTIONS, ICONS, ms, escapeHtml, showToast,
    speakWord, DB, SCHOOLS
  } = deps
  const state = getState()
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []

  const authed = isDesktopAuthed()

  // Never allow Setup if not logged in
  if (!authed && dEntryMode === 'setup') {
    dEntryMode = 'login'
    pushDesktopUrl('/login', true)
  }

  // If already signed in (e.g. just returned from Google OAuth) and not yet onboarded, jump straight into Setup!
  if (authed && !state.onboarded && !dForceEntry && (dEntryMode === 'home' || dEntryMode === 'login')) {
    dEntryMode = 'setup'
    dSetupStep = 0
    pushDesktopUrl('/setup', true)
  }

  // Auto-populate username if name is already filled (e.g. from Google Sign-In)
  if (!state.profile.username && (state.profile.firstName || state.profile.lastName)) {
    state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
    saveState()
  }

  let bodyContent = ''
  if (dEntryMode === 'terms' || dEntryMode === 'privacy') {
    const LEGAL = window.VOCABULUM_LEGAL
    const docHtml = dEntryMode === 'privacy'
      ? (LEGAL?.getPrivacyPolicyHtml?.() || '')
      : (LEGAL?.getTermsOfServiceHtml?.() || '')
    bodyContent = `
      <div class="dk-legal-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <button class="app-btn" id="dkLegalBack" style="flex:none;padding:8px 16px">${ms('arrow_back', 'ms-sm')} ${authed && state.onboarded ? 'Back to App' : 'Back to Home'}</button>
          <div style="display:flex;gap:8px">
            <a href="/privacy" class="app-btn ${dEntryMode === 'privacy' ? 'p' : ''}" id="dkLegalPrivTab" style="flex:none;padding:8px 14px;text-decoration:none">Privacy Policy</a>
            <a href="/terms" class="app-btn ${dEntryMode === 'terms' ? 'p' : ''}" id="dkLegalTermsTab" style="flex:none;padding:8px 14px;text-decoration:none">Terms of Service</a>
          </div>
        </div>
        <div class="app-card" style="padding:34px 38px;border-radius:24px">${docHtml}</div>
      </div>
    `
  } else if (dEntryMode === 'home') {
    bodyContent = `
      <div class="dk-home-page">
        <div class="dk-land-body">
          <div class="dk-land-hero">
            <div class="app-eyebrow" style="color:var(--red)">FREE FOR STUDENTS &amp; TEACHERS</div>
            <h1 class="dk-land-h1">Advanced English, defined in words you already know.</h1>
            <p class="dk-land-sub">Daily vocabulary tailored to your classes, books, and interests. Zero ads, zero student paywalls, and built for both iPhone and Desktop.</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:6px">
              <a href="/login" class="app-btn p" id="dkHeroStart" style="flex:none;padding:12px 24px;text-decoration:none">${ms('rocket_launch', 'ms-sm')} Get Started Free</a>
              <a href="/login" class="app-btn" id="dkHeroLogin" style="flex:none;padding:12px 22px;text-decoration:none">${ms('login', 'ms-sm')} Sign In</a>
            </div>
          </div>

          <div class="dk-preview-card" style="align-self:center">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow">THE GREAT GATSBY · CHAPTER 1</div>
              <button class="speak-btn" id="dkPrevSpeak" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
            </div>
            <div style="display:flex;align-items:baseline;gap:8px;margin-top:6px">
              <span class="serif" style="font-size:32px">Supercilious</span>
              <span class="app-pos">adj. · /soo-per-SIL-ee-us/</span>
            </div>
            <div style="font-size:15px;line-height:1.5;margin:8px 0">Behaving or looking as though one thinks one is superior to others.</div>
            <div class="app-syn" style="font-size:14px"><b>Simpler synonyms:</b> arrogant, snobby, stuck-up, patronizing</div>
          </div>
        </div>

        <div class="dk-plan-grid">
          <div class="app-card dk-plan-card">
            <div class="app-eyebrow" style="color:var(--green)">ALWAYS FREE</div>
            <div class="serif" style="font-size:24px;margin:2px 0">Students &amp; Teachers</div>
            <div class="app-pos" style="line-height:1.5">Everything you expect in a study app, without ads or paywalls.</div>
            <ul class="dk-plan-list">
              <li>${ms('check_circle', 'ms-xs')} Daily words matched to your grade &amp; interests</li>
              <li>${ms('check_circle', 'ms-xs')} 24 full-text classics + chapter reader</li>
              <li>${ms('check_circle', 'ms-xs')} Flashcards, recall quizzes &amp; iOS lock-screen reminders</li>
              <li>${ms('check_circle', 'ms-xs')} 6-character class join codes for teachers</li>
            </ul>
          </div>
          <div class="app-card dk-plan-card district">
            <div class="app-eyebrow" style="color:var(--red)">FOR SCHOOLS &amp; DISTRICTS</div>
            <div class="serif" style="font-size:24px;margin:2px 0">District Plan</div>
            <div class="app-pos" style="line-height:1.5">Built for entire school districts syncing curriculum across classrooms.</div>
            <ul class="dk-plan-list">
              <li>${ms('sync', 'ms-xs')} Multi-class book syncing across synced periods</li>
              <li>${ms('insights', 'ms-xs')} District-wide mastery &amp; retention analytics</li>
              <li>${ms('menu_book', 'ms-xs')} Shared curriculum books &amp; department pacing</li>
              <li>${ms('verified', 'ms-xs')} Priority onboarding &amp; school directory sync</li>
            </ul>
            <a href="/districts" class="app-btn p" style="text-decoration:none;margin-top:auto;align-self:flex-start;padding:10px 18px">${ms('mail', 'ms-sm')} Contact Us</a>
          </div>
        </div>
      </div>
    `
  } else if (dEntryMode === 'login') {
    bodyContent = `
      <div class="dk-login-wrap">
        <div class="app-card dk-auth-card" style="max-width:440px;width:100%">
          <div class="app-eyebrow" style="color:var(--red)">WELCOME BACK</div>
          <div class="serif" style="font-size:30px;line-height:1.15">Sign in to Vocabulum</div>
          <div class="app-pos" style="line-height:1.45">Sync your saved words, classes, and reminders across iPhone and Desktop.</div>
          <button class="app-btn" id="dkEntGoogleBtn" style="width:100%;padding:12px 14px;font-weight:600">
            <svg viewBox="0 0 24 24" width="17" height="17" style="flex:none"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-6-2.2-7-5.1H1.1v3.1C3.1 21.3 7.2 24 12 24z"/><path fill="#FBBC05" d="M5 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V6.8H1.1C.4 8.3 0 10.1 0 12s.4 3.7 1.1 5.2L5 14.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.2 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.8L5 9.9c1-3 3.8-5.1 7-5.1z"/></svg>
            Continue with Google
          </button>
          ${DB?.isPasskeySupported?.() ? `
            <button class="app-btn" id="dkEntPasskeyBtn" style="width:100%;padding:11px 14px;font-weight:600">${ms('fingerprint', 'ms-sm')} Sign in with Passkey</button>
          ` : ''}
          <div class="dk-divider"><span>or with email</span></div>
          <div class="app-seg" style="margin-bottom:2px">
            <button type="button" class="${dLoginMethod === 'password' ? 'on' : ''}" data-dk-lm="password">${ms('lock', 'ms-xs')}Password</button>
            <button type="button" class="${dLoginMethod === 'code' ? 'on' : ''}" data-dk-lm="code">${ms('pin', 'ms-xs')}Email Code</button>
          </div>
          ${dLoginMethod === 'password' ? `
            <input class="app-input" id="dkEntEmail" type="email" placeholder="Email address" value="${escapeHtml(dPrefillLoginEmail)}">
            <input class="app-input" id="dkEntPass" type="password" placeholder="Password (6+ characters)">
            <button type="button" class="dk-inline-link" id="dkEntForgotBtn" style="align-self:flex-end;font-size:12.5px">Forgot password?</button>
            <div class="app-btns" style="margin-top:2px">
              <button class="app-btn p" id="dkEntSignIn">${ms('login', 'ms-sm')} Sign In</button>
              <button class="app-btn" id="dkEntSignUp">${ms('person_add', 'ms-sm')} Create Account</button>
            </div>
          ` : (!dOtpSentEmail ? `
            <div class="app-pos" style="font-size:12.5px;line-height:1.45">We'll email you a 6-digit one-time code to sign in without a password.</div>
            <input class="app-input" id="dkEntEmail" type="email" placeholder="Email address" value="${escapeHtml(dPrefillLoginEmail)}">
            <button class="app-btn p" id="dkEntSendOtp" style="width:100%">${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code</button>
          ` : `
            <div class="app-pos" style="font-size:12.5px;line-height:1.45">Enter the 6-digit code sent to <b>${escapeHtml(dOtpSentEmail)}</b>.</div>
            <input class="app-input" id="dkEntOtpCode" type="text" inputmode="numeric" maxlength="6" placeholder="000000" style="text-align:center;letter-spacing:0.35em;font-family:var(--mono);font-size:18px;font-weight:700">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
              <button type="button" class="dk-inline-link" id="dkEntResendOtp" ${dOtpCooldown > 0 ? 'disabled' : ''}>${dOtpCooldown > 0 ? `Resend in ${dOtpCooldown}s` : 'Resend code'}</button>
              <button type="button" class="dk-inline-link" id="dkEntChangeOtpEmail">Use another email</button>
            </div>
            <button class="app-btn p" id="dkEntVerifyOtp" style="width:100%">${ms('login', 'ms-sm')} Verify &amp; Sign In</button>
          `)}
          <a href="/" class="dk-guest-link" id="dkEntGuest" style="text-decoration:none;text-align:center">← Back to Home</a>
        </div>
      </div>
    `
  } else {
    const isTeacherRole = state.role === 'teacher'
    const steps = isTeacherRole ? ['Profile', 'Level & Subjects', 'Your School'] : ['Profile', 'Level & Interests', 'School']
    const teacherStages = ['Elementary', 'Middle School', 'High School', 'College']
    const chosenSubjects = Array.isArray(state.profile.subjects) ? state.profile.subjects : []
    const TEACHER_SUBJECTS = deps.TEACHER_SUBJECTS || []
    let stepPanel = ''
    if (dSetupStep === 0) {
      stepPanel = `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">Tell us about you</h2>
          <div class="app-pos" style="font-size:14px">Your username is generated automatically from your name (up to 14 letters &amp; numbers).</div>
        </div>
        <div class="dk-ob-grid-2">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div>
              <div class="app-pos" style="margin-bottom:6px">ROLE</div>
              <div class="app-seg">
                <button class="${state.role !== 'teacher' ? 'on' : ''}" data-dk-role="student">${ms('school', 'ms-xs')}Student</button>
                <button class="${state.role === 'teacher' ? 'on' : ''}" data-dk-role="teacher">${ms('co_present', 'ms-xs')}Teacher</button>
              </div>
            </div>
            <div class="name-row">
              <div>
                <div class="app-pos" style="margin-bottom:6px">FIRST NAME</div>
                <input class="app-input" id="dkObFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
              </div>
              <div>
                <div class="app-pos" style="margin-bottom:6px">LAST NAME</div>
                <input class="app-input" id="dkObLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;justify-content:flex-end">
            <div>
              <div class="app-pos" style="margin-bottom:6px">USERNAME (MAX 14 · ALPHANUMERIC)</div>
              <div style="display:flex;gap:8px;align-items:center">
                <div class="at-input-wrap" style="flex:1">
                  <span>@</span>
                  <input id="dkObUser" maxlength="14" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
                </div>
                <button class="app-btn" id="dkObRandUser" style="flex:none;padding:0 14px;height:44px" title="Randomize username">${ms('casino', 'ms-sm')} Randomize</button>
              </div>
            </div>
            <div id="dkObUserStatus" class="app-pos" style="font-size:12px;min-height:16px">First initial + last name + number, or type your own.</div>
          </div>
        </div>
      `
    } else if (dSetupStep === 1) {
      stepPanel = isTeacherRole ? `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">What grade level &amp; subjects do you teach?</h2>
          <div class="app-pos" style="font-size:14px">Vocabulum configures your Teacher Studio and class templates around what you teach.</div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:8px">PRIMARY GRADE LEVEL TAUGHT</div>
          <div class="dk-stage-row" style="grid-template-columns:repeat(4,1fr)">
            ${teacherStages.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-dk-stage="${st}" style="padding:12px 10px;font-size:14px">${st}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:8px">SUBJECTS YOU TEACH (${chosenSubjects.length} SELECTED)</div>
          <div class="dk-int-grid">
            ${TEACHER_SUBJECTS.map(subj => `<button class="interest-box ${chosenSubjects.includes(subj) ? 'on' : ''}" data-dk-subj="${escapeHtml(subj)}">${escapeHtml(subj)}</button>`).join('')}
          </div>
        </div>
      ` : `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">How well do you speak English?</h2>
          <div class="app-pos" style="font-size:14px">Vocabulum matches your daily words to your English level and interests.</div>
        </div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;flex-wrap:wrap">
            <div class="app-pos">ENGLISH PROFICIENCY</div>
            <button class="app-btn" id="dkObPlaceQuizBtn" type="button" style="flex:none;padding:6px 12px;font-size:12.5px">${ms('quiz', 'ms-xs')} Not sure? Take a 10-question placement quiz</button>
          </div>
          <div class="dk-stage-row">
            ${STAGES.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-dk-stage="${st}" style="padding:12px 10px;font-size:14px">${st}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:8px">INTERESTS (${chosen.length} SELECTED)</div>
          <div class="dk-int-grid">
            ${INTEREST_OPTIONS.map(opt => `<button class="interest-box ${chosen.includes(opt.id) ? 'on' : ''}" data-dk-int="${opt.id}">${escapeHtml(opt.label)}</button>`).join('')}
          </div>
        </div>
      `
    } else {
      stepPanel = `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">${isTeacherRole ? 'Where do you teach?' : 'Connect your school'}</h2>
          <div class="app-pos" style="font-size:14px">${isTeacherRole ? 'Search 95,000+ U.S. schools & colleges and optionally add your classroom/department.' : 'Optional. Search 95,000+ U.S. schools & colleges by name, district, or state.'}</div>
        </div>
        <div style="display:flex;gap:10px;max-width:560px">
          <input class="app-input" id="dkObSchInp" placeholder="Search school, district, or state..." value="${escapeHtml(dSchoolQ)}">
          <button class="app-btn p" id="dkObSchBtn" style="flex:none;padding:0 22px">Search</button>
        </div>
        ${isTeacherRole ? `
          <div style="max-width:560px">
            <div class="app-pos" style="margin-bottom:5px">ROOM / DEPARTMENT (OPTIONAL)</div>
            <input class="app-input" id="dkObRoom" placeholder="e.g. Room 204 · English Department" value="${escapeHtml(state.profile.room || '')}">
          </div>
        ` : ''}
        ${dSchoolErr ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(dSchoolErr)}</div>` : ''}
        <div class="school-results" style="max-height:240px;max-width:560px">
          ${dSchoolRes.map((s, i) => `
            <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-dk-sch="${i}">
              <div><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.city)}</small></div>
            </button>
          `).join('')}
        </div>
      `
    }

    bodyContent = `
      <div class="dk-ob-wrap">
        <div class="dk-ob-steps">
          ${steps.map((label, i) => `
            <div class="dk-ob-step ${i === dSetupStep ? 'on' : (i < dSetupStep ? 'done' : '')}">
              <span class="dk-ob-num">${i < dSetupStep ? '✓' : i + 1}</span>
              <span>${label}</span>
            </div>
          `).join('')}
        </div>
        <div class="app-card dk-ob-card">
          ${stepPanel}
          <div class="dk-ob-foot">
            <button class="app-btn" id="dkObBack" style="flex:none;padding:11px 22px">${dSetupStep === 0 ? '← Sign In' : 'Back'}</button>
            <button class="app-btn p" id="dkObNext" style="flex:none;padding:11px 26px">${dSetupStep === 2 ? (state.profile.school ? 'Launch Vocabulum →' : 'Skip & Launch →') : 'Continue →'}</button>
          </div>
        </div>
      </div>
    `
  }

  shell.innerHTML = `
    <div class="dk-landing">
      <header class="dk-land-nav">
        <a href="/" class="dk-land-brand" id="dkLandHomeLogo" style="text-decoration:none;color:inherit">
          ${getWordmarkHtml(40)}
        </a>
        <div style="display:flex;align-items:center;gap:10px">
          <button class="app-btn" id="dkLandTheme" style="flex:none;padding:8px 12px">${ms(state.theme === 'mesa' ? 'landscape' : (state.theme === 'dark' ? 'dark_mode' : (state.theme === 'light' ? 'light_mode' : 'contrast')), 'ms-sm')}</button>
          <a href="/" class="app-btn ${dEntryMode === 'home' ? 'p' : ''}" id="dkLandHomeTab" style="flex:none;padding:8px 15px;text-decoration:none">Home</a>
          <a href="/login" class="app-btn ${dEntryMode === 'login' ? 'p' : ''}" id="dkLandLoginTab" style="flex:none;padding:8px 15px;text-decoration:none">Sign In</a>
        </div>
      </header>
      ${bodyContent}
      <footer class="dk-land-footer">
        <span>© 2026 Vocabulum · FERPA, COPPA &amp; 50-State Student Privacy Compliant</span>
        <div style="display:flex;gap:16px">
          <a href="/privacy" id="dkFootPrivacy">Privacy Policy</a>
          <a href="/terms" id="dkFootTerms">Terms of Service</a>
        </div>
      </footer>
    </div>
  `

  const goEntry = (mode, url) => e => {
    if (e) e.preventDefault()
    dEntryMode = mode
    dForceEntry = mode !== 'home' || state.onboarded
    if (mode === 'setup') dSetupStep = 0
    pushDesktopUrl(url)
    render()
  }
  shell.querySelector('#dkLandTheme').onclick = () => {
    const order = ['light', 'dark', 'mesa']
    const cur = state.theme === 'system'
      ? (window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light')
      : (state.theme || 'light')
    state.theme = order[(order.indexOf(cur) + 1) % order.length]
    saveState(); applyTheme(); render()
  }
  shell.querySelector('#dkLandHomeLogo').onclick = goEntry('home', '/')
  shell.querySelector('#dkLandHomeTab').onclick = goEntry('home', '/')
  shell.querySelector('#dkLandLoginTab').onclick = goEntry('login', '/login')
  const heroStart = shell.querySelector('#dkHeroStart')
  if (heroStart) heroStart.onclick = goEntry('login', '/login')
  const heroLogin = shell.querySelector('#dkHeroLogin')
  if (heroLogin) heroLogin.onclick = goEntry('login', '/login')
  const prevSp = shell.querySelector('#dkPrevSpeak')
  if (prevSp) prevSp.onclick = e => speakWord('Supercilious', e.currentTarget)
  const fPriv = shell.querySelector('#dkFootPrivacy')
  if (fPriv) fPriv.onclick = goEntry('privacy', '/privacy')
  const fTerms = shell.querySelector('#dkFootTerms')
  if (fTerms) fTerms.onclick = goEntry('terms', '/terms')

  if (dEntryMode === 'terms' || dEntryMode === 'privacy') {
    const lBack = shell.querySelector('#dkLegalBack')
    if (lBack) lBack.onclick = () => {
      if (authed && state.onboarded) {
        dForceEntry = false
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        render()
      } else {
        dEntryMode = 'home'; dForceEntry = false; pushDesktopUrl('/'); render()
      }
    }
    const lPriv = shell.querySelector('#dkLegalPrivTab')
    if (lPriv) lPriv.onclick = goEntry('privacy', '/privacy')
    const lTerms = shell.querySelector('#dkLegalTermsTab')
    if (lTerms) lTerms.onclick = goEntry('terms', '/terms')
    return
  } else if (dEntryMode === 'home') {
    return
  } else if (dEntryMode === 'login') {
    const pkBtn = shell.querySelector('#dkEntPasskeyBtn')
    if (pkBtn) pkBtn.onclick = async () => {
      pkBtn.disabled = true
      const res = await DB.signInWithPasskey()
      pkBtn.disabled = false
      if (res.error) return showToast(res.error)
      const remote = await DB.pullUserState()
      if (remote && remote.profile) {
        Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
      }
      state.onboarded = true
      dForceEntry = false
      pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
      saveState(); renderAll(); showToast('Signed in with Passkey')
    }
    const gBtn = shell.querySelector('#dkEntGoogleBtn')
    gBtn.onclick = async () => {
      gBtn.disabled = true
      const res = await DB.signInWithGoogle()
      if (res.error) { gBtn.disabled = false; showToast(res.error) }
    }
    shell.querySelectorAll('[data-dk-lm]').forEach(btn => {
      btn.onclick = () => {
        const em = shell.querySelector('#dkEntEmail')?.value
        if (em) dPrefillLoginEmail = em
        dLoginMethod = btn.dataset.dkLm
        if (dLoginMethod === 'password') dOtpSentEmail = ''
        render()
      }
    })
    const startDkOtpTimer = () => {
      clearInterval(dOtpTimer)
      dOtpCooldown = 45
      dOtpTimer = setInterval(() => {
        dOtpCooldown--
        const rb = document.getElementById('dkEntResendOtp')
        if (dOtpCooldown <= 0) {
          clearInterval(dOtpTimer)
          dOtpTimer = null
          if (rb) { rb.disabled = false; rb.textContent = 'Resend code' }
        } else if (rb) {
          rb.disabled = true
          rb.textContent = `Resend in ${dOtpCooldown}s`
        }
      }, 1000)
    }
    const sendOtpBtn = shell.querySelector('#dkEntSendOtp')
    if (sendOtpBtn) sendOtpBtn.onclick = async () => {
      const email = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      if (!email || !email.includes('@')) return showToast('Enter a valid email address')
      dPrefillLoginEmail = email
      sendOtpBtn.disabled = true; sendOtpBtn.textContent = 'Sending...'
      const res = await DB.sendEmailOtp(email)
      sendOtpBtn.disabled = false
      if (res.error) { sendOtpBtn.innerHTML = `${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code`; return showToast(res.error) }
      dOtpSentEmail = email
      startDkOtpTimer()
      render()
      showToast('6-digit sign-in code sent to your email')
    }
    const resendOtpBtn = shell.querySelector('#dkEntResendOtp')
    if (resendOtpBtn) resendOtpBtn.onclick = async () => {
      if (dOtpCooldown > 0 || !dOtpSentEmail) return
      resendOtpBtn.disabled = true
      const res = await DB.sendEmailOtp(dOtpSentEmail)
      if (res.error) { resendOtpBtn.disabled = false; return showToast(res.error) }
      startDkOtpTimer()
      showToast('New code sent')
    }
    const chgOtpEm = shell.querySelector('#dkEntChangeOtpEmail')
    if (chgOtpEm) chgOtpEm.onclick = () => { dOtpSentEmail = ''; clearInterval(dOtpTimer); dOtpCooldown = 0; render() }
    const verOtpBtn = shell.querySelector('#dkEntVerifyOtp')
    if (verOtpBtn) verOtpBtn.onclick = async () => {
      const code = (shell.querySelector('#dkEntOtpCode')?.value || '').trim()
      if (code.length < 6) return showToast('Enter the 6-digit code')
      verOtpBtn.disabled = true; verOtpBtn.textContent = 'Verifying...'
      const res = await DB.verifyEmailOtp(dOtpSentEmail, code)
      verOtpBtn.disabled = false
      if (res.error) { verOtpBtn.innerHTML = `${ms('login', 'ms-sm')} Verify & Sign In`; return showToast(res.error) }
      dOtpSentEmail = ''; clearInterval(dOtpTimer); dOtpCooldown = 0
      const remote = await DB.pullUserState()
      if (remote && remote.profile) {
        Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
      }
      if (state.onboarded) {
        dForceEntry = false
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        saveState(); renderAll(); showToast('Signed in')
      } else {
        dEntryMode = 'setup'; dSetupStep = 0; dForceEntry = true
        pushDesktopUrl('/setup')
        saveState(); render(); showToast('Signed in! Finish your profile')
      }
    }
    const dkSignInBtn = shell.querySelector('#dkEntSignIn')
    if (dkSignInBtn) dkSignInBtn.onclick = async e => {
      const email = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      const pass = shell.querySelector('#dkEntPass')?.value || ''
      if (!email || pass.length < 6) return showToast('Enter email & 6+ char password')
      const btn = e.currentTarget
      btn.disabled = true
      const res = await DB.signIn(email, pass)
      btn.disabled = false
      if (res.error) return showToast(res.error)
      const finishDeskSignIn = async () => {
        const remote = await DB.pullUserState()
        if (remote && remote.profile) {
          Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
        } else {
          await DB.pushUserState(state)
        }
        state.onboarded = true
        dForceEntry = false
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        saveState(); renderAll(); showToast('Signed in')
      }
      if (res.mfaRequired) {
        deps.openMfaChallengeModal?.(finishDeskSignIn)
        return
      }
      await finishDeskSignIn()
    }
    const dkSignUpBtn = shell.querySelector('#dkEntSignUp')
    if (dkSignUpBtn) dkSignUpBtn.onclick = async e => {
      const email = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      const pass = shell.querySelector('#dkEntPass')?.value || ''
      if (!email || pass.length < 6) return showToast('Enter email & 6+ char password')
      const btn = e.currentTarget
      btn.disabled = true
      const res = await DB.signUp(email, pass)
      btn.disabled = false
      if (res.error) return showToast(res.error)
      if (res.needsConfirm) {
        showToast('Check your email to confirm your account')
      } else {
        dEntryMode = 'setup'; dSetupStep = 0; pushDesktopUrl('/setup'); render()
        showToast('Account created. Finish setup')
      }
    }
    const forgotBtn = shell.querySelector('#dkEntForgotBtn')
    if (forgotBtn) forgotBtn.onclick = () => {
      const em = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      deps.openForgotPasswordModal?.(em)
    }
    shell.querySelector('#dkEntGuest').onclick = e => {
      e.preventDefault()
      dEntryMode = 'home'; dForceEntry = false; pushDesktopUrl('/'); render()
    }
  } else {
    shell.querySelectorAll('[data-dk-role]').forEach(b => {
      b.onclick = () => { state.role = b.dataset.dkRole; saveState(); render() }
    })
    const uStatus = shell.querySelector('#dkObUserStatus')
    let dkUserTimer = null
    const checkDkUser = async (val) => {
      const clean = cleanUsername(val)
      if (!clean) {
        if (uStatus) { uStatus.style.color = ''; uStatus.textContent = 'First initial + last name + number, or type your own.' }
        return true
      }
      if (uStatus) { uStatus.style.color = 'var(--mute)'; uStatus.textContent = 'Checking availability...' }
      const avail = await DB.isUsernameAvailable(clean)
      if (uInp && cleanUsername(uInp.value) !== clean) return avail
      if (uStatus) {
        uStatus.style.color = avail ? 'var(--green)' : 'var(--red)'
        uStatus.textContent = avail ? `@${clean} is available` : `@${clean} is already taken`
      }
      return avail
    }

    const syncAutoUser = () => {
      if (dUserManualEdit) return
      if (state.profile.firstName || state.profile.lastName) {
        state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
        const u = shell.querySelector('#dkObUser')
        if (u) u.value = state.profile.username
      }
    }
    const fInp = shell.querySelector('#dkObFirst')
    if (fInp) fInp.oninput = e => { state.profile.firstName = e.target.value; syncAutoUser(); saveState() }
    const lInp = shell.querySelector('#dkObLast')
    if (lInp) lInp.oninput = e => { state.profile.lastName = e.target.value; syncAutoUser(); saveState() }
    const uInp = shell.querySelector('#dkObUser')
    if (uInp) uInp.oninput = e => {
      dUserManualEdit = true
      state.profile.username = cleanUsername(e.target.value)
      e.target.value = state.profile.username
      saveState()
      clearTimeout(dkUserTimer)
      dkUserTimer = setTimeout(() => checkDkUser(state.profile.username), 300)
    }
    const randU = shell.querySelector('#dkObRandUser')
    if (randU) randU.onclick = async () => {
      dUserManualEdit = false
      let picked = generateUsername(state.profile.firstName, state.profile.lastName)
      for (let i = 0; i < 5; i++) {
        const cand = generateUsername(state.profile.firstName, state.profile.lastName)
        if (await DB.isUsernameAvailable(cand)) { picked = cand; break }
      }
      state.profile.username = picked
      if (uInp) uInp.value = state.profile.username
      saveState()
      checkDkUser(state.profile.username)
    }
    const dkPlaceBtn = shell.querySelector('#dkObPlaceQuizBtn')
    if (dkPlaceBtn) dkPlaceBtn.onclick = () => deps.openLevelCalibrationModal?.(() => render())

    shell.querySelectorAll('[data-dk-stage]').forEach(b => {
      b.onclick = () => { state.profile.ageGroup = b.dataset.dkStage; saveState(); render() }
    })
    shell.querySelectorAll('[data-dk-int]').forEach(b => {
      b.onclick = () => { toggleInterest(b.dataset.dkInt); render() }
    })
    shell.querySelectorAll('[data-dk-subj]').forEach(b => {
      b.onclick = () => { deps.toggleTeacherSubject?.(b.dataset.dkSubj); render() }
    })
    const dkRoomInp = shell.querySelector('#dkObRoom')
    if (dkRoomInp) dkRoomInp.oninput = e => { state.profile.room = e.target.value; saveState() }
    const schInp = shell.querySelector('#dkObSchInp')
    const schBtn = shell.querySelector('#dkObSchBtn')
    const runSch = async () => {
      dSchoolQ = (schInp?.value || '').trim()
      const { results, error } = await SCHOOLS.searchSchools(dSchoolQ, 5)
      dSchoolRes = results; dSchoolErr = error; render()
    }
    if (schInp) schInp.onkeydown = e => { if (e.key === 'Enter') runSch() }
    if (schBtn) schBtn.onclick = runSch
    shell.querySelectorAll('[data-dk-sch]').forEach(b => {
      b.onclick = () => {
        const s = dSchoolRes[Number(b.dataset.dkSch)]
        if (!s) return
        state.profile.school = s.name; state.profile.schoolCity = s.city; state.schoolConnected = true
        saveState(); render()
      }
    })
    shell.querySelector('#dkObBack').onclick = () => {
      if (dSetupStep === 0) { dEntryMode = 'login'; pushDesktopUrl('/login'); render() }
      else { dSetupStep--; render() }
    }
    shell.querySelector('#dkObNext').onclick = async () => {
      if (dSetupStep === 0 && state.profile.username) {
        const avail = await checkDkUser(state.profile.username)
        if (!avail) {
          showToast(`@${state.profile.username} is already taken`)
          return
        }
      }
      if (dSetupStep < 2) { dSetupStep++; render() }
      else {
        state.onboarded = true; dForceEntry = false; saveState()
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        if (DB?.getUser()) DB.pushUserState(state)
        renderAll()
      }
    }
  }
}

let dPrefillLoginEmail = ''

function openAccountSwitcherPopover(anchorBtn) {
  const existing = document.getElementById('acctPopMenu')
  if (existing) { existing.remove(); return }
  if (!deps) return
  const { getState, getDisplayName, DB, ms, escapeHtml, showToast } = deps
  const state = getState()
  const curUser = DB?.getUser?.()
  const curEmail = String(curUser?.email || '').toLowerCase()
  if (curEmail) {
    DB?.rememberKnownAccount?.({
      email: curEmail,
      name: getDisplayName(),
      username: state.profile.username || '',
      avatar: state.profile.avatar || ''
    })
  }

  const menu = document.createElement('div')
  menu.id = 'acctPopMenu'
  menu.className = 'acct-pop-menu'

  const closePop = () => {
    menu.remove()
    document.removeEventListener('mousedown', onOutside)
    document.removeEventListener('keydown', onEsc)
  }
  const onOutside = e => {
    if (!menu.contains(e.target) && (!anchorBtn || !anchorBtn.contains(e.target))) closePop()
  }
  const onEsc = e => { if (e.key === 'Escape') closePop() }

  const renderPop = () => {
    const known = (DB?.getKnownAccounts?.() || []).filter(a => a.email !== curEmail)
    menu.innerHTML = `
      <div class="acct-pop-head">
        <div class="avatar-btn ${state.profile.avatar ? 'has-photo' : ''}" style="width:34px;height:34px;flex:none;cursor:default">
          ${state.profile.avatar ? `<img src="${escapeHtml(state.profile.avatar)}" alt="">` : ms('person', 'ms-xs')}
        </div>
        <div style="min-width:0;flex:1">
          <div style="font-weight:700;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(getDisplayName())}</div>
          <div class="app-pos" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(curEmail || 'Signed in')}</div>
        </div>
      </div>
      ${known.length ? `
        <div class="acct-pop-div"></div>
        <div class="acct-pop-lbl">Switch Account</div>
        ${known.map(a => `
          <div class="acct-pop-opt" data-sw-acct="${escapeHtml(a.email)}">
            <div class="avatar-btn ${a.avatar ? 'has-photo' : ''}" style="width:26px;height:26px;flex:none;cursor:default">
              ${a.avatar ? `<img src="${escapeHtml(a.avatar)}" alt="">` : ms('person', 'ms-xs')}
            </div>
            <div style="min-width:0;flex:1">
              <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(a.name || a.email)}</div>
              <div class="app-pos" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(a.email)}</div>
            </div>
            <button type="button" class="acct-pop-rm" data-forget-acct="${escapeHtml(a.email)}" title="Forget on this device">${ms('close', 'ms-xs')}</button>
          </div>
        `).join('')}
      ` : ''}
      <div class="acct-pop-div"></div>
      <button type="button" class="acct-pop-btn" id="acctPopAdd">${ms('person_add', 'ms-xs')} Add Account</button>
      <button type="button" class="acct-pop-btn danger" id="acctPopOut">${ms('logout', 'ms-xs')} Sign Out</button>
    `
    menu.querySelectorAll('[data-forget-acct]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        DB?.forgetKnownAccount?.(btn.dataset.forgetAcct)
        renderPop()
      }
    })
    menu.querySelectorAll('[data-sw-acct]').forEach(row => {
      row.onclick = async e => {
        if (e.target.closest('[data-forget-acct]')) return
        const targetEmail = row.dataset.swAcct
        const targetAcct = (DB?.getKnownAccounts?.() || []).find(a => a.email === targetEmail)
        const targetLabel = targetAcct?.name || targetEmail
        closePop()

        const overlay = document.createElement('div')
        overlay.id = 'acctSwitchLoader'
        overlay.className = 'acct-switch-loader'
        overlay.innerHTML = `
          <div class="acct-switch-card">
            <div class="acct-switch-visual">
              <div class="acct-switch-ring"></div>
              ${targetAcct?.avatar
                ? `<img src="${escapeHtml(targetAcct.avatar)}" alt="" class="acct-switch-av">`
                : `<img src="${deps.getSealLogoUrl(192)}" alt="Vocabulum" class="acct-switch-seal">`}
            </div>
            <div class="serif acct-switch-title">Switching account</div>
            <div class="acct-switch-who">${escapeHtml(targetLabel)}</div>
            <div class="acct-switch-sub" id="acctSwitchSub">Unlocking encrypted session...</div>
          </div>
        `
        document.body.appendChild(overlay)
        requestAnimationFrame(() => overlay.classList.add('open'))

        const setSub = msg => {
          const el = overlay.querySelector('#acctSwitchSub')
          if (el) el.textContent = msg
        }
        const closeLoader = () => {
          overlay.classList.remove('open')
          setTimeout(() => overlay.remove(), 220)
        }

        try {
          const sw = await DB?.switchToVaultAccount?.(targetEmail)
          if (sw?.ok) {
            setSub('Loading your workspace...')
            const remote = await DB.pullUserState()
            if (remote && remote.profile) {
              Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
            }
            dOpenClassId = null; dOpenStuClassId = null; dOpenSavedColl = null; activeDetailId = null
            deps.saveState?.()
            deps.applyTheme?.()
            pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
            deps.renderAll?.()
            showToast(`Switched to ${deps.getDisplayName?.() || targetEmail}`)
            return
          }
          setSub('Redirecting to sign in...')
          dPrefillLoginEmail = targetEmail
          await DB?.signOut?.()
          dEntryMode = 'login'
          dForceEntry = true
          pushDesktopUrl('/login')
          render()
          showToast(sw?.expired ? `Session expired after 7 days - sign in as ${targetEmail}` : `Sign in as ${targetEmail}`)
        } finally {
          closeLoader()
        }
      }
    })
    menu.querySelector('#acctPopAdd').onclick = async () => {
      closePop()
      await DB?.saveCurrentSessionToVault?.()
      dPrefillLoginEmail = ''
      await DB?.signOut?.()
      dEntryMode = 'login'
      dForceEntry = true
      pushDesktopUrl('/login')
      render()
      showToast('Sign in or create a new account')
    }
    menu.querySelector('#acctPopOut').onclick = async () => {
      closePop()
      if (curEmail) await DB?.removeVaultAccount?.(curEmail)
      dPrefillLoginEmail = ''
      await DB?.signOut?.()
      onSignOut()
      showToast('Signed out')
    }
  }

  renderPop()
  document.body.appendChild(menu)
  if (anchorBtn) {
    const r = anchorBtn.getBoundingClientRect()
    const mRect = menu.getBoundingClientRect()
    const left = Math.max(12, Math.min(window.innerWidth - mRect.width - 12, r.left))
    const top = Math.max(12, r.top - mRect.height - 10)
    menu.style.left = `${left}px`
    menu.style.top = `${top}px`
  }
  setTimeout(() => {
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEsc)
  }, 0)
}

function openCommandPalette() {
  const existing = document.getElementById('cmdPaletteBd')
  if (existing) { existing.remove(); return }
  if (!deps) return
  const { getState, saveState, getAllWords, getFeedWords, openPracticeMenu, openRemindersModal, openOverlay, applyTheme, ms, escapeHtml } = deps
  const state = getState()
  const isTeacher = state.role === 'teacher'

  const actions = [
    ...(!isTeacher ? [
      { id: 'act-home', group: 'Navigate', icon: 'home', label: 'Go to Home', sub: "Today's Words", run: () => { state.tab = 'home'; saveState(); render() } },
      { id: 'act-saved', group: 'Navigate', icon: 'bookmark', label: 'Go to Saved Sets', sub: 'Your saved vocabulary', run: () => { state.tab = 'saved'; saveState(); render() } },
      { id: 'act-classes', group: 'Navigate', icon: 'groups', label: 'Go to Classes', sub: 'Joined classes & classics', run: () => { state.tab = 'curriculum'; saveState(); render() } },
      { id: 'act-profile', group: 'Navigate', icon: 'person', label: 'Go to Profile', sub: 'Activity, streak & interests', run: () => { state.tab = 'profile'; saveState(); render() } },
      { id: 'act-prac', group: 'Actions', icon: 'school', label: 'Practice Words', sub: 'Flashcards or custom quiz', run: () => { const f = getFeedWords(); if (f.length) openPracticeMenu(f.map(w => w.id), "Today's Words") } },
      { id: 'act-rem', group: 'Actions', icon: 'notifications_active', label: 'Daily Reminders', sub: 'Schedule push notifications', run: () => openRemindersModal() },
      { id: 'act-pause', group: 'Actions', icon: 'pause_circle', label: 'Pause / Resume Streak', sub: '7-day pause bank', run: () => deps.openStreakPauseModal?.() }
    ] : [
      { id: 'act-tcls', group: 'Navigate', icon: 'groups', label: 'Your Classrooms', sub: 'Manage classes & rosters', run: () => { state._deskTeacherTab = 'classes'; saveState(); render() } },
      { id: 'act-tadd', group: 'Navigate', icon: 'add_circle', label: 'Assign Words', sub: 'Pick a book chapter or add words', run: () => { state._deskTeacherTab = 'add'; saveState(); render() } },
      { id: 'act-tnew', group: 'Actions', icon: 'add', label: 'Add New Class', sub: 'Create manually or import from Google Classroom', run: () => deps.openAddClassWizard?.() }
    ]),
    { id: 'act-theme', group: 'Actions', icon: 'contrast', label: 'Cycle Theme (System / Light / Dark / Mesa)', sub: `Current: ${state.theme || 'system'}`, run: () => { const ord = ['system', 'light', 'dark', 'mesa']; state.theme = ord[(ord.indexOf(state.theme || 'system') + 1) % ord.length]; saveState(); applyTheme(); render() } },
    { id: 'act-settings', group: 'Navigate', icon: 'settings', label: 'Open Full Settings', sub: 'Account, appearance & sync', run: () => openFullSettings('account') }
  ]

  const allWords = getAllWords()
  const bd = document.createElement('div')
  bd.id = 'cmdPaletteBd'
  bd.className = 'cmd-pal-bd'
  bd.innerHTML = `
    <div class="cmd-pal-box" role="dialog" aria-label="Command Palette">
      <div class="cmd-pal-head">
        ${ms('search', 'ms-sm ms-mute')}
        <input id="cmdPalInp" placeholder="Jump to a word, page, or action..." autocomplete="off">
        <span class="kbd-hint">Esc</span>
      </div>
      <div class="cmd-pal-list" id="cmdPalList"></div>
    </div>
  `
  document.body.appendChild(bd)

  const inp = bd.querySelector('#cmdPalInp')
  const listEl = bd.querySelector('#cmdPalList')
  let curItems = []
  let selIdx = 0

  const buildList = () => {
    const q = (inp.value || '').trim().toLowerCase()
    const matchedActions = q
      ? actions.filter(a => a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q))
      : actions
    const matchedWords = q.length >= 1
      ? allWords.filter(w => w.word.toLowerCase().includes(q) || (w.def || '').toLowerCase().includes(q)).slice(0, 8).map(w => ({
          id: 'w-' + w.id,
          group: 'Words',
          icon: 'spellcheck',
          label: w.word,
          sub: `${w.pos ? w.pos + ' · ' : ''}${String(w.def || '').slice(0, 72)}`,
          run: () => openOverlay({ type: 'detail', wordId: w.id })
        }))
      : []
    curItems = [...matchedActions.slice(0, 8), ...matchedWords]
    selIdx = Math.min(selIdx, Math.max(0, curItems.length - 1))
    if (!curItems.length) {
      listEl.innerHTML = `<div class="app-pos" style="padding:18px;text-align:center">No matching words or actions</div>`
      return
    }
    listEl.innerHTML = curItems.map((it, i) => `
      <button type="button" class="cmd-pal-row ${i === selIdx ? 'on' : ''}" data-cp-idx="${i}">
        ${ms(it.icon, 'ms-sm')}
        <div style="min-width:0;flex:1">
          <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(it.label)}</div>
          <div class="app-pos" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(it.sub)}</div>
        </div>
        <span class="app-pos" style="font-size:11px;flex:none">${escapeHtml(it.group)}</span>
      </button>
    `).join('')
    listEl.querySelectorAll('[data-cp-idx]').forEach(btn => {
      btn.onclick = () => {
        const item = curItems[Number(btn.dataset.cpIdx)]
        bd.remove()
        if (item) item.run()
      }
    })
  }

  bd.onclick = e => { if (e.target === bd) bd.remove() }
  inp.oninput = () => { selIdx = 0; buildList() }
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (curItems.length) { selIdx = (selIdx + 1) % curItems.length; buildList() }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (curItems.length) { selIdx = (selIdx - 1 + curItems.length) % curItems.length; buildList() }
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = curItems[selIdx]
      bd.remove()
      if (item) item.run()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      bd.remove()
    }
  }
  buildList()
  requestAnimationFrame(() => inp.focus())
}

function openHome() {
  dEntryMode = 'home'
  dForceEntry = false
  pushDesktopUrl('/')
  render()
}

function openLegal(type) {
  dEntryMode = type === 'terms' ? 'terms' : 'privacy'
  dForceEntry = true
  pushDesktopUrl(type === 'terms' ? '/terms' : '/privacy')
  render()
}

function openFullSettings(tab = 'account') {
  window.location.href = `/settings?tab=${encodeURIComponent(tab || 'account')}`
}

function onSignOut() {
  dEntryMode = 'home'
  dForceEntry = false
  pushDesktopUrl('/')
  render()
}

window.VOCABULUM_DESKTOP = { init, render, isDesktopViewport, openHome, openLegal, openFullSettings, onSignOut }
})()
