  // Mobile top bar + drawer bindings
  const mobMenuBtn = shell.querySelector('#dkMobMenuBtn')
  if (mobMenuBtn) mobMenuBtn.onclick = () => { dMobDrawerOpen = true; render() }
  const mobBotMenu = shell.querySelector('#dkMobBotClasses')
  if (mobBotMenu) mobBotMenu.onclick = () => { dMobDrawerOpen = true; render() }
  const mobDrawerBd = shell.querySelector('#dkMobDrawerBd')
  if (mobDrawerBd) mobDrawerBd.onclick = () => { dMobDrawerOpen = false; render() }
  const mobDrawerClose = shell.querySelector('#dkMobDrawerClose')
  if (mobDrawerClose) mobDrawerClose.onclick = () => { dMobDrawerOpen = false; render() }
  const mobSetBtn = shell.querySelector('#dkMobSettingsBtn')
  if (mobSetBtn) mobSetBtn.onclick = openSettingsSheet

  // Sidebar collapse toggle + nav bindings
  const sbToggle = shell.querySelector('#dkSidebarToggle')
  if (sbToggle) sbToggle.onclick = () => {
    state.sidebarCollapsed = !state.sidebarCollapsed
    saveState()
    render()
  }
  shell.querySelectorAll('[data-dk-nav]').forEach(btn => {
    btn.onclick = () => {
      dMobDrawerOpen = false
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
      dMobDrawerOpen = false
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

