  // Teacher specific bindings
  const dkAddCls = shell.querySelector('#dkAddClsBtn')
  if (dkAddCls) dkAddCls.onclick = () => deps.openAddClassWizard?.()
  const dkGcImp = shell.querySelector('#dkGcImportBtn')
  if (dkGcImp) dkGcImp.onclick = () => deps.openGoogleClassroomImportModal?.()
  const dkGcResync = shell.querySelector('#dkGcResyncBtn')
  if (dkGcResync) dkGcResync.onclick = () => deps.resyncGoogleClassroomRoster?.(dOpenClassId)
  const dkGcPass = shell.querySelector('#dkGcPassbackBtn')
  if (dkGcPass) dkGcPass.onclick = () => deps.openGcGradesModal?.(dOpenClassId)
  const dkGcBell = shell.querySelector('#dkGcBellRingerBtn')
  if (dkGcBell) dkGcBell.onclick = () => deps.openGcBellRingerModal?.(dOpenClassId)
  const dkGcTrouble = shell.querySelector('#dkGcTroubleAssignBtn')
  if (dkGcTrouble) dkGcTrouble.onclick = () => {
    const cls = getTeacherClasses().find(c => c.id === dOpenClassId)
    const rosterIds = (cls?.roster || []).filter(r => !r.removed && r.userId).map(r => String(r.userId))
    deps.openGcAssignModal?.(dOpenClassId, { name: `${cls?.name || 'Class'} Trouble Words`, words: [] }, 'trouble', rosterIds)
  }
  shell.querySelectorAll('[data-dk-gcset]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkGcset)
      if (s) deps.openGcAssignModal?.(dOpenClassId, s, 'set')
    }
  })
  shell.querySelectorAll('[data-dk-gcbook]').forEach(btn => {
    btn.onclick = () => {
      const b = getAssignedBooks().find(x => x.id === btn.dataset.dkGcbook)
      if (b) deps.openGcAssignModal?.(dOpenClassId, b, 'book')
    }
  })
  shell.querySelectorAll('[data-dk-opensync]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); deps.openClassSyncSheet?.(btn.dataset.dkOpensync) }
  })
  shell.querySelectorAll('[data-dk-delcls]').forEach(btn => {
    btn.onclick = () => {
      const delId = btn.dataset.dkDelcls
      if (dOpenClassId === delId) dOpenClassId = null
      deps.deleteTeacherClassById?.(delId)
    }
  })
  const dkAddStu = shell.querySelector('#dkAddStuBtn')
  if (dkAddStu) dkAddStu.onclick = () => {
    const email = (shell.querySelector('#dkAddStuEmail')?.value || '').trim()
    const name = (shell.querySelector('#dkAddStuName')?.value || '').trim()
    if (email) clearFormDrafts(['dkAddStuEmail', 'dkAddStuName'])
    deps.addStudentToClassByEmail?.(dOpenClassId, email, name)
  }
  const dkStuGcSync = shell.querySelector('#dkStuGcSyncBtn')
  if (dkStuGcSync) dkStuGcSync.onclick = () => deps.resyncGoogleClassroomRoster?.(dOpenClassId)
  shell.querySelectorAll('[data-dk-rmstu]').forEach(btn => {
    btn.onclick = () => deps.removeStudentFromClass?.(dOpenClassId, btn.dataset.dkRmstu)
  })
  shell.querySelectorAll('[data-dk-stuprog]').forEach(btn => {
    btn.onclick = async () => {
      const uid = btn.dataset.dkStuprog
      const stuName = btn.dataset.dkStuname || 'Student'
      const openCls = getTeacherClasses().find(c => c.id === dOpenClassId)
      if (!openCls || !uid) return
      const sheet = document.getElementById('sheet')
      const bd = document.getElementById('sheetBackdrop')
      const content = document.getElementById('sheetContent')
      if (!sheet || !bd || !content) return
      sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
      bd.classList.remove('fullscreen-mode')
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <div class="app-eyebrow">${escapeHtml(openCls.name)} · STUDENT PROGRESS</div>
            <div class="serif" style="font-size:23px;line-height:1.15">${escapeHtml(stuName)}</div>
          </div>
          <button type="button" class="sheet-icon-btn" id="spCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div class="app-pos" style="padding:18px 0"><span class="search-dots">Loading progress</span></div>
      `
      sheet.style.transform = ''
      bd.classList.add('open')
      const closeSp = () => { bd.classList.remove('open'); sheet.style.transform = '' }
      content.querySelector('#spCloseBtn').onclick = closeSp

      const remoteId = deps.DB?.getRemoteClassId ? deps.DB.getRemoteClassId(openCls.id) : openCls.id
      const rows = await deps.DB?.fetchStudentClassProgress?.(remoteId, uid) || []
      const byWord = new Map(rows.map(r => [String(r.word || '').toLowerCase(), r]))
      const clsBooks = getAssignedBooks().filter(b => b.classId === openCls.id || b.subject === openCls.name)
      const clsSets = (state.customSets || []).filter(s => s.shared && s.classId === openCls.id)
      const allClsWords = [
        ...clsSets.flatMap(s => s.words || []),
        ...state.customWords.filter(w => w.classId === openCls.id || w.source === openCls.name),
        ...clsBooks.flatMap(b => b.words || [])
      ]
      const seen = new Set()
      const uniqueWords = allClsWords.filter(w => {
        const k = String(w?.word || '').toLowerCase()
        if (!k || seen.has(k)) return false
        seen.add(k)
        return true
      })
      const masteredCount = uniqueWords.filter(w => byWord.get(w.word.toLowerCase())?.mastered).length
      const practicingCount = uniqueWords.filter(w => {
        const p = byWord.get(w.word.toLowerCase())
        return p && !p.mastered && Number(p.attempts || 0) > 0
      }).length
      const notStartedCount = Math.max(0, uniqueWords.length - masteredCount - practicingCount)

      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div>
            <div class="app-eyebrow">${escapeHtml(openCls.name)} · STUDENT PROGRESS</div>
            <div class="serif" style="font-size:23px;line-height:1.15">${escapeHtml(stuName)}</div>
          </div>
          <button type="button" class="sheet-icon-btn" id="spCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div class="set-summary-bar" style="margin:4px 0">
          <div class="set-sum-pill on">${ms('check_circle', 'ms-xs')} ${masteredCount} Mastered</div>
          <div class="set-sum-pill">${ms('pending', 'ms-xs')} ${practicingCount} Practicing</div>
          <div class="set-sum-pill">${ms('radio_button_unchecked', 'ms-xs')} ${notStartedCount} Not Started</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;max-height:54vh;overflow-y:auto;padding-right:4px">
          ${uniqueWords.length ? uniqueWords.map(w => {
            const p = byWord.get(w.word.toLowerCase())
            const att = Number(p?.attempts || 0)
            const cor = Number(p?.correct_count || 0)
            const acc = att > 0 ? Math.round((cor / att) * 100) : 0
            const badge = p?.mastered
              ? `<span class="app-pill" style="color:var(--green);border-color:var(--green);font-size:11px">Mastered (${acc}%)</span>`
              : (att > 0
                ? `<span class="app-pill red" style="font-size:11px">${acc}% (${cor}/${att})</span>`
                : `<span class="app-pos" style="font-size:11.5px">Not started</span>`)
            return `
              <div class="about-row" style="padding:8px 10px;border-radius:10px;background:var(--inset)">
                <span><b>${escapeHtml(w.word)}</b> ${w.pos ? `<small style="color:var(--mute)">${escapeHtml(w.pos)}</small>` : ''}</span>
                ${badge}
              </div>
            `
          }).join('') : `<div class="app-pos">No words assigned to this class yet.</div>`}
        </div>
      `
      content.querySelector('#spCloseBtn').onclick = closeSp
    }
  })
  const dkRM = shell.querySelector('#dkRefMasteryBtn')
  if (dkRM) dkRM.onclick = () => deps.refreshTeacherMastery?.()
  const dkExpCsv = shell.querySelector('#dkExportCsvBtn')
  if (dkExpCsv) dkExpCsv.onclick = () => {
    const openCls = dOpenClassId ? getTeacherClasses().find(c => c.id === dOpenClassId) : null
    deps.exportMasteryCsv?.(deps.getMasteryRows?.() || [], openCls ? openCls.name : 'vocabulum-class-mastery')
  }
  shell.querySelectorAll('[data-dk-opencls]').forEach(el => {
    el.onclick = e => {
      if (e.target.closest('.cls-dots-wrap')) return
      dOpenClassId = el.dataset.dkOpencls; dClassSubTab = 'books'; render()
      deps.refreshTeacherRosters?.(dOpenClassId)
    }
  })
  shell.querySelectorAll('[data-dk-tclsmenu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-dk-tclsmenu="${btn.dataset.dkTclsmenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-dk-editcls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      deps.openEditClassModal?.(btn.dataset.dkEditcls)
    }
  })
  const dkBackCls = shell.querySelector('#dkBackClasses')
  if (dkBackCls) dkBackCls.onclick = () => { dOpenClassId = null; render() }
  const csvCell = v => {
    const s = String(v ?? '')
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const downloadSetCsv = (name, words) => {
    const rows = [['word', 'pos', 'definition', 'example']]
    for (const w of (words || [])) {
      rows.push([w.word || '', w.pos || '', w.def || '', w.quote || ''])
    }
    const csv = rows.map(r => r.map(csvCell).join(',')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const slug = (name || 'vocabulary-set').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vocabulary-set'
    a.href = url
    a.download = `${slug}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const parseCsvRows = raw => {
    const rows = []
    let row = [], cell = '', inQ = false
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i]
      if (inQ) {
        if (ch === '"') {
          if (raw[i + 1] === '"') { cell += '"'; i++ }
          else inQ = false
        } else {
          cell += ch
        }
      } else if (ch === '"') {
        inQ = true
      } else if (ch === ',') {
        row.push(cell); cell = ''
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && raw[i + 1] === '\n') i++
        row.push(cell); cell = ''
        if (row.some(c => c.trim() !== '')) rows.push(row)
        row = []
      } else {
        cell += ch
      }
    }
    row.push(cell)
    if (row.some(c => c.trim() !== '')) rows.push(row)
    return rows
  }
  shell.querySelectorAll('[data-dk-shareset]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkShareset)
      if (!s) return
      try {
        const compact = {
          n: s.name || 'Vocabulary Set',
          d: s.description || '',
          w: (s.words || []).slice(0, 60).map(x => [x.word || '', x.pos || 'word', x.def || '', x.quote || ''])
        }
        const jsonStr = JSON.stringify(compact)
        const b64 = btoa(unescape(encodeURIComponent(jsonStr))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
        const url = `${window.location.origin}/?shareSet=${b64}`
        navigator.clipboard?.writeText(url).catch(() => {})
        showToast(`Copied share link for "${s.name}"`)
      } catch {
        showToast('Could not create share link')
      }
    }
  })
  shell.querySelectorAll('[data-dk-exportset]').forEach(btn => {
    btn.onclick = () => {
      const s = (state.customSets || []).find(x => x.id === btn.dataset.dkExportset)
      if (!s) return
      downloadSetCsv(s.name, s.words || [])
      showToast(`Exported ${s.name}.csv`)
    }
  })
  const freshCreateSet = (clsId = '', unitId = '', returnTab = 'add') => {
    const tList = getTeacherClasses()
    return {
      name: '',
      description: '',
      classId: clsId || dTargetClassId || tList[0]?.id || '',
      unitId: unitId && unitId !== 'all' ? unitId : '',
      dueDate: '',
      tab: 'list',
      wordInp: '',
      posSel: '',
      posOther: '',
      defInp: '',
      quoteInp: '',
      pasteInp: '',
      csvInp: '',
      existingQ: '',
      bookQ: '',
      bookExt: [],
      bookBusy: false,
      bookSel: null,
      bookChs: [],
      bookChIdx: 0,
      bookLimit: 10,
      editingIdx: -1,
      busy: false,
      words: [],
      returnTab
    }
  }
  const openDesktopCreateSet = (clsId = '', unitId = '', returnTab = 'add') => {
    const hasDraft = Boolean(
      (dCreateSet.name || '').trim() ||
      (dCreateSet.words || []).length ||
      (dCreateSet.pasteInp || '').trim() ||
      (dCreateSet.csvInp || '').trim() ||
      (dCreateSet.wordInp || '').trim() ||
      (dCreateSet.description || '').trim()
    )
    if (!hasDraft) {
      dCreateSet = freshCreateSet(clsId, unitId, returnTab)
    } else {
      if (clsId && !dCreateSet.classId) dCreateSet.classId = clsId
      if (unitId && unitId !== 'all' && !dCreateSet.unitId) dCreateSet.unitId = unitId
      dCreateSet.returnTab = returnTab
    }
    dCreateBookMode = false
    dSelectedBook = null
    dCreateSetMode = true
    state._deskTeacherTab = 'add'
    saveState()
    render()
  }
  const dkClsCreateSet = shell.querySelector('#dkClsCreateSet')
  if (dkClsCreateSet) dkClsCreateSet.onclick = () => openDesktopCreateSet(dOpenClassId || '', dTeacherUnitTab || '', 'classes')
  const dkOpenCreateSetBtn = shell.querySelector('#dkOpenCreateSet')
  if (dkOpenCreateSetBtn) dkOpenCreateSetBtn.onclick = () => openDesktopCreateSet(dTargetClassId || '', '', 'add')
  const dkCancelCs = shell.querySelector('#dkCancelCreateSet')
  if (dkCancelCs) dkCancelCs.onclick = () => {
    dCreateSetMode = false
    if (dCreateSet.returnTab === 'classes') state._deskTeacherTab = 'classes'
    render()
  }
  const dkCsExportBtn = shell.querySelector('#dkCsExportCsvBtn')
  if (dkCsExportBtn) dkCsExportBtn.onclick = () => {
    if (!dCreateSet.words.length) return
    const nm = dCreateSet.name.trim() || 'vocabulary-set'
    downloadSetCsv(nm, dCreateSet.words)
    showToast(`Exported ${nm}.csv`)
  }
  const dkCsName = shell.querySelector('#dkCsName')
  if (dkCsName) dkCsName.oninput = e => {
    dCreateSet.name = e.target.value
    const btn = shell.querySelector('#dkSaveCreateSet')
    if (btn) btn.disabled = dCreateSet.busy || !dCreateSet.name.trim() || !dCreateSet.words.length
    saveDesktopDrafts()
  }
  const dkCsClsSel = shell.querySelector('#dkCsClassSel')
  if (dkCsClsSel) dkCsClsSel.onchange = e => { dCreateSet.classId = e.target.value; dCreateSet.unitId = ''; render() }
  const dkCsUnitSel = shell.querySelector('#dkCsUnitSel')
  if (dkCsUnitSel) dkCsUnitSel.onchange = e => { dCreateSet.unitId = e.target.value; saveDesktopDrafts() }
  const dkCsDue = shell.querySelector('#dkCsDue')
  if (dkCsDue) dkCsDue.onchange = e => { dCreateSet.dueDate = e.target.value; saveDesktopDrafts() }
  const dkCsDesc = shell.querySelector('#dkCsDesc')
  if (dkCsDesc) dkCsDesc.oninput = e => { dCreateSet.description = e.target.value; saveDesktopDrafts() }
  shell.querySelectorAll('[data-dk-cstab]').forEach(btn => {
    btn.onclick = () => { dCreateSet.tab = btn.dataset.dkCstab; render() }
  })
  const dkCsWInp = shell.querySelector('#dkCsWordInp')
  if (dkCsWInp) dkCsWInp.oninput = e => { dCreateSet.wordInp = e.target.value; saveDesktopDrafts() }
  const dkCsPosSel = shell.querySelector('#dkCsPosSel')
  const dkCsPosOtherWrap = shell.querySelector('#dkCsPosOtherWrap')
  if (dkCsPosSel) dkCsPosSel.onchange = e => {
    dCreateSet.posSel = e.target.value
    if (dkCsPosOtherWrap) dkCsPosOtherWrap.style.display = dCreateSet.posSel === 'other' ? '' : 'none'
    if (dCreateSet.posSel === 'other') shell.querySelector('#dkCsPosOther')?.focus()
    saveDesktopDrafts()
  }
  const dkCsPosOther = shell.querySelector('#dkCsPosOther')
  if (dkCsPosOther) dkCsPosOther.oninput = e => { dCreateSet.posOther = e.target.value; saveDesktopDrafts() }
  const dkCsDInp = shell.querySelector('#dkCsDefInp')
  if (dkCsDInp) dkCsDInp.oninput = e => { dCreateSet.defInp = e.target.value; saveDesktopDrafts() }
  const dkCsQInp = shell.querySelector('#dkCsQuoteInp')
  if (dkCsQInp) dkCsQInp.oninput = e => { dCreateSet.quoteInp = e.target.value; saveDesktopDrafts() }
  const dkCsGenExBtn = shell.querySelector('#dkCsGenExBtn')
  if (dkCsGenExBtn) {
    const syncCsGenLbl = async () => {
      const wTxt = dCreateSet.wordInp.trim()
      const dTxt = dCreateSet.defInp.trim()
      if (!wTxt || !dTxt) return
      const hit = await deps.DB?.peekCachedExample?.(wTxt, dTxt)
      if (hit) dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
    }
    syncCsGenLbl()
    dkCsGenExBtn.onclick = async () => {
      const wTxt = dCreateSet.wordInp.trim()
      const dTxt = dCreateSet.defInp.trim()
      const pTxt = dCreateSet.posSel === 'other' ? (dCreateSet.posOther || '').trim() : (dCreateSet.posSel || '').trim()
      if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
      dkCsGenExBtn.disabled = true
      dkCsGenExBtn.textContent = 'Loading...'
      const res = await deps.DB?.generateWordExamples?.([{ word: wTxt, def: dTxt, pos: pTxt }])
      dkCsGenExBtn.disabled = false
      if (!res?.ok) {
        dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate`
        return showToast(res?.error || 'Could not generate example')
      }
      const list = res.results[deps.DB.makeExampleKey(wTxt, dTxt)] || []
      if (!list.length) {
        dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate`
        return showToast('No example returned')
      }
      dCreateSet.quoteInp = list[0]
      dkCsGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
      const qi = shell.querySelector('#dkCsQuoteInp')
      if (qi) qi.value = dCreateSet.quoteInp
    }
  }
  const dkCsBatchExBtn = shell.querySelector('#dkCsBatchExBtn')
  if (dkCsBatchExBtn) dkCsBatchExBtn.onclick = async () => {
    const need = dCreateSet.words.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim())
    if (!need.length) return showToast('All words with definitions already have examples')
    dCreateSet.busy = true; render()
    const res = await deps.DB?.generateWordExamples?.(need.map(w => ({ word: w.word, def: w.def, pos: w.pos || '' })))
    dCreateSet.busy = false
    if (!res?.ok) { render(); return showToast(res?.error || 'Could not generate examples') }
    let filled = 0
    for (const w of need) {
      const arr = res.results[deps.DB.makeExampleKey(w.word, w.def)] || []
      if (arr.length) { w.quote = arr[0]; filled++ }
    }
    render()
    showToast(`Added examples for ${filled} word${filled === 1 ? '' : 's'}`)
  }
  const dkCsPInp = shell.querySelector('#dkCsPasteInp')
  if (dkCsPInp) dkCsPInp.oninput = e => { dCreateSet.pasteInp = e.target.value; saveDesktopDrafts() }
  const runAddSetWord = async () => {
    const raw = dCreateSet.wordInp.trim()
    if (!raw) return showToast('Enter a word first')
    if (dCreateSet.words.some(x => x.word.toLowerCase() === raw.toLowerCase())) return showToast('Word is already in this set')
    let def = dCreateSet.defInp.trim()
    let pos = dCreateSet.posSel === 'other' ? (dCreateSet.posOther || '').trim() : (dCreateSet.posSel || '').trim()
    let pron = '', synonyms = []
    if (!def || !pos) {
      dCreateSet.busy = true; render()
      const info = await BOOKS.lookupWordDetails(raw)
      if (!def) def = info.def || ''
      if (!pos) pos = info.pos || 'word'
      pron = info.pron || ''
      synonyms = Array.isArray(info.synonyms) ? info.synonyms : []
      dCreateSet.busy = false
    }
    dCreateSet.words = [{
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: pos || 'word', pron, def, synonyms,
      quote: dCreateSet.quoteInp.trim()
    }, ...dCreateSet.words]
    dCreateSet.wordInp = ''; dCreateSet.posSel = ''; dCreateSet.posOther = ''; dCreateSet.defInp = ''; dCreateSet.quoteInp = ''
    render()
    shell.querySelector('#dkCsWordInp')?.focus()
  }
  const dkCsAddBtn = shell.querySelector('#dkCsAddWordBtn')
  if (dkCsAddBtn) dkCsAddBtn.onclick = runAddSetWord
  if (dkCsWInp) dkCsWInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runAddSetWord() } }
  const dkCsImpBtn = shell.querySelector('#dkCsImportBtn')
  if (dkCsImpBtn) dkCsImpBtn.onclick = async () => {
    const raw = dCreateSet.pasteInp.trim()
    if (!raw) return showToast('Paste words or word - definition lines first')
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const existing = new Set(dCreateSet.words.map(x => x.word.toLowerCase()))
    const toAdd = []
    for (const line of lines) {
      let parts = line.split('\t')
      if (parts.length < 2) parts = line.split(/\s+[-:]\s+/)
      if (parts.length < 2 && line.includes(',')) {
        const idx = line.indexOf(',')
        parts = [line.slice(0, idx), line.slice(idx + 1)]
      }
      const wTxt = String(parts[0] || '').replace(/^["']|["']$/g, '').trim()
      const dTxt = String(parts.slice(1).join(' - ') || '').replace(/^["']|["']$/g, '').trim()
      if (!wTxt || existing.has(wTxt.toLowerCase())) continue
      existing.add(wTxt.toLowerCase())
      toAdd.push({ word: wTxt[0].toUpperCase() + wTxt.slice(1), def: dTxt })
    }
    if (!toAdd.length) return showToast('No new words found')
    dCreateSet.busy = true; render()
    const needDefs = toAdd.filter(i => !i.def).map(i => i.word)
    const batchDefs = needDefs.length && BOOKS.lookupWordsBatch ? await BOOKS.lookupWordsBatch(needDefs) : new Map()
    const enriched = await Promise.all(toAdd.map(async item => {
      if (item.def) return { word: item.word, pos: 'word', pron: '', def: item.def, synonyms: [], quote: '' }
      const info = batchDefs.get(item.word.toLowerCase()) || await BOOKS.lookupWordDetails(item.word)
      return { word: item.word, pos: info.pos || 'word', pron: info.pron || '', def: info.def || '', synonyms: info.synonyms || [], quote: '' }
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
    dCreateSet.pasteInp = ''
    dCreateSet.busy = false
    render()
    showToast(`Added ${enriched.length} word${enriched.length === 1 ? '' : 's'} with definitions and examples`)
  }
