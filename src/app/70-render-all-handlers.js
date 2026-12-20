function renderAll() {
  renderHomePane()
  renderSavedPane()
  renderCurriculumPane()
  renderProfilePane()
  renderTeacherShell()
  window.VOCABULUM_DESKTOP?.render()
  setPagerPosition(getTabIndex(), false)
  if (activeOverlay) renderOverlay()
}

/* ---------- Common & Teacher Handlers ---------- */
function bindCommonHandlers(root, skipOpenWord = false) {
  if (!skipOpenWord) {
    root.querySelectorAll('[data-action="open-word"]').forEach(el => {
      el.onclick = () => {
        if (Date.now() < suppressClickUntil) return
        openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: getFeedWords().map(x => x.id), schedLabel: el.dataset.sched })
      }
    })
  }
  root.querySelectorAll('[data-action="close-overlay"]').forEach(el => {
    el.onclick = () => closeOverlay()
  })
  root.querySelectorAll('[data-action="edit-word-def"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openEditWordModal(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="toggle-save"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); toggleSave(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="open-reminders"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openRemindersModal() }
  })
  root.querySelectorAll('[data-action="quiz"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openRecallQuiz(el.dataset.id) }
  })
  root.querySelectorAll('[data-action="speak"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); speakWord(el.dataset.word, el) }
  })
  root.querySelectorAll('[data-action="review-deck"]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); openPracticeMenu([...state.savedIds], 'All Saved') }
  })
  root.querySelectorAll('[data-action="open-teacher"]').forEach(el => {
    el.onclick = () => openOverlay({ type: 'teacher' })
  })
  root.querySelectorAll('[data-action="find-school"]').forEach(el => {
    el.onclick = () => openOverlay({ type: 'school' })
  })
  root.querySelectorAll('[data-action="notif-action"]').forEach(el => {
    el.onclick = async () => {
      const perm = getNotifState()
      if (perm === 'granted') openRemindersModal()
      else await requestNotifPermission()
    }
  })
}

function bindTeacherHandlers(root) {
  const sel = root.querySelector('[data-taction="pick-book"]')
  if (sel) sel.onchange = e => { state.activeBookId = e.target.value; saveState(); renderAll() }

  root.querySelectorAll('[data-taction="delivery"]').forEach(btn => {
    btn.onclick = () => { state.deliveryMode = btn.dataset.mode; saveState(); renderAll() }
  })
  root.querySelectorAll('[data-taction="toggle-tier"]').forEach(btn => {
    btn.onclick = () => { state.districtContract = !state.districtContract; saveState(); renderOverlay() }
  })
  const sendBtn = root.querySelector('[data-taction="send-class"]')
  if (sendBtn) {
    sendBtn.onclick = () => {
      state.schoolConnected = true
      state.activeClass = 'ela'
      homeIndex = 0
      saveState()
      closeOverlay()
      switchTab('home')
      renderAll()
      showToast(`Sent ${getActiveBook()?.title || 'Class Words'}`)
    }
  }
  const extBtn = root.querySelector('[data-taction="extract-passage"]')
  if (extBtn) {
    extBtn.onclick = () => {
      const txt = (root.querySelector('#tPassage')?.value || '').trim()
      const words = extractWordsFromPassage(txt)
      if (!words.length) { showToast('Paste a paragraph first'); return }
      const added = words.map((w, i) => ({
        id: 'ext-' + Date.now() + '-' + i,
        word: w, pos: 'vocab',
        def: 'Extracted from classroom reading passage.',
        synonyms: ['from passage'],
        source: 'Reading Passage', loc: 'Extracted', chapter: 'Passage',
        quote: txt.slice(0, 110) + (txt.length > 110 ? '...' : ''),
        schedule: i === 0 ? 'NOW' : 'NEXT', track: 'ela'
      }))
      state.customWords = [...added, ...state.customWords]
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      showToast(`Extracted ${words.length} words + generating audio…`)
      renderAll()
      Promise.all(words.map(w => generateWordAudio(w))).then(() => showToast(`Audio ready for ${words.length} words`))
    }
  }
  const addBtn = root.querySelector('[data-taction="add-word"]')
  if (addBtn) {
    addBtn.onclick = async () => {
      const word = (root.querySelector('#tWord')?.value || '').trim()
      const def = (root.querySelector('#tDef')?.value || '').trim()
      const synRaw = (root.querySelector('#tSyn')?.value || '').trim()
      if (!word || !def) { showToast('Enter word and definition'); return }
      const synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : ['term']
      state.customWords = [{
        id: 'custom-' + Date.now(),
        word, pos: 'word', def, synonyms,
        source: 'Class List', loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
      }, ...state.customWords]
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      renderAll()
      generateWordAudio(word).then(u => {
        showToast(u ? `Added ${word} + audio` : `Added ${word}`)
      })
    }
  }
  const customList = root.querySelector('#teacherCustomList')
  if (customList) {
    attachSwipeToDelete(customList, id => {
      state.customWords = state.customWords.filter(w => w.id !== id)
      saveState()
      renderAll()
      showToast('Deleted custom word')
    })
  }
}

