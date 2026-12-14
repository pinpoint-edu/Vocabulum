;(() => {
const PUBLIC_DOMAIN_PACK = [
  { id: 'pg-64317', pgId: 64317, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', year: 1925, subject: 'ELA 11', cover: 'assets/gatsby.jpg', hasFullText: true },
  { id: 'pg-84',    pgId: 84,    title: 'Frankenstein', author: 'Mary Shelley', year: 1818, subject: 'ELA 12', cover: 'https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg', hasFullText: true },
  { id: 'pg-1342',  pgId: 1342,  title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg', hasFullText: true },
  { id: 'pg-345',   pgId: 345,   title: 'Dracula', author: 'Bram Stoker', year: 1897, subject: 'ELA 10', cover: 'https://www.gutenberg.org/cache/epub/345/pg345.cover.medium.jpg', hasFullText: true },
  { id: 'pg-25344', pgId: 25344, title: 'The Scarlet Letter', author: 'Nathaniel Hawthorne', year: 1850, subject: 'ELA 11', cover: 'https://www.gutenberg.org/cache/epub/25344/pg25344.cover.medium.jpg', hasFullText: true },
  { id: 'pg-215',   pgId: 215,   title: 'The Call of the Wild', author: 'Jack London', year: 1903, subject: 'ELA 9', cover: 'https://www.gutenberg.org/cache/epub/215/pg215.cover.medium.jpg', hasFullText: true }
]

// High-frequency everyday words excluded so book extraction surfaces genuine academic/literary vocabulary
const COMMON_WORDS = new Set((
  'about above across after again against almost alone along already although always among another answer appear around asked asking away became because become before began begin behind being believe below beside between beyond brought building business called cannot carried certain change children coming common country course covered created different difficult dinner direction distance doctor doesn doing door down during earlier early earth easily either else enough entered evening everyone everything example except family father feeling felt finally found friend friends front further gave general getting given giving going gotten great ground group happened happening happy having heard heart heavy herself himself history holding hours house however human hundred idea immediately important indeed inside instead interest itself kept kitchen knew knowing knowledge known large later laugh laughed laughing learn learned least leave leaving letter letters light likely listen listened little lived living longer looked looking lookingly lying making manner matter maybe meaning meant might million minutes moment money month months morning mother mountain moved movement moving myself natural nearly necessary neither never night nothing notice noticed number object office often older once order other others ought outside paper parents particular passed passing past people perhaps person personal picture place placed plain plan played playing please point pointed poor possible power present pretty probably problem promise public pulled pulling purpose pushed putting question questions quickly quiet quite rather reached reaching reading ready really reason received recently recognize remember remembered replied reply report return returned right river room round running saying school science second seemed seeming seems sense sentence separate several shall shape shared short should shoulder shoulders showed showing shown side sight silence silent silver simple simply since single sister sitting situation sixth sleep sleeping slowly small smile smiled smiling social society something sometimes somewhere sound sounded speak speaking special speech spend spent spirit spoke spoken spread spring square stage stand standing start started starting state statement station stayed staying still stood stopped stopping story straight strange street strength strong struck student students study stuff subject suddenly suffered summer sunlight suppose supposed sure surface surprise surprised sweet system table taken taking talked talking teacher telling terrible thank themselves there therefore these thing things think thinking third those though thought thousand three through throughout throw thrown tight times today together tomorrow tonight touch touched toward towards town trade train travel treated trees tried trouble true truly trust truth trying turned turning twelve twenty twice under understand understood united unless until upper usually valley value various village visit voice waited waiting walked walking walls wanted wanting warm watch watched watching water weather weeks weight welcome western whatever where whether which while white whole whose wicked widely wife wild window winter wished within without woman women wonder wondered wonderful wooden words worked working world worried worse worst worth would write writing written wrong wrote years yellow yesterday young yourself'
).split(' '))

const chapterCache = new Map()

async function searchBooks(query) {
  const q = String(query || '').trim()
  const qLower = q.toLowerCase()
  const results = []
  const seen = new Set()

  // 1. Instant matches from bundled full-text Public Domain Pack
  for (const b of PUBLIC_DOMAIN_PACK) {
    if (!q || b.title.toLowerCase().includes(qLower) || b.author.toLowerCase().includes(qLower)) {
      results.push({ ...b })
      seen.add(b.title.toLowerCase())
    }
  }
  if (!q) return results

  // 2. Live search Gutendex (70,000+ Project Gutenberg public-domain books)
  try {
    const resp = await fetch(`https://gutendex.com/books?search=${encodeURIComponent(q)}&languages=en`)
    if (resp.ok) {
      const data = await resp.json()
      for (const item of (data.results || []).slice(0, 6)) {
        const title = String(item.title || '').split(';')[0].trim()
        if (!title || seen.has(title.toLowerCase())) continue
        seen.add(title.toLowerCase())
        const author = (item.authors?.[0]?.name || 'Unknown Author').replace(/^([^,]+),\s*(.+)$/, '$2 $1')
        const cover = item.formats?.['image/jpeg'] || ''
        results.push({
          id: 'pg-' + item.id,
          pgId: item.id,
          title,
          author,
          subject: 'ELA',
          cover,
          hasFullText: false,
          sourceType: 'Public Domain'
        })
      }
    }
  } catch {}

  // 3. Open Library fallback for modern / copyrighted books (metadata & cover only)
  if (results.length < 5) {
    try {
      const resp = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6&fields=key,title,author_name,cover_i,first_publish_year`)
      if (resp.ok) {
        const data = await resp.json()
        for (const doc of (data.docs || [])) {
          const title = String(doc.title || '').trim()
          if (!title || seen.has(title.toLowerCase())) continue
          seen.add(title.toLowerCase())
          const author = doc.author_name?.[0] || 'Unknown Author'
          const cover = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : ''
          results.push({
            id: 'ol-' + String(doc.key || Date.now()).replace(/[^a-z0-9]/gi, ''),
            title,
            author,
            year: doc.first_publish_year || '',
            subject: 'ELA',
            cover,
            hasFullText: false,
            sourceType: 'Modern Book'
          })
          if (results.length >= 8) break
        }
      }
    } catch {}
  }

  return results.slice(0, 8)
}

async function loadBookChapters(bookId) {
  if (chapterCache.has(bookId)) return chapterCache.get(bookId)
  const resp = await fetch(`./assets/books/${bookId}.txt`)
  if (!resp.ok) return []
  const txt = await resp.text()

  // Split by Chapter headings (e.g. "CHAPTER I", "Chapter 1", or centered Roman numerals like "I" / "II")
  const re = /(?:^|\n)[ \t]*(?:CHAPTER|LETTER)\s+([IVXLCDM0-9]+)\b[^\n]*|(?:^|\n)[ \t]{2,}([IVXLCDM]{1,5})[ \t]*(?=\n\s*\n)/g
  const hits = []
  let m
  while ((m = re.exec(txt)) !== null) {
    const label = m[1] ? `Chapter ${m[1]}` : `Chapter ${m[2]}`
    hits.push({ label, idx: m.index, endHead: m.index + m[0].length })
  }

  const chapters = []
  if (hits.length >= 2) {
    for (let i = 0; i < hits.length; i++) {
      const start = hits[i].endHead
      const end = i + 1 < hits.length ? hits[i + 1].idx : txt.length
      const body = txt.slice(start, end).trim()
      if (body.length > 600) {
        chapters.push({ id: `ch-${chapters.length + 1}`, label: hits[i].label, text: body })
      }
    }
  }
  if (!chapters.length) {
    // Fallback: split into ~12,000-character sections
    const chunkSize = 12000
    for (let i = 0; i < txt.length && chapters.length < 12; i += chunkSize) {
      chapters.push({ id: `ch-${chapters.length + 1}`, label: `Part ${chapters.length + 1}`, text: txt.slice(i, i + chunkSize) })
    }
  }
  chapterCache.set(bookId, chapters)
  return chapters
}

function splitChapterParagraphs(chapterText) {
  const raw = String(chapterText || '').split(/\n\s*\n+/).map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length >= 40)
  // Group very short consecutive dialogue paragraphs so each selectable block has rich vocabulary
  const grouped = []
  let buf = ''
  for (const p of raw) {
    if (!buf) {
      buf = p
    } else if (buf.length < 220) {
      buf += ' ' + p
    } else {
      grouped.push(buf)
      buf = p
    }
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
    if (sent.length < 24 || sent.length > 260) continue
    const words = sent.match(/\b[a-z]{6,14}\b/g) || []
    for (const w of words) {
      if (COMMON_WORDS.has(w)) continue
      freq.set(w, (freq.get(w) || 0) + 1)
      if (!quoteByWord.has(w)) quoteByWord.set(w, sent)
    }
  }

  // Score words: academic/literary suffixes + moderate length + rare-but-real frequency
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

async function lookupWordDetails(word) {
  const clean = String(word || '').trim().toLowerCase()
  let def = ''
  let pos = 'word'
  let pron = ''
  let synonyms = []

  const [dictRes, dmRes] = await Promise.all([
    fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(clean)}&max=6`).then(r => r.ok ? r.json() : null).catch(() => null)
  ])

  if (Array.isArray(dictRes) && dictRes[0]) {
    const entry = dictRes[0]
    pron = (entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '').replace(/\//g, '')
    const meaning = entry.meanings?.[0]
    if (meaning) {
      const pMap = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.' }
      pos = pMap[meaning.partOfSpeech] || meaning.partOfSpeech || 'word'
      def = meaning.definitions?.[0]?.definition || ''
      if (Array.isArray(meaning.synonyms)) synonyms.push(...meaning.synonyms.slice(0, 3))
    }
  }
  if (Array.isArray(dmRes)) {
    for (const item of dmRes) {
      if (item.word && !item.word.includes(' ') && item.word.toLowerCase() !== clean && !synonyms.includes(item.word)) {
        synonyms.push(item.word)
      }
      if (synonyms.length >= 4) break
    }
  }

  return {
    pos,
    pron,
    def: def || 'Vocabulary term from class reading.',
    synonyms: synonyms.length ? synonyms.slice(0, 4) : ['term']
  }
}

async function generateVocabFromText(text, { bookTitle = 'Class Reading', chapterLabel = 'Ch. 1', limit = 6 } = {}) {
  const candidates = extractVocabCandidates(text, limit)
  const enriched = await Promise.all(candidates.map(async (c, i) => {
    const info = await lookupWordDetails(c.word)
    const cap = c.word[0].toUpperCase() + c.word.slice(1)
    return {
      id: 'bk-' + Date.now() + '-' + i + '-' + c.word,
      word: cap,
      pos: info.pos,
      pron: info.pron,
      def: info.def,
      synonyms: info.synonyms,
      source: bookTitle,
      loc: chapterLabel,
      chapter: chapterLabel.replace(/^Chapter\s+/i, 'Ch. '),
      quote: c.quote,
      schedule: i === 0 ? 'NOW' : 'NEXT',
      track: 'ela'
    }
  }))
  return enriched
}

window.VOCABULUM_BOOKS = {
  PUBLIC_DOMAIN_PACK,
  searchBooks,
  loadBookChapters,
  splitChapterParagraphs,
  extractVocabCandidates,
  lookupWordDetails,
  generateVocabFromText
}
})()
