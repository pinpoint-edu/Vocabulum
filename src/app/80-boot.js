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
    switchRoleWithReload,
    applyTheme,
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
    assignItemUnit,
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
      DB.getAdminStatus?.().then(st => {
        if (st) { adminStatus = st; renderAll() }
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

/* ---------- Custom Editorial Dropdowns for Non-iPhone Devices ---------- */
function initCustomDropdowns() {
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return
  let openMenu = null
  const closeMenu = () => {
    if (openMenu) { openMenu.remove(); openMenu = null }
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

    const anchor = sel.closest('.class-wrap') || sel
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
