import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from "https://esm.sh/@simplewebauthn/server@13.1.2"

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
}

const RP_NAME = "Vocabulum"
const ALLOWED_ORIGINS = [
  "https://v.demopendium.org",
  "https://getvocabulum.vercel.app"
]

function getRpConfig(req: Request) {
  const origin = req.headers.get("origin") || "https://v.demopendium.org"
  let rpID = "v.demopendium.org"
  try {
    const u = new URL(origin)
    if (u.hostname === "v.demopendium.org" || u.hostname.endsWith(".demopendium.org")) rpID = u.hostname
    else if (u.hostname.endsWith(".vercel.app")) rpID = u.hostname
    else if (u.hostname === "localhost" || u.hostname === "127.0.0.1") rpID = u.hostname
  } catch {}
  return { rpID, origin }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = ""
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function base64UrlToBytes(b64u: string): Uint8Array {
  const pad = b64u.length % 4 === 0 ? "" : "=".repeat(4 - (b64u.length % 4))
  const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/") + pad
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" }
  })
}

async function sendPasskeyEmail(email: string, action: "added" | "removed", deviceName: string) {
  const resendKey = Deno.env.get("RESEND_API_KEY") || ""
  if (!resendKey || !email) return
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
  const isAdd = action === "added"
  const when = new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" }) + " ET"
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#e6dbc0;font-family:${font};color:#2a2018">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#e6dbc0;padding:28px 14px"><tr><td align="center">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#fffdf7;border:1px solid #d9cbb0;border-radius:20px;overflow:hidden">
      <tr><td style="padding:18px 28px;background-color:#f7f0de;border-bottom:1px solid #e6dbc0">
        <table role="presentation" cellspacing="0" cellpadding="0"><tr>
          <td style="padding-right:10px;vertical-align:middle"><img src="https://v.demopendium.org/assets/logos/seal/mesa/vocabulum-mesa-192.png" width="38" height="38" alt="Vocabulum" style="display:block;border:none"></td>
          <td style="vertical-align:middle;font-size:19px;font-weight:700;color:#2a2018;font-family:Georgia,'Times New Roman',serif">Vocabulum</td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:32px 28px 28px;background-color:#b84a36;color:#ffffff">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.82);margin-bottom:8px;font-family:${font}">PASSKEY SECURITY</div>
        <h1 style="margin:0 0 8px;font-size:28px;line-height:1.18;font-weight:700;color:#ffffff;font-family:Georgia,'Times New Roman',serif">${isAdd ? "New passkey added" : "Passkey removed"}</h1>
        <p style="margin:0;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,0.9);font-family:${font}">${isAdd ? "You can now sign in to Vocabulum with Face ID, Touch ID, or your device passkey." : "A passkey was removed from your Vocabulum account."}</p>
      </td></tr>
      <tr><td style="padding:28px">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f0de;border:1px solid #e4d8be;border-radius:14px;padding:6px 18px;margin-bottom:22px">
          <tr><td style="padding:10px 0;border-bottom:1px solid #eadfcd;font-size:13.5px;color:#7a6856;font-family:${font}">Account</td><td align="right" style="padding:10px 0;border-bottom:1px solid #eadfcd;font-size:13.5px;font-weight:600;color:#2a2018;font-family:${font}">${email}</td></tr>
          <tr><td style="padding:10px 0;border-bottom:1px solid #eadfcd;font-size:13.5px;color:#7a6856;font-family:${font}">Passkey</td><td align="right" style="padding:10px 0;border-bottom:1px solid #eadfcd;font-size:13.5px;font-weight:600;color:#2a2018;font-family:${font}">${deviceName}</td></tr>
          <tr><td style="padding:10px 0;font-size:13.5px;color:#7a6856;font-family:${font}">Time</td><td align="right" style="padding:10px 0;font-size:13.5px;font-weight:600;color:#2a2018;font-family:${font}">${when}</td></tr>
        </table>
        <p style="margin:0;font-size:13px;line-height:1.55;color:#7a6856;font-family:${font}">If you did not make this change, review your account immediately at <a href="https://v.demopendium.org/settings?tab=account" style="color:#b84a36;font-weight:600;text-decoration:none">v.demopendium.org</a>.</p>
      </td></tr>
      <tr><td style="padding:20px 28px;background-color:#f7f0de;border-top:1px solid #e6dbc0;font-size:12px;color:#7a6856;font-family:${font}">
        <div style="margin-bottom:6px"><a href="https://v.demopendium.org" style="color:#2a2018;font-weight:600;text-decoration:none">Vocabulum</a> &nbsp;·&nbsp; <a href="https://v.demopendium.org/privacy" style="color:#7a6856;text-decoration:none">Privacy Policy</a> &nbsp;·&nbsp; <a href="https://v.demopendium.org/terms" style="color:#7a6856;text-decoration:none">Terms of Service</a></div>
        <div>© 2026 Vocabulum</div>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Vocabulum <noreply@v.demopendium.org>",
        to: [email],
        subject: isAdd ? "New passkey added to your Vocabulum account" : "Passkey removed from your Vocabulum account",
        html
      })
    })
  } catch {}
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || ""
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || ""
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

    const body = await req.json().catch(() => ({}))
    const action = String(body?.action || "")
    const { rpID, origin } = getRpConfig(req)

    // Clean expired challenges opportunistically
    await admin.from("webauthn_challenges").delete().lt("expires_at", new Date().toISOString())

    // Helper for authenticated actions
    const requireUser = async () => {
      const authHeader = req.headers.get("Authorization") || ""
      if (!authHeader) return null
      const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } })
      const { data: { user } } = await userClient.auth.getUser()
      return user || null
    }

    if (action === "list") {
      const user = await requireUser()
      if (!user) return json({ error: "Unauthorized" }, 401)
      const { data } = await admin
        .from("user_passkeys")
        .select("id, device_name, created_at, last_used_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
      return json({ passkeys: data || [] })
    }

    if (action === "delete") {
      const user = await requireUser()
      if (!user) return json({ error: "Unauthorized" }, 401)
      const credId = String(body?.id || "")
      if (!credId) return json({ error: "Missing passkey id" }, 400)
      const { data: existing } = await admin.from("user_passkeys").select("device_name").eq("id", credId).eq("user_id", user.id).maybeSingle()
      await admin.from("user_passkeys").delete().eq("id", credId).eq("user_id", user.id)
      if (user.email) await sendPasskeyEmail(user.email, "removed", existing?.device_name || "Device Passkey")
      return json({ ok: true })
    }

    if (action === "register-options") {
      const user = await requireUser()
      if (!user) return json({ error: "Unauthorized" }, 401)
      const { data: existing } = await admin.from("user_passkeys").select("id, transports").eq("user_id", user.id)
      const options = await generateRegistrationOptions({
        rpName: RP_NAME,
        rpID,
        userName: user.email || user.id,
        userDisplayName: user.user_metadata?.full_name || user.email || "Vocabulum User",
        attestationType: "none",
        excludeCredentials: (existing || []).map((c: any) => ({
          id: c.id,
          transports: Array.isArray(c.transports) ? c.transports : undefined
        })),
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "preferred"
        }
      })
      await admin.from("webauthn_challenges").insert({
        challenge: options.challenge,
        user_id: user.id,
        purpose: "register"
      })
      return json({ options })
    }

    if (action === "register-verify") {
      const user = await requireUser()
      if (!user) return json({ error: "Unauthorized" }, 401)
      const response = body?.response
      const deviceName = String(body?.deviceName || "Device Passkey").slice(0, 60)
      if (!response) return json({ error: "Missing WebAuthn response" }, 400)

      const { data: chRows } = await admin
        .from("webauthn_challenges")
        .select("id, challenge")
        .eq("user_id", user.id)
        .eq("purpose", "register")
        .order("expires_at", { ascending: false })
        .limit(3)

      let verifiedResult: any = null
      let matchedChId = ""
      for (const ch of (chRows || [])) {
        try {
          const ver = await verifyRegistrationResponse({
            response,
            expectedChallenge: ch.challenge,
            expectedOrigin: [...new Set([origin, ...ALLOWED_ORIGINS])],
            expectedRPID: rpID,
            requireUserVerification: false
          })
          if (ver.verified && ver.registrationInfo) {
            verifiedResult = ver.registrationInfo
            matchedChId = ch.id
            break
          }
        } catch {}
      }
      if (!verifiedResult) return json({ error: "Passkey verification failed. Please try again." }, 400)
      if (matchedChId) await admin.from("webauthn_challenges").delete().eq("id", matchedChId)

      const cred = verifiedResult.credential
      const credId = cred.id
      const pubKeyB64 = bytesToBase64Url(cred.publicKey)
      const counter = Number(cred.counter || 0)
      const transports = Array.isArray(response?.response?.transports) ? response.response.transports : []

      const { error: insErr } = await admin.from("user_passkeys").upsert({
        id: credId,
        user_id: user.id,
        public_key: pubKeyB64,
        counter,
        device_name: deviceName,
        transports
      })
      if (insErr) return json({ error: insErr.message }, 500)
      if (user.email) await sendPasskeyEmail(user.email, "added", deviceName)
      return json({ ok: true, id: credId })
    }

    if (action === "login-options") {
      const options = await generateAuthenticationOptions({
        rpID,
        userVerification: "preferred"
      })
      await admin.from("webauthn_challenges").insert({
        challenge: options.challenge,
        purpose: "login"
      })
      return json({ options })
    }

    if (action === "login-verify") {
      const response = body?.response
      const challengeStr = String(body?.challenge || "")
      if (!response?.id || !challengeStr) return json({ error: "Missing passkey response" }, 400)

      const { data: chRow } = await admin
        .from("webauthn_challenges")
        .select("id, challenge")
        .eq("challenge", challengeStr)
        .eq("purpose", "login")
        .maybeSingle()
      if (!chRow) return json({ error: "Passkey challenge expired. Try again." }, 400)
      await admin.from("webauthn_challenges").delete().eq("id", chRow.id)

      const { data: pkRow } = await admin
        .from("user_passkeys")
        .select("*")
        .eq("id", response.id)
        .maybeSingle()
      if (!pkRow) return json({ error: "No Vocabulum account matches this passkey." }, 404)

      const ver = await verifyAuthenticationResponse({
        response,
        expectedChallenge: chRow.challenge,
        expectedOrigin: [...new Set([origin, ...ALLOWED_ORIGINS])],
        expectedRPID: rpID,
        requireUserVerification: false,
        credential: {
          id: pkRow.id,
          publicKey: base64UrlToBytes(pkRow.public_key),
          counter: Number(pkRow.counter || 0),
          transports: Array.isArray(pkRow.transports) ? pkRow.transports : undefined
        }
      })
      if (!ver.verified) return json({ error: "Passkey signature invalid." }, 401)

      await admin.from("user_passkeys").update({
        counter: Number(ver.authenticationInfo?.newCounter ?? pkRow.counter ?? 0),
        last_used_at: new Date().toISOString()
      }).eq("id", pkRow.id)

      const { data: uData, error: uErr } = await admin.auth.admin.getUserById(pkRow.user_id)
      const email = uData?.user?.email
      if (uErr || !email) return json({ error: "Account not found." }, 404)

      const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
        type: "magiclink",
        email
      })
      const tokenHash = linkData?.properties?.hashed_token
      if (linkErr || !tokenHash) return json({ error: linkErr?.message || "Could not create session." }, 500)

      return json({ ok: true, email, token_hash: tokenHash })
    }

    return json({ error: "Unknown action" }, 400)
  } catch (err) {
    return json({ error: String(err?.message || err) }, 500)
  }
})
