;(() => {
let schoolIndex = null
let schoolIndexLoading = null

async function loadSchoolIndex() {
  if (schoolIndex) return schoolIndex
  if (schoolIndexLoading) return schoolIndexLoading
  schoolIndexLoading = (async () => {
    try {
      const resp = await fetch('./assets/schools.txt')
      if (!resp.ok) { schoolIndexLoading = null; return [] }
      const txt = await resp.text()
      const entries = []
      for (const raw of txt.split('\n')) {
        if (!raw) continue
        const [name, st = '', dist = ''] = raw.split('|')
        if (!name) continue
        const loc = dist && dist !== name ? [dist, st].filter(Boolean).join(', ') : (st || 'United States')
        entries.push({ name, lower: name.toLowerCase(), city: loc, st })
      }
      if (!entries.length) { schoolIndexLoading = null; return [] }
      schoolIndex = entries
      return entries
    } catch {
      schoolIndexLoading = null
      return []
    }
  })()
  return schoolIndexLoading
}

async function searchSchools(query, limit = 5) {
  const q = String(query || '').trim()
  if (q.length < 2) return { results: [], error: '' }
  try {
    const idx = await loadSchoolIndex()
    if (!idx.length) return { results: [], error: 'Could not load U.S. school directory.' }
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean)
    const qLower = q.toLowerCase()
    const matches = []
    for (const s of idx) {
      let ok = true
      for (const t of tokens) {
        if (!s.lower.includes(t) && !s.st.toLowerCase().includes(t)) { ok = false; break }
      }
      if (!ok) continue
      const score = (s.lower.startsWith(qLower) ? 4 : 0) +
        (s.lower === qLower ? 6 : 0) +
        (/high school|university|college/i.test(s.name) ? 1 : 0)
      matches.push({ name: s.name, city: s.city, score })
      if (matches.length >= 250) break
    }
    matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    const results = matches.slice(0, limit)
    return {
      results,
      error: results.length ? '' : 'No U.S. schools or colleges found. Try another name.'
    }
  } catch {
    return { results: [], error: 'Could not load U.S. school directory.' }
  }
}

window.VOCABULUM_SCHOOLS = { loadSchoolIndex, searchSchools }
})()
