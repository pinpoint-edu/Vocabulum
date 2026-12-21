;(() => {
const BASE = 'https://classroom.googleapis.com/v1'

async function gcFetch(path, token, { method = 'GET', body = null } = {}) {
  if (!token) return { error: 'Connect Google Classroom first.', needsAuth: true }
  try {
    const opts = {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
    if (body) opts.body = JSON.stringify(body)
    const resp = await fetch(`${BASE}${path}`, opts)
    const json = await resp.json().catch(() => ({}))
    if (resp.status === 401 || resp.status === 403) {
      if (resp.status === 401) {
        try { sessionStorage.removeItem('vocabulum_google_token') } catch {}
      }
      return {
        error: json?.error?.message || 'Google Classroom session expired. Reconnect Google Classroom to continue.',
        needsAuth: true,
        status: resp.status
      }
    }
    if (!resp.ok) {
      return { error: json?.error?.message || `Google Classroom error (${resp.status})`, status: resp.status }
    }
    return { ok: true, data: json }
  } catch (e) {
    return { error: String(e?.message || 'Network error reaching Google Classroom') }
  }
}

const mapCourse = c => ({
  id: c.id,
  name: c.name || 'Untitled Class',
  section: c.section || '',
  room: c.room || '',
  subject: c.descriptionHeading || '',
  enrollmentCode: c.enrollmentCode || '',
  alternateLink: c.alternateLink || '',
  courseState: c.courseState || 'ACTIVE'
})

// 1 & 14. Teacher Verification + Active & Archived Courses
async function fetchTeacherCourses(token) {
  const [actRes, archRes] = await Promise.all([
    gcFetch('/courses?teacherId=me&courseStates=ACTIVE&pageSize=40', token),
    gcFetch('/courses?teacherId=me&courseStates=ARCHIVED&pageSize=40', token)
  ])
  if (actRes.error) return actRes
  const courses = (actRes.data?.courses || []).map(mapCourse)
  const archivedCourses = (archRes.ok ? (archRes.data?.courses || []) : []).map(mapCourse)
  return { ok: true, verified: courses.length > 0 || archivedCourses.length > 0, courses, archivedCourses }
}

// 12. Student Active Courses (for zero-code auto-join)
async function fetchStudentCourses(token) {
  const res = await gcFetch('/courses?studentId=me&courseStates=ACTIVE&pageSize=40', token)
  if (res.error) return res
  return { ok: true, courses: (res.data?.courses || []).map(mapCourse) }
}

// 13. Course Co-Teachers (courses.teachers)
async function fetchCourseTeachers(token, courseId) {
  const res = await gcFetch(`/courses/${encodeURIComponent(courseId)}/teachers?pageSize=30`, token)
  if (res.error) return res
  const teachers = (res.data?.teachers || []).map(t => ({
    userId: t.userId,
    name: t.profile?.name?.fullName || 'Teacher',
    photoUrl: t.profile?.photoUrl || ''
  }))
  return { ok: true, teachers }
}

// 2. Roster Import / Re-Sync
async function fetchCourseRoster(token, courseId) {
  const students = []
  let pageToken = ''
  for (let page = 0; page < 5; page++) {
    const qs = pageToken ? `?pageSize=100&pageToken=${encodeURIComponent(pageToken)}` : '?pageSize=100'
    const res = await gcFetch(`/courses/${encodeURIComponent(courseId)}/students${qs}`, token)
    if (res.error) return res
    for (const s of (res.data?.students || [])) {
      students.push({
        userId: s.userId,
        name: s.profile?.name?.fullName || 'Student',
        photoUrl: s.profile?.photoUrl || ''
      })
    }
    pageToken = res.data?.nextPageToken || ''
    if (!pageToken) break
  }
  return { ok: true, students }
}

// 1, 2, 3, 4, 10. Post Assignment / Draft / Scheduled / Differentiated / Bell Ringer Question
async function postAssignment(token, courseId, {
  title = 'Vocabulum Assignment',
  description = 'Study your assigned vocabulary words and complete the quiz in Vocabulum.',
  maxPoints = 100,
  dueDate = '',
  linkUrl = 'https://v.demopendium.org/app/classes',
  state = 'PUBLISHED',
  scheduledTime = '',
  studentIds = [],
  workType = 'ASSIGNMENT',
  choices = []
} = {}) {
  const payload = {
    title,
    description,
    workType,
    state: scheduledTime ? 'DRAFT' : (state === 'DRAFT' ? 'DRAFT' : 'PUBLISHED'),
    maxPoints: Number(maxPoints) || 100
  }
  if (workType === 'ASSIGNMENT' && linkUrl) {
    payload.materials = [{ link: { url: linkUrl, title: 'Open in Vocabulum' } }]
  }
  if (workType === 'MULTIPLE_CHOICE_QUESTION' && Array.isArray(choices) && choices.length >= 2) {
    payload.multipleChoiceQuestion = { choices: choices.slice(0, 6) }
  }
  if (scheduledTime) {
    const dt = new Date(scheduledTime)
    if (!Number.isNaN(dt.getTime())) payload.scheduledTime = dt.toISOString()
  }
  const m = String(dueDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) {
    payload.dueDate = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
    payload.dueTime = { hours: 23, minutes: 59 }
  }
  if (Array.isArray(studentIds) && studentIds.length) {
    payload.assigneeMode = 'INDIVIDUAL_STUDENTS'
    payload.individualStudentsOptions = { studentIds: studentIds.map(String) }
  }
  const res = await gcFetch(`/courses/${encodeURIComponent(courseId)}/courseWork`, token, {
    method: 'POST',
    body: payload
  })
  if (res.error) return res
  return { ok: true, courseWork: res.data }
}

// 11. Multi-Class Cross-Posting
async function postMultiClassAssignment(token, courseIds = [], opts = {}) {
  const results = []
  for (const cid of courseIds) {
    const res = await postAssignment(token, cid, opts)
    results.push({ courseId: cid, ...res })
  }
  return {
    ok: results.some(r => r.ok),
    posted: results.filter(r => r.ok).length,
    total: results.length,
    results
  }
}

// 7. Auto-Update Linked Assignment
async function updateAssignment(token, courseId, courseWorkId, { title, description, maxPoints, dueDate } = {}) {
  const body = {}
  const mask = []
  if (typeof title === 'string' && title.trim()) { body.title = title.trim(); mask.push('title') }
  if (typeof description === 'string') { body.description = description; mask.push('description') }
  if (typeof maxPoints === 'number' && !Number.isNaN(maxPoints)) { body.maxPoints = maxPoints; mask.push('maxPoints') }
  const m = String(dueDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) {
    body.dueDate = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
    body.dueTime = { hours: 23, minutes: 59 }
    mask.push('dueDate', 'dueTime')
  }
  if (!mask.length) return { ok: true, skipped: true }
  const res = await gcFetch(
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}?updateMask=${mask.join(',')}`,
    token,
    { method: 'PATCH', body }
  )
  if (res.error) return res
  return { ok: true, courseWork: res.data }
}

// 8. Auto-Delete Linked Assignment
async function deleteAssignment(token, courseId, courseWorkId) {
  const res = await gcFetch(
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}`,
    token,
    { method: 'DELETE' }
  )
  if (res.error) return res
  return { ok: true }
}

// 9. Submission Status Sync (TURNED_IN, RETURNED, LATE, MISSING)
async function fetchSubmissionStatuses(token, courseId, courseWorkId) {
  const listRes = await gcFetch(
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions?pageSize=100`,
    token
  )
  if (listRes.error) return listRes
  const byUserId = {}
  const list = listRes.data?.studentSubmissions || []
  for (const sub of list) {
    byUserId[sub.userId] = {
      id: sub.id,
      state: sub.state || 'CREATED',
      late: Boolean(sub.late),
      draftGrade: typeof sub.draftGrade === 'number' ? sub.draftGrade : null,
      assignedGrade: typeof sub.assignedGrade === 'number' ? sub.assignedGrade : null
    }
  }
  return { ok: true, byUserId, count: list.length }
}

// 5 & 6. Grade Passback (Draft Grades OR Final Assigned Grades + Optional Return)
async function passbackGrades(token, courseId, courseWorkId, gradeByUserId = {}, maxPoints = 100, { mode = 'final', returnSubmissions = false } = {}) {
  const listRes = await gcFetch(
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions?pageSize=100`,
    token
  )
  if (listRes.error) return listRes
  const subs = listRes.data?.studentSubmissions || []
  let updated = 0
  let returned = 0
  for (const sub of subs) {
    const pct = gradeByUserId[sub.userId]
    if (typeof pct !== 'number' || Number.isNaN(pct)) continue
    const score = Math.max(0, Math.min(maxPoints, Math.round((pct / 100) * maxPoints)))
    const isDraft = mode === 'draft'
    const mask = isDraft ? 'draftGrade' : 'draftGrade,assignedGrade'
    const body = isDraft ? { draftGrade: score } : { draftGrade: score, assignedGrade: score }
    const patchRes = await gcFetch(
      `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions/${encodeURIComponent(sub.id)}?updateMask=${mask}`,
      token,
      { method: 'PATCH', body }
    )
    if (patchRes.ok) {
      updated++
      if (!isDraft && returnSubmissions) {
        const retRes = await gcFetch(
          `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions/${encodeURIComponent(sub.id)}:return`,
          token,
          { method: 'POST', body: {} }
        )
        if (retRes.ok) returned++
      }
    }
  }
  return { ok: true, updated, returned, total: subs.length }
}

// 20. Create a Google Classroom Course from Vocabulum (requires classroom.courses)
async function createCourse(token, { name, section = '', room = '', descriptionHeading = '' } = {}) {
  const payload = {
    name: String(name || 'Untitled Class').trim(),
    ownerId: 'me',
    courseState: 'PROVISIONED'
  }
  if (section) payload.section = String(section).trim()
  if (room) payload.room = String(room).trim()
  if (descriptionHeading) payload.descriptionHeading = String(descriptionHeading).trim()
  const res = await gcFetch('/courses', token, { method: 'POST', body: payload })
  if (res.error) return res
  return { ok: true, course: mapCourse(res.data || {}) }
}

// 20b. Update an existing Google Classroom Course (requires classroom.courses)
async function updateCourse(token, courseId, { name, section, room, descriptionHeading } = {}) {
  const body = {}
  const mask = []
  if (typeof name === 'string' && name.trim()) { body.name = name.trim(); mask.push('name') }
  if (typeof section === 'string') { body.section = section.trim(); mask.push('section') }
  if (typeof room === 'string') { body.room = room.trim(); mask.push('room') }
  if (typeof descriptionHeading === 'string') { body.descriptionHeading = descriptionHeading.trim(); mask.push('descriptionHeading') }
  if (!mask.length) return { ok: true, skipped: true }
  const res = await gcFetch(`/courses/${encodeURIComponent(courseId)}?updateMask=${mask.join(',')}`, token, {
    method: 'PATCH',
    body
  })
  if (res.error) return res
  return { ok: true, course: mapCourse(res.data || {}) }
}

// 21a. Invite Student to Google Classroom Course (requires classroom.rosters)
async function inviteStudentToCourse(token, courseId, email) {
  const clean = String(email || '').trim().toLowerCase()
  if (!clean || !clean.includes('@')) return { error: 'Valid student email required' }
  const res = await gcFetch('/invitations', token, {
    method: 'POST',
    body: { courseId: String(courseId), userId: clean, role: 'STUDENT' }
  })
  if (res.error) return res
  return { ok: true, invitation: res.data }
}

// 21b. List Pending Invitations for a Course (requires classroom.rosters)
async function listCourseInvitations(token, courseId) {
  const res = await gcFetch(`/invitations?courseId=${encodeURIComponent(courseId)}&pageSize=100`, token)
  if (res.error) return res
  return { ok: true, invitations: res.data?.invitations || [] }
}

// 21c. Delete a Pending Student Invitation from Google Classroom (requires classroom.rosters)
async function deleteInvitation(token, invitationId) {
  const id = String(invitationId || '').trim()
  if (!id) return { error: 'Missing invitation id' }
  const res = await gcFetch(`/invitations/${encodeURIComponent(id)}`, token, { method: 'DELETE' })
  if (res.error) return res
  return { ok: true }
}

// 21d. Remove Enrolled Student from Google Classroom Course (requires classroom.rosters)
async function removeStudentFromCourse(token, courseId, userIdOrEmail) {
  const target = String(userIdOrEmail || '').trim()
  if (!target) return { error: 'Missing student identifier' }
  const res = await gcFetch(
    `/courses/${encodeURIComponent(courseId)}/students/${encodeURIComponent(target)}`,
    token,
    { method: 'DELETE' }
  )
  if (res.error) return res
  return { ok: true }
}

window.VOCABULUM_CLASSROOM = {
  fetchTeacherCourses,
  fetchStudentCourses,
  fetchCourseTeachers,
  fetchCourseRoster,
  createCourse,
  updateCourse,
  inviteStudentToCourse,
  listCourseInvitations,
  deleteInvitation,
  removeStudentFromCourse,
  postAssignment,
  postMultiClassAssignment,
  updateAssignment,
  deleteAssignment,
  fetchSubmissionStatuses,
  passbackGrades
}
})()
