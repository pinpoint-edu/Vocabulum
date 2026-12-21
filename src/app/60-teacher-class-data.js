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
  let gcInvId = ''
  if (cls.gcCourseId && GC?.inviteStudentToCourse) {
    const gcTok = DB?.getGoogleToken?.()
    if (gcTok) {
      const invRes = await GC.inviteStudentToCourse(gcTok, cls.gcCourseId, email).catch(() => null)
      if (invRes?.ok && invRes.invitation?.id) {
        gcInvId = invRes.invitation.id
        const entry = cls.roster.find(r => String(r.email || '').toLowerCase() === email)
        if (entry) entry.gcInvitationId = gcInvId
      }
    }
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

async function removeStudentFromClass(classId, emailOrId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.roster)) return
  const target = String(emailOrId || '').toLowerCase()
  let removedEntry = null
  cls.roster = cls.roster.map(r => {
    const match = String(r.email || '').toLowerCase() === target || String(r.userId || '').toLowerCase() === target
    if (match) removedEntry = r
    return match ? { ...r, removed: true } : r
  })
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()

  let gcRemoved = false
  if (cls.gcCourseId && removedEntry) {
    const gcTok = DB?.getGoogleToken?.()
    if (gcTok) {
      // 1. Delete pending Google Classroom invitation if present (or look it up)
      let invId = removedEntry.gcInvitationId || ''
      if (!invId && GC?.listCourseInvitations) {
        const listRes = await GC.listCourseInvitations(gcTok, cls.gcCourseId).catch(() => null)
        if (listRes?.ok) {
          const matchEmail = String(removedEntry.email || '').toLowerCase()
          const matchUid = String(removedEntry.userId || '')
          const hit = (listRes.invitations || []).find(inv =>
            (matchUid && String(inv.userId || '') === matchUid) ||
            (matchEmail && String(inv.userId || '').toLowerCase() === matchEmail)
          )
          if (hit?.id) invId = hit.id
        }
      }
      if (invId && GC?.deleteInvitation) {
        const delInv = await GC.deleteInvitation(gcTok, invId).catch(() => null)
        if (delInv?.ok) gcRemoved = true
      }
      // 2. Also remove enrolled student from Classroom roster if applicable
      const gcTarget = removedEntry.userId || removedEntry.email
      if (!gcRemoved && gcTarget && GC?.removeStudentFromCourse) {
        const delStu = await GC.removeStudentFromCourse(gcTok, cls.gcCourseId, gcTarget).catch(() => null)
        if (delStu?.ok) gcRemoved = true
      }
    }
  }
  showToast(gcRemoved ? 'Removed from Vocabulum & Google Classroom' : 'Student removed from class')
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
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  const isTeacher = state.role === 'teacher'
  const tClasses = isTeacher ? getTeacherClasses() : []
  const editingSet = editSetId ? (state.customSets || []).find(s => s.id === editSetId) : null
  sheet.classList.remove('tall', 'full', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode')
  if (!editingSet) setOpenModalPersist('create-set')
  const savedCs = !editingSet ? (() => { try { return JSON.parse(localStorage.getItem(CS_DRAFT_KEY) || '{}') || {} } catch { return {} } })() : {}

  let draftName = editingSet ? (editingSet.name || '') : (savedCs.name || '')
  let draftDesc = editingSet ? (editingSet.description || '') : (savedCs.desc || '')
  let draftClassId = editingSet ? (editingSet.classId || '') : (savedCs.classId || (isTeacher ? defaultClassId : ''))
  let draftWords = editingSet
    ? (editingSet.words || []).map(w => ({
        word: w.word,
        pos: w.pos || 'word',
        pron: w.pron || '',
        def: w.def || '',
        quote: w.quote || w.example || '',
        synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
        found: true
      }))
    : (Array.isArray(savedCs.words) ? savedCs.words.map(w => ({ ...w, quote: w.quote || w.example || '' })) : [])

  let addTab = 'list' // 'list' | 'manual' | 'csv' | 'existing' | 'topic'
  let editingWordIdx = -1
  let draftWarn = ''
  let busyMsg = ''

  const saveCsDraft = () => {
    if (editingSet) return
    try { localStorage.setItem(CS_DRAFT_KEY, JSON.stringify({ name: draftName, desc: draftDesc, classId: draftClassId, words: draftWords })) } catch {}
  }

  const parseCsvLine = line => {
    const out = []
    let cur = '', inQ = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++ }
        else inQ = !inQ
      } else if (ch === ',' && !inQ) {
        out.push(cur.trim()); cur = ''
      } else cur += ch
    }
    out.push(cur.trim())
    return out
  }

  const renderBuilder = () => {
    saveCsDraft()
    const missingExCount = draftWords.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim()).length
    const curSetLower = new Set(draftWords.map(w => String(w.word || '').toLowerCase()))
    const existingPool = (() => {
      const seen = new Set()
      const pool = []
      for (const id of (state.savedIds || [])) {
        const w = getWordById(id)
        if (w && !curSetLower.has(w.word.toLowerCase()) && !seen.has(w.word.toLowerCase())) {
          seen.add(w.word.toLowerCase()); pool.push(w)
        }
      }
      for (const w of (state.customWords || [])) {
        if (w?.word && !curSetLower.has(w.word.toLowerCase()) && !seen.has(w.word.toLowerCase())) {
          seen.add(w.word.toLowerCase()); pool.push(w)
        }
      }
      return pool
    })()

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--line)">
        <div>
          <div class="app-eyebrow">${editingSet ? 'EDIT STUDY SET' : 'CREATE STUDY SET'}</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${editingSet ? escapeHtml(draftName || editingSet.name) : 'New Set'}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="app-btn p" id="csSaveTopBtn" type="button" ${busyMsg ? 'disabled' : ''} style="flex:none;padding:9px 16px">${ms('check', 'ms-sm')} ${editingSet ? 'Save' : 'Create Set'}</button>
          <button class="sheet-icon-btn" id="csCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
      </div>

      ${draftWarn ? `<div class="alert-shake" style="padding:10px 12px;border-radius:12px;background:rgba(var(--accent-rgb),.12);border:1px solid var(--red);color:var(--red);font-size:13px;line-height:1.4">${escapeHtml(draftWarn)}</div>` : ''}

      <div class="dk-modal-2col" style="flex:1;min-height:0;align-items:start">
        <div class="dk-modal-col" style="gap:12px">
          <details class="cs-details-fold" ${window.innerWidth >= 860 ? 'open' : ''} style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--inset)">
            <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--ink);display:flex;align-items:center;justify-content:space-between;list-style:none">
              <span>${ms('tune', 'ms-xs')} Set Details: ${escapeHtml(draftName || 'Untitled Set')}</span>
              <span class="app-pos" style="font-size:11px">${window.innerWidth >= 860 ? '' : 'Tap to edit'}</span>
            </summary>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
              <input class="app-input" id="csNameInp" placeholder="Set title (e.g. Unit 3 Vocabulary)" value="${escapeHtml(draftName)}">
              <input class="app-input" id="csDescInp" placeholder="Short description (optional)" value="${escapeHtml(draftDesc)}">
              ${isTeacher && tClasses.length ? `
                <select class="app-select" id="csClassSel">
                  <option value="" ${!draftClassId ? 'selected' : ''}>Private Set (Only Me)</option>
                  ${tClasses.map(c => `<option value="${escapeHtml(c.id)}" ${draftClassId === c.id ? 'selected' : ''}>Share with ${escapeHtml(c.name)}</option>`).join('')}
                </select>
              ` : ''}
            </div>
          </details>

          <div class="app-seg" style="flex-wrap:wrap">
            ${[
              ['list', 'format_list_bulleted', 'From List'],
              ['manual', 'add_circle', 'Manual'],
              ['csv', 'upload_file', 'CSV'],
              ['existing', 'bookmark', 'Existing'],
              ['topic', 'auto_awesome', 'Topic']
            ].map(([id, ic, lbl]) => `
              <button type="button" class="${addTab === id ? 'on' : ''}" data-cs-tab="${id}">${ms(ic, 'ms-xs')}${lbl}</button>
            `).join('')}
          </div>

          ${addTab === 'list' ? `
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="app-pos" style="font-size:12px;line-height:1.4">Paste one word per line (auto-fills definitions &amp; examples), or use <b>Word - Definition</b>.</div>
              <textarea class="app-textarea" id="csListInp" rows="5" placeholder="Pragmatic&#10;Ephemeral&#10;Eloquent - Fluent or persuasive in speaking"></textarea>
              <button class="app-btn p" id="csListAddBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('add', 'ms-sm')} ${busyMsg === 'list' ? 'Looking up words...' : 'Add Words from List'}</button>
            </div>
          ` : addTab === 'manual' ? `
            <div style="display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;gap:8px">
                <input class="app-input" id="csManWord" placeholder="Word" style="flex:1">
                <select class="app-select" id="csManPos" style="width:128px;flex:none">
                  <option value="n.">Noun (n.)</option>
                  <option value="v.">Verb (v.)</option>
                  <option value="adj.">Adjective (adj.)</option>
                  <option value="adv.">Adverb (adv.)</option>
                  <option value="phrase">Phrase</option>
                </select>
              </div>
              <textarea class="app-textarea" id="csManDef" rows="2" placeholder="Definition (or click Lookup)"></textarea>
              <input class="app-input" id="csManEx" placeholder="Example sentence (optional)">
              <div class="app-btns" style="margin-top:0">
                <button class="app-btn" id="csManLookupBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('search', 'ms-xs')} Lookup</button>
                <button class="app-btn p" id="csManAddBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('add', 'ms-sm')} Add Word</button>
              </div>
            </div>
          ` : addTab === 'csv' ? `
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="app-pos" style="font-size:12px">Upload a CSV file or paste rows (<b>Word, Part of Speech, Definition, Example</b>).</div>
              <input type="file" id="csCsvFile" accept=".csv,text/csv,text/plain" class="app-input" style="padding:8px">
              <textarea class="app-textarea" id="csCsvPaste" rows="4" placeholder="Pragmatic,adj.,Dealing with things sensibly,She took a pragmatic approach."></textarea>
              <button class="app-btn p" id="csCsvImpBtn" type="button">${ms('upload', 'ms-sm')} Import CSV</button>
            </div>
          ` : addTab === 'existing' ? `
            <div style="display:flex;flex-direction:column;gap:8px">
              ${existingPool.length ? `
                <div class="app-pos" style="font-size:12px">Tap any saved or class word to add it to this set:</div>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto">
                  ${existingPool.slice(0, 60).map(w => `
                    <button type="button" class="app-item" data-cs-pick="${escapeHtml(w.id)}" style="text-align:left;padding:9px 11px">
                      <div style="min-width:0">
                        <div class="w" style="font-size:14.5px">${escapeHtml(w.word)} <span class="app-pos" style="font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                        <div class="s" style="font-size:12px">${escapeHtml(String(w.def || '').slice(0, 80))}</div>
                      </div>
                      <span class="chip-btn" style="flex:none">+ Add</span>
                    </button>
                  `).join('')}
                </div>
              ` : `<div class="app-pos">No additional saved or class words available to add.</div>`}
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:8px">
              <div class="app-pos" style="font-size:12px">Generate a batch of classroom-ready words with definitions &amp; examples from a topic prompt.</div>
              <input class="app-input" id="csTopicInp" placeholder="e.g. Persuasive writing, American Revolution, Genetics" value="${escapeHtml(draftName)}">
              <button class="app-btn p" id="csTopicGenBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} ${busyMsg === 'topic' ? 'Generating words...' : 'Generate Words'}</button>
            </div>
          `}
        </div>

        <div class="dk-modal-col" style="gap:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div class="app-pos">WORDS IN SET (${draftWords.length})</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${missingExCount > 0 ? `<button class="chip-btn on" id="csGenMissingExBtn" type="button" ${busyMsg ? 'disabled' : ''}>${ms('format_quote', 'ms-xs')} ${busyMsg === 'ex' ? 'Generating...' : `Generate Missing Examples (${missingExCount})`}</button>` : ''}
              ${draftWords.length ? `<button class="chip-btn" id="csExportCsvBtn" type="button">${ms('download', 'ms-xs')} Export CSV</button>` : ''}
              ${draftWords.length ? `<button class="chip-btn" id="csClearWordsBtn" type="button">Clear</button>` : ''}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;max-height:min(58dvh, 490px);overflow-y:auto;padding-right:2px">
            ${draftWords.length ? draftWords.map((w, idx) => {
              const isEd = editingWordIdx === idx
              return `
                <div style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid ${!w.def ? 'var(--red)' : 'var(--line)'}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div style="font-weight:600;font-size:15px;min-width:0">
                      ${escapeHtml(w.word)}
                      <span class="app-pos" style="font-weight:400;margin-left:4px">${escapeHtml(w.pos || 'word')}</span>
                      ${!w.quote ? `<span style="font-size:11px;color:var(--mute);font-weight:500;margin-left:6px">No example</span>` : ''}
                    </div>
                    <div style="display:flex;gap:5px;flex:none">
                      <button class="chip-btn" type="button" data-cs-ed="${idx}" style="padding:3px 9px;font-size:11.5px">${ms(isEd ? 'check' : 'edit', 'ms-xs')} ${isEd ? 'Done' : 'Edit'}</button>
                      <button class="sheet-icon-btn" type="button" data-cs-rm="${idx}" style="width:26px;height:26px" aria-label="Remove word"><span class="ic">${ICONS.close}</span></button>
                    </div>
                  </div>
                  ${isEd ? `
                    <div style="display:flex;flex-direction:column;gap:6px;margin-top:2px">
                      <div style="display:flex;gap:6px">
                        <input class="app-input" data-cs-w="${idx}" value="${escapeHtml(w.word || '')}" placeholder="Word" style="flex:1;padding:6px 9px;font-size:13px">
                        <input class="app-input" data-cs-pos="${idx}" value="${escapeHtml(w.pos || '')}" placeholder="PoS" style="width:82px;flex:none;padding:6px 9px;font-size:13px">
                      </div>
                      <textarea class="app-textarea" data-cs-def="${idx}" rows="2" placeholder="Definition (required)" style="padding:6px 9px;font-size:13px;min-height:54px">${escapeHtml(w.def || '')}</textarea>
                      <input class="app-input" data-cs-ex="${idx}" value="${escapeHtml(w.quote || '')}" placeholder="Example sentence (optional)" style="padding:6px 9px;font-size:13px">
                    </div>
                  ` : `
                    <div style="font-size:13px;line-height:1.4;color:var(--ink)">${escapeHtml(w.def || 'Missing definition - click Edit')}</div>
                    ${w.quote ? `<div class="app-pos" style="font-size:12px;font-style:italic">"${escapeHtml(w.quote)}"</div>` : ''}
                  `}
                </div>
              `
            }).join('') : `
              <div class="app-pos" style="padding:20px;text-align:center;border:1px dashed var(--line);border-radius:12px">
                Add words from a list, manually, CSV, existing words, or a topic prompt.
              </div>
            `}
          </div>
        </div>
      </div>
    `

    const doSave = () => {
      const name = draftName.trim()
      if (!name) { showToast('Enter a name for this set'); content.querySelector('#csNameInp')?.focus(); return }
      if (!draftWords.length) { draftWarn = 'Add at least one word before saving.'; renderBuilder(); return }
      const missing = draftWords.filter(w => !String(w.def || '').trim())
      if (missing.length) {
        draftWarn = `Definition required for: ${missing.map(w => w.word).join(', ')}.`
        renderBuilder(); return
      }
      const desc = draftDesc.trim()
      const now = Date.now()
      const builtWords = draftWords.map((w, i) => ({
        id: 'set-' + now + '-' + i + '-' + w.word.toLowerCase().replace(/[^a-z0-9]/g, ''),
        word: w.word.trim(),
        pos: (w.pos || 'word').trim(),
        pron: w.pron || '',
        def: w.def.trim(),
        synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
        source: name,
        loc: name,
        chapter: 'Set',
        quote: String(w.quote || '').trim(),
        schedule: 'SAVED',
        track: 'everyday'
      }))
      if (editingSet) {
        const oldIds = new Set((editingSet.words || []).map(w => w.id))
        const prevClassId = editingSet.classId || ''
        editingSet.name = name
        editingSet.description = desc
        if (isTeacher) {
          editingSet.classId = draftClassId || ''
          editingSet.shared = Boolean(draftClassId)
        }
        editingSet.words = editingSet.classId ? builtWords.map(w => ({ ...w, classId: editingSet.classId })) : builtWords
        editingSet.updatedAt = now
        if (!editingSet.shared) {
          state.savedIds = [...builtWords.map(w => w.id), ...state.savedIds.filter(id => !oldIds.has(id))]
        }
        if (isTeacher) {
          const toSync = getTeacherClasses().filter(c => c.id === editingSet.classId || c.id === prevClassId)
          if (toSync.length) syncPublishedTeacherClasses(toSync)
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

    content.querySelector('#csCloseBtn').onclick = closeSheet
    content.querySelector('#csSaveTopBtn').onclick = doSave
    content.querySelector('#csNameInp').oninput = e => { draftName = e.target.value; saveCsDraft() }
    content.querySelector('#csDescInp').oninput = e => { draftDesc = e.target.value; saveCsDraft() }
    const clsSel = content.querySelector('#csClassSel')
    if (clsSel) clsSel.onchange = e => { draftClassId = e.target.value; saveCsDraft() }

    content.querySelectorAll('[data-cs-tab]').forEach(b => {
      b.onclick = () => { addTab = b.dataset.csTab; renderBuilder() }
    })

    content.querySelectorAll('[data-cs-ed]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.csEd)
        editingWordIdx = editingWordIdx === i ? -1 : i
        renderBuilder()
      }
    })
    content.querySelectorAll('[data-cs-w]').forEach(el => {
      el.oninput = e => { const i = Number(el.dataset.csW); if (draftWords[i]) { draftWords[i].word = e.target.value; saveCsDraft() } }
    })
    content.querySelectorAll('[data-cs-pos]').forEach(el => {
      el.oninput = e => { const i = Number(el.dataset.csPos); if (draftWords[i]) { draftWords[i].pos = e.target.value; saveCsDraft() } }
    })
    content.querySelectorAll('[data-cs-def]').forEach(el => {
      el.oninput = e => { const i = Number(el.dataset.csDef); if (draftWords[i]) { draftWords[i].def = e.target.value; saveCsDraft() } }
    })
    content.querySelectorAll('[data-cs-ex]').forEach(el => {
      el.oninput = e => { const i = Number(el.dataset.csEx); if (draftWords[i]) { draftWords[i].quote = e.target.value; saveCsDraft() } }
    })
    content.querySelectorAll('[data-cs-rm]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.csRm)
        draftWords.splice(i, 1)
        if (editingWordIdx === i) editingWordIdx = -1
        else if (editingWordIdx > i) editingWordIdx--
        draftWarn = ''
        renderBuilder()
      }
    })

    const clearBtn = content.querySelector('#csClearWordsBtn')
    if (clearBtn) clearBtn.onclick = () => { draftWords = []; editingWordIdx = -1; draftWarn = ''; renderBuilder() }

    const expCsvBtn = content.querySelector('#csExportCsvBtn')
    if (expCsvBtn) expCsvBtn.onclick = () => {
      const rows = [['Word', 'Part of Speech', 'Definition', 'Example']]
      for (const w of draftWords) rows.push([w.word, w.pos || '', w.def || '', w.quote || ''])
      const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `${(draftName || 'vocabulum-set').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    const genMissBtn = content.querySelector('#csGenMissingExBtn')
    if (genMissBtn) genMissBtn.onclick = async () => {
      const need = draftWords.filter(w => String(w.def || '').trim() && !String(w.quote || '').trim())
      if (!need.length) return
      busyMsg = 'ex'; draftWarn = ''; renderBuilder()
      const res = await DB.generateWordExamples?.(need.map(w => ({ word: w.word, def: w.def, pos: w.pos })))
      busyMsg = ''
      if (!res?.ok) {
        draftWarn = res?.error || 'Could not generate examples right now.'
        renderBuilder(); return
      }
      let filled = 0
      for (const w of need) {
        const k = `${w.word.trim().toLowerCase()}::${w.def.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120)}`
        const arr = res.results?.[k] || res.results?.[w.word.toLowerCase()]
        if (Array.isArray(arr) && arr[0]) { w.quote = arr[0]; filled++ }
      }
      showToast(filled ? `Generated ${filled} example${filled === 1 ? '' : 's'}` : 'No new examples returned')
      renderBuilder()
    }

    // Tab: From List
    const listBtn = content.querySelector('#csListAddBtn')
    if (listBtn) listBtn.onclick = async () => {
      const raw = (content.querySelector('#csListInp')?.value || '').trim()
      if (!raw) return showToast('Enter at least one word')
      const lines = raw.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean)
      busyMsg = 'list'; draftWarn = ''; renderBuilder()
      const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
      const addedNeedEx = []
      for (const line of lines) {
        let parts = line.split(/\t|\s+[-:]\s+/)
        if (parts.length < 2 && line.includes(',') && !line.includes(' ')) {
          // Comma-separated word list
          for (const sub of line.split(',').map(s => s.trim()).filter(Boolean)) {
            if (existing.has(sub.toLowerCase())) continue
            existing.add(sub.toLowerCase())
            const info = await BOOKS.lookupWordDetails(sub)
            const cap = sub[0].toUpperCase() + sub.slice(1)
            const wObj = { word: cap, pos: info.pos || 'word', pron: info.pron || '', def: info.found ? info.def : '', quote: '', synonyms: info.synonyms || [], found: info.found }
            draftWords.push(wObj)
            if (wObj.def) addedNeedEx.push(wObj)
          }
          continue
        }
        const rawW = String(parts[0] || '').trim()
        const rawD = String(parts.slice(1).join(' - ') || '').trim()
        if (!rawW || existing.has(rawW.toLowerCase())) continue
        existing.add(rawW.toLowerCase())
        const cap = rawW[0].toUpperCase() + rawW.slice(1)
        if (rawD) {
          const wObj = { word: cap, pos: 'word', pron: '', def: rawD, quote: '', synonyms: [], found: true }
          draftWords.push(wObj); addedNeedEx.push(wObj)
        } else {
          const info = await BOOKS.lookupWordDetails(rawW)
          const wObj = { word: cap, pos: info.pos || 'word', pron: info.pron || '', def: info.found ? info.def : '', quote: '', synonyms: info.synonyms || [], found: info.found }
          draftWords.push(wObj)
          if (wObj.def) addedNeedEx.push(wObj)
        }
      }
      if (addedNeedEx.length && DB.generateWordExamples) {
        const exRes = await DB.generateWordExamples(addedNeedEx.map(w => ({ word: w.word, def: w.def, pos: w.pos })))
        if (exRes?.ok) {
          for (const w of addedNeedEx) {
            const k = `${w.word.trim().toLowerCase()}::${w.def.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120)}`
            const arr = exRes.results?.[k] || exRes.results?.[w.word.toLowerCase()]
            if (Array.isArray(arr) && arr[0]) w.quote = arr[0]
          }
        }
      }
      busyMsg = ''
      renderBuilder()
    }

    // Tab: Manual
    const manLk = content.querySelector('#csManLookupBtn')
    if (manLk) manLk.onclick = async () => {
      const wTxt = (content.querySelector('#csManWord')?.value || '').trim()
      if (!wTxt) return showToast('Enter a word first')
      manLk.disabled = true; manLk.textContent = 'Looking up...'
      const info = await BOOKS.lookupWordDetails(wTxt)
      manLk.disabled = false; manLk.innerHTML = `${ms('search', 'ms-xs')} Lookup`
      if (info.found) {
        const dEl = content.querySelector('#csManDef')
        if (dEl) dEl.value = info.def
      } else showToast('Word not found - enter definition manually')
    }
    const manAdd = content.querySelector('#csManAddBtn')
    if (manAdd) manAdd.onclick = () => {
      const wTxt = (content.querySelector('#csManWord')?.value || '').trim()
      const posTxt = (content.querySelector('#csManPos')?.value || 'word').trim()
      const dTxt = (content.querySelector('#csManDef')?.value || '').trim()
      const eTxt = (content.querySelector('#csManEx')?.value || '').trim()
      if (!wTxt || !dTxt) return showToast('Enter both word and definition')
      draftWords.push({ word: wTxt[0].toUpperCase() + wTxt.slice(1), pos: posTxt, pron: '', def: dTxt, quote: eTxt, synonyms: [], found: true })
      renderBuilder()
    }

    // Tab: CSV
    const csvFile = content.querySelector('#csCsvFile')
    if (csvFile) csvFile.onchange = async e => {
      const f = e.target.files?.[0]
      if (!f) return
      const txt = await f.text()
      const ta = content.querySelector('#csCsvPaste')
      if (ta) ta.value = txt
    }
    const csvImp = content.querySelector('#csCsvImpBtn')
    if (csvImp) csvImp.onclick = () => {
      const raw = (content.querySelector('#csCsvPaste')?.value || '').trim()
      if (!raw) return showToast('Upload or paste CSV rows first')
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
      let added = 0
      lines.forEach((line, idx) => {
        const cols = parseCsvLine(line)
        if (idx === 0 && /^word$/i.test(cols[0] || '')) return
        const w = (cols[0] || '').trim()
        if (!w || existing.has(w.toLowerCase())) return
        existing.add(w.toLowerCase())
        const pos = cols.length >= 3 ? (cols[1] || 'word').trim() : 'word'
        const def = cols.length >= 3 ? (cols[2] || '').trim() : (cols[1] || '').trim()
        const ex = cols.length >= 4 ? (cols[3] || '').trim() : ''
        draftWords.push({ word: w[0].toUpperCase() + w.slice(1), pos, pron: '', def, quote: ex, synonyms: [], found: Boolean(def) })
        added++
      })
      showToast(added ? `Imported ${added} word${added === 1 ? '' : 's'}` : 'No new words found in CSV')
      renderBuilder()
    }

    // Tab: Existing
    content.querySelectorAll('[data-cs-pick]').forEach(b => {
      b.onclick = () => {
        const w = existingPool.find(x => x.id === b.dataset.csPick)
        if (!w) return
        draftWords.push({ word: w.word, pos: w.pos || 'word', pron: w.pron || '', def: w.def || '', quote: w.quote || w.example || '', synonyms: Array.isArray(w.synonyms) ? w.synonyms : [], found: true })
        renderBuilder()
      }
    })

    // Tab: Topic
    const topicBtn = content.querySelector('#csTopicGenBtn')
    if (topicBtn) topicBtn.onclick = async () => {
      const prompt = (content.querySelector('#csTopicInp')?.value || draftName || '').trim()
      if (!prompt) return showToast('Enter a topic prompt first')
      busyMsg = 'topic'; draftWarn = ''; renderBuilder()
      const res = await DB.generateVocabSet?.(prompt, 8)
      busyMsg = ''
      if (res?.ok && Array.isArray(res.words) && res.words.length) {
        if (!draftName.trim() && res.title) draftName = res.title
        const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
        const fresh = res.words.filter(w => !existing.has(w.word.toLowerCase())).map(w => ({
          word: w.word, pos: w.pos || 'word', pron: '', def: w.def || '', quote: w.quote || '', synonyms: w.synonyms || [], found: true
        }))
        draftWords = [...draftWords, ...fresh]
        showToast(`Added ${fresh.length} words`)
      } else {
        const fallback = await BOOKS.generateTopicWords(prompt, 8)
        if (fallback.length) {
          const existing = new Set(draftWords.map(w => w.word.toLowerCase()))
          const fresh = fallback.filter(g => !existing.has(g.word.toLowerCase())).map(g => ({ ...g, quote: '' }))
          draftWords = [...draftWords, ...fresh]
          showToast(`Added ${fresh.length} dictionary words`)
        } else {
          draftWarn = res?.error || `Could not generate words for "${prompt}".`
        }
      }
      renderBuilder()
    }
  }

  renderBuilder()
  sheet.style.transform = ''
  bd.classList.add('open')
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

