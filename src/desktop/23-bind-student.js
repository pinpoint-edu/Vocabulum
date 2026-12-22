  // Student specific bindings
  const dkCls = shell.querySelector('#dkClassSelect')
  if (dkCls) dkCls.onchange = e => { state.activeClass = e.target.value; activeDetailId = null; saveState(); renderAll() }
  const dkRef = shell.querySelector('#dkRefreshBtn')
  if (dkRef) dkRef.onclick = () => { window._dkSpinShuffle = true; deps.bumpFeedShift(); activeDetailId = null; renderAll(); showToast('Words refreshed') }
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
  const dkDueAssign = shell.querySelector('#dkDueAssignBtn')
  if (dkDueAssign) dkDueAssign.onclick = () => {
    const next = (deps.getUpcomingClassAssignments ? deps.getUpcomingClassAssignments() : [])[0]
    if (next?.wordIds?.length) openPracticeMenu(next.wordIds, next.title)
  }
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
        <div>
          <div class="app-eyebrow">Controls</div>
          <div class="serif" style="font-size:23px;line-height:1.15">Keyboard Shortcuts</div>
        </div>
        <button class="sheet-icon-btn" id="kbdHelpClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="kbd-list">
        <div class="kbd-row">
          <span class="kbd-lbl"><span class="kbd-ic">${ms('search', 'ms-sm')}</span>Command Palette</span>
          <span class="kbd-keys"><kbd class="kbd-cap">⌘</kbd><span class="kbd-plus">+</span><kbd class="kbd-cap">K</kbd><span class="kbd-or">/</span><kbd class="kbd-cap">Ctrl</kbd><span class="kbd-plus">+</span><kbd class="kbd-cap">K</kbd></span>
        </div>
        <div class="kbd-row">
          <span class="kbd-lbl"><span class="kbd-ic">${ms('swap_horiz', 'ms-sm')}</span>Previous / Next Word</span>
          <span class="kbd-keys"><kbd class="kbd-cap">${ms('arrow_back', 'ms-xs')}</kbd><kbd class="kbd-cap">${ms('arrow_forward', 'ms-xs')}</kbd></span>
        </div>
        <div class="kbd-row">
          <span class="kbd-lbl"><span class="kbd-ic">${ms('bookmark', 'ms-sm')}</span>Save Current Word</span>
          <span class="kbd-keys"><kbd class="kbd-cap">Alt</kbd><span class="kbd-or">or</span><kbd class="kbd-cap">S</kbd></span>
        </div>
        <div class="kbd-row">
          <span class="kbd-lbl"><span class="kbd-ic">${ms('volume_up', 'ms-sm')}</span>Pronounce / Flip Card</span>
          <span class="kbd-keys"><kbd class="kbd-cap wide">Space</kbd></span>
        </div>
        <div class="kbd-row">
          <span class="kbd-lbl"><span class="kbd-ic">${ms('style', 'ms-sm')}</span>Grade Flashcard</span>
          <span class="kbd-keys"><kbd class="kbd-cap">${ms('arrow_back', 'ms-xs')}</kbd><kbd class="kbd-cap">${ms('arrow_forward', 'ms-xs')}</kbd></span>
        </div>
        <div class="kbd-row">
          <span class="kbd-lbl"><span class="kbd-ic">${ms('quiz', 'ms-sm')}</span>Pick Quiz Answer</span>
          <span class="kbd-keys"><kbd class="kbd-cap">1</kbd><kbd class="kbd-cap">2</kbd><kbd class="kbd-cap">3</kbd><kbd class="kbd-cap">4</kbd></span>
        </div>
      </div>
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
          <div class="app-eyebrow">Dictionary Lookup</div>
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
          <div class="app-eyebrow">Student Classroom</div>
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
  const dkStuAutoGc = shell.querySelector('#dkStuAutoJoinGcBtn')
  if (dkStuAutoGc) dkStuAutoGc.onclick = () => deps.syncStudentGoogleClassroom?.()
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
      if (r) { r.enabled = !r.enabled; btn.classList.toggle('on', r.enabled); saveState() }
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
          <div class="app-eyebrow">Class Information</div>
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
