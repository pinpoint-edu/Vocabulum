import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
}

function buildSecurityEmailHtml({ badgeText, headline, subhead, intro, detailRows, ctaUrl, ctaLabel }) {
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
  const rowsHtml = (detailRows || []).map(([k, v]) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eadfcd;font-size:13.5px;color:#7a6856;font-family:${font}">${k}</td>
      <td align="right" style="padding:10px 0;border-bottom:1px solid #eadfcd;font-size:13.5px;font-weight:600;color:#2a2018;font-family:${font}">${v}</td>
    </tr>
  `).join("")

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#e6dbc0;font-family:${font};color:#2a2018">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#e6dbc0;padding:28px 14px">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#fffdf7;border:1px solid #d9cbb0;border-radius:20px;overflow:hidden;box-shadow:0 8px 28px rgba(42,32,24,0.08)">
          <tr>
            <td style="padding:18px 28px;background-color:#f7f0de;border-bottom:1px solid #e6dbc0">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-right:10px;vertical-align:middle">
                          <img src="https://v.demopendium.org/assets/icon-terracotta-192.png" width="34" height="34" alt="Vocabulum" style="display:block;border-radius:9px;border:1px solid #dfd2b8">
                        </td>
                        <td style="vertical-align:middle;font-size:19px;font-weight:700;color:#2a2018;letter-spacing:-0.02em;font-family:Georgia,'Times New Roman',serif">Vocabulum</td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle">
                    <span style="display:inline-block;padding:4px 11px;border-radius:99px;background-color:#efe5cf;border:1px solid #dfd2b8;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#b84a36;font-family:${font}">${badgeText || "Security Alert"}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px 28px;background-color:#b84a36;color:#ffffff">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.82);margin-bottom:8px;font-family:${font}">ACCOUNT PROTECTION</div>
              <h1 style="margin:0 0 8px;font-size:28px;line-height:1.18;font-weight:700;color:#ffffff;letter-spacing:-0.02em;font-family:Georgia,'Times New Roman',serif">${headline}</h1>
              <p style="margin:0;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,0.9);font-family:${font}">${subhead || ""}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px">
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#4a3c30;font-family:${font}">${intro}</p>
              ${rowsHtml ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f0de;border:1px solid #e4d8be;border-radius:14px;padding:6px 18px;margin-bottom:24px">${rowsHtml}</table>` : ""}
              ${ctaUrl ? `
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px">
                  <tr>
                    <td style="border-radius:12px;background-color:#b84a36">
                      <a href="${ctaUrl}" style="display:inline-block;padding:13px 26px;font-size:14.5px;font-weight:600;color:#ffffff;text-decoration:none;font-family:${font}">${ctaLabel || "Review Account Security"}</a>
                    </td>
                  </tr>
                </table>
              ` : ""}
              <p style="margin:0;font-size:13px;line-height:1.55;color:#7a6856;font-family:${font}">
                If you made this change, no further action is needed. If you didn't authorize this, reset your password right away at <a href="https://v.demopendium.org/login" style="color:#b84a36;font-weight:600;text-decoration:none">v.demopendium.org/login</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px;background-color:#f7f0de;border-top:1px solid #e6dbc0;font-size:12px;line-height:1.6;color:#7a6856;font-family:${font}">
              <div style="margin-bottom:6px">
                <a href="https://v.demopendium.org" style="color:#2a2018;font-weight:600;text-decoration:none">Vocabulum</a>
                &nbsp;·&nbsp;
                <a href="https://v.demopendium.org/privacy" style="color:#7a6856;text-decoration:none">Privacy Policy</a>
                &nbsp;·&nbsp;
                <a href="https://v.demopendium.org/terms" style="color:#7a6856;text-decoration:none">Terms of Service</a>
              </div>
              <div>© 2026 Vocabulum · Advanced English, defined in words you already know.</div>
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
      ? "Two-factor authentication is active"
      : isMfaOff
        ? "Two-factor authentication was disabled"
        : "Your password was changed"
    const subhead = isMfaOn
      ? "Your account now requires a 6-digit authenticator code on sign-in."
      : isMfaOff
        ? "Authenticator app verification was removed from your account."
        : "We're letting you know your Vocabulum password was just updated."
    const intro = isMfaOn
      ? "Your Vocabulum account is now protected with TOTP two-factor authentication. Keep your authenticator app handy when signing in on new devices."
      : isMfaOff
        ? "Two-factor authentication was turned off on your Vocabulum account. If you did not make this change, secure your account immediately."
        : "This email confirms that the password for your Vocabulum account was recently changed."

    const html = buildSecurityEmailHtml({
      badgeText: isMfaOn ? "2FA Active" : (isMfaOff ? "2FA Disabled" : "Password Updated"),
      headline,
      subhead,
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
