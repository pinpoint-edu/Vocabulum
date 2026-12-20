function deleteTeacherClassById(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return
  const remoteId = DB?.getRemoteClassId ? DB.getRemoteClassId(classId) : classId
  const deadIds = new Set([classId, remoteId].filter(Boolean))

  // Gather every word ID created inside this class (books, custom words, and sets)
  const deadWordIds = new Set()
  const deadBooks = getAssignedBooks().filter(b => deadIds.has(b.classId) || deadIds.has(b.remoteClassId) || b.subject === cls.name)
  for (const b of deadBooks) {
    for (const w of (b.words || [])) if (w?.id) deadWordIds.add(w.id)
  }
  const deadWords = (state.customWords || []).filter(w => deadIds.has(w.classId) || deadIds.has(w.remoteClassId) || w.source === cls.name)
  for (const w of deadWords) if (w?.id) deadWordIds.add(w.id)
  const deadSets = (state.customSets || []).filter(s => deadIds.has(s.classId) || deadIds.has(s.remoteClassId))
  for (const s of deadSets) {
    for (const w of (s.words || [])) if (w?.id) deadWordIds.add(w.id)
  }

  state.teacherClasses = getTeacherClasses()
    .filter(c => !deadIds.has(c.id))
    .map(c => ({ ...c, syncedWith: (c.syncedWith || []).filter(x => !deadIds.has(x)) }))
  state.assignedBooks = getAssignedBooks().filter(b => !deadIds.has(b.classId) && !deadIds.has(b.remoteClassId) && b.subject !== cls.name)
  state.customWords = (state.customWords || []).filter(w => !deadIds.has(w.classId) && !deadIds.has(w.remoteClassId) && w.source !== cls.name)
  state.customSets = (state.customSets || []).filter(s => !deadIds.has(s.classId) && !deadIds.has(s.remoteClassId))

  if (deadWordIds.size) {
    state.savedIds = (state.savedIds || []).filter(id => !deadWordIds.has(id))
    state.recalledIds = (state.recalledIds || []).filter(id => !deadWordIds.has(id))
    if (state.wordProgress && typeof state.wordProgress === 'object') {
      for (const id of deadWordIds) delete state.wordProgress[id]
    }
    if (state.wordNotes && typeof state.wordNotes === 'object') {
      for (const id of deadWordIds) delete state.wordNotes[id]
    }
  }
  if (Array.isArray(tMasteryRows)) {
    tMasteryRows = tMasteryRows.filter(r => !deadIds.has(r.class_id))
  }

  if (deadIds.has(tTargetClassId)) tTargetClassId = state.teacherClasses[0]?.id || ''
  if (deadIds.has(tFilterClassId)) tFilterClassId = 'all'
  if (deadIds.has(openTeacherClassId)) openTeacherClassId = null
  if (deadIds.has(state.activeClass)) state.activeClass = 'all'

  saveState()
  DB?.deleteTeacherClass?.(classId)
  renderAll()
  showToast(`Deleted ${cls.name} and all class data`)
}

function leaveStudentClassById(classId) {
  if (!classId) return
  const cls = getStudentClasses().find(c => c.id === classId)
  const name = cls?.name || 'class'
  state.joinedClassIds = (state.joinedClassIds || []).filter(id => id !== classId)
  state.joinedClasses = (state.joinedClasses || []).filter(c => c.id !== classId)
  state.assignedBooks = getAssignedBooks().filter(b => b.remoteClassId !== classId && b.classId !== classId && b.subject !== cls?.name)
  state.customWords = state.customWords.filter(w => w.remoteClassId !== classId && w.classId !== classId && w.source !== cls?.name)
  state.customSets = (state.customSets || []).filter(s => s.remoteClassId !== classId && s.classId !== classId)
  if (!Array.isArray(state.declinedInviteIds)) state.declinedInviteIds = []
  if (!state.declinedInviteIds.includes(classId)) state.declinedInviteIds.push(classId)
  if (!state.handledInvites || typeof state.handledInvites !== 'object') state.handledInvites = {}
  state.handledInvites[classId] = Date.now()
  if (openStudentClassId === classId) openStudentClassId = null
  saveState()
  DB?.leaveStudentClass?.(classId)
  renderAll()
  showToast(`Left ${name}`)
}

