;(() => {
const SUPABASE_URL = 'https://yfgrhoshcsmelzbhmxhp.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_UncWOD-QrcjlkILI0jMumQ_iQk_WLhg'

let client = null
let clientPromise = null
let currentUser = null
let lastSyncAt = 0
let syncTimer = null
let onAuthChangeCb = null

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
      const { data } = await client.auth.getSession()
      currentUser = data?.session?.user || null
      client.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user || null
        if (typeof onAuthChangeCb === 'function') onAuthChangeCb(currentUser)
      })
      return client
    } catch (err) {
      clientPromise = null
      console.warn('Supabase client load failed (offline):', err)
      return null
    }
  })()
  return clientPromise
}

function getUser() {
  return currentUser
}

function getStatusLabel() {
  if (currentUser) return `Synced (${currentUser.email})`
  return 'Connected (Sign in to sync)'
}

async function initAuth(cb) {
  onAuthChangeCb = cb
  const sb = await getClient()
  if (!sb) return null
  if (currentUser && typeof cb === 'function') cb(currentUser)
  return currentUser
}

async function signUp(email, password) {
  const sb = await getClient()
  if (!sb) return { error: 'Offline — cannot reach Supabase.' }
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password })
  if (error) return { error: error.message }
  currentUser = data?.user || null
  return { user: currentUser, needsConfirm: !data?.session }
}

async function signIn(email, password) {
  const sb = await getClient()
  if (!sb) return { error: 'Offline — cannot reach Supabase.' }
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  if (error) return { error: error.message }
  currentUser = data?.user || null
  return { user: currentUser }
}

async function signOut() {
  const sb = await getClient()
  if (!sb) return
  await sb.auth.signOut().catch(() => {})
  currentUser = null
}

async function pushUserState(state) {
  const sb = await getClient()
  if (!sb || !currentUser) return { ok: false }
  try {
    const payload = {
      user_id: currentUser.id,
      email: currentUser.email || '',
      first_name: state.profile?.firstName || '',
      last_name: state.profile?.lastName || '',
      username: state.profile?.username || '',
      role: state.role || 'student',
      school: state.profile?.school || '',
      age_group: state.profile?.ageGroup || 'High School',
      state_json: state,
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

async function publishTeacherClass(cls, books, customWords, school = '') {
  const sb = await getClient()
  if (!sb || !currentUser || !cls) return { ok: false }
  try {
    const code = (cls.joinCode || makeJoinCode()).toUpperCase()
    const payload = {
      id: `${currentUser.id.slice(0, 8)}-${cls.id}`,
      join_code: code,
      teacher_id: currentUser.id,
      name: cls.name,
      school: school || '',
      sync_group: cls.syncGroup || '',
      books_json: books || [],
      custom_words_json: customWords || [],
      updated_at: new Date().toISOString()
    }
    const { error } = await sb.from('classes').upsert(payload, { onConflict: 'id' })
    if (error) return { ok: false, error: error.message }
    return { ok: true, joinCode: code }
  } catch (e) {
    return { ok: false, error: String(e?.message || e) }
  }
}

async function joinClassByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (code.length < 4) return { error: 'Enter a valid 6-character class code.' }
  const sb = await getClient()
  if (!sb) return { error: 'Offline — cannot reach Supabase.' }
  try {
    const { data, error } = await sb
      .from('classes')
      .select('id, join_code, name, school, books_json, custom_words_json')
      .eq('join_code', code)
      .maybeSingle()
    if (error) return { error: error.message }
    if (!data) return { error: `No class found for code "${code}".` }
    return { cls: data }
  } catch (e) {
    return { error: String(e?.message || e) }
  }
}

window.VOCABULUM_DB = {
  SUPABASE_URL,
  getClient,
  getUser,
  getStatusLabel,
  initAuth,
  signUp,
  signIn,
  signOut,
  pushUserState,
  schedulePushState,
  pullUserState,
  makeJoinCode,
  publishTeacherClass,
  joinClassByCode,
  getLastSyncAt: () => lastSyncAt
}
})()
