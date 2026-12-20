// Supabase Edge Function: send-reminders
// Deploy in Supabase Dashboard -> Edge Functions -> Create Function -> "send-reminders"
// Schedule via pg_cron every minute (* * * * *) to fire real background iOS & Chromebook Web Push alerts.
// Required Edge Function secrets:
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. https://v.demopendium.org)
// (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically by Supabase)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') || ''
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') || ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'https://v.demopendium.org'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
}

const FALLBACK_WORDS = [
  { id: 'everyday-pragmatic', word: 'Pragmatic', def: 'Focused on practical, real-world results rather than theory.', synonyms: ['practical', 'realistic', 'sensible'] },
  { id: 'everyday-candid', word: 'Candid', def: 'Truthful, direct, and open without hiding how you really feel.', synonyms: ['honest', 'blunt', 'direct'] },
  { id: 'everyday-lucid', word: 'Lucid', def: 'Expressed clearly and easy to understand.', synonyms: ['clear', 'plain', 'easy to follow'] },
  { id: 'everyday-resilient', word: 'Resilient', def: 'Able to recover quickly from setbacks or tough situations.', synonyms: ['tough', 'bounce-back', 'adaptable'] },
  { id: 'everyday-nuance', word: 'Nuance', def: 'A subtle difference in meaning, tone, or expression.', synonyms: ['subtle detail', 'fine distinction', 'shade'] },
  { id: 'everyday-eloquent', word: 'Eloquent', def: 'Fluent, clear, and persuasive in speaking or writing.', synonyms: ['well-spoken', 'expressive', 'articulate'] }
]

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)
}

function parseMinutes(timeStr: string): number {
  const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!m) return -1
  let h = parseInt(m[1], 10) % 12
  if (m[3].toUpperCase() === 'PM') h += 12
  return h * 60 + parseInt(m[2], 10)
}

