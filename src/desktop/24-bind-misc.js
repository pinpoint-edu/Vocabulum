  // Clamp class card word pills & collapsed 24-book library cleanly to at most 2 rows (stop before a 3rd row forms)
  requestAnimationFrame(() => {
    shell.querySelectorAll('.cls-card-words, .cls-lib-clamp').forEach(box => {
      const items = [...box.children]
      if (!items.length) return
      const rowTops = []
      for (const el of items) {
        const top = el.offsetTop
        if (!rowTops.some(t => Math.abs(t - top) <= 4)) {
          if (rowTops.length >= 2) {
            el.remove()
            continue
          }
          rowTops.push(top)
        }
      }
    })
    // Clamp Recently Mastered chips so they never stretch the container vertically past the Study Activity card
    const actCard = shell.querySelector('#dkActivityCard')
    const mastCard = shell.querySelector('#dkMasteredCard')
    const mastStrip = mastCard?.querySelector('.dk-mastered-strip')
    if (actCard && mastCard && mastStrip) {
      const maxH = Math.max(180, actCard.offsetHeight)
      while (mastStrip.children.length > 1 && mastCard.offsetHeight > maxH + 2) {
        mastStrip.lastElementChild.remove()
      }
    }
  })
  shell.querySelectorAll('[data-dk-stuclstab]').forEach(btn => {
    btn.onclick = () => { dStuClassSubTab = btn.dataset.dkStuclstab; render() }
  })
  shell.querySelectorAll('[data-dk-stuunit]').forEach(btn => {
    btn.onclick = () => { dStuUnitTab = btn.dataset.dkStuunit; render() }
  })
  shell.querySelectorAll('[data-dk-tunit]').forEach(btn => {
    btn.onclick = () => { dTeacherUnitTab = btn.dataset.dkTunit; render() }
  })
  const dkAddUnit = shell.querySelector('#dkAddUnitBtn')
  const dkNewUnitInp = shell.querySelector('#dkNewUnitInp')
  const runAddUnit = () => {
    const nm = (dkNewUnitInp?.value || '').trim()
    if (!nm || !dOpenClassId) return
    deps.addClassUnit?.(dOpenClassId, nm)
  }
  if (dkAddUnit) dkAddUnit.onclick = runAddUnit
  if (dkNewUnitInp) dkNewUnitInp.onkeydown = e => { if (e.key === 'Enter') runAddUnit() }
  shell.querySelectorAll('[data-dk-unitmenu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-dk-unitmenu="${btn.dataset.dkUnitmenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-dk-togunit]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.toggleClassUnitActive?.(dOpenClassId, btn.dataset.dkTogunit)
    }
  })
  shell.querySelectorAll('[data-dk-transunit-tog]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const list = shell.querySelector(`[data-dk-transunit-list="${btn.dataset.dkTransunitTog}"]`)
      if (list) list.style.display = list.style.display === 'flex' ? 'none' : 'flex'
    }
  })
  shell.querySelectorAll('[data-dk-transunit-from]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      if (dOpenClassId) deps.transferUnitItems?.(dOpenClassId, btn.dataset.dkTransunitFrom, btn.dataset.dkTransunitTo)
    }
  })
  shell.querySelectorAll('[data-dk-delunit]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      if (deps.openDeleteUnitModal) deps.openDeleteUnitModal(dOpenClassId, btn.dataset.dkDelunit)
      else deps.deleteClassUnit?.(dOpenClassId, btn.dataset.dkDelunit)
    }
  })
  const dkRefRoster = shell.querySelector('#dkRefRosterBtn')
  if (dkRefRoster) dkRefRoster.onclick = () => deps.refreshTeacherRosters?.(dOpenClassId)
  shell.querySelectorAll('[data-dk-itemunit]').forEach(sel => {
    sel.onchange = e => {
      const [type, itemId] = String(sel.dataset.dkItemunit || '').split(':')
      deps.assignItemUnit?.(type, itemId, e.target.value, dOpenClassId)
    }
  })
  const dkClsSideFc = shell.querySelector('[data-dk-cls-sidefc]')
  if (dkClsSideFc) dkClsSideFc.onclick = () => shell.querySelector('#dkCurrFc')?.click()
  const dkClsSideQz = shell.querySelector('[data-dk-cls-sideqz]')
  if (dkClsSideQz) dkClsSideQz.onclick = () => shell.querySelector('#dkCurrQz')?.click()
  const dkClsCreateSetP = shell.querySelector('#dkClsCreatePersonalSet')
  if (dkClsCreateSetP) dkClsCreateSetP.onclick = () => deps.openCreateSetModal?.()
  const dkClsBrowseLib = shell.querySelector('#dkClsBrowseLib')
  if (dkClsBrowseLib) dkClsBrowseLib.onclick = () => { dOpenStuClassId = null; dLibExpanded = true; render() }
  const dkClsPracSaved = shell.querySelector('#dkClsPracSaved')
  if (dkClsPracSaved) dkClsPracSaved.onclick = () => {
    const ids = state.savedIds.length ? [...state.savedIds] : getFeedWords().slice(0, 8).map(w => w.id)
    if (ids.length) openFlashcards(ids, 'Saved Words', 0, 0)
  }
  const dkToggleLib = shell.querySelector('#dkToggleLibBtn')
  if (dkToggleLib) dkToggleLib.onclick = () => { dLibExpanded = !dLibExpanded; render() }
  shell.querySelectorAll('[data-dk-libbook]').forEach(btn => {
    btn.onclick = async () => {
      const book = (BOOKS?.PUBLIC_DOMAIN_PACK || []).find(b => b.id === btn.dataset.dkLibbook)
      if (!book) return
      const sheet = document.getElementById('sheet')
      const content = document.getElementById('sheetContent')
      const bd = document.getElementById('sheetBackdrop')
      if (!sheet || !content || !bd) return
      sheet.classList.remove('tall', 'full', 'fullscreen')
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            <img src="${escapeHtml(book.cover)}" style="width:42px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--line)" alt="">
            <div style="min-width:0">
              <div class="app-eyebrow">${escapeHtml(book.subject || 'CLASSIC')} · PUBLIC DOMAIN</div>
              <div class="serif" style="font-size:22px;line-height:1.15">${escapeHtml(book.title)}</div>
              <div class="app-pos">${escapeHtml(book.author)}</div>
            </div>
          </div>
          <button class="sheet-icon-btn" id="libPrevClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div id="libPrevBody" class="app-pos" style="padding:18px 0;text-align:center">Loading vocabulary from Chapter 1...</div>
      `
      sheet.style.transform = ''
      bd.classList.add('open')
      content.querySelector('#libPrevClose').onclick = () => bd.classList.remove('open')
      try {
        const chapters = await BOOKS.loadBookChapters(book.id)
        const ch = chapters[0]
        const words = ch ? await BOOKS.generateVocabFromText(ch.text, { bookTitle: book.title, chapterLabel: ch.label, limit: 6 }) : []
        const body = content.querySelector('#libPrevBody')
        if (!body) return
        if (!words.length) {
          body.textContent = 'Could not load preview words for this book.'
          return
        }
        body.style.textAlign = 'left'
        body.style.padding = '0'
        body.innerHTML = `
          <div class="app-pos" style="margin-bottom:8px">Sample vocabulary from ${escapeHtml(ch.label)} (${words.length} words)</div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:min(48dvh, 380px);overflow-y:auto">
            ${words.map((w, idx) => `
              <div style="padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid var(--line);display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div><b class="serif" style="font-size:16px">${escapeHtml(w.word)}</b> <span class="app-pos">${escapeHtml(w.pos || '')}</span></div>
                  <div style="display:flex;gap:6px;align-items:center">
                    <button class="speak-btn" data-lib-spk="${escapeHtml(w.word)}" style="width:28px;height:28px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                    <button class="chip-btn" data-lib-save="${idx}">${ms('bookmark', 'ms-xs')} Save</button>
                  </div>
                </div>
                <div style="font-size:13px;line-height:1.4">${escapeHtml(w.def || '')}</div>
              </div>
            `).join('')}
          </div>
        `
        body.querySelectorAll('[data-lib-spk]').forEach(sb => {
          sb.onclick = () => speakWord(sb.dataset.libSpk, sb)
        })
        body.querySelectorAll('[data-lib-save]').forEach(sb => {
          sb.onclick = () => {
            const w = words[Number(sb.dataset.libSave)]
            if (!w) return
            if (!state.personalWords) state.personalWords = []
            if (!state.personalWords.some(x => x.id === w.id)) state.personalWords.unshift(w)
            if (!state.savedIds.includes(w.id)) state.savedIds.unshift(w.id)
            saveState()
            sb.textContent = 'Saved'
            sb.disabled = true
            renderAll()
            showToast(`Saved "${w.word}" from ${book.title}`)
          }
        })
      } catch {
        const body = content.querySelector('#libPrevBody')
        if (body) body.textContent = 'Could not load preview words.'
      }
    }
  })
  const runProfQuiz = () => {
    const ids = state.savedIds.length ? [...state.savedIds].slice(0, 12) : getFeedWords().slice(0, 12).map(w => w.id)
    if (ids.length) openMixedQuiz(ids, 'Quick Quiz', 0, 0)
  }
  const dkProfQz = shell.querySelector('#dkProfQuizBtn')
  if (dkProfQz) dkProfQz.onclick = runProfQuiz
  const dkProfStartQz = shell.querySelector('#dkProfStartQuiz')
  if (dkProfStartQz) dkProfStartQz.onclick = runProfQuiz
  shell.querySelectorAll('[data-dk-setfc]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkSetfc)
      if (s) openFlashcards((s.words || []).map(x => x.id), s.name, 0, 0)
    }
  })
  shell.querySelectorAll('[data-dk-setqz]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkSetqz)
      if (s) openMixedQuiz((s.words || []).map(x => x.id), s.name, 0, 0)
    }
  })
  shell.querySelectorAll('[data-dk-bkfc]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkBkfc)
      if (b) openFlashcards((b.words || []).map(x => x.id), b.title, 0, 0)
    }
  })
  shell.querySelectorAll('[data-dk-bkqz]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkBkqz)
      if (b) openMixedQuiz((b.words || []).map(x => x.id), b.title, 0, 0)
    }
  })
  const dkCurrChgSch = shell.querySelector('#dkCurrChangeSchool')
  if (dkCurrChgSch) dkCurrChgSch.onclick = () => openOverlay({ type: 'school' })
  const dkFeedFc = shell.querySelector('#dkFeedFcBtn')
  if (dkFeedFc) dkFeedFc.onclick = () => {
    const ids = getFeedWords().slice(0, 12).map(w => w.id)
    if (ids.length) openFlashcards(ids, "Today's Words", 0, 0)
  }
  const dkFeedQz = shell.querySelector('#dkFeedQzBtn')
  if (dkFeedQz) dkFeedQz.onclick = () => {
    const ids = getFeedWords().slice(0, 12).map(w => w.id)
    if (ids.length) openMixedQuiz(ids, "Today's Words", 0, 0)
  }
  const dkPrev = shell.querySelector('#dkPrevWordBtn')
  if (dkPrev) dkPrev.onclick = () => {
    const feed = getFeedWords()
    if (!feed.length) return
    const curIdx = feed.findIndex(w => w.id === activeDetailId)
    if (curIdx <= 0) { window._dkUnlockHeroCard?.(); return }
    const nextIdx = curIdx - 1
    dWordAnimDir = window._dkArrowRepeat ? 'blur-prev' : 'prev'
    window._dkArrowRepeat = false
    activeDetailId = feed[nextIdx].id
    render()
    if (nextIdx === 0) window._dkScheduleHeroUnlock?.(160)
  }
  const dkNext = shell.querySelector('#dkNextWordBtn')
  if (dkNext) dkNext.onclick = () => {
    const feed = getFeedWords()
    if (!feed.length) return
    const curIdx = feed.findIndex(w => w.id === activeDetailId)
    const idx = curIdx >= 0 ? curIdx : 0
    if (idx >= feed.length - 1) { window._dkUnlockHeroCard?.(); return }
    const nextIdx = idx + 1
    dWordAnimDir = window._dkArrowRepeat ? 'blur-next' : 'next'
    window._dkArrowRepeat = false
    activeDetailId = feed[nextIdx].id
    render()
    if (nextIdx >= feed.length - 1) window._dkScheduleHeroUnlock?.(160)
  }
  const dkSS = shell.querySelector('#dkSavedSearch')
  if (dkSS) dkSS.oninput = e => {
    dSavedSearch = e.target.value; render()
    const n = document.getElementById('dkSavedSearch')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const dkSFc = shell.querySelector('#dkSavedFc')
  if (dkSFc) dkSFc.onclick = () => openFlashcards([...state.savedIds], 'Saved Words', 0, 0)
  const dkSQz = shell.querySelector('#dkSavedQz')
  if (dkSQz) dkSQz.onclick = () => openMixedQuiz([...state.savedIds], 'Saved Words', 0, 0)
  shell.querySelectorAll('[data-dk-opencoll]').forEach(el => {
    el.onclick = e => { e.stopPropagation(); dOpenSavedColl = el.dataset.dkOpencoll; render() }
  })
  const dkBackColl = shell.querySelector('#dkSavedBackColls')
  if (dkBackColl) dkBackColl.onclick = () => { dOpenSavedColl = null; render() }
  const dkOpenPrint = shell.querySelector('#dkOpenCollPrint')
  if (dkOpenPrint && dOpenSavedColl) dkOpenPrint.onclick = () => {
    const words = state.savedIds.map(id => getAllWords().find(x => x.id === id)).filter(w => w && getCollectionName(w) === dOpenSavedColl)
    deps.printVocabQuiz?.(dOpenSavedColl, words)
  }
  shell.querySelectorAll('[data-dk-editset]').forEach(btn => {
    btn.onclick = () => deps.openCreateSetModal?.('', btn.dataset.dkEditset)
  })
  shell.querySelectorAll('[data-dk-printset]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkPrintset)
      if (s) deps.printVocabQuiz?.(s.name, s.words || [])
    }
  })
  shell.querySelectorAll('[data-dk-printbook]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkPrintbook)
      if (b) deps.printVocabQuiz?.(b.title, b.words || [])
    }
  })
  const dkTroubleBtn = shell.querySelector('#dkAssignTroubleBtn')
  if (dkTroubleBtn && dOpenClassId) dkTroubleBtn.onclick = () => {
    const cls = getTeacherClasses().find(c => c.id === dOpenClassId)
    const rows = (deps.getMasteryRows?.() || []).filter(r => r.missPct > 0).sort((a, b) => b.missPct - a.missPct).slice(0, 5)
    if (!cls || !rows.length) return
    const allW = getAllWords()
    const picked = rows.map(r => allW.find(w => w.word.toLowerCase() === String(r.word || '').toLowerCase())).filter(Boolean)
    if (!picked.length) return showToast('Could not match trouble words')
    const now = Date.now()
    const setObj = {
      id: 'cset-' + now + '-rev',
      name: `${cls.name} Review Set`,
      description: `Targeted review for most-missed words`,
      words: picked.map(w => ({ ...w, classId: cls.id })),
      classId: cls.id,
      shared: true,
      createdAt: now
    }
    state.customSets = [setObj, ...(state.customSets || [])]
    saveState()
    deps.syncPublishedTeacherClasses?.([cls])
    dClassSubTab = 'books'
    renderAll()
    showToast(`Shared "${setObj.name}" (${picked.length} words) with ${cls.name}`)
  }
  const dkOpenFc = shell.querySelector('#dkOpenCollFc')
  if (dkOpenFc && dOpenSavedColl) dkOpenFc.onclick = () => {
    const ids = state.savedIds.filter(id => { const w = getAllWords().find(x => x.id === id); return w && getCollectionName(w) === dOpenSavedColl })
    if (ids.length) openFlashcards(ids, dOpenSavedColl, 0, 0)
  }
  const dkOpenQz = shell.querySelector('#dkOpenCollQz')
  if (dkOpenQz && dOpenSavedColl) dkOpenQz.onclick = () => {
    const ids = state.savedIds.filter(id => { const w = getAllWords().find(x => x.id === id); return w && getCollectionName(w) === dOpenSavedColl })
    if (ids.length) openMixedQuiz(ids, dOpenSavedColl, 0, 0)
  }
  shell.querySelectorAll('[data-dk-unsave]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      toggleSave(btn.dataset.dkUnsave)
      render()
      showToast('Removed from Saved')
    }
  })
  shell.querySelectorAll('[data-dk-prac]').forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.dkPrac
      const ids = state.savedIds.filter(id => {
        const w = getAllWords().find(x => x.id === id)
        return w && getCollectionName(w) === name
      })
      if (ids.length) openPracticeMenu(ids, name)
    }
  })
  const dkCurrCls = shell.querySelector('#dkCurrClsSel')
  if (dkCurrCls) dkCurrCls.onchange = e => { state._deskCurrClass = e.target.value; render() }
  const dkCurrBk = shell.querySelector('#dkCurrBookSel')
  if (dkCurrBk) dkCurrBk.onchange = e => { state.activeBookId = e.target.value; saveState(); render() }
  const dkCurrFc = shell.querySelector('#dkCurrFc')
  if (dkCurrFc) dkCurrFc.onclick = () => {
    const stuCls = (deps.getStudentClasses?.() || []).find(c => c.id === dOpenStuClassId)
    if (stuCls?.recentWords?.length) openFlashcards(stuCls.recentWords.map(x => x.id), stuCls.name, 0, 0)
  }
  const dkCurrQz = shell.querySelector('#dkCurrQz')
  if (dkCurrQz) dkCurrQz.onclick = () => {
    const stuCls = (deps.getStudentClasses?.() || []).find(c => c.id === dOpenStuClassId)
    if (stuCls?.recentWords?.length) openMixedQuiz(stuCls.recentWords.map(x => x.id), stuCls.name, 0, 0)
  }
  const dkFindSch = shell.querySelector('#dkFindSchoolBtn')
  if (dkFindSch) dkFindSch.onclick = () => openOverlay({ type: 'school' })
  const dkEditP = shell.querySelector('#dkEditProfBtn')
  if (dkEditP) dkEditP.onclick = openEditProfileSheet
  shell.querySelectorAll('[data-dk-pbook]').forEach(btn => {
    btn.onclick = () => { state.activeBookId = btn.dataset.dkPbook; state.tab = 'curriculum'; saveState(); render() }
  })

