/* ---------- Google Classroom API Integration (District Plan) ---------- */
async function openGoogleClassroomImportModal() {
  if (!GC || !DB) return
  const token = DB.getGoogleToken?.()
  if (!token) {
    showToast('Connecting to Google Classroom…')
    const res = await DB.connectGoogleClassroom()
    if (res?.error) showToast(res.error)
    return
  }

  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Google Classroom</div>
      <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="app-pos" style="padding:18px 0;text-align:center">Loading your active Google Classroom courses…</div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')
  content.querySelector('#gcCloseBtn').onclick = closeSheet

  const res = await GC.fetchTeacherCourses(token)
  if (res.needsAuth) {
    DB.clearGoogleToken?.()
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="serif" style="font-size:22px">Connect Google Classroom</div>
        <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="app-pos" style="line-height:1.45">${escapeHtml(res.error || 'Grant Google Classroom permissions to import classes and student rosters.')}</div>
      <button class="app-btn p" id="gcReconnectBtn" style="width:100%">${ms('download', 'ms-sm')} Connect Google Classroom</button>
    `
    content.querySelector('#gcCloseBtn').onclick = closeSheet
    content.querySelector('#gcReconnectBtn').onclick = () => DB.connectGoogleClassroom()
    return
  }
  if (res.error) {
    showToast(res.error)
    closeSheet()
    return
  }

  // Automatic Teacher Verification!
  state.gcTeacherVerified = Boolean(res.verified)
  saveState()

  const courses = res.courses || []
  const existingGcIds = new Set(getTeacherClasses().map(c => c.gcCourseId).filter(Boolean))
  const selectedIds = new Set(courses.map(c => c.id))

  const renderCourses = () => {
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow" style="color:var(--green)">${res.verified ? 'VERIFIED TEACHER · GOOGLE CLASSROOM' : 'GOOGLE CLASSROOM'}</div>
          <div class="serif" style="font-size:22px;margin-top:2px">Import Classes</div>
        </div>
        <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      ${courses.length ? `
        <div class="app-pos">Select courses to import with their student rosters into Vocabulum.</div>
        <div class="app-list" style="max-height:280px;overflow-y:auto">
          ${courses.map(c => {
            const on = selectedIds.has(c.id)
            const imported = existingGcIds.has(c.id)
            return `
              <button class="app-item" data-gc-pick="${c.id}" style="text-align:left;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'}">
                <div style="min-width:0">
                  <div class="w" style="font-size:15.5px">${escapeHtml(c.name)} ${imported ? '<span class="app-pill" style="font-size:10px;padding:2px 6px">Imported</span>' : ''}</div>
                  <div class="s">${escapeHtml([c.section, c.room, c.enrollmentCode ? `Code ${c.enrollmentCode}` : ''].filter(Boolean).join(' · ') || 'Active Course')}</div>
                </div>
                <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
              </button>
            `
          }).join('')}
        </div>
        <button class="app-btn p" id="gcImportNowBtn" style="width:100%" ${!selectedIds.size ? 'disabled' : ''}>${ms('download', 'ms-sm')} Import ${selectedIds.size} Class${selectedIds.size === 1 ? '' : 'es'} &amp; Rosters</button>
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="serif" style="font-size:18px">No active teacher courses found</div>
          <div class="app-pos">Create a class at <b>classroom.google.com</b> with this Google account, then click Refresh below.</div>
          <button class="app-btn p" id="gcRetryBtn" style="width:100%">Refresh Courses</button>
        </div>
      `}
    `
    content.querySelector('#gcCloseBtn').onclick = closeSheet
    const retry = content.querySelector('#gcRetryBtn')
    if (retry) retry.onclick = openGoogleClassroomImportModal
    content.querySelectorAll('[data-gc-pick]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.gcPick
        if (selectedIds.has(id)) selectedIds.delete(id)
        else selectedIds.add(id)
        renderCourses()
      }
    })
    const impBtn = content.querySelector('#gcImportNowBtn')
    if (impBtn) impBtn.onclick = async () => {
      impBtn.disabled = true
      impBtn.textContent = 'Importing classes & rosters…'
      const picked = courses.filter(c => selectedIds.has(c.id))
      const curList = [...getTeacherClasses()]
      let totalStudents = 0

      for (const course of picked) {
        const rosterRes = await GC.fetchCourseRoster(token, course.id)
        const roster = rosterRes.ok ? rosterRes.students : []
        totalStudents += roster.length
        const existingIdx = curList.findIndex(x => x.gcCourseId === course.id)
        if (existingIdx >= 0) {
          curList[existingIdx] = {
            ...curList[existingIdx],
            name: course.name,
            period: course.section || curList[existingIdx].period || '',
            room: course.room || curList[existingIdx].room || '',
            roster,
            gcSyncedAt: Date.now()
          }
        } else {
          curList.push({
            id: 'gc-' + course.id,
            gcCourseId: course.id,
            gcLink: course.alternateLink || '',
            name: course.name,
            period: course.section || '',
            room: course.room || '',
            subject: course.subject || 'English / ELA',
            teacherName: getDisplayName(),
            joinCode: (course.enrollmentCode || DB?.makeJoinCode() || 'CLS101').toUpperCase(),
            syncedWith: [],
            roster,
            gcSyncedAt: Date.now()
          })
        }
      }
      state.teacherClasses = curList
      saveState()
      syncPublishedTeacherClasses(curList.filter(c => picked.some(p => p.id === c.gcCourseId)))
      closeSheet()
      renderAll()
      showToast(`Imported ${picked.length} class${picked.length === 1 ? '' : 'es'} (${totalStudents} student${totalStudents === 1 ? '' : 's'})`)
    }
  }
  renderCourses()
}

