/* ---------- Boot ---------- */
async function init() {
  window.VOCABULUM_AUDIO.configure({ showToast })
  QUIZ.init({
    getState: () => state,
    saveState,
    getAllWords,
    getWordById,
    getWordMeta,
    highlightQuoteWord,
    renderAll,
    renderSavedPane,
    closeSheet,
    showToast,
    speakWord,
    onWordAttempt: recordWordAttempt,
    ICONS,
    ms,
    escapeHtml
  })
  window.VOCABULUM_MODALS?.init({
    getState: () => state,
    saveState,
    renderAll,
    getAllWords,
    closeSheet,
    showToast,
    speakWord,
    highlightQuoteWord,
    ICONS,
    ms,
    escapeHtml
  })
  window.VOCABULUM_DESKTOP?.init({
    getState: () => state,
    saveState,
    renderAll,
    bumpFeedShift: () => { feedShift += 1 },
    syncPublishedTeacherClasses,
    refreshTeacherMastery,
    getMasteryRows: () => tMasteryRows,
    getAppIconUrl,
    getSealLogoUrl,
    getWordmarkHtml,
    getDisplayName,
    getEffectiveClass,
    getClassMeta,
    getFeedWords,
    getAllWords,
    getWordById,
    getWordMeta,
    getCoverForWord,
    getCollectionName,
    getAssignedBooks,
    getCurriculumClasses,
    getTeacherClasses,
    getSyncedClasses,
    getIndependentLabel,
    getScheduledSlotLabel,
    isSaved,
    toggleSave,
    schoolAbbrev,
    openSettingsSheet,
    openEditProfileSheet,
    openRemindersModal,
    openInterestsSheet,
    openRecallQuiz,
    openFlashcards,
    openMixedQuiz,
    openPracticeMenu,
    openOverlay,
    speakWord,
    generateWordAudio,
    applyTheme,
    selectAppIcon,
    cleanUsername,
    generateUsername,
    toggleInterest,
    describeReminderRule,
    getMasteryRows: () => tMasteryRows,
    isMasteryLoading: () => tMasteryLoading,
    refreshTeacherMastery,
    startRealtimeClassSync,
    getStreakCount,
    getStreakPauseInfo,
    openStreakPauseModal,
    openForgotPasswordModal,
    openMfaChallengeModal,
    setWordNote,
    getDueReviewIds,
    lookupAndSavePersonalWord,
    exportMasteryCsv,
    TEACHER_SUBJECTS,
    toggleTeacherSubject,
    getStudentClasses,
    formatDueDate,
    openAddClassWizard,
    openEditClassModal,
    openEditWordModal,
    openClassSyncSheet,
    openGoogleClassroomImportModal,
    resyncGoogleClassroomRoster,
    postBookToGoogleClassroom,
    passbackClassGradesToGoogleClassroom,
    openGcAssignModal,
    openGcBellRingerModal,
    openGcGradesModal,
    syncStudentGoogleClassroom,
    getClassInviteUrl,
    copyClassInviteLink,
    regenerateClassCode,
    deleteTeacherClassById,
    leaveStudentClassById,
    addStudentToClassByEmail,
    removeStudentFromClass,
    openCreateWordModal,
    openCreateSetModal,
    deleteCustomSet,
    getWordRoots,
    getRelatedWordsByRoot,
    openLevelCalibrationModal,
    printVocabQuiz,
    refreshClassesFromRemote,
    acceptClassInvite,
    declineClassInvite,
    openClassInviteModal,
    addClassUnit,
    toggleClassUnitActive,
    deleteClassUnit,
    openDeleteUnitModal,
    assignItemUnit,
    transferUnitItems,
    transferGeneralToUnit,
    refreshTeacherRosters,
    dedupeBooksArray,
    deleteMyAccountFlow,
    openFullSettingsSheet,
    applyAppIcon,
    checkForAppUpdate,
    applyAppUpdate,
    getUpdateInfo: () => ({ updateAvailable, updateStatus }),
    getAdminStatus: () => adminStatus,
    getSubjectIcon,
    addCoTeacherToClass,
    removeCoTeacherFromClass,
    syncCoTaughtClasses,
    readCardAloud,
    toggleSlowAudio,
    openSmartboardWordModal,
    toggleClassJoinLock,
    getNotifState,
    requestNotifPermission,
    getVoiceStatus,
    getUpcomingClassAssignments,
    APP_VERSION,
    APP_BUILD,
    APP_ICONS,
    openLegalSheet,
    STAGES,
    INTEREST_OPTIONS,
    ICONS,
    ms,
    escapeHtml,
    highlightQuoteWord,
    buildBookQuoteAttributionHtml,
    getExampleSentence: (w, mask) => QUIZ?.getExampleSentence ? QUIZ.getExampleSentence(w, mask) : '',
    showToast,
    BOOKS,
    DB,
    SCHOOLS: window.VOCABULUM_SCHOOLS
  })
  registerSW()

  document.getElementById('ic-home').innerHTML = ICONS.home
  document.getElementById('ic-saved').innerHTML = ICONS.saved
  document.getElementById('ic-curr').innerHTML = ICONS.curr
  syncDockAvatar()

  initGestures()
  initCustomDropdowns()
  renderAll()
  renderOnboarding()

  // Load SF Symbols asynchronously in background so slow/offline Wi-Fi never stalls startup
  loadSFSymbols().then(() => {
    document.getElementById('ic-home').innerHTML = ICONS.home
    document.getElementById('ic-saved').innerHTML = ICONS.saved
    document.getElementById('ic-curr').innerHTML = ICONS.curr
    syncDockAvatar()
    renderAll()
  })

  const params = new URLSearchParams(location.search)
  const shareSetParam = params.get('shareSet')
  if (shareSetParam) {
    try {
      const b64 = shareSetParam.replace(/-/g, '+').replace(/_/g, '/')
      const decoded = JSON.parse(decodeURIComponent(escape(atob(b64))))
      if (decoded?.n && Array.isArray(decoded.w) && decoded.w.length) {
        try { history.replaceState(null, '', location.pathname) } catch {}
        setTimeout(() => {
          const sheet = document.getElementById('sheet')
          const bd = document.getElementById('sheetBackdrop')
          const content = document.getElementById('sheetContent')
          if (!sheet || !bd || !content) return
          const tClasses = state.role === 'teacher' ? getTeacherClasses() : []
          sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
          bd.classList.remove('fullscreen-mode')
          content.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <div>
                <div class="app-eyebrow">Shared Vocabulary Set</div>
                <div class="serif" style="font-size:23px;line-height:1.15">${escapeHtml(decoded.n)}</div>
              </div>
              <button type="button" class="sheet-icon-btn" id="impSetClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
            </div>
            <div class="app-pos">${decoded.w.length} word${decoded.w.length === 1 ? '' : 's'}${decoded.d ? ' · ' + escapeHtml(decoded.d) : ''}</div>
            <div class="shared-set-chips">
              ${decoded.w.slice(0, 8).map(x => `<span class="saved-word-pill">${escapeHtml(x[0] || '')}</span>`).join('')}
              ${decoded.w.length > 8 ? `<span class="saved-word-pill" style="opacity:.7">+${decoded.w.length - 8}</span>` : ''}
            </div>
            ${tClasses.length ? `
              <div>
                <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">IMPORT INTO CLASS</div>
                <select class="app-select" id="impSetClsSel">
                  ${tClasses.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            <div class="app-btns" style="margin-top:4px">
              <button type="button" class="app-btn" id="impSetCancel">Cancel</button>
              <button type="button" class="app-btn p" id="impSetConfirm">${ms('download', 'ms-sm')} Import Set</button>
            </div>
          `
          sheet.style.transform = ''
          bd.classList.add('open')
          content.querySelector('#impSetClose').onclick = closeSheet
          content.querySelector('#impSetCancel').onclick = closeSheet
          content.querySelector('#impSetConfirm').onclick = () => {
            const now = Date.now()
            const clsId = content.querySelector('#impSetClsSel')?.value || ''
            const builtWords = decoded.w.map((x, i) => ({
              id: 'set-' + now + '-' + i + '-' + String(x[0] || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
              word: String(x[0] || '').trim(),
              pos: String(x[1] || 'word').trim(),
              pron: '',
              def: String(x[2] || '').trim(),
              synonyms: [],
              source: decoded.n,
              loc: decoded.n,
              chapter: 'Set',
              quote: String(x[3] || '').trim(),
              schedule: 'SAVED',
              track: 'everyday',
              ...(clsId ? { classId: clsId } : {})
            })).filter(x => x.word)
            const setObj = {
              id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
              name: decoded.n,
              description: decoded.d || '',
              words: builtWords,
              classId: clsId,
              shared: Boolean(clsId),
              createdAt: now
            }
            state.customSets = [setObj, ...(state.customSets || [])]
            if (!clsId) {
              for (const w of builtWords) {
                if (!state.savedIds.includes(w.id)) state.savedIds.unshift(w.id)
              }
            }
            saveState()
            if (clsId) {
              const cls = getTeacherClasses().find(c => c.id === clsId)
              if (cls) syncPublishedTeacherClasses([cls])
            }
            closeSheet()
            renderAll()
            showToast(`Imported "${decoded.n}" (${builtWords.length} words)`)
          }
        }, 350)
      }
    } catch {}
  }
  const joinParam = params.get('join')
  if (joinParam) {
    try { sessionStorage.setItem('vocabulum_pending_join', joinParam.trim().toUpperCase()) } catch {}
  }
  const wParam = params.get('word')
  if (wParam) {
    markCurrentSlotNotified()
    try { history.replaceState(null, '', location.pathname) } catch {}
    state.onboarded = true
    renderOnboarding()
    openNotificationWordSheet(wParam)
  } else if (state.onboarded && state.profile.firstName && state.lastActiveAt && (Date.now() - state.lastActiveAt) > 12 * 60 * 60 * 1000) {
    setTimeout(() => showToast(`Welcome back, ${state.profile.firstName}`), 450)
  }

  state.lastActiveAt = Date.now()
  saveState()
  // Restore any modal that was open when the page was closed/refreshed
  if (state.onboarded && DB?.isAuthenticated?.() && !wParam) {
    try {
      const pendingModal = localStorage.getItem(OPEN_MODAL_KEY) || ''
      if (pendingModal === 'create-class' && state.role === 'teacher') openCreateClassModal()
      else if (pendingModal === 'create-word') openCreateWordModal()
      else if (pendingModal === 'create-set') openCreateSetModal()
    } catch {}
  }
  window.addEventListener('pagehide', saveMobNavState)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveMobNavState()
      state.lastActiveAt = Date.now()
      saveState()
    }
  })

  checkScheduledReminders()
  setInterval(checkScheduledReminders, 1000)
  initScrollEdgeFades()

  // Shared Device Mode idle auto-lock watcher
  let lastUserActionAt = Date.now()
  const bumpActivity = () => { lastUserActionAt = Date.now() }
  window.addEventListener('pointerdown', bumpActivity, { passive: true })
  window.addEventListener('keydown', bumpActivity, { passive: true })
  setInterval(async () => {
    const mins = Number(state.idleLockMin || 0)
    if (mins > 0 && DB?.getUser?.() && (Date.now() - lastUserActionAt) >= mins * 60000) {
      lastUserActionAt = Date.now()
      await DB.signOut()
      showToast('Signed out due to inactivity (Shared Device Mode)')
    }
  }, 15000)

  // Fade out boot splash only after fonts (including Material Symbols icons) and initial render are ready
  const dismissBootSplash = () => {
    const sp = document.getElementById('appBootSplash')
    if (!sp || sp.classList.contains('hide')) return
    sp.classList.add('hide')
    setTimeout(() => sp.remove(), 260)
  }
  const fontsReady = document.fonts?.ready || Promise.resolve()
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 900))]).then(() => {
    requestAnimationFrame(() => requestAnimationFrame(dismissBootSplash))
  })

  // Warm up cached audio slug index + Piper neural voice (background) + Supabase auth + Realtime + Web Push
  loadCachedPiperIndex()
  setTimeout(() => getPiperSession(false), 2200)
  startRealtimeClassSync()
  DB?.onPasswordRecovery?.(() => {
    openForgotPasswordModal('', true)
  })
  DB?.initAuth(async user => {
    if (!user) {
      adminStatus = { isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
      returnToSettings = false
      closeSheet()
      closeOverlay()
      onboardStep = -1
      renderOnboarding()
      if (window.VOCABULUM_DESKTOP?.isDesktopViewport?.()) {
        window.VOCABULUM_DESKTOP.render()
      }
      return
    }
    // Clean OAuth hash/code params from address bar once session is established
    if (window.location.hash.includes('access_token=') || window.location.search.includes('code=')) {
      try { history.replaceState(null, '', window.location.pathname) } catch {}
    }
    const remote = await DB.pullUserState()
    if (remote && remote.profile) {
      state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
    }
    const metaApplied = applyGoogleUserMeta(user)
    if (remote?.profile || metaApplied) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
      applyTheme()
      applyAppIcon()
      syncDockAvatar()
      startRealtimeClassSync()
    }
    if (user.email) {
      try {
        const rawInv = sessionStorage.getItem('vocabulum_pending_school_invite')
        if (rawInv) {
          sessionStorage.removeItem('vocabulum_pending_school_invite')
          const inv = JSON.parse(rawInv)
          if (inv?.school) {
            state.profile.school = inv.school
            if (inv.role === 'teacher') state.role = 'teacher'
            saveState()
            showToast(`Connected to ${inv.school}`)
          }
        }
      } catch {}
      DB.getAdminStatus?.().then(st => {
        if (st) {
          adminStatus = st
          if (st.isDistrictAdmin && !st.isPlatformAdmin && !sessionStorage.getItem('vocabulum_stay_in_app')) {
            window.location.replace('/school-admin')
            return
          }
          renderAll()
        }
      }).catch(() => {})
      DB.rememberKnownAccount?.({
        email: user.email,
        name: getDisplayName(),
        username: state.profile.username || '',
        avatar: state.profile.avatar || ''
      })
      DB.pruneExpiredVaultAccounts?.()
      DB.saveCurrentSessionToVault?.()
    }
    if (!state.onboarded && onboardStep < 0) onboardStep = 0
    renderOnboarding()
    renderAll()
    if (getNotifState() === 'granted') {
      DB.registerWebPush(swReg, state.reminders)
    }
    try {
      const pendingJoin = sessionStorage.getItem('vocabulum_pending_join')
      const pendingInvite = sessionStorage.getItem('vocabulum_pending_invite') || ''
      if (pendingInvite) sessionStorage.removeItem('vocabulum_pending_invite')
      if (state.role === 'teacher') {
        syncPublishedTeacherClasses(getTeacherClasses().filter(c => !c.isCoTeacher))
        syncCoTaughtClasses()
        refreshTeacherRosters()
        startTeacherRosterRealtime()
      } else if (user.email) {
        const res = await DB.syncStudentRemoteClasses(state.joinedClassIds || [], user.email, state.declinedInviteIds || [], state.handledInvites || {})
        if (res) {
          applyStudentSyncPayload(res, { notifyNew: true, focusInviteId: pendingInvite })
          startRealtimeClassSync()
        }
      }
      if (!window._vocabInvitePoll) {
        window._vocabInvitePoll = setInterval(checkPendingInvitesLive, 25000)
      }
      if (pendingJoin) {
        sessionStorage.removeItem('vocabulum_pending_join')
        joinClassFromInviteCode(pendingJoin)
      }
      if (sessionStorage.getItem('vocabulum_gc_pending') === '1' && DB.getGoogleToken?.()) {
        sessionStorage.removeItem('vocabulum_gc_pending')
        setTimeout(() => openGoogleClassroomImportModal(), 350)
      }
    } catch {}
  })
}

