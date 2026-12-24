;(() => {
const CUSTOM_AUDIO_CACHE = 'vocabulum-piper-audio-v3'
const PIPER_MODEL_CACHE = 'vocabulum-piper-model-v1'
const IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '')
const PIPER_VOICE_ID = IS_IOS ? 'en_US-lessac-low' : 'en_US-lessac-medium'
const SILENT_WAV_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'

let audioCtx = null
let audioUnlocked = false
let htmlAudioEl = null
let htmlAudioUnlocked = false
let activeSourceNode = null
let activeHtmlAudio = null
let activeSpeakBtn = null
let audioBufferCache = new Map()
let audioBlobCache = new Map()
let cachedPiperSlugs = new Set()
let piperSession = null
let piperLoading = null
let piperStatus = 'Idle'
let toastFn = () => {}
let slowMode = false
let readCardState = { wordId: '', phase: 'idle', prog: 0 }

function getReadCardState() {
  return { ...readCardState }
}

function formatSingleWordForPiper(text) {
  const clean = String(text || '').trim()
  if (!clean) return ''
  return /[.!?]$/.test(clean) ? clean : `${clean}.`
}

function setSlowMode(on) {
  slowMode = Boolean(on)
  try {
    if (activeHtmlAudio) {
      activeHtmlAudio.preservesPitch = true
      activeHtmlAudio.webkitPreservesPitch = true
      activeHtmlAudio.mozPreservesPitch = true
      activeHtmlAudio.playbackRate = slowMode ? 0.75 : 1.0
    }
  } catch {}
}

// Pre-warm iOS speechSynthesis voice list
if ('speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices()
    window.speechSynthesis.onvoiceschanged = () => { try { window.speechSynthesis.getVoices() } catch {} }
  } catch {}
}

function configure({ showToast } = {}) {
  if (typeof showToast === 'function') toastFn = showToast
}

function getVoiceStatus() {
  if (piperSession) return 'Piper Neural (Ready)'
  return `iOS Voice + Piper (${piperStatus})`
}

function pickBestVoice() {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices() || []
  const en = voices.filter(v => /^en[-_]US/i.test(v.lang) || /^en/i.test(v.lang))
  if (!en.length) return null
  const preferred = ['ava', 'zoe', 'nicky', 'aaron', 'samantha', 'siri', 'enhanced', 'premium', 'natural']
  for (const key of preferred) {
    const found = en.find(v => v.name.toLowerCase().includes(key))
    if (found) return found
  }
  return en.find(v => /^en[-_]US/i.test(v.lang)) || en[0]
}

