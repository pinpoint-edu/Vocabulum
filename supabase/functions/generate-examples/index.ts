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

function makeKey(word: string, def: string) {
  const w = String(word || '').trim().toLowerCase()
  const d = String(def || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120)
  return `${w}::${d}`
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const body = await req.json().catch(() => ({}))
    const rawItems = Array.isArray(body?.items) ? body.items : []
    const items = rawItems
      .map((x: Record<string, unknown>) => ({
        word: String(x?.word || '').trim().slice(0, 64),
        def: String(x?.def || '').trim().slice(0, 260),
        pos: String(x?.pos || '').trim().slice(0, 32)
      }))
      .filter((x: { word: string; def: string }) => x.word && x.def)
      .slice(0, 50)

    if (!items.length) {
      return json({ error: 'Provide at least one word and definition.' }, 400)
    }

    const keyed = items.map((it: { word: string; def: string; pos: string }) => ({
      ...it,
      key: makeKey(it.word, it.def)
    }))
    const uniqueMap = new Map<string, { word: string; def: string; pos: string; key: string }>()
    for (const it of keyed) {
      if (!uniqueMap.has(it.key)) uniqueMap.set(it.key, it)
    }
    const uniqueItems = [...uniqueMap.values()]
    const allKeys = uniqueItems.map(i => i.key)

    const sbUrl = Deno.env.get('SUPABASE_URL') || ''
    const sbService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const sb = (sbUrl && sbService) ? createClient(sbUrl, sbService) : null

    const results: Record<string, string[]> = {}
    let cachedCount = 0

    // 1. Check Supabase cache first so we never re-generate cached words
    if (sb) {
      const { data: rows } = await sb
        .from('word_examples_cache')
        .select('word_key, examples')
        .in('word_key', allKeys)
      if (Array.isArray(rows)) {
        for (const row of rows) {
          if (row?.word_key && Array.isArray(row.examples) && row.examples.length) {
            results[row.word_key] = row.examples.map(String).filter(Boolean)
            cachedCount++
          }
        }
      }
    }

    // 2. Batch all cache misses into ONE single Groq request with JSON output
    const missing = uniqueItems.filter(it => !results[it.key])
    let generatedCount = 0

    if (missing.length) {
      const groqKey = Deno.env.get('GROQ_API_KEY') || ''
      if (!groqKey) {
        return json({
          error: 'Example generator is not configured yet (missing GROQ_API_KEY).',
          results,
          cachedCount,
          generatedCount: 0
        }, 503)
      }

      const payloadList = missing.map(it => ({
        key: it.key,
        word: it.word.toLowerCase(),
        pos: it.pos || undefined,
        definition: it.def
      }))

      const sysPrompt =
        'You write natural, student-friendly example sentences for vocabulary words. ' +
        'For every item in the input JSON array, write 3 distinct, vivid, everyday or literary example sentences (10 to 22 words each) that accurately use the word in context matching its given definition. ' +
        'Include the vocabulary word (or a clean inflected form) in each sentence using normal English sentence capitalization (keep the word lowercase in the middle of a sentence unless it is a proper noun or begins the sentence). ' +
        'Never use em-dashes. ' +
        'Return ONLY a valid JSON object matching this exact structure: { "items": { "<key>": ["sentence 1", "sentence 2", "sentence 3"] } }.'

      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b',
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: JSON.stringify(payloadList) }
          ]
        })
      })

      if (!groqRes.ok) {
        const errTxt = await groqRes.text().catch(() => '')
        return json({ error: `Upstream generation failed (${groqRes.status}): ${errTxt.slice(0, 160)}`, results }, 502)
      }

      const groqData = await groqRes.json().catch(() => null)
      const content = groqData?.choices?.[0]?.message?.content || '{}'
      let parsed: Record<string, unknown> = {}
      try {
        parsed = JSON.parse(content)
      } catch {
        parsed = {}
      }
      const mapObj = (parsed?.items && typeof parsed.items === 'object')
        ? (parsed.items as Record<string, unknown>)
        : parsed

      const toInsert: Array<{ word_key: string; word: string; def: string; pos: string; examples: string[] }> = []
      for (const it of missing) {
        const rawArr = mapObj[it.key] || mapObj[it.word] || mapObj[it.word.toLowerCase()]
        if (Array.isArray(rawArr)) {
          const clean = rawArr
            .map(s => String(s || '').replace(/\u2014/g, ', ').trim())
            .filter(Boolean)
            .slice(0, 3)
          if (clean.length) {
            results[it.key] = clean
            generatedCount++
            toInsert.push({
              word_key: it.key,
              word: it.word,
              def: it.def,
              pos: it.pos,
              examples: clean
            })
          }
        }
      }

      if (sb && toInsert.length) {
        await sb.from('word_examples_cache').upsert(toInsert, { onConflict: 'word_key' })
      }
    }

    return json({ ok: true, results, cachedCount, generatedCount })
  } catch (err) {
    return json({ error: String((err as Error)?.message || err) }, 500)
  }
})
