async function joinClassFromInviteCode(rawCode) {
  if (state.role === 'teacher') {
    showToast("Teachers can't join classes as students")
    return false
  }
  const code = String(rawCode || '').trim().toUpperCase()
  if (!code || code.length < 4 || !DB?.joinClassByCode) return false
  const alreadyByCode = (state.joinedClasses || []).find(x => String(x.code || '').trim().toUpperCase() === code)
  if (alreadyByCode) {
    showToast(`You're already in ${alreadyByCode.name || 'this class'}`)
    return false
  }
  const { cls, error } = await DB.joinClassByCode(code)
  if (error || !cls) { showToast(error || `Class ${code} not found`); return false }
  if ((state.joinedClassIds || []).includes(cls.id) || (state.joinedClasses || []).some(x => x.id === cls.id)) {
    showToast(`You're already in ${cls.name || 'this class'}`)
    return false
  }
  const incomingBooks = (Array.isArray(cls.books_json) ? cls.books_json : []).map(b => ({ ...b, remoteClassId: cls.id }))
  const incomingWords = (Array.isArray(cls.custom_words_json) ? cls.custom_words_json : []).map(w => ({ ...w, remoteClassId: cls.id }))
  const incomingSets = (Array.isArray(cls.sets_json) ? cls.sets_json : []).map(s => ({ ...s, remoteClassId: cls.id, shared: true }))
  const incomingRoster = (Array.isArray(cls.roster_json) ? cls.roster_json : []).filter(r => r && !r.removed)
  const existingIds = new Set(getAssignedBooks().map(b => b.id))
  const merged = [...incomingBooks.filter(b => !existingIds.has(b.id)), ...getAssignedBooks()]
  state.assignedBooks = merged
  if (incomingWords.length) {
    const wIds = new Set(state.customWords.map(w => w.id))
    state.customWords = [...incomingWords.filter(w => !wIds.has(w.id)), ...state.customWords]
  }
  if (incomingSets.length) {
    const otherSets = (state.customSets || []).filter(s => s.remoteClassId !== cls.id)
    state.customSets = [...incomingSets, ...otherSets]
  }
  if (!Array.isArray(state.joinedClassIds)) state.joinedClassIds = []
  if (!state.joinedClassIds.includes(cls.id)) state.joinedClassIds = [...state.joinedClassIds, cls.id]
  state.joinedClasses = [...(state.joinedClasses || []).filter(x => x.id !== cls.id), {
    id: cls.id, name: cls.name, code: cls.join_code || code,
    color: cls.color || 'terracotta',
    teacherName: cls.teacher_name || incomingBooks[0]?.teacherName || 'Teacher',
    period: cls.period || incomingBooks[0]?.period || '',
    room: cls.room || incomingBooks[0]?.room || '',
    roster: incomingRoster,
    units: Array.isArray(cls.units_json) ? cls.units_json : []
  }]
  if (cls.school && !state.profile.school) state.profile.school = cls.school
  state.schoolConnected = true
  state.tab = 'curriculum'
  openStudentClassId = cls.id
  if (merged[0]) state.activeBookId = merged[0].id
  saveState()
  startRealtimeClassSync()
  renderAll()
  showToast(`Joined ${cls.name}!`)
  return true
}

