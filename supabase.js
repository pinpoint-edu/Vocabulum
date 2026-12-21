;(() => {
const SUPABASE_URL = 'https://yfgrhoshcsmelzbhmxhp.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_UncWOD-QrcjlkILI0jMumQ_iQk_WLhg'
// Paste your VAPID public key here once generated via `npx web-push generate-vapid-keys`
const VAPID_PUBLIC_KEY = 'BPLktDZwHAxhm4MFMv8JHn5JTyFih8BQxBjA5joX_23m2sU0TpZiQ7Ih88ru5RYq0XJXSlfQYirBTbj00BLWlUk'

const SRS_STEPS = [1, 3, 7, 14]

let client = null
let clientPromise = null
let currentUser = null
let authReady = false
let gcToken = ''
try { gcToken = sessionStorage.getItem('vocabulum_gc_token') || '' } catch {}
let lastSyncAt = 0
let syncTimer = null
let onAuthChangeCb = null
let onRecoveryCb = null
let recoveryPending = false
const KNOWN_ACCOUNTS_KEY = 'vocabulum_known_accounts_v1'
const VAULT_DB_NAME = 'vocabulum_secure_vault_v1'
const VAULT_TTL_MS = 7 * 86400000 // 7 days of inactivity decay
let realtimeChannel = null
let teacherRosterChannel = null

const PROD_ORIGIN = 'https://v.demopendium.org'
const GOOGLE_CLIENT_ID = '792371496715-pdj60ps8gogvag2lr8aeg14ngaeb6ilr.apps.googleusercontent.com'
const GOOGLE_ID_AUTH_KEY = 'vocabulum_google_id_auth_v1'

function randomHex(byteLen = 24) {
  const arr = new Uint8Array(byteLen)
  crypto.getRandomValues(arr)
  return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('')
}

async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

async function consumeGoogleIdTokenHash(sb) {
  try {
    const hash = String(window.location.hash || '')
    if (!hash || !hash.includes('id_token=')) return
    const params = new URLSearchParams(hash.replace(/^#/, ''))
    const idToken = params.get('id_token') || ''
    const retState = params.get('state') || ''
    if (!idToken) return

    let saved = null
    try { saved = JSON.parse(sessionStorage.getItem(GOOGLE_ID_AUTH_KEY) || 'null') } catch {}
    if (!saved) {
      try { saved = JSON.parse(localStorage.getItem(GOOGLE_ID_AUTH_KEY) || 'null') } catch {}
    }
    try { sessionStorage.removeItem(GOOGLE_ID_AUTH_KEY) } catch {}
    try { localStorage.removeItem(GOOGLE_ID_AUTH_KEY) } catch {}

    const rawRet = String(saved?.returnPath || '')
    const isAdminRet = rawRet.startsWith('/admin') || rawRet.startsWith('/school-admin')
    const cleanPath = (rawRet && rawRet !== '/login' && rawRet !== '/setup' && !isAdminRet) ? rawRet : '/'
    try { window.history.replaceState(null, '', cleanPath) } catch {}

    if (saved?.state && retState && saved.state !== retState) {
      console.warn('Google ID token state mismatch')
      return
    }
    const payload = { provider: 'google', token: idToken }
    if (saved?.rawNonce) payload.nonce = saved.rawNonce
    const { error } = await sb.auth.signInWithIdToken(payload)
    if (error) {
      console.warn('Google signInWithIdToken failed:', error.message)
      return
    }
    if (isAdminRet && !window.location.pathname.startsWith('/admin') && !window.location.pathname.startsWith('/school-admin')) {
      window.location.replace(rawRet === '/admin/login' ? '/admin' : rawRet)
    }
  } catch (err) {
    console.warn('consumeGoogleIdTokenHash error:', err)
  }
}

async function getClient() {
  if (client) return client
  if (clientPromise) return clientPromise
  clientPromise = (async () => {
    try {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2')
      client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
      await consumeGoogleIdTokenHash(client)
      const { data } = await client.auth.getSession()
      currentUser = data?.session?.user || null
      if (data?.session?.provider_token) {
        gcToken = data.session.provider_token
        try { sessionStorage.setItem('vocabulum_gc_token', gcToken) } catch {}
      }
      authReady = true
      client.auth.onAuthStateChange((event, session) => {
        currentUser = session?.user || null
        if (session?.provider_token) {
          gcToken = session.provider_token
          try { sessionStorage.setItem('vocabulum_gc_token', gcToken) } catch {}
        }
        authReady = true
        if (event === 'PASSWORD_RECOVERY') {
          recoveryPending = true
          if (typeof onRecoveryCb === 'function') onRecoveryCb(currentUser)
        }
        if (typeof onAuthChangeCb === 'function') onAuthChangeCb(currentUser)
      })
      return client
    } catch (err) {
      clientPromise = null
      authReady = true
      console.warn('Supabase client load failed (offline):', err)
      return null
    }
  })()
  return clientPromise
}

function getUser() {
  return currentUser
}

function hasStoredSession() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
        const raw = localStorage.getItem(k)
        if (raw && raw.includes('access_token')) return true
      }
    }
  } catch {}
  return false
}

function isAuthenticated() {
  if (authReady) return Boolean(currentUser)
  return hasStoredSession()
}

function getStatusLabel() {
  if (currentUser) return `Synced (${currentUser.email})`
  return 'Not signed in'
}

async function initAuth(cb) {
  onAuthChangeCb = cb
  const sb = await getClient()
  if (!sb) {
    if (typeof cb === 'function') cb(null)
    return null
  }
  if (typeof cb === 'function') cb(currentUser)
  return currentUser
}

async function signInWithGoogle() {
  const sb = await getClient()
  if (!sb) return { error: 'Offline (cannot reach Supabase).' }

  // On production origin, use direct Google OpenID id_token flow + Supabase signInWithIdToken
  // so Google's consent screen shows v.demopendium.org instead of supabase.co.
  if (window.location.origin === PROD_ORIGIN && window.crypto?.subtle) {
    try {
      const rawNonce = randomHex(24)
      const hashedNonce = await sha256Hex(rawNonce)
      const stateVal = randomHex(16)
      const meta = JSON.stringify({
        rawNonce,
        state: stateVal,
        returnPath: window.location.pathname || '/',
        exp: Date.now() + 600000
      })
      try { sessionStorage.setItem(GOOGLE_ID_AUTH_KEY, meta) } catch {}
      try { localStorage.setItem(GOOGLE_ID_AUTH_KEY, meta) } catch {}
      const params = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        redirect_uri: `${PROD_ORIGIN}/`,
        response_type: 'id_token',
        scope: 'openid email profile',
        nonce: hashedNonce,
        state: stateVal,
        prompt: 'select_account'
      })
      window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
      return { ok: true }
    } catch (e) {
      console.warn('Direct Google ID token redirect failed, falling back to Supabase OAuth:', e)
    }
  }

  const isVercelPreview = /^getvocabulum-.*\.vercel\.app$/i.test(window.location.hostname)
  const redirectTo = isVercelPreview ? `${PROD_ORIGIN}/` : (window.location.origin + window.location.pathname)
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { access_type: 'offline', prompt: 'select_account' }
    }
  })
  if (error) return { error: error.message }
  return { ok: true }
}