async function addStudentToClassByEmail(classId, rawIdentifier, rawName = '') {
  const input = String(rawIdentifier || '').trim()
  if (!input) { showToast('Enter a student email or @username'); return false }
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return false
  let email = input.includes('@') && input.includes('.') ? input.toLowerCase() : ''
  let foundProfile = null
  if (DB?.lookupStudentByIdentifier) {
    foundProfile = await DB.lookupStudentByIdentifier(input)
    if (foundProfile?.email) email = foundProfile.email.toLowerCase()
  }
  if (!email) {
    showToast(`No Vocabulum account found for "${input}". Try their email address.`)
    return false
  }
  if (!Array.isArray(cls.roster)) cls.roster = []
  const teacherName = cls.teacherName || getDisplayName() || 'Teacher'
  const existing = cls.roster.find(r => String(r.email || '').toLowerCase() === email)
  if (existing) {
    existing.removed = false
    existing.status = 'invited'
    existing.teacherName = teacherName
    existing.invitedAt = Date.now()
    if (rawName.trim()) existing.name = rawName.trim()
    else if (foundProfile?.name) existing.name = foundProfile.name
    if (foundProfile?.username) existing.username = foundProfile.username
    if (foundProfile?.avatar) existing.avatar = foundProfile.avatar
  } else {
    cls.roster.push({
      userId: foundProfile?.userId || ('email-' + Date.now()),
      name: rawName.trim() || foundProfile?.name || email.split('@')[0],
      email,
      username: foundProfile?.username || '',
      avatar: foundProfile?.avatar || '',
      source: 'email',
      status: 'invited',
      teacherName,
      invitedAt: Date.now(),
      removed: false
    })
  }
  saveState()
  syncPublishedTeacherClasses([cls])
  DB?.sendClassInvitePush?.({
    email,
    classId: DB.getRemoteClassId ? DB.getRemoteClassId(cls.id) : cls.id,
    className: cls.name,
    teacherName,
    joinCode: cls.joinCode || ''
  })
  renderAll()
  showToast(`Invitation sent to ${foundProfile?.username ? '@' + foundProfile.username : email} for ${cls.name}`)
  return true
}

function removeStudentFromClass(classId, emailOrId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.roster)) return
  const target = String(emailOrId || '').toLowerCase()
  cls.roster = cls.roster.map(r => {
    const match = String(r.email || '').toLowerCase() === target || String(r.userId || '').toLowerCase() === target
    return match ? { ...r, removed: true } : r
  })
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast('Student removed from class')
}

function recordWordAttempt(w, isCorrect) {
  if (!w) return
  if (!state.wordProgress || typeof state.wordProgress !== 'object') state.wordProgress = {}
  const next = DB.computeNextSrs(state.wordProgress[w.id], isCorrect)
  state.wordProgress[w.id] = next
  bumpStreak()
  saveState()
  // Find associated remoteClassId if word belongs to a joined class
  let remoteClassId = w.remoteClassId || ''
  if (!remoteClassId) {
    const b = getAssignedBooks().find(bk => (bk.words || []).some(x => x.id === w.id))
    if (b?.remoteClassId) remoteClassId = b.remoteClassId
  }
  DB?.syncWordProgress(w, next, remoteClassId)
}

function dropRemoteClassLocally(remoteClassId, toastMsg = '') {
  if (!remoteClassId) return
  state.joinedClassIds = (state.joinedClassIds || []).filter(id => id !== remoteClassId)
  state.joinedClasses = (state.joinedClasses || []).filter(c => c.id !== remoteClassId)
  state.archivedClassIds = (state.archivedClassIds || []).filter(id => id !== remoteClassId)
  state.assignedBooks = getAssignedBooks().filter(b => b.remoteClassId !== remoteClassId)
  state.customWords = state.customWords.filter(w => w.remoteClassId !== remoteClassId)
  state.customSets = (state.customSets || []).filter(s => s.remoteClassId !== remoteClassId)
  if (openStudentClassId === remoteClassId) openStudentClassId = null
  saveState()
  renderAll()
  if (toastMsg) showToast(toastMsg)
}

function startRealtimeClassSync() {
  // Fast real-time listener for critical student removals, class deletions, and live roster changes.
  if (!DB || !Array.isArray(state.joinedClassIds) || !state.joinedClassIds.length) return
  const myEmail = (DB.getUser?.()?.email || '').toLowerCase()
  DB.subscribeToJoinedClasses(state.joinedClassIds, row => {
    const roster = Array.isArray(row.roster_json) ? row.roster_json : []
    if (myEmail && roster.some(r => r && r.removed && String(r.email || '').trim().toLowerCase() === myEmail)) {
      dropRemoteClassLocally(row.id, `Removed from ${row.name}`)
      return
    }
    const target = (state.joinedClasses || []).find(c => c.id === row.id)
    if (target) {
      target.roster = roster.filter(r => r && !r.removed)
      saveState()
      renderAll()
    }
  }, deletedId => {
    dropRemoteClassLocally(deletedId, 'A class was deleted by its teacher')
  }, async changedClassId => {
    const fresh = await DB.fetchClassRoster?.(changedClassId)
    const target = (state.joinedClasses || []).find(c => c.id === changedClassId)
    if (target && Array.isArray(fresh)) {
      target.roster = fresh.filter(r => r && !r.removed)
      saveState()
      renderAll()
    }
  })
}

