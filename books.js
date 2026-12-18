;(() => {
const PUBLIC_DOMAIN_PACK = [
  { id: 'pg-64317', pgId: 64317, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', year: 1925, subject: 'ELA 11', cover: 'assets/gatsby.jpg', hasFullText: true },
  { id: 'pg-84',    pgId: 84,    title: 'Frankenstein', author: 'Mary Shelley', year: 1818, subject: 'ELA 12', cover: 'https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1342',  pgId: 1342,  title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg', hasFullText: true },
  { id: 'pg-345',   pgId: 345,   title: 'Dracula', author: 'Bram Stoker', year: 1897, subject: 'ELA 10', cover: 'https://www.gutenberg.org/cache/epub/345/pg345.cover.medium.jpg', hasFullText: true },
  { id: 'pg-25344', pgId: 25344, title: 'The Scarlet Letter', author: 'Nathaniel Hawthorne', year: 1850, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/25344/pg25344.cover.medium.jpg', hasFullText: true },
  { id: 'pg-215',   pgId: 215,   title: 'The Call of the Wild', author: 'Jack London', year: 1903, subject: 'ELA 9', cover: 'https://www.gutenberg.org/cache/epub/215/pg215.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1533',  pgId: 1533,  title: 'Macbeth', author: 'William Shakespeare', year: 1606, subject: 'ELA 10', cover: 'https://www.gutenberg.org/cache/epub/1533/pg1533.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1513',  pgId: 1513,  title: 'Romeo and Juliet', author: 'William Shakespeare', year: 1597, subject: 'ELA 9', cover: 'https://www.gutenberg.org/cache/epub/1513/pg1513.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1524',  pgId: 1524,  title: 'Hamlet', author: 'William Shakespeare', year: 1603, subject: 'ELA 12', cover: 'https://www.gutenberg.org/cache/epub/1524/pg1524.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1727',  pgId: 1727,  title: 'The Odyssey', author: 'Homer', year: -800, subject: 'ELA 9', cover: 'https://www.gutenberg.org/cache/epub/1727/pg1727.cover.medium.jpg', hasFullText: true },
  { id: 'pg-76',    pgId: 76,    title: 'Adventures of Huckleberry Finn', author: 'Mark Twain', year: 1884, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/76/pg76.cover.medium.jpg', hasFullText: true },
  { id: 'pg-74',    pgId: 74,    title: 'The Adventures of Tom Sawyer', author: 'Mark Twain', year: 1876, subject: 'ELA 8', cover: 'https://www.gutenberg.org/cache/epub/74/pg74.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1260',  pgId: 1260,  title: 'Jane Eyre', author: 'Charlotte Bronte', year: 1847, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/1260/pg1260.cover.medium.jpg', hasFullText: true },
  { id: 'pg-768',   pgId: 768,   title: 'Wuthering Heights', author: 'Emily Bronte', year: 1847, subject: 'ELA 12', cover: 'https://www.gutenberg.org/cache/epub/768/pg768.cover.medium.jpg', hasFullText: true },
  { id: 'pg-98',    pgId: 98,    title: 'A Tale of Two Cities', author: 'Charles Dickens', year: 1859, subject: 'ELA 10', cover: 'https://www.gutenberg.org/cache/epub/98/pg98.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1400',  pgId: 1400,  title: 'Great Expectations', author: 'Charles Dickens', year: 1861, subject: 'ELA 9', cover: 'https://www.gutenberg.org/cache/epub/1400/pg1400.cover.medium.jpg', hasFullText: true },
  { id: 'pg-174',   pgId: 174,   title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', year: 1890, subject: 'ELA 12', cover: 'https://www.gutenberg.org/cache/epub/174/pg174.cover.medium.jpg', hasFullText: true },
  { id: 'pg-5200',  pgId: 5200,  title: 'The Metamorphosis', author: 'Franz Kafka', year: 1915, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/5200/pg5200.cover.medium.jpg', hasFullText: true },
  { id: 'pg-219',   pgId: 219,   title: 'Heart of Darkness', author: 'Joseph Conrad', year: 1899, subject: 'ELA 12', cover: 'https://www.gutenberg.org/cache/epub/219/pg219.cover.medium.jpg', hasFullText: true },
  { id: 'pg-43',    pgId: 43,    title: 'Dr. Jekyll and Mr. Hyde', author: 'Robert Louis Stevenson', year: 1886, subject: 'ELA 10', cover: 'https://www.gutenberg.org/cache/epub/43/pg43.cover.medium.jpg', hasFullText: true },
  { id: 'pg-120',   pgId: 120,   title: 'Treasure Island', author: 'Robert Louis Stevenson', year: 1883, subject: 'ELA 8', cover: 'https://www.gutenberg.org/cache/epub/120/pg120.cover.medium.jpg', hasFullText: true },
  { id: 'pg-11',    pgId: 11,    title: "Alice's Adventures in Wonderland", author: 'Lewis Carroll', year: 1865, subject: 'ELA 7', cover: 'https://www.gutenberg.org/cache/epub/11/pg11.cover.medium.jpg', hasFullText: true },
  { id: 'pg-35',    pgId: 35,    title: 'The Time Machine', author: 'H. G. Wells', year: 1895, subject: 'ELA 9', cover: 'https://www.gutenberg.org/cache/epub/35/pg35.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1952',  pgId: 1952,  title: 'The Yellow Wallpaper', author: 'Charlotte Perkins Gilman', year: 1892, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/1952/pg1952.cover.medium.jpg', hasFullText: true }
]

const COMMON_WORDS = new Set((
  'about above across after again against almost alone along already although always among another answer appear around asked asking away became because become before began begin behind being believe below beside between beyond brought building business called cannot carried certain change children coming common country course covered created different difficult dinner direction distance doctor doesn doing door down during earlier early earth easily either else enough entered evening everyone everything example except family father feeling felt finally found friend friends front further gave general getting given giving going gotten great ground group happened happening happy having heard heart heavy herself himself history holding hours house however human hundred idea immediately important indeed inside instead interest itself kept kitchen knew knowing knowledge known large later laugh laughed laughing learn learned least leave leaving letter letters light likely listen listened little lived living longer looked looking lookingly lying making manner matter maybe meaning meant might million minutes moment money month months morning mother mountain moved movement moving myself natural nearly necessary neither never night nothing notice noticed number object office often older once order other others ought outside paper parents particular passed passing past people perhaps person personal picture place placed plain plan played playing please point pointed poor possible power present pretty probably problem promise public pulled pulling purpose pushed putting question questions quickly quiet quite rather reached reaching reading ready really reason received recently recognize remember remembered replied reply report return returned right river room round running saying school science second seemed seeming seems sense sentence separate several shall shape shared short should shoulder shoulders showed showing shown side sight silence silent silver simple simply since single sister sitting situation sixth sleep sleeping slowly small smile smiled smiling social society something sometimes somewhere sound sounded speak speaking special speech spend spent spirit spoke spoken spread spring square stage stand standing start started starting state statement station stayed staying still stood stopped stopping story straight strange street strength strong struck student students study stuff subject suddenly suffered summer sunlight suppose supposed sure surface surprise surprised sweet system table taken taking talked talking teacher telling terrible thank themselves there therefore these thing things think thinking third those though thought thousand three through throughout throw thrown tight times today together tomorrow tonight touch touched toward towards town trade train travel treated trees tried trouble true truly trust truth trying turned turning twelve twenty twice under understand understood united unless until upper usually valley value various village visit voice waited waiting walked walking walls wanted wanting warm watch watched watching water weather weeks weight welcome western whatever where whether which while white whole whose wicked widely wife wild window winter wished within without woman women wonder wondered wonderful wooden words worked working world worried worse worst worth would write writing written wrong wrote years yellow yesterday young yourself'
).split(' '))

const BOOK_PROXY_URL = 'https://yfgrhoshcsmelzbhmxhp.supabase.co/functions/v1/book-proxy'
const chapterCache = new Map()
const extSearchCache = new Map()
const BUNDLED_IDS = new Set(PUBLIC_DOMAIN_PACK.map(b => b.id))

// Instant synchronous search across 100% full-text public-domain library (0ms!)
function searchBooks(query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return [...PUBLIC_DOMAIN_PACK]
  const tokens = q.split(/\s+/).filter(Boolean)
  return PUBLIC_DOMAIN_PACK.filter(b => {
    const blob = `${b.title} ${b.author} ${b.subject} ${b.year || ''}`.toLowerCase()
    return tokens.every(t => blob.includes(t))
  })
}

function fetchJsonWithTimeout(url, ms = 3500) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  return fetch(url, { signal: ctrl.signal })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => clearTimeout(t))
}

async function searchExternalBooks(query) {
  const q = String(query || '').trim()
  if (q.length < 2) return []
  const key = q.toLowerCase()
  if (extSearchCache.has(key)) return extSearchCache.get(key)

  const [gutenRes, olRes] = await Promise.all([
    fetchJsonWithTimeout(`https://gutendex.com/books/?search=${encodeURIComponent(q)}&languages=en`, 3500),
    fetchJsonWithTimeout(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=10&fields=key,title,author_name,first_publish_year,cover_i`, 3500)
  ])

  const out = []
  const seenTitles = new Set(PUBLIC_DOMAIN_PACK.map(b => b.title.toLowerCase()))

  // 1. Gutendex (70,000+ legal public domain full-text classics)
  for (const item of (gutenRes?.results || []).slice(0, 10)) {
    const pgId = Number(item?.id || 0)
    const title = String(item?.title || '').trim()
    if (!pgId || !title) continue
    const id = `pg-${pgId}`
    if (BUNDLED_IDS.has(id)) continue
    const author = Array.isArray(item.authors) && item.authors[0]?.name
      ? item.authors[0].name.split(',').reverse().map(s => s.trim()).join(' ').trim()
      : 'Classic Author'
    const cover = item.formats?.['image/jpeg'] || `https://www.gutenberg.org/cache/epub/${pgId}/pg${pgId}.cover.medium.jpg`
    seenTitles.add(title.toLowerCase())
    out.push({
      id,
      pgId,
      title,
      author,
      year: '',
      subject: 'Public Domain',
      cover,
      hasFullText: true,
      catalog: 'gutenberg'
    })
  }

  // 2. Open Library (millions of modern books: legal covers & metadata for custom vocab lists)
  for (const doc of (olRes?.docs || []).slice(0, 10)) {
    const title = String(doc?.title || '').trim()
    if (!title || seenTitles.has(title.toLowerCase())) continue
    seenTitles.add(title.toLowerCase())
    const olKey = String(doc.key || '').replace(/^\/works\//, '') || String(Math.random()).slice(2, 10)
    const author = Array.isArray(doc.author_name) && doc.author_name[0] ? doc.author_name[0] : 'Author'
    const cover = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : ''
    out.push({
      id: `ol-${olKey}`,
      pgId: 0,
      title,
      author,
      year: doc.first_publish_year || '',
      subject: 'Modern Book',
      cover,
      hasFullText: false,
      catalog: 'openlibrary'
    })
  }

  extSearchCache.set(key, out)
  return out
}

async function loadBookChapters(bookId) {
  if (chapterCache.has(bookId)) return chapterCache.get(bookId)
  let resp = null
  if (BUNDLED_IDS.has(bookId)) {
    resp = await fetch(`./assets/books/${bookId}.txt`).catch(() => null)
  } else if (String(bookId || '').startsWith('pg-')) {
    const pgId = String(bookId).replace(/^pg-/, '')
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 7000)
    resp = await fetch(`${BOOK_PROXY_URL}?pgId=${encodeURIComponent(pgId)}`, { signal: ctrl.signal })
      .catch(() => null)
      .finally(() => clearTimeout(t))
  }
  if (!resp || !resp.ok) return []
  const txt = await resp.text()

  const re = /(?:^|\n)[ \t]*(?:CHAPTER|LETTER|ACT|BOOK|STAVE)\s+([IVXLCDM0-9]+)\b[^\n]*|(?:^|\n)[ \t]{2,}([IVXLCDM]{1,5})[ \t]*(?=\n\s*\n)/g
  const hits = []
  let m
  while ((m = re.exec(txt)) !== null) {
    const rawHead = m[0].trim()
    const kind = /^(ACT|BOOK|LETTER|STAVE)/i.exec(rawHead)?.[1]
    const num = m[1] || m[2]
    const label = kind ? `${kind[0].toUpperCase() + kind.slice(1).toLowerCase()} ${num}` : `Chapter ${num}`
    hits.push({ label, idx: m.index, endHead: m.index + m[0].length })
  }

  const chapters = []
  if (hits.length >= 2) {
    for (let i = 0; i < hits.length; i++) {
      const start = hits[i].endHead
      const end = i + 1 < hits.length ? hits[i + 1].idx : txt.length
      const body = txt.slice(start, end).trim()
      if (body.length > 500) {
        chapters.push({ id: `ch-${chapters.length + 1}`, label: hits[i].label, text: body })
      }
    }
  }
  if (!chapters.length) {
    const chunkSize = 10000
    for (let i = 0; i < txt.length && chapters.length < 12; i += chunkSize) {
      chapters.push({ id: `ch-${chapters.length + 1}`, label: `Part ${chapters.length + 1}`, text: txt.slice(i, i + chunkSize) })
    }
  }
  chapterCache.set(bookId, chapters)
  return chapters
}

function splitChapterParagraphs(chapterText) {
  const raw = String(chapterText || '').split(/\n\s*\n+/).map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length >= 40)
  const grouped = []
  let buf = ''
  for (const p of raw) {
    if (!buf) buf = p
    else if (buf.length < 220) buf += ' ' + p
    else { grouped.push(buf); buf = p }
  }
  if (buf) grouped.push(buf)
  return grouped.map((text, idx) => {
    const preview = text.length > 44 ? text.slice(0, 42).trim() + '…' : text
    return { id: `p-${idx + 1}`, index: idx + 1, label: `¶ ${idx + 1} · ${preview}`, text }
  })
}

function extractVocabCandidates(text, limit = 8) {
  const cleanText = String(text || '').replace(/\s+/g, ' ')
  const sentences = cleanText.match(/[^.!?]+[.!?]/g) || [cleanText]
  const freq = new Map()
  const quoteByWord = new Map()

  for (const rawSent of sentences) {
    const sent = rawSent.trim()
    if (sent.length < 20 || sent.length > 280) continue
    const words = sent.match(/\b[a-z]{6,14}\b/g) || []
    for (const w of words) {
      if (COMMON_WORDS.has(w)) continue
      freq.set(w, (freq.get(w) || 0) + 1)
      if (!quoteByWord.has(w)) quoteByWord.set(w, sent)
    }
  }

  const scored = []
  for (const [w, count] of freq.entries()) {
    let score = 0
    if (/(?:ious|eous|ous|tion|sion|ment|ity|ive|ent|ant|able|ible|ism|ist|ic|ate|ify|ude|ence|ance)$/.test(w)) score += 4
    if (w.length >= 8 && w.length <= 12) score += 2
    if (count === 1 || count === 2) score += 2
    if (/(?:ing|ed|ly|ness)$/.test(w)) score -= 1
    scored.push({ word: w, score, quote: quoteByWord.get(w) || '' })
  }

  scored.sort((a, b) => b.score - a.score || b.word.length - a.word.length)
  return scored.slice(0, limit)
}

function getRecommendedWordSet(text, limit = 28) {
  return new Set(extractVocabCandidates(text, limit).map(c => c.word.toLowerCase()))
}

const GRIM_SENTENCE_RE = /\b(death|dead|died|dying|griev\w*|corpse|murder\w*|suicid\w*|tortur\w*|starv\w*|blood\w*|kill\w*|drown\w*|funeral|slaughter\w*|abus\w*|beaten|sobbing|weeping|graveyard|coffin)\b/i

function findSentenceForWord(text, word) {
  const cleanText = String(text || '').replace(/\s+/g, ' ')
  const sentences = cleanText.match(/[^.!?]+[.!?]/g) || [cleanText]
  const re = new RegExp(`\\b${String(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
  let best = ''
  let bestScore = Infinity
  for (const s of sentences) {
    const t = s.trim()
    if (!re.test(t) || t.length > 200 || t.length < 18) continue
    if (GRIM_SENTENCE_RE.test(t)) continue
    const wc = t.split(/\s+/).length
    const score = Math.abs(wc - 13) + (t.startsWith('"') ? 4 : 0)
    if (score < bestScore) {
      bestScore = score
      best = t
    }
  }
  return best
}

function pickSimpleDefinition(meanings) {
  if (!Array.isArray(meanings)) return { pos: 'word', def: '', synonyms: [] }
  const pMap = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' }
  const obscureRe = /\b(archaic|obsolete|dated|rare|slang|dialect|humorous|jocular|collective noun|plural of|past tense of|present participle of|alternative (?:spelling|form) of|initialism|abbreviation)\b|^a\s+(?:flock|group|pack|herd|school|swarm|pod)\s+of\b/i
  let best = null
  for (let mIdx = 0; mIdx < meanings.length; mIdx++) {
    const m = meanings[mIdx]
    const pos = pMap[m.partOfSpeech] || m.partOfSpeech || 'word'
    const syns = Array.isArray(m.synonyms) ? m.synonyms.slice(0, 4) : []
    const defs = Array.isArray(m.definitions) ? m.definitions : []
    for (let dIdx = 0; dIdx < defs.length; dIdx++) {
      const raw = String(defs[dIdx]?.definition || '').trim()
      if (!raw || raw.length < 6) continue
      const isObscure = obscureRe.test(raw)
      const orderPenalty = mIdx * 36 + dIdx * 32
      const lenPenalty = Math.min(24, Math.abs(raw.length - 75) * 0.14)
      const score = orderPenalty + (isObscure ? 260 : 0) + lenPenalty
      if (!best || score < best.score) {
        best = { pos, def: raw, synonyms: syns, score }
      }
    }
  }
  return best || { pos: 'word', def: '', synonyms: [] }
}

const _defMemCache = new Map()
const MW_LOOKUP_URL = 'https://yfgrhoshcsmelzbhmxhp.supabase.co/functions/v1/lookup-definition'

async function lookupWordsBatch(words) {
  const out = new Map()
  const cleanList = [...new Set((words || []).map(w => String(w || '').trim().toLowerCase()).filter(Boolean))]
  const missing = []
  for (const w of cleanList) {
    if (_defMemCache.has(w)) out.set(w, _defMemCache.get(w))
    else missing.push(w)
  }
  if (missing.length) {
    try {
      const r = await fetch(MW_LOOKUP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words: missing.slice(0, 40) })
      })
      if (r.ok) {
        const data = await r.json().catch(() => null)
        const resMap = data?.results || {}
        for (const w of missing) {
          const hit = resMap[w]
          if (hit?.def) {
            const rec = {
              found: true,
              pos: hit.pos || 'word',
              pron: String(hit.pron || '').replace(/\//g, ''),
              def: hit.def,
              synonyms: Array.isArray(hit.synonyms) ? hit.synonyms.slice(0, 4) : []
            }
            _defMemCache.set(w, rec)
            out.set(w, rec)
          }
        }
      }
    } catch {}
  }
  return out
}

async function lookupWordDetails(word) {
  const clean = String(word || '').trim().toLowerCase()
  if (!clean) return { found: false, pos: 'word', pron: '', def: '', synonyms: [] }
  if (_defMemCache.has(clean)) return _defMemCache.get(clean)

  const mwBatch = await lookupWordsBatch([clean])
  if (mwBatch.has(clean)) return mwBatch.get(clean)

  let def = ''
  let pos = 'word'
  let pron = ''
  let synonyms = []
  let found = false

  const [dictRes, dmRes] = await Promise.all([
    fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(clean)}&max=6`).then(r => r.ok ? r.json() : null).catch(() => null)
  ])

  if (Array.isArray(dictRes) && dictRes[0]) {
    const entry = dictRes[0]
    pron = (entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '').replace(/\//g, '')
    const picked = pickSimpleDefinition(entry.meanings)
    if (picked.def) {
      found = true
      pos = picked.pos
      def = picked.def
      synonyms.push(...picked.synonyms)
    }
  }

  // Fallback to exact-match Datamuse dictionary definition (handles valid plurals/verb forms)
  if (!found) {
    try {
      const exact = await fetch(`https://api.datamuse.com/words?sp=${encodeURIComponent(clean)}&md=dp&max=3`).then(r => r.ok ? r.json() : null)
      const hit = Array.isArray(exact) ? exact.find(x => String(x.word || '').toLowerCase() === clean && Array.isArray(x.defs) && x.defs.length) : null
      if (hit) {
        const firstDef = String(hit.defs[0] || '')
        const parts = firstDef.split('\t')
        const pMap = { n: 'n.', v: 'v.', adj: 'adj.', adv: 'adv.' }
        if (parts.length >= 2 && parts[1].trim()) {
          found = true
          pos = pMap[parts[0]] || parts[0] || 'word'
          def = parts[1].trim()
        }
      }
    } catch {}
  }

  if (Array.isArray(dmRes)) {
    for (const item of dmRes) {
      if (item.word && !item.word.includes(' ') && item.word.toLowerCase() !== clean && !synonyms.includes(item.word)) {
        synonyms.push(item.word)
      }
      if (synonyms.length >= 4) break
    }
  }

  const resObj = {
    found,
    pos,
    pron,
    def: found ? def : '',
    synonyms: synonyms.length ? synonyms.slice(0, 4) : []
  }
  if (found) _defMemCache.set(clean, resObj)
  return resObj
}

async function generateTopicWords(topic, limit = 8) {
  const q = String(topic || '').trim()
  if (!q) return []
  const candidates = []
  const seen = new Set()
  const addCandidate = (w, rawDefs) => {
    const clean = String(w || '').trim().toLowerCase()
    if (!clean || clean.length < 4 || clean.includes(' ') || !/^[a-z]+$/.test(clean)) return
    if (COMMON_WORDS.has(clean) || seen.has(clean)) return
    if (clean === q.toLowerCase()) return
    seen.add(clean)
    let pos = 'word'
    let def = ''
    if (Array.isArray(rawDefs) && rawDefs.length) {
      const parts = String(rawDefs[0]).split('\t')
      const pMap = { n: 'n.', v: 'v.', adj: 'adj.', adv: 'adv.' }
      if (parts.length >= 2 && parts[1].trim()) {
        pos = pMap[parts[0]] || 'word'
        def = parts[1].trim()
      }
    }
    candidates.push({ word: clean[0].toUpperCase() + clean.slice(1), pos, def })
  }

  try {
    const [byTopic, byMean] = await Promise.all([
      fetch(`https://api.datamuse.com/words?topics=${encodeURIComponent(q)}&md=dp&max=30`).then(r => r.ok ? r.json() : []).catch(() => []),
      fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(q)}&md=dp&max=30`).then(r => r.ok ? r.json() : []).catch(() => [])
    ])
    for (const item of [...(byTopic || []), ...(byMean || [])]) {
      if (Array.isArray(item.defs) && item.defs.length) addCandidate(item.word, item.defs)
    }
  } catch {}

  const picked = candidates.slice(0, limit)
  const enriched = await Promise.all(picked.map(async c => {
    const info = await lookupWordDetails(c.word)
    if (info.found && info.def) {
      return { word: c.word, pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms, found: true }
    }
    if (c.def) {
      return { word: c.word, pos: c.pos, pron: '', def: c.def, synonyms: info.synonyms || [], found: true }
    }
    return null
  }))
  return enriched.filter(Boolean)
}

async function enrichPickedWords(entries, { bookTitle = 'Class Reading', chapterLabel = 'Ch. 1', bookCover = '', pages = null } = {}) {
  const findPageNum = (quoteTxt, word) => {
    if (!Array.isArray(pages) || !pages.length) return 0
    const needle = String(quoteTxt || '').trim().slice(0, 40).toLowerCase()
    if (needle) {
      const hit = pages.find(p => String(p.text || '').replace(/\s+/g, ' ').toLowerCase().includes(needle))
      if (hit) return hit.page
    }
    const re = new RegExp(`\\b${String(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
    const hit2 = pages.find(p => re.test(String(p.text || '')))
    return hit2 ? hit2.page : 0
  }

  await lookupWordsBatch(entries.map(c => c.word))
  const built = await Promise.all(entries.map(async (c, i) => {
    const wLower = String(c.word || '').trim().toLowerCase()
    const info = await lookupWordDetails(wLower)
    const cap = wLower[0].toUpperCase() + wLower.slice(1)
    const safeQuote = (c.quote && !GRIM_SENTENCE_RE.test(c.quote)) ? c.quote : ''
    const pgNum = safeQuote ? findPageNum(safeQuote, wLower) : 0
    const cleanCh = String(chapterLabel || 'Ch. 1').replace(/\s*\(pp\.\s*[\d-]+\)/i, '').trim()
    const locLabel = pgNum ? `${cleanCh} · p. ${pgNum}` : chapterLabel
    return {
      id: 'bk-' + Date.now() + '-' + i + '-' + wLower,
      word: cap,
      pos: info.pos,
      pron: info.pron,
      def: info.def || 'Vocabulary term from class reading.',
      synonyms: info.synonyms.length ? info.synonyms : ['term'],
      source: bookTitle,
      bookTitle,
      bookCover: bookCover || '',
      loc: locLabel,
      chapter: cleanCh.replace(/^Chapter\s+/i, 'Ch. '),
      pageNum: pgNum || undefined,
      quote: safeQuote,
      originalBookQuote: String(c.quote || '').trim(),
      quoteFromBook: Boolean(safeQuote),
      schedule: i === 0 ? 'NOW' : 'NEXT',
      track: 'ela'
    }
  }))
  // Batch-fill clean classroom-appropriate examples for any words whose book quote was skipped
  const needEx = built.filter(w => !w.quote && w.def && w.def !== 'Vocabulary term from class reading.')
  if (needEx.length && window.VOCABULUM_DB?.generateWordExamples) {
    try {
      const res = await window.VOCABULUM_DB.generateWordExamples(needEx.map(w => ({ word: w.word, def: w.def, pos: w.pos })))
      if (res?.ok && res.results) {
        for (const w of needEx) {
          const arr = res.results[window.VOCABULUM_DB.makeExampleKey(w.word, w.def)] || []
          if (arr.length) {
            w.quote = arr[0]
            w.quoteFromBook = false
          }
        }
      }
    } catch {}
  }
  return built
}

async function generateVocabFromText(text, { bookTitle = 'Class Reading', chapterLabel = 'Ch. 1', bookCover = '', pages = null, limit = 6 } = {}) {
  const candidates = extractVocabCandidates(text, limit)
  return enrichPickedWords(candidates, { bookTitle, chapterLabel, bookCover, pages })
}

let _pdfjsPromise = null
async function loadPdfJs() {
  if (_pdfjsPromise) return _pdfjsPromise
  _pdfjsPromise = (async () => {
    const mod = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs')
    try {
      const wRes = await fetch('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs')
      if (wRes.ok) {
        const wText = await wRes.text()
        const blobUrl = URL.createObjectURL(new Blob([wText], { type: 'text/javascript' }))
        mod.GlobalWorkerOptions.workerSrc = blobUrl
      }
    } catch {}
    return mod
  })()
  return _pdfjsPromise
}

function parsePageSelection(raw, maxPage) {
  const str = String(raw || '').trim()
  if (!str) return []
  const out = new Set()
  for (const part of str.split(/[,;]+/)) {
    const seg = part.trim()
    if (!seg) continue
    const m = seg.match(/^(\d+)\s*[-–]\s*(\d+)$/)
    if (m) {
      let a = Math.max(1, Math.min(maxPage, Number(m[1])))
      let b = Math.max(1, Math.min(maxPage, Number(m[2])))
      if (a > b) [a, b] = [b, a]
      for (let p = a; p <= b; p++) out.add(p)
    } else if (/^\d+$/.test(seg)) {
      const n = Number(seg)
      if (n >= 1 && n <= maxPage) out.add(n)
    }
  }
  return [...out].sort((a, b) => a - b)
}

function detectPdfChapters(pages) {
  const numWords = '(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[\\s-]+(?:one|two|three|four|five|six|seven|eight|nine))?'
  const chMainRe = new RegExp(`^(?:chapter|ch\\.)\\s+(?:\\d+|[ivxlcdm]+|${numWords})(?:\\s*[:.\\-\\u2013\\u2014]\\s*[^\\n]{0,60}|[.:])?$`, 'i')
  const partRe = new RegExp(`^(?:part|section|book|act)\\s+(?:\\d+|[ivxlcdm]+|${numWords})(?:\\s*[:.\\-\\u2013\\u2014]\\s*[^\\n]{0,60}|[.:])?$`, 'i')
  const specialRe = /^(?:prologue|epilogue|introduction|preface|foreword|afterword)[.:]?$/i

  const isTocPage = lines => {
    if (lines.slice(0, 4).some(l => /^(?:table\s+of\s+)?contents$/i.test(l))) return true
    const hits = lines.filter(l => chMainRe.test(l) || partRe.test(l)).length
    return hits >= 3
  }

  const scanPages = maxHeadLines => {
    const chStarts = []
    const partStarts = []
    for (const pg of pages) {
      const lines = String(pg.text || '').split(/\n+/).map(l => l.trim()).filter(Boolean)
      if (isTocPage(lines)) continue
      const pool = maxHeadLines ? lines.slice(0, maxHeadLines) : lines
      const chLine = pool.find(l => l.length <= 76 && (chMainRe.test(l) || specialRe.test(l)))
      if (chLine) {
        chStarts.push({ page: pg.page, label: chLine.replace(/\s+/g, ' ').replace(/[.:]+$/, '').trim() })
        continue
      }
      const pLine = pool.find(l => l.length <= 76 && partRe.test(l))
      if (pLine) {
        partStarts.push({ page: pg.page, label: pLine.replace(/\s+/g, ' ').replace(/[.:]+$/, '').trim() })
      }
    }
    if (chStarts.length >= 2) return chStarts
    if (chStarts.length + partStarts.length >= 2) {
      return [...chStarts, ...partStarts].sort((a, b) => a.page - b.page)
    }
    return []
  }

  let starts = scanPages(8)
  if (starts.length < 2) starts = scanPages(0)

  if (starts.length >= 2) {
    const chapters = []
    for (let i = 0; i < starts.length; i++) {
      const s = starts[i]
      const endPage = i + 1 < starts.length ? starts[i + 1].page - 1 : pages.length
      const slice = pages.filter(p => p.page >= s.page && p.page <= Math.max(s.page, endPage))
      chapters.push({
        label: `${s.label} (pp. ${s.page}${endPage > s.page ? `-${endPage}` : ''})`,
        startPage: s.page,
        endPage: Math.max(s.page, endPage),
        text: slice.map(p => p.text).join('\n\n')
      })
    }
    return chapters
  }

  // Fallback: chunk by 15 pages
  const step = Math.max(10, Math.min(20, Math.ceil(pages.length / 12) || 15))
  const chunks = []
  for (let i = 0; i < pages.length; i += step) {
    const slice = pages.slice(i, i + step)
    const a = slice[0].page
    const b = slice[slice.length - 1].page
    chunks.push({
      label: a === b ? `Page ${a}` : `Pages ${a}-${b}`,
      startPage: a,
      endPage: b,
      text: slice.map(p => p.text).join('\n\n')
    })
  }
  return chunks
}

async function analyzePdfBook(file, onProgress) {
  const pdfjs = await loadPdfJs()
  const buf = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: buf }).promise
  const total = doc.numPages
  const pages = []
  for (let i = 1; i <= total; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    let text = ''
    let lastY = null
    for (const item of content.items || []) {
      const str = String(item.str || '')
      const y = item.transform ? Math.round(item.transform[5]) : null
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) text += '\n'
      else if (text && !text.endsWith(' ') && !text.endsWith('\n')) text += ' '
      text += str
      lastY = y
    }
    pages.push({ page: i, text: text.replace(/[ \t]+/g, ' ').trim() })
    if (onProgress && (i === total || i % 5 === 0)) onProgress(i, total)
  }
  const chapters = detectPdfChapters(pages)
  return { numPages: total, pages, chapters }
}

const _genericCoverCache = new Map()
const CLASS_BANNER_PALETTES = {
  terracotta: { bg: '#b84a36', spine: '#863020', rule: 'rgba(255,255,255,0.34)' },
  forest:     { bg: '#2f6b4f', spine: '#1e4834', rule: 'rgba(255,255,255,0.34)' },
  sage:       { bg: '#2f6b4f', spine: '#1e4834', rule: 'rgba(255,255,255,0.34)' },
  amber:      { bg: '#9c6b1f', spine: '#714c12', rule: 'rgba(255,255,255,0.34)' },
  ochre:      { bg: '#9c6b1f', spine: '#714c12', rule: 'rgba(255,255,255,0.34)' },
  navy:       { bg: '#2a4c73', spine: '#1b334f', rule: 'rgba(255,255,255,0.34)' },
  slate:      { bg: '#2a4c73', spine: '#1b334f', rule: 'rgba(255,255,255,0.34)' },
  plum:       { bg: '#872b59', spine: '#5e1c3d', rule: 'rgba(255,255,255,0.34)' },
  teal:       { bg: '#1f6870', spine: '#13474d', rule: 'rgba(255,255,255,0.34)' },
  indigo:     { bg: '#3c3f87', spine: '#26285c', rule: 'rgba(255,255,255,0.34)' },
  crimson:    { bg: '#8f2430', spine: '#63151e', rule: 'rgba(255,255,255,0.34)' },
  espresso:   { bg: '#5c4033', spine: '#3d2920', rule: 'rgba(255,255,255,0.34)' },
  charcoal:   { bg: '#3a3d42', spine: '#23262a', rule: 'rgba(255,255,255,0.34)' }
}
const TEXTBOOK_PALETTES = Object.values(CLASS_BANNER_PALETTES)

function escSvgText(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function wrapCoverLines(text, maxChars, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (next.length <= maxChars) {
      cur = next
    } else {
      if (cur) lines.push(cur)
      cur = w.length > maxChars ? w.slice(0, maxChars - 1) + '.' : w
      if (lines.length >= maxLines) break
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur)
  return lines.slice(0, maxLines)
}

function generateGenericBookCover(title, author, colorKey) {
  const cleanTitle = String(title || '').trim() || 'Untitled Book'
  const cleanAuthor = String(author || '').trim()
  const cKey = String(colorKey || '').trim().toLowerCase()
  const cacheKey = `${cleanTitle}|${cleanAuthor}|${cKey}`
  if (_genericCoverCache.has(cacheKey)) return _genericCoverCache.get(cacheKey)

  let pal = CLASS_BANNER_PALETTES[cKey]
  if (!pal) {
    let hash = 0
    for (let i = 0; i < cleanTitle.length; i++) hash = ((hash << 5) - hash + cleanTitle.charCodeAt(i)) | 0
    pal = TEXTBOOK_PALETTES[Math.abs(hash) % TEXTBOOK_PALETTES.length]
  }

  const isLong = cleanTitle.length > 28
  const titleSize = isLong ? 19 : 22
  const titleLead = isLong ? 25 : 28
  const titleLines = wrapCoverLines(cleanTitle, isLong ? 16 : 13, 4)
  const titleSvg = titleLines.map((ln, idx) =>
    `<text x="38" y="${62 + idx * titleLead}" fill="#FFFFFF" font-family="system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="${titleSize}" font-weight="700">${escSvgText(ln)}</text>`
  ).join('')
  const ruleY = 62 + Math.max(1, titleLines.length) * titleLead + 6

  const authorLines = cleanAuthor ? wrapCoverLines(cleanAuthor, 22, 2) : []
  const authorStartY = authorLines.length > 1 ? 314 : 326
  const authorSvg = authorLines.map((ln, idx) =>
    `<text x="38" y="${authorStartY + idx * 17}" fill="rgba(255,255,255,0.84)" font-family="system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="13" font-weight="500" letter-spacing="0.2">${escSvgText(ln)}</text>`
  ).join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 360" width="240" height="360">
<rect width="240" height="360" fill="${pal.bg}"/>
<rect x="0" y="0" width="20" height="360" fill="${pal.spine}"/>
<line x1="20" y1="0" x2="20" y2="360" stroke="rgba(0,0,0,0.28)" stroke-width="1"/>
<line x1="21.5" y1="0" x2="21.5" y2="360" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
${titleSvg}
<line x1="38" y1="${ruleY}" x2="206" y2="${ruleY}" stroke="${pal.rule}" stroke-width="1.2"/>
${authorSvg}
</svg>`
  const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  _genericCoverCache.set(cacheKey, uri)
  return uri
}

function getBookCover(book, colorKey) {
  if (!book) return generateGenericBookCover('Untitled Book', '', colorKey)
  if (book.cover && !String(book.cover).startsWith('data:image/svg+xml')) return book.cover
  return generateGenericBookCover(book.title || 'Untitled Book', book.author || '', colorKey || book.bannerColor || '')
}

window.VOCABULUM_BOOKS = {
  PUBLIC_DOMAIN_PACK,
  searchBooks,
  searchExternalBooks,
  loadBookChapters,
  splitChapterParagraphs,
  extractVocabCandidates,
  getRecommendedWordSet,
  findSentenceForWord,
  lookupWordDetails,
  lookupWordsBatch,
  generateTopicWords,
  enrichPickedWords,
  generateVocabFromText,
  analyzePdfBook,
  parsePageSelection,
  generateGenericBookCover,
  getBookCover
}
})()
