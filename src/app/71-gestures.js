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

  // 3. Overlay View 1:1 Swipe-Right Back Gesture (ignore swipe-delete rows & detail card)
  const overlay = document.getElementById('overlayView')
  let oStartX = 0, oStartY = 0, oDx = 0, oLocked = null, oActive = false
  overlay.addEventListener('pointerdown', e => {
    if (e.target.closest('input, select, textarea, button, #detailSwipeDeck, .swipe-del-wrap')) return
    oStartX = e.clientX; oStartY = e.clientY; oDx = 0; oLocked = null; oActive = true
  })
  overlay.addEventListener('pointermove', e => {
    if (!oActive) return
    const curDx = e.clientX - oStartX
    const curDy = e.clientY - oStartY
    if (oLocked === null && (Math.abs(curDx) > 10 || Math.abs(curDy) > 10)) {
      oLocked = (curDx > 0 && Math.abs(curDx) > Math.abs(curDy) * 1.2) ? 'h' : 'v'
      if (oLocked === 'h') overlay.classList.add('dragging')
    }
    if (oLocked === 'h') {
      oDx = Math.max(0, curDx)
      overlay.style.transform = `translateX(${oDx}px)`
    }
  })
  const finishOverlay = () => {
    if (!oActive) return
    oActive = false
    overlay.classList.remove('dragging')
    if (oLocked === 'h' && oDx > 80) {
      closeOverlay()
    } else if (oLocked === 'h') {
      overlay.style.transform = ''
    }
    oLocked = null
  }
  overlay.addEventListener('pointerup', finishOverlay)
  overlay.addEventListener('pointercancel', finishOverlay)

  // 4. Recall Bottom Sheet swipe-down to dismiss
  const sheet = document.getElementById('sheet')
  const grabber = document.getElementById('sheetGrabber')
  let sStartY = 0, sDy = 0, sActive = false
  sheet.addEventListener('pointerdown', e => {
    if (remWheelOpen || sheet.classList.contains('fullscreen')) return
    if (e.target.closest('#remListScroll') && (document.getElementById('remListScroll')?.scrollTop || 0) > 0) return
    if (e.target !== grabber && !grabber.contains(e.target) && sheet.scrollTop > 0) return
    if (e.target.closest('button, input, label, .rem-swipe-wrap')) return
    sStartY = e.clientY; sDy = 0; sActive = true
    sheet.classList.add('dragging')
  })
  sheet.addEventListener('pointermove', e => {
    if (!sActive) return
    sDy = Math.max(0, e.clientY - sStartY)
    if (sDy > 0) sheet.style.transform = `translateY(${sDy}px)`
  })
  const finishSheet = () => {
    if (!sActive) return
    sActive = false
    sheet.classList.remove('dragging')
    if (sDy > 65) closeSheet()
    else sheet.style.transform = ''
  }
  sheet.addEventListener('pointerup', finishSheet)
  sheet.addEventListener('pointercancel', finishSheet)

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