function formatPushBody(def: string, synonyms: string[]) {
  const cleanDef = String(def || '').trim().replace(/\s+/g, ' ')
  const shortDef = cleanDef.length > 88 ? cleanDef.slice(0, 85).replace(/\s+\S*$/, '') + '...' : cleanDef
  const syn = Array.isArray(synonyms) && synonyms.length ? `Synonyms: ${synonyms.slice(0, 2).join(', ')}` : ''
  return [shortDef, syn].filter(Boolean).join('\n')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS })
  }
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return new Response(JSON.stringify({ error: 'VAPID keys not configured in Edge Function Secrets' }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' }
    })
  }

  const sb = createClient(SUPABASE_URL, SERVICE_KEY)
  let body: Record<string, unknown> = {}
  if (req.method === 'POST') {
    try { body = await req.json() } catch {}
  }

  // Class invitation push mode (teacher invited a student by email)
  if (body && body.invite && body.email) {
    const targetEmail = String(body.email).trim().toLowerCase()
    const { data: profs } = await sb
      .from('user_profiles')
      .select('user_id')
      .ilike('email', targetEmail)
      .limit(5)
    const userIds = (profs || []).map((p: { user_id?: string }) => p.user_id).filter(Boolean)
    if (!userIds.length) {
      return new Response(JSON.stringify({ ok: true, sent: 0, reason: 'no_user' }), {
        headers: { ...CORS, 'Content-Type': 'application/json' }
      })
    }
    const { data: userSubs } = await sb
      .from('push_subscriptions')
      .select('*')
      .in('user_id', userIds)
    const className = String(body.className || 'a class')
    const teacherName = String(body.teacherName || 'Your teacher')
    const payload = JSON.stringify({
      title: `Class Invitation: ${className}`,
      body: `${teacherName} invited you to join ${className}. Tap to accept or decline.`,
      inviteClassId: body.classId ? String(body.classId) : null,
      joinCode: body.joinCode ? String(body.joinCode) : null,
      tag: 'vocabulum-invite-' + (body.classId || Date.now())
    })
    let sent = 0
    for (const row of (userSubs || [])) {
      try {
        await webpush.sendNotification(row.subscription_json, payload)
        sent++
      } catch (e: unknown) {
        const code = (e as { statusCode?: number })?.statusCode
        if (code === 404 || code === 410) {
          await sb.from('push_subscriptions').delete().eq('user_id', row.user_id).eq('endpoint', row.endpoint)
        }
      }
    }
    return new Response(JSON.stringify({ ok: true, sent }), {
      headers: { ...CORS, 'Content-Type': 'application/json' }
    })
  }

  // On-demand test push mode (from Dev Tools -> Test Background Push)
  if (body && body.test && body.userId) {
    const { data: userSubs, error } = await sb
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', String(body.userId))
    if (error || !userSubs?.length) {
      return new Response(JSON.stringify({ error: 'No push subscription found for your device. Enable notifications first.' }), {
        status: 404,
        headers: { ...CORS, 'Content-Type': 'application/json' }
      })
    }
    const payload = JSON.stringify({
      title: String(body.word || 'Supercilious'),
      body: formatPushBody(
        String(body.def || 'Behaving as though one thinks one is superior to others.'),
        Array.isArray(body.synonyms) ? body.synonyms.map(String) : ['arrogant', 'snobby']
      ),
      wordId: body.wordId ? String(body.wordId) : null,
      tag: 'vocabulum-test-' + Date.now()
    })
    let sent = 0
    for (const row of userSubs) {
      try {
        await webpush.sendNotification(row.subscription_json, payload)
        sent++
      } catch (e: unknown) {
        const code = (e as { statusCode?: number })?.statusCode
        if (code === 404 || code === 410) {
          await sb.from('push_subscriptions').delete().eq('user_id', row.user_id).eq('endpoint', row.endpoint)
        }
      }
    }
    return new Response(JSON.stringify({ ok: true, sent, devices: userSubs.length }), {
      headers: { ...CORS, 'Content-Type': 'application/json' }
    })
  }

  // Scheduled cron mode (runs every minute via pg_cron)
  const { data: subs, error } = await sb.from('push_subscriptions').select('*')
  if (error || !subs) {
    return new Response(JSON.stringify({ error: error?.message || 'No subscriptions' }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' }
    })
  }

  const nowUtc = new Date()
  let sent = 0
  const sentEndpoints = new Set<string>()

  for (const row of subs) {
    const epKey = String(row.endpoint || '')
    if (epKey && sentEndpoints.has(epKey)) continue
    const offsetMin = Number(row.timezone_offset_min) || 0
    const localMs = nowUtc.getTime() - offsetMin * 60000
    const local = new Date(localMs)
    const nowMins = local.getUTCHours() * 60 + local.getUTCMinutes()

    const reminders = Array.isArray(row.reminders_json) ? row.reminders_json : []
    const due = reminders.some((r: { enabled?: boolean; time?: string }) => {
      if (r.enabled === false) return false
      const target = parseMinutes(r.time || '')
      return target >= 0 && target === nowMins
    })
    const isDueCheckMinute = nowMins === 9 * 60
    if (!due && !isDueCheckMinute) continue

    // Pick next due spaced-repetition word for this user, or rotate a rich fallback word
    if (due) {
      if (epKey) sentEndpoints.add(epKey)
      const { data: dueWord } = await sb
        .from('word_progress')
        .select('word_id, word')
        .eq('user_id', row.user_id)
        .lte('next_review_at', nowUtc.toISOString())
        .order('next_review_at', { ascending: true })
        .limit(1)
        .maybeSingle()

      const fallback = FALLBACK_WORDS[Math.floor(nowUtc.getTime() / 60000) % FALLBACK_WORDS.length]
      const payload = JSON.stringify(
        dueWord?.word
          ? {
              title: `${dueWord.word} · Daily Review`,
              body: 'Tap to test your recall and hear pronunciation.',
              wordId: dueWord.word_id,
              tag: 'vocabulum-word-reminder'
            }
          : {
              title: fallback.word,
              body: formatPushBody(fallback.def, fallback.synonyms),
              wordId: fallback.id,
              tag: 'vocabulum-word-reminder'
            }
      )

      try {
        await webpush.sendNotification(row.subscription_json, payload)
        sent++
      } catch (e: unknown) {
        const code = (e as { statusCode?: number })?.statusCode
        if (code === 404 || code === 410) {
          await sb.from('push_subscriptions').delete().eq('user_id', row.user_id).eq('endpoint', row.endpoint)
        }
      }
    }

    // 24-hour assignment due-date reminders (runs at 9:00 AM user local time)
    if (isDueCheckMinute && row.user_id) {
      const tomorrow = new Date(local.getTime() + 24 * 60 * 60 * 1000)
      const tomorrowIso = tomorrow.toISOString().slice(0, 10)
      const { data: mems } = await sb
        .from('class_memberships')
        .select('class_id')
        .eq('student_id', row.user_id)
      const classIds = (mems || []).map((m: { class_id?: string }) => m.class_id).filter(Boolean)
      if (classIds.length) {
        const { data: clsRows } = await sb
          .from('classes')
          .select('id, name, books_json, sets_json')
          .in('id', classIds)
        const dueItems: string[] = []
        for (const c of (clsRows || [])) {
          for (const b of (Array.isArray(c.books_json) ? c.books_json : [])) {
            if (b?.dueDate === tomorrowIso && b?.title) dueItems.push(`${b.title} (${c.name})`)
          }
          for (const s of (Array.isArray(c.sets_json) ? c.sets_json : [])) {
            if (s?.dueDate === tomorrowIso && s?.name) dueItems.push(`${s.name} (${c.name})`)
          }
        }
        if (dueItems.length) {
          const duePayload = JSON.stringify({
            title: dueItems.length === 1 ? `Due Tomorrow: ${dueItems[0]}` : `${dueItems.length} Assignments Due Tomorrow`,
            body: dueItems.length === 1 ? 'Tap to review your vocabulary before class.' : dueItems.slice(0, 3).join(' · '),
            tag: `vocabulum-due-${tomorrowIso}`
          })
          try {
            await webpush.sendNotification(row.subscription_json, duePayload)
            sent++
          } catch {}
        }
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, checked: subs.length, sent }), {
    headers: { ...CORS, 'Content-Type': 'application/json' }
  })
})