function startTeacherRosterRealtime() {
  if (!DB?.subscribeToTeacherRosters || state.role !== 'teacher') return
  const remoteIds = getTeacherClasses().map(c => DB.getRemoteClassId?.(c.id)).filter(Boolean)
  if (!remoteIds.length) return
  DB.subscribeToTeacherRosters(remoteIds, () => {
    refreshTeacherRosters()
  })
}

async function refreshTeacherMastery() {
  if (!DB?.getUser()) return
  tMasteryLoading = true
  renderTeacherShell()
  window.VOCABULUM_DESKTOP?.render()
  tMasteryRows = await DB.fetchClassMastery(getTeacherClasses().map(c => c.id))
  tMasteryLoading = false
  renderTeacherShell()
  window.VOCABULUM_DESKTOP?.render()
}

function syncPublishedTeacherClasses(classList) {
  if (!DB?.getUser()) return
  const books = getAssignedBooks()
  const sets = Array.isArray(state.customSets) ? state.customSets : []
  for (const cls of (classList || [])) {
    const clsBooks = books.filter(b => b.classId === cls.id || b.subject === cls.name)
    const clsWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
    const clsSets = sets.filter(s => s.shared && s.classId === cls.id)
    DB.publishTeacherClass(cls, clsBooks, clsWords, state.profile.school || '', clsSets)
  }
}

function deleteCustomSet(setId) {
  const existing = (state.customSets || []).find(s => s.id === setId)
  if (!existing) return
  state.customSets = (state.customSets || []).filter(s => s.id !== setId)
  if (openSavedCollName === existing.name) openSavedCollName = null
  saveState()
  if (existing.shared && existing.classId && state.role === 'teacher') {
    const cls = getTeacherClasses().find(c => c.id === existing.classId)
    if (cls) syncPublishedTeacherClasses([cls])
  }
  renderAll()
  showToast(`Deleted set "${existing.name}"`)
}