function wordAudioSlug(word) {
  return String(word || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function setAudioSessionType(type) {
  try {
    if ('audioSession' in navigator) {
      navigator.audioSession.type = type
    }
  } catch {}
}

function unlockHtmlAudio() {
  try {
    if (!htmlAudioEl) {
      htmlAudioEl = document.createElement('audio')
      htmlAudioEl.setAttribute('playsinline', '')
      htmlAudioEl.preload = 'auto'
    }
    if (!htmlAudioUnlocked) {
      htmlAudioEl.src = SILENT_WAV_URI
      htmlAudioEl.muted = true
      const p = htmlAudioEl.play()
      if (p && typeof p.then === 'function') {
        p.then(() => {
          htmlAudioEl.pause()
          htmlAudioEl.muted = false
          htmlAudioUnlocked = true
        }).catch(() => { htmlAudioEl.muted = false })
      } else {
        htmlAudioEl.muted = false
        htmlAudioUnlocked = true
      }
    }
  } catch {}
  return htmlAudioEl
}

function playBlobViaHtmlAudio(blob, btn) {
  return new Promise(resolve => {
    try {
      const el = unlockHtmlAudio()
      if (!el || !blob) return resolve(false)
      stopCurrentSource()
      const url = URL.createObjectURL(blob)
      el.src = url
      el.muted = false
      el.preservesPitch = true
      el.webkitPreservesPitch = true
      el.playbackRate = slowMode ? 0.75 : 1.0
      activeHtmlAudio = el
      activeSpeakBtn = btn || null
      if (btn) btn.classList.add('speaking')
      const done = ok => {
        el.onended = null
        el.onerror = null
        if (activeHtmlAudio === el) activeHtmlAudio = null
        if (btn) btn.classList.remove('speaking')
        if (activeSpeakBtn === btn) activeSpeakBtn = null
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        resolve(ok)
      }
      el.onended = () => done(true)
      el.onerror = () => done(false)
      const p = el.play()
      if (p && typeof p.catch === 'function') p.catch(() => done(false))
    } catch {
      resolve(false)
    }
  })
}

function getAudioCtx() {
  // 'playback' ensures pronunciation is audible even when iPhone is on Silent/Vibrate
  setAudioSessionType('playback')
  unlockHtmlAudio()
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (Ctx) audioCtx = new Ctx()
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  // Synchronously unlock iOS Safari AudioContext with a 1-sample silent buffer on first tap
  if (audioCtx && !audioUnlocked) {
    try {
      const silent = audioCtx.createBuffer(1, 1, 22050)
      const s = audioCtx.createBufferSource()
      s.buffer = silent
      s.connect(audioCtx.destination)
      s.start(0)
      audioUnlocked = true
    } catch {}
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

function stopCurrentSource() {
  if (activeSourceNode) {
    try { activeSourceNode.onended = null; activeSourceNode.stop(); activeSourceNode.disconnect() } catch {}
    activeSourceNode = null
  }
  if (activeHtmlAudio) {
    try { activeHtmlAudio.pause(); activeHtmlAudio.currentTime = 0 } catch {}
    activeHtmlAudio = null
  }
  if (activeSpeakBtn) {
    activeSpeakBtn.classList.remove('speaking')
    activeSpeakBtn = null
  }
}

function bufferToWavBlob(buffer) {
  const numCh = buffer.numberOfChannels || 1
  const rate = buffer.sampleRate || 22050
  const len = buffer.length
  const dataLen = len * numCh * 2
  const ab = new ArrayBuffer(44 + dataLen)
  const v = new DataView(ab)
  const wr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  wr(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); wr(8, 'WAVE'); wr(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, numCh, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * numCh * 2, true)
  v.setUint16(32, numCh * 2, true); v.setUint16(34, 16, true)
  wr(36, 'data'); v.setUint32(40, dataLen, true)
  const chs = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c))
  let pos = 44
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, chs[c][i]))
      v.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      pos += 2
    }
  }
  return new Blob([ab], { type: 'audio/wav' })
}

async function playSlowPitchPreserved(buffer, btn) {
  try {
    const url = URL.createObjectURL(bufferToWavBlob(buffer))
    const a = new Audio(url)
    a.playbackRate = 0.75
    a.defaultPlaybackRate = 0.75
    a.preservesPitch = true
    a.webkitPreservesPitch = true
    a.mozPreservesPitch = true
    activeHtmlAudio = a
    activeSpeakBtn = btn || null
    if (btn) btn.classList.add('speaking')
    return await new Promise(resolve => {
      const finish = ok => {
        URL.revokeObjectURL(url)
        if (activeHtmlAudio === a) activeHtmlAudio = null
        if (btn) btn.classList.remove('speaking')
        if (activeSpeakBtn === btn) activeSpeakBtn = null
        resolve(ok)
      }
      a.onended = () => finish(true)
      a.onerror = () => finish(false)
      a.play().catch(() => finish(false))
    })
  } catch {
    return false
  }
}

function stopAllAudio() {
  stopCurrentSource()
  if ('speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel()
      }
    } catch {}
  }
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {})
  }
  setAudioSessionType('ambient')
  clearMediaSession()
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAllAudio()
})
window.addEventListener('pagehide', stopAllAudio)

