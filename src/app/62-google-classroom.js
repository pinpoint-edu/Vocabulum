/* ---------- Google Classroom API Integration (All 14 Non-Sensitive Scope Features) ---------- */
async function ensureGcToken() {
  const token = DB?.getGoogleToken?.()
  if (token) return token
  showToast('Connecting to Google Classroom...')
  const res = await DB?.connectGoogleClassroom?.()
  if (res?.error) showToast(res.error)
  return null
}

async function openGoogleClassroomImportModal() {
  if (!GC || !DB) return
  const token = await ensureGcToken()
  if (!token) return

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
    <div class="app-pos" style="padding:18px 0;text-align:center">Loading your Google Classroom courses...</div>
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
  if (res.error) { showToast(res.error); closeSheet(); return }

  state.gcTeacherVerified = Boolean(res.verified)
  saveState()

  const courses = res.courses || []
  const archivedIds = new Set((res.archivedCourses || []).map(c => c.id))
  const staleArchived = getTeacherClasses().filter(c => c.gcCourseId && archivedIds.has(c.gcCourseId) && !c.archived)
  const existingGcIds = new Set(getTeacherClasses().map(c => c.gcCourseId).filter(Boolean))
  const selectedIds = new Set(courses.map(c => c.id))

  const renderCourses = () => {
    const allSelected = courses.length > 0 && selectedIds.size === courses.length
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow" style="color:var(--green)">${res.verified ? 'Google Classroom · Connected' : 'Google Classroom'}</div>
          <div class="serif" style="font-size:23px;margin-top:2px">Import Courses</div>
        </div>
        <button class="sheet-icon-btn" id="gcCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      ${staleArchived.length ? `
        <div class="app-card" style="padding:10px 12px;background:var(--paper-2);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div class="app-pos" style="font-size:12.5px"><b>${staleArchived.length}</b> linked class${staleArchived.length === 1 ? ' was' : 'es were'} archived in Google Classroom.</div>
          <button type="button" class="chip-btn" id="gcArchiveStaleBtn">${ms('archive', 'ms-xs')} Archive</button>
        </div>
      ` : ''}
      ${courses.length ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div class="app-pos" style="font-size:12.5px">Syncs rosters and co-teachers automatically.</div>
          <button type="button" class="chip-btn" id="gcToggleAllBtn">${allSelected ? 'Clear All' : 'Select All'}</button>
        </div>
        <div class="app-list" style="max-height:270px;overflow-y:auto;gap:8px">
          ${courses.map(c => {
            const on = selectedIds.has(c.id)
            const imported = existingGcIds.has(c.id)
            return `
              <button class="app-item" data-gc-pick="${c.id}" style="text-align:left;padding:11px 13px;border-radius:14px;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'};background:${on ? 'var(--red-soft)' : 'var(--card)'}">
                <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span class="w" style="font-size:15px">${escapeHtml(c.name)}</span>
                    ${imported ? '<span class="app-pill" style="font-size:10px;padding:2px 6px">Linked</span>' : ''}
                  </div>
                  <div class="s" style="font-size:12px">${escapeHtml([c.section, c.room].filter(Boolean).join(' · ') || 'Active Course')}${c.enrollmentCode ? ` · <span class="mono">${escapeHtml(c.enrollmentCode)}</span>` : ''}</div>
                </div>
                <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
              </button>
            `
          }).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="app-btn" id="gcNewCourseBtn" style="flex:none;padding:10px 14px">${ms('add', 'ms-sm')} New Course</button>
          <button class="app-btn p" id="gcImportNowBtn" style="flex:1" ${!selectedIds.size ? 'disabled' : ''}>${ms('download', 'ms-sm')} Import ${selectedIds.size} Course${selectedIds.size === 1 ? '' : 's'}</button>
        </div>
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px;padding:16px">
          <div class="serif" style="font-size:18px">No active Google Classroom courses</div>
          <div class="app-pos">Create a course right from Vocabulum or refresh after creating one in Google Classroom.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="app-btn p" id="gcNewCourseBtn" style="flex:1">${ms('add', 'ms-sm')} Create Course</button>
            <button class="app-btn" id="gcRetryBtn" style="flex:none;padding:10px 16px">Refresh</button>
          </div>
        </div>
      `}
    `
    content.querySelector('#gcCloseBtn').onclick = closeSheet
    const togAll = content.querySelector('#gcToggleAllBtn')
    if (togAll) togAll.onclick = () => {
      if (allSelected) selectedIds.clear()
      else courses.forEach(c => selectedIds.add(c.id))
      renderCourses()
    }
    const newCBtn = content.querySelector('#gcNewCourseBtn')
    if (newCBtn) newCBtn.onclick = () => {
      try { localStorage.setItem('vocabulum_draft_add_class', JSON.stringify({ step: 0, draft: { name: '', subject: 'English / ELA', isOther: false, customSubject: '', icon: '', iconQ: '', period: '', room: '', color: 'terracotta', linkedIds: [], createInGc: true } })) } catch {}
      closeSheet()
      openAddClassWizard()
    }
    const archBtn = content.querySelector('#gcArchiveStaleBtn')
    if (archBtn) archBtn.onclick = () => {
      const archSet = new Set(staleArchived.map(c => c.id))
      state.teacherClasses = getTeacherClasses().filter(c => !archSet.has(c.id))
      saveState(); closeSheet(); renderAll()
      showToast(`Archived ${staleArchived.length} finished class${staleArchived.length === 1 ? '' : 'es'}`)
    }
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
      impBtn.textContent = 'Importing classes, rosters & co-teachers...'
      const picked = courses.filter(c => selectedIds.has(c.id))
      const curList = [...getTeacherClasses()]
      let totalStudents = 0
      let totalCoTeachers = 0

      for (const course of picked) {
        const [rosterRes, teachersRes] = await Promise.all([
          GC.fetchCourseRoster(token, course.id),
          GC.fetchCourseTeachers(token, course.id)
        ])
        const roster = rosterRes.ok ? rosterRes.students : []
        const coTeachers = teachersRes.ok ? teachersRes.teachers : []
        totalStudents += roster.length
        totalCoTeachers += Math.max(0, coTeachers.length - 1)
        const existingIdx = curList.findIndex(x => x.gcCourseId === course.id)
        if (existingIdx >= 0) {
          curList[existingIdx] = {
            ...curList[existingIdx],
            name: course.name,
            period: course.section || curList[existingIdx].period || '',
            room: course.room || curList[existingIdx].room || '',
            roster,
            gcCoTeachers: coTeachers,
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
            gcCoTeachers: coTeachers,
            gcSyncedAt: Date.now()
          })
        }
      }
      state.teacherClasses = curList
      saveState()
      syncPublishedTeacherClasses(curList.filter(c => picked.some(p => p.id === c.gcCourseId)))
      closeSheet()
      renderAll()
      showToast(`Imported ${picked.length} class${picked.length === 1 ? '' : 'es'} (${totalStudents} students${totalCoTeachers ? `, ${totalCoTeachers} co-teachers` : ''})`)
    }
  }
  renderCourses()
}

async function resyncGoogleClassroomRoster(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return
  const token = await ensureGcToken()
  if (!token) return
  showToast(`Syncing roster for ${cls.name}...`)
  const [res, tRes] = await Promise.all([
    GC.fetchCourseRoster(token, cls.gcCourseId),
    GC.fetchCourseTeachers(token, cls.gcCourseId)
  ])
  if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
  if (res.error) { showToast(res.error); return }
  const incoming = Array.isArray(res.students) ? res.students : []
  if (!Array.isArray(cls.roster)) cls.roster = []
  const teacherName = cls.teacherName || getDisplayName() || 'Teacher'
  let added = 0
  for (const s of incoming) {
    const uid = String(s.userId || '')
    const exists = cls.roster.some(r => uid && String(r.userId || '') === uid)
    if (!exists) {
      cls.roster.push({
        ...s,
        source: 'google_classroom',
        status: 'synced',
        teacherName,
        invitedAt: Date.now(),
        removed: false
      })
      added++
    }
  }
  if (tRes.ok) cls.gcCoTeachers = tRes.teachers
  cls.gcSyncedAt = Date.now()
  saveState()
  syncPublishedTeacherClasses([cls])
  renderAll()
  const activeCount = cls.roster.filter(r => !r.removed).length
  showToast(added ? `Added ${added} student${added === 1 ? '' : 's'} (${activeCount} total)` : `Roster up to date (${activeCount} students)`)
}

// 1, 2, 3, 4, 7, 8, 11. Assign / Draft / Schedule / Differentiate / Cross-Post / Update / Delete
async function openGcAssignModal(classId, item = null, kind = 'set', preselectedStudentIds = []) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return showToast('Link this class to Google Classroom first')
  const token = await ensureGcToken()
  if (!token) return

  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  const otherGcClasses = getTeacherClasses().filter(c => c.gcCourseId && c.id !== cls.id)
  const roster = (cls.roster || []).filter(r => !r.removed && r.userId)
  const existingCwId = item?.gcCourseWorkId || ''
  const defaultTitle = item
    ? `Vocabulum: ${item.name || item.title || 'Vocabulary Set'}`
    : `Vocabulum: ${cls.name} Review`
  const wordPreview = (item?.words || []).slice(0, 8).map(w => w.word).filter(Boolean).join(', ')
  const defaultDesc = wordPreview
    ? `Study these words in Vocabulum and complete Recall: ${wordPreview}`
    : `Study your assigned vocabulary in Vocabulum and complete the Recall quiz.`

  let pubMode = 'PUBLISHED' // 'PUBLISHED' | 'DRAFT' | 'SCHEDULED'
  let targetAll = !preselectedStudentIds.length
  const pickedStudents = new Set(preselectedStudentIds.map(String))
  const pickedExtraCourses = new Set()

  const renderModal = () => {
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">Google Classroom</div>
          <div class="serif" style="font-size:22px;line-height:1.15">${existingCwId ? 'Manage Assignment' : 'Assign to Classroom'}</div>
        </div>
        <button type="button" class="sheet-icon-btn" id="gcaClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <input class="app-input" id="gcaTitle" placeholder="Assignment title" value="${escapeHtml(defaultTitle)}">
        <textarea class="app-input" id="gcaDesc" rows="2" placeholder="Instructions">${escapeHtml(defaultDesc)}</textarea>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div class="app-pos" style="font-size:11.5px;margin-bottom:4px">Points</div>
            <input class="app-input" id="gcaPoints" type="number" min="1" max="1000" value="${Number(item?.gcMaxPoints || 100)}">
          </div>
          <div>
            <div class="app-pos" style="font-size:11.5px;margin-bottom:4px">Due Date</div>
            <input class="app-input" id="gcaDue" type="date" value="${escapeHtml(item?.dueDate || '')}">
          </div>
        </div>
        ${!existingCwId ? `
          <div>
            <div class="app-pos" style="font-size:11.5px;margin-bottom:4px">Status</div>
            <div class="app-seg">
              <button type="button" class="${pubMode === 'PUBLISHED' ? 'on' : ''}" data-gca-mode="PUBLISHED">Publish Now</button>
              <button type="button" class="${pubMode === 'DRAFT' ? 'on' : ''}" data-gca-mode="DRAFT">Save Draft</button>
              <button type="button" class="${pubMode === 'SCHEDULED' ? 'on' : ''}" data-gca-mode="SCHEDULED">Schedule</button>
            </div>
          </div>
          ${pubMode === 'SCHEDULED' ? `
            <div>
              <div class="app-pos" style="font-size:11.5px;margin-bottom:4px">Publish At</div>
              <input class="app-input" id="gcaSched" type="datetime-local">
            </div>
          ` : ''}
          ${roster.length ? `
            <div>
              <div class="app-pos" style="font-size:11.5px;margin-bottom:4px">Students</div>
              <div class="app-seg">
                <button type="button" class="${targetAll ? 'on' : ''}" data-gca-targ="all">All Students (${roster.length})</button>
                <button type="button" class="${!targetAll ? 'on' : ''}" data-gca-targ="pick">Specific Students (${pickedStudents.size})</button>
              </div>
              ${!targetAll ? `
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;max-height:110px;overflow-y:auto">
                  ${roster.map(s => `
                    <button type="button" class="chip-btn ${pickedStudents.has(String(s.userId)) ? 'on' : ''}" data-gca-stu="${escapeHtml(s.userId)}">${escapeHtml(s.name || 'Student')}</button>
                  `).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}
          ${otherGcClasses.length ? `
            <div>
              <div class="app-pos" style="font-size:11.5px;margin-bottom:4px">Also Post To (Cross-Post)</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${otherGcClasses.map(c => `
                  <button type="button" class="chip-btn ${pickedExtraCourses.has(c.gcCourseId) ? 'on' : ''}" data-gca-xpost="${escapeHtml(c.gcCourseId)}">${escapeHtml(c.name)}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          <button type="button" class="app-btn p" id="gcaPostBtn" style="width:100%">${ms('publish', 'ms-sm')} ${pubMode === 'DRAFT' ? 'Save Draft' : (pubMode === 'SCHEDULED' ? 'Schedule Assignment' : 'Post to Classroom')}</button>
        ` : `
          <div style="display:flex;gap:8px">
            <button type="button" class="app-btn p" id="gcaUpdateBtn" style="flex:1">${ms('sync', 'ms-sm')} Update Assignment</button>
            <button type="button" class="app-btn" id="gcaDeleteBtn" style="flex:none;color:var(--red)">${ms('delete', 'ms-sm')} Delete</button>
          </div>
        `}
      </div>
    `
    content.querySelector('#gcaClose').onclick = closeSheet
    content.querySelectorAll('[data-gca-mode]').forEach(b => {
      b.onclick = () => { pubMode = b.dataset.gcaMode; renderModal() }
    })
    content.querySelectorAll('[data-gca-targ]').forEach(b => {
      b.onclick = () => { targetAll = b.dataset.gcaTarg === 'all'; renderModal() }
    })
    content.querySelectorAll('[data-gca-stu]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.gcaStu
        if (pickedStudents.has(id)) pickedStudents.delete(id)
        else pickedStudents.add(id)
        renderModal()
      }
    })
    content.querySelectorAll('[data-gca-xpost]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.gcaXpost
        if (pickedExtraCourses.has(id)) pickedExtraCourses.delete(id)
        else pickedExtraCourses.add(id)
        renderModal()
      }
    })

    const postBtn = content.querySelector('#gcaPostBtn')
    if (postBtn) postBtn.onclick = async () => {
      const title = (content.querySelector('#gcaTitle')?.value || '').trim() || defaultTitle
      const description = (content.querySelector('#gcaDesc')?.value || '').trim()
      const maxPoints = Number(content.querySelector('#gcaPoints')?.value || 100)
      const dueDate = content.querySelector('#gcaDue')?.value || ''
      const scheduledTime = pubMode === 'SCHEDULED' ? (content.querySelector('#gcaSched')?.value || '') : ''
      if (pubMode === 'SCHEDULED' && !scheduledTime) return showToast('Pick a schedule date & time')
      const studentIds = !targetAll ? [...pickedStudents] : []
      if (!targetAll && !studentIds.length) return showToast('Pick at least one student')

      postBtn.disabled = true; postBtn.textContent = 'Posting...'
      const courseIds = [cls.gcCourseId, ...pickedExtraCourses]
      const opts = {
        title,
        description,
        maxPoints,
        dueDate,
        state: pubMode === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
        scheduledTime,
        studentIds: courseIds.length === 1 ? studentIds : [],
        linkUrl: 'https://v.demopendium.org/app/classes'
      }
      const res = courseIds.length > 1
        ? await GC.postMultiClassAssignment(token, courseIds, opts)
        : await GC.postAssignment(token, cls.gcCourseId, opts)
      if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res.ok) { postBtn.disabled = false; postBtn.textContent = 'Post to Classroom'; return showToast(res.error || 'Failed to post') }

      const primaryCw = courseIds.length > 1 ? res.results?.[0]?.courseWork : res.courseWork
      if (item && primaryCw?.id) {
        item.gcCourseWorkId = primaryCw.id
        item.gcMaxPoints = maxPoints
        item.gcLink = primaryCw.alternateLink || ''
        saveState()
        syncPublishedTeacherClasses([cls])
      }
      closeSheet(); renderAll()
      showToast(courseIds.length > 1 ? `Posted to ${res.posted} Google Classroom courses` : 'Posted to Google Classroom')
    }

    const updBtn = content.querySelector('#gcaUpdateBtn')
    if (updBtn) updBtn.onclick = async () => {
      updBtn.disabled = true; updBtn.textContent = 'Updating...'
      const res = await GC.updateAssignment(token, cls.gcCourseId, existingCwId, {
        title: (content.querySelector('#gcaTitle')?.value || '').trim(),
        description: (content.querySelector('#gcaDesc')?.value || '').trim(),
        maxPoints: Number(content.querySelector('#gcaPoints')?.value || 100),
        dueDate: content.querySelector('#gcaDue')?.value || ''
      })
      if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res.ok) { updBtn.disabled = false; updBtn.textContent = 'Update Assignment'; return showToast(res.error || 'Update failed') }
      if (item) {
        item.gcMaxPoints = Number(content.querySelector('#gcaPoints')?.value || 100)
        item.dueDate = content.querySelector('#gcaDue')?.value || item.dueDate
        saveState()
      }
      closeSheet(); renderAll(); showToast('Updated Google Classroom assignment')
    }

    const delBtn = content.querySelector('#gcaDeleteBtn')
    if (delBtn) delBtn.onclick = async () => {
      delBtn.disabled = true; delBtn.textContent = 'Deleting...'
      const res = await GC.deleteAssignment(token, cls.gcCourseId, existingCwId)
      if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res.ok) { delBtn.disabled = false; delBtn.textContent = 'Delete'; return showToast(res.error || 'Delete failed') }
      if (item) { delete item.gcCourseWorkId; delete item.gcLink; saveState() }
      closeSheet(); renderAll(); showToast('Deleted assignment from Google Classroom')
    }
  }
  sheet.style.transform = ''
  bd.classList.add('open')
  renderModal()
}

