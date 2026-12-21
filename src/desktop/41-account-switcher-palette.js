function openAccountSwitcherPopover(anchorBtn) {
  const existing = document.getElementById('acctPopMenu')
  if (existing) {
    if (!existing.classList.contains('closing')) {
      existing.classList.add('closing')
      setTimeout(() => existing.remove(), 145)
    }
    return
  }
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

  const positionPop = () => {
    if (!anchorBtn || !menu.isConnected) return
    const r = anchorBtn.getBoundingClientRect()
    const mRect = menu.getBoundingClientRect()
    const left = Math.max(12, Math.min(window.innerWidth - mRect.width - 12, r.left))
    const spaceAbove = r.top - 10
    const spaceBelow = window.innerHeight - r.bottom - 10
    menu.style.left = `${left}px`
    if (spaceAbove >= mRect.height || spaceAbove >= spaceBelow) {
      menu.style.top = 'auto'
      menu.style.bottom = `${Math.max(12, window.innerHeight - r.top + 10)}px`
    } else {
      menu.style.bottom = 'auto'
      menu.style.top = `${Math.min(window.innerHeight - mRect.height - 12, r.bottom + 10)}px`
    }
  }

  const closePop = () => {
    document.removeEventListener('mousedown', onOutside)
    document.removeEventListener('keydown', onEsc)
    window.removeEventListener('resize', positionPop)
    if (menu.classList.contains('closing')) return
    menu.classList.add('closing')
    setTimeout(() => menu.remove(), 145)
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
        requestAnimationFrame(positionPop)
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
  positionPop()
  window.addEventListener('resize', positionPop)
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
      { id: 'act-tnew', group: 'Actions', icon: 'add', label: 'Add Class', sub: 'Create manually or import from Google Classroom', run: () => deps.openAddClassWizard?.() }
    ]),
    { id: 'act-theme', group: 'Actions', icon: 'palette', label: 'Cycle Theme (Ink / Mesa / Terracotta / Dark)', sub: `Current: ${state.appIcon || 'classic'}`, run: () => { const ord = ['classic', 'mesa', 'terracotta', 'dark']; const next = ord[(ord.indexOf(state.appIcon || 'classic') + 1) % ord.length]; if (deps.selectAppIcon) deps.selectAppIcon(next); else { state.appIcon = next; state.theme = next === 'terracotta' ? 'mesa' : (next === 'dark' ? 'dark' : 'light'); saveState(); applyTheme() } render() } },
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

