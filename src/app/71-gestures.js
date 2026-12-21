/* ---------- Gestures: Word Card, Live 4-Page Pager, Draggable Dock Pill, Overlay Back ---------- */
function attachCardSwipe(deck, total) {
  if (!deck || total <= 1) return
  const card = deck.querySelector('#swipeCard')
  const ghostPrev = deck.querySelector('#swipeGhostPrev')
  const ghostNext = deck.querySelector('#swipeGhostNext')
  if (!card) return

  let startX = 0, startY = 0, dx = 0, active = false, locked = null

  const resetAll = () => {
    card.style.transform = ''
    card.style.opacity = ''
    if (ghostPrev) { ghostPrev.style.transform = ''; ghostPrev.style.opacity = '' }
    if (ghostNext) { ghostNext.style.transform = ''; ghostNext.style.opacity = '' }
  }

  const onStart = (x, y, target) => {
    if (target?.closest('button')) return
    startX = x; startY = y; dx = 0; active = true; locked = null
  }

  const onMove = (x, y, e) => {
    if (!active) return
    const curDx = x - startX
    const curDy = y - startY
    if (locked === null && (Math.abs(curDx) > 6 || Math.abs(curDy) > 10)) {
      // Generous horizontal cone so natural thumb swipes don't accidentally scroll vertically
      locked = Math.abs(curDx) >= Math.abs(curDy) * 0.55 ? 'h' : 'v'
      if (locked === 'h') {
        card.classList.add('dragging')
        ghostPrev?.classList.add('dragging')
        ghostNext?.classList.add('dragging')
      }
    }
    if (locked === 'h') {
      if (e && e.cancelable) e.preventDefault()
      dx = curDx
      const w = deck.offsetWidth || 350
      const p = Math.min(1, Math.abs(dx) / (w * 0.72))
      const curScale = 1 - p * 0.16
      const curOpacity = 1 - p * 0.75
      card.style.transform = `translateX(${dx * 0.78}px) scale(${curScale})`
      card.style.opacity = String(curOpacity)

      const incoming = dx < 0 ? ghostNext : ghostPrev
      const other = dx < 0 ? ghostPrev : ghostNext
      if (other) {
        other.style.opacity = '0'
        other.style.transform = 'scale(.84)'
      }
      if (incoming) {
        const sign = dx < 0 ? 1 : -1
        const inScale = 0.84 + p * 0.16
        const inX = sign * (1 - p) * 56
        incoming.style.transform = `translateX(${inX}px) scale(${inScale})`
        incoming.style.opacity = String(p)
      }
    }
  }

  const onEnd = () => {
    if (!active) return
    active = false
    card.classList.remove('dragging')
    ghostPrev?.classList.remove('dragging')
    ghostNext?.classList.remove('dragging')

    if (locked === 'h' && Math.abs(dx) > 48) {
      suppressClickUntil = Date.now() + 280
      const dir = dx < 0 ? 1 : -1
      const incoming = dir === 1 ? ghostNext : ghostPrev
      card.style.transform = `translateX(${-dir * 130}px) scale(.82)`
      card.style.opacity = '0'
      if (incoming) {
        incoming.style.transform = 'translateX(0px) scale(1)'
        incoming.style.opacity = '1'
      }
      setTimeout(() => {
        homeIndex = (homeIndex + dir + total) % total
        renderHomePane()
      }, 220)
    } else {
      resetAll()
    }
    locked = null
  }

  // Native touch events so e.preventDefault() locks vertical scroll immediately on iPhone
  deck.addEventListener('touchstart', e => {
    if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target)
  }, { passive: true })
  deck.addEventListener('touchmove', e => {
    if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY, e)
  }, { passive: false })
  deck.addEventListener('touchend', onEnd)
  deck.addEventListener('touchcancel', onEnd)

  // Mouse fallback
  deck.addEventListener('mousedown', e => onStart(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (active && e.buttons === 1) onMove(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', onEnd)
}

function initGestures() {
  // 1. Live 4-Page Horizontal Pager (shows next page in real time + syncs dock pill!)
  const viewport = document.getElementById('pagerViewport')
  const track = document.getElementById('pagerTrack')
  const pill = document.getElementById('dockPill')
  let pStartX = 0, pStartY = 0, pDx = 0, pLocked = null, pActive = false, pStartIdx = 0

  viewport.addEventListener('pointerdown', e => {
    if (e.target.closest('#swipeDeck, .swipe-del-wrap, input, select, textarea, button')) return
    pStartX = e.clientX; pStartY = e.clientY; pDx = 0; pLocked = null; pActive = true
    pStartIdx = getTabIndex()
  })
  viewport.addEventListener('pointermove', e => {
    if (!pActive) return
    const curDx = e.clientX - pStartX
    const curDy = e.clientY - pStartY
    if (pLocked === null && (Math.abs(curDx) > 9 || Math.abs(curDy) > 9)) {
      pLocked = Math.abs(curDx) > Math.abs(curDy) * 1.2 ? 'h' : 'v'
      if (pLocked === 'h') {
        track.classList.add('dragging')
        pill.classList.add('dragging')
      }
    }
    if (pLocked === 'h') {
      const w = viewport.offsetWidth || 390
      let rawDx = curDx
      if ((pStartIdx === 0 && rawDx > 0) || (pStartIdx === 3 && rawDx < 0)) rawDx *= 0.25
      pDx = rawDx
      const progress = pStartIdx - (pDx / w) // fractional page index 0..3
      const clamped = Math.max(-0.25, Math.min(3.25, progress))
      track.style.transform = `translateX(${-clamped * 25}%)`
      pill.style.transform = `translateX(${Math.max(0, Math.min(3, clamped)) * 100}%)`
    }
  })
  const finishPager = () => {
    if (!pActive) return
    pActive = false
    if (pLocked === 'h') {
      const w = viewport.offsetWidth || 390
      let target = pStartIdx
      if (pDx < -w * 0.18 && pStartIdx < 3) target = pStartIdx + 1
      else if (pDx > w * 0.18 && pStartIdx > 0) target = pStartIdx - 1
      if (target !== pStartIdx) suppressClickUntil = Date.now() + 250
      state.tab = TABS[target]
      saveState()
      setPagerPosition(target, true)
    }
    pLocked = null
  }
  viewport.addEventListener('pointerup', finishPager)
  viewport.addEventListener('pointercancel', finishPager)

  // 2. Draggable Liquid Glass Dock Pill (enlarges while sliding, animates page only on release!)
  const dock = document.getElementById('appDock')
  let dActive = false, dTargetIdx = 0

  const updateDockDrag = clientX => {
    const rect = dock.getBoundingClientRect()
    const innerW = rect.width - 10
    const slotW = innerW / 4
    const relX = Math.max(0, Math.min(innerW - slotW, clientX - rect.left - 5 - slotW / 2))
    const frac = relX / slotW // 0..3
    pill.style.transform = `translateX(${frac * 100}%) scale(1.12, 1.14)`
    dTargetIdx = Math.max(0, Math.min(3, Math.round(frac)))
    document.querySelectorAll('#appDock .dock-btn').forEach((b, i) => b.classList.toggle('on', i === dTargetIdx))
  }

  dock.addEventListener('pointerdown', e => {
    dActive = true
    dTargetIdx = getTabIndex()
    dock.setPointerCapture?.(e.pointerId)
    pill.classList.add('dragging')
    updateDockDrag(e.clientX)
  })
  dock.addEventListener('pointermove', e => {
    if (!dActive) return
    updateDockDrag(e.clientX)
  })
  const finishDock = () => {
    if (!dActive) return
    dActive = false
    state.tab = TABS[dTargetIdx]
    saveState()
    setPagerPosition(dTargetIdx, true)
  }
  dock.addEventListener('pointerup', finishDock)
  dock.addEventListener('pointercancel', finishDock)

  // 3. Overlay View (Word Detail & sub-overlays) 1:1 Interactive Swipe-Right Back Gesture
  const overlay = document.getElementById('overlayView')
  let oStartX = 0, oStartY = 0, oStartT = 0, oDx = 0, oLocked = null, oActive = false
  const startOverlaySwipe = (x, y, target) => {
    if (!overlay.classList.contains('open')) return
    const isLeftEdge = x <= 38
    if (!isLeftEdge && target.closest('input, select, textarea, button, .swipe-del-wrap')) return
    if (!isLeftEdge && target.closest('#detailSwipeDeck') && (activeOverlay?.listIds?.length || 0) > 1) {
      const idx = activeOverlay.listIds.indexOf(activeOverlay.wordId)
      if (idx > 0) return // let card deck swipe to previous word when not at first word
    }
    oStartX = x; oStartY = y; oStartT = Date.now(); oDx = 0; oLocked = null; oActive = true
  }
  const moveOverlaySwipe = (x, y) => {
    if (!oActive) return
    const curDx = x - oStartX
    const curDy = y - oStartY
    if (oLocked === null && (Math.abs(curDx) > 8 || Math.abs(curDy) > 8)) {
      oLocked = (curDx > 0 && Math.abs(curDx) > Math.abs(curDy) * 1.1) ? 'h' : 'v'
      if (oLocked === 'h') overlay.classList.add('dragging')
    }
    if (oLocked === 'h') {
      oDx = Math.max(0, curDx)
      overlay.style.transform = `translateX(${oDx}px)`
    }
  }
  const finishOverlay = () => {
    if (!oActive) return
    oActive = false
    overlay.classList.remove('dragging')
    const vx = oDx / Math.max(16, Date.now() - oStartT)
    if (oLocked === 'h' && (oDx > 72 || vx > 0.48)) {
      closeOverlay()
    } else if (oLocked === 'h') {
      overlay.style.transform = ''
    }
    oLocked = null
  }
  overlay.addEventListener('touchstart', e => { if (e.touches.length === 1) startOverlaySwipe(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
  overlay.addEventListener('touchmove', e => { if (e.touches.length === 1) moveOverlaySwipe(e.touches[0].clientX, e.touches[0].clientY) }, { passive: true })
  overlay.addEventListener('touchend', finishOverlay, { passive: true })
  overlay.addEventListener('touchcancel', finishOverlay, { passive: true })
  overlay.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') startOverlaySwipe(e.clientX, e.clientY, e.target) })
  overlay.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') moveOverlaySwipe(e.clientX, e.clientY) })
  overlay.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') finishOverlay() })
  overlay.addEventListener('pointercancel', e => { if (e.pointerType !== 'touch') finishOverlay() })

  // 4. Bottom Sheet 1:1 Interactive Swipe-Down to Dismiss (touch + pointer)
  const sheet = document.getElementById('sheet')
  const grabber = document.getElementById('sheetGrabber')
  let sStartX = 0, sStartY = 0, sStartT = 0, sDy = 0, sLocked = null, sActive = false
  const startSheetSwipe = (x, y, target) => {
    if (remWheelOpen || sheet.classList.contains('fullscreen')) return
    const sc = sheet.querySelector('.sheet-content')
    if (target.closest('#remListScroll') && (document.getElementById('remListScroll')?.scrollTop || 0) > 0) return
    const onGrab = target === grabber || grabber.contains(target)
    if (!onGrab && ((sheet.scrollTop || 0) > 2 || (sc && sc.scrollTop > 2))) return
    if (!onGrab && target.closest('button, input, textarea, select, label, .rem-swipe-wrap')) return
    sStartX = x; sStartY = y; sStartT = Date.now(); sDy = 0; sLocked = null; sActive = true
  }
  const moveSheetSwipe = (x, y) => {
    if (!sActive) return
    const dx = x - sStartX
    const dy = y - sStartY
    if (sLocked === null && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
      sLocked = (dy > 0 && Math.abs(dy) > Math.abs(dx)) ? 'v' : 'x'
      if (sLocked === 'v') sheet.classList.add('dragging')
    }
    if (sLocked === 'v') {
      sDy = Math.max(0, dy)
      sheet.style.transform = `translateY(${sDy}px)`
    }
  }
  const finishSheet = () => {
    if (!sActive) return
    sActive = false
    sheet.classList.remove('dragging')
    const vy = sDy / Math.max(16, Date.now() - sStartT)
    if (sLocked === 'v' && (sDy > 65 || vy > 0.5)) closeSheet()
    else sheet.style.transform = ''
    sLocked = null
  }
  sheet.addEventListener('touchstart', e => { if (e.touches.length === 1) startSheetSwipe(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
  sheet.addEventListener('touchmove', e => { if (e.touches.length === 1) moveSheetSwipe(e.touches[0].clientX, e.touches[0].clientY) }, { passive: true })
  sheet.addEventListener('touchend', finishSheet, { passive: true })
  sheet.addEventListener('touchcancel', finishSheet, { passive: true })
  sheet.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') startSheetSwipe(e.clientX, e.clientY, e.target) })
  sheet.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') moveSheetSwipe(e.clientX, e.clientY) })
  sheet.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') finishSheet() })
  sheet.addEventListener('pointercancel', e => { if (e.pointerType !== 'touch') finishSheet() })

  // 4b. Left-edge Swipe-Right Back Gesture for Phone Class & Admin Sub-Views
  let subSx = 0, subSy = 0, subSt = 0, subDx = 0, subActive = false, subEl = null, subAction = null
  document.addEventListener('touchstart', e => {
    if (window.innerWidth >= 860 && !(window.navigator.standalone === true)) return
    if (e.touches.length !== 1) return
    const x = e.touches[0].clientX
    if (x > 34) return
    if (overlay.classList.contains('open') || document.getElementById('sheetBackdrop')?.classList.contains('open')) return
    subEl = null; subAction = null
    if (state.role === 'teacher') {
      if (teacherTab === 'classes' && openTeacherClassId) {
        subEl = document.getElementById('teacherBody')
        subAction = () => { openTeacherClassId = null; renderTeacherShell() }
      } else if (teacherTab === 'admin' && typeof mobAdm !== 'undefined' && mobAdm.sec && adminStatus.isPlatformAdmin) {
        subEl = document.getElementById('teacherBody')
        subAction = () => { mobAdm.sec = ''; renderTeacherShell() }
      }
    } else if (state.tab === 'curriculum' && openStudentClassId) {
      subEl = document.getElementById('pane-curriculum')
      subAction = () => { openStudentClassId = null; renderCurriculumPane() }
    }
    if (!subEl || !subAction) return
    subSx = x; subSy = e.touches[0].clientY; subSt = Date.now(); subDx = 0; subActive = true
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!subActive || !subEl || e.touches.length !== 1) return
    const dx = e.touches[0].clientX - subSx
    const dy = e.touches[0].clientY - subSy
    if (dx > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      subDx = dx
      subEl.style.transition = 'none'
      subEl.style.transform = `translateX(${Math.min(180, dx * 0.65).toFixed(1)}px)`
    }
  }, { passive: true })
  const finishSubSwipe = () => {
    if (!subActive) return
    subActive = false
    if (subEl) {
      subEl.style.transition = ''
      subEl.style.transform = ''
    }
    const vx = subDx / Math.max(16, Date.now() - subSt)
    if (subDx > 72 || vx > 0.5) subAction?.()
    subEl = null; subAction = null; subDx = 0
  }
  document.addEventListener('touchend', finishSubSwipe, { passive: true })
  document.addEventListener('touchcancel', finishSubSwipe, { passive: true })

  // 5. Universal Pull-to-Refresh on ALL Student Phone Panes
  const pullCloudAndRender = async (paneFn, label) => {
    if (DB?.getUser?.()) {
      const remote = await DB.pullUserState?.()
      if (remote && remote.profile) {
        state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      }
    }
    saveState()
    paneFn()
    showToast(label)
  }
  attachPullToRefresh(document.getElementById('pane-home'), async () => {
    feedShift += 1
    homeIndex = 0
    await pullCloudAndRender(renderHomePane, 'Words refreshed')
  })
  attachPullToRefresh(document.getElementById('pane-saved'), async () => {
    await pullCloudAndRender(renderSavedPane, 'Saved refreshed')
  })
  attachPullToRefresh(document.getElementById('pane-curriculum'), async () => {
    await syncStudentRemoteClasses?.()
    await pullCloudAndRender(renderCurriculumPane, 'Classes synced')
  })
  attachPullToRefresh(document.getElementById('pane-profile'), async () => {
    await pullCloudAndRender(renderProfilePane, 'Profile synced')
  })

  // 5. Onboarding Horizontal Swipe (Next / Back)
  const obEl = document.getElementById('onboardOverlay')
  let obSx = 0, obSy = 0, obDx = 0, obActive = false, obLocked = null
  obEl.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input, textarea, select, button')) return
    obSx = e.touches[0].clientX; obSy = e.touches[0].clientY; obDx = 0; obActive = true; obLocked = null
  }, { passive: true })
  obEl.addEventListener('touchmove', e => {
    if (!obActive || e.touches.length !== 1) return
    const dx = e.touches[0].clientX - obSx
    const dy = e.touches[0].clientY - obSy
    if (obLocked === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      obLocked = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'h' : 'v'
    }
    if (obLocked === 'h') obDx = dx
  }, { passive: true })
  obEl.addEventListener('touchend', () => {
    if (!obActive) return
    obActive = false
    if (obLocked === 'h' && Math.abs(obDx) > 58) {
      if (obDx < 0 && onboardStep < 4) { onboardStep++; renderOnboarding() }
      else if (obDx > 0 && onboardStep > 0) { onboardStep--; renderOnboarding() }
    }
    obLocked = null
  })
}

// Dynamic scroll edge fades for vertical & horizontal scroll containers
function initScrollEdgeFades() {
  const SEL = '.app-list, .school-results, .cls-hscroll-row, .cls-units-bar, .cls-words-big-list, .rem-list, .set-pk-list, .gm-list, .saved-row, [style*="overflow-y:auto"], [style*="overflow-y: auto"], [style*="overflow-x:auto"], [style*="overflow-x: auto"]'
  const updateEl = el => {
    if (!el || !el.isConnected) return
    const vOver = el.scrollHeight - el.clientHeight > 6
    const hOver = el.scrollWidth - el.clientWidth > 6
    if (vOver) {
      el.dataset.fadeT = el.scrollTop > 4 ? '1' : '0'
      el.dataset.fadeB = (el.scrollTop + el.clientHeight < el.scrollHeight - 4) ? '1' : '0'
    } else {
      delete el.dataset.fadeT
      delete el.dataset.fadeB
    }
    if (hOver && !vOver) {
      el.dataset.fadeL = el.scrollLeft > 4 ? '1' : '0'
      el.dataset.fadeR = (el.scrollLeft + el.clientWidth < el.scrollWidth - 4) ? '1' : '0'
    } else {
      delete el.dataset.fadeL
      delete el.dataset.fadeR
    }
  }
  const scan = () => {
    if (typeof document === 'undefined' || !document.body) return
    document.querySelectorAll(SEL).forEach(el => {
      if (!el._fadeBound) {
        el._fadeBound = true
        el.addEventListener('scroll', () => updateEl(el), { passive: true })
      }
      updateEl(el)
    })
  }
  let raf = 0
  const sched = () => {
    if (raf) return
    raf = requestAnimationFrame(() => { raf = 0; scan() })
  }
  scan()
  window.addEventListener('resize', sched, { passive: true })
  if (typeof MutationObserver === 'function') {
    new MutationObserver(sched).observe(document.body, { childList: true, subtree: true })
  }
}

