  const dkCsCsvInp = shell.querySelector('#dkCsCsvInp')
  if (dkCsCsvInp) dkCsCsvInp.oninput = e => { dCreateSet.csvInp = e.target.value; saveDesktopDrafts() }
  const runCsvImport = async () => {
    const raw = (dCreateSet.csvInp || '').trim()
    if (!raw) return showToast('Choose a CSV file or paste CSV rows first')
    const rows = parseCsvRows(raw)
    if (!rows.length) return showToast('No CSV rows found')
    const startIdx = String(rows[0][0] || '').trim().toLowerCase() === 'word' ? 1 : 0
    const existing = new Set(dCreateSet.words.map(x => x.word.toLowerCase()))
    const toAdd = []
    for (let i = startIdx; i < rows.length; i++) {
      const r = rows[i]
      const wTxt = String(r[0] || '').trim()
      if (!wTxt || existing.has(wTxt.toLowerCase())) continue
      existing.add(wTxt.toLowerCase())
      let pos = '', def = '', quote = ''
      if (r.length === 2) {
        def = String(r[1] || '').trim()
      } else {
        pos = String(r[1] || '').trim()
        def = String(r[2] || '').trim()
        quote = String(r[3] || '').trim()
      }
      toAdd.push({ word: wTxt[0].toUpperCase() + wTxt.slice(1), pos, def, quote })
    }
    if (!toAdd.length) return showToast('No new words found in CSV')
    dCreateSet.busy = true; render()
    const needCsvDefs = toAdd.filter(i => !i.def || !i.pos).map(i => i.word)
    const batchCsvDefs = needCsvDefs.length && BOOKS.lookupWordsBatch ? await BOOKS.lookupWordsBatch(needCsvDefs) : new Map()
    const enriched = await Promise.all(toAdd.map(async item => {
      if (item.def && item.pos) return { word: item.word, pos: item.pos, pron: '', def: item.def, synonyms: [], quote: item.quote }
      const info = batchCsvDefs.get(item.word.toLowerCase()) || await BOOKS.lookupWordDetails(item.word)
      return {
        word: item.word,
        pos: item.pos || info.pos || 'word',
        pron: info.pron || '',
        def: item.def || info.def || '',
        synonyms: info.synonyms || [],
        quote: item.quote || ''
      }
    }))
    const needEx = enriched.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim())
    if (needEx.length && deps.DB?.generateWordExamples) {
      const exRes = await deps.DB.generateWordExamples(needEx.map(w => ({ word: w.word, def: w.def, pos: w.pos || '' })))
      if (exRes?.ok && exRes.results) {
        for (const w of needEx) {
          const arr = exRes.results[deps.DB.makeExampleKey(w.word, w.def)] || []
          if (arr.length) w.quote = arr[0]
        }
      }
    }
    dCreateSet.words = [...enriched, ...dCreateSet.words]
    dCreateSet.csvInp = ''
    dCreateSet.busy = false
    render()
    showToast(`Imported ${enriched.length} word${enriched.length === 1 ? '' : 's'} from CSV`)
  }
  const dkCsCsvFile = shell.querySelector('#dkCsCsvFile')
  if (dkCsCsvFile) dkCsCsvFile.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const txt = await f.text()
      dCreateSet.csvInp = txt
      if (!dCreateSet.name.trim()) dCreateSet.name = f.name.replace(/\.csv$/i, '').replace(/[_-]+/g, ' ').trim()
      await runCsvImport()
    } catch {
      showToast('Could not read that CSV file')
    }
  }
  const dkCsCsvImpBtn = shell.querySelector('#dkCsCsvImportBtn')
  if (dkCsCsvImpBtn) dkCsCsvImpBtn.onclick = runCsvImport
  const dkCsBookSearch = shell.querySelector('#dkCsBookSearchInp')
  if (dkCsBookSearch) dkCsBookSearch.oninput = e => {
    dCreateSet.bookQ = e.target.value
    clearTimeout(dCsBookTimer)
    const q = dCreateSet.bookQ.trim()
    if (q.length < 2) {
      dCreateSet.bookExt = []
      dCreateSet.bookBusy = false
      render()
    } else {
      dCreateSet.bookBusy = true
      render()
      dCsBookTimer = setTimeout(async () => {
        const hits = await BOOKS.searchExternalBooks(q)
        if ((dCreateSet.bookQ || '').trim() !== q) return
        dCreateSet.bookExt = hits
        dCreateSet.bookBusy = false
        render()
        const n = document.getElementById('dkCsBookSearchInp')
        if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
      }, 360)
    }
    const n = document.getElementById('dkCsBookSearchInp')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  shell.querySelectorAll('[data-dk-csbookpick]').forEach(btn => {
    btn.onclick = async () => {
      const list = [...BOOKS.searchBooks(dCreateSet.bookQ || ''), ...((dCreateSet.bookQ || '').trim().length >= 2 ? (dCreateSet.bookExt || []) : [])].slice(0, 12)
      const picked = list[Number(btn.dataset.dkCsbookpick)]
      if (!picked) return
      dCreateSet.bookSel = picked
      dCreateSet.bookChIdx = 0
      if (picked.hasFullText) {
        showToast(`Loading ${picked.title}...`)
        dCreateSet.bookChs = await BOOKS.loadBookChapters(picked.id)
      } else {
        dCreateSet.bookChs = []
      }
      render()
    }
  })
  const dkCsBookClear = shell.querySelector('#dkCsBookClearBtn')
  if (dkCsBookClear) dkCsBookClear.onclick = () => { dCreateSet.bookSel = null; dCreateSet.bookChs = []; dCreateSet.bookChIdx = 0; render() }
  const dkCsBookCh = shell.querySelector('#dkCsBookChSel')
  if (dkCsBookCh) dkCsBookCh.onchange = e => { dCreateSet.bookChIdx = Number(e.target.value) || 0 }
  const dkCsBookLim = shell.querySelector('#dkCsBookLimitSel')
  if (dkCsBookLim) dkCsBookLim.onchange = e => { dCreateSet.bookLimit = Number(e.target.value) || 10 }
  const dkCsBookPull = shell.querySelector('#dkCsBookPullBtn')
  if (dkCsBookPull) dkCsBookPull.onclick = async () => {
    const ch = dCreateSet.bookChs[dCreateSet.bookChIdx]
    if (!dCreateSet.bookSel || !ch?.text) return showToast('Select a chapter first')
    dCreateSet.busy = true; render()
    const pulled = await BOOKS.generateVocabFromText(ch.text, {
      bookTitle: dCreateSet.bookSel.title,
      chapterLabel: ch.label || 'Reading',
      bookCover: dCreateSet.bookSel.cover || '',
      pages: dCreateSet.bookSel.pages || null,
      limit: dCreateSet.bookLimit || 10
    })
    const existing = new Set(dCreateSet.words.map(x => x.word.toLowerCase()))
    const added = (pulled || []).filter(w => !existing.has(String(w.word || '').toLowerCase())).map(w => ({
      word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '',
      synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
      quote: w.quote || '',
      bookTitle: w.bookTitle || dCreateSet.bookSel.title,
      bookCover: w.bookCover || dCreateSet.bookSel.cover || '',
      bookChapter: w.bookChapter || ch.label || '',
      bookPage: w.bookPage || '',
      bookQuote: w.bookQuote || w.quote || ''
    }))
    dCreateSet.words = [...added, ...dCreateSet.words]
    if (!dCreateSet.name.trim()) dCreateSet.name = `${dCreateSet.bookSel.title} - ${ch.label || 'Vocabulary'}`
    dCreateSet.busy = false
    render()
    showToast(`Added ${added.length} word${added.length === 1 ? '' : 's'} from ${dCreateSet.bookSel.title}`)
  }
  const dkCsExQ = shell.querySelector('#dkCsExistingQ')
  if (dkCsExQ) dkCsExQ.oninput = e => {
    dCreateSet.existingQ = e.target.value
    render()
    const n = document.getElementById('dkCsExistingQ')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  shell.querySelectorAll('[data-dk-cspick]').forEach(btn => {
    btn.onclick = () => {
      const w = getWordById(btn.dataset.dkCspick)
      if (!w) return
      const idx = dCreateSet.words.findIndex(x => x.word.toLowerCase() === String(w.word || '').toLowerCase())
      if (idx >= 0) dCreateSet.words.splice(idx, 1)
      else dCreateSet.words.unshift({ word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '', synonyms: Array.isArray(w.synonyms) ? w.synonyms : [], quote: w.quote || '' })
      render()
    }
  })
  shell.querySelectorAll('[data-dk-csedit]').forEach(btn => {
    btn.onclick = () => {
      dCreateSet.editingIdx = Number(btn.dataset.dkCsedit)
      render()
      shell.querySelector('#dkCsEdWord')?.focus()
    }
  })
  const dkCsEdCancel = shell.querySelector('#dkCsEdCancel')
  if (dkCsEdCancel) dkCsEdCancel.onclick = () => { dCreateSet.editingIdx = -1; render() }
  const dkCsEdSave = shell.querySelector('#dkCsEdSave')
  if (dkCsEdSave) dkCsEdSave.onclick = () => {
    const idx = dCreateSet.editingIdx
    const item = dCreateSet.words[idx]
    if (!item) { dCreateSet.editingIdx = -1; render(); return }
    const wTxt = (shell.querySelector('#dkCsEdWord')?.value || '').trim()
    const pTxt = (shell.querySelector('#dkCsEdPos')?.value || '').trim()
    const dTxt = (shell.querySelector('#dkCsEdDef')?.value || '').trim()
    const qTxt = (shell.querySelector('#dkCsEdQuote')?.value || '').trim()
    if (!wTxt) return showToast('Word cannot be empty')
    item.word = wTxt[0].toUpperCase() + wTxt.slice(1)
    item.pos = pTxt || 'word'
    item.def = dTxt
    item.quote = qTxt
    dCreateSet.editingIdx = -1
    render()
  }
  shell.querySelectorAll('[data-dk-csdel]').forEach(btn => {
    btn.onclick = () => {
      const di = Number(btn.dataset.dkCsdel)
      dCreateSet.words.splice(di, 1)
      if (dCreateSet.editingIdx === di) dCreateSet.editingIdx = -1
      else if (dCreateSet.editingIdx > di) dCreateSet.editingIdx--
      render()
    }
  })
  const dkSaveCs = shell.querySelector('#dkSaveCreateSet')
  if (dkSaveCs) dkSaveCs.onclick = () => {
    const name = dCreateSet.name.trim()
    if (!name) return showToast('Enter a title for this set')
    if (!dCreateSet.words.length) return showToast('Add at least one word')
    const missing = dCreateSet.words.filter(w => !String(w.def || '').trim())
    if (missing.length) return showToast(`Add a definition for ${missing[0].word}`)
    const now = Date.now()
    const builtWords = dCreateSet.words.map((w, i) => ({
      id: 'set-' + now + '-' + i + '-' + w.word.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: w.word,
      pos: w.pos || 'word',
      pron: w.pron || '',
      def: w.def.trim(),
      synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
      source: w.bookTitle || name,
      loc: w.bookChapter || name,
      chapter: w.bookChapter || 'Set',
      quote: w.quote || '',
      ...(w.bookTitle ? { bookTitle: w.bookTitle, bookCover: w.bookCover || '', bookChapter: w.bookChapter || '', bookPage: w.bookPage || '', bookQuote: w.bookQuote || '' } : {}),
      schedule: 'SAVED',
      track: 'everyday'
    }))
    const targets = getSyncedClasses(dCreateSet.classId)
    const list = targets.length ? targets : getTeacherClasses().filter(c => c.id === dCreateSet.classId)
    for (const cls of list) {
      const setObj = {
        id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
        name,
        description: dCreateSet.description.trim(),
        dueDate: dCreateSet.dueDate || '',
        unitId: dCreateSet.unitId || '',
        words: builtWords.map(w => ({ ...w, classId: cls.id })),
        classId: cls.id,
        shared: true,
        createdAt: now
      }
      state.customSets = [setObj, ...(state.customSets || [])]
    }
    state.schoolConnected = true
    saveState()
    if (list.length) deps.syncPublishedTeacherClasses?.(list)
    const targetOpenId = dCreateSet.classId || list[0]?.id || dOpenClassId
    dCreateSet = freshCreateSet('', '', 'add')
    dCreateSetMode = false
    saveDesktopDrafts()
    state._deskTeacherTab = 'classes'
    if (targetOpenId) { dOpenClassId = targetOpenId; dClassSubTab = 'books' }
    renderAll()
    showToast(`Created set "${name}" (${builtWords.length} word${builtWords.length === 1 ? '' : 's'})`)
  }
  shell.querySelectorAll('[data-dk-delset]').forEach(btn => {
    btn.onclick = () => deps.deleteCustomSet?.(btn.dataset.dkDelset)
  })
  shell.querySelectorAll('[data-dk-clstab]').forEach(btn => {
    btn.onclick = () => { dClassSubTab = btn.dataset.dkClstab; render() }
  })
  shell.querySelectorAll('[data-dk-fscode]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const cls = getTeacherClasses().find(c => c.id === btn.dataset.dkFscode)
      if (!cls) return
      if (cls.joinLocked) return showToast('Join is locked. Unlock to project code.')
      dFullscreenCode = { id: cls.id, name: cls.name, code: cls.joinCode || '' }
      render()
    }
  })
  shell.querySelectorAll('[data-dk-copyinv]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const cls = getTeacherClasses().find(c => c.id === btn.dataset.dkCopyinv)
      if (cls) deps.copyClassInviteLink?.(cls)
    }
  })
  shell.querySelectorAll('[data-dk-regencode]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.regenerateClassCode?.(btn.dataset.dkRegencode)
    }
  })
  const dkFsClose = shell.querySelector('#dkFsClose')
  if (dkFsClose) dkFsClose.onclick = () => { dFullscreenCode = null; render() }
  const dkFsCopy = shell.querySelector('#dkFsCopy')
  if (dkFsCopy) dkFsCopy.onclick = () => {
    if (dFullscreenCode?.code) {
      navigator.clipboard?.writeText(dFullscreenCode.code).catch(() => {})
      showToast(`Copied ${dFullscreenCode.code}`)
    }
  }
  const dkFsCopyLink = shell.querySelector('#dkFsCopyLink')
  if (dkFsCopyLink) dkFsCopyLink.onclick = () => {
    if (dFullscreenCode?.code) {
      deps.copyClassInviteLink?.({ name: dFullscreenCode.name, joinCode: dFullscreenCode.code })
    }
  }
  const dkClsAssign = shell.querySelector('#dkClsAssignBook')
  if (dkClsAssign) dkClsAssign.onclick = () => {
    if (dOpenClassId) dTargetClassId = dOpenClassId
    state._deskTeacherTab = 'add'
    saveState(); render()
  }
  const dkClsWordSearch = shell.querySelector('#dkClsWordSearchInp')
  if (dkClsWordSearch) dkClsWordSearch.oninput = e => {
    dClsWordSearch = e.target.value
    render()
    const n = document.getElementById('dkClsWordSearchInp')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const dkCopyClsWordsBtn = shell.querySelector('#dkCopyClsWordsBtn')
  if (dkCopyClsWordsBtn) dkCopyClsWordsBtn.onclick = async () => {
    const q = dClsWordSearch.trim().toLowerCase()
    const list = (state.customWords || []).filter(w => {
      if (w.classId !== dOpenClassId) return false
      if (!q) return true
      return String(w.word || '').toLowerCase().includes(q) || String(w.def || '').toLowerCase().includes(q) || String(w.pos || '').toLowerCase().includes(q)
    })
    if (!list.length) return showToast('No words to copy')
    const txt = list.map(w => `${w.word}${w.def ? ` - ${w.def}` : ''}`).join('\n')
    try { await navigator.clipboard.writeText(txt) } catch {}
    showToast(`Copied ${list.length} word${list.length === 1 ? '' : 's'} to clipboard`)
  }
  const openAddClassWordModal = (defaultClsId = '') => {
    const tList = getTeacherClasses()
    if (!tList.length) return showToast('Create a class first')
    const initClsId = defaultClsId || dOpenClassId || dTargetClassId || tList[0].id
    const sheet = document.getElementById('sheet')
    const bd = document.getElementById('sheetBackdrop')
    const content = document.getElementById('sheetContent')
    if (!sheet || !bd || !content) return
    sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
    bd.classList.remove('fullscreen-mode')

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">ADD CLASS WORD</div>
          <div class="serif" style="font-size:23px;line-height:1.15">Add Word</div>
        </div>
        <button type="button" class="sheet-icon-btn" id="dkClsWModalClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="app-pos" style="font-size:12px">Leave definition or part of speech blank to auto-fill from the dictionary.</div>
      ${!defaultClsId ? `
        <div>
          <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">CLASS</div>
          <select class="app-select" id="dkClsWModalClsSel">
            ${tList.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === initClsId ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
          </select>
        </div>
      ` : ''}
      <div class="name-row">
        <div>
          <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">WORD</div>
          <input class="app-input" id="dkClsWWord" placeholder="e.g. Pragmatic">
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">PART OF SPEECH</div>
          <select class="app-select" id="dkClsWPosSel">
            <option value="">Auto-detect</option>
            <option value="n.">Noun (n.)</option>
            <option value="v.">Verb (v.)</option>
            <option value="adj.">Adjective (adj.)</option>
            <option value="adv.">Adverb (adv.)</option>
            <option value="prep.">Preposition (prep.)</option>
            <option value="conj.">Conjunction (conj.)</option>
            <option value="interj.">Interjection (interj.)</option>
            <option value="phrase">Phrase / Idiom</option>
            <option value="other">Other...</option>
          </select>
        </div>
      </div>
      <div id="dkClsWPosOtherWrap" style="display:none">
        <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">CUSTOM PART OF SPEECH</div>
        <input class="app-input" id="dkClsWPosOther" placeholder="e.g. pron., aux. v., prefix">
      </div>
      <div>
        <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DEFINITION</div>
        <textarea class="app-textarea" id="dkClsWDef" style="min-height:68px" placeholder="Definition (auto-fills if blank)..."></textarea>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
          <span class="app-pos" style="font-size:11.5px">EXAMPLE / QUOTE (OPTIONAL)</span>
          <button type="button" class="chip-btn" id="dkClsGenExBtn" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate Example</button>
        </div>
        <textarea class="app-textarea" id="dkClsWQuote" style="min-height:60px" placeholder="Example sentence or quote from reading..."></textarea>
      </div>
      <div class="app-btns" style="margin-top:4px">
        <button type="button" class="app-btn" id="dkClsWModalCancel">Cancel</button>
        <button type="button" class="app-btn p" id="dkClsAddWordBtn">${ms('add_circle', 'ms-sm')} Add Word</button>
      </div>
    `

    sheet.style.transform = ''
    bd.classList.add('open')
    bindAndRestoreFormDrafts(content)
    const closeM = () => { bd.classList.remove('open'); sheet.style.transform = '' }
    content.querySelector('#dkClsWModalClose').onclick = closeM
    content.querySelector('#dkClsWModalCancel').onclick = closeM

    const posSel = content.querySelector('#dkClsWPosSel')
    const posOtherWrap = content.querySelector('#dkClsWPosOtherWrap')
    if (posSel) posSel.onchange = e => {
      dClsWPosSel = e.target.value
      if (posOtherWrap) posOtherWrap.style.display = dClsWPosSel === 'other' ? '' : 'none'
      if (dClsWPosSel === 'other') content.querySelector('#dkClsWPosOther')?.focus()
    }
    const genBtn = content.querySelector('#dkClsGenExBtn')
    if (genBtn) {
      const syncLbl = async () => {
        const wTxt = (content.querySelector('#dkClsWWord')?.value || '').trim()
        const dTxt = (content.querySelector('#dkClsWDef')?.value || '').trim()
        if (!wTxt || !dTxt) return
        const hit = await deps.DB?.peekCachedExample?.(wTxt, dTxt)
        genBtn.innerHTML = `${ms('format_quote', 'ms-xs')} ${hit ? 'Use Example' : 'Generate Example'}`
      }
      content.querySelector('#dkClsWWord')?.addEventListener('blur', syncLbl)
      content.querySelector('#dkClsWDef')?.addEventListener('blur', syncLbl)
      genBtn.onclick = async () => {
        const wTxt = (content.querySelector('#dkClsWWord')?.value || '').trim()
        const dTxt = (content.querySelector('#dkClsWDef')?.value || '').trim()
        const pSel = content.querySelector('#dkClsWPosSel')?.value || ''
        const pTxt = pSel === 'other' ? (content.querySelector('#dkClsWPosOther')?.value || '').trim() : pSel
        if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
        genBtn.disabled = true
        genBtn.textContent = 'Loading...'
        const res = await deps.DB?.generateWordExamples?.([{ word: wTxt, def: dTxt, pos: pTxt }])
        genBtn.disabled = false
        if (!res?.ok) {
          genBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
          return showToast(res?.error || 'Could not generate example')
        }
        const list = res.results[deps.DB.makeExampleKey(wTxt, dTxt)] || []
        if (!list.length) {
          genBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate Example`
          return showToast('No example returned')
        }
        genBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
        const qEl = content.querySelector('#dkClsWQuote')
        if (qEl) qEl.value = list[0]
        dFormDrafts.dkClsWQuote = list[0]
        saveDesktopDrafts()
      }
    }
    const addBtn = content.querySelector('#dkClsAddWordBtn')
    if (addBtn) addBtn.onclick = async () => {
      const chosenId = defaultClsId || content.querySelector('#dkClsWModalClsSel')?.value || initClsId
      const openCls = getTeacherClasses().find(c => c.id === chosenId)
      const word = (content.querySelector('#dkClsWWord')?.value || '').trim()
      const selPos = content.querySelector('#dkClsWPosSel')?.value || ''
      let pos = selPos === 'other' ? (content.querySelector('#dkClsWPosOther')?.value || '').trim() : selPos.trim()
      let def = (content.querySelector('#dkClsWDef')?.value || '').trim()
      const quote = (content.querySelector('#dkClsWQuote')?.value || '').trim()
      if (!openCls || !word) return showToast('Enter a word first')
      addBtn.disabled = true
      let synonyms = []
      if (!def || !pos) {
        const info = await BOOKS.lookupWordDetails(word)
        if (!def) def = info.def
        synonyms = info.synonyms
        if (!pos) pos = info.pos || 'word'
      }
      dClsWPosSel = ''
      clearFormDrafts(['dkClsWWord', 'dkClsWPosSel', 'dkClsWPosOther', 'dkClsWDef', 'dkClsWQuote'])
      const targets = getSyncedClasses(openCls.id)
      const syncKey = targets.length > 1 ? ('wsync-' + Date.now()) : ''
      const added = targets.map((cls, idx) => ({
        id: `custom-${Date.now()}-${idx}`, classId: cls.id, syncKey,
        word: word[0].toUpperCase() + word.slice(1), pos, def, synonyms,
        source: cls.name, loc: 'Class Word', chapter: 'Custom', quote, schedule: 'NOW', track: 'ela'
      }))
      state.customWords = [...added, ...state.customWords]
      state.schoolConnected = true
      closeM()
      saveState(); deps.syncPublishedTeacherClasses?.(targets); renderAll(); generateWordAudio(word)
      showToast(`Added ${word} to ${openCls.name}`)
    }
    setTimeout(() => content.querySelector('#dkClsWWord')?.focus(), 50)
  }
  const dkOpenAddClsW = shell.querySelector('#dkOpenAddClsWordModal')
  if (dkOpenAddClsW) dkOpenAddClsW.onclick = () => openAddClassWordModal(dOpenClassId || '')
  const dkHubCreateW = shell.querySelector('#dkHubCreateWord')
  if (dkHubCreateW) dkHubCreateW.onclick = () => openAddClassWordModal('')
  const dkBF = shell.querySelector('#dkBookFilterSel')
  if (dkBF) dkBF.onchange = e => { dFilterClassId = e.target.value; render() }
  const dkGoAdd = shell.querySelector('#dkGoAddBook')
  if (dkGoAdd) dkGoAdd.onclick = () => { state._deskTeacherTab = 'add'; render() }
  const dkEmptyAdd = shell.querySelector('#dkEmptyAddBook')
  if (dkEmptyAdd) dkEmptyAdd.onclick = () => { state._deskTeacherTab = 'add'; render() }
  shell.querySelectorAll('[data-dk-jumpcls]').forEach(btn => {
    btn.onclick = () => {
      const cid = btn.dataset.dkJumpcls
      if (!cid) return
      state._deskTeacherTab = 'classes'
      dOpenClassId = cid
      dClassSubTab = 'books'
      render()
    }
  })
  shell.querySelectorAll('[data-dk-quickbook]').forEach(btn => {
    btn.onclick = () => {
      state._deskTeacherTab = 'add'
      render()
      const pick = shell.querySelector(`[data-dk-pickbook="${btn.dataset.dkQuickbook}"]`)
      if (pick) pick.click()
    }
  })
  shell.querySelectorAll('[data-dk-delbookgroup]').forEach(btn => {
    btn.onclick = () => {
      const ids = new Set(String(btn.dataset.dkDelbookgroup || '').split(',').filter(Boolean))
      if (!ids.size) return
      state.assignedBooks = getAssignedBooks().filter(b => !ids.has(b.id))
      saveState(); deps.syncPublishedTeacherClasses?.(getTeacherClasses())
      renderAll(); showToast('Removed book')
    }
  })
  shell.querySelectorAll('[data-dk-delbook]').forEach(btn => {
    btn.onclick = () => {
      const target = getAssignedBooks().find(b => b.id === btn.dataset.dkDelbook)
      state.assignedBooks = target?.syncKey
        ? getAssignedBooks().filter(b => b.syncKey !== target.syncKey)
        : getAssignedBooks().filter(b => b.id !== btn.dataset.dkDelbook)
      saveState(); renderAll(); showToast('Removed book')
    }
  })
  const dkBS = shell.querySelector('#dkBookSearch')
  if (dkBS) dkBS.oninput = e => {
    desktopBookQuery = e.target.value
    clearTimeout(dExtTimer)
    const q = desktopBookQuery.trim()
    if (q.length < 2) {
      dExtBooks = []
      dExtBusy = false
      render()
    } else {
      dExtBusy = true
      render()
      dExtTimer = setTimeout(async () => {
        const hits = await BOOKS.searchExternalBooks(q)
        if (desktopBookQuery.trim() !== q) return
        dExtBooks = hits
        dExtBusy = false
        render()
        const n = document.getElementById('dkBookSearch')
        if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
      }, 360)
    }
    const n = document.getElementById('dkBookSearch')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const getActiveBookTextAndLabel = () => {
    const isPdf = Boolean(dSelectedBook?.isCustomPdf && Array.isArray(dSelectedBook.pages) && dSelectedBook.pages.length)
    if (isPdf) {
      if (dPdfScope === 'pages') {
        const nums = BOOKS.parsePageSelection(dPdfPagesInp, dSelectedBook.numPages)
        if (!nums.length) return { text: '', label: '' }
        const set = new Set(nums)
        const text = dSelectedBook.pages.filter(p => set.has(p.page)).map(p => p.text).join('\n\n')
        return { text, label: nums.length === 1 ? `Page ${nums[0]}` : `Pages ${dPdfPagesInp.trim()}` }
      }
      const idxs = [...dPdfSelectedChIdxs].filter(i => dChapters[i]).sort((a, b) => a - b)
      if (!idxs.length && dChapters.length) idxs.push(0)
      const text = idxs.map(i => dChapters[i].text).join('\n\n')
      const label = idxs.length === 1 ? dChapters[idxs[0]].label : `${idxs.length} Chapters`
      return { text, label }
    }
    const ch = dChapters[dChapterIdx]
    return ch ? { text: ch.text, label: ch.label } : { text: '', label: '' }
  }