async function resyncGoogleClassroomRoster(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return
  const token = DB?.getGoogleToken?.()
  if (!token) {
    showToast('Reconnect Google Classroom first')
    DB?.connectGoogleClassroom?.()
    return
  }
  showToast(`Syncing roster for ${cls.name}…`)
  const res = await GC.fetchCourseRoster(token, cls.gcCourseId)
  if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
  if (res.error) { showToast(res.error); return }
  const incoming = Array.isArray(res.students) ? res.students : []
  if (!Array.isArray(cls.roster)) cls.roster = []
  const teacherName = cls.teacherName || getDisplayName() || 'Teacher'
  let added = 0
  for (const s of incoming) {
    const email = String(s.email || '').trim().toLowerCase()
    const uid = String(s.userId || '')
    const exists = cls.roster.some(r =>
      (email && String(r.email || '').trim().toLowerCase() === email) ||
      (uid && String(r.userId || '') === uid)
    )
    if (!exists) {
      cls.roster.push({
        ...s,
        email,
        source: 'google_classroom',
        status: 'invited',
        teacherName,
        invitedAt: Date.now(),
        removed: false
      })
      added++
      if (email) {
        DB?.sendClassInvitePush?.({
          email,
          classId: DB.getRemoteClassId ? DB.getRemoteClassId(cls.id) : cls.id,
          className: cls.name,
          teacherName,
          joinCode: cls.joinCode || ''
        })
      }
    }
  }
  cls.gcSyncedAt = Date.now()
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  const activeCount = cls.roster.filter(r => !r.removed).length
  showToast(added ? `Added ${added} new student${added === 1 ? '' : 's'} (${activeCount} total)` : `Roster up to date (${activeCount} student${activeCount === 1 ? '' : 's'})`)
}

async function postBookToGoogleClassroom(cls, book) {
  if (!cls?.gcCourseId || !book) return null
  const token = DB?.getGoogleToken?.()
  if (!token) return null
  const wordList = (book.words || []).map(w => w.word).slice(0, 8).join(', ')
  const res = await GC.postAssignment(token, cls.gcCourseId, {
    title: `Vocabulum: ${book.title} (${book.chapters || 'Vocabulary'})`,
    description: `Study ${(book.words || []).length} assigned words (${wordList}) in Vocabulum and complete the Recall Quiz.`,
    maxPoints: 100,
    dueDate: book.dueDate || '',
    linkUrl: 'https://v.demopendium.org/app/classes'
  })
  if (res.ok && res.courseWork?.id) {
    book.gcCourseWorkId = res.courseWork.id
    book.gcLink = res.courseWork.alternateLink || ''
    saveState()
    return res.courseWork
  }
  return null
}

async function passbackClassGradesToGoogleClassroom(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return showToast('Class is not linked to Google Classroom')
  const token = DB?.getGoogleToken?.()
  if (!token) { DB?.connectGoogleClassroom?.(); return }
  const clsBooks = getAssignedBooks().filter(b => (b.classId === cls.id || b.subject === cls.name) && b.gcCourseWorkId)
  if (!clsBooks.length) return showToast('Post a book assignment to Google Classroom first')
  const latestBook = clsBooks[0]
  const roster = Array.isArray(cls.roster) ? cls.roster : []
  if (!roster.length) return showToast('Sync Roster first so student IDs are matched')

  // Compute gradebook score from class mastery rows (or 100% if mastered)
  const avgPct = tMasteryRows.length
    ? Math.round(tMasteryRows.reduce((a, r) => a + (r.masteryPct || 0), 0) / tMasteryRows.length)
    : 100
  const gradeMap = {}
  for (const stu of roster) {
    gradeMap[stu.userId] = avgPct
  }
  showToast('Sending grades to Google Classroom…')
  const res = await GC.passbackGrades(token, cls.gcCourseId, latestBook.gcCourseWorkId, gradeMap, 100)
  if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
  if (res.error) return showToast(res.error)
  showToast(`Passed back ${res.updated} grade${res.updated === 1 ? '' : 's'} to Google Classroom`)
}

function switchRoleWithReload(nextRole) {
  returnToSettings = false
  closeSheet()
  closeOverlay()
  const overlay = document.getElementById('roleReloadOverlay')
  const label = nextRole === 'teacher' ? 'Switching to Teacher UI...' : 'Switching to Student UI...'
  const iconId = APP_ICONS.some(i => i.id === state.appIcon) ? state.appIcon : 'mesa'
  overlay.innerHTML = `
    <img src="assets/logos/icon/${iconId}/vocabulum-${iconId}-512.png?v=153" alt="Vocabulum">
    <svg class="rr-spin" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="3.5" r="2.1" opacity="1"/>
      <circle cx="18" cy="6" r="2" opacity="0.86"/>
      <circle cx="20.5" cy="12" r="1.9" opacity="0.72"/>
      <circle cx="18" cy="18" r="1.8" opacity="0.58"/>
      <circle cx="12" cy="20.5" r="1.7" opacity="0.44"/>
      <circle cx="6" cy="18" r="1.6" opacity="0.32"/>
      <circle cx="3.5" cy="12" r="1.5" opacity="0.22"/>
      <circle cx="6" cy="6" r="1.4" opacity="0.14"/>
    </svg>
    <div class="rr-label">${label}</div>
  `
  overlay.classList.add('open')
  state.role = nextRole
  if (nextRole === 'teacher') teacherTab = 'classes'
  saveState()
  if (DB?.getUser?.()) DB.pushUserState(state).catch(() => {})
  setTimeout(() => {
    renderAll()
    setTimeout(() => overlay.classList.remove('open'), 260)
  }, 560)
}

