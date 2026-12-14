// Supabase Edge Function: send-reminders
// Deploy with: supabase functions deploy send-reminders
// Schedule via Supabase pg_cron every 5 minutes to fire real background iOS Web Push alerts.
// Required Edge Function secrets:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') || ''
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') || ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:hello@vocabulum.app'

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

Deno.serve(async () => {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return new Response(JSON.stringify({ error: 'VAPID keys not configured' }), { status: 500 })
  }
  const sb = createClient(SUPABASE_URL, SERVICE_KEY)
  const { data: subs, error } = await sb.from('push_subscriptions').select('*')
  if (error || !subs) {
    return new Response(JSON.stringify({ error: error?.message || 'No subscriptions' }), { status: 500 })
  }

  const nowUtc = new Date()
  let sent = 0

  for (const row of subs) {
    const offsetMin = Number(row.timezone_offset_min) || 0
    const localMs = nowUtc.getTime() - offsetMin * 60000
    const local = new Date(localMs)
    const nowMins = local.getUTCHours() * 60 + local.getUTCMinutes()

    const reminders = Array.isArray(row.reminders_json) ? row.reminders_json : []
    const due = reminders.some((r: { enabled?: boolean; time?: string }) => {
      if (r.enabled === false) return false
      const target = parseMinutes(r.time || '')
      return target >= 0 && Math.abs(target - nowMins) <= 2
    })
    if (!due) continue

    // Pick next due spaced-repetition word for this user
    const { data: dueWord } = await sb
      .from('word_progress')
      .select('word_id, word')
      .eq('user_id', row.user_id)
      .lte('next_review_at', nowUtc.toISOString())
      .order('next_review_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    const payload = JSON.stringify({
      title: dueWord?.word ? `${dueWord.word} — Daily Review` : 'Vocabulum · Word Reminder',
      body: dueWord?.word ? 'Tap to test your recall and hear pronunciation.' : 'Your daily vocabulary word is ready.',
      wordId: dueWord?.word_id || null,
      tag: 'vocabulum-push-' + Math.floor(nowUtc.getTime() / 60000)
    })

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

  return new Response(JSON.stringify({ ok: true, checked: subs.length, sent }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
