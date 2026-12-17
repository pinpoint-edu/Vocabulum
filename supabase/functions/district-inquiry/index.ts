const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' }
  })
}

function escapeHtml(s: string) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m))
}

function buildConfirmationHtml(name: string, schoolName: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background-color:#e6dbc0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2a2018"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#e6dbc0;padding:28px 14px"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#fffdf7;border:1px solid #d9cbb0;border-radius:20px;overflow:hidden"><tr><td style="padding:18px 28px;background-color:#f7f0de;border-bottom:1px solid #e6dbc0"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:10px;vertical-align:middle"><img src="https://v.demopendium.org/assets/logos/seal/mesa/vocabulum-mesa-192.png" width="38" height="38" alt="Vocabulum" style="display:block;border:none"></td><td style="vertical-align:middle;font-size:19px;font-weight:700;color:#2a2018;letter-spacing:-0.02em;font-family:Georgia,'Times New Roman',serif">Vocabulum</td></tr></table></td></tr><tr><td style="padding:28px;background-color:#8a3122;color:#ffffff"><div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#f6d4c6;margin-bottom:6px">SCHOOLS &amp; DISTRICTS</div><div style="font-size:24px;font-weight:700;line-height:1.2;font-family:Georgia,'Times New Roman',serif;color:#ffffff">We received your inquiry</div></td></tr><tr><td style="padding:28px;font-size:15px;line-height:1.6;color:#2a2018"><p style="margin:0 0 14px">Hi ${escapeHtml(name)},</p><p style="margin:0 0 14px">Thank you for reaching out about Vocabulum for <b>${escapeHtml(schoolName)}</b>. Our team has received your request and will follow up shortly with district onboarding details and pricing.</p><p style="margin:0">If you have any immediate questions, simply reply to this email.</p></td></tr><tr><td style="padding:18px 28px;background-color:#f7f0de;border-top:1px solid #e6dbc0;font-size:12px;line-height:1.6;color:#7a6856"><div style="margin-bottom:4px"><a href="https://v.demopendium.org" style="color:#2a2018;font-weight:600;text-decoration:none">Vocabulum</a>&nbsp;·&nbsp;<a href="https://v.demopendium.org/privacy" style="color:#7a6856;text-decoration:none">Privacy Policy</a>&nbsp;·&nbsp;<a href="https://v.demopendium.org/terms" style="color:#7a6856;text-decoration:none">Terms of Service</a></div><div>© 2026 Vocabulum</div></td></tr></table></td></tr></table></body></html>`
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let body: Record<string, unknown> = {}
  try { body = await req.json() } catch { return json({ error: 'Invalid JSON' }, 400) }

  // Honeypot anti-spam trap
  if (String(body.website || '').trim()) {
    return json({ ok: true })
  }

  const name = String(body.name || '').trim().slice(0, 120)
  const role = String(body.role || '').trim().slice(0, 80)
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160)
  const schoolName = String(body.schoolName || '').trim().slice(0, 160)
  const size = String(body.size || '').trim().slice(0, 60)
  const message = String(body.message || '').trim().slice(0, 3000)

  if (!name || !email || !email.includes('@') || !schoolName) {
    return json({ error: 'Name, work email, and school/district name are required.' }, 400)
  }

  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) return json({ error: 'Mail service unavailable.' }, 500)

  const internalSubject = `District Inquiry: ${schoolName} (${name})`
  const internalText = [
    `New School / District Inquiry from v.demopendium.org/districts`,
    ``,
    `Name: ${name}`,
    `Role: ${role || 'Not specified'}`,
    `Work Email: ${email}`,
    `School / District: ${schoolName}`,
    `Estimated Size: ${size || 'Not specified'}`,
    ``,
    `Message:`,
    message || '(No additional message provided)'
  ].join('\n')

  // 1. Deliver inquiry straight to districts@v.demopendium.org (lands in /admin Mail Center Inbox!)
  const leadResp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Vocabulum Inquiries <noreply@v.demopendium.org>',
      to: ['districts@v.demopendium.org'],
      reply_to: email,
      subject: internalSubject,
      text: internalText
    })
  })
  if (!leadResp.ok) {
    const err = await leadResp.json().catch(() => ({}))
    return json({ error: err?.message || 'Could not submit inquiry right now.' }, 500)
  }

  // 2. Send clean confirmation email to the requester (best-effort)
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'Vocabulum Districts <districts@v.demopendium.org>',
      to: [email],
      subject: `We received your Vocabulum inquiry (${schoolName})`,
      text: `Hi ${name},\n\nThank you for reaching out about Vocabulum for ${schoolName}. Our team has received your request and will follow up shortly.\n\nVocabulum Team`,
      html: buildConfirmationHtml(name, schoolName)
    })
  }).catch(() => {})

  return json({ ok: true })
})