async function playAudioBuffer(buffer, btn) {
  if (!buffer) return false
  // Stop any previous sound WITHOUT suspending audioCtx (suspending blocks playback on iOS Safari!)
  stopCurrentSource()
  // Prefer pitch-preserved HTMLAudio so toggling 0.75x mid-playback never shifts pitch down
  const htmlOk = await playBlobViaHtmlAudio(bufferToWavBlob(buffer), btn)
  if (htmlOk) return true
  const ctx = getAudioCtx()
  if (ctx && ctx.state === 'suspended') {
    try { await ctx.resume() } catch {}
  }
  if (!ctx || ctx.state !== 'running') return false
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
  piperStatus = 'Loading…'
  piperLoading = (async () => {
    const origHCDesc = !self.crossOriginIsolated ? Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency') : null
    try {
      if (!self.crossOriginIsolated) {
        try { Object.defineProperty(navigator, 'hardwareConcurrency', { value: 1, configurable: true }) } catch {}
      }
      const tts = await import('https://esm.sh/@mintplex-labs/piper-tts-web@1.0.5?deps=onnxruntime-web@1.19.2')
      const session = await tts.TtsSession.create({
        voiceId: PIPER_VOICE_ID,
        wasmPaths: {
          onnxWasm: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.19.2/dist/',
          piperData: 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data',
          piperWasm: 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm'
        },
        progress: p => {
          if (!p || !p.total) return
          const pct = Math.min(99, Math.round((p.loaded / p.total) * 100))
          piperStatus = `Loading ${pct}%`
        }
      })
      piperSession = session
      piperStatus = 'Ready'
      return session
    } catch (err) {
      piperLoading = null
      piperStatus = 'iOS Native'
      console.warn('Piper unavailable:', err)
      return null
    } finally {
      if (!self.crossOriginIsolated) {
        try {
          if (origHCDesc) Object.defineProperty(navigator, 'hardwareConcurrency', origHCDesc)
          else delete navigator.hardwareConcurrency
        } catch {}
      }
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
  audioBlobCache.set(slug, wavBlob)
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
    if (playNow) {
      const ok = await playAudioBuffer(cached, btn)
      if (ok) return cached
    } else {
      return cached
    }
  }

  const session = await getPiperSession(showProgress)
  if (session) {
    try {
      const wavBlob = await session.predict(formatSingleWordForPiper(clean))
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
    setAudioSessionType('playback')
    const synth = window.speechSynthesis
    // Only cancel if actively speaking (calling cancel() while idle can silently drop the next speak() on iOS Safari!)
    if (synth.speaking) synth.cancel()
    const u = new SpeechSynthesisUtterance(String(word || '').trim())
    const best = pickBestVoice()
    if (best) u.voice = best
    u.lang = best?.lang || 'en-US'
    u.volume = 1.0
    u.rate = slowMode ? 0.72 : 0.94
    u.pitch = 1.0
    if (btn) {
      btn.classList.add('speaking')
      const done = () => btn.classList.remove('speaking')
      u.onend = done
      u.onerror = done
      setTimeout(done, Math.max(3500, String(word || '').length * 85))
    }
    synth.speak(u)
  } catch {
    if (btn) btn.classList.remove('speaking')
  }
}

function speakWord(word, btn) {
  const clean = String(word || '').trim()
  const slug = wordAudioSlug(clean)
  if (!slug) return
  // Unlock AudioContext synchronously inside the user tap gesture
  getAudioCtx()
  if (btn) btn.classList.add('speaking')

  // 1. In-memory decoded Piper AudioBuffer -> 0ms instant via Web Audio API
  if (audioBufferCache.has(slug)) {
    playAudioBuffer(audioBufferCache.get(slug), btn).then(ok => {
      if (!ok) speakSystem(clean, btn)
    })
    return
  }

  // 2. If Piper isn't warm and not cached, speak SYNCHRONOUSLY with instant native OS voice while warming Piper in background
  if (!piperSession && !cachedPiperSlugs.has(slug)) {
    speakSystem(clean, btn)
    getPiperSession(false).then(s => {
      if (s) s.predict(formatSingleWordForPiper(clean)).then(b => savePiperAudio(slug, b)).catch(() => {})
    })
    return
  }

  // 3. Cached Piper WAV or warm Piper session -> play via unlocked AudioContext
  ;(async () => {
    if (cachedPiperSlugs.has(slug)) {
      const cached = await getCachedPiperBuffer(slug)
      if (cached) {
        const ok = await playAudioBuffer(cached, btn)
        if (ok) return
      }
    }
    if (piperSession) {
      try {
        const wavBlob = await piperSession.predict(formatSingleWordForPiper(clean))
        const buf = await savePiperAudio(slug, wavBlob)
        if (buf) {
          const ok = await playAudioBuffer(buf, btn)
          if (ok) return
        } else if (wavBlob) {
          const ok = await playBlobViaHtmlAudio(wavBlob, btn)
          if (ok) return
        }
      } catch {}
    }
    speakSystem(clean, btn)
  })()
}

function expandPosForSpeech(rawPos) {
  const clean = String(rawPos || '').trim().toLowerCase().replace(/\.+$/, '')
  const map = {
    adj: 'adjective',
    adjective: 'adjective',
    n: 'noun',
    noun: 'noun',
    v: 'verb',
    verb: 'verb',
    adv: 'adverb',
    adverb: 'adverb',
    prep: 'preposition',
    preposition: 'preposition',
    conj: 'conjunction',
    conjunction: 'conjunction',
    pron: 'pronoun',
    pronoun: 'pronoun',
    interj: 'interjection',
    interjection: 'interjection',
    det: 'determiner',
    determiner: 'determiner'
  }
  return map[clean] || String(rawPos || '').replace(/\.+$/, '').trim()
}

function concatBuffersWithPause(ctx, buffers, pauseSec = 0.38) {
  const valid = buffers.filter(Boolean)
  if (!valid.length) return null
  const sr = valid[0].sampleRate || ctx.sampleRate || 22050
  const pauseSamples = Math.round(sr * pauseSec)
  let totalLen = 0
  for (let i = 0; i < valid.length; i++) {
    totalLen += valid[i].length
    if (i < valid.length - 1) totalLen += pauseSamples
  }
  const out = ctx.createBuffer(1, Math.max(1, totalLen), sr)
  const dst = out.getChannelData(0)
  let offset = 0
  for (let i = 0; i < valid.length; i++) {
    dst.set(valid[i].getChannelData(0), offset)
    offset += valid[i].length
    if (i < valid.length - 1) offset += pauseSamples
  }
  return out
}

async function readCardAloud(wordObj, btn) {
  if (!wordObj) return
  const spokenPos = expandPosForSpeech(wordObj.pos)
  const ex = String(wordObj.quote || wordObj.example || '').trim()
  const segments = [
    wordObj.word ? `${wordObj.word}.` : '',
    spokenPos ? `${spokenPos}.` : '',
    wordObj.def || '',
    ex ? `Example. ${ex}` : ''
  ].filter(Boolean)
  if (!segments.length) return

  stopAllAudio()
  const ctx = getAudioCtx()
  const wid = String(wordObj.id || wordObj.word || '')
  const btnId = btn?.id || 'dkReadCardBtn'
  const liveBtn = () => (btn && btn.isConnected) ? btn : (document.getElementById(btnId) || document.getElementById('dkReadCardBtn'))
  const syncBtn = () => {
    const b = liveBtn()
    if (!b) return
    b.classList.toggle('loading', readCardState.phase === 'loading')
    b.classList.toggle('speaking', readCardState.phase === 'speaking')
    b.style.setProperty('--read-prog', `${readCardState.prog}%`)
  }
  const setProg = (pct, phase = readCardState.phase) => {
    readCardState = { wordId: wid, phase, prog: Math.max(0, Math.min(100, Math.round(pct))) }
    syncBtn()
  }
  const clearBtn = () => {
    readCardState = { wordId: '', phase: 'idle', prog: 0 }
    syncBtn()
  }

  setProg(12, 'loading')

  try {
    const sess = piperSession || await getPiperSession(false)
    if (sess && ctx) {
      setProg(22, 'loading')
      const decodedSegs = []
      for (let i = 0; i < segments.length; i++) {
        const wavBlob = await sess.predict(segments[i])
        if (wavBlob) {
          const ab = await wavBlob.arrayBuffer()
          try {
            const dec = await ctx.decodeAudioData(ab.slice(0))
            decodedSegs.push(dec)
          } catch {}
        }
        setProg(22 + ((i + 1) / segments.length) * 76, 'loading')
      }
      const combined = concatBuffersWithPause(ctx, decodedSegs, 0.42)
      if (combined) {
        setProg(100, 'speaking')
        const ok = await playAudioBuffer(combined, liveBtn())
        clearBtn()
        if (ok) return
      }
    }
  } catch {}

  setProg(100, 'speaking')
  speakSystem(segments.join(' ... '), liveBtn())
  setTimeout(clearBtn, Math.max(3800, segments.join(' ').length * 80))
}

window.VOCABULUM_AUDIO = {
  CUSTOM_AUDIO_CACHE,
  PIPER_MODEL_CACHE,
  configure,
  setSlowMode,
  getReadCardState,
  getVoiceStatus,
  stopAllAudio,
  loadCachedPiperIndex,
  getPiperSession,
  generateWordAudio,
  speakWord,
  readCardAloud
}
})()
