;(() => {
const SUPABASE_URL = 'https://yfgrhoshcsmelzbhmxhp.supabase.co'
const STORAGE_KEY = 'vocabulum_pwa_v2'

let submitted = false
let submittedSchool = ''

function ms(name, cls = '') {
  return `<span class="material-symbols-rounded ${cls}" aria-hidden="true">${name}</span>`
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]))
}

function showToast(msg) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(showToast._t)
  showToast._t = setTimeout(() => el.classList.remove('show'), 2600)
}

function applyTheme() {
  let pref = 'system'
  let icon = 'mesa'
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    if (raw.theme) pref = raw.theme
    if (raw.appIcon) icon = raw.appIcon
  } catch {}
  const resolved = pref === 'mesa'
    ? 'mesa'
    : (pref === 'dark' || (pref === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)')?.matches) ? 'dark' : 'light')
  const activeIcon = resolved === 'dark' ? 'dark' : (resolved === 'mesa' ? 'terracotta' : (icon === 'classic' ? 'classic' : 'mesa'))
  document.documentElement.setAttribute('data-theme', resolved)
  document.documentElement.setAttribute('data-accent', (resolved === 'light' && icon === 'classic') ? 'ink' : 'mesa')
  const hex = resolved === 'dark' ? '#161310' : (resolved === 'mesa' ? '#8a3122' : '#efe5cf')
  document.documentElement.style.backgroundColor = hex
  document.body.style.backgroundColor = hex
  const favSvg = document.querySelector('link[rel="icon"][type="image/svg+xml"]')
  if (favSvg) favSvg.href = `assets/logos/icon/${activeIcon}/vocabulum-${activeIcon}.svg?v=153`
  return activeIcon
}