function getStudentClasses() {
  const books = getAssignedBooks()
  const joined = Array.isArray(state.joinedClasses) ? state.joinedClasses : []
  const map = new Map()
  const nameToId = new Map()

  for (const jc of joined) {
    const id = jc.id || jc.code || jc.name
    map.set(id, {
      id,
      name: jc.name || jc.code || 'Class',
      code: jc.code || '',
      color: jc.color || 'terracotta',
      teacherName: jc.teacherName || 'Teacher',
      period: jc.period || '',
      room: jc.room || '',
      subject: jc.subject || '',
      roster: Array.isArray(jc.roster) ? jc.roster.filter(r => r && !r.removed) : [],
      units: Array.isArray(jc.units) ? jc.units : [],
      sets: [],
      books: [],
      recentWords: []
    })
    if (jc.name) nameToId.set(String(jc.name).trim().toLowerCase(), id)
  }

  const resolveKey = (remoteId, localId, subjectName) => {
    if (remoteId && map.has(remoteId)) return remoteId
    if (localId && map.has(localId)) return localId
    const norm = String(subjectName || '').trim().toLowerCase()
    if (norm && nameToId.has(norm)) return nameToId.get(norm)
    return remoteId || localId || norm.replace(/[^a-z0-9]+/g, '-') || 'class'
  }

  for (const b of books) {
    const key = resolveKey(b.remoteClassId, b.classId, b.subject)
    if (!map.has(key)) {
      const tCls = getTeacherClasses().find(c => c.id === b.classId || c.name === b.subject)
      map.set(key, {
        id: key,
        name: tCls?.name || b.subject || 'Class',
        code: tCls?.joinCode || '',
        color: tCls?.color || 'terracotta',
        teacherName: b.teacherName || tCls?.teacherName || (state.profile.school ? schoolAbbrev(state.profile.school) + ' Teacher' : 'Class Teacher'),
        period: b.period || tCls?.period || '',
        room: b.room || tCls?.room || '',
        subject: b.classSubject || tCls?.subject || '',
        roster: Array.isArray(tCls?.roster) ? tCls.roster.filter(r => r && !r.removed) : [],
        units: Array.isArray(tCls?.units) ? tCls.units : [],
        sets: [],
        books: [],
        recentWords: []
      })
      if (b.subject) nameToId.set(String(b.subject).trim().toLowerCase(), key)
    }
    const cls = map.get(key)
    cls.books.push(b)
    for (const w of (b.words || [])) cls.recentWords.push(w)
  }

  for (const s of (state.customSets || [])) {
    if (!s.shared) continue
    const key = resolveKey(s.remoteClassId, s.classId, '')
    if (key && map.has(key)) {
      const cls = map.get(key)
      cls.sets.push(s)
      for (const w of (s.words || [])) cls.recentWords.unshift(w)
    }
  }

  for (const w of (state.customWords || [])) {
    const key = resolveKey(w.remoteClassId, w.classId, w.source)
    if (map.has(key)) map.get(key).recentWords.unshift(w)
  }

  for (const cls of map.values()) {
    cls.sets.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    const seenW = new Set()
    cls.recentWords = cls.recentWords.filter(w => {
      if (!w || seenW.has(w.id)) return false
      seenW.add(w.id)
      return true
    })
  }

  return [...map.values()]
}

