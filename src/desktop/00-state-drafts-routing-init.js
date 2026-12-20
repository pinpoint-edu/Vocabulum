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
let dMobDrawerOpen = false

function isPhoneViewport() {
  return window.innerWidth < 860 || window.navigator.standalone === true
}

function isDesktopViewport() {
  return true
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

  // Interactive 1:1 finger-tracking phone gestures (drawer, bottom sheets, detail overlay; no tab-swipe)
  let gStartX = 0, gStartY = 0, gStartT = 0, gMode = '', gLocked = false
  let gEl = null, gBd = null, gWidth = 244, gCurD = 0

  document.addEventListener('touchstart', e => {
    if (!isPhoneViewport() || !e.touches[0]) return
    const t = e.touches[0]
    gStartX = t.clientX
    gStartY = t.clientY
    gStartT = Date.now()
    gMode = ''
    gLocked = false
    gEl = null
    gBd = null
    gCurD = 0

    // 1. Bottom sheet live pull-down (with subtle upward rubber-band)
    const bd = document.getElementById('sheetBackdrop')
    if (bd && bd.classList.contains('open')) {
      const sh = document.getElementById('sheet')
      const sc = sh?.querySelector('.sheet-content')
      const onGrab = Boolean(e.target?.closest?.('.sheet-grabber'))
      if (sh && (onGrab || !sc || sc.scrollTop <= 2)) {
        gMode = 'sheet'
        gEl = sh
        gBd = bd
      }
      return
    }

    // 2. Word detail overlay live left-edge swipe-back
    const ov = document.getElementById('overlayView')
    if (ov && ov.classList.contains('open')) {
      if (gStartX <= 34) {
        gMode = 'overlay-back'
        gEl = ov
        gWidth = Math.max(280, window.innerWidth)
      }
      return
    }

    if (e.target?.closest?.('.mob-dock, .cls-hscroll-row, input, textarea, select')) return

    // 3. Slide-out drawer live edge-drag open / drag close
    const sb = document.querySelector('#desktopShell .dk-sidebar')
    const dbd = document.getElementById('dkMobDrawerBd')
    if (!sb) return
    gWidth = Math.max(200, sb.getBoundingClientRect().width || 244)
    if (dMobDrawerOpen) {
      gMode = 'drawer-close'
      gEl = sb
      gBd = dbd
    } else if (gStartX <= 30) {
      gMode = 'drawer-open'
      gEl = sb
      gBd = dbd
    }
  }, { passive: true })

  document.addEventListener('touchmove', e => {
    if (!gMode || !gEl || !e.touches[0]) return
    const dx = e.touches[0].clientX - gStartX
    const dy = e.touches[0].clientY - gStartY

    if (!gLocked) {
      if (Math.hypot(dx, dy) < 6) return
      if (gMode === 'sheet') {
        if (Math.abs(dy) < Math.abs(dx)) { gMode = ''; return }
      } else {
        if (Math.abs(dx) < Math.abs(dy)) { gMode = ''; return }
      }
      gLocked = true
      gEl.style.transition = 'none'
      if (gBd) gBd.style.transition = 'none'
    }

    if (gMode === 'sheet') {
      const y = dy >= 0 ? dy : dy * 0.12
      gCurD = dy
      gEl.classList.add('dragging')
      gEl.style.transform = `translateY(${y.toFixed(1)}px)`
      if (gBd && dy >= 0) {
        const prog = Math.max(0.15, 1 - dy / 340)
        gBd.style.opacity = String(prog.toFixed(3))
      }
    } else if (gMode === 'drawer-open') {
      const clamped = Math.max(0, Math.min(gWidth, dx))
      gCurD = clamped
      gEl.style.transform = `translateX(${(clamped - gWidth).toFixed(1)}px)`
      if (gBd) {
        gBd.style.pointerEvents = 'auto'
        gBd.style.opacity = (clamped / gWidth).toFixed(3)
      }
    } else if (gMode === 'drawer-close') {
      const clamped = Math.min(0, Math.max(-gWidth, dx))
      gCurD = clamped
      gEl.style.transform = `translateX(${clamped.toFixed(1)}px)`
      if (gBd) {
        gBd.style.opacity = Math.max(0, 1 + clamped / gWidth).toFixed(3)
      }
    } else if (gMode === 'overlay-back') {
      const clamped = Math.max(0, dx)
      gCurD = clamped
      gEl.style.transform = `translateX(${clamped.toFixed(1)}px)`
    }
  }, { passive: true })

  const finishGesture = () => {
    if (!gMode) return
    const dt = Math.max(16, Date.now() - gStartT)
    if (gLocked && gEl) {
      gEl.style.transition = ''
      if (gBd) { gBd.style.transition = ''; gBd.style.opacity = ''; gBd.style.pointerEvents = '' }
      if (gMode === 'sheet') {
        gEl.classList.remove('dragging')
        const vy = gCurD / dt
        if (gCurD > 80 || vy > 0.55) {
          gEl.style.transform = ''
          document.getElementById('sheetBackdrop')?.classList.remove('open', 'fullscreen-mode')
        } else {
          gEl.style.transform = ''
        }
      } else if (gMode === 'drawer-open') {
        const vx = gCurD / dt
        gEl.style.transform = ''
        dMobDrawerOpen = (gCurD > gWidth * 0.36 || vx > 0.45)
        gEl.classList.toggle('mob-open', dMobDrawerOpen)
        gBd?.classList.toggle('open', dMobDrawerOpen)
      } else if (gMode === 'drawer-close') {
        const vx = -gCurD / dt
        gEl.style.transform = ''
        dMobDrawerOpen = !((-gCurD) > gWidth * 0.32 || vx > 0.45)
        gEl.classList.toggle('mob-open', dMobDrawerOpen)
        gBd?.classList.toggle('open', dMobDrawerOpen)
      } else if (gMode === 'overlay-back') {
        const vx = gCurD / dt
        gEl.style.transform = ''
        if (gCurD > gWidth * 0.32 || vx > 0.5) {
          gEl.querySelector('.detail-back')?.click()
        }
      }
    }
    gMode = ''
    gLocked = false
    gEl = null
    gBd = null
    gCurD = 0
  }
  document.addEventListener('touchend', finishGesture, { passive: true })
  document.addEventListener('touchcancel', finishGesture, { passive: true })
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

