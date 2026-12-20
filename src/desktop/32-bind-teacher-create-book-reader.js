  const loadDeskCh = idx => {
    dChapterIdx = idx
    const { text } = getActiveBookTextAndLabel()
    dParagraphs = text ? BOOKS.splitChapterParagraphs(text) : []
    dRecSet = text ? BOOKS.getRecommendedWordSet(text, 34) : new Set()
    dPickedWords = new Set()
  }
  const compressCoverFile = file => new Promise(resolve => {
    const fr = new FileReader()
    fr.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 360, maxH = 540
        const sc = Math.min(1, maxW / img.width, maxH / img.height)
        const cv = document.createElement('canvas')
        cv.width = Math.max(1, Math.round(img.width * sc))
        cv.height = Math.max(1, Math.round(img.height * sc))
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
        resolve(cv.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = () => resolve(String(fr.result || ''))
      img.src = String(fr.result || '')
    }
    fr.onerror = () => resolve('')
    fr.readAsDataURL(file)
  })
  const dkOpenCb = shell.querySelector('#dkOpenCreateBook')
  if (dkOpenCb) dkOpenCb.onclick = () => {
    dCreateBookMode = true
    const hasDraft = Boolean((dCreateBook.title || '').trim() || (dCreateBook.author || '').trim() || dCreateBook.cover)
    if (!hasDraft) {
      dCreateBook = { title: '', author: '', cover: '', pdfName: '', numPages: 0, pages: [], chapters: [], analyzing: false, progress: '', lookupQ: '', lookupRes: [], lookupBusy: false }
    }
    render()
  }
  const dkCancelCb = shell.querySelector('#dkCancelCreateBook')
  if (dkCancelCb) dkCancelCb.onclick = () => { dCreateBookMode = false; render() }
  const syncCbGenericPreview = () => {
    if (dCreateBook.cover) return
    const img = shell.querySelector('#dkCbCoverPreview')
    const cbCls = getTeacherClasses().find(c => c.id === (dTargetClassId || dOpenClassId)) || getTeacherClasses()[0]
    if (img) img.src = BOOKS.generateGenericBookCover(dCreateBook.title, dCreateBook.author, cbCls?.color)
  }
  const dkCbTitle = shell.querySelector('#dkCbTitle')
  if (dkCbTitle) dkCbTitle.oninput = e => {
    dCreateBook.title = e.target.value
    const btn = shell.querySelector('#dkCreateBookContinue')
    if (btn) btn.disabled = dCreateBook.analyzing || !dCreateBook.title.trim()
    syncCbGenericPreview()
    saveDesktopDrafts()
  }
  const dkCbAuthor = shell.querySelector('#dkCbAuthor')
  if (dkCbAuthor) dkCbAuthor.oninput = e => {
    dCreateBook.author = e.target.value
    syncCbGenericPreview()
    saveDesktopDrafts()
  }
  const dkCbCoverFile = shell.querySelector('#dkCbCoverFile')
  if (dkCbCoverFile) dkCbCoverFile.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    dCreateBook.cover = await compressCoverFile(f)
    render()
  }
  const dkCbUploadBtn = shell.querySelector('#dkCbUploadCoverBtn')
  if (dkCbUploadBtn) dkCbUploadBtn.onclick = () => shell.querySelector('#dkCbCoverFile')?.click()
  const dkCbRemoveBtn = shell.querySelector('#dkCbRemoveCoverBtn')
  if (dkCbRemoveBtn) dkCbRemoveBtn.onclick = () => {
    dCreateBook.cover = ''
    render()
  }
  const dkCbLookup = shell.querySelector('#dkCbLookupInp')
  if (dkCbLookup) dkCbLookup.oninput = e => {
    dCreateBook.lookupQ = e.target.value
    clearTimeout(dCreateLookupTimer)
    const q = dCreateBook.lookupQ.trim()
    if (q.length < 2) {
      dCreateBook.lookupRes = []
      dCreateBook.lookupBusy = false
      render()
    } else {
      dCreateBook.lookupBusy = true
      render()
      dCreateLookupTimer = setTimeout(async () => {
        const local = BOOKS.searchBooks(q)
        const ext = await BOOKS.searchExternalBooks(q)
        if (dCreateBook.lookupQ.trim() !== q) return
        dCreateBook.lookupRes = [...local, ...ext]
        dCreateBook.lookupBusy = false
        render()
        const inp = document.getElementById('dkCbLookupInp')
        if (inp) { inp.focus(); inp.selectionStart = inp.selectionEnd = inp.value.length }
      }, 340)
    }
    const inp = document.getElementById('dkCbLookupInp')
    if (inp) { inp.focus(); inp.selectionStart = inp.selectionEnd = inp.value.length }
  }
  shell.querySelectorAll('[data-dk-cblookup]').forEach(btn => {
    btn.onclick = () => {
      const hit = dCreateBook.lookupRes[Number(btn.dataset.dkCblookup)]
      if (!hit) return
      dCreateBook.title = hit.title || dCreateBook.title
      dCreateBook.author = hit.author || dCreateBook.author
      if (hit.cover) dCreateBook.cover = hit.cover
      dCreateBook.lookupRes = []
      render()
    }
  })
  const dkCbPdf = shell.querySelector('#dkCbPdfFile')
  if (dkCbPdf) dkCbPdf.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    dCreateBook.pdfName = f.name
    if (!dCreateBook.title.trim()) dCreateBook.title = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim()
    dCreateBook.analyzing = true
    dCreateBook.progress = 'Reading PDF'
    render()
    try {
      const res = await BOOKS.analyzePdfBook(f, (cur, tot) => {
        dCreateBook.progress = `Analyzing page ${cur} of ${tot}`
        render()
      })
      dCreateBook.numPages = res.numPages
      dCreateBook.pages = res.pages
      dCreateBook.chapters = res.chapters
      showToast(`Analyzed ${res.numPages} pages and ${res.chapters.length} chapters`)
    } catch (err) {
      showToast('Could not read that PDF file')
    }
    dCreateBook.analyzing = false
    dCreateBook.progress = ''
    render()
  }
  const dkCbCont = shell.querySelector('#dkCreateBookContinue')
  if (dkCbCont) dkCbCont.onclick = () => {
    if (!dCreateBook.title.trim()) return showToast('Enter a book title first')
    const hasPdf = dCreateBook.pages.length > 0
    dSelectedBook = {
      id: 'custom-book-' + Date.now(),
      title: dCreateBook.title.trim(),
      author: dCreateBook.author.trim() || 'Custom Book',
      cover: dCreateBook.cover || '',
      subject: 'Custom Book',
      hasFullText: hasPdf,
      isCustomPdf: hasPdf,
      numPages: dCreateBook.numPages,
      pages: dCreateBook.pages
    }
    dChapters = hasPdf ? dCreateBook.chapters : []
    dPdfScope = 'chapters'
    dPdfPagesInp = hasPdf ? `1-${Math.min(10, dCreateBook.numPages)}` : ''
    dPdfSelectedChIdxs = new Set(dChapters.length ? [0] : [])
    dChapterIdx = 0; dParaIdx = -1; dShowPassage = false; dGenWords = []; dSelWordIds = new Set()
    dCreateBook = { title: '', author: '', cover: '', pdfName: '', numPages: 0, pages: [], chapters: [], analyzing: false, progress: '', lookupQ: '', lookupRes: [], lookupBusy: false }
    dCreateBookMode = false
    saveDesktopDrafts()
    loadDeskCh(0); render()
  }
  const dkAttachPdf = shell.querySelector('#dkAttachPdfFile')
  if (dkAttachPdf) dkAttachPdf.onchange = async e => {
    const f = e.target.files?.[0]
    if (!f || !dSelectedBook) return
    showToast('Analyzing PDF...')
    try {
      const res = await BOOKS.analyzePdfBook(f)
      dSelectedBook = { ...dSelectedBook, hasFullText: true, isCustomPdf: true, numPages: res.numPages, pages: res.pages }
      dChapters = res.chapters
      dPdfScope = 'chapters'
      dPdfPagesInp = `1-${Math.min(10, res.numPages)}`
      dPdfSelectedChIdxs = new Set(dChapters.length ? [0] : [])
      dChapterIdx = 0; dShowPassage = false
      loadDeskCh(0); render()
      showToast(`Loaded ${res.numPages} pages and ${res.chapters.length} chapters`)
    } catch {
      showToast('Could not read that PDF file')
    }
  }
  shell.querySelectorAll('[data-dk-bpick]').forEach(btn => {
    btn.onclick = async () => {
      const list = [...BOOKS.searchBooks(desktopBookQuery), ...(desktopBookQuery.trim().length >= 2 ? dExtBooks : [])]
      dSelectedBook = list[Number(btn.dataset.dkBpick)]
      if (!dSelectedBook) return
      if (dSelectedBook.hasFullText) {
        showToast(`Loading ${dSelectedBook.title}...`)
        dChapters = await BOOKS.loadBookChapters(dSelectedBook.id)
      } else {
        dChapters = []
      }
      dChapterIdx = 0; dParaIdx = -1; dShowPassage = false; dGenWords = []; dSelWordIds = new Set()
      loadDeskCh(0); render()
    }
  })
  const dkBack = shell.querySelector('#dkBackBooks')
  if (dkBack) dkBack.onclick = () => { dSelectedBook = null; dGenWords = []; dShowPassage = false; render() }
  const dkTCls = shell.querySelector('#dkTargetClsSel')
  if (dkTCls) dkTCls.onchange = e => { dTargetClassId = e.target.value; render() }
  const dkCh = shell.querySelector('#dkChSel')
  if (dkCh) dkCh.onchange = e => { dChapterIdx = Number(e.target.value); dParaIdx = -1; loadDeskCh(dChapterIdx); render() }
  const dkWcSel = shell.querySelector('#dkWordCountSel')
  if (dkWcSel) dkWcSel.onchange = e => { dWordCount = Number(e.target.value) || 10 }
  shell.querySelectorAll('[data-dk-pdfscope]').forEach(btn => {
    btn.onclick = () => { dPdfScope = btn.dataset.dkPdfscope; loadDeskCh(dChapterIdx); render() }
  })
  shell.querySelectorAll('[data-dk-pdfch]').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.dkPdfch)
      if (dPdfSelectedChIdxs.has(idx) && dPdfSelectedChIdxs.size > 1) dPdfSelectedChIdxs.delete(idx)
      else dPdfSelectedChIdxs.add(idx)
      loadDeskCh(dChapterIdx); render()
    }
  })
  const dkPdfPages = shell.querySelector('#dkPdfPagesInp')
  if (dkPdfPages) dkPdfPages.oninput = e => {
    dPdfPagesInp = e.target.value
    const { text } = getActiveBookTextAndLabel()
    dParagraphs = text ? BOOKS.splitChapterParagraphs(text) : []
    dRecSet = text ? BOOKS.getRecommendedWordSet(text, 34) : new Set()
  }
  const dkTogPass = shell.querySelector('#dkTogglePassage')
  if (dkTogPass) dkTogPass.onclick = () => { dShowPassage = !dShowPassage; render() }
  shell.querySelectorAll('[data-dk-rchip]').forEach(btn => {
    btn.onclick = () => {
      const w = btn.dataset.dkRchip
      if (dPickedWords.has(w)) dPickedWords.delete(w)
      else dPickedWords.add(w)
      render()
    }
  })
  const dkRBox = shell.querySelector('#dkReaderBox')
  if (dkRBox) dkRBox.onclick = e => {
    const tok = e.target.closest('[data-dk-rword]')
    if (!tok) return
    const w = tok.dataset.dkRword
    if (dPickedWords.has(w)) dPickedWords.delete(w)
    else dPickedWords.add(w)
    render()
  }
  const dkUse = shell.querySelector('#dkUsePicked')
  if (dkUse) dkUse.onclick = async () => {
    const { text, label } = getActiveBookTextAndLabel()
    if (!text || !dPickedWords.size) return
    dBusy = true; render()
    const enriched = await BOOKS.enrichPickedWords([...dPickedWords].map(w => ({ word: w, quote: BOOKS.findSentenceForWord(text, w) })), {
      bookTitle: dSelectedBook.title, chapterLabel: label || 'Reading', bookCover: dSelectedBook.cover || '', pages: dSelectedBook.pages || null
    })
    const existingWords = new Set(dGenWords.map(x => x.word.toLowerCase()))
    const added = enriched.filter(x => !existingWords.has(x.word.toLowerCase()))
    dGenWords = [...added, ...dGenWords]
    added.forEach(w => dSelWordIds.add(w.id))
    dPickedWords = new Set()
    dBusy = false; render()
  }
  const dkFreeAdd = shell.querySelector('#dkFreeAddBtn')
  if (dkFreeAdd) dkFreeAdd.onclick = async () => {
    const raw = (shell.querySelector('#dkFreeWord')?.value || '').trim()
    if (!raw) return showToast('Enter a word first')
    const locTxt = (shell.querySelector('#dkFreeLoc')?.value || 'Ch. 1').trim()
    const qTxt = (shell.querySelector('#dkFreeQuote')?.value || '').trim()
    dBusy = true; render()
    const info = await BOOKS.lookupWordDetails(raw)
    const wObj = {
      id: 'bk-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms,
      source: dSelectedBook.title, loc: locTxt, chapter: locTxt, quote: qTxt, schedule: 'NEXT', track: 'ela'
    }
    dGenWords = [wObj, ...dGenWords]
    dSelWordIds.add(wObj.id)
    clearFormDrafts(['dkFreeWord', 'dkFreeLoc', 'dkFreeQuote'])
    dBusy = false; render()
  }
  const dkAuto = shell.querySelector('#dkAutoGen')
  if (dkAuto) dkAuto.onclick = async () => {
    const { text, label } = getActiveBookTextAndLabel()
    if (!text) return showToast(dPdfScope === 'pages' ? 'Enter valid page numbers first' : 'Select at least one chapter first')
    dBusy = true; render()
    dGenWords = await BOOKS.generateVocabFromText(text, {
      bookTitle: dSelectedBook.title, chapterLabel: label || 'Reading', bookCover: dSelectedBook.cover || '', pages: dSelectedBook.pages || null, limit: dWordCount || 10
    })
    dSelWordIds = new Set(dGenWords.map(w => w.id))
    dBusy = false; render()
  }
  shell.querySelectorAll('[data-dk-gchk]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dkGchk
      if (dSelWordIds.has(id)) dSelWordIds.delete(id)
      else dSelWordIds.add(id)
      render()
    }
  })
  const dkAssign = shell.querySelector('#dkAssignBtn')
  if (dkAssign) dkAssign.onclick = async () => {
    const chosen = dGenWords.filter(w => dSelWordIds.has(w.id))
    if (!chosen.length) return showToast('Select at least 1 word')
    const targets = getSyncedClasses(dTargetClassId)
    const ch = dChapters[dChapterIdx]
    const dueDate = (shell.querySelector('#dkDueDateInp')?.value || '').trim()
    const syncKey = targets.length > 1 ? ('sync-' + Date.now()) : ''
    const existingList = [...getAssignedBooks()]
    const touchedBooks = []
    for (let idx = 0; idx < targets.length; idx++) {
      const cls = targets[idx]
      const chLabel = ch ? ch.label : 'Assigned Reading'
      const matchIdx = existingList.findIndex(b => b.classId === cls.id && String(b.title || '').trim().toLowerCase() === String(dSelectedBook.title || '').trim().toLowerCase())
      const newWords = chosen.map(w => ({ ...w, id: `${w.id}-${cls.id}` }))
      if (matchIdx >= 0) {
        const prev = existingList[matchIdx]
        const prevWordSet = new Set((prev.words || []).map(w => String(w.word || '').toLowerCase()))
        const mergedWords = [...newWords.filter(w => !prevWordSet.has(String(w.word || '').toLowerCase())), ...(prev.words || [])]
        const mergedCh = prev.chapters && !prev.chapters.includes(chLabel) ? `${prev.chapters}, ${chLabel}` : (prev.chapters || chLabel)
        const updated = {
          ...prev,
          syncKey: prev.syncKey || syncKey,
          chapters: mergedCh,
          dueDate: dueDate || prev.dueDate || '',
          words: mergedWords
        }
        existingList[matchIdx] = updated
        touchedBooks.push(updated)
      } else {
        const createdObj = {
          id: `${dSelectedBook.id}-${cls.id}-${Date.now()}-${idx}`,
          classId: cls.id, syncKey,
          title: dSelectedBook.title, author: dSelectedBook.author || '',
          subject: cls.name, chapters: chLabel,
          dueDate,
          cover: dSelectedBook.cover || '',
          words: newWords
        }
        existingList.unshift(createdObj)
        touchedBooks.push(createdObj)
      }
    }
    state.assignedBooks = existingList
    if (touchedBooks[0]) state.activeBookId = touchedBooks[0].id
    state.schoolConnected = true
    saveState(); deps.syncPublishedTeacherClasses?.(targets)
    dSelectedBook = null; dGenWords = []; state._deskTeacherTab = 'books'
    renderAll()
    showToast(touchedBooks.length > 1 ? `Assigned to ${touchedBooks.length} synced classes` : `Assigned to ${touchedBooks[0]?.subject || 'class'}`)
  }
  const dkWC = shell.querySelector('#dkWClsSel')
  if (dkWC) dkWC.onchange = e => { dTargetClassId = e.target.value; render() }
  const dkWAdd = shell.querySelector('#dkWAddBtn')
  if (dkWAdd) dkWAdd.onclick = async () => {
    const word = (shell.querySelector('#dkWWord')?.value || '').trim()
    let def = (shell.querySelector('#dkWDef')?.value || '').trim()
    const synRaw = (shell.querySelector('#dkWSyn')?.value || '').trim()
    if (!word) return showToast('Enter a word')
    let synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : []
    let pos = 'word'
    if (!def || !synonyms.length) {
      const info = await BOOKS.lookupWordDetails(word)
      if (!def) def = info.def
      if (!synonyms.length) synonyms = info.synonyms
      pos = info.pos
    }
    const targets = getSyncedClasses(dTargetClassId)
    const syncKey = targets.length > 1 ? ('wsync-' + Date.now()) : ''
    const added = targets.map((cls, idx) => ({
      id: `custom-${Date.now()}-${idx}`, classId: cls.id, syncKey,
      word: word[0].toUpperCase() + word.slice(1), pos, def, synonyms,
      source: cls.name, loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
    }))
    state.customWords = [...added, ...state.customWords]
    state.schoolConnected = true
    clearFormDrafts(['dkWWord', 'dkWDef', 'dkWSyn'])
    saveState(); renderAll(); generateWordAudio(word)
    showToast(added.length > 1 ? `Added to ${added.length} synced classes` : `Added ${word}`)
  }
  shell.querySelectorAll('[data-dk-editword]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      deps.openEditWordModal?.(btn.dataset.dkEditword)
    }
  })
  shell.querySelectorAll('[data-dk-delclsword]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const wid = btn.dataset.dkDelclsword
      if (!wid) return
      const cw = (state.customWords || []).find(w => w.id === wid)
      state.customWords = cw?.syncKey
        ? (state.customWords || []).filter(w => w.syncKey !== cw.syncKey)
        : (state.customWords || []).filter(w => w.id !== wid)
      for (const b of (state.assignedBooks || [])) {
        if (Array.isArray(b.words)) b.words = b.words.filter(w => w && w.id !== wid)
      }
      for (const s of (state.customSets || [])) {
        if (Array.isArray(s.words)) s.words = s.words.filter(w => w && w.id !== wid)
      }
      if (activeDetailId === wid) activeDetailId = null
      saveState()
      deps.syncPublishedTeacherClasses?.(getTeacherClasses())
      renderAll()
      showToast('Deleted word')
    }
  })
  shell.querySelectorAll('[data-dk-delgenw]').forEach(btn => {
    btn.onclick = () => {
      const wid = btn.dataset.dkDelgenw
      dGenWords = dGenWords.filter(w => w.id !== wid)
      dSelWordIds.delete(wid)
      render()
    }
  })
  bindAndRestoreFormDrafts(shell)
  shell.querySelectorAll('[data-dk-delw]').forEach(btn => {
    btn.onclick = () => {
      const target = state.customWords.find(w => w.id === btn.dataset.dkDelw)
      state.customWords = target?.syncKey
        ? state.customWords.filter(w => w.syncKey !== target.syncKey)
        : state.customWords.filter(w => w.id !== btn.dataset.dkDelw)
      saveState(); deps.syncPublishedTeacherClasses?.(getTeacherClasses()); renderAll(); showToast('Deleted word')
    }
  })
}