/* ---------- Reusable Swipe-Left-to-Delete & Word Detail Swipe ---------- */
function attachSwipeToDelete(container, onDelete) {
  if (!container) return
  container.querySelectorAll('.swipe-del-wrap').forEach(wrap => {
    const id = wrap.dataset.swipeId
    const fg = wrap.querySelector('.swipe-del-fg')
    const delBg = wrap.querySelector('[data-del-btn]')
    if (!fg || !id) return

    const doDelete = () => {
      fg.classList.remove('dragging')
      fg.style.transform = 'translateX(-110%)'
      setTimeout(() => onDelete(id), 180)
    }
    if (delBg) delBg.onclick = e => { e.stopPropagation(); doDelete() }

    let sx = 0, sy = 0, curX = 0, baseX = 0, active = false, locked = null
    const start = (x, y, target) => {
      if (target?.closest('button')) return
      sx = x; sy = y; active = true; locked = null
      baseX = wrap.dataset.open === '1' ? -84 : 0
      curX = baseX
    }
    const move = (x, y, e) => {
      if (!active) return
      const dx = x - sx
      const dy = y - sy
      if (locked === null && (Math.abs(dx) > 6 || Math.abs(dy) > 8)) {
        // Only hijack left swipe (or right swipe when already open) so horizontal pager still works
        if (Math.abs(dx) >= Math.abs(dy) * 0.7 && (dx < 0 || baseX < 0)) {
          locked = 'h'
          fg.classList.add('dragging')
        } else {
          locked = 'v'
        }
      }
      if (locked === 'h') {
        if (e && e.cancelable) e.preventDefault()
        if (e) e.stopPropagation()
        curX = Math.min(0, Math.max(-180, baseX + dx))
        fg.style.transform = `translateX(${curX}px)`
      }
    }
    const end = () => {
      if (!active) return
      active = false
      fg.classList.remove('dragging')
      if (locked === 'h') {
        suppressClickUntil = Date.now() + 260
        if (curX < -128) {
          doDelete()
        } else if (curX < -44) {
          fg.style.transform = 'translateX(-84px)'
          wrap.dataset.open = '1'
        } else {
          fg.style.transform = ''
          wrap.dataset.open = '0'
        }
      }
      locked = null
    }

    fg.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
    fg.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
    fg.addEventListener('touchend', end)
    fg.addEventListener('touchcancel', end)
    fg.addEventListener('mousedown', e => start(e.clientX, e.clientY, e.target))
    window.addEventListener('mousemove', e => { if (active && e.buttons === 1) move(e.clientX, e.clientY, null) })
    window.addEventListener('mouseup', end)
  })
}

function attachDetailDeckSwipe(deck, canSwipe, onStep) {
  if (!deck || !canSwipe) return
  const card = deck.querySelector('#detailWordCard')
  const ghostPrev = deck.querySelector('#detailGhostPrev')
  const ghostNext = deck.querySelector('#detailGhostNext')
  if (!card) return

  let sx = 0, sy = 0, dx = 0, active = false, locked = null
  const resetAll = () => {
    card.style.transform = ''
    card.style.opacity = ''
    if (ghostPrev) { ghostPrev.style.transform = ''; ghostPrev.style.opacity = '' }
    if (ghostNext) { ghostNext.style.transform = ''; ghostNext.style.opacity = '' }
  }
  const start = (x, y, target) => {
    if (target?.closest('button')) return
    sx = x; sy = y; dx = 0; active = true; locked = null
  }
  const move = (x, y, e) => {
    if (!active) return
    const curDx = x - sx
    const curDy = y - sy
    if (locked === null && (Math.abs(curDx) > 6 || Math.abs(curDy) > 10)) {
      locked = Math.abs(curDx) >= Math.abs(curDy) * 0.55 ? 'h' : 'v'
      if (locked === 'h') {
        card.classList.add('dragging')
        ghostPrev?.classList.add('dragging')
        ghostNext?.classList.add('dragging')
      }
    }
    if (locked === 'h') {
      if (e && e.cancelable) e.preventDefault()
      if (e) e.stopPropagation()
      dx = curDx
      const w = deck.offsetWidth || 350
      const p = Math.min(1, Math.abs(dx) / (w * 0.72))
      card.style.transform = `translateX(${dx * 0.78}px) scale(${1 - p * 0.16})`
      card.style.opacity = String(1 - p * 0.75)

      const incoming = dx < 0 ? ghostNext : ghostPrev
      const other = dx < 0 ? ghostPrev : ghostNext
      if (other) {
        other.style.opacity = '0'
        other.style.transform = 'scale(.84)'
      }
      if (incoming) {
        const sign = dx < 0 ? 1 : -1
        incoming.style.transform = `translateX(${sign * (1 - p) * 56}px) scale(${0.84 + p * 0.16})`
        incoming.style.opacity = String(p)
      }
    }
  }
  const end = () => {
    if (!active) return
    active = false
    card.classList.remove('dragging')
    ghostPrev?.classList.remove('dragging')
    ghostNext?.classList.remove('dragging')
    if (locked === 'h' && Math.abs(dx) > 48) {
      const dir = dx < 0 ? 1 : -1
      const incoming = dir === 1 ? ghostNext : ghostPrev
      card.style.transform = `translateX(${-dir * 130}px) scale(.82)`
      card.style.opacity = '0'
      if (incoming) {
        incoming.style.transform = 'translateX(0px) scale(1)'
        incoming.style.opacity = '1'
      }
      setTimeout(() => onStep(dir), 220)
    } else if (locked === 'h') {
      resetAll()
    }
    locked = null
  }
  deck.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
  deck.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
  deck.addEventListener('touchend', end)
  deck.addEventListener('touchcancel', end)
  deck.addEventListener('mousedown', e => start(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (active && e.buttons === 1) move(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', end)
}

