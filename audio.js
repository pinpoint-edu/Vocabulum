;(() => {
const CUSTOM_AUDIO_CACHE = 'vocabulum-piper-audio-v2'
const PIPER_VOICE_ID = 'en_US-lessac-medium'

let audioCtx = null
let activeSourceNode = null
let activeSpeakBtn = null
let audioBufferCache = new Map()
let cachedPiperSlugs = new Set()
let piperSession = null
let piperLoading = null
let toastFn = () => {}

function configure({ showToast } = {}) {
  if (typeof showToast === 'function') toastFn = showToast
}

function pickBestVoice() {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices() || []
  const en = voices.filter(v => /^en[-_]US/i.test(v.lang) || /^en/i.test(v.lang))
  if (!en.length) return null
  const preferred = ['ava', 'zoe', 'samantha', 'nicky', 'aaron', 'siri', 'enhanced', 'premium', 'natural']
  for (const key of preferred) {
    const found = en.find(v => v.name.toLowerCase().includes(key))
    if (found) return found
  }
  return en.find(v => /^en[-_]US/i.test(v.lang)) || en[0]
}

function wordAudioSlug(word) {
  return String(word || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function getAudioCtx() {
  try {
    if ('audioSession' in navigator) {
      navigator.audioSession.type = 'transient'
    }
  } catch {}
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (Ctx) audioCtx = new Ctx()
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function clearMediaSession() {
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
    }
  } catch {}
}

function stopAllAudio() {
  if (activeSourceNode) {
    try { activeSourceNode.onended = null; activeSourceNode.stop(); activeSourceNode.disconnect() } catch {}
    activeSourceNode = null
  }
  if (activeSpeakBtn) {
    activeSpeakBtn.classList.remove('speaking')
    activeSpeakBtn = null
  }
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {})
  }
  clearMediaSession()
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAllAudio()
})
window.addEventListener('pagehide', stopAllAudio)

async function playAudioBuffer(buffer, btn) {
  const ctx = getAudioCtx()
  if (!ctx || !buffer) return false
  stopAllAudio()
  if (ctx.state === 'suspended') {
    try { await ctx.resume() } catch {}
  }
  return new Promise(resolve => {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(ctx.destination)
    activeSourceNode = src
    activeSpeakBtn = btn || null
    if (btn) btn.classList.add('speaking')
    src.onended = () => {
      if (activeSourceNode === src) activeSourceNode = null
      if (btn) btn.classList.remove('speaking')
      if (activeSpeakBtn === btn) activeSpeakBtn = null
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {})
      }
      resolve(true)
    }
    try {
      src.start(0)
    } catch {
      if (btn) btn.classList.remove('speaking')
      resolve(false)
    }
  })
}

async function decodeWavBlob(blob) {
  const ctx = getAudioCtx()
  if (!ctx || !blob) return null
  try {
    const arr = await blob.arrayBuffer()
    return await ctx.decodeAudioData(arr.slice(0))
  } catch {
    return null
  }
}

async function getPiperSession(showProgress = false) {
  if (piperSession) return piperSession
  if (piperLoading) return piperLoading
  piperLoading = (async () => {
    try {
      const tts = await import('https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5')
      let lastPct = -1
      const session = await tts.TtsSession.create({
        voiceId: PIPER_VOICE_ID,
        progress: p => {
          if (!showProgress || !p || !p.total) return
          const pct = Math.min(99, Math.round((p.loaded / p.total) * 100))
          if (pct - lastPct >= 15) {
            lastPct = pct
            toastFn(`Loading voice… ${pct}%`)
          }
        }
      })
      piperSession = session
      return session
    } catch {
      piperLoading = null
      return null
    }
  })()
  return piperLoading
}

async function getCachedPiperBuffer(slug) {
  if (audioBufferCache.has(slug)) return audioBufferCache.get(slug)
  if (!('caches' in window)) return null
  try {
    const cache = await caches.open(CUSTOM_AUDIO_CACHE)
    const match = await cache.match(`./piper-audio/${slug}.wav`)
    if (!match) return null
    const blob = await match.blob()
    const buf = await decodeWavBlob(blob)
    if (buf) audioBufferCache.set(slug, buf)
    return buf
  } catch {
    return null
  }
}

async function loadCachedPiperIndex() {
  if (!('caches' in window)) return
  try {
    const cache = await caches.open(CUSTOM_AUDIO_CACHE)
    const keys = await cache.keys()
    for (const req of keys) {
      const m = req.url.match(/\/piper-audio\/([a-z0-9]+)\.wav$/i)
      if (m) cachedPiperSlugs.add(m[1])
    }
  } catch {}
}

async function savePiperAudio(slug, wavBlob) {
  if (!wavBlob) return null
  if ('caches' in window) {
    try {
      const cache = await caches.open(CUSTOM_AUDIO_CACHE)
      await cache.put(`./piper-audio/${slug}.wav`, new Response(wavBlob, { headers: { 'Content-Type': 'audio/wav' } }))
      cachedPiperSlugs.add(slug)
    } catch {}
  }
  const buf = await decodeWavBlob(wavBlob)
  if (buf) audioBufferCache.set(slug, buf)
  return buf
}

async function generateWordAudio(word, { playNow = false, btn = null, showProgress = false } = {}) {
  const clean = String(word || '').trim()
  const slug = wordAudioSlug(clean)
  if (!slug) return null
  if (playNow) getAudioCtx()

  const cached = await getCachedPiperBuffer(slug)
  if (cached) {
    if (playNow) await playAudioBuffer(cached, btn)
    return cached
  }

  const session = await getPiperSession(showProgress)
  if (session) {
    try {
      const wavBlob = await session.predict(clean)
      const buf = await savePiperAudio(slug, wavBlob)
      if (buf) {
        if (playNow) await playAudioBuffer(buf, btn)
        return buf
      }
    } catch {}
  }
  return null
}

function speakSystem(word, btn) {
  if (!('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(word)
    const best = pickBestVoice()
    if (best) u.voice = best
    u.lang = best?.lang || 'en-US'
    u.rate = 0.92
    if (btn) {
      btn.classList.add('speaking')
      u.onend = u.onerror = () => btn.classList.remove('speaking')
    }
    window.speechSynthesis.speak(u)
  } catch {}
}

async function speakWord(word, btn) {
  const slug = wordAudioSlug(word)
  if (!slug) return
  getAudioCtx()
  if (btn) btn.classList.add('speaking')

  if (audioBufferCache.has(slug)) {
    await playAudioBuffer(audioBufferCache.get(slug), btn)
    return
  }

  if (cachedPiperSlugs.has(slug)) {
    const cached = await getCachedPiperBuffer(slug)
    if (cached) {
      await playAudioBuffer(cached, btn)
      return
    }
  }

  if (piperSession) {
    const generated = await generateWordAudio(word, { playNow: true, btn })
    if (generated) return
  } else {
    getPiperSession(false).then(s => {
      if (s) s.predict(String(word || '').trim()).then(b => savePiperAudio(slug, b)).catch(() => {})
    })
  }

  if (btn) btn.classList.remove('speaking')
  speakSystem(word, btn)
}

window.VOCABULUM_AUDIO = {
  CUSTOM_AUDIO_CACHE,
  configure,
  stopAllAudio,
  loadCachedPiperIndex,
  getPiperSession,
  generateWordAudio,
  speakWord
}
})()
