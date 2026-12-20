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