function exportMasteryCsv(rows, label = 'vocabulum-mastery') {
  const list = Array.isArray(rows) ? rows : []
  if (!list.length) { showToast('No mastery data to export yet'); return }
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header = ['Word', 'Students', 'Attempts', 'Correct', 'Mastery %', 'Missed %'].join(',')
  const body = list.map(r => [esc(r.word), r.students, r.attempts, r.correct, `${r.masteryPct}%`, `${r.missPct}%`].join(',')).join('\n')
  const blob = new Blob([header + '\n' + body], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${getLocalDateKey()}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  showToast('Exported gradebook CSV')
}

function shouldHighlightWordInQuotes(wordObj) {
  if (!wordObj) return true
  const cid = wordObj.classId || wordObj.remoteClassId || ''
  if (cid) {
    const tCls = getTeacherClasses().find(c => c.id === cid)
    if (tCls && tCls.highlightWordsInQuotes === false) return false
    const sCls = (state.joinedClasses || []).find(c => c.id === cid)
    if (sCls && sCls.highlightWordsInQuotes === false) return false
  }
  return true
}

function highlightQuoteWord(text, wordOrObj) {
  const raw = String(text || '')
  if (!raw) return ''
  const wordObj = (wordOrObj && typeof wordOrObj === 'object') ? wordOrObj : null
  const target = String(wordObj ? (wordObj.word || '') : (wordOrObj || '')).trim()
  if (!target || (wordObj && !shouldHighlightWordInQuotes(wordObj))) return escapeHtml(raw)
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const stem = target.length >= 6 && /[ey]$/i.test(target) ? target.slice(0, -1) : target
  const pat = stem.toLowerCase() !== target.toLowerCase()
    ? `\\b(?:${esc(target)}[a-z]*|${esc(stem)}[a-z]+)\\b`
    : `\\b${esc(target)}[a-z]*\\b`
  try {
    const re = new RegExp(pat, 'gi')
    let out = ''
    let last = 0
    let m
    while ((m = re.exec(raw)) !== null) {
      out += escapeHtml(raw.slice(last, m.index))
      out += `<mark class="q-word-hl">${escapeHtml(m[0])}</mark>`
      last = m.index + m[0].length
    }
    return out + escapeHtml(raw.slice(last))
  } catch {
    return escapeHtml(raw)
  }
}

function buildBookQuoteAttributionHtml(w) {
  if (!w) return ''
  const cover = w.bookCover || getCoverForWord(w) || ''
  const assignedBk = getAssignedBooks().find(b =>
    (b.words || []).some(x => x && x.id === w.id) ||
    (w.source && b.title && b.title.toLowerCase() === String(w.source).toLowerCase())
  )
  const isFromBook = w.quoteFromBook === true || Boolean(assignedBk) || Boolean(cover && w.source && w.chapter && w.chapter !== 'Custom' && w.chapter !== 'Set')
  if (!isFromBook || w.quoteFromBook === false) return ''
  const title = w.bookTitle || assignedBk?.title || w.source || ''
  if (!title) return ''
  const locBits = []
  if (w.loc && w.loc.toLowerCase() !== title.toLowerCase()) locBits.push(w.loc)
  else if (w.chapter && w.chapter !== 'Custom' && w.chapter !== 'Set') locBits.push(w.chapter)
  if (w.pageNum && !locBits.join(' ').includes(`p. ${w.pageNum}`)) locBits.push(`p. ${w.pageNum}`)
  const attrClsId = assignedBk?.classId || w.classId || ''
  const attrCls = [...getStudentClasses(), ...getTeacherClasses()].find(c => c.id === attrClsId)
  const coverSrc = cover || assignedBk?.cover || BOOKS.generateGenericBookCover(title, assignedBk?.author || '', attrCls?.color || '')
  return `
    <div class="quote-book-attr">
      ${coverSrc ? `<img src="${escapeHtml(coverSrc)}" alt="">` : ''}
      <div class="quote-book-attr-meta">
        <span class="quote-book-attr-title">${escapeHtml(title)}</span>
        ${locBits.length ? `<span class="quote-book-attr-loc">${escapeHtml(locBits.join(' · '))}</span>` : ''}
      </div>
    </div>
  `
}

function getWordById(id) {
  return getAllWords().find(w => w.id === id) || getFeedWords()[0]
}

function getEffectiveClass() {
  const books = getAssignedBooks()
  if (!state.schoolConnected || !books.length) return state.activeClass === 'all' ? 'all' : 'ind'
  if (state.activeClass === 'all' || state.activeClass === 'ind') return state.activeClass
  const classes = getCurriculumClasses()
  return classes[state.activeClass] ? state.activeClass : 'all'
}

function getFeedWords() {
  const cls = getEffectiveClass()
  const books = getAssignedBooks()
  let base
  if (cls === 'all') {
    const buckets = [getIndependentWords()]
    if (state.schoolConnected && books.length) {
      for (const b of books) {
        if (b.words?.length) buckets.unshift(b.words)
      }
      if (state.customWords.length) buckets.unshift(state.customWords)
    }
    const out = []
    const seen = new Set()
    const maxLen = Math.max(...buckets.map(b => b.length))
    for (let i = 0; i < maxLen; i++) {
      for (const b of buckets) {
        const w = b[i]
        if (w && !seen.has(w.id)) { seen.add(w.id); out.push(w) }
      }
    }
    base = out
  } else if (cls === 'ind') {
    base = getIndependentWords()
  } else {
    const classes = getCurriculumClasses()
    const cObj = classes[cls]
    const cWords = []
    if (cObj) {
      for (const bid of cObj.bookIds) {
        const b = books.find(x => x.id === bid)
        if (b?.words?.length) cWords.push(...b.words)
      }
    }
    base = [...state.customWords, ...cWords].slice(0, 4)
    if (!base.length) base = getIndependentWords()
  }

  if (!base.length || feedShift === 0) return base
  const shift = ((feedShift % base.length) + base.length) % base.length
  return [...base.slice(shift), ...base.slice(0, shift)]
}

function getClassMeta(cls) {
  if (cls === 'all') return { label: 'All', cover: null }
  if (cls === 'ind') return { label: 'Independent', cover: null }
  const classes = getCurriculumClasses()
  const cObj = classes[cls]
  if (cObj) {
    const b = getAssignedBooks().find(x => x.id === cObj.bookIds[0])
    return { label: cObj.label, cover: b?.cover || null }
  }
  return { label: 'Independent', cover: null }
}

function getCoverForWord(w) {
  if (!w) return null
  for (const b of getAssignedBooks()) {
    if ((b.words || []).some(x => x.id === w.id) || (w.source && w.source.toLowerCase().includes(b.title.toLowerCase()))) {
      return b.cover || null
    }
  }
  return null
}

function getCollectionName(w) {
  if (!w) return 'Saved'
  for (const s of (state.customSets || [])) {
    if ((s.words || []).some(x => x.id === w.id)) return s.name
  }
  for (const b of getAssignedBooks()) {
    if ((b.words || []).some(x => x.id === w.id)) return b.title
  }
  for (const tr of Object.values(INDEPENDENT_TRACKS)) {
    if (tr.words.some(x => x.id === w.id)) return tr.label
  }
  return w.source || 'Saved'
}

function getWordMeta(id) {
  return (WORD_META && WORD_META[id]) || { pron: '', root: '' }
}

function getWordRoots(w) {
  const txt = String(w?.word || '').trim()
  if (!txt || !Array.isArray(COMMON_ROOTS)) return []
  const hits = []
  for (const r of COMMON_ROOTS) {
    if (r.match.test(txt)) hits.push(r)
    if (hits.length >= 2) break
  }
  return hits
}

function getRelatedWordsByRoot(w, limit = 5) {
  const roots = getWordRoots(w)
  if (!roots.length) return []
  const keys = new Set(roots.map(r => r.key))
  const out = []
  const seen = new Set([w.id])
  for (const cand of getAllWords()) {
    if (!cand || seen.has(cand.id)) continue
    const cRoots = getWordRoots(cand)
    if (cRoots.some(r => keys.has(r.key))) {
      seen.add(cand.id)
      out.push(cand)
      if (out.length >= limit) break
    }
  }
  return out
}

function openLevelCalibrationModal(onComplete) {
  window.VOCABULUM_MODALS?.openLevelCalibrationModal?.(onComplete)
}

async function findAvailableUsername(first, last) {
  for (let i = 0; i < 5; i++) {
    const cand = generateUsername(first, last)
    const avail = await DB.isUsernameAvailable(cand)
    if (avail) return cand
  }
  return generateUsername(first, last)
}

function printVocabQuiz(defaultTitle, words) {
  window.VOCABULUM_MODALS?.printVocabQuiz?.(defaultTitle, words)
}

function addClassUnit(classId, rawName) {
  const name = String(rawName || '').trim()
  if (!name) { showToast('Enter a unit or group name'); return null }
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return null
  if (!Array.isArray(cls.units)) cls.units = []
  const unit = { id: 'unit-' + Date.now(), name, active: true }
  cls.units.push(unit)
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast(`Added group "${name}"`)
  return unit
}

function toggleClassUnitActive(classId, unitId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.units)) return
  const u = cls.units.find(x => x.id === unitId)
  if (!u) return
  u.active = !u.active
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast(u.active ? `"${u.name}" is now visible to students` : `"${u.name}" hidden from students`)
}