function openCreateWordModal(defaultSetId = '', onCreated = null) {
  const CW_DRAFT_KEY = 'vocabulum_create_word_draft_v1'
  const savedCw = (() => { try { return JSON.parse(localStorage.getItem(CW_DRAFT_KEY) || '{}') || {} } catch { return {} } })()
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const editableSets = (state.customSets || []).filter(s => !s.remoteClassId)
  sheet.classList.remove('tall', 'full', 'fullscreen')
  if (typeof onCreated !== 'function') setOpenModalPersist('create-word')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">CREATE</div>
        <div class="serif" style="font-size:24px;line-height:1.15">Add Word</div>
      </div>
      <button class="sheet-icon-btn" id="cwCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div id="cwAlert" style="display:none;padding:10px 12px;border-radius:12px;background:rgba(184,74,54,.12);border:1px solid var(--red);color:var(--red);font-size:13px;line-height:1.4"></div>
    <div class="dk-modal-2col">
      <div class="dk-modal-col">
        <div style="display:flex;gap:8px">
          <input class="app-input" id="cwWordInp" placeholder="Word (e.g. Pragmatic)" style="flex:1">
          <button class="app-btn" id="cwLookupBtn" type="button" style="flex:none;padding:0 14px">${ms('search', 'ms-sm')} Look Up</button>
        </div>
        <input class="app-input" id="cwDefInp" placeholder="Definition (auto-filled if in dictionary, required if not)">
        <input class="app-input" id="cwQuoteInp" placeholder="Example sentence (optional)">
      </div>
      <div class="dk-modal-col">
        <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:8px">
          <input class="app-input" id="cwPosInp" placeholder="Part of speech (n., v., adj.)">
          <input class="app-input" id="cwSynInp" placeholder="Synonyms (comma separated)">
        </div>
        ${editableSets.length ? `
          <div>
            <div class="app-pos" style="margin-bottom:5px">ADD TO SET (OPTIONAL)</div>
            <select class="app-select" id="cwSetSel">
              <option value="">Personal Words</option>
              ${editableSets.map(s => `<option value="${escapeHtml(s.id)}" ${defaultSetId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
        ` : ''}
        <div class="app-btns" style="margin-top:auto">
          <button class="app-btn" id="cwCancelBtn" type="button">Cancel</button>
          <button class="app-btn p" id="cwSaveBtn" type="button">${ms('add_circle', 'ms-sm')} Save Word</button>
        </div>
      </div>
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  const alertEl = content.querySelector('#cwAlert')
  const wordInp = content.querySelector('#cwWordInp')
  const defInp = content.querySelector('#cwDefInp')
  const posInp = content.querySelector('#cwPosInp')
  const synInp = content.querySelector('#cwSynInp')
  const quoteInp = content.querySelector('#cwQuoteInp')
  const lookupBtn = content.querySelector('#cwLookupBtn')
  const saveBtn = content.querySelector('#cwSaveBtn')
  const setSel = content.querySelector('#cwSetSel')
  if (savedCw.word) wordInp.value = savedCw.word
  if (savedCw.def) defInp.value = savedCw.def
  if (savedCw.pos) posInp.value = savedCw.pos
  if (savedCw.syn) synInp.value = savedCw.syn
  if (savedCw.quote) quoteInp.value = savedCw.quote
  if (setSel && savedCw.setId) setSel.value = savedCw.setId
  const saveCwDraft = () => {
    try {
      localStorage.setItem(CW_DRAFT_KEY, JSON.stringify({
        word: wordInp?.value || '',
        def: defInp?.value || '',
        pos: posInp?.value || '',
        syn: synInp?.value || '',
        quote: quoteInp?.value || '',
        setId: setSel?.value || ''
      }))
    } catch {}
  }
  ;[wordInp, defInp, posInp, synInp, quoteInp, setSel].forEach(el => {
    if (!el) return
    el.addEventListener('input', saveCwDraft)
    el.addEventListener('change', saveCwDraft)
  })

  const showWarn = msg => {
    if (!alertEl) return
    alertEl.style.display = msg ? 'block' : 'none'
    alertEl.textContent = msg || ''
    if (msg) {
      alertEl.classList.remove('alert-shake')
      void alertEl.offsetWidth
      alertEl.classList.add('alert-shake')
    }
  }
  setTimeout(() => wordInp?.focus(), 60)

  const dismissModal = () => {
    if (typeof onCreated === 'function') { openRemindersModal(); return }
    closeSheet()
  }
  content.querySelector('#cwCloseBtn').onclick = dismissModal
  content.querySelector('#cwCancelBtn').onclick = dismissModal

  const runLookup = async () => {
    const raw = (wordInp?.value || '').trim()
    if (!raw) { showToast('Enter a word first'); return }
    showWarn('')
    lookupBtn.disabled = true
    lookupBtn.textContent = 'Checking...'
    const info = await BOOKS.lookupWordDetails(raw)
    lookupBtn.disabled = false
    lookupBtn.innerHTML = `${ms('search', 'ms-sm')} Look Up`
    if (info.found && info.def) {
      defInp.value = info.def
      posInp.value = info.pos && info.pos !== 'word' ? info.pos : ''
      synInp.value = Array.isArray(info.synonyms) ? info.synonyms.join(', ') : ''
      defInp.style.borderColor = ''
      saveCwDraft()
      showToast(`Found "${raw}" in dictionary`)
    } else {
      defInp.value = ''
      posInp.value = ''
      synInp.value = ''
      defInp.style.borderColor = 'var(--red)'
      showWarn(`"${raw}" was not found in the dictionary. Enter a definition manually to save it.`)
      defInp.focus()
    }
  }
  lookupBtn.onclick = runLookup

  const runSave = async () => {
    const raw = (wordInp?.value || '').trim()
    if (!raw) { showToast('Enter a word'); return }
    let defIn = (defInp?.value || '').trim()
    let posIn = (posInp?.value || '').trim()
    let synIn = (synInp?.value || '').trim()
    const quoteIn = (quoteInp?.value || '').trim()
    const targetSetId = content.querySelector('#cwSetSel')?.value || ''
    showWarn('')
    saveBtn.disabled = true
    saveBtn.textContent = 'Checking...'
    let info = { found: Boolean(defIn), pos: posIn || 'word', def: defIn, synonyms: [], pron: '' }
    if (!defIn || !synIn) {
      try {
        const looked = await BOOKS.lookupWordDetails(raw)
        if (!defIn && looked.found && looked.def) {
          info.def = looked.def
          info.found = true
        }
        if (!posIn && looked.pos) info.pos = looked.pos
        if (!synIn && Array.isArray(looked.synonyms)) info.synonyms = looked.synonyms
        if (looked.pron) info.pron = looked.pron
      } catch {}
    }
    if (!info.def) {
      saveBtn.disabled = false
      saveBtn.innerHTML = `${ms('add_circle', 'ms-sm')} Save Word`
      defInp.style.borderColor = 'var(--red)'
      const msg = `"${raw}" is not in the dictionary. Add a definition manually before saving.`
      showWarn(msg)
      defInp.focus()
      return
    }
    const parsedSyns = synIn ? synIn.split(',').map(x => x.trim()).filter(Boolean) : (info.synonyms.length ? info.synonyms : [])
    const targetSet = targetSetId ? (state.customSets || []).find(s => s.id === targetSetId) : null
    const wObj = {
      id: 'cw-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos || 'word',
      pron: info.pron || '',
      def: info.def,
      synonyms: parsedSyns,
      source: targetSet ? targetSet.name : 'My Words',
      loc: targetSet ? targetSet.name : 'Personal Word',
      chapter: 'Custom',
      quote: quoteIn,
      schedule: 'SAVED',
      track: 'everyday'
    }
    if (targetSet) {
      targetSet.words = [wObj, ...(targetSet.words || [])]
      if (targetSet.shared && targetSet.classId && state.role === 'teacher') {
        const cls = getTeacherClasses().find(c => c.id === targetSet.classId)
        if (cls) syncPublishedTeacherClasses([cls])
      }
    } else {
      state.personalWords = [wObj, ...(state.personalWords || [])]
    }
    if (!state.savedIds.includes(wObj.id)) state.savedIds = [wObj.id, ...state.savedIds]
    try { localStorage.removeItem(CW_DRAFT_KEY) } catch {}
    saveState()
    if (typeof onCreated === 'function') {
      renderAll()
      showToast(`Created "${wObj.word}" for reminder`)
      onCreated(wObj)
      setTimeout(() => generateWordAudio(wObj.word), 200)
      return
    }
    closeSheet()
    renderAll()
    showToast(targetSet ? `Added "${wObj.word}" to ${targetSet.name}` : `Saved "${wObj.word}"`)
    setTimeout(() => generateWordAudio(wObj.word), 200)
  }
  saveBtn.onclick = runSave
  wordInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runLookup() } }
}

function openCreateSetModal(defaultClassId = '', editSetId = '') {
  const CS_DRAFT_KEY = 'vocabulum_create_set_draft_v1'
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const isTeacher = state.role === 'teacher'
  const tClasses = isTeacher ? getTeacherClasses() : []
  const editingSet = editSetId ? (state.customSets || []).find(s => s.id === editSetId) : null
  sheet.classList.remove('tall', 'full', 'fullscreen')
  if (!editingSet) setOpenModalPersist('create-set')
  const savedCs = !editingSet ? (() => { try { return JSON.parse(localStorage.getItem(CS_DRAFT_KEY) || '{}') || {} } catch { return {} } })() : {}

  let draftName = editingSet ? (editingSet.name || '') : (savedCs.name || '')
  let draftDesc = editingSet ? (editingSet.description || '') : (savedCs.desc || '')
  let draftClassId = editingSet ? (editingSet.classId || '') : (savedCs.classId || (isTeacher ? defaultClassId : ''))
  let draftWords = editingSet
    ? (editingSet.words || []).map(w => ({ word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '', synonyms: Array.isArray(w.synonyms) ? w.synonyms : [], found: true }))
    : (Array.isArray(savedCs.words) ? savedCs.words : [])
  const saveCsDraft = () => {
    if (editingSet) return
    try { localStorage.setItem(CS_DRAFT_KEY, JSON.stringify({ name: draftName, desc: draftDesc, classId: draftClassId, words: draftWords })) } catch {}
  }
  let draftWarn = ''
  let busyMsg = ''

  const renderBuilder = () => {
    saveCsDraft()
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">${editingSet ? 'EDIT STUDY SET' : 'CREATE STUDY SET'}</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${editingSet ? escapeHtml(editingSet.name) : 'New Study Set'}</div>
        </div>
        <button class="sheet-icon-btn" id="csCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>

      ${draftWarn ? `<div class="alert-shake" style="padding:10px 12px;border-radius:12px;background:rgba(184,74,54,.12);border:1px solid var(--red);color:var(--red);font-size:13px;line-height:1.4">${escapeHtml(draftWarn)}</div>` : ''}

      <div class="dk-modal-2col">
        <div class="dk-modal-col">
          <div style="display:flex;gap:8px">
            <input class="app-input" id="csNameInp" placeholder="Set topic or name (e.g. Biology, Finance)" value="${escapeHtml(draftName)}" style="flex:1">
            <button class="app-btn" id="csGenBtn" type="button" ${busyMsg ? 'disabled' : ''} style="flex:none;padding:0 13px">${ms('auto_awesome', 'ms-sm')} ${busyMsg === 'gen' ? 'Generating...' : 'Generate'}</button>
          </div>
          <input class="app-input" id="csDescInp" placeholder="Short description (optional)" value="${escapeHtml(draftDesc)}">

          <div style="display:flex;gap:8px">
            <input class="app-input" id="csAddWordInp" placeholder="Add word(s), comma separated" style="flex:1">
            <button class="app-btn" id="csAddWordBtn" type="button" ${busyMsg ? 'disabled' : ''} style="flex:none;padding:0 14px">${ms('add', 'ms-sm')} ${busyMsg === 'add' ? 'Checking...' : 'Add'}</button>
          </div>

          <details style="border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--inset)">
            <summary style="cursor:pointer;font-size:12.5px;font-weight:600;color:var(--ink)">${ms('content_paste', 'ms-xs')} Paste List (Quizlet / CSV)</summary>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
              <textarea class="app-input" id="csPasteInp" rows="4" placeholder="Paste one per line:&#10;Pragmatic - Dealing with things sensibly&#10;Eloquent	Fluent or persuasive in speaking" style="padding:8px 10px;font-size:12.5px;resize:vertical"></textarea>
              <button class="app-btn" id="csImportPasteBtn" type="button" style="align-self:flex-start;padding:7px 12px;font-size:12.5px">${ms('download', 'ms-xs')} Import Lines</button>
            </div>
          </details>

          ${(() => {
            const curSet = new Set(draftWords.map(w => String(w.word || '').toLowerCase()))
            const availSaved = state.savedIds.map(id => getWordById(id)).filter(w => w && !curSet.has(String(w.word || '').toLowerCase()))
            return availSaved.length ? `
              <div>
                <div class="app-pos" style="margin-bottom:5px">ADD FROM SAVED WORDS</div>
                <select class="app-select" id="csPickSavedSel">
                  <option value="">Pick a saved word to add...</option>
                  ${availSaved.map(w => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.word)} (${escapeHtml(getCollectionName(w))})</option>`).join('')}
                </select>
              </div>
            ` : ''
          })()}

          ${isTeacher && tClasses.length ? `
            <div>
              <div class="app-pos" style="margin-bottom:5px">SHARE WITH CLASS (TEACHER ONLY)</div>
              <select class="app-select" id="csClassSel">
                <option value="" ${!draftClassId ? 'selected' : ''}>Private Set (Only Me)</option>
                ${tClasses.map(c => `<option value="${escapeHtml(c.id)}" ${draftClassId === c.id ? 'selected' : ''}>Share with ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          ` : `
            <div class="app-pos" style="font-size:12px">Private study set. Only teachers can share sets to classes.</div>
          `}

          <div class="app-btns" style="margin-top:4px">
            <button class="app-btn" id="csCancelBtn" type="button">Cancel</button>
            <button class="app-btn p" id="csSaveBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('library_books', 'ms-sm')} ${editingSet ? 'Save Changes' : 'Create Set'}</button>
          </div>
        </div>

        <div class="dk-modal-col">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="app-pos">WORDS IN SET (${draftWords.length})</div>
            ${draftWords.length ? `<button class="chip-btn" id="csClearWordsBtn" type="button">Clear</button>` : ''}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;max-height:min(44dvh, 360px);overflow-y:auto;padding-right:2px">
            ${draftWords.length ? draftWords.map((w, idx) => `
              <div style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid ${!w.def ? 'var(--red)' : 'var(--line)'}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div style="font-weight:600;font-size:15px">
                    ${escapeHtml(w.word)}
                    <span class="app-pos" style="font-weight:400;margin-left:4px">${escapeHtml(w.pos || 'word')}</span>
                    ${!w.found ? `<span style="font-size:11px;color:var(--red);font-weight:600;margin-left:6px">Not in dictionary</span>` : ''}
                  </div>
                  <button class="sheet-icon-btn" type="button" data-cs-rm="${idx}" style="width:26px;height:26px" aria-label="Remove word"><span class="ic">${ICONS.close}</span></button>
                </div>
                <input class="app-input" data-cs-def="${idx}" value="${escapeHtml(w.def || '')}" placeholder="${!w.found ? 'Not in dictionary - enter definition (required)' : 'Definition'}" style="padding:7px 10px;font-size:13px;${!w.def ? 'border-color:var(--red)' : ''}">
              </div>
            `).join('') : `
              <div class="app-pos" style="padding:16px;text-align:center;border:1px dashed var(--line);border-radius:12px">
                Enter a set name and click <b>Generate</b>, or add words on the left.
              </div>
            `}
          </div>
        </div>
      </div>
    `

    content.querySelector('#csCloseBtn').onclick = closeSheet
    content.querySelector('#csCancelBtn').onclick = closeSheet

    const nameInp = content.querySelector('#csNameInp')
    const descInp = content.querySelector('#csDescInp')
    const addInp = content.querySelector('#csAddWordInp')
    const clsSel = content.querySelector('#csClassSel')

    nameInp.oninput = e => { draftName = e.target.value; saveCsDraft() }
    descInp.oninput = e => { draftDesc = e.target.value; saveCsDraft() }
    if (clsSel) clsSel.onchange = e => { draftClassId = e.target.value; saveCsDraft() }

    content.querySelectorAll('[data-cs-def]').forEach(inp => {
      inp.oninput = e => {
        const i = Number(inp.dataset.csDef)
        if (draftWords[i]) {
          draftWords[i].def = e.target.value
          if (e.target.value.trim()) inp.style.borderColor = ''
          saveCsDraft()
        }
      }
    })
    content.querySelectorAll('[data-cs-rm]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.csRm)
        draftWords.splice(i, 1)
        draftWarn = ''
        renderBuilder()
      }
    })
    const clearBtn = content.querySelector('#csClearWordsBtn')
    if (clearBtn) clearBtn.onclick = () => { draftWords = []; draftWarn = ''; renderBuilder() }

    content.querySelector('#csGenBtn').onclick = async () => {
      const topic = draftName.trim()
      if (!topic) { showToast('Enter a set topic or name first'); nameInp.focus(); return }
      busyMsg = 'gen'
      draftWarn = ''
      renderBuilder()
      const generated = await BOOKS.generateTopicWords(topic, 8)
      busyMsg = ''
      if (!generated.length) {
        draftWarn = `Could not auto-generate dictionary words for "${topic}". Add words manually below.`
      } else {
        const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
        const fresh = generated.filter(g => !existing.has(g.word.toLowerCase()))
        draftWords = [...draftWords, ...fresh]
        if (!draftDesc.trim()) draftDesc = `${draftWords.length} words for ${topic}`
        showToast(`Added ${fresh.length} dictionary words`)
      }
      renderBuilder()
    }

    const runAddWords = async () => {
      const rawText = (addInp?.value || '').trim()
      if (!rawText) return
      const parts = rawText.split(/[,\n]+/).map(s => s.trim()).filter(Boolean)
      if (!parts.length) return
      busyMsg = 'add'
      draftWarn = ''
      renderBuilder()
      const notFound = []
      const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
      for (const rawW of parts) {
        if (existing.has(rawW.toLowerCase())) continue
        existing.add(rawW.toLowerCase())
        const info = await BOOKS.lookupWordDetails(rawW)
        const cap = rawW[0].toUpperCase() + rawW.slice(1)
        if (!info.found) notFound.push(cap)
        draftWords.push({
          word: cap,
          pos: info.pos || 'word',
          pron: info.pron || '',
          def: info.found ? info.def : '',
          synonyms: info.synonyms || [],
          found: info.found
        })
      }
      busyMsg = ''
      if (notFound.length) {
        draftWarn = `Not in dictionary: ${notFound.join(', ')}. Enter a definition manually for ${notFound.length === 1 ? 'this word' : 'these words'} before saving.`
      }
      renderBuilder()
    }
    content.querySelector('#csAddWordBtn').onclick = runAddWords
    addInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runAddWords() } }
    const impPasteBtn = content.querySelector('#csImportPasteBtn')
    if (impPasteBtn) impPasteBtn.onclick = () => {
      const raw = (content.querySelector('#csPasteInp')?.value || '').trim()
      if (!raw) return showToast('Paste word - definition lines first')
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      const existing = new Set(draftWords.map(w => String(w.word || '').toLowerCase()))
      let added = 0
      for (const line of lines) {
        let parts = line.split('\t')
        if (parts.length < 2) parts = line.split(/\s+[-:]\s+/)
        if (parts.length < 2 && line.includes(',')) {
          const idx = line.indexOf(',')
          parts = [line.slice(0, idx), line.slice(idx + 1)]
        }
        const rawW = String(parts[0] || '').replace(/^["']|["']$/g, '').trim()
        const rawD = String(parts.slice(1).join(' - ') || '').replace(/^["']|["']$/g, '').trim()
        if (!rawW || existing.has(rawW.toLowerCase())) continue
        existing.add(rawW.toLowerCase())
        draftWords.push({
          word: rawW[0].toUpperCase() + rawW.slice(1),
          pos: 'word',
          pron: '',
          def: rawD,
          synonyms: [],
          found: Boolean(rawD)
        })
        added++
      }
      if (!added) return showToast('No new words found in pasted text')
      renderBuilder()
      showToast(`Imported ${added} word${added === 1 ? '' : 's'}`)
    }
    const pickSavedSel = content.querySelector('#csPickSavedSel')
    if (pickSavedSel) {
      pickSavedSel.onchange = e => {
        const w = getWordById(e.target.value)
        if (!w) return
        if (!draftWords.some(x => x.word.toLowerCase() === w.word.toLowerCase())) {
          draftWords.push({
            word: w.word,
            pos: w.pos || 'word',
            pron: w.pron || '',
            def: w.def || '',
            synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
            found: true
          })
        }
        renderBuilder()
      }
    }

    content.querySelector('#csSaveBtn').onclick = () => {
      const name = draftName.trim()
      if (!name) { showToast('Enter a name for this set'); nameInp.focus(); return }
      if (!draftWords.length) {
        draftWarn = 'Add at least one word or click Generate.'
        renderBuilder()
        return
      }
      const missing = draftWords.filter(w => !String(w.def || '').trim())
      if (missing.length) {
        draftWarn = `Definition required for: ${missing.map(w => w.word).join(', ')}. Enter a definition manually before saving.`
        renderBuilder()
        return
      }
      const desc = draftDesc.trim()
      const now = Date.now()
      const builtWords = draftWords.map((w, i) => ({
        id: 'set-' + now + '-' + i + '-' + w.word.toLowerCase().replace(/[^a-z0-9]/g, ''),
        word: w.word,
        pos: w.pos || 'word',
        pron: w.pron || '',
        def: w.def.trim(),
        synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
        source: name,
        loc: name,
        chapter: 'Set',
        quote: '',
        schedule: 'SAVED',
        track: 'everyday'
      }))
      if (editingSet) {
        const oldIds = new Set((editingSet.words || []).map(w => w.id))
        editingSet.name = name
        editingSet.description = desc
        editingSet.words = editingSet.classId ? builtWords.map(w => ({ ...w, classId: editingSet.classId })) : builtWords
        editingSet.updatedAt = now
        if (!editingSet.shared) {
          state.savedIds = [...builtWords.map(w => w.id), ...state.savedIds.filter(id => !oldIds.has(id))]
        } else if (editingSet.classId && isTeacher) {
          const cls = getTeacherClasses().find(c => c.id === editingSet.classId)
          if (cls) syncPublishedTeacherClasses([cls])
        }
        if (openSavedCollName) openSavedCollName = name
        saveState()
        closeSheet()
        renderAll()
        showToast(`Updated set "${name}"`)
        return
      }
      if (isTeacher && draftClassId) {
        try { localStorage.removeItem(CS_DRAFT_KEY) } catch {}
        const targets = getSyncedClasses(draftClassId)
        const list = targets.length ? targets : getTeacherClasses().filter(c => c.id === draftClassId)
        for (const cls of list) {
          const setObj = {
            id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
            name,
            description: desc,
            words: builtWords.map(w => ({ ...w, classId: cls.id })),
            classId: cls.id,
            shared: true,
            createdAt: now
          }
          state.customSets = [setObj, ...(state.customSets || [])]
        }
        saveState()
        syncPublishedTeacherClasses(list)
        closeSheet()
        renderAll()
        showToast(`Shared "${name}" (${builtWords.length} words) with ${list.map(c => c.name).join(', ')}`)
      } else {
        try { localStorage.removeItem(CS_DRAFT_KEY) } catch {}
        const setObj = {
          id: 'cset-' + now + '-' + Math.random().toString(36).slice(2, 6),
          name,
          description: desc,
          words: builtWords,
          classId: '',
          shared: false,
          createdAt: now
        }
        state.customSets = [setObj, ...(state.customSets || [])]
        for (const w of builtWords) {
          if (!state.savedIds.includes(w.id)) state.savedIds = [w.id, ...state.savedIds]
        }
        saveState()
        closeSheet()
        renderAll()
        showToast(`Created set "${name}" (${builtWords.length} words)`)
      }
    }
  }

  renderBuilder()
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')
  setTimeout(() => content.querySelector('#csNameInp')?.focus(), 60)
}

function getSyncedClasses(classId) {
  const list = getTeacherClasses()
  const base = list.find(c => c.id === classId) || list[0]
  if (!base) return []
  if (!state.districtPlan) return [base]
  const linked = new Set(Array.isArray(base.syncedWith) ? base.syncedWith : [])
  return list.filter(c => c.id === base.id || linked.has(c.id) || (Array.isArray(c.syncedWith) && c.syncedWith.includes(base.id)))
}

function toggleClassSyncLink(idA, idB) {
  if (!idA || !idB || idA === idB) return
  const list = getTeacherClasses()
  const a = list.find(c => c.id === idA)
  const b = list.find(c => c.id === idB)
  if (!a || !b) return
  const aHas = Array.isArray(a.syncedWith) && a.syncedWith.includes(idB)
  if (aHas) {
    a.syncedWith = a.syncedWith.filter(x => x !== idB)
    b.syncedWith = (b.syncedWith || []).filter(x => x !== idA)
  } else {
    a.syncedWith = [...new Set([...(a.syncedWith || []), idB])]
    b.syncedWith = [...new Set([...(b.syncedWith || []), idA])]
  }
  saveState()
}

