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

// 1. Automatic Teacher Verification + Fetch Active Courses
async function fetchTeacherCourses(token) {
  const res = await gcFetch('/courses?teacherId=me&courseStates=ACTIVE&pageSize=40', token)
  if (res.error) return res
  const courses = (res.data?.courses || []).map(c => ({
    id: c.id,
    name: c.name || 'Untitled Class',
    section: c.section || '',
    room: c.room || '',
    subject: c.descriptionHeading || '',
    enrollmentCode: c.enrollmentCode || '',
    alternateLink: c.alternateLink || ''
  }))
  return { ok: true, verified: courses.length > 0, courses }
}

// 2. 1-Click Roster Import / Re-Sync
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
        email: (s.profile?.emailAddress || '').toLowerCase(),
        photoUrl: s.profile?.photoUrl || ''
      })
    }
    pageToken = res.data?.nextPageToken || ''
    if (!pageToken) break
  }
  return { ok: true, students }
}

// 3. Push Assignment Straight to Google Classroom Stream
async function postAssignment(token, courseId, { title, description, maxPoints = 100, dueDate = '', linkUrl = 'https://v.demopendium.org/app/classes' }) {
  const payload = {
    title: title || 'Vocabulum Reading Assignment',
    description: description || 'Study your assigned vocabulary words and complete the recall quiz in Vocabulum.',
    workType: 'ASSIGNMENT',
    state: 'PUBLISHED',
    maxPoints,
    materials: [
      { link: { url: linkUrl, title: 'Open in Vocabulum' } }
    ]
  }
  const m = String(dueDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) {
    payload.dueDate = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
    payload.dueTime = { hours: 23, minutes: 59 }
  }
  const res = await gcFetch(`/courses/${encodeURIComponent(courseId)}/courseWork`, token, {
    method: 'POST',
    body: payload
  })
  if (res.error) return res
  return { ok: true, courseWork: res.data }
}

// 4. Automatic Grade Passback to Google Classroom Gradebook
async function passbackGrades(token, courseId, courseWorkId, gradeByUserId = {}, maxPoints = 100) {
  const listRes = await gcFetch(
    `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions?pageSize=100`,
    token
  )
  if (listRes.error) return listRes
  const subs = listRes.data?.studentSubmissions || []
  let updated = 0
  for (const sub of subs) {
    const pct = gradeByUserId[sub.userId]
    if (typeof pct !== 'number' || Number.isNaN(pct)) continue
    const score = Math.max(0, Math.min(maxPoints, Math.round((pct / 100) * maxPoints)))
    const patchRes = await gcFetch(
      `/courses/${encodeURIComponent(courseId)}/courseWork/${encodeURIComponent(courseWorkId)}/studentSubmissions/${encodeURIComponent(sub.id)}?updateMask=draftGrade,assignedGrade`,
      token,
      { method: 'PATCH', body: { draftGrade: score, assignedGrade: score } }
    )
    if (patchRes.ok) updated++
  }
  return { ok: true, updated, total: subs.length }
}

window.VOCABULUM_CLASSROOM = {
  fetchTeacherCourses,
  fetchCourseRoster,
  postAssignment,
  passbackGrades
}
})()