function deleteClassUnit(classId, unitId, deleteItems = false) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.units)) return
  const unitObj = cls.units.find(x => x.id === unitId)
  const unitName = unitObj?.name || 'group'
  cls.units = cls.units.filter(x => x.id !== unitId)
  const matchesGroup = item =>
    (item.classId === classId || item.remoteClassId === classId) &&
    (unitId === 'unit-general' ? (!item.unitId || item.unitId === 'unit-general') : item.unitId === unitId)

  if (deleteItems) {
    if (Array.isArray(state.assignedBooks)) {
      state.assignedBooks = state.assignedBooks.filter(b => !matchesGroup(b))
    }
    if (Array.isArray(state.customSets)) {
      state.customSets = state.customSets.filter(s => !(s.shared && matchesGroup(s)))
    }
  } else {
    for (const b of getAssignedBooks()) { if (matchesGroup(b)) b.unitId = '' }
    for (const s of (state.customSets || [])) { if (s.shared && matchesGroup(s)) s.unitId = '' }
  }
  saveState()
  if (DB?.getUser?.()) DB.pushUserState?.(state)
  syncPublishedTeacherClasses([cls])
  renderAll()
  showToast(deleteItems ? `Deleted "${unitName}" and its items` : `Moved items to All & removed "${unitName}"`)
}

function openDeleteUnitModal(classId, unitId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls || !Array.isArray(cls.units)) return
  const unitObj = cls.units.find(x => x.id === unitId)
  if (!unitObj) return
  const matchesGroup = item =>
    (item.classId === classId || item.remoteClassId === classId) &&
    (unitId === 'unit-general' ? (!item.unitId || item.unitId === 'unit-general') : item.unitId === unitId)
  const bookCnt = getAssignedBooks().filter(matchesGroup).length
  const setCnt = (state.customSets || []).filter(s => s.shared && matchesGroup(s)).length
  const totalCnt = bookCnt + setCnt

  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow" style="color:var(--danger,var(--red))">DELETE GROUP</div>
        <div class="serif" style="font-size:23px;line-height:1.15">Remove "${escapeHtml(unitObj.name)}"?</div>
      </div>
      <button class="sheet-icon-btn" id="duCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="app-pos" style="font-size:13.5px;line-height:1.5;color:var(--ink)">
      ${totalCnt > 0
        ? `Deleting this group will permanently delete the <b>${totalCnt} ${totalCnt === 1 ? 'item' : 'items'}</b> inside it (${setCnt} ${setCnt === 1 ? 'set' : 'sets'}, ${bookCnt} ${bookCnt === 1 ? 'book' : 'books'}).`
        : 'This group has no sets or books inside it.'}
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px">
      ${totalCnt > 0 ? `
        <button type="button" class="app-btn p" id="duMoveDelBtn" style="width:100%">${ms('drive_file_move', 'ms-sm')} Move to All &amp; Delete</button>
        <button type="button" class="app-btn" id="duDelAllBtn" style="width:100%;color:var(--danger,var(--red));border-color:var(--danger,var(--red))">${ms('delete_forever', 'ms-sm')} Delete All (${totalCnt})</button>
      ` : `
        <button type="button" class="app-btn p" id="duDelAllBtn" style="width:100%;background:var(--danger,var(--red));border-color:var(--danger,var(--red))">${ms('delete', 'ms-sm')} Delete Group</button>
      `}
      <button type="button" class="app-btn" id="duCancelBtn" style="width:100%">Cancel</button>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#duCloseBtn').onclick = closeSheet
  content.querySelector('#duCancelBtn').onclick = closeSheet
  const mvBtn = content.querySelector('#duMoveDelBtn')
  if (mvBtn) mvBtn.onclick = () => { closeSheet(); deleteClassUnit(classId, unitId, false) }
  content.querySelector('#duDelAllBtn').onclick = () => { closeSheet(); deleteClassUnit(classId, unitId, true) }
}

