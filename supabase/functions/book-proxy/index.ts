const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS'
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: CORS })

  const url = new URL(req.url)
  const pgId = String(url.searchParams.get('pgId') || '').replace(/[^0-9]/g, '')
  if (!pgId) return new Response('Missing pgId', { status: 400, headers: CORS })

  const candidates = [
    `https://www.gutenberg.org/cache/epub/${pgId}/pg${pgId}.txt`,
    `https://www.gutenberg.org/files/${pgId}/${pgId}-0.txt`,
    `https://www.gutenberg.org/files/${pgId}/${pgId}.txt`
  ]

  let raw = ''
  for (const target of candidates) {
    try {
      const r = await fetch(target, { headers: { 'User-Agent': 'Vocabulum/1.2 (+https://v.demopendium.org)' } })
      if (r.ok) {
        raw = await r.text()
        if (raw.length > 500) break
      }
    } catch {}
  }

  if (!raw) return new Response('Book text not found', { status: 404, headers: CORS })

  // Strip Project Gutenberg header & footer boilerplate cleanly
  const startMatch = raw.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i)
  if (startMatch && startMatch.index !== undefined) {
    raw = raw.slice(startMatch.index + startMatch[0].length)
  }
  const endMatch = raw.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i)
  if (endMatch && endMatch.index !== undefined) {
    raw = raw.slice(0, endMatch.index)
  }

  return new Response(raw.trim(), {
    status: 200,
    headers: {
      ...CORS,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400'
    }
  })
})
