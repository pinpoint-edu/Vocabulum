;(() => {
const STATE_NAMES = {
  AL: 'alabama', AK: 'alaska', AZ: 'arizona', AR: 'arkansas', CA: 'california',
  CO: 'colorado', CT: 'connecticut', DE: 'delaware', DC: 'district of columbia washington',
  FL: 'florida', GA: 'georgia', HI: 'hawaii', ID: 'idaho', IL: 'illinois',
  IN: 'indiana', IA: 'iowa', KS: 'kansas', KY: 'kentucky', LA: 'louisiana',
  ME: 'maine', MD: 'maryland', MA: 'massachusetts', MI: 'michigan', MN: 'minnesota',
  MS: 'mississippi', MO: 'missouri', MT: 'montana', NE: 'nebraska', NV: 'nevada',
  NH: 'new hampshire', NJ: 'new jersey', NM: 'new mexico', NY: 'new york',
  NC: 'north carolina', ND: 'north dakota', OH: 'ohio', OK: 'oklahoma', OR: 'oregon',
  PA: 'pennsylvania', PR: 'puerto rico', RI: 'rhode island', SC: 'south carolina',
  SD: 'south dakota', TN: 'tennessee', TX: 'texas', UT: 'utah', VT: 'vermont',
  VA: 'virginia', WA: 'washington', WV: 'west virginia', WI: 'wisconsin', WY: 'wyoming'
}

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
        const stUp = st.trim().toUpperCase()
        const distClean = dist.trim()
        const loc = distClean && distClean !== name ? [distClean, stUp].filter(Boolean).join(', ') : (stUp || 'United States')
        const fullState = STATE_NAMES[stUp] || ''
        const lowerName = name.toLowerCase()
        const lowerDist = distClean.toLowerCase()
        const searchBlob = `${lowerName} ${lowerDist} ${stUp.toLowerCase()} ${fullState}`
        entries.push({ name, lowerName, lowerDist, searchBlob, city: loc, st: stUp })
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
    const tokens = q.toLowerCase().split(/[\s,]+/).filter(Boolean)
    const qLower = q.toLowerCase()
    const matches = []
    for (const s of idx) {
      let ok = true
      for (const t of tokens) {
        if (!s.searchBlob.includes(t)) { ok = false; break }
      }
      if (!ok) continue
      const score =
        (s.lowerName === qLower ? 10 : 0) +
        (s.lowerName.startsWith(qLower) ? 5 : 0) +
        (s.lowerName.includes(qLower) ? 3 : 0) +
        (s.lowerDist.startsWith(qLower) ? 3 : 0) +
        (s.lowerDist.includes(qLower) ? 2 : 0) +
        (/high school|university|college/i.test(s.name) ? 1 : 0)
      matches.push({ name: s.name, city: s.city, score })
      if (matches.length >= 400) break
    }
    matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    const results = matches.slice(0, limit)
    return {
      results,
      error: results.length ? '' : 'No U.S. schools or colleges found. Try another name, district, or state.'
    }
  } catch {
    return { results: [], error: 'Could not load U.S. school directory.' }
  }
}

window.VOCABULUM_SCHOOLS = { loadSchoolIndex, searchSchools }
})()