function transferUnitItems(classId, fromUnitId, targetUnitId) {
  if (!classId || fromUnitId === targetUnitId) return
  let moved = 0
  const matchesFrom = item =>
    (item.classId === classId || item.remoteClassId === classId) &&
    (fromUnitId === 'unit-general' ? (!item.unitId || item.unitId === 'unit-general') : item.unitId === fromUnitId)

  for (const b of getAssignedBooks()) {
    if (matchesFrom(b)) {
      b.unitId = targetUnitId || ''
      moved++
    }
  }
  for (const s of (state.customSets || [])) {
    if (s.shared && matchesFrom(s)) {
      s.unitId = targetUnitId || ''
      moved++
    }
  }
  saveState()
  if (DB?.getUser?.()) DB.pushUserState?.(state)
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (cls) syncPublishedTeacherClasses([cls])
  renderAll()
  const fromName = cls?.units?.find(u => u.id === fromUnitId)?.name || 'group'
  const targetName = targetUnitId ? (cls?.units?.find(u => u.id === targetUnitId)?.name || 'group') : 'All'
  showToast(moved ? `Transferred ${moved} item${moved === 1 ? '' : 's'} from ${fromName} to ${targetName}` : `No items in ${fromName} to transfer`)
}

function transferGeneralToUnit(classId, targetUnitId) {
  transferUnitItems(classId, 'unit-general', targetUnitId)
}

async function refreshTeacherRosters(specificClassId = '') {
  if (!DB?.getUser?.() || !DB?.fetchClassRoster) return
  const list = specificClassId
    ? getTeacherClasses().filter(c => c.id === specificClassId)
    : getTeacherClasses()
  let changed = false
  for (const cls of list) {
    const remoteId = DB.getRemoteClassId ? DB.getRemoteClassId(cls.id) : cls.id
    const joined = await DB.fetchClassRoster(remoteId)
    if (!joined.length) continue
    if (!Array.isArray(cls.roster)) cls.roster = []
    for (const st of joined) {
      const idx = cls.roster.findIndex(r =>
        (st.email && String(r.email || '').toLowerCase() === st.email) ||
        (st.userId && String(r.userId || '') === String(st.userId))
      )
      if (idx >= 0) {
        if (!cls.roster[idx].removed) {
          cls.roster[idx] = {
            ...cls.roster[idx],
            userId: st.userId || cls.roster[idx].userId,
            name: st.name || cls.roster[idx].name,
            email: st.email || cls.roster[idx].email,
            username: st.username || cls.roster[idx].username || '',
            avatar: st.avatar || cls.roster[idx].avatar || '',
            status: 'joined'
          }
          changed = true
        }
      } else {
        cls.roster.push({ ...st, status: 'joined' })
        changed = true
      }
    }
  }
  if (changed) {
    saveState()
    renderAll()
  }
}

function assignItemUnit(type, itemId, unitId, classId) {
  if (type === 'book') {
    const b = getAssignedBooks().find(x => x.id === itemId)
    if (b) b.unitId = unitId || ''
  } else if (type === 'set') {
    const s = (state.customSets || []).find(x => x.id === itemId)
    if (s) s.unitId = unitId || ''
  }
  saveState()
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (cls) syncPublishedTeacherClasses([cls])
  renderAll()
}