// 10. Daily 1-Word Bell Ringer Question (Short Answer or Multiple Choice)
async function openGcBellRingerModal(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return showToast('Link this class to Google Classroom first')
  const token = await ensureGcToken()
  if (!token) return
  const words = (state.customWords || []).filter(w => w.classId === cls.id)
  if (!words.length) return showToast('Add at least one word to this class first')

  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  let pickedIdx = 0
  let qType = 'MULTIPLE_CHOICE_QUESTION'

  const renderBR = () => {
    const w = words[pickedIdx] || words[0]
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">Google Classroom</div>
          <div class="serif" style="font-size:22px">Post Warmup Question</div>
        </div>
        <button type="button" class="sheet-icon-btn" id="brClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <select class="app-input" id="brWordSel">
          ${words.map((x, i) => `<option value="${i}" ${i === pickedIdx ? 'selected' : ''}>${escapeHtml(x.word)}${x.pos ? ` (${escapeHtml(x.pos)})` : ''}</option>`).join('')}
        </select>
        <div class="app-seg">
          <button type="button" class="${qType === 'MULTIPLE_CHOICE_QUESTION' ? 'on' : ''}" data-br-type="MULTIPLE_CHOICE_QUESTION">Multiple Choice</button>
          <button type="button" class="${qType === 'SHORT_ANSWER_QUESTION' ? 'on' : ''}" data-br-type="SHORT_ANSWER_QUESTION">Short Answer</button>
        </div>
        <div class="app-pos" style="font-size:12.5px">Question: <b>${qType === 'MULTIPLE_CHOICE_QUESTION' ? `What does "${escapeHtml(w.word)}" mean?` : `Use "${escapeHtml(w.word)}" in your own sentence.`}</b></div>
        <button type="button" class="app-btn p" id="brPostBtn" style="width:100%">${ms('publish', 'ms-sm')} Post Question</button>
      </div>
    `
    content.querySelector('#brClose').onclick = closeSheet
    content.querySelector('#brWordSel').onchange = e => { pickedIdx = Number(e.target.value || 0); renderBR() }
    content.querySelectorAll('[data-br-type]').forEach(b => { b.onclick = () => { qType = b.dataset.brType; renderBR() } })
    content.querySelector('#brPostBtn').onclick = async e => {
      const btn = e.currentTarget
      btn.disabled = true; btn.textContent = 'Posting...'
      const others = words.filter((_, i) => i !== pickedIdx).map(x => x.def).filter(Boolean).slice(0, 3)
      const fallbackDistractors = [
        'Moving slowly without making a sound',
        'Happening only once every several years',
        'Made of heavy stone or metal'
      ]
      while (others.length < 3) others.push(fallbackDistractors[others.length])
      const choices = [w.def || 'Primary definition', ...others].sort(() => Math.random() - 0.5)
      const res = await GC.postAssignment(token, cls.gcCourseId, {
        title: qType === 'MULTIPLE_CHOICE_QUESTION' ? `Warmup: What does "${w.word}" mean?` : `Warmup: Use "${w.word}" in a sentence`,
        description: w.quote ? `Context: "${w.quote}"` : `Part of speech: ${w.pos || 'word'}`,
        maxPoints: 10,
        workType: qType,
        choices
      })
      if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res.ok) { btn.disabled = false; btn.textContent = 'Post Question'; return showToast(res.error || 'Failed to post') }
      closeSheet(); showToast(`Posted warmup for "${w.word}"`)
    }
  }
  sheet.style.transform = ''
  bd.classList.add('open')
  renderBR()
}

// 5, 6, 9. Grade Passback (Draft or Final + Return) & Submission Status Sync
async function openGcGradesModal(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls?.gcCourseId) return showToast('Link this class to Google Classroom first')
  const token = await ensureGcToken()
  if (!token) return

  const linkedItems = [
    ...(state.customSets || []).filter(s => s.classId === cls.id && s.gcCourseWorkId).map(s => ({ id: s.gcCourseWorkId, label: s.name, maxPoints: s.gcMaxPoints || 100 })),
    ...getAssignedBooks().filter(b => (b.classId === cls.id || b.subject === cls.name) && b.gcCourseWorkId).map(b => ({ id: b.gcCourseWorkId, label: b.title, maxPoints: b.gcMaxPoints || 100 }))
  ]
  if (!linkedItems.length) return showToast('Assign a Set or Book to Google Classroom first')

  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  let selIdx = 0
  let statusMap = {}
  let statusLoaded = false

  const renderGrades = () => {
    const cur = linkedItems[selIdx] || linkedItems[0]
    const roster = (cls.roster || []).filter(r => !r.removed && r.userId)
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">Google Classroom</div>
          <div class="serif" style="font-size:22px">Grades &amp; Submissions</div>
        </div>
        <button type="button" class="sheet-icon-btn" id="gcgClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <select class="app-input" id="gcgItemSel">
          ${linkedItems.map((x, i) => `<option value="${i}" ${i === selIdx ? 'selected' : ''}>${escapeHtml(x.label)} (${x.maxPoints} pts)</option>`).join('')}
        </select>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="app-btn" id="gcgSyncSubBtn" style="flex:1">${ms('sync', 'ms-sm')} Sync Statuses</button>
          <button type="button" class="app-btn" id="gcgDraftBtn" style="flex:1">${ms('edit_note', 'ms-sm')} Push Draft Grades</button>
          <button type="button" class="app-btn p" id="gcgFinalBtn" style="flex:1">${ms('publish', 'ms-sm')} Publish &amp; Return</button>
        </div>
        ${statusLoaded ? `
          <div class="app-list" style="max-height:220px;overflow-y:auto">
            ${roster.map(s => {
              const st = statusMap[String(s.userId)]
              const lbl = !st ? 'Not Found' : (st.late ? 'Late' : (st.state === 'TURNED_IN' ? 'Turned In' : (st.state === 'RETURNED' ? 'Returned' : 'Missing')))
              return `
                <div class="about-row" style="font-size:13px">
                  <span><b>${escapeHtml(s.name || 'Student')}</b></span>
                  <span class="app-pill ${lbl === 'Turned In' || lbl === 'Returned' ? '' : 'red'}" style="font-size:11px">${lbl}${st?.assignedGrade != null ? ` · ${st.assignedGrade}/${cur.maxPoints}` : (st?.draftGrade != null ? ` · Draft ${st.draftGrade}` : '')}</span>
                </div>
              `
            }).join('')}
          </div>
        ` : `<div class="app-pos" style="font-size:12.5px">Click <b>Sync Statuses</b> to see Turned In / Late / Missing states, or push grades directly.</div>`}
      </div>
    `
    content.querySelector('#gcgClose').onclick = closeSheet
    content.querySelector('#gcgItemSel').onchange = e => { selIdx = Number(e.target.value || 0); statusLoaded = false; renderGrades() }
    content.querySelector('#gcgSyncSubBtn').onclick = async e => {
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Syncing...'
      const res = await GC.fetchSubmissionStatuses(token, cls.gcCourseId, cur.id)
      if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res.ok) { btn.disabled = false; btn.textContent = 'Sync Statuses'; return showToast(res.error || 'Sync failed') }
      statusMap = res.byUserId || {}
      statusLoaded = true
      renderGrades()
    }
    const push = async (mode, returnSubmissions) => {
      if (!roster.length) return showToast('Sync Roster first')
      const avgPct = tMasteryRows.length
        ? Math.round(tMasteryRows.reduce((a, r) => a + (r.masteryPct || 0), 0) / tMasteryRows.length)
        : 100
      const gradeMap = {}
      for (const s of roster) gradeMap[String(s.userId)] = avgPct
      showToast(mode === 'draft' ? 'Pushing draft grades...' : 'Publishing & returning grades...')
      const res = await GC.passbackGrades(token, cls.gcCourseId, cur.id, gradeMap, cur.maxPoints, { mode, returnSubmissions })
      if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res.ok) return showToast(res.error || 'Grade passback failed')
      showToast(mode === 'draft'
        ? `Saved ${res.updated} draft grade${res.updated === 1 ? '' : 's'}`
        : `Published ${res.updated} & returned ${res.returned} grade${res.returned === 1 ? '' : 's'}`)
      const stRes = await GC.fetchSubmissionStatuses(token, cls.gcCourseId, cur.id)
      if (stRes.ok) { statusMap = stRes.byUserId || {}; statusLoaded = true; renderGrades() }
    }
    content.querySelector('#gcgDraftBtn').onclick = () => push('draft', false)
    content.querySelector('#gcgFinalBtn').onclick = () => push('final', true)
  }
  sheet.style.transform = ''
  bd.classList.add('open')
  renderGrades()
}

// 12. Student Auto-Join Matching Google Classroom Courses
async function syncStudentGoogleClassroom() {
  if (!GC || !DB) return
  const token = await ensureGcToken()
  if (!token) return
  showToast('Checking your Google Classroom courses...')
  const res = await GC.fetchStudentCourses(token)
  if (res.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
  if (!res.ok) return showToast(res.error || 'Could not load Google Classroom courses')
  const courses = res.courses || []
  if (!courses.length) return showToast('No active Google Classroom classes found')
  let joined = 0
  for (const c of courses) {
    if (!c.enrollmentCode) continue
    const already = getStudentClasses().some(sc => String(sc.joinCode || '').toUpperCase() === String(c.enrollmentCode).toUpperCase())
    if (already) continue
    const jRes = await DB.joinClassByCode?.(c.enrollmentCode, state.profile)
    if (jRes?.ok) joined++
  }
  if (joined) {
    await refreshClassesFromRemote?.()
    showToast(`Auto-joined ${joined} Google Classroom class${joined === 1 ? '' : 'es'}`)
  } else {
    showToast('All matching Google Classroom classes are already joined')
  }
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
  return openGcGradesModal(classId)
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
