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

function cleanSentence(s: unknown) {
  return String(s || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\u2014/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
}

const GROQ_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-20b']

async function callGroqJson(groqKey: string, messages: Array<{ role: string; content: string }>, temperature = 0.6) {
  let lastStatus = 502
  let lastErr = 'No response from upstream model.'
  for (const model of GROQ_MODELS) {
    for (const useJsonMode of [true, false]) {
      try {
        const reqBody: Record<string, unknown> = {
          model,
          temperature,
          max_tokens: 4096,
          messages
        }
        if (useJsonMode) reqBody.response_format = { type: 'json_object' }
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${groqKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(reqBody)
        })
        if (!resp.ok) {
          lastStatus = resp.status
          lastErr = (await resp.text().catch(() => '')).slice(0, 180)
          if (resp.status === 400 && useJsonMode) continue
          break
        }
        const data = await resp.json().catch(() => null)
        const content = String(data?.choices?.[0]?.message?.content || '').trim()
        if (!content) continue
        try {
          return { ok: true, parsed: JSON.parse(content) as Record<string, unknown>, model }
        } catch {
          const m = content.match(/\{[\s\S]*\}/)
          if (m) {
            try { return { ok: true, parsed: JSON.parse(m[0]) as Record<string, unknown>, model } } catch {}
          }
          lastErr = 'Invalid JSON from model.'
        }
      } catch (e) {
        lastErr = String((e as Error)?.message || e)
      }
    }
  }
  return { ok: false, status: lastStatus, error: lastErr }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const body = await req.json().catch(() => ({}))
    const groqKey = Deno.env.get('GROQ_API_KEY') || ''
    const sbUrl = Deno.env.get('SUPABASE_URL') || ''
    const sbService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const sb = (sbUrl && sbService) ? createClient(sbUrl, sbService) : null

    // Mode: report an inappropriate generated example
    if (body?.mode === 'report') {
      const word = String(body?.word || '').trim().slice(0, 80)
      const def = String(body?.def || '').trim().slice(0, 300)
      const exampleText = String(body?.example || '').trim().slice(0, 400)
      const reason = String(body?.reason || '').trim().slice(0, 240)
      const reporterEmail = String(body?.reporterEmail || '').trim().slice(0, 120)
      if (!word || !exampleText) return json({ error: 'Missing word or example to report.' }, 400)
      if (!sb) return json({ error: 'Database unavailable.' }, 500)
      const wordKey = makeKey(word, def)
      const { error } = await sb.from('example_reports').insert({
        word_key: wordKey,
        word,
        def,
        example_text: exampleText,
        reason,
        reporter_email: reporterEmail,
        status: 'open'
      })
      if (error) return json({ error: error.message }, 500)
      return json({ ok: true })
    }

    // Mode: generate an entire vocabulary set from 1 prompt
    if (body?.mode === 'set') {
      const prompt = String(body?.prompt || '').trim().slice(0, 260)
      const count = Math.max(4, Math.min(25, Number(body?.count) || 10))
      if (!prompt) return json({ error: 'Enter a topic or prompt first.' }, 400)
      if (!groqKey) return json({ error: 'Generator is not configured yet (missing GROQ_API_KEY).' }, 503)

      const setSysPrompt =
        `You create classroom vocabulary sets. Given a topic or reading prompt, return a JSON object with a concise set title and exactly ${count} strong, relevant vocabulary words. ` +
        'For each word include: "word" (Title Case), "pos" (short like "n.", "v.", "adj.", "adv."), "def" (clear, concise student-friendly definition, 6 to 16 words), "quote" (one upbeat or neutral classroom-appropriate example sentence strictly 8 to 14 words long using the word in lowercase mid-sentence unless proper noun or start of sentence; never mention death, grieving, violence, or tragedy), and "synonyms" (array of 2 to 3 simpler synonyms). ' +
        'Never use em-dashes. ' +
        'Return ONLY valid JSON: { "title": "Short Set Title", "words": [{ "word": "...", "pos": "adj.", "def": "...", "quote": "...", "synonyms": ["...", "..."] }] }.'

      const setRes = await callGroqJson(groqKey, [
        { role: 'system', content: setSysPrompt },
        { role: 'user', content: `Topic: ${prompt}\nNumber of words: ${count}` }
      ], 0.65)
      if (!setRes.ok) {
        return json({ error: `Upstream generation failed (${setRes.status}): ${setRes.error}` }, 502)
      }
      const parsed = setRes.parsed || {}
      const rawWords = Array.isArray(parsed?.words) ? parsed.words : []
      const words = rawWords.map((w: Record<string, unknown>) => {
        const wordStr = String(w?.word || '').trim()
        return {
          word: wordStr ? wordStr[0].toUpperCase() + wordStr.slice(1) : '',
          pos: String(w?.pos || 'word').trim(),
          def: cleanSentence(w?.def),
          quote: cleanSentence(w?.quote),
          synonyms: Array.isArray(w?.synonyms) ? w.synonyms.map(s => String(s || '').trim()).filter(Boolean).slice(0, 3) : []
        }
      }).filter((w: { word: string; def: string }) => w.word && w.def)

      return json({
        ok: true,
        title: String(parsed?.title || prompt).replace(/\u2014/g, ' - ').trim().slice(0, 80),
        words
      })
    }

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
        'You write concise, natural, student-friendly example sentences for vocabulary words. ' +
        'For every item in the input JSON array, write 3 distinct example sentences that accurately use the word in context matching its given definition. ' +
        'STRICT LENGTH LIMIT: every sentence must be 8 to 14 words long (never longer than 14 words). ' +
        'Keep the tone neutral, everyday, or upbeat and classroom-appropriate (never mention death, grieving, violence, illness, or tragedy). ' +
        'Use normal English sentence capitalization (keep the word lowercase in the middle of a sentence unless it is a proper noun or begins the sentence). ' +
        'Never use em-dashes. ' +
        'Return ONLY a valid JSON object matching this exact structure: { "items": { "<key>": ["sentence 1", "sentence 2", "sentence 3"] } }.'

      const exRes = await callGroqJson(groqKey, [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: JSON.stringify(payloadList) }
      ], 0.6)

      if (!exRes.ok) {
        return json({ error: `Upstream generation failed (${exRes.status}): ${exRes.error}`, results }, 502)
      }

      const parsed = exRes.parsed || {}
      const mapObj = (parsed?.items && typeof parsed.items === 'object')
        ? (parsed.items as Record<string, unknown>)
        : parsed

      const toInsert: Array<{ word_key: string; word: string; def: string; pos: string; examples: string[] }> = []
      for (const it of missing) {
        const rawArr = mapObj[it.key] || mapObj[it.word] || mapObj[it.word.toLowerCase()]
        if (Array.isArray(rawArr)) {
          const clean = rawArr
            .map(s => cleanSentence(s))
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
