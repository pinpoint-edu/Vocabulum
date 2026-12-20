  // Horizontal scroll arrow bindings (Books & Words rows)
  shell.querySelectorAll('[data-hscroll-prev]').forEach(btn => {
    btn.onclick = () => {
      const row = document.getElementById(btn.dataset.hscrollPrev)
      if (row) row.scrollBy({ left: -320, behavior: 'smooth' })
    }
  })
  shell.querySelectorAll('[data-hscroll-next]').forEach(btn => {
    btn.onclick = () => {
      const row = document.getElementById(btn.dataset.hscrollNext)
      if (row) row.scrollBy({ left: 320, behavior: 'smooth' })
    }
  })

  // Common speak / save / recall / open bindings
  shell.querySelectorAll('[data-dk-speak]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); speakWord(btn.dataset.dkSpeak, btn) }
  })
  const dkSlowBtn = shell.querySelector('#dkSlowAudioBtn')
  if (dkSlowBtn) dkSlowBtn.onclick = () => deps.toggleSlowAudio?.()
  const dkReadBtn = shell.querySelector('#dkReadCardBtn')
  if (dkReadBtn) dkReadBtn.onclick = () => {
    const f = getFeedWords()
    const curW = f.find(w => w.id === activeDetailId) || f[0]
    if (curW) deps.readCardAloud?.(curW, dkReadBtn)
  }
  const dkLockCls = shell.querySelector('#dkToggleLockCls')
  if (dkLockCls && dOpenClassId) dkLockCls.onclick = () => deps.toggleClassJoinLock?.(dOpenClassId)
  const dkSbBtn = shell.querySelector('#dkSmartboardBtn')
  if (dkSbBtn && dOpenClassId) dkSbBtn.onclick = () => {
    const tCls = getTeacherClasses().find(c => c.id === dOpenClassId)
    if (!tCls) return
    const books = getAssignedBooks().filter(b => b.classId === tCls.id || b.subject === tCls.name)
    const sets = (state.customSets || []).filter(s => s.shared && s.classId === tCls.id)
    const words = [
      ...sets.flatMap(s => s.words || []),
      ...state.customWords.filter(w => w.classId === tCls.id || w.source === tCls.name),
      ...books.flatMap(b => b.words || [])
    ]
    deps.openSmartboardWordModal?.(words, 0)
  }
  const dkTrBtn = shell.querySelector('#dkProjectTroubleBtn')
  if (dkTrBtn && dOpenClassId) dkTrBtn.onclick = () => {
    const tCls = getTeacherClasses().find(c => c.id === dOpenClassId)
    if (!tCls) return
    const allW = getAllWords()
    const mRows = (deps.getMasteryRows ? deps.getMasteryRows() : []).filter(r => r && Number(r.attempts || 0) > 0)
    const byWord = new Map()
    for (const r of mRows) {
      const k = String(r.word || '').toLowerCase()
      if (!k) continue
      const cur = byWord.get(k) || { word: r.word, attempts: 0, correct: 0 }
      cur.attempts += Number(r.attempts || 0)
      cur.correct += Number(r.correct || 0)
      byWord.set(k, cur)
    }
    const troubleNames = [...byWord.values()]
      .map(x => ({ ...x, acc: x.correct / Math.max(1, x.attempts) }))
      .filter(x => x.acc < 0.8)
      .sort((a, b) => a.acc - b.acc)
      .slice(0, 3)
      .map(x => x.word.toLowerCase())
    const words = troubleNames.map(n => allW.find(w => (w.word || '').toLowerCase() === n) || { word: n, def: '' })
    deps.openSmartboardWordModal?.(words, 0)
  }
  shell.querySelectorAll('[data-dk-save]').forEach(btn => {
    btn.onclick = () => { toggleSave(btn.dataset.dkSave); render() }
  })
  shell.querySelectorAll('[data-dk-recall]').forEach(btn => {
    btn.onclick = () => openRecallQuiz(btn.dataset.dkRecall)
  })
  shell.querySelectorAll('[data-dk-word]').forEach(btn => {
    btn.onclick = () => { activeDetailId = btn.dataset.dkWord; render() }
  })
  const openEls = [...shell.querySelectorAll('[data-dk-open]')]
  const visibleListIds = [...new Set(openEls.map(x => x.dataset.dkOpen).filter(Boolean))]
  openEls.forEach(el => {
    el.onclick = e => {
      if (e.target.closest('button')) return
      openOverlay({ type: 'detail', wordId: el.dataset.dkOpen, listIds: visibleListIds.length ? visibleListIds : undefined })
    }
  })