const CLASSROOM_SCOPES = [
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.rosters.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.students'
].join(' ')

async function connectGoogleClassroom() {
  const sb = await getClient()
  if (!sb) return { error: 'Offline (cannot reach Supabase).' }
  const isVercelPreview = /^getvocabulum-.*\.vercel\.app$/i.test(window.location.hostname)
  const redirectTo = isVercelPreview ? `${PROD_ORIGIN}/teacher` : (window.location.origin + window.location.pathname)
  try { sessionStorage.setItem('vocabulum_gc_pending', '1') } catch {}
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      scopes: CLASSROOM_SCOPES,
      queryParams: { access_type: 'offline', prompt: 'consent' }
    }
  })
  if (error) return { error: error.message }
  return { ok: true }
}

function getGoogleToken() {
  return gcToken
}

function clearGoogleToken() {
  gcToken = ''
  try { sessionStorage.removeItem('vocabulum_gc_token') } catch {}
}

async function signUp(email, password) {
  const sb = await getClient()
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password })
  if (error) return { error: error.message }
  currentUser = data?.user || null
  return { user: currentUser, needsConfirm: !data?.session }
}

async function signIn(email, password) {
  const sb = await getClient()
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  if (error) return { error: error.message }
  currentUser = data?.user || null
  try {
    const aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal?.data?.nextLevel === 'aal2' && aal?.data?.currentLevel !== 'aal2') {
      return { user: currentUser, mfaRequired: true }
    }
  } catch {}
  return { user: currentUser, mfaRequired: false }
}

