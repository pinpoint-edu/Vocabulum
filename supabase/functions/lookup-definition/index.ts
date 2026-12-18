import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' }
  })

function normalizePos(fl: string): string {
  const s = String(fl || '').trim().toLowerCase()
  if (!s) return 'word'
  if (s.includes('noun')) return 'n.'
  if (s.includes('verb')) return 'v.'
  if (s.includes('adjective')) return 'adj.'
  if (s.includes('adverb')) return 'adv.'
  if (s.includes('preposition')) return 'prep.'
  if (s.includes('conjunction')) return 'conj.'
  if (s.includes('interjection')) return 'interj.'
  if (s.includes('pronoun')) return 'pron.'
  return s.slice(0, 14)
}

function cleanShortDef(raw: string): string {
  let d = String(raw || '')
    .replace(/\{[^}]+\}/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!d) return ''
  d = d[0].toUpperCase() + d.slice(1)
  if (!/[.!?]$/.test(d)) d += '.'
  return d
}

function pickBestMwEntry(entries: unknown[], queryWord: string) {
  if (!Array.isArray(entries)) return null
  const q = queryWord.toLowerCase().trim()
  const valid = entries.filter(
    (e): e is Record<string, any> =>
      typeof e === 'object' &&
      e !== null &&
      Array.isArray((e as any).shortdef) &&
      (e as any).shortdef.length > 0
  )
  if (!valid.length) return null

  const exactMatches = valid.filter(e => {
    const idBase = String(e.meta?.id || '').split(':')[0].toLowerCase().trim()
    const hwClean = String(e.hwi?.hw || '').replace(/\*/g, '').toLowerCase().trim()
    return idBase === q || hwClean === q
  })
  const pool = exactMatches.length ? exactMatches : valid

  // Prefer the first standard entry (MW orders by most common / primary homograph first)
  const best = pool.find(e => !e.meta?.offensive && String(e.shortdef[0] || '').trim().length >= 8) || pool[0]
  const rawDef = String(best.shortdef[0] || '').trim()
  const def = cleanShortDef(rawDef)
  if (!def) return null

  const pos = normalizePos(best.fl || '')
  const mwPron = best.hwi?.prs?.[0]?.mw || ''
  const pron = mwPron ? `/${mwPron}/` : ''
  return { pos, pron, def }
}

async function fetchMw(endpoint: 'sd4' | 'collegiate', word: string, apiKey: string) {
  if (!apiKey) return null
  try {
    const url = `https://www.dictionaryapi.com/api/v3/references/${endpoint}/json/${encodeURIComponent(word)}?key=${encodeURIComponent(apiKey)}`
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) })
    if (!r.ok) return null
    const data = await r.json()
    return pickBestMwEntry(data, word)
  } catch {
    return null
  }
}

async function fetchSynonyms(word: string): Promise<string[]> {
  try {
    const r = await fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(word)}&max=5`, {
      signal: AbortSignal.timeout(2500)
    })
    if (!r.ok) return []
    const arr = await r.json()
    if (!Array.isArray(arr)) return []
    const q = word.toLowerCase()
    return arr
      .map((x: any) => String(x?.word || '').trim())
      .filter(s => s && s.toLowerCase() !== q && !s.includes(' '))
      .slice(0, 4)
  } catch {
    return []
  }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const body = await req.json().catch(() => ({}))
    const rawList: string[] = Array.isArray(body?.words)
      ? body.words
      : (body?.word ? [body.word] : [])

    const cleanWords = [...new Set(
      rawList
        .map(w => String(w || '').trim().toLowerCase())
        .filter(w => w.length >= 1 && w.length <= 64)
    )].slice(0, 40)

    if (!cleanWords.length) return json({ error: 'No word provided' }, 400)

    const mwSchoolKey = Deno.env.get('MW_SCHOOL_KEY') || ''
    const mwCollegiateKey = Deno.env.get('MW_COLLEGIATE_KEY') || ''
    const sbUrl = Deno.env.get('SUPABASE_URL') || ''
    const sbService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const sb = (sbUrl && sbService) ? createClient(sbUrl, sbService) : null

    const results: Record<string, { word: string; pos: string; pron: string; def: string; synonyms: string[]; source: string }> = {}
    const misses: string[] = []

    if (sb) {
      const { data: cached } = await sb
        .from('word_definitions_cache')
        .select('word_key, word, pos, pron, def, synonyms, source')
        .in('word_key', cleanWords)
      const hitMap = new Map<string, any>()
      for (const row of (cached || [])) {
        if (row?.def) hitMap.set(row.word_key, row)
      }
      for (const w of cleanWords) {
        const hit = hitMap.get(w)
        if (hit) {
          results[w] = {
            word: hit.word,
            pos: hit.pos || 'word',
            pron: hit.pron || '',
            def: hit.def,
            synonyms: Array.isArray(hit.synonyms) ? hit.synonyms : [],
            source: hit.source || 'cache'
          }
        } else {
          misses.push(w)
        }
      }
    } else {
      misses.push(...cleanWords)
    }

    if (misses.length) {
      const toCache: any[] = []
      await Promise.all(misses.map(async w => {
        let hit = await fetchMw('sd4', w, mwSchoolKey)
        let source = 'mw-school'
        if (!hit) {
          hit = await fetchMw('collegiate', w, mwCollegiateKey)
          source = 'mw-collegiate'
        }
        if (!hit) return
        const synonyms = await fetchSynonyms(w)
        const rec = {
          word: w[0].toUpperCase() + w.slice(1),
          pos: hit.pos || 'word',
          pron: hit.pron || '',
          def: hit.def,
          synonyms,
          source
        }
        results[w] = rec
        toCache.push({
          word_key: w,
          word: rec.word,
          pos: rec.pos,
          pron: rec.pron,
          def: rec.def,
          synonyms: rec.synonyms,
          source: rec.source
        })
      }))

      if (sb && toCache.length) {
        await sb.from('word_definitions_cache').upsert(toCache, { onConflict: 'word_key' })
      }
    }

    return json({ ok: true, results })
  } catch (err) {
    return json({ error: String((err as Error)?.message || err) }, 500)
  }
})