function getUpcomingClassAssignments() {
  const classes = getStudentClasses()
  if (!classes.length) return []
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const out = []
  for (const cls of classes) {
    const items = [
      ...(cls.sets || []).map(s => ({ title: s.name || 'Study Set', dueDate: s.dueDate, words: s.words || [] })),
      ...(cls.books || []).map(b => ({ title: b.title || 'Assigned Book', dueDate: b.dueDate, words: b.words || [] }))
    ]
    for (const it of items) {
      if (!it.dueDate) continue
      const parsed = new Date(`${String(it.dueDate).slice(0, 10)}T00:00:00`)
      if (Number.isNaN(parsed.getTime())) continue
      const diffDays = Math.round((parsed.getTime() - todayStart) / 86400000)
      if (diffDays < -2 || diffDays > 7) continue
      const wordIds = (it.words || []).map(w => w.id).filter(Boolean)
      if (!wordIds.length) continue
      const remaining = wordIds.filter(id => !(state.recalledIds || []).includes(id)).length
      if (remaining === 0) continue
      const dueLabel = diffDays < 0 ? 'Overdue' : (diffDays === 0 ? 'Due Today' : (diffDays === 1 ? 'Due Tomorrow' : `Due in ${diffDays}d`))
      out.push({
        title: it.title,
        className: cls.name || 'Class',
        dueDate: it.dueDate,
        diffDays,
        dueLabel,
        overdue: diffDays < 0,
        remaining,
        wordIds
      })
    }
  }
  return out.sort((a, b) => a.diffDays - b.diffDays)
}

let seenInviteToastIds = new Set()

function openClassInviteModal(invite) {
  if (!invite) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div class="app-eyebrow set-label">${ms('mail', 'ms-xs')} CLASS INVITATION</div>
      <button class="sheet-icon-btn" id="invCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="serif" style="font-size:26px;line-height:1.15">${escapeHtml(invite.name || 'Class')}</div>
    <div class="app-pos" style="line-height:1.5">
      <b>${escapeHtml(invite.teacherName || 'Your teacher')}</b> invited you to join <b>${escapeHtml(invite.name || 'this class')}</b>${invite.school ? ` at ${escapeHtml(invite.school)}` : ''}. Accept to sync assigned books, study sets, and class words.
    </div>
    <div class="app-btns" style="margin-top:4px">
      <button class="app-btn" id="invDeclineBtn" type="button">Decline</button>
      <button class="app-btn p" id="invAcceptBtn" type="button">${ms('check', 'ms-sm')} Join</button>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')
  content.querySelector('#invCloseBtn').onclick = closeSheet
  content.querySelector('#invDeclineBtn').onclick = () => { closeSheet(); declineClassInvite(invite.id) }
  content.querySelector('#invAcceptBtn').onclick = async () => {
    const btn = content.querySelector('#invAcceptBtn')
    if (btn) { btn.disabled = true; btn.textContent = 'Joining...' }
    closeSheet()
    await acceptClassInvite(invite.id)
  }
}

async function acceptClassInvite(inviteId) {
  if (state.role === 'teacher') {
    showToast("Teachers can't join classes as students")
    return false
  }
  const inv = (state.pendingInvites || []).find(i => i.id === inviteId)
  if (!inv) return false
  state.pendingInvites = (state.pendingInvites || []).filter(i => i.id !== inviteId)
  if (!Array.isArray(state.declinedInviteIds)) state.declinedInviteIds = []
  if (!state.declinedInviteIds.includes(inviteId)) state.declinedInviteIds.push(inviteId)
  if (!state.handledInvites || typeof state.handledInvites !== 'object') state.handledInvites = {}
  state.handledInvites[inviteId] = Date.now()
  saveState()
  if (inv.code) {
    return await joinClassFromInviteCode(inv.code)
  }
  renderAll()
  return false
}

function declineClassInvite(inviteId) {
  state.pendingInvites = (state.pendingInvites || []).filter(i => i.id !== inviteId)
  if (!Array.isArray(state.declinedInviteIds)) state.declinedInviteIds = []
  if (!state.declinedInviteIds.includes(inviteId)) state.declinedInviteIds.push(inviteId)
  if (!state.handledInvites || typeof state.handledInvites !== 'object') state.handledInvites = {}
  state.handledInvites[inviteId] = Date.now()
  saveState()
  renderAll()
  showToast('Class invitation declined')
}