function render() {
  const icon = applyTheme()
  const root = document.getElementById('districtsRoot')
  if (!root) return

  const wmHtml = window.VOCABULUM_WORDMARK?.renderWordmark ? window.VOCABULUM_WORDMARK.renderWordmark(icon, 40) : '<span class="serif" style="font-size:22px">Vocabulum</span>'
  root.innerHTML = `
    <div class="dk-landing" style="max-width:1120px;margin:0 auto;padding:0 20px">
      <header class="dk-land-nav" style="padding:18px 0">
        <a href="/" class="dk-land-brand" style="text-decoration:none;color:inherit">
          ${wmHtml}
        </a>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <a href="/" class="app-btn" style="flex:none;padding:8px 15px;text-decoration:none">Home</a>
          <a href="/admin/login" class="app-btn" style="flex:none;padding:8px 15px;text-decoration:none">Admin Portal</a>
          <a href="/login" class="app-btn p" style="flex:none;padding:8px 15px;text-decoration:none">Sign In</a>
        </div>
      </header>

      <main style="padding:24px 0 48px;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px;align-items:start">
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="app-eyebrow" style="color:var(--red)">FOR SCHOOLS &amp; DISTRICTS</div>
          <h1 class="serif" style="margin:0;font-size:clamp(30px,4.2vw,44px);line-height:1.12">Built for classrooms, approved for districts.</h1>
          <p class="app-pos" style="font-size:15px;line-height:1.6;margin:0">
            Vocabulum is always free for individual teachers and students. When an entire school or district wants shared curriculum syncing, Google Classroom roster import, and an approval-only District Admin Console, we work directly with your team.
          </p>

          <div class="app-card set-card" style="gap:12px">
            <div class="app-eyebrow set-label">${ms('verified_user', 'ms-xs')} Included in the District Plan</div>
            <ul class="dk-plan-list" style="margin:0">
              <li>${ms('admin_panel_settings', 'ms-xs')} Dedicated approval-only District Administrator Console</li>
              <li>${ms('sync', 'ms-xs')} Multi-class book syncing &amp; full-text curriculum reader</li>
              <li>${ms('download', 'ms-xs')} 1-click Google Classroom roster &amp; course import</li>
              <li>${ms('accessibility_new', 'ms-xs')} IEP/504 Accessibility (Dyslexia mode, text scale, 0.75x audio)</li>
              <li>${ms('shield', 'ms-xs')} COPPA, FERPA &amp; California SOPIPA/AB 1584 ready (zero ads, SDPC NDPA available)</li>
              <li>${ms('lock', 'ms-xs')} Shared Chromebook auto-lock, Passkeys &amp; Class Join Locks</li>
            </ul>
          </div>

          <div class="app-pos" style="font-size:13px;line-height:1.5">
            Prefer email directly? Write to <b>districts@v.demopendium.org</b> anytime.
          </div>
        </div>

        <div class="app-card set-card" style="padding:24px">
          ${submitted ? `
            <div style="display:flex;flex-direction:column;gap:12px;padding:12px 0">
              <div class="app-eyebrow" style="color:var(--green)">${ms('check_circle', 'ms-xs')} INQUIRY RECEIVED</div>
              <div class="serif" style="font-size:26px;line-height:1.15">Thanks for reaching out!</div>
              <div class="app-pos" style="font-size:14.5px;line-height:1.55">
                We've received your request for <b>${escapeHtml(submittedSchool)}</b> and sent a confirmation to your email. We'll follow up shortly with district onboarding details and pricing.
              </div>
              <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap">
                <a href="/" class="app-btn p" style="text-decoration:none;flex:none;padding:10px 18px">Back to Home</a>
                <button type="button" class="app-btn" id="distAnotherBtn" style="flex:none;padding:10px 16px">Send Another</button>
              </div>
            </div>
          ` : `
            <div class="app-eyebrow set-label">${ms('mail', 'ms-xs')} Contact Us</div>
            <div class="serif" style="font-size:24px;line-height:1.15">Request District Access</div>
            <div class="app-pos" style="font-size:13px;line-height:1.45">Tell us about your school or district and we'll get right back to you.</div>

            <form id="distContactForm" style="display:flex;flex-direction:column;gap:11px;margin-top:4px">
              <input type="text" id="distHoneypot" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0" aria-hidden="true">
              <div class="set-field-row">
                <label class="set-field">
                  <span>Your Name *</span>
                  <input class="app-input" id="distName" required placeholder="Jane Smith">
                </label>
                <label class="set-field">
                  <span>Role / Title</span>
                  <input class="app-input" id="distRole" placeholder="Principal, Curriculum Director...">
                </label>
              </div>
              <label class="set-field">
                <span>Work Email *</span>
                <input class="app-input" id="distEmail" type="email" required placeholder="jsmith@district.edu">
              </label>
              <div class="set-field-row">
                <label class="set-field">
                  <span>School or District Name *</span>
                  <input class="app-input" id="distSchool" required placeholder="Minerva Local Schools">
                </label>
                <label class="set-field">
                  <span>Estimated Size</span>
                  <select class="app-select" id="distSize">
                    <option value="">Select size...</option>
                    <option value="Under 250 students">Under 250 students</option>
                    <option value="250 - 1,000 students">250 - 1,000 students</option>
                    <option value="1,000 - 5,000 students">1,000 - 5,000 students</option>
                    <option value="5,000+ students">5,000+ students</option>
                  </select>
                </label>
              </div>
              <label class="set-field">
                <span>How can we help?</span>
                <textarea class="app-input" id="distMsg" rows="4" placeholder="Tell us about your ELA classes, timeline, or any compliance paperwork you need..." style="padding:10px 12px;resize:vertical;line-height:1.5"></textarea>
              </label>
              <button type="submit" class="app-btn p" id="distSubmitBtn" style="width:100%;padding:12px 16px;margin-top:2px">${ms('send', 'ms-sm')} Send Inquiry</button>
            </form>
          `}
        </div>
      </main>

      <footer class="dk-land-footer">
        <span>© 2026 Vocabulum · COPPA, FERPA &amp; California Privacy Ready</span>
        <div style="display:flex;gap:16px">
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </div>
      </footer>
    </div>
  `

  const anotherBtn = root.querySelector('#distAnotherBtn')
  if (anotherBtn) anotherBtn.onclick = () => { submitted = false; render() }

  const form = root.querySelector('#distContactForm')
  if (form) form.onsubmit = async e => {
    e.preventDefault()
    const btn = root.querySelector('#distSubmitBtn')
    const payload = {
      name: (root.querySelector('#distName')?.value || '').trim(),
      role: (root.querySelector('#distRole')?.value || '').trim(),
      email: (root.querySelector('#distEmail')?.value || '').trim(),
      schoolName: (root.querySelector('#distSchool')?.value || '').trim(),
      size: (root.querySelector('#distSize')?.value || '').trim(),
      message: (root.querySelector('#distMsg')?.value || '').trim(),
      website: (root.querySelector('#distHoneypot')?.value || '').trim()
    }
    if (!payload.name || !payload.email || !payload.schoolName) {
      return showToast('Please fill in your name, work email, and school/district.')
    }
    btn.disabled = true
    btn.textContent = 'Sending...'
    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/district-inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const out = await resp.json().catch(() => ({}))
      if (!resp.ok || out?.error) {
        btn.disabled = false
        btn.innerHTML = `${ms('send', 'ms-sm')} Send Inquiry`
        return showToast(out?.error || 'Could not send inquiry. Please email districts@v.demopendium.org.')
      }
      submitted = true
      submittedSchool = payload.schoolName
      render()
    } catch {
      btn.disabled = false
      btn.innerHTML = `${ms('send', 'ms-sm')} Send Inquiry`
      showToast('Network error. Please email districts@v.demopendium.org.')
    }
  }
}

render()
})()
