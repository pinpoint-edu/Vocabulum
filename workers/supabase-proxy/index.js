// Cloudflare Worker: Vocabulum Supabase Proxy (vocabulum-auth.demopendium.org -> yfgrhoshcsmelzbhmxhp.supabase.co)
const UPSTREAM_HOST = 'yfgrhoshcsmelzbhmxhp.supabase.co'

export default {
  async fetch(request) {
    const url = new URL(request.url)
    url.hostname = UPSTREAM_HOST

    const headers = new Headers(request.headers)
    headers.set('host', UPSTREAM_HOST)

    const init = {
      method: request.method,
      headers,
      redirect: 'manual'
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body
    }

    const resp = await fetch(url.toString(), init)
    const outHeaders = new Headers(resp.headers)
    const loc = outHeaders.get('location')
    if (loc && loc.includes(UPSTREAM_HOST)) {
      outHeaders.set('location', loc.replaceAll(UPSTREAM_HOST, new URL(request.url).hostname))
    }

    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: outHeaders
    })
  }
}