async function sendEmailOtp(email) {
  const sb = await getClient()
  const clean = String(email || '').trim().toLowerCase()
  if (!clean || !clean.includes('@')) return { error: 'Enter a valid email address.' }
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  try {
    const { error } = await sb.auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: true }
    })
    if (error) return { error: error.message }
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function verifyEmailOtp(email, code) {
  const sb = await getClient()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanCode = String(code || '').replace(/\s+/g, '').trim()
  if (!cleanEmail || cleanCode.length < 6) return { error: 'Enter the 6-digit code from your email.' }
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  try {
    const { data, error } = await sb.auth.verifyOtp({
      email: cleanEmail,
      token: cleanCode,
      type: 'email'
    })
    if (error) return { error: error.message }
    currentUser = data?.user || data?.session?.user || null
    await saveCurrentSessionToVault()
    return { user: currentUser }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function getAuthMethods() {
  const sb = await getClient()
  if (!sb || !currentUser) return { email: '', identities: [], hasEmailIdentity: false, hasGoogle: false, googleIdentity: null, emailIdentity: null, passkeys: [] }
  try {
    const [{ data: uData }, passkeys] = await Promise.all([
      sb.auth.getUser(),
      listPasskeys().catch(() => [])
    ])
    const user = uData?.user || currentUser
    if (user) currentUser = user
    const identities = Array.isArray(user?.identities) ? user.identities : []
    const googleIdentity = identities.find(i => i.provider === 'google') || null
    const emailIdentity = identities.find(i => i.provider === 'email') || null
    return {
      email: user?.email || '',
      identities,
      hasEmailIdentity: Boolean(emailIdentity),
      hasGoogle: Boolean(googleIdentity),
      googleIdentity,
      emailIdentity,
      passkeys: Array.isArray(passkeys) ? passkeys : []
    }
  } catch {
    return { email: currentUser?.email || '', identities: [], hasEmailIdentity: false, hasGoogle: false, googleIdentity: null, emailIdentity: null, passkeys: [] }
  }
}

async function linkGoogleIdentity() {
  const sb = await getClient()
  if (!sb || !currentUser) return { error: 'Sign in first.' }
  const isVercelPreview = /^getvocabulum-.*\.vercel\.app$/i.test(window.location.hostname)
  const redirectTo = isVercelPreview ? `${PROD_ORIGIN}/settings?tab=auth&linked=google` : `${window.location.origin}/settings?tab=auth&linked=google`
  try {
    const { error } = await sb.auth.linkIdentity({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { access_type: 'offline', prompt: 'select_account' }
      }
    })
    if (error) return { error: error.message }
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function unlinkIdentity(identity) {
  const sb = await getClient()
  if (!sb || !currentUser || !identity) return { error: 'Missing identity.' }
  try {
    const { error } = await sb.auth.unlinkIdentity(identity)
    if (error) return { error: error.message }
    const { data: uData } = await sb.auth.getUser()
    if (uData?.user) currentUser = uData.user
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function updateEmail(newEmail) {
  const sb = await getClient()
  const clean = String(newEmail || '').trim().toLowerCase()
  if (!clean || !clean.includes('@')) return { error: 'Enter a valid email address.' }
  if (!sb || !currentUser) return { error: 'Sign in first.' }
  try {
    const { error } = await sb.auth.updateUser({ email: clean })
    if (error) return { error: error.message }
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function sendSecurityNotification(type = 'password_changed') {
  const sb = await getClient()
  if (!sb) return
  try {
    const { data: sess } = await sb.auth.getSession()
    const token = sess?.session?.access_token
    if (!token) return
    const ua = navigator.userAgent || ''
    const device = /iPhone|iPad/i.test(ua) ? 'iPhone / iPad' : (/CrOS/i.test(ua) ? 'Chromebook' : (/Mac/i.test(ua) ? 'Mac' : (/Win/i.test(ua) ? 'Windows PC' : 'Web Browser')))
    await fetch(`${SUPABASE_URL}/functions/v1/send-security-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ type, device })
    })
  } catch {}
}

function isPasskeySupported() {
  return Boolean(window.PublicKeyCredential && navigator.credentials && typeof navigator.credentials.create === 'function')
}

function b64uToBuf(b64u) {
  const s = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/')
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4))
  const bin = atob(s + pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

function bufToB64u(buf) {
  const bytes = new Uint8Array(buf)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function callPasskeyFn(payload, requireAuth = false) {
  const headers = { 'Content-Type': 'application/json' }
  if (requireAuth) {
    const sb = await getClient()
    const { data: sess } = sb ? await sb.auth.getSession() : { data: null }
    const token = sess?.session?.access_token
    if (!token) return { error: 'Sign in first.' }
    headers['Authorization'] = `Bearer ${token}`
  }
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/passkeys`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  })
  const out = await resp.json().catch(() => ({}))
  if (!resp.ok) return { error: out?.error || 'Passkey request failed.' }
  return out
}

async function listPasskeys() {
  if (!currentUser) return []
  const res = await callPasskeyFn({ action: 'list' }, true)
  return Array.isArray(res?.passkeys) ? res.passkeys : []
}

async function registerPasskey(customName = '') {
  if (!isPasskeySupported()) return { error: 'Passkeys are not supported on this browser.' }
  if (!currentUser) return { error: 'Sign in first to add a passkey.' }
  try {
    const optRes = await callPasskeyFn({ action: 'register-options' }, true)
    if (optRes.error || !optRes.options) return { error: optRes.error || 'Could not start passkey setup.' }
    const o = optRes.options
    const publicKey = {
      ...o,
      challenge: b64uToBuf(o.challenge),
      user: { ...o.user, id: b64uToBuf(o.user.id) },
      excludeCredentials: (o.excludeCredentials || []).map(c => ({ ...c, id: b64uToBuf(c.id) }))
    }
    const cred = await navigator.credentials.create({ publicKey })
    if (!cred) return { error: 'Passkey creation cancelled.' }
    const ua = navigator.userAgent || ''
    const autoName = /iPhone/i.test(ua) ? 'iPhone Passkey' : (/iPad/i.test(ua) ? 'iPad Passkey' : (/CrOS/i.test(ua) ? 'Chromebook Passkey' : (/Mac/i.test(ua) ? 'Mac Passkey' : (/Win/i.test(ua) ? 'Windows Hello' : 'Device Passkey'))))
    const response = {
      id: cred.id,
      rawId: bufToB64u(cred.rawId),
      type: cred.type,
      clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {},
      response: {
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        attestationObject: bufToB64u(cred.response.attestationObject),
        transports: cred.response.getTransports ? cred.response.getTransports() : []
      }
    }
    const verRes = await callPasskeyFn({
      action: 'register-verify',
      response,
      deviceName: (customName || '').trim() || autoName
    }, true)
    if (verRes.error) return { error: verRes.error }
    return { ok: true, id: verRes.id }
  } catch (e) {
    if (e?.name === 'NotAllowedError') return { error: 'Passkey setup cancelled.' }
    return { error: String(e?.message || e) }
  }
}

async function deletePasskey(id) {
  if (!id) return { error: 'Missing passkey id.' }
  return await callPasskeyFn({ action: 'delete', id }, true)
}

async function signInWithPasskey() {
  if (!isPasskeySupported()) return { error: 'Passkeys are not supported on this browser.' }
  try {
    const optRes = await callPasskeyFn({ action: 'login-options' }, false)
    if (optRes.error || !optRes.options) return { error: optRes.error || 'Could not start passkey sign-in.' }
    const o = optRes.options
    const publicKey = {
      ...o,
      challenge: b64uToBuf(o.challenge),
      allowCredentials: (o.allowCredentials || []).map(c => ({ ...c, id: b64uToBuf(c.id) }))
    }
    const cred = await navigator.credentials.get({ publicKey })
    if (!cred) return { error: 'Passkey sign-in cancelled.' }
    const response = {
      id: cred.id,
      rawId: bufToB64u(cred.rawId),
      type: cred.type,
      clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {},
      response: {
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        authenticatorData: bufToB64u(cred.response.authenticatorData),
        signature: bufToB64u(cred.response.signature),
        userHandle: cred.response.userHandle ? bufToB64u(cred.response.userHandle) : null
      }
    }
    const verRes = await callPasskeyFn({
      action: 'login-verify',
      challenge: o.challenge,
      response
    }, false)
    if (verRes.error || !verRes.token_hash) return { error: verRes.error || 'Passkey verification failed.' }
    const sb = await getClient()
    if (!sb) return { error: 'Offline - cannot reach Supabase.' }
    const { data, error } = await sb.auth.verifyOtp({
      token_hash: verRes.token_hash,
      type: 'magiclink'
    })
    if (error) return { error: error.message }
    currentUser = data?.user || data?.session?.user || null
    await saveCurrentSessionToVault()
    return { user: currentUser }
  } catch (e) {
    if (e?.name === 'NotAllowedError') return { error: 'Passkey sign-in cancelled.' }
    return { error: String(e?.message || e) }
  }
}

async function getMfaStatus() {
  const sb = await getClient()
  if (!sb || !currentUser) return { enabled: false, factorId: '', needsVerification: false }
  try {
    const [{ data: factors }, { data: aal }] = await Promise.all([
      sb.auth.mfa.listFactors(),
      sb.auth.mfa.getAuthenticatorAssuranceLevel()
    ])
    const verified = (factors?.totp || []).find(f => f.status === 'verified')
    return {
      enabled: Boolean(verified),
      factorId: verified?.id || '',
      needsVerification: Boolean(aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2')
    }
  } catch {
    return { enabled: false, factorId: '', needsVerification: false }
  }
}

async function enrollMfa() {
  const sb = await getClient()
  if (!sb || !currentUser) return { error: 'Sign in first to set up 2FA.' }
  try {
    const { data: existing } = await sb.auth.mfa.listFactors()
    for (const f of (existing?.totp || [])) {
      if (f.status !== 'verified') {
        try { await sb.auth.mfa.unenroll({ factorId: f.id }) } catch {}
      }
    }
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Vocabulum Authenticator' })
    if (error) return { error: error.message }
    let qr = data.totp?.qr_code || ''
    if (qr.startsWith('data:image/svg+xml;utf-8,<svg') || qr.startsWith('data:image/svg+xml;utf8,<svg')) {
      const rawSvg = qr.slice(qr.indexOf('<svg'))
      qr = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(rawSvg)}`
    }
    return {
      factorId: data.id,
      qrCode: qr,
      secret: data.totp?.secret || ''
    }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function verifyMfaEnrollment(factorId, code) {
  const sb = await getClient()
  const clean = String(code || '').replace(/\s+/g, '').trim()
  if (!sb || !factorId || clean.length < 6) return { error: 'Enter the 6-digit code from your authenticator app.' }
  try {
    const { data: ch, error: chErr } = await sb.auth.mfa.challenge({ factorId })
    if (chErr) return { error: chErr.message }
    const { error: vErr } = await sb.auth.mfa.verify({ factorId, challengeId: ch.id, code: clean })
    if (vErr) return { error: vErr.message }
    sendSecurityNotification('mfa_enabled')
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function unenrollMfa(factorId) {
  const sb = await getClient()
  if (!sb || !factorId) return { error: 'No active 2FA factor found.' }
  try {
    const { error } = await sb.auth.mfa.unenroll({ factorId })
    if (error) return { error: error.message }
    sendSecurityNotification('mfa_disabled')
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function verifyMfaSignIn(code) {
  const sb = await getClient()
  const clean = String(code || '').replace(/\s+/g, '').trim()
  if (!sb || clean.length < 6) return { error: 'Enter the 6-digit code from your authenticator app.' }
  try {
    const { data: factors } = await sb.auth.mfa.listFactors()
    const verified = (factors?.totp || []).find(f => f.status === 'verified')
    if (!verified) return { error: 'No verified authenticator found.' }
    const { data: ch, error: chErr } = await sb.auth.mfa.challenge({ factorId: verified.id })
    if (chErr) return { error: chErr.message }
    const { error: vErr } = await sb.auth.mfa.verify({ factorId: verified.id, challengeId: ch.id, code: clean })
    if (vErr) return { error: vErr.message }
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function updatePassword(newPassword) {
  const sb = await getClient()
  if (!sb || !currentUser) return { error: 'Sign in first to change your password.' }
  if (!newPassword || newPassword.length < 6) return { error: 'Password must be at least 6 characters.' }
  const { error } = await sb.auth.updateUser({ password: newPassword })
  if (error) return { error: error.message }
  recoveryPending = false
  sendSecurityNotification('password_changed')
  return { ok: true }
}

async function sendPasswordResetCode(email) {
  const sb = await getClient()
  const clean = String(email || '').trim().toLowerCase()
  if (!clean || !clean.includes('@')) return { error: 'Enter a valid email address.' }
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  try {
    const redirectTo = `${window.location.origin}/login`
    const { error } = await sb.auth.resetPasswordForEmail(clean, { redirectTo })
    if (error) return { error: error.message }
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function verifyResetCodeAndSetPassword(email, code, newPassword) {
  const sb = await getClient()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanCode = String(code || '').replace(/\s+/g, '').trim()
  if (!cleanEmail || !cleanCode) return { error: 'Enter your email and reset code.' }
  if (!newPassword || newPassword.length < 6) return { error: 'Password must be at least 6 characters.' }
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  try {
    const { data, error } = await sb.auth.verifyOtp({ email: cleanEmail, token: cleanCode, type: 'recovery' })
    if (error) return { error: error.message }
    currentUser = data?.user || data?.session?.user || currentUser
    const upd = await sb.auth.updateUser({ password: newPassword })
    if (upd.error) return { error: upd.error.message }
    recoveryPending = false
    sendSecurityNotification('password_changed')
    return { ok: true, user: currentUser }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

function onPasswordRecovery(cb) {
  onRecoveryCb = cb
  if (recoveryPending && typeof cb === 'function') cb(currentUser)
}

// Non-sensitive local account list (email + display metadata only; NEVER stores passwords or tokens)
function getKnownAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(KNOWN_ACCOUNTS_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter(a => a && a.email) : []
  } catch {
    return []
  }
}

function rememberKnownAccount(info) {
  const email = String(info?.email || '').trim().toLowerCase()
  if (!email) return
  try {
    const list = getKnownAccounts().filter(a => a.email !== email)
    list.unshift({
      email,
      name: String(info?.name || '').trim(),
      username: String(info?.username || '').trim(),
      avatar: String(info?.avatar || ''),
      lastUsedAt: Date.now()
    })
    localStorage.setItem(KNOWN_ACCOUNTS_KEY, JSON.stringify(list.slice(0, 6)))
  } catch {}
}

function forgetKnownAccount(email) {
  const clean = String(email || '').trim().toLowerCase()
  try {
    const list = getKnownAccounts().filter(a => a.email !== clean)
    localStorage.setItem(KNOWN_ACCOUNTS_KEY, JSON.stringify(list))
  } catch {}
  removeVaultAccount(clean)
}

/* ---------- Encrypted On-Device Account Vault (Non-Extractable Web Crypto AES-GCM + IndexedDB, 7-Day Inactivity Decay) ---------- */
function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window) || !window.crypto?.subtle) return resolve(null)
    const req = indexedDB.open(VAULT_DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys')
      if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null)
  })
}

async function getVaultKey(db) {
  if (!db) return null
  const existing = await new Promise(res => {
    const tx = db.transaction('keys', 'readonly')
    const r = tx.objectStore('keys').get('master')
    r.onsuccess = () => res(r.result || null)
    r.onerror = () => res(null)
  })
  if (existing) return existing
  // extractable: false -> raw key bytes CANNOT be exported or inspected even from DevTools console
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  await new Promise(res => {
    const tx = db.transaction('keys', 'readwrite')
    tx.objectStore('keys').put(key, 'master')
    tx.oncomplete = () => res(true)
    tx.onerror = () => res(false)
  })
  return key
}

async function pruneExpiredVaultAccounts() {
  try {
    const db = await openVaultDb()
    if (!db) return
    const now = Date.now()
    await new Promise(res => {
      const tx = db.transaction('sessions', 'readwrite')
      const store = tx.objectStore('sessions')
      const cursorReq = store.openCursor()
      cursorReq.onsuccess = e => {
        const cur = e.target.result
        if (!cur) return
        if (!cur.value?.lastUsedAt || (now - cur.value.lastUsedAt) > VAULT_TTL_MS) {
          cur.delete()
        }
        cur.continue()
      }
      tx.oncomplete = () => res(true)
      tx.onerror = () => res(false)
    })
  } catch {}
}

async function saveCurrentSessionToVault() {
  try {
    if (localStorage.getItem('vocabulum_shared_device') === '1') return false
    const sb = await getClient()
    if (!sb) return false
    const { data } = await sb.auth.getSession()
    const sess = data?.session
    const email = String(sess?.user?.email || '').trim().toLowerCase()
    if (!email || !sess?.refresh_token || !sess?.access_token) return false
    const db = await openVaultDb()
    const key = await getVaultKey(db)
    if (!db || !key) return false
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const plain = new TextEncoder().encode(JSON.stringify({
      access_token: sess.access_token,
      refresh_token: sess.refresh_token
    }))
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
    await new Promise(res => {
      const tx = db.transaction('sessions', 'readwrite')
      tx.objectStore('sessions').put({ iv: Array.from(iv), ct: Array.from(new Uint8Array(ct)), lastUsedAt: Date.now() }, email)
      tx.oncomplete = () => res(true)
      tx.onerror = () => res(false)
    })
    return true
  } catch {
    return false
  }
}

async function removeVaultAccount(email) {
  const clean = String(email || '').trim().toLowerCase()
  if (!clean) return
  try {
    const db = await openVaultDb()
    if (!db) return
    await new Promise(res => {
      const tx = db.transaction('sessions', 'readwrite')
      tx.objectStore('sessions').delete(clean)
      tx.oncomplete = () => res(true)
      tx.onerror = () => res(false)
    })
  } catch {}
}

async function switchToVaultAccount(email) {
  const clean = String(email || '').trim().toLowerCase()
  if (!clean) return { ok: false, expired: false }
  try {
    await saveCurrentSessionToVault()
    const db = await openVaultDb()
    const key = await getVaultKey(db)
    if (!db || !key) return { ok: false, expired: false }
    const rec = await new Promise(res => {
      const tx = db.transaction('sessions', 'readonly')
      const r = tx.objectStore('sessions').get(clean)
      r.onsuccess = () => res(r.result || null)
      r.onerror = () => res(null)
    })
    if (!rec || !rec.ct || !rec.iv) return { ok: false, expired: false }
    if (!rec.lastUsedAt || (Date.now() - rec.lastUsedAt) > VAULT_TTL_MS) {
      await removeVaultAccount(clean)
      return { ok: false, expired: true }
    }
    const decBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(rec.iv) },
      key,
      new Uint8Array(rec.ct)
    )
    const tokens = JSON.parse(new TextDecoder().decode(decBuf))
    const sb = await getClient()
    if (!sb || !tokens?.refresh_token) return { ok: false, expired: false }
    const { data, error } = await sb.auth.setSession({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token
    })
    if (error || !data?.session?.user) {
      await removeVaultAccount(clean)
      return { ok: false, expired: true }
    }
    currentUser = data.session.user
    await saveCurrentSessionToVault()
    return { ok: true, user: currentUser }
  } catch {
    await removeVaultAccount(clean)
    return { ok: false, expired: true }
  }
}

async function deleteAccount() {
  const sb = await getClient()
  if (!sb || !currentUser) return { error: 'Sign in first to delete your account.' }
  try {
    const { error } = await sb.rpc('delete_my_account')
    if (error) return { error: error.message }
    try { await sb.auth.signOut() } catch {}
    currentUser = null
    clearGoogleToken()
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function signOut() {
  currentUser = null
  authReady = true
  clearGoogleToken()
  try {
    const keys = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) keys.push(k)
    }
    keys.forEach(k => localStorage.removeItem(k))
  } catch {}
  const sb = await getClient()
  if (!sb) return
  if (realtimeChannel) {
    try { sb.removeChannel(realtimeChannel) } catch {}
    realtimeChannel = null
  }
  await sb.auth.signOut().catch(() => {})
  currentUser = null
}

async function pushUserState(state) {
  if (state?.localOnlyGuest || state?.parentConsentPending) return { ok: false, skipped: true }
  const sb = await getClient()
  if (!sb || !currentUser) return { ok: false }
  try {
    const isConsumer = state.accountOrigin === 'consumer'
    const payload = {
      user_id: currentUser.id,
      email: currentUser.email || '',
      first_name: state.profile?.firstName || '',
      last_name: state.profile?.lastName || '',
      username: state.profile?.username || '',
      role: state.role || 'student',
      school: isConsumer ? '' : (state.profile?.school || ''),
      age_group: state.profile?.ageGroup || 'Intermediate',
      state_json: { ...state, accountOrigin: isConsumer ? 'consumer' : 'school_managed' },
      updated_at: new Date().toISOString()
    }
    const { error } = await sb.from('user_profiles').upsert(payload, { onConflict: 'user_id' })
    if (error) return { ok: false, error: error.message }
    lastSyncAt = Date.now()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

function schedulePushState(state) {
  if (!currentUser) return
  clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    pushUserState(state).catch(() => {})
  }, 1200)
}

async function pullUserState() {
  const sb = await getClient()
  if (!sb || !currentUser) return null
  try {
    const { data, error } = await sb
      .from('user_profiles')
      .select('state_json, updated_at')
      .eq('user_id', currentUser.id)
      .maybeSingle()
    if (error || !data?.state_json) return null
    return data.state_json
  } catch {
    return null
  }
}

function makeJoinCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

function getRemoteClassId(localClassId) {
  if (!currentUser) return localClassId
  return `${currentUser.id.slice(0, 8)}-${localClassId}`
}

async function publishTeacherClass(cls, books, customWords, school = '', sharedSets = []) {
  const sb = await getClient()
  if (!sb || !currentUser || !cls) return { ok: false }
  try {
    const code = (cls.joinCode || makeJoinCode()).toUpperCase()
    const remoteId = getRemoteClassId(cls.id)
    const payload = {
      id: remoteId,
      join_code: code,
      teacher_id: currentUser.id,
      name: cls.name,
      school: school || '',
      subject: cls.subject || '',
      color: cls.color || 'terracotta',
      sync_group: '',
      books_json: books || [],
      custom_words_json: customWords || [],
      roster_json: Array.isArray(cls.roster) ? cls.roster : [],
      co_teachers_json: Array.isArray(cls.coTeachers) ? cls.coTeachers : [],
      sets_json: Array.isArray(sharedSets) ? sharedSets : [],
      units_json: Array.isArray(cls.units) ? cls.units : [],
      join_locked: Boolean(cls.joinLocked),
      updated_at: new Date().toISOString()
    }
    const { error } = await sb.from('classes').upsert(payload, { onConflict: 'id' })
    if (error) return { ok: false, error: error.message }
    return { ok: true, joinCode: code, remoteId }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

async function fetchCoTaughtClasses(email) {
  const sb = await getClient()
  const clean = String(email || currentUser?.email || '').trim().toLowerCase()
  if (!sb || !clean) return []
  try {
    const { data, error } = await sb
      .from('classes')
      .select('id, join_code, teacher_id, name, school, subject, color, join_locked, books_json, custom_words_json, roster_json, co_teachers_json, sets_json, units_json, updated_at')
      .neq('teacher_id', currentUser?.id || '00000000-0000-0000-0000-000000000000')
    if (error || !Array.isArray(data)) return []
    return data.filter(row =>
      Array.isArray(row.co_teachers_json) &&
      row.co_teachers_json.some(ct => String(ct?.email || '').trim().toLowerCase() === clean)
    )
  } catch {
    return []
  }
}

async function deleteTeacherClass(localClassId) {
  const sb = await getClient()
  if (!sb || !currentUser || !localClassId) return { ok: false }
  try {
    const remoteId = getRemoteClassId(localClassId)
    try { await sb.from('word_progress').delete().eq('class_id', remoteId) } catch {}
    try { await sb.from('class_memberships').delete().eq('class_id', remoteId) } catch {}
    const { error } = await sb.from('classes').delete().eq('id', remoteId).eq('teacher_id', currentUser.id)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

async function fetchStudentClassProgress(remoteClassId, studentUserId) {
  const sb = await getClient()
  if (!sb || !currentUser || !remoteClassId || !studentUserId) return []
  try {
    const { data, error } = await sb
      .from('word_progress')
      .select('word_id, word, attempts, correct_count, mastered, updated_at')
      .eq('class_id', remoteClassId)
      .eq('user_id', studentUserId)
      .order('updated_at', { ascending: false })
    if (error || !Array.isArray(data)) return []
    return data
  } catch {
    return []
  }
}

async function fetchClassRoster(remoteClassId) {
  const sb = await getClient()
  if (!sb || !currentUser || !remoteClassId) return []
  try {
    const { data, error } = await sb.rpc('get_class_roster', { p_class_id: remoteClassId })
    if (error || !Array.isArray(data)) return []
    return data.map(r => ({
      userId: r.user_id,
      email: (r.email || '').toLowerCase(),
      name: [r.first_name, r.last_name].filter(Boolean).join(' ').trim() || r.username || (r.email || '').split('@')[0] || 'Student',
      username: r.username || '',
      avatar: r.avatar || '',
      source: 'joined',
      removed: false
    }))
  } catch {
    return []
  }
}

async function isUsernameAvailable(username) {
  const clean = String(username || '').trim().replace(/^@+/, '').toLowerCase()
  if (!clean || clean.length < 2) return false
  const sb = await getClient()
  if (!sb) return true
  try {
    const { data, error } = await sb.rpc('is_username_available', { p_username: clean })
    if (error) return true
    return Boolean(data)
  } catch {
    return true
  }
}

async function lookupStudentByIdentifier(query) {
  const sb = await getClient()
  const clean = String(query || '').trim()
  if (!sb || !currentUser || !clean) return null
  try {
    const { data, error } = await sb.rpc('lookup_student_by_identifier', { p_query: clean })
    if (error || !Array.isArray(data) || !data[0]) return null
    const r = data[0]
    return {
      userId: r.user_id,
      email: (r.email || '').toLowerCase(),
      name: [r.first_name, r.last_name].filter(Boolean).join(' ').trim() || r.username || (r.email || '').split('@')[0] || 'Student',
      username: r.username || '',
      avatar: r.avatar || ''
    }
  } catch {
    return null
  }
}

async function leaveStudentClass(remoteClassId) {
  const sb = await getClient()
  if (!sb || !currentUser || !remoteClassId) return { ok: false }
  try {
    await sb.from('class_memberships').delete().eq('class_id', remoteClassId).eq('student_id', currentUser.id)
    return { ok: true }
  } catch {
    return { ok: false }
  }
}

async function syncStudentRemoteClasses(joinedClassIds, studentEmail, declinedInviteIds = [], handledInvites = {}) {
  const sb = await getClient()
  if (!sb) return null
  const ids = (joinedClassIds || []).filter(Boolean)
  const idSet = new Set(ids)
  const declinedSet = new Set((declinedInviteIds || []).filter(Boolean))
  const handled = handledInvites && typeof handledInvites === 'object' ? handledInvites : {}
  const email = String(studentEmail || '').trim().toLowerCase()
  const activeRows = new Map()
  const pendingInvites = []
  try {
    if (ids.length) {
      const { data } = await sb
        .from('classes')
        .select('id, join_code, name, school, color, books_json, custom_words_json, roster_json, sets_json, units_json')
        .in('id', ids)
      for (const row of (data || [])) {
        const roster = Array.isArray(row.roster_json) ? row.roster_json : []
        const removed = email && roster.some(r => r && r.removed && String(r.email || '').trim().toLowerCase() === email)
        if (!removed) activeRows.set(row.id, row)
      }
    }
    if (email) {
      const { data: withRoster } = await sb
        .from('classes')
        .select('id, join_code, name, school, color, books_json, custom_words_json, roster_json, sets_json, units_json')
        .not('roster_json', 'eq', '[]')
        .limit(200)
      for (const row of (withRoster || [])) {
        if (idSet.has(row.id)) continue
        const roster = Array.isArray(row.roster_json) ? row.roster_json : []
        const entry = roster.find(r => r && !r.removed && String(r.email || '').trim().toLowerCase() === email)
        if (entry) {
          const invTs = Number(entry.invitedAt || 0)
          const handledTs = Number(handled[row.id] || 0)
          if (declinedSet.has(row.id) && (!invTs || invTs <= handledTs)) continue
          if (handledTs && (!invTs || invTs <= handledTs)) continue
          const teacherName = entry.teacherName || (Array.isArray(row.books_json) && row.books_json[0]?.teacherName) || 'Teacher'
          pendingInvites.push({
            id: row.id,
            name: row.name,
            code: row.join_code || '',
            school: row.school || '',
            color: row.color || 'terracotta',
            teacherName,
            invitedAt: invTs || Date.now()
          })
        }
      }
    }
    return { activeClasses: [...activeRows.values()], pendingInvites }
  } catch {
    return null
  }
}

async function sendClassInvitePush({ email, classId, className, teacherName, joinCode }) {
  if (!email) return { ok: false }
  try {
    const resp = await fetch(`${SUPABASE_URL}/functions/v1/send-reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        invite: true,
        email: String(email).trim().toLowerCase(),
        classId: classId || '',
        className: className || 'Class',
        teacherName: teacherName || 'Your teacher',
        joinCode: joinCode || ''
      })
    })
    return await resp.json().catch(() => ({ ok: resp.ok }))
  } catch {
    return { ok: false }
  }
}

async function joinClassByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (code.length < 4) return { error: 'Enter a valid 6-character class code.' }
  const sb = await getClient()
  if (!sb) return { error: 'Offline - cannot reach Supabase.' }
  try {
    const { data, error } = await sb
      .from('classes')
      .select('id, join_code, name, school, color, join_locked, books_json, custom_words_json, roster_json, sets_json')
      .eq('join_code', code)
      .maybeSingle()
    if (error) return { error: error.message }
    if (!data) return { error: `No class found for code "${code}".` }
    if (data.join_locked) return { error: 'This class is currently locked by the teacher.' }
    if (currentUser) {
      try {
        await sb.from('class_memberships')
          .upsert({ class_id: data.id, student_id: currentUser.id }, { onConflict: 'class_id,student_id' })
      } catch {}
    }
    return { cls: data }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

/* ---------- Live Supabase Realtime: Teacher <-> Student Live Sync ---------- */
async function subscribeToJoinedClasses(classIds, onClassUpdate, onClassDelete, onRosterChange) {
  const sb = await getClient()
  const ids = (classIds || []).filter(Boolean)
  if (!sb) return
  if (realtimeChannel) {
    try { sb.removeChannel(realtimeChannel) } catch {}
    realtimeChannel = null
  }
  if (!ids.length) return
  const idSet = new Set(ids)
  realtimeChannel = sb
    .channel('vocabulum-live-classes')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'classes' }, payload => {
      const row = payload?.new
      if (row && idSet.has(row.id) && typeof onClassUpdate === 'function') {
        onClassUpdate(row)
      }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'classes' }, payload => {
      const oldRow = payload?.old
      if (oldRow && idSet.has(oldRow.id) && typeof onClassDelete === 'function') {
        onClassDelete(oldRow.id)
      }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'class_memberships' }, payload => {
      const cid = payload?.new?.class_id || payload?.old?.class_id
      if (cid && idSet.has(cid) && typeof onRosterChange === 'function') {
        onRosterChange(cid)
      }
    })
    .subscribe()
}

async function subscribeToTeacherRosters(remoteClassIds, onRosterChange) {
  const sb = await getClient()
  const ids = (remoteClassIds || []).filter(Boolean)
  if (!sb) return
  if (teacherRosterChannel) {
    try { sb.removeChannel(teacherRosterChannel) } catch {}
    teacherRosterChannel = null
  }
  if (!ids.length) return
  const idSet = new Set(ids)
  teacherRosterChannel = sb
    .channel('vocabulum-teacher-rosters')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'class_memberships' }, payload => {
      const cid = payload?.new?.class_id || payload?.old?.class_id
      if (cid && idSet.has(cid) && typeof onRosterChange === 'function') {
        onRosterChange(cid)
      }
    })
    .subscribe()
}

/* ---------- Real Spaced Repetition & Class Mastery Analytics ---------- */
function computeNextSrs(prev, isCorrect) {
  const attempts = (prev?.attempts || 0) + 1
  const correctCount = (prev?.correctCount || 0) + (isCorrect ? 1 : 0)
  let intervalDays = 1
  if (isCorrect) {
    const curIdx = SRS_STEPS.indexOf(prev?.intervalDays || 0)
    intervalDays = SRS_STEPS[Math.min(SRS_STEPS.length - 1, curIdx + 1)]
  }
  const mastered = isCorrect && correctCount >= 2
  const nextReviewAt = Date.now() + intervalDays * 24 * 60 * 60 * 1000
  return { attempts, correctCount, mastered, intervalDays, nextReviewAt }
}

async function syncWordProgress(wordObj, srsRecord, remoteClassId = '') {
  const sb = await getClient()
  if (!sb || !currentUser || !wordObj) return
  try {
    await sb.from('word_progress').upsert({
      user_id: currentUser.id,
      word_id: wordObj.id,
      word: wordObj.word,
      class_id: remoteClassId || '',
      attempts: srsRecord.attempts,
      correct_count: srsRecord.correctCount,
      mastered: srsRecord.mastered,
      interval_days: srsRecord.intervalDays,
      next_review_at: new Date(srsRecord.nextReviewAt).toISOString(),
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,word_id' })
  } catch {}
}

async function fetchClassMastery(localClassIds) {
  const sb = await getClient()
  if (!sb || !currentUser) return []
  const remoteIds = (localClassIds || []).map(getRemoteClassId)
  if (!remoteIds.length) return []
  try {
    const { data, error } = await sb
      .from('word_progress')
      .select('word_id, word, attempts, correct_count, mastered, user_id')
      .in('class_id', remoteIds)
    if (error || !data?.length) return []
    const byWord = new Map()
    for (const r of data) {
      const key = r.word.toLowerCase()
      if (!byWord.has(key)) byWord.set(key, { word: r.word, students: 0, mastered: 0, attempts: 0, correct: 0 })
      const agg = byWord.get(key)
      agg.students += 1
      if (r.mastered) agg.mastered += 1
      agg.attempts += r.attempts || 0
      agg.correct += r.correct_count || 0
    }
    return [...byWord.values()]
      .map(a => ({
        ...a,
        masteryPct: a.students ? Math.round((a.mastered / a.students) * 100) : 0,
        missPct: a.attempts ? Math.round(((a.attempts - a.correct) / a.attempts) * 100) : 0
      }))
      .sort((a, b) => a.masteryPct - b.masteryPct)
  } catch {
    return []
  }
}

/* ---------- Real Background iOS Web Push Subscription (VAPID) ---------- */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

let lastPushSyncTimer = null
let pushSubscribed = false

async function registerWebPush(swReg, reminders) {
  if (!('PushManager' in window) || !('serviceWorker' in navigator) || !currentUser || !VAPID_PUBLIC_KEY) {
    return { ok: false, error: 'Push unavailable or not signed in' }
  }
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
    return { ok: false, error: 'Notification permission not granted' }
  }
  const sb = await getClient()
  if (!sb) return { ok: false, error: 'Offline' }
  try {
    const reg = swReg || (await navigator.serviceWorker.ready)
    if (!reg || !reg.pushManager) return { ok: false, error: 'Service worker not ready' }

    const appKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    let sub = await reg.pushManager.getSubscription()
    if (sub) {
      // Re-subscribe if existing subscription used a different VAPID key
      const existingKey = sub.options?.applicationServerKey
      if (existingKey) {
        const cur = new Uint8Array(existingKey)
        const mismatch = cur.length !== appKey.length || cur.some((b, i) => b !== appKey[i])
        if (mismatch) {
          await sub.unsubscribe().catch(() => {})
          sub = null
        }
      }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appKey
      })
    }
    const subJson = sub.toJSON()
    const { error } = await sb.from('push_subscriptions').upsert({
      user_id: currentUser.id,
      endpoint: sub.endpoint,
      subscription_json: subJson,
      reminders_json: reminders || [],
      timezone_offset_min: new Date().getTimezoneOffset(),
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,endpoint' })
    if (error) return { ok: false, error: error.message }
    pushSubscribed = true
    return { ok: true, endpoint: sub.endpoint }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

function schedulePushSync(swReg, reminders) {
  clearTimeout(lastPushSyncTimer)
  lastPushSyncTimer = setTimeout(() => {
    registerWebPush(swReg, reminders)
  }, 800)
}

async function sendTestBackgroundPush(wordObj) {
  const sb = await getClient()
  if (!sb || !currentUser) return { ok: false, error: 'Sign in first' }
  try {
    const { data, error } = await sb.functions.invoke('send-reminders', {
      body: {
        test: true,
        userId: currentUser.id,
        word: wordObj?.word || 'Supercilious',
        def: wordObj?.def || 'Behaving as though one thinks one is superior to others.',
        synonyms: wordObj?.synonyms || ['arrogant', 'snobby'],
        wordId: wordObj?.id || null
      }
    })
    if (error) return { ok: false, error: error.message || 'Edge Function not deployed yet' }
    return { ok: true, data }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

function getDeviceLabel() {
  const ua = navigator.userAgent || ''
  if (/iPhone/i.test(ua)) return 'iPhone'
  if (/iPad/i.test(ua)) return 'iPad'
  if (/CrOS/i.test(ua)) return 'Chromebook'
  if (/Mac/i.test(ua)) return 'Mac'
  if (/Win/i.test(ua)) return 'Windows PC'
  return 'Web Browser'
}

async function logSecurityEvent(eventType, detail = '') {
  const sb = await getClient()
  if (!sb || !currentUser) return
  try {
    await sb.from('security_events').insert({
      user_id: currentUser.id,
      event_type: String(eventType || 'activity'),
      detail: String(detail || ''),
      device: getDeviceLabel()
    })
  } catch {}
}

async function getSecurityEvents(limit = 20) {
  const sb = await getClient()
  if (!sb || !currentUser) return []
  try {
    const { data } = await sb
      .from('security_events')
      .select('id, event_type, detail, device, created_at')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(limit)
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

async function signOutOtherDevices() {
  const sb = await getClient()
  if (!sb || !currentUser) return { error: 'Sign in first.' }
  try {
    const { error } = await sb.auth.signOut({ scope: 'others' })
    if (error) return { error: error.message }
    await logSecurityEvent('sign_out_others', 'Signed out all other devices')
    return { ok: true }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

let cachedAdminStatus = null
let cachedAdminEmail = ''

async function callAdminConsole(payload) {
  const sb = await getClient()
  if (!sb || !currentUser) return { error: 'Sign in first.' }
  try {
    const { data: sess } = await sb.auth.getSession()
    const token = sess?.session?.access_token
    if (!token) return { error: 'Sign in first.' }
    const resp = await fetch(`${SUPABASE_URL}/functions/v1/admin-console`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload || {})
    })
    const out = await resp.json().catch(() => ({}))
    if (!resp.ok) return { error: out?.error || 'Admin request failed.' }
    return out
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

async function getAdminStatus(force = false) {
  const email = (currentUser?.email || '').toLowerCase()
  if (!email) return { isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
  if (!force && cachedAdminStatus && cachedAdminEmail === email) return cachedAdminStatus
  const res = await callAdminConsole({ action: 'status' })
  if (res?.error) {
    const fallback = { isOwner: email === 'w.crew.belknap@gmail.com', isPlatformAdmin: email === 'w.crew.belknap@gmail.com', isDistrictAdmin: false, districtSchool: '' }
    cachedAdminStatus = fallback; cachedAdminEmail = email
    return fallback
  }
  cachedAdminStatus = res
  cachedAdminEmail = email
  return res
}

const _exampleMemCache = new Map()
function makeExampleKey(word, def) {
  const w = String(word || '').trim().toLowerCase()
  const d = String(def || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 120)
  return `${w}::${d}`
}

async function generateWordExamples(items) {
  const clean = (Array.isArray(items) ? items : [])
    .map(x => ({
      word: String(x?.word || '').trim(),
      def: String(x?.def || '').trim(),
      pos: String(x?.pos || '').trim()
    }))
    .filter(x => x.word && x.def)
  if (!clean.length) return { ok: false, error: 'Enter a word and definition first', results: {} }

  const results = {}
  const missing = []
  for (const it of clean) {
    const k = makeExampleKey(it.word, it.def)
    if (_exampleMemCache.has(k)) results[k] = _exampleMemCache.get(k)
    else missing.push(it)
  }

  for (let i = 0; i < missing.length; i += 10) {
    const chunk = missing.slice(i, i + 10)
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/generate-examples`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({ items: chunk })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        return { ok: false, error: data?.error || `Request failed (${res.status})`, results }
      }
      if (data?.results && typeof data.results === 'object') {
        for (const [k, arr] of Object.entries(data.results)) {
          if (Array.isArray(arr) && arr.length) {
            _exampleMemCache.set(k, arr)
            results[k] = arr
          }
        }
      }
    } catch (err) {
      return { ok: false, error: String(err?.message || err), results }
    }
  }
  return { ok: true, results, makeKey: makeExampleKey }
}

async function peekCachedExample(word, def) {
  const k = makeExampleKey(word, def)
  if (!k || k === '::') return ''
  if (_exampleMemCache.has(k)) return (_exampleMemCache.get(k) || [])[0] || ''
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/word_examples_cache?word_key=eq.${encodeURIComponent(k)}&select=examples&limit=1`, {
      headers: { 'apikey': SUPABASE_PUBLISHABLE_KEY }
    })
    if (!res.ok) return ''
    const rows = await res.json().catch(() => [])
    const arr = Array.isArray(rows) && Array.isArray(rows[0]?.examples) ? rows[0].examples : []
    if (arr.length) {
      _exampleMemCache.set(k, arr)
      return arr[0] || ''
    }
  } catch {}
  return ''
}

async function reportWordExample({ word, def, example, reason = '' }) {
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/generate-examples`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({
        mode: 'report',
        word: String(word || '').trim(),
        def: String(def || '').trim(),
        example: String(example || '').trim(),
        reason: String(reason || '').trim(),
        reporterEmail: currentUser?.email || ''
      })
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: data?.error || 'Could not submit report' }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: String(err?.message || err) }
  }
}

async function generateVocabSet(prompt, count = 10) {
  const cleanPrompt = String(prompt || '').trim()
  if (!cleanPrompt) return { ok: false, error: 'Enter a topic or prompt first', words: [] }
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/generate-examples`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({ mode: 'set', prompt: cleanPrompt, count })
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: data?.error || `Request failed (${res.status})`, words: [] }
    return { ok: true, title: data?.title || cleanPrompt, words: Array.isArray(data?.words) ? data.words : [] }
  } catch (err) {
    return { ok: false, error: String(err?.message || err), words: [] }
  }
}

window.VOCABULUM_DB = {
  SUPABASE_URL,
  VAPID_PUBLIC_KEY,
  getClient,
  getUser,
  isAuthenticated,
  getStatusLabel,
  initAuth,
  signInWithGoogle,
  sendEmailOtp,
  verifyEmailOtp,
  getAuthMethods,
  linkGoogleIdentity,
  unlinkIdentity,
  updateEmail,
  updatePassword,
  sendSecurityNotification,
  logSecurityEvent,
  getSecurityEvents,
  signOutOtherDevices,
  callAdminConsole,
  getAdminStatus,
  getDeviceLabel,
  getMfaStatus,
  isPasskeySupported,
  listPasskeys,
  registerPasskey,
  deletePasskey,
  signInWithPasskey,
  enrollMfa,
  verifyMfaEnrollment,
  unenrollMfa,
  verifyMfaSignIn,
  sendPasswordResetCode,
  verifyResetCodeAndSetPassword,
  onPasswordRecovery,
  getKnownAccounts,
  rememberKnownAccount,
  forgetKnownAccount,
  saveCurrentSessionToVault,
  switchToVaultAccount,
  removeVaultAccount,
  pruneExpiredVaultAccounts,
  deleteAccount,
  connectGoogleClassroom,
  getGoogleToken,
  clearGoogleToken,
  signUp,
  signIn,
  signOut,
  pushUserState,
  schedulePushState,
  pullUserState,
  makeJoinCode,
  getRemoteClassId,
  publishTeacherClass,
  fetchCoTaughtClasses,
  deleteTeacherClass,
  leaveStudentClass,
  syncStudentRemoteClasses,
  sendClassInvitePush,
  fetchClassRoster,
  fetchStudentClassProgress,
  lookupStudentByIdentifier,
  isUsernameAvailable,
  joinClassByCode,
  subscribeToJoinedClasses,
  subscribeToTeacherRosters,
  computeNextSrs,
  syncWordProgress,
  fetchClassMastery,
  registerWebPush,
  schedulePushSync,
  sendTestBackgroundPush,
  isPushSubscribed: () => pushSubscribed,
  getLastSyncAt: () => lastSyncAt,
  generateWordExamples,
  peekCachedExample,
  reportWordExample,
  generateVocabSet,
  makeExampleKey
}
})()
