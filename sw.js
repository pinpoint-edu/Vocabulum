const CACHE_NAME = 'vocabulum-pwa-v252'
const ASSETS = [
  './',
  './index.html',
  './settings.html',
  './admin.html',
  './districts.html',
  './styles.css',
  './data.js',
  './wordmark.js',
  './supabase.js',
  './audio.js',
  './schools.js',
  './quiz.js',
  './books.js',
  './legal.js',
  './classroom.js',
  './modals.js',
  './settings.js',
  './admin.js',
  './districts.js',
  './desktop.js',
  './app.js',
  './manifest.webmanifest',
  './assets/gatsby.jpg',
  './favicon.ico',
  './assets/favicon.svg',
  './assets/favicon-96x96.png',
  './assets/icon-180.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/logos/icon/terracotta/vocabulum-terracotta-512.png',
  './assets/logos/icon/dark/vocabulum-dark-512.png',
  './assets/logos/icon/classic/vocabulum-classic-512.png',
  './assets/logos/icon/mesa/vocabulum-mesa-512.png',
  './assets/logos/seal/terracotta/vocabulum-terracotta-512.png',
  './assets/logos/seal/dark/vocabulum-dark-512.png',
  './assets/logos/seal/classic/vocabulum-classic-512.png',
  './assets/logos/seal/mesa/vocabulum-mesa-512.png'
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && k !== 'vocabulum-piper-audio-v2' && k !== 'vocabulum-piper-model-v1' && k !== 'vocabulum-offline-packs-v1').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return

  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => new Response('{}', { status: 503 })))
    return
  }

  if (event.request.mode === 'navigate') {
    const fallbackDoc = url.pathname.startsWith('/settings')
      ? './settings.html'
      : (url.pathname.startsWith('/admin')
        ? './admin.html'
        : (url.pathname.startsWith('/districts') ? './districts.html' : './index.html'))
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then(resp => {
          if (resp && resp.status === 200) return resp
          return caches.match(fallbackDoc).then(c => c || resp)
        })
        .catch(() => caches.match(fallbackDoc).then(c => c || caches.match('./').then(r => r || new Response('Offline', { status: 503 }))))
    )
    return
  }

  // Network-first (bypassing HTTP disk cache) for code assets (.js/.css) so iOS never serves stale scripts
  if (/\.(js|css)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then(resp => {
          if (resp && resp.status === 200) {
            const copy = resp.clone()
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy))
          }
          return resp
        })
        .catch(() => caches.match(event.request).then(c => c || new Response('', { status: 504 })))
    )
    return
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      const network = fetch(event.request).then(resp => {
        if (resp && resp.status === 200) {
          const copy = resp.clone()
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy))
        }
        return resp
      }).catch(() => cached || new Response('', { status: 504 }))
      return cached || network
    })
  )
})

function showWordNotification(payload) {
  const title = payload.title || 'Word Reminder'
  const options = {
    body: payload.body || '',
    icon: '/assets/icon-192.png',
    badge: '/assets/icon-192.png',
    tag: payload.tag || ('word-' + Date.now()),
    renotify: true,
    silent: false,
    data: {
      wordId: payload.wordId || null,
      inviteClassId: payload.inviteClassId || null,
      joinCode: payload.joinCode || null
    }
  }
  return self.registration.showNotification(title, options)
}

self.addEventListener('message', event => {
  const msg = event.data
  if (!msg || !msg.type) return

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting()
  } else if (msg.type === 'SHOW_NOTIFICATION') {
    event.waitUntil(showWordNotification(msg.payload || {}))
  } else if (msg.type === 'SCHEDULE_NOTIFICATION') {
    const delayMs = Math.max(0, Math.min(30000, Number(msg.delayMs) || 5000))
    event.waitUntil(
      new Promise(resolve => setTimeout(resolve, delayMs)).then(() => showWordNotification(msg.payload || {}))
    )
  }
})

// Real Background Web Push (APNs / FCM via Supabase Edge Function)
self.addEventListener('push', event => {
  let payload = {}
  try { payload = event.data ? event.data.json() : {} } catch {
    payload = { title: 'Vocabulum', body: event.data?.text() || 'Time for your daily word.' }
  }
  event.waitUntil(showWordNotification(payload))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const d = event.notification.data || {}
  const wordId = d.wordId
  const inviteClassId = d.inviteClassId
  const targetUrl = inviteClassId
    ? `/?invite=${encodeURIComponent(inviteClassId)}`
    : (wordId ? `/?word=${encodeURIComponent(wordId)}` : '/')

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) {
          if (inviteClassId) client.postMessage({ type: 'OPEN_INVITE', inviteClassId, joinCode: d.joinCode || '' })
          else client.postMessage({ type: 'OPEN_WORD', wordId })
          return client.focus()
        }
      }
      return self.clients.openWindow(targetUrl)
    })
  )
})