/* ---------- Custom Editorial Dropdowns & Even Chevron Styling ---------- */
function enhanceSelectChevrons(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  root.querySelectorAll('select.app-select').forEach(sel => {
    if (sel.parentElement?.classList?.contains('v-sel-wrap')) return
    const wrap = document.createElement('span')
    wrap.className = 'v-sel-wrap'
    if (sel.style.width) { wrap.style.width = sel.style.width; sel.style.width = '100%' }
    if (sel.style.minWidth) { wrap.style.minWidth = sel.style.minWidth }
    if (sel.style.flex) { wrap.style.flex = sel.style.flex; sel.style.flex = '' }
    sel.parentNode.insertBefore(wrap, sel)
    wrap.appendChild(sel)
    const chev = document.createElement('span')
    chev.className = 'ic v-sel-chev'
    chev.setAttribute('aria-hidden', 'true')
    chev.innerHTML = ICONS.chevDown
    wrap.appendChild(chev)
    sel.addEventListener('focus', () => { if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) wrap.classList.add('dd-open') })
    sel.addEventListener('blur', () => wrap.classList.remove('dd-open'))
    sel.addEventListener('change', () => wrap.classList.remove('dd-open'))
  })
}

function initCustomDropdowns() {
  enhanceSelectChevrons(document)
  if (typeof MutationObserver !== 'undefined' && document.body) {
    let raf = 0
    const mo = new MutationObserver(() => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        if (typeof document !== 'undefined' && document.body) enhanceSelectChevrons(document)
      })
    })
    mo.observe(document.body, { childList: true, subtree: true })
  }
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return
  let openMenu = null
  let openAnchor = null
  const closeMenu = () => {
    if (openMenu) {
      const m = openMenu
      openMenu = null
      m.classList.add('closing')
      setTimeout(() => m.remove(), 145)
    }
    if (openAnchor) { openAnchor.classList.remove('dd-open'); openAnchor = null }
  }
  document.addEventListener('mousedown', e => {
    const sel = e.target.closest('select.class-select-native, select.app-select')
    if (!sel) {
      if (openMenu && !e.target.closest('.v-dd-menu')) closeMenu()
      return
    }
    e.preventDefault()
    if (openMenu && openMenu._sel === sel) { closeMenu(); return }
    closeMenu()

    const anchor = sel.closest('.class-wrap') || sel.closest('.v-sel-wrap') || sel
    anchor.classList.add('dd-open')
    openAnchor = anchor
    const rect = anchor.getBoundingClientRect()
    const menu = document.createElement('div')
    menu.className = 'v-dd-menu'
    menu._sel = sel
    menu.innerHTML = [...sel.options].map((opt, idx) => `
      <button type="button" class="v-dd-opt ${idx === sel.selectedIndex ? 'on' : ''}" data-dd-idx="${idx}">
        <span>${escapeHtml(opt.textContent || '')}</span>
        ${idx === sel.selectedIndex ? `<span class="v-dd-chk">${ms('check', 'ms-xs')}</span>` : ''}
      </button>
    `).join('')

    document.body.appendChild(menu)
    const mRect = menu.getBoundingClientRect()
    const left = Math.max(10, Math.min(window.innerWidth - mRect.width - 10, rect.left))
    const fitsBelow = rect.bottom + 6 + mRect.height < window.innerHeight - 10
    const top = fitsBelow ? (rect.bottom + 6) : Math.max(10, rect.top - mRect.height - 6)
    menu.style.left = `${left}px`
    menu.style.top = `${top}px`
    menu.style.minWidth = `${Math.max(160, rect.width)}px`

    menu.querySelectorAll('[data-dd-idx]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.ddIdx)
        if (sel.selectedIndex !== i) {
          sel.selectedIndex = i
          sel.dispatchEvent(new Event('change', { bubbles: true }))
        }
        closeMenu()
      }
    })
    openMenu = menu
  })
  document.addEventListener('click', e => {
    const spinBtn = e.target.closest('button, a')
    const spinIc = spinBtn?.querySelector('[data-ic="refresh"], [data-ic="sync"], [data-ic="replay"], [data-ic="system_update"]')
    if (spinIc) {
      spinIc.classList.remove('ic-spin-once')
      void spinIc.offsetWidth
      spinIc.classList.add('ic-spin-once')
      setTimeout(() => spinIc.classList.remove('ic-spin-once'), 520)
    }
    if (!e.target.closest('.cls-dots-wrap')) {
      document.querySelectorAll('.cls-dots-menu.open').forEach(m => m.classList.remove('open'))
    }
  })
  document.addEventListener('mousedown', e => {
    if (!activeOverlay) return
    const ov = document.getElementById('overlayView')
    if (!ov || !ov.classList.contains('open')) return
    if (e.target.closest('#overlayView') || e.target.closest('.sheet-backdrop') || e.target.closest('[data-dk-open]') || e.target.closest('[data-action="open-word"]')) return
    closeOverlay()
  })
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu() })
  window.addEventListener('resize', closeMenu)
  window.addEventListener('scroll', e => {
    if (openMenu && (e.target === openMenu || openMenu.contains(e.target))) return
    closeMenu()
  }, true)
}

init()
})()