function applyStudentSyncPayload(res, { notifyNew = false, focusInviteId = '' } = {}) {
  if (!res || !Array.isArray(res.activeClasses)) return false
  const syncedRows = res.activeClasses
  const prevInviteIds = new Set((state.pendingInvites || []).map(i => i.id))
  const nextInvites = Array.isArray(res.pendingInvites) ? res.pendingInvites : []
  const validIds = new Set(syncedRows.map(r => r.id))
  state.joinedClassIds = [...validIds]
  state.joinedClasses = syncedRows.map(r => ({
    id: r.id, name: r.name, code: r.join_code || '',
    color: r.color || 'terracotta',
    teacherName: (Array.isArray(r.books_json) && r.books_json[0]?.teacherName) || 'Teacher',
    period: (Array.isArray(r.books_json) && r.books_json[0]?.period) || '',
    room: (Array.isArray(r.books_json) && r.books_json[0]?.room) || '',
    subject: (Array.isArray(r.books_json) && r.books_json[0]?.subject) || '',
    icon: (Array.isArray(r.books_json) && r.books_json[0]?.classIcon) || '',
    roster: (Array.isArray(r.roster_json) ? r.roster_json : []).filter(x => x && !x.removed),
    units: Array.isArray(r.units_json) ? r.units_json : [],
    highlightWordsInQuotes: !(Array.isArray(r.books_json) && r.books_json[0]?.highlightWordsInQuotes === false)
  }))
  const localOnlyBooks = getAssignedBooks().filter(b => !b.remoteClassId)
  const remoteBooks = syncedRows.flatMap(r => (Array.isArray(r.books_json) ? r.books_json : []).map(b => ({ ...b, remoteClassId: r.id })))
  state.assignedBooks = dedupeBooksArray([...remoteBooks, ...localOnlyBooks])
  const localOnlyWords = state.customWords.filter(w => !w.remoteClassId)
  const remoteWords = syncedRows.flatMap(r => (Array.isArray(r.custom_words_json) ? r.custom_words_json : []).map(w => ({ ...w, remoteClassId: r.id })))
  state.customWords = [...remoteWords, ...localOnlyWords]
  const localOnlySets = (state.customSets || []).filter(s => !s.remoteClassId)
  const remoteSets = syncedRows.flatMap(r => (Array.isArray(r.sets_json) ? r.sets_json : []).map(s => ({ ...s, remoteClassId: r.id, shared: true })))
  state.customSets = [...remoteSets, ...localOnlySets]
  state.pendingInvites = nextInvites
  if (syncedRows.length) state.schoolConnected = true
  saveState()
  renderAll()

  const targetInv = focusInviteId ? nextInvites.find(i => i.id === focusInviteId) : null
  if (targetInv) {
    seenInviteToastIds.add(targetInv.id)
    openClassInviteModal(targetInv)
    return true
  }
  const freshInv = nextInvites.find(i => !seenInviteToastIds.has(i.id) && (notifyNew || !prevInviteIds.has(i.id)))
  if (freshInv) {
    seenInviteToastIds.add(freshInv.id)
    const isDesk = document.body.classList.contains('desktop-mode')
    const sheetOpen = document.getElementById('sheetBackdrop')?.classList.contains('open')
    if (!isDesk && !sheetOpen) {
      openClassInviteModal(freshInv)
    } else {
      showToast(`Invited to join "${freshInv.name}" - open Classes to accept`)
      if (!sheetOpen) openClassInviteModal(freshInv)
    }
  }
  return true
}

async function checkPendingInvitesLive() {
  if (document.hidden || state.role === 'teacher') return
  const user = DB?.getUser?.()
  if (!user?.email) return
  try {
    const res = await DB.syncStudentRemoteClasses(state.joinedClassIds || [], user.email, state.declinedInviteIds || [], state.handledInvites || {})
    if (!res) return
    // Drop any joined class that was deleted, whose teacher deleted their account, or that removed this student
    if (Array.isArray(res.activeClasses)) {
      const validIds = new Set(res.activeClasses.map(r => r.id))
      const dropped = (state.joinedClassIds || []).filter(id => !validIds.has(id))
      if (dropped.length) {
        const dropSet = new Set(dropped)
        state.joinedClassIds = [...validIds]
        state.joinedClasses = (state.joinedClasses || []).filter(c => !dropSet.has(c.id))
        state.assignedBooks = getAssignedBooks().filter(b => !dropSet.has(b.remoteClassId))
        state.customWords = state.customWords.filter(w => !dropSet.has(w.remoteClassId))
        state.customSets = (state.customSets || []).filter(s => !dropSet.has(s.remoteClassId))
        if (dropSet.has(openStudentClassId)) openStudentClassId = null
        saveState()
        renderAll()
      }
    }
    if (!Array.isArray(res.pendingInvites)) return
    const fresh = res.pendingInvites.find(i => !seenInviteToastIds.has(i.id) && !(state.pendingInvites || []).some(p => p.id === i.id))
    if (fresh) {
      state.pendingInvites = res.pendingInvites
      seenInviteToastIds.add(fresh.id)
      saveState()
      renderAll()
      const isDesk = document.body.classList.contains('desktop-mode')
      const sheetOpen = document.getElementById('sheetBackdrop')?.classList.contains('open')
      if (!isDesk && !sheetOpen) {
        openClassInviteModal(fresh)
      } else {
        showToast(`Class invite: "${fresh.name}" from ${fresh.teacherName || 'your teacher'}`)
      }
    }
  } catch {}
}

