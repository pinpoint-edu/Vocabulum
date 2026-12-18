import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

const OWNER_EMAIL = 'w.crew.belknap@gmail.com'
const ALLOWED_FROM = [
  'Vocabulum <noreply@v.demopendium.org>',
  'Wyatt · Vocabulum <wyatt@v.demopendium.org>',
  'Vocabulum Support <support@v.demopendium.org>',
  'Vocabulum Districts <districts@v.demopendium.org>'
]

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' }
  })
}

function escapeHtml(s: string) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m))
}

function buildBrandedEmailHtml(subject: string, bodyText: string) {
  const paras = String(bodyText || '')
    .split(/\n{2,}/)
    .map(p => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2a2018">${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background-color:#e6dbc0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2a2018"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#e6dbc0;padding:28px 14px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#fffdf7;border:1px solid #d9cbb0;border-radius:20px;overflow:hidden"><tr><td style="padding:18px 28px;background-color:#f7f0de;border-bottom:1px solid #e6dbc0"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:10px;vertical-align:middle"><img src="https://v.demopendium.org/assets/logos/seal/mesa/vocabulum-mesa-192.png" width="38" height="38" alt="Vocabulum" style="display:block;border:none"></td><td style="vertical-align:middle;font-size:19px;font-weight:700;color:#2a2018;letter-spacing:-0.02em;font-family:Georgia,'Times New Roman',serif">Vocabulum</td></tr></table></td></tr><tr><td style="padding:28px 28px 24px;background-color:#8a3122;color:#ffffff"><div style="font-size:24px;font-weight:700;line-height:1.2;font-family:Georgia,'Times New Roman',serif;color:#ffffff">${escapeHtml(subject)}</div></td></tr><tr><td style="padding:28px">${paras}</td></tr><tr><td style="padding:18px 28px;background-color:#f7f0de;border-top:1px solid #e6dbc0;font-size:12px;line-height:1.6;color:#7a6856"><div style="margin-bottom:4px"><a href="https://v.demopendium.org" style="color:#2a2018;font-weight:600;text-decoration:none">Vocabulum</a>&nbsp;·&nbsp;<a href="https://v.demopendium.org/privacy" style="color:#7a6856;text-decoration:none">Privacy Policy</a>&nbsp;·&nbsp;<a href="https://v.demopendium.org/terms" style="color:#7a6856;text-decoration:none">Terms of Service</a></div><div>© 2026 Vocabulum</div></td></tr></table></td></tr></table></body></html>`
}

function buildNativeReplyHtml(replyText: string, quoteHeader = '', quoteText = '') {
  const mainHtml = escapeHtml(replyText).replace(/\n/g, '<br>')
  if (!quoteText) return `<div dir="ltr">${mainHtml}</div>`
  const qHtml = escapeHtml(quoteText).replace(/\n/g, '<br>')
  return `<div dir="ltr">${mainHtml}</div><br><div class="gmail_quote"><div dir="ltr" class="gmail_attr">${escapeHtml(quoteHeader)}<br></div><blockquote class="gmail_quote" style="margin:0px 0px 0px 0.8ex;border-left:1px solid rgb(204,204,204);padding-left:1ex">${qHtml}</blockquote></div>`
}

async function sendViaResend(from: string, to: string, subject: string, text: string, branded = true, extraHeaders?: Record<string, string>, customHtml?: string) {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) return { error: 'RESEND_API_KEY secret is not configured.' }
  const payload: Record<string, unknown> = {
    from,
    to: [to],
    subject,
    text
  }
  if (branded) payload.html = buildBrandedEmailHtml(subject, text)
  else if (customHtml) payload.html = customHtml
  if (extraHeaders && Object.keys(extraHeaders).length) payload.headers = extraHeaders
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })
  const out = await resp.json().catch(() => ({}))
  if (!resp.ok) return { error: out?.message || out?.name || 'Resend API failed.' }
  return { id: out?.id || '' }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(supabaseUrl, serviceKey)

  const authHeader = req.headers.get('Authorization') || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) return json({ error: 'Unauthorized' }, 401)
  const { data: uData, error: uErr } = await admin.auth.getUser(token)
  if (uErr || !uData?.user?.email) return json({ error: 'Invalid session' }, 401)

  const callerEmail = uData.user.email.toLowerCase()
  const callerId = uData.user.id

  const [{ data: paRow }, { data: daRow }] = await Promise.all([
    admin.from('platform_admins').select('*').ilike('email', callerEmail).maybeSingle(),
    admin.from('district_admins').select('*').ilike('email', callerEmail).eq('active', true).maybeSingle()
  ])
  const isOwner = callerEmail === OWNER_EMAIL
  const isPlatformAdmin = isOwner || Boolean(paRow)
  const isDistrictAdmin = Boolean(daRow)

  let body: Record<string, unknown> = {}
  try { body = await req.json() } catch { return json({ error: 'Invalid JSON' }, 400) }
  const action = String(body.action || '')

  if (action === 'status') {
    return json({
      isOwner,
      isPlatformAdmin,
      isDistrictAdmin,
      districtSchool: daRow?.school_name || '',
      planTier: daRow?.plan_tier || ''
    })
  }

  // District Admin scoped overview (also accessible to Platform Admins for any school)
  if (action === 'district-overview') {
    if (!isDistrictAdmin && !isPlatformAdmin) return json({ error: 'Forbidden' }, 403)
    const school = isPlatformAdmin && body.school ? String(body.school) : (daRow?.school_name || '')
    if (!school) return json({ school: '', classes: [], teachersCount: 0, studentsCount: 0, totalWords: 0 })
    const { data: classes } = await admin
      .from('classes')
      .select('id, name, join_code, teacher_id, school, join_locked, books_json, custom_words_json, updated_at')
      .ilike('school', school)
      .order('updated_at', { ascending: false })
    const clsList = classes || []
    const clsIds = clsList.map(c => c.id)
    let studentsCount = 0
    if (clsIds.length) {
      const { count } = await admin
        .from('class_memberships')
        .select('id', { count: 'exact', head: true })
        .in('class_id', clsIds)
      studentsCount = count || 0
    }
    const teacherIds = new Set(clsList.map(c => c.teacher_id).filter(Boolean))
    const totalWords = clsList.reduce((acc, c) => {
      const bw = Array.isArray(c.books_json) ? c.books_json.reduce((s: number, b: Record<string, unknown>) => s + (Array.isArray(b.words) ? b.words.length : 0), 0) : 0
      const cw = Array.isArray(c.custom_words_json) ? c.custom_words_json.length : 0
      return acc + bw + cw
    }, 0)
    return json({
      school,
      classes: clsList.map(c => ({
        id: c.id,
        name: c.name,
        join_code: c.join_code,
        join_locked: Boolean(c.join_locked),
        booksCount: Array.isArray(c.books_json) ? c.books_json.length : 0,
        wordsCount: (Array.isArray(c.custom_words_json) ? c.custom_words_json.length : 0) + (Array.isArray(c.books_json) ? c.books_json.reduce((s: number, b: Record<string, unknown>) => s + (Array.isArray(b.words) ? b.words.length : 0), 0) : 0),
        updated_at: c.updated_at
      })),
      teachersCount: teacherIds.size,
      studentsCount,
      totalWords
    })
  }

  if (action === 'district-toggle-lock') {
    if (!isDistrictAdmin && !isPlatformAdmin) return json({ error: 'Forbidden' }, 403)
    const classId = String(body.classId || '')
    const locked = Boolean(body.locked)
    if (!classId) return json({ error: 'Missing classId' }, 400)
    const { data: cls } = await admin.from('classes').select('id, school').eq('id', classId).maybeSingle()
    if (!cls) return json({ error: 'Class not found' }, 404)
    if (!isPlatformAdmin && (cls.school || '').toLowerCase() !== (daRow?.school_name || '').toLowerCase()) {
      return json({ error: 'Class is outside your district.' }, 403)
    }
    const { error } = await admin.from('classes').update({ join_locked: locked }).eq('id', classId)
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true, join_locked: locked })
  }

  // Everything below requires Platform Admin
  if (!isPlatformAdmin) return json({ error: 'Platform admin access required.' }, 403)

  if (action === 'list-admins') {
    const { data } = await admin.from('platform_admins').select('*').order('created_at', { ascending: true })
    return json({ admins: data || [] })
  }

  if (action === 'add-admin') {
    const email = String(body.email || '').trim().toLowerCase()
    if (!email || !email.includes('@')) return json({ error: 'Enter a valid email.' }, 400)
    const { error } = await admin.from('platform_admins').upsert({
      email,
      is_owner: email === OWNER_EMAIL,
      added_by: callerEmail
    }, { onConflict: 'email' })
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true })
  }

  if (action === 'remove-admin') {
    const email = String(body.email || '').trim().toLowerCase()
    if (!email || email === OWNER_EMAIL) return json({ error: 'Cannot remove owner admin.' }, 400)
    const { error } = await admin.from('platform_admins').delete().ilike('email', email)
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true })
  }

  if (action === 'list-district-admins') {
    const { data } = await admin.from('district_admins').select('*').order('created_at', { ascending: false })
    return json({ districtAdmins: data || [] })
  }

  if (action === 'provision-district-admin') {
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '').trim()
    const schoolName = String(body.schoolName || '').trim()
    const sendEmail = Boolean(body.sendEmail)
    if (!email || !email.includes('@')) return json({ error: 'Enter a valid admin email.' }, 400)
    if (password.length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400)
    if (!schoolName) return json({ error: 'Enter the school or district name.' }, 400)

    let targetUserId = ''
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: 'district_admin', school: schoolName }
    })
    if (created?.user?.id) {
      targetUserId = created.user.id
    } else {
      // User already exists: find and update password
      const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 })
      const existing = (listData?.users || []).find(u => (u.email || '').toLowerCase() === email)
      if (!existing) return json({ error: createErr?.message || 'Could not create district admin user.' }, 500)
      targetUserId = existing.id
      const { error: updErr } = await admin.auth.admin.updateUserById(targetUserId, {
        password,
        email_confirm: true,
        user_metadata: { ...(existing.user_metadata || {}), role: 'district_admin', school: schoolName }
      })
      if (updErr) return json({ error: updErr.message }, 500)
    }

    await admin.from('district_admins').upsert({
      user_id: targetUserId,
      email,
      school_name: schoolName,
      plan_tier: 'district',
      approved_by: callerEmail,
      active: true
    }, { onConflict: 'email' })

    await admin.from('user_profiles').upsert({
      user_id: targetUserId,
      email,
      role: 'district_admin',
      school: schoolName,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })

    if (sendEmail) {
      const subj = `Your Vocabulum District Admin Access (${schoolName})`
      const text = `Hello,\n\nYour District Administrator account for ${schoolName} has been approved on Vocabulum.\n\nSign in at: https://v.demopendium.org/login\nEmail: ${email}\nTemporary Password: ${password}\n\nPlease change your password or add a Passkey in Settings -> Sign-in & Security after signing in.\n\nVocabulum Team`
      const sent = await sendViaResend(ALLOWED_FROM[3], email, subj, text, true)
      if (!sent.error) {
        await admin.from('admin_mail_log').insert({
          sent_by: callerEmail,
          from_addr: ALLOWED_FROM[3],
          to_addr: email,
          subject: subj,
          body_text: text,
          resend_id: sent.id || ''
        })
      }
    }

    return json({ ok: true, userId: targetUserId })
  }

  if (action === 'list-example-reports') {
    const { data, error } = await admin
      .from('example_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true, reports: data || [] })
  }

  if (action === 'resolve-example-report') {
    const id = String(body.id || '').trim()
    const resolution = String(body.resolution || 'dismissed').trim() // 'dismissed' | 'clear_cache' | 'replace'
    const replacement = String(body.replacement || '').trim().slice(0, 260)
    if (!id) return json({ error: 'Missing report id' }, 400)
    const { data: rep } = await admin.from('example_reports').select('*').eq('id', id).maybeSingle()
    if (!rep) return json({ error: 'Report not found' }, 404)
    if (resolution === 'clear_cache' && rep.word_key) {
      await admin.from('word_examples_cache').delete().eq('word_key', rep.word_key)
    } else if (resolution === 'replace' && rep.word_key && replacement) {
      await admin.from('word_examples_cache').upsert({
        word_key: rep.word_key,
        word: rep.word,
        def: rep.def || '',
        pos: '',
        examples: [replacement]
      }, { onConflict: 'word_key' })
    }
    const nextStatus = resolution === 'dismissed' ? 'dismissed' : 'resolved'
    const { error } = await admin.from('example_reports').update({ status: nextStatus }).eq('id', id)
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true })
  }

  if (action === 'clean-data-tables') {
    const dryRun = Boolean(body.dryRun)
    const report: Record<string, number> = {
      orphanClasses: 0,
      orphanMemberships: 0,
      orphanWordProgress: 0,
      orphanProfiles: 0,
      staleProfileItems: 0,
      expiredChallenges: 0,
      orphanPasskeys: 0,
      orphanPushSubs: 0,
      emptyCacheRows: 0
    }

    // 1. Live auth users
    const liveUserIds = new Set<string>()
    let page = 1
    while (page <= 20) {
      const { data: uPage, error: uErr } = await admin.auth.admin.listUsers({ page, perPage: 500 })
      if (uErr || !uPage?.users?.length) break
      for (const u of uPage.users) liveUserIds.add(u.id)
      if (uPage.users.length < 500) break
      page++
    }

    // 2. Orphaned classes (teacher no longer exists)
    const { data: allClasses } = await admin.from('classes').select('id, teacher_id')
    const liveClassIds = new Set<string>()
    const deadClassIds: string[] = []
    for (const c of (allClasses || [])) {
      const dead = liveUserIds.size > 0 && (!c.teacher_id || !liveUserIds.has(c.teacher_id))
      if (dead) deadClassIds.push(c.id)
      else liveClassIds.add(c.id)
    }
    report.orphanClasses = deadClassIds.length
    if (!dryRun && deadClassIds.length) {
      await admin.from('classes').delete().in('id', deadClassIds)
    }

    // 3. Orphaned class_memberships
    const { data: allMem } = await admin.from('class_memberships').select('class_id, student_id')
    const deadMem = (allMem || []).filter(m =>
      !liveClassIds.has(m.class_id) || (liveUserIds.size > 0 && !liveUserIds.has(m.student_id))
    )
    report.orphanMemberships = deadMem.length
    if (!dryRun && deadMem.length) {
      for (const m of deadMem) {
        await admin.from('class_memberships').delete().eq('class_id', m.class_id).eq('student_id', m.student_id)
      }
    }

    // 4. Orphaned word_progress (dead user or deleted class_id)
    const { data: allProg } = await admin.from('word_progress').select('user_id, word_id, class_id')
    const deadProg = (allProg || []).filter(p =>
      (liveUserIds.size > 0 && !liveUserIds.has(p.user_id)) ||
      (p.class_id && String(p.class_id).trim() !== '' && !liveClassIds.has(String(p.class_id).trim()))
    )
    report.orphanWordProgress = deadProg.length
    if (!dryRun && deadProg.length) {
      for (const p of deadProg) {
        await admin.from('word_progress').delete().eq('user_id', p.user_id).eq('word_id', p.word_id)
      }
    }

    // 5. Orphaned user_profiles + stale class-linked items inside state_json
    const { data: allProfs } = await admin.from('user_profiles').select('user_id, state_json')
    for (const prof of (allProfs || [])) {
      if (liveUserIds.size > 0 && !liveUserIds.has(prof.user_id)) {
        report.orphanProfiles++
        if (!dryRun) await admin.from('user_profiles').delete().eq('user_id', prof.user_id)
        continue
      }
      const sj = prof.state_json && typeof prof.state_json === 'object' ? structuredClone(prof.state_json) : null
      if (!sj) continue
      let changed = false

      // Prune studentClasses pointing to deleted remote classes
      if (Array.isArray(sj.studentClasses)) {
        const before = sj.studentClasses.length
        sj.studentClasses = sj.studentClasses.filter((c: any) => !c?.remoteId || liveClassIds.has(c.remoteId))
        if (sj.studentClasses.length !== before) {
          report.staleProfileItems += (before - sj.studentClasses.length)
          changed = true
        }
      }

      const validLocalIds = new Set<string>(liveClassIds)
      for (const c of (Array.isArray(sj.teacherClasses) ? sj.teacherClasses : [])) {
        if (c?.id) validLocalIds.add(c.id)
        if (c?.remoteId) validLocalIds.add(c.remoteId)
      }
      for (const c of (Array.isArray(sj.studentClasses) ? sj.studentClasses : [])) {
        if (c?.id) validLocalIds.add(c.id)
        if (c?.remoteId) validLocalIds.add(c.remoteId)
      }

      for (const arrKey of ['assignedBooks', 'customWords', 'customSets']) {
        if (Array.isArray(sj[arrKey])) {
          const before = sj[arrKey].length
          sj[arrKey] = sj[arrKey].filter((item: any) => !item?.classId || validLocalIds.has(item.classId))
          if (sj[arrKey].length !== before) {
            report.staleProfileItems += (before - sj[arrKey].length)
            changed = true
          }
        }
      }

      if (changed && !dryRun) {
        await admin.from('user_profiles').update({ state_json: sj, updated_at: new Date().toISOString() }).eq('user_id', prof.user_id)
      }
    }

    // 6. Expired webauthn_challenges (older than 1 hour)
    const cutoffIso = new Date(Date.now() - 3600 * 1000).toISOString()
    const { data: oldChal } = await admin.from('webauthn_challenges').select('id').lt('created_at', cutoffIso)
    report.expiredChallenges = (oldChal || []).length
    if (!dryRun && report.expiredChallenges) {
      await admin.from('webauthn_challenges').delete().lt('created_at', cutoffIso)
    }

    // 7. Orphaned user_passkeys & push_subscriptions
    if (liveUserIds.size > 0) {
      const { data: allPk } = await admin.from('user_passkeys').select('id, user_id')
      const deadPk = (allPk || []).filter(k => !liveUserIds.has(k.user_id)).map(k => k.id)
      report.orphanPasskeys = deadPk.length
      if (!dryRun && deadPk.length) await admin.from('user_passkeys').delete().in('id', deadPk)

      const { data: allPush } = await admin.from('push_subscriptions').select('user_id, endpoint')
      const deadPush = (allPush || []).filter(s => !liveUserIds.has(s.user_id) || !String(s.endpoint || '').trim())
      report.orphanPushSubs = deadPush.length
      if (!dryRun && deadPush.length) {
        for (const s of deadPush) {
          await admin.from('push_subscriptions').delete().eq('user_id', s.user_id).eq('endpoint', s.endpoint)
        }
      }
    }

    // 8. Empty/broken cache rows
    const { data: badDefs } = await admin.from('word_definitions_cache').select('word_key, def')
    const emptyDefKeys = (badDefs || []).filter(r => !String(r.def || '').trim()).map(r => r.word_key)
    const { data: badEx } = await admin.from('word_examples_cache').select('word_key, examples')
    const emptyExKeys = (badEx || []).filter(r => !Array.isArray(r.examples) || r.examples.length === 0).map(r => r.word_key)
    report.emptyCacheRows = emptyDefKeys.length + emptyExKeys.length
    if (!dryRun && emptyDefKeys.length) await admin.from('word_definitions_cache').delete().in('word_key', emptyDefKeys)
    if (!dryRun && emptyExKeys.length) await admin.from('word_examples_cache').delete().in('word_key', emptyExKeys)

    const total = Object.values(report).reduce((a, b) => a + b, 0)
    return json({ ok: true, dryRun, total, report })
  }

  if (action === 'revoke-district-admin') {
    const id = String(body.id || '')
    if (!id) return json({ error: 'Missing id' }, 400)
    const { error } = await admin.from('district_admins').update({ active: false }).eq('id', id)
    if (error) return json({ error: error.message }, 500)
    return json({ ok: true })
  }

  if (action === 'send-mail') {
    const fromIdx = Number(body.fromIdx || 0)
    const customFrom = String(body.fromAddr || '').trim()
    let fromAddr = ALLOWED_FROM[fromIdx] || ALLOWED_FROM[0]
    if (customFrom && /@v\.demopendium\.org>?$/i.test(customFrom)) {
      const matched = ALLOWED_FROM.find(f => f.toLowerCase().includes(customFrom.toLowerCase().replace(/^.*<|>$/g, '')))
      fromAddr = matched || `Vocabulum <${customFrom.replace(/^.*<|>$/g, '')}>`
    }
    const to = String(body.to || '').trim()
    const subject = String(body.subject || '').trim()
    const text = String(body.text || '').trim()
    const branded = body.branded !== false
    const inReplyTo = String(body.inReplyTo || '').trim()
    const references = String(body.references || '').trim()
    const quoteHeader = String(body.quoteHeader || '').trim()
    const quoteText = String(body.quoteText || '').trim()
    const extraHeaders: Record<string, string> = {}
    if (inReplyTo) extraHeaders['In-Reply-To'] = inReplyTo
    if (references) extraHeaders['References'] = references
    else if (inReplyTo) extraHeaders['References'] = inReplyTo
    if (!to || !to.includes('@')) return json({ error: 'Enter a valid recipient email.' }, 400)
    if (!subject || !text) return json({ error: 'Subject and message are required.' }, 400)
    const fullText = quoteText ? `${text}\n\n${quoteHeader}\n${quoteText.split('\n').map(l => `> ${l}`).join('\n')}` : text
    const nativeHtml = !branded ? buildNativeReplyHtml(text, quoteHeader, quoteText) : undefined
    const res = await sendViaResend(fromAddr, to, subject, fullText, branded, extraHeaders, nativeHtml)
    if (res.error) return json({ error: res.error }, 500)
    await admin.from('admin_mail_log').insert({
      sent_by: callerEmail,
      from_addr: fromAddr,
      to_addr: to,
      subject,
      body_text: text,
      resend_id: res.id || ''
    })
    return json({ ok: true, id: res.id || '' })
  }

  if (action === 'list-mail') {
    const { data: logs } = await admin
      .from('admin_mail_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40)
    let resendRecent: unknown[] = []
    let received: unknown[] = []
    const apiKey = Deno.env.get('RESEND_API_KEY')
    if (apiKey) {
      const [sentResp, recvResp] = await Promise.all([
        fetch('https://api.resend.com/emails?limit=25', { headers: { Authorization: `Bearer ${apiKey}` } }).catch(() => null),
        fetch('https://api.resend.com/emails/receiving?limit=30', { headers: { Authorization: `Bearer ${apiKey}` } }).catch(() => null)
      ])
      if (sentResp?.ok) {
        const d = await sentResp.json().catch(() => ({}))
        resendRecent = Array.isArray(d?.data) ? d.data : []
      }
      if (recvResp?.ok) {
        const d = await recvResp.json().catch(() => ({}))
        received = Array.isArray(d?.data) ? d.data : []
      }
    }
    return json({
      fromOptions: ALLOWED_FROM,
      logs: logs || [],
      resendRecent,
      received
    })
  }

  if (action === 'get-received-email') {
    const id = String(body.id || '').trim()
    if (!id) return json({ error: 'Missing email id.' }, 400)
    const apiKey = Deno.env.get('RESEND_API_KEY')
    if (!apiKey) return json({ error: 'RESEND_API_KEY not configured.' }, 500)
    const r = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${apiKey}` }
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) return json({ error: d?.message || 'Could not load received email.' }, r.status)
    return json({ email: d })
  }

  return json({ error: `Unknown action: ${action}` }, 400)
})
