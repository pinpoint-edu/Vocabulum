import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
}

function buildSecurityEmailHtml({ headline, intro, detailRows, ctaUrl, ctaLabel }) {
  const rowsHtml = (detailRows || []).map(([k, v]) => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #eadfcd;font-size:13px;color:#7a6856;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">${k}</td>
      <td align="right" style="padding:8px 0;border-bottom:1px solid #eadfcd;font-size:13px;font-weight:600;color:#2a2018;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">${v}</td>
    </tr>
  `).join("")

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#efe5cf;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2a2018">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#efe5cf;padding:32px 16px">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#fffdf7;border:1px solid #dfd3ba;border-radius:20px;overflow:hidden">
          <tr>
            <td style="padding:26px 28px 18px;border-bottom:1px solid #efe5cf">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px">
                    <img src="https://v.demopendium.org/assets/icon-terracotta-192.png" width="40" height="40" alt="Vocabulum" style="display:block;border-radius:11px;border:1px solid #e2d5bc">
                  </td>
                  <td style="vertical-align:middle">
                    <div style="font-size:19px;font-weight:700;color:#2a2018;letter-spacing:-0.02em;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">Vocabulum</div>
                    <div style="font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#b84a36;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">Security Alert</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px">
              <h1 style="margin:0 0 10px;font-size:22px;line-height:1.25;font-weight:700;color:#2a2018;letter-spacing:-0.02em;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">${headline}</h1>
              <p style="margin:0 0 20px;font-size:14.5px;line-height:1.6;color:#5a4a3c;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">${intro}</p>
              ${rowsHtml ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f0de;border:1px solid #e4d8be;border-radius:12px;padding:6px 16px;margin-bottom:22px">${rowsHtml}</table>` : ""}
              ${ctaUrl ? `
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 20px">
                  <tr>
                    <td style="border-radius:12px;background-color:#b84a36">
                      <a href="${ctaUrl}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">${ctaLabel || "Open Vocabulum"}</a>
                    </td>
                  </tr>
                </table>
              ` : ""}
              <p style="margin:0;font-size:12.5px;line-height:1.55;color:#7a6856;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
                If you made this change, you don't need to do anything else. If you did not authorize this change, reset your password immediately at <a href="https://v.demopendium.org/login" style="color:#b84a36;font-weight:600;text-decoration:none">v.demopendium.org</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#f7f0de;border-top:1px solid #eadfcd;font-size:11.5px;color:#7a6856;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
              Vocabulum · Advanced English, defined in words you already know.<br>
              Sent securely via v.demopendium.org
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  try {
    const authHeader = req.headers.get("Authorization") || ""
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || ""
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || ""
    const resendKey = Deno.env.get("RESEND_API_KEY") || ""
    if (!resendKey) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } })
    }

    const sb = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } })
    const { data: { user }, error: uErr } = await sb.auth.getUser()
    if (uErr || !user?.email) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } })
    }

    const body = await req.json().catch(() => ({}))
    const kind = String(body?.type || "password_changed")
    const when = new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" }) + " ET"
    const device = String(body?.device || "Web Browser").slice(0, 80)

    const isMfaOn = kind === "mfa_enabled"
    const isMfaOff = kind === "mfa_disabled"
    const subject = isMfaOn
      ? "Two-factor authentication enabled on Vocabulum"
      : isMfaOff
        ? "Two-factor authentication disabled on Vocabulum"
        : "Your Vocabulum password was changed"
    const headline = isMfaOn
      ? "Two-factor authentication is now active"
      : isMfaOff
        ? "Two-factor authentication was turned off"
        : "Your password was changed"
    const intro = isMfaOn
      ? "Your Vocabulum account is now protected with an authenticator app (TOTP). You'll be asked for a 6-digit code when signing in."
      : isMfaOff
        ? "Two-factor authentication was removed from your Vocabulum account. If you didn't do this, secure your account immediately."
        : "This is a confirmation that the password for your Vocabulum account was just updated."

    const html = buildSecurityEmailHtml({
      headline,
      intro,
      detailRows: [
        ["Account", user.email],
        ["Time", when],
        ["Device", device]
      ],
      ctaUrl: "https://v.demopendium.org/settings?tab=account",
      ctaLabel: "Review Account Security"
    })

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: "Vocabulum <noreply@v.demopendium.org>",
        to: [user.email],
        subject,
        html
      })
    })
    const out = await res.json().catch(() => ({}))
    if (!res.ok) {
      return new Response(JSON.stringify({ error: out?.message || "Email send failed" }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } })
    }
    return new Response(JSON.stringify({ ok: true, id: out.id || null }), { status: 200, headers: { ...CORS, "Content-Type": "application/json" } })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err?.message || err) }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } })
  }
})