async function refreshClassesFromRemote() {
  const user = DB?.getUser?.()
  if (!user) { showToast('Sign in to sync classes'); return false }
  showToast('Refreshing classes...')
  try {
    if (state.role === 'teacher') {
      syncPublishedTeacherClasses(getTeacherClasses())
      await refreshTeacherRosters()
      await refreshTeacherMastery()
      showToast('Classes & roster synced')
      return true
    }
    const res = await DB.syncStudentRemoteClasses(state.joinedClassIds || [], user.email, state.declinedInviteIds || [], state.handledInvites || {})
    if (res && applyStudentSyncPayload(res, { notifyNew: true })) {
      showToast(res.pendingInvites.length ? `Classes refreshed (${res.pendingInvites.length} pending invite${res.pendingInvites.length === 1 ? '' : 's'})` : 'Classes refreshed')
      return true
    }
  } catch {}
  showToast('Could not refresh classes')
  return false
}

function isSaved(id) {
  return state.savedIds.includes(id)
}

function toggleSave(id) {
  if (isSaved(id)) {
    state.savedIds = state.savedIds.filter(x => x !== id)
    showToast('Removed from Saved')
  } else {
    state.savedIds = [id, ...state.savedIds]
    showToast('Saved')
  }
  saveState()
  renderAll()
}

function getDisplayName() {
  const full = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ').trim()
  return full || 'Your Name'
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

function schoolAbbrev(name) {
  const skip = new Set(['of', 'the', 'and', 'at', 'in', 'for', 'a', 'an'])
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'SCHOOL'
  if (parts.length === 1) return parts[0].slice(0, 4).toUpperCase()
  const initials = parts.filter(w => !skip.has(w.toLowerCase())).map(w => w[0].toUpperCase()).join('')
  return (initials || parts[0].slice(0, 3).toUpperCase()).slice(0, 6)
}

function showToast(msg) {
  const el = document.getElementById('toast')
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400)
}

// Audio engine extracted to audio.js

function extractWordsFromPassage(text) {
  const stop = new Set(['the','and','that','with','from','this','have','were','they','their','there','about','which','would','could','should','where','when','what','into','through','before','after','because','while','being','those','these','under','over','between','without','within','against','during','people','really','little','around','always','never','something','nothing','everything','another','still','every'])
  const raw = (text.match(/\b[A-Za-z]{7,}\b/g) || [])
  const seen = new Set()
  const picked = []
  for (const token of raw) {
    const lower = token.toLowerCase()
    if (stop.has(lower) || seen.has(lower)) continue
    seen.add(lower)
    picked.push(token[0].toUpperCase() + lower.slice(1))
    if (picked.length >= 4) break
  }
  return picked
}

function parseReminderMinutes(timeStr) {
  const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!m) return 8 * 60
  let h = parseInt(m[1], 10) % 12
  if (m[3].toUpperCase() === 'PM') h += 12
  return h * 60 + parseInt(m[2], 10)
}

function getScheduledSlotLabel(slotIndex) {
  const rawTimes = state.reminders.filter(r => r.enabled).map(r => r.time)
  if (!rawTimes.length) return ''
  const slots = rawTimes
    .map(t => ({ t, mins: parseReminderMinutes(t) }))
    .sort((a, b) => a.mins - b.mins)

  const now = new Date()
  const nowMins = now.getHours() * 60 + now.getMinutes()
  // Build chronological upcoming schedule starting from the next upcoming slot today
  const upcoming = []
  for (let day = 0; upcoming.length <= Math.min(slotIndex, 20); day++) {
    for (const s of slots) {
      if (day === 0 && s.mins <= nowMins) continue
      upcoming.push({ day, timeStr: s.t })
    }
  }
  const pick = upcoming[Math.min(Math.max(0, slotIndex), upcoming.length - 1)]
  if (!pick) return 'Today'
  if (pick.day === 0) return `Today · ${pick.timeStr}`
  if (pick.day === 1) return `Tomorrow · ${pick.timeStr}`
  const d = new Date(now)
  d.setDate(now.getDate() + pick.day)
  const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  return `${dayLabel} · ${pick.timeStr}`
}

function getCurriculumClasses() {
  const map = {}
  for (const b of getAssignedBooks()) {
    const label = (b.subject || 'Class').trim()
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'class'
    if (!map[id]) map[id] = { id, label, bookIds: [] }
    map[id].bookIds.push(b.id)
  }
  return map
}

function formatTime(h, m, ap) {
  return `${h}:${String(m).padStart(2, '0')} ${ap}`
}

function describeReminderRule(r) {
  if (r?.wordId) {
    const w = getWordById(r.wordId)
    return `Word: ${w?.word || r.wordLabel || 'Custom Word'}`
  }
  const topics = Array.isArray(r.topics) ? r.topics : ['all']
  if (topics.includes('all')) return 'All your topics'
  const labels = topics.map(t => {
    if (t === 'school') return getActiveBook()?.title || 'Class Books'
    return (INTEREST_OPTIONS.find(o => o.id === t) || {}).label || t
  })
  if (labels.length <= 2) return labels.join(', ')
  return `${labels[0]}, ${labels[1]} +${labels.length - 2}`
}

