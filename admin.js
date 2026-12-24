;(() => {
const { DEFAULT_STATE } = window.VOCABULUM_DATA
const DB = window.VOCABULUM_DB
const STORAGE_KEY = 'vocabulum_pwa_v2'

const ADMIN_DRAFTS_KEY = 'vocabulum_admin_drafts_v1'
const _savedAdminDraft = (() => {
  try { return JSON.parse(localStorage.getItem(ADMIN_DRAFTS_KEY) || '{}') || {} } catch { return {} }
})()
let state = loadState()
let status = { loaded: false, isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
let activeTab = _savedAdminDraft.activeTab || 'mail' // 'mail' | 'districts' | 'admins' | 'dev' | 'school'
let mailData = { fromOptions: [], logs: [], resendRecent: [], received: [] }
let mailFolder = _savedAdminDraft.mailFolder || 'inbox' // 'inbox' | 'sent'
let mailQuery = ''
let openMsg = null // { kind: 'received'|'sent', id, from, to, subject, text, html, created_at, status }
let loadingMsgId = ''
let composeOpen = Boolean(_savedAdminDraft.composeOpen)
let composeMode = _savedAdminDraft.composeMode || 'new' // 'new' | 'reply' | 'forward'
let composeFormat = 'text' // 'text' | 'html' | 'preview'
let mailViewMode = 'html' // 'html' | 'text'
let composeDraft = {
  fromIdx: 1, lockedFrom: '', to: '', subject: '', body: '', replyToName: '', branded: true,
  ...(_savedAdminDraft.composeDraft && typeof _savedAdminDraft.composeDraft === 'object' ? _savedAdminDraft.composeDraft : {})
}
let inlineReplyOpen = false
let mobAdminOpen = false
function saveAdminDrafts() {
  try {
    localStorage.setItem(ADMIN_DRAFTS_KEY, JSON.stringify({
      activeTab, mailFolder, composeOpen, composeMode, composeDraft
    }))
  } catch {}
}
window.addEventListener('pagehide', saveAdminDrafts)
document.addEventListener('visibilitychange', () => { if (document.hidden) saveAdminDrafts() })

function resolveLockedFrom(msg) {
  if (!msg) return 'wyatt@v.demopendium.org'
  const raw = msg.kind === 'received' ? String(msg.to || '') : String(msg.from || '')
  const match = raw.match(/[a-zA-Z0-9._%+-]+@v\.demopendium\.org/i)
  return match ? match[0].toLowerCase() : 'wyatt@v.demopendium.org'
}
let districtAdmins = []
let platformAdmins = []
let exampleReports = []
let cleanDbResult = null
let cleanDbBusy = false
let schoolOverview = null
let schoolLookup = ''
let schoolSubTab = 'overview' // 'overview' | 'teachers' | 'classes' | 'students' (for platform admin inside school tab)
let schoolFilterQuery = ''
let schoolTeacherFilter = ''
let confirmDeleteClassId = ''
let schoolAddOpen = false
let schoolAddQuery = ''
let schoolAddResults = []
let classStatusFilter = 'all' // 'all' | 'open' | 'locked'
let studentMasteryFilter = 'all' // 'all' | 'support' | 'ontrack'
let schoolAuditLog = (() => {
  try { return JSON.parse(localStorage.getItem('vocabulum_school_audit_v1') || '[]') || [] } catch { return [] }
})()
function pushSchoolAudit(actionText) {
  const entry = { at: new Date().toISOString(), text: actionText }
  schoolAuditLog = [entry, ...schoolAuditLog].slice(0, 25)
  try { localStorage.setItem('vocabulum_school_audit_v1', JSON.stringify(schoolAuditLog)) } catch {}
}

function ms(name, cls = '') {
  return `<span class="material-symbols-rounded ${cls}" data-ic="${name}" aria-hidden="true">${name}</span>`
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

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_STATE)
    return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) }
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch {}
  if (DB?.getUser?.()) DB.pushUserState(state)
}

function getResolvedTheme() {
  const pref = state.theme || 'system'
  if (pref === 'mesa') return 'mesa'
  if (pref === 'dark' || (pref === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)')?.matches)) return 'dark'
  return 'light'
}

function getActiveIconId() {
  const resolved = getResolvedTheme()
  if (resolved === 'dark') return 'dark'
  if (resolved === 'mesa') return 'terracotta'
  return state.appIcon === 'classic' ? 'classic' : 'mesa'
}

function applyTheme() {
  const resolved = getResolvedTheme()
  const iconId = getActiveIconId()
  document.documentElement.setAttribute('data-theme', resolved)
  document.documentElement.setAttribute('data-accent', (resolved === 'light' && state.appIcon === 'classic') ? 'ink' : 'mesa')
  const hex = resolved === 'dark' ? '#161310' : (resolved === 'mesa' ? '#8a3122' : '#efe5cf')
  document.documentElement.style.backgroundColor = hex
  document.body.style.backgroundColor = hex
  const favSvg = document.querySelector('link[rel="icon"][type="image/svg+xml"]')
  if (favSvg) favSvg.href = `assets/logos/icon/${iconId}/vocabulum-${iconId}.svg?v=153`
  const favPng = document.querySelector('link[rel="icon"][type="image/png"]')
  if (favPng) favPng.href = `assets/icon-${iconId}-192.png?v=153`
}

function getWordmarkHtml(height = 36) {
  const id = getActiveIconId()
  if (window.VOCABULUM_WORDMARK?.renderWordmark) return window.VOCABULUM_WORDMARK.renderWordmark(id, height)
  return `<span class="serif">Vocabulum</span>`
}

function genPassword(len = 14) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%'
  const arr = crypto.getRandomValues(new Uint32Array(len))
  return Array.from(arr, x => chars[x % chars.length]).join('')
}

async function loadTabData() {
  if (status.isPlatformAdmin) {
    if (activeTab === 'mail') {
      const r = await DB.callAdminConsole({ action: 'list-mail' })
      if (!r?.error) mailData = r
    } else if (activeTab === 'districts') {
      const r = await DB.callAdminConsole({ action: 'list-district-admins' })
      if (!r?.error) districtAdmins = r.districtAdmins || []
    } else if (activeTab === 'admins') {
      const r = await DB.callAdminConsole({ action: 'list-admins' })
      if (!r?.error) platformAdmins = r.admins || []
    } else if (activeTab === 'reports') {
      const r = await DB.callAdminConsole({ action: 'list-example-reports' })
      if (!r?.error) exampleReports = r.reports || []
    } else if (activeTab === 'school') {
      const r = await DB.callAdminConsole({ action: 'district-overview', school: schoolLookup || state.profile?.school || '' })
      if (!r?.error) schoolOverview = r
    }
  } else if (status.isDistrictAdmin) {
    const r = await DB.callAdminConsole({ action: 'district-overview', school: schoolLookup || status.districtSchool || '' })
    if (!r?.error) schoolOverview = r
  }
  render()
}

function splitQuotedReply(text) {
  const raw = String(text || '')
  const m = raw.match(/\r?\n\s*On .{10,120} wrote:\s*\r?\n/i)
  if (m && m.index > 0) {
    return { main: raw.slice(0, m.index).trimEnd(), quoted: raw.slice(m.index).trim() }
  }
  const lines = raw.split(/\r?\n/)
  const qIdx = lines.findIndex((l, i) => i > 0 && l.trim().startsWith('>'))
  if (qIdx > 0) {
    return { main: lines.slice(0, qIdx).join('\n').trimEnd(), quoted: lines.slice(qIdx).join('\n').trim() }
  }
  return { main: raw, quoted: '' }
}

function getSenderDisplay(raw) {
  const s = String(raw || '').trim()
  const m = s.match(/^([^<]+)<([^>]+)>$/)
  if (m) return { name: m[1].trim().replace(/^"|"$/g, ''), email: m[2].trim() }
  return { name: s.split('@')[0] || 'Unknown', email: s }
}

function getEmailInitial(raw) {
  const d = getSenderDisplay(raw)
  return (d.name[0] || d.email[0] || 'V').toUpperCase()
}

function formatMailTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function renderMailTab() {
  const fromOpts = mailData.fromOptions?.length ? mailData.fromOptions : ['Vocabulum <noreply@v.demopendium.org>']
  const receivedList = (mailData.received || []).map(m => ({
    kind: 'received',
    id: m.id,
    from: m.from || 'Unknown',
    to: Array.isArray(m.to) ? m.to.join(', ') : (m.to || ''),
    subject: m.subject || '(No subject)',
    snippet: m.to ? `To ${Array.isArray(m.to) ? m.to[0] : m.to}` : '',
    created_at: m.created_at
  }))

  // Merge admin_mail_log + resendRecent cleanly for Sent folder
  const sentMap = new Map()
  for (const m of (mailData.logs || [])) {
    const k = m.resend_id || m.id
    sentMap.set(k, {
      kind: 'sent',
      id: k,
      from: m.from_addr || 'Vocabulum',
      to: m.to_addr || '',
      subject: m.subject || '(No subject)',
      snippet: (m.body_text || '').replace(/\s+/g, ' ').slice(0, 90),
      text: m.body_text || '',
      created_at: m.created_at,
      status: 'sent'
    })
  }
  for (const e of (mailData.resendRecent || [])) {
    if (sentMap.has(e.id)) {
      sentMap.get(e.id).status = e.last_event || 'sent'
    } else {
      sentMap.set(e.id, {
        kind: 'sent',
        id: e.id,
        from: e.from || 'Vocabulum',
        to: Array.isArray(e.to) ? e.to.join(', ') : (e.to || ''),
        subject: e.subject || '(No subject)',
        snippet: `Delivered via Resend`,
        text: '',
        created_at: e.created_at,
        status: e.last_event || 'sent'
      })
    }
  }
  const sentList = [...sentMap.values()].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))

  const activeListRaw = mailFolder === 'inbox' ? receivedList : sentList
  const q = mailQuery.trim().toLowerCase()
  const activeList = q
    ? activeListRaw.filter(m => `${m.from} ${m.to} ${m.subject} ${m.snippet}`.toLowerCase().includes(q))
    : activeListRaw

  const composeTitle = composeMode === 'reply'
    ? `Replying to ${composeDraft.replyToName || composeDraft.to}`
    : (composeMode === 'forward' ? `Forwarding message` : 'New Message')

  const renderReader = () => {
    if (loadingMsgId) {
      return `<div class="gm-empty">${ms('hourglass_top', 'ms-sm')} Loading message...</div>`
    }
    if (!openMsg) {
      return `
        <div class="gm-empty">
          <div style="font-size:28px;opacity:.45">${ms('mark_email_unread')}</div>
          <div style="font-weight:600;color:var(--ink)">Select a message to read</div>
          <div style="font-size:12.5px">Click any email on the left, or hit <b>Compose</b> to write a new message.</div>
        </div>
      `
    }
    const sender = getSenderDisplay(openMsg.from)
    const hasHtml = Boolean(String(openMsg.html || '').trim())
    const hasText = Boolean(String(openMsg.text || '').trim())
    const showHtml = hasHtml && (mailViewMode !== 'text' || !hasText)
    const wrapHtmlDoc = raw => {
      const s = String(raw || '')
      const baseTag = '<base target="_blank">'
      if (/<head[\s>]/i.test(s)) return s.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`)
      return `<!doctype html><html><head><meta charset="utf-8">${baseTag}<style>body{margin:16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.55;color:#1e1814;word-break:break-word}img{max-width:100%;height:auto}a{color:#8c2f20}</style></head><body>${s}</body></html>`
    }
    const split = hasText ? splitQuotedReply(openMsg.text) : { main: '', quoted: '' }
    const bodyHtml = showHtml
      ? `<iframe class="gm-body-frame" id="gmHtmlFrame" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" srcdoc="${escapeHtml(wrapHtmlDoc(openMsg.html))}"></iframe>`
      : (hasText
        ? `<div class="gm-body-text">${escapeHtml(split.main)}</div>${split.quoted ? `
            <details style="margin-top:10px">
              <summary style="cursor:pointer;display:inline-flex;align-items:center;padding:2px 9px;border-radius:99px;border:1px solid var(--line);background:var(--inset);color:var(--mute);font-size:12px;font-weight:700;list-style:none" title="Show trimmed content">•••</summary>
              <div class="gm-body-text" style="margin-top:10px;padding-left:12px;border-left:2px solid var(--line);color:var(--mute);font-size:13px">${escapeHtml(split.quoted)}</div>
            </details>
          ` : ''}`
        : `<div class="gm-body-text" style="color:var(--mute)">(No preview available for this email.)</div>`)

    return `
      <div class="gm-mob-back-bar">
        <button type="button" class="detail-back" id="gmMobBackList" style="margin:0">${ms('arrow_back', 'ms-sm')} ${mailFolder === 'inbox' ? 'Inbox' : 'Sent'}</button>
      </div>
      <div class="gm-read-head">
        <div class="gm-read-subj-row">
          <h2 class="serif" style="margin:0;font-size:22px;line-height:1.2;flex:1">${escapeHtml(openMsg.subject || '(No subject)')}</h2>
          ${hasHtml && hasText ? `
            <div class="gm-seg" style="flex:none">
              <button type="button" class="gm-seg-btn ${showHtml ? 'on' : ''}" data-gm-vmode="html" style="padding:4px 9px;font-size:11.5px">HTML</button>
              <button type="button" class="gm-seg-btn ${!showHtml ? 'on' : ''}" data-gm-vmode="text" style="padding:4px 9px;font-size:11.5px">Plain</button>
            </div>
          ` : ''}
          ${openMsg.status ? `<span class="app-pill" style="font-size:11px;flex:none">${escapeHtml(openMsg.status)}</span>` : ''}
        </div>
        <div class="gm-read-meta">
          <div class="gm-av">${escapeHtml(getEmailInitial(openMsg.from))}</div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap">
              <b style="font-size:13.5px">${escapeHtml(sender.name)}</b>
              <span class="app-pos" style="font-size:12px">&lt;${escapeHtml(sender.email)}&gt;</span>
            </div>
            <div class="app-pos" style="font-size:12px">to ${escapeHtml(openMsg.to || 'me')}${openMsg.created_at ? ` · ${new Date(openMsg.created_at).toLocaleString()}` : ''}</div>
          </div>
          <div style="display:flex;gap:6px;flex:none">
            ${openMsg.kind === 'received' ? `<button type="button" class="app-btn p" id="gmReplyBtn" style="flex:none;padding:7px 13px;font-size:12.5px">${ms('reply', 'ms-xs')} Reply</button>` : ''}
            <button type="button" class="app-btn" id="gmFwdBtn" style="flex:none;padding:7px 12px;font-size:12.5px">${ms('forward', 'ms-xs')} Forward</button>
          </div>
        </div>
      </div>

      <div class="gm-read-body">${bodyHtml}</div>

      ${inlineReplyOpen && openMsg.kind === 'received' ? `
        <div class="gm-inline-reply">
          <div class="gm-reply-banner">
            <span>${ms('reply', 'ms-xs')} <b>Replying to ${escapeHtml(sender.name)}</b> (${escapeHtml(sender.email)})</span>
            <button type="button" class="chip-btn" id="gmCancelInlineReply" style="padding:3px 8px;font-size:11.5px">Discard</button>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:var(--mute)">
            <span><b>From:</b> ${escapeHtml(resolveLockedFrom(openMsg))}</span>
            <span class="app-pill" style="font-size:10.5px;padding:2px 7px">${ms('lock', 'ms-xs')} Thread Locked</span>
          </div>
          <textarea class="app-input" id="gmInlineBody" rows="4" placeholder="Write your reply..." style="padding:10px 12px;resize:vertical;line-height:1.5"></textarea>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mute);cursor:pointer">
              <input type="checkbox" id="gmInlineBranded"> Branded wax-seal header (uncheck for native Gmail reply)
            </label>
            <button type="button" class="app-btn p" id="gmSendInlineReply" style="flex:none;padding:8px 16px">${ms('send', 'ms-xs')} Send Reply</button>
          </div>
        </div>
      ` : ''}
    `
  }

  return `
    <div class="gm-shell gm-v2 ${openMsg || loadingMsgId ? 'mob-reading' : ''}">
      <div class="gm-toolbar">
        <div class="gm-tb-left">
          <div class="gm-seg">
            <button type="button" class="gm-seg-btn ${mailFolder === 'inbox' ? 'on' : ''}" data-gm-folder="inbox">
              ${ms('inbox', 'ms-xs')}
              <span>Inbox</span>
              <span class="gm-cnt">${receivedList.length}</span>
            </button>
            <button type="button" class="gm-seg-btn ${mailFolder === 'sent' ? 'on' : ''}" data-gm-folder="sent">
              ${ms('send', 'ms-xs')}
              <span>Sent</span>
              <span class="gm-cnt">${sentList.length}</span>
            </button>
          </div>
          <div class="gm-search-wrap">
            ${ms('search', 'ms-xs ms-mute')}
            <input class="gm-search-inp" id="gmSearchInp" placeholder="Search ${mailFolder}..." value="${escapeHtml(mailQuery)}">
          </div>
        </div>
        <div class="gm-tb-right">
          <span class="gm-addr-pill" title="wyatt@v.demopendium.org · support@v.demopendium.org · districts@v.demopendium.org">${ms('alternate_email', 'ms-xs')} v.demopendium.org</span>
          <button type="button" class="icon-sq-btn" id="admRefreshMailBtn" title="Refresh mail" aria-label="Refresh mail">${ms('refresh', 'ms-sm')}</button>
          <button type="button" class="app-btn p gm-compose-cta" id="gmNewMsgBtn">${ms('edit', 'ms-xs')} Compose</button>
        </div>
      </div>

      <div class="gm-split">
        <div class="gm-list-pane">
          <div class="gm-list-scroll">
            ${activeList.length ? activeList.map(m => {
              const who = mailFolder === 'inbox' ? getSenderDisplay(m.from) : getSenderDisplay(m.to)
              const isSel = openMsg?.id === m.id || loadingMsgId === m.id
              return `
                <button type="button" class="gm-row ${isSel ? 'on' : ''}" data-gm-open="${escapeHtml(m.id)}" data-gm-kind="${m.kind}">
                  <div class="gm-av sm">${escapeHtml(getEmailInitial(mailFolder === 'inbox' ? m.from : m.to))}</div>
                  <div class="gm-row-body">
                    <div class="gm-row-top">
                      <span class="gm-row-who">${mailFolder === 'sent' ? 'To: ' : ''}${escapeHtml(who.name || who.email)}</span>
                      <span class="gm-row-time">${escapeHtml(formatMailTime(m.created_at))}</span>
                    </div>
                    <div class="gm-row-subj">${escapeHtml(m.subject)}</div>
                    <div class="gm-row-snip">${escapeHtml(m.snippet || who.email)}</div>
                  </div>
                </button>
              `
            }).join('') : `
              <div class="gm-empty" style="padding:48px 20px">
                <div style="font-size:26px;opacity:.4">${ms(mailFolder === 'inbox' ? 'inbox' : 'send')}</div>
                <div style="font-size:13px;font-weight:600;color:var(--ink)">${mailFolder === 'inbox' ? 'Inbox is clear' : 'No sent emails yet'}</div>
              </div>
            `}
          </div>
        </div>

        <div class="gm-read-pane">
          ${renderReader()}
        </div>
      </div>
    </div>

    ${composeOpen ? `
      <div class="gm-compose-dock" id="gmComposeDock">
        <div class="gm-compose-head">
          <div style="display:flex;align-items:center;gap:7px;min-width:0">
            ${ms(composeMode === 'reply' ? 'reply' : (composeMode === 'forward' ? 'forward' : 'edit'), 'ms-xs')}
            <span style="font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(composeTitle)}</span>
          </div>
          <button type="button" class="gm-compose-close" id="gmCloseCompose" aria-label="Close compose">${ms('close', 'ms-xs')}</button>
        </div>
        <div class="gm-compose-body">
          <div class="gm-compose-row">
            <span class="gm-c-lbl">From</span>
            ${composeDraft.lockedFrom ? `
              <span style="flex:1;font-size:13px;color:var(--ink);display:inline-flex;align-items:center;gap:6px">
                ${escapeHtml(composeDraft.lockedFrom)}
                <span class="app-pill" style="font-size:10px;padding:1px 6px">${ms('lock', 'ms-xs')} Locked</span>
              </span>
            ` : `
              <select id="admMailFrom" class="gm-c-sel">
                ${fromOpts.map((f, i) => `<option value="${i}" ${i === composeDraft.fromIdx ? 'selected' : ''}>${escapeHtml(f)}</option>`).join('')}
              </select>
            `}
          </div>
          <div class="gm-compose-row">
            <span class="gm-c-lbl">To</span>
            <input id="admMailTo" type="email" class="gm-c-inp" placeholder="recipient@school.edu" value="${escapeHtml(composeDraft.to || '')}">
          </div>
          <div class="gm-compose-row">
            <span class="gm-c-lbl">Subject</span>
            <input id="admMailSubj" class="gm-c-inp" placeholder="Subject" value="${escapeHtml(composeDraft.subject || '')}">
          </div>
          <div class="gm-compose-mode-bar">
            <div class="gm-seg">
              <button type="button" class="gm-seg-btn ${composeFormat === 'text' ? 'on' : ''}" data-gm-cfmt="text" style="padding:4px 10px;font-size:11.5px">Plain Text</button>
              <button type="button" class="gm-seg-btn ${composeFormat === 'html' ? 'on' : ''}" data-gm-cfmt="html" style="padding:4px 10px;font-size:11.5px">HTML / CSS</button>
              <button type="button" class="gm-seg-btn ${composeFormat === 'preview' ? 'on' : ''}" data-gm-cfmt="preview" style="padding:4px 10px;font-size:11.5px">Preview</button>
            </div>
            ${composeFormat === 'html' ? `<button type="button" class="chip-btn" id="gmInsertHtmlTpl" style="padding:4px 9px;font-size:11.5px">Insert Template</button>` : ''}
          </div>
          ${composeFormat === 'preview'
            ? `<iframe class="gm-c-preview" sandbox="allow-same-origin" srcdoc="${escapeHtml(composeDraft.body || '<p style=\'font-family:sans-serif;color:#777;padding:14px\'>Nothing to preview yet.</p>')}"></iframe>`
            : `<textarea id="admMailBody" class="gm-c-text ${composeFormat === 'html' ? 'gm-c-code' : ''}" rows="9" placeholder="${composeFormat === 'html' ? '<style>body{font-family:Georgia,serif}</style>\n<h2>Hello!</h2>\n<p>Write raw HTML &amp; CSS...</p>' : 'Write your message...'}">${escapeHtml(composeDraft.body || '')}</textarea>`}
          <div class="gm-compose-foot">
            ${composeFormat === 'text' ? `
              <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mute);cursor:pointer">
                <input type="checkbox" id="admMailBranded" ${composeDraft.branded !== false ? 'checked' : ''}> Branded template
              </label>
            ` : `<span class="app-pos" style="font-size:11.5px">Sending raw HTML &amp; CSS</span>`}
            <button type="button" class="app-btn p" id="admSendMailBtn" style="flex:none;padding:8px 16px">${ms('send', 'ms-xs')} Send</button>
          </div>
        </div>
      </div>
    ` : ''}
  `
}

function renderDistrictsTab() {
  const activeAdmins = districtAdmins.filter(d => d.active)
  return `
    <div class="set-grid-2">
      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('domain_add', 'ms-xs')} Approve &amp; Provision District Admin</div>
        <div class="app-pos" style="line-height:1.45">Approval-only access. Creates or updates a District Administrator account with the password you assign.</div>
        <label class="set-field">
          <span>School or District Name</span>
          <input class="app-input" id="admDistSchool" placeholder="e.g. Minerva Local Schools">
        </label>
        <label class="set-field">
          <span>Admin Email</span>
          <input class="app-input" id="admDistEmail" type="email" placeholder="principal@district.edu">
        </label>
        <label class="set-field">
          <span>Assigned Password (8+ chars)</span>
          <div style="display:flex;gap:8px;align-items:stretch">
            <input class="app-input" id="admDistPass" placeholder="Password" value="${escapeHtml(genPassword(12))}" style="flex:1;min-width:0">
            <button type="button" class="app-btn" id="admGenPassBtn" style="flex:none;padding:0 12px" title="Generate random password">${ms('casino', 'ms-sm')}</button>
          </div>
        </label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;line-height:1.35">
          <input type="checkbox" id="admDistSendEmail" checked style="flex:none">
          <span>Email credentials from districts@v.demopendium.org</span>
        </label>
        <button type="button" class="app-btn p" id="admCreateDistBtn" style="align-self:flex-start;padding:10px 18px">${ms('verified_user', 'ms-sm')} Approve District Admin</button>
      </div>

      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('domain', 'ms-xs')} Approved District Admins</div>
          <span class="app-pill" style="font-size:11px;font-weight:600">${activeAdmins.length} Active</span>
        </div>
        ${activeAdmins.length ? `
          <div class="set-pk-list">
            ${activeAdmins.map(d => {
              const schools = String(d.school_name || '').split('||').map(s => s.trim()).filter(Boolean)
              const primarySchool = schools[0] || 'Unnamed School'
              const extraSchools = schools.slice(1)
              const approvedDate = d.created_at ? new Date(d.created_at).toLocaleDateString() : ''
              return `
                <div class="set-method-row" style="align-items:center;gap:12px">
                  <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px">
                    <div style="font-weight:600;font-size:14px;line-height:1.3;word-break:break-word">${escapeHtml(primarySchool)}</div>
                    ${extraSchools.length ? `
                      <div style="display:flex;gap:5px;flex-wrap:wrap;margin:1px 0">
                        ${extraSchools.map(s => `<span class="app-pill" style="font-size:10.5px;padding:2px 7px">${escapeHtml(s)}</span>`).join('')}
                      </div>
                    ` : ''}
                    <div class="app-pos" style="font-size:12px;line-height:1.35;overflow-wrap:anywhere">${escapeHtml(d.email)}</div>
                    ${approvedDate ? `<div class="app-pos" style="font-size:11px;opacity:.8">Approved ${escapeHtml(approvedDate)}</div>` : ''}
                  </div>
                  <button type="button" class="app-btn" data-revoke-da="${escapeHtml(d.id)}" style="flex:none;white-space:nowrap;padding:7px 12px;font-size:12px;color:var(--red)">Revoke</button>
                </div>
              `
            }).join('')}
          </div>
        ` : `<div class="app-pos" style="padding:8px 0">No active district admins provisioned yet.</div>`}
      </div>
    </div>
  `
}

function renderAdminsTab() {
  return `
    <div class="set-grid-2">
      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('person_add', 'ms-xs')} Approve Platform Admin</div>
        <div class="app-pos" style="line-height:1.45">Approved emails can access this Admin Console, Dev Controls, District provisioning, and the Resend Mail Center.</div>
        <div style="display:flex;gap:8px">
          <input class="app-input" id="admNewAdminEmail" type="email" placeholder="teammate@example.com">
          <button type="button" class="app-btn p" id="admAddAdminBtn" style="flex:none;padding:0 16px">Approve</button>
        </div>
      </div>

      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('admin_panel_settings', 'ms-xs')} Platform Admins (${platformAdmins.length})</div>
        <div class="set-pk-list">
          ${platformAdmins.map(a => `
            <div class="set-method-row">
              <div style="min-width:0">
                <div style="font-weight:600;font-size:13.5px">${escapeHtml(a.email)}</div>
                <div class="app-pos" style="font-size:11.5px">${a.is_owner ? 'Owner' : `Approved by ${escapeHtml(a.added_by || 'owner')}`}</div>
              </div>
              ${a.is_owner
                ? `<span class="app-pill" style="font-size:11px">Owner</span>`
                : `<button type="button" class="sq-del-btn icon-only" data-rm-admin="${escapeHtml(a.email)}" title="Remove admin">${ms('delete', 'ms-xs')}</button>`}
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `
}

function renderReportsTab() {
  const openReps = exampleReports.filter(r => r.status === 'open')
  const closedReps = exampleReports.filter(r => r.status !== 'open')
  return `
    <div class="set-stack">
      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('flag', 'ms-xs')} Open Reports (${openReps.length})</div>
          <button type="button" class="app-btn" id="admRefReportsBtn" style="flex:none;padding:7px 12px;font-size:12.5px">${ms('refresh', 'ms-xs')} Refresh</button>
        </div>
        ${openReps.length ? openReps.map(r => `
          <div style="border:1px solid var(--line);border-radius:14px;padding:13px 15px;background:var(--inset);display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap">
              <div class="serif" style="font-size:18px">${escapeHtml(r.word)}</div>
              <div class="app-pos" style="font-size:11.5px">${escapeHtml(r.reporter_email || 'Anonymous')} · ${new Date(r.created_at).toLocaleString()}</div>
            </div>
            ${r.def ? `<div class="app-pos" style="font-size:12.5px"><b>Def:</b> ${escapeHtml(r.def)}</div>` : ''}
            <div class="quote-box" style="margin:2px 0"><i>"${escapeHtml(r.example_text)}"</i></div>
            ${r.reason ? `<div class="app-pos" style="font-size:12.5px;color:var(--red)"><b>Reason:</b> ${escapeHtml(r.reason)}</div>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">
              <button type="button" class="app-btn p" data-rep-act="clear_cache" data-rep-id="${escapeHtml(r.id)}" style="flex:none;padding:7px 12px;font-size:12.5px">${ms('delete_sweep', 'ms-xs')} Remove from Cache</button>
              <button type="button" class="app-btn" data-rep-act="replace" data-rep-id="${escapeHtml(r.id)}" style="flex:none;padding:7px 12px;font-size:12.5px">${ms('edit', 'ms-xs')} Replace Example</button>
              <button type="button" class="chip-btn" data-rep-act="dismissed" data-rep-id="${escapeHtml(r.id)}" style="padding:7px 12px;font-size:12.5px">Dismiss</button>
            </div>
          </div>
        `).join('') : `<div class="app-pos" style="padding:8px 0">No open example reports.</div>`}
      </div>
      ${closedReps.length ? `
        <div class="app-card set-card">
          <div class="app-eyebrow">Recently Handled (${closedReps.length})</div>
          ${closedReps.slice(0, 15).map(r => `
            <div class="about-row">
              <div style="min-width:0">
                <div style="font-weight:600;font-size:13.5px">${escapeHtml(r.word)} <span class="app-pill" style="font-size:10px;margin-left:4px">${escapeHtml(r.status)}</span></div>
                <div class="app-pos" style="font-size:12px">"${escapeHtml(r.example_text)}"</div>
              </div>
              <span class="app-pos" style="font-size:11px;flex:none">${new Date(r.created_at).toLocaleDateString()}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `
}

function renderDevTab() {
  return `
    <div class="set-grid-2">
      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('database', 'ms-xs')} Clean Data Tables</div>
        <div class="app-pos" style="line-height:1.45">Removes orphaned or dead database records: deleted-class word progress, dead class memberships, stale class books/words/sets in user profiles, expired passkey challenges, orphaned passkeys/push subscriptions, and empty cache rows.</div>
        <div class="app-btns">
          <button type="button" class="app-btn" id="admScanDbBtn" ${cleanDbBusy ? 'disabled' : ''}>${ms('search', 'ms-sm')} ${cleanDbBusy ? 'Working...' : 'Scan Tables'}</button>
          <button type="button" class="app-btn p" id="admCleanDbBtn" ${cleanDbBusy ? 'disabled' : ''}>${ms('delete_sweep', 'ms-sm')} ${cleanDbBusy ? 'Cleaning...' : 'Clean Data Tables'}</button>
        </div>
        ${cleanDbResult ? (() => {
          const r = cleanDbResult.report || {}
          const rows = [
            ['Orphaned classes', r.orphanClasses || 0],
            ['Orphaned memberships', r.orphanMemberships || 0],
            ['Dead word progress rows', r.orphanWordProgress || 0],
            ['Orphaned user profiles', r.orphanProfiles || 0],
            ['Stale profile items (books/words/sets)', r.staleProfileItems || 0],
            ['Expired passkey challenges', r.expiredChallenges || 0],
            ['Orphaned passkeys', r.orphanPasskeys || 0],
            ['Orphaned push subscriptions', r.orphanPushSubs || 0],
            ['Empty cache rows', r.emptyCacheRows || 0]
          ]
          return `
            <div style="margin-top:6px;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--inset);display:flex;flex-direction:column;gap:6px">
              <div style="font-weight:600;font-size:13px">${cleanDbResult.dryRun ? `Scan complete: ${cleanDbResult.total} dead record${cleanDbResult.total === 1 ? '' : 's'} found` : `Cleaned ${cleanDbResult.total} dead record${cleanDbResult.total === 1 ? '' : 's'}`}</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 16px;font-size:12px;color:var(--mute)">
                ${rows.map(([lbl, cnt]) => `<div style="display:flex;justify-content:space-between;gap:8px"><span>${lbl}</span><b style="color:${cnt > 0 ? 'var(--red)' : 'var(--ink)'}">${cnt}</b></div>`).join('')}
              </div>
            </div>
          `
        })() : ''}
      </div>

      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('cleaning_services', 'ms-xs')} Cache &amp; Service Worker</div>
        <div class="app-pos" style="line-height:1.45">Clear browser caches on this device and force-reload the latest production build.</div>
        <button type="button" class="app-btn" id="admClearCacheBtn" style="align-self:flex-start;padding:9px 16px">${ms('refresh', 'ms-sm')} Purge Cache &amp; Reload</button>
      </div>
    </div>
  `
}

function renderSchoolView(section) {
  const ov = schoolOverview
  const schoolName = ov?.school || status.districtSchool || 'No school selected'
  const classes = Array.isArray(ov?.classes) ? ov.classes : []
  const teachers = Array.isArray(ov?.teachers) ? ov.teachers : []
  const students = Array.isArray(ov?.students) ? ov.students : []
  const allLocked = classes.length > 0 && classes.every(c => c.join_locked)
  const q = schoolFilterQuery.trim().toLowerCase()

  const managedList = Array.isArray(ov?.managedSchools) && ov.managedSchools.length
    ? ov.managedSchools
    : (Array.isArray(status.managedSchools) && status.managedSchools.length ? status.managedSchools : (schoolName && schoolName !== 'No school selected' ? [schoolName] : []))

  const platformBar = `
    <div class="app-card set-card" style="gap:10px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div class="app-eyebrow set-label">${ms('domain', 'ms-xs')} ${status.isPlatformAdmin ? 'School Inspector' : `Managed Schools (${managedList.length})`}</div>
        <button type="button" class="chip-btn ${schoolAddOpen ? 'on' : ''}" id="admToggleAddSchBtn">${ms(schoolAddOpen ? 'close' : 'add', 'ms-xs')} ${schoolAddOpen ? 'Close' : 'Add School'}</button>
      </div>
      ${managedList.length ? `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          ${managedList.map(sName => {
            const isCur = sName.toLowerCase() === (ov?.school || '').toLowerCase()
            return `
              <span style="display:inline-flex;align-items:center;gap:2px">
                <button type="button" class="chip-btn ${isCur ? 'on' : ''}" data-pick-school="${escapeHtml(sName)}">${ms('account_balance', 'ms-xs')} ${escapeHtml(sName)}</button>
                ${!status.isPlatformAdmin && managedList.length > 1 ? `<button type="button" class="chip-btn" data-rm-school="${escapeHtml(sName)}" title="Remove school" style="padding:4px 6px;color:var(--mute)">${ms('close', 'ms-xs')}</button>` : ''}
              </span>
            `
          }).join('')}
        </div>
      ` : ''}
      ${schoolAddOpen ? `
        <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid var(--line)">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input class="app-input" id="admAddSchInp" placeholder="Search national school directory or type custom school..." value="${escapeHtml(schoolAddQuery)}" style="flex:1;min-width:200px">
            ${schoolAddQuery.trim().length >= 2 ? `<button type="button" class="app-btn p" id="admAddCustomSchBtn" style="flex:none;padding:8px 14px">${ms('add', 'ms-xs')} Add "${escapeHtml(schoolAddQuery.trim().slice(0, 26))}"</button>` : ''}
          </div>
          ${schoolAddResults.length ? `
            <div style="display:flex;flex-direction:column;gap:5px;max-height:200px;overflow-y:auto">
              ${schoolAddResults.slice(0, 10).map(s => `
                <button type="button" class="app-item" data-add-found-sch="${escapeHtml(s.name)}" style="text-align:left;padding:8px 11px">
                  <div style="min-width:0">
                    <div class="w" style="font-size:13.5px">${escapeHtml(s.name)}</div>
                    <div class="s" style="font-size:11.5px">${escapeHtml(s.city || '')}</div>
                  </div>
                  <span class="chip-btn" style="flex:none">+ Add</span>
                </button>
              `).join('')}
            </div>
          ` : (schoolAddQuery.trim().length >= 2 ? `<div class="app-pos" style="font-size:12px">Not listed in the directory? Click the button above to add it manually.</div>` : `<div class="app-pos" style="font-size:12px">Type at least 2 characters to search US schools or add a custom school name.</div>`)}
        </div>
      ` : ''}
      ${status.isPlatformAdmin ? `
        <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--line)">
          ${[
            ['overview', 'dashboard', 'Overview'],
            ['teachers', 'co_present', `Teachers (${teachers.length})`],
            ['classes', 'groups', `Classes (${classes.length})`],
            ['students', 'school', `Students (${students.length})`]
          ].map(([id, ic, lbl]) => `
            <button type="button" class="chip-btn ${schoolSubTab === id ? 'on' : ''}" data-sch-sub="${id}">
              ${ms(ic, 'ms-xs')} ${lbl}
            </button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `

  const kpiBar = `
    <div class="set-summary-bar">
      <div class="set-sum-pill on">${ms('account_balance', 'ms-xs')} ${escapeHtml(schoolName)}</div>
      <div class="set-sum-pill">${ms('co_present', 'ms-xs')} ${ov?.teachersCount ?? teachers.length} Teachers</div>
      <div class="set-sum-pill">${ms('groups', 'ms-xs')} ${classes.length} Classes</div>
      <div class="set-sum-pill">${ms('school', 'ms-xs')} ${ov?.studentsCount ?? students.length} Students</div>
      <div class="set-sum-pill">${ms('spellcheck', 'ms-xs')} ${ov?.totalWords || 0} Words</div>
      <div class="set-sum-pill">${ms('insights', 'ms-xs')} ${ov?.avgMasteryPct || 0}% Avg Mastery</div>
    </div>
  `

  if (section === 'overview') {
    const lockedCnt = ov?.lockedClassesCount ?? classes.filter(c => c.join_locked).length
    return `
      <div class="set-stack">
        ${platformBar}
        ${kpiBar}
        <div class="app-card set-card">
          <div class="set-card-head">
            <div class="app-eyebrow set-label">${ms('verified_user', 'ms-xs')} Minor Protection (COPPA &amp; FERPA)</div>
            <span class="app-pill" style="font-size:11px;background:rgba(46,125,80,.14);color:var(--sage,#2e7d50)">Compliant</span>
          </div>
          <div class="app-pos" style="line-height:1.5">
            Student rosters automatically redact minor email addresses, passwords, passkeys, and personal word notes. Students are shown only by first name, last initial, username, class enrollment, and vocabulary mastery.
          </div>
        </div>

        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('tune', 'ms-xs')} School-Wide Controls</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="app-btn p" id="admCopyTeacherInviteBtn" style="flex:none;padding:9px 14px">
              ${ms('person_add', 'ms-sm')} Copy Teacher Invite Link
            </button>
            ${classes.length ? `
              <button type="button" class="app-btn" id="admLockAllBtn" data-lock-all="${allLocked ? '0' : '1'}" style="flex:none;padding:9px 14px">
                ${ms(allLocked ? 'lock_open' : 'lock', 'ms-sm')} ${allLocked ? 'Unlock All Joining' : 'Lock All Joining'}
              </button>
              <button type="button" class="app-btn" id="admExportCsvBtn" style="flex:none;padding:9px 14px">
                ${ms('download', 'ms-sm')} Export Classes CSV
              </button>
            ` : ''}
            ${students.length ? `
              <button type="button" class="app-btn" id="admExportStudentsCsvBtn" style="flex:none;padding:9px 14px">
                ${ms('table_view', 'ms-sm')} Export De-identified Mastery CSV
              </button>
            ` : ''}
          </div>
          <div class="app-pos" style="font-size:12px">${lockedCnt} of ${classes.length} classrooms currently have joining locked. Teacher invite links automatically attach new teachers to <b>${escapeHtml(schoolName)}</b>.</div>
        </div>

        ${schoolAuditLog.length ? `
          <div class="app-card set-card">
            <div class="app-eyebrow set-label">${ms('receipt_long', 'ms-xs')} Recent Admin Activity</div>
            <div class="set-pk-list">
              ${schoolAuditLog.slice(0, 8).map(ev => `
                <div class="about-row" style="font-size:12.5px">
                  <span>${escapeHtml(ev.text)}</span>
                  <span class="mono" style="font-size:11px;color:var(--mute);flex:none">${new Date(ev.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div class="app-card set-card">
          <div class="set-card-head">
            <div class="app-eyebrow set-label">${ms('history', 'ms-xs')} Recent Classroom Activity</div>
            ${classes.length ? `<button type="button" class="chip-btn" data-sch-jump="classes">Manage All (${classes.length})</button>` : ''}
          </div>
          ${classes.length ? `
            <div class="set-pk-list">
              ${classes.slice(0, 6).map(c => `
                <div class="set-method-row">
                  <div style="min-width:0">
                    <div style="font-weight:600;font-size:14px">${escapeHtml(c.name)} <span class="mono" style="font-size:11.5px;color:var(--mute)">${escapeHtml(c.join_code)}</span></div>
                    <div class="app-pos" style="font-size:12px">${escapeHtml(c.teacherName || 'Teacher')} · ${c.studentsCount || 0} students · ${c.wordsCount || 0} words · ${c.join_locked ? 'Locked' : 'Open'}</div>
                  </div>
                  <button type="button" class="app-btn" data-lock-cls="${escapeHtml(c.id)}" data-lock-next="${c.join_locked ? '0' : '1'}" style="flex:none;padding:7px 12px;font-size:12px">
                    ${ms(c.join_locked ? 'lock_open' : 'lock', 'ms-xs')} ${c.join_locked ? 'Unlock' : 'Lock'}
                  </button>
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No classes found for this school yet.</div>`}
        </div>
      </div>
    `
  }

  if (section === 'teachers') {
    const filtered = q
      ? teachers.filter(t => `${t.name} ${t.email}`.toLowerCase().includes(q))
      : teachers
    return `
      <div class="set-stack">
        ${platformBar}
        ${kpiBar}
        <div class="app-card set-card">
          <div class="set-card-head">
            <div class="app-eyebrow set-label">${ms('co_present', 'ms-xs')} School Teachers (${filtered.length})</div>
            ${teachers.some(t => t.email) ? `<button type="button" class="chip-btn" id="admCopyTeacherEmailsBtn">${ms('mail', 'ms-xs')} Copy Emails</button>` : ''}
          </div>
          <input class="app-input" id="admSchFilterInp" placeholder="Search teachers by name or email..." value="${escapeHtml(schoolFilterQuery)}">
          ${filtered.length ? `
            <div class="set-pk-list">
              ${filtered.map(t => `
                <div class="set-method-row">
                  <div style="min-width:0">
                    <div style="font-weight:600;font-size:14px">${escapeHtml(t.name)}</div>
                    <div class="app-pos" style="font-size:12px">${escapeHtml(t.email || 'No email on profile')} · ${t.classCount} ${t.classCount === 1 ? 'class' : 'classes'} · ${t.studentCount} students · ${t.wordCount} words</div>
                  </div>
                  ${t.classCount ? `
                    <button type="button" class="app-btn" data-sch-teacher="${escapeHtml(t.user_id)}" style="flex:none;padding:7px 12px;font-size:12px">
                      ${ms('groups', 'ms-xs')} Classes
                    </button>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No teachers match this filter.</div>`}
        </div>
      </div>
    `
  }

  if (section === 'classes') {
    const teacherObj = schoolTeacherFilter ? teachers.find(t => t.user_id === schoolTeacherFilter) : null
    let filtered = schoolTeacherFilter ? classes.filter(c => c.teacher_id === schoolTeacherFilter) : classes
    if (classStatusFilter === 'open') filtered = filtered.filter(c => !c.join_locked)
    else if (classStatusFilter === 'locked') filtered = filtered.filter(c => c.join_locked)
    if (q) {
      filtered = filtered.filter(c => `${c.name} ${c.join_code} ${c.teacherName} ${c.subject}`.toLowerCase().includes(q))
    }
    return `
      <div class="set-stack">
        ${platformBar}
        ${kpiBar}
        <div class="app-card set-card">
          <div class="set-card-head">
            <div class="app-eyebrow set-label">${ms('groups', 'ms-xs')} School Classrooms (${filtered.length})</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${[['all', 'All'], ['open', 'Open'], ['locked', 'Locked']].map(([k, l]) => `<button type="button" class="chip-btn ${classStatusFilter === k ? 'on' : ''}" data-cls-sfilt="${k}">${l}</button>`).join('')}
              ${classes.length ? `<button type="button" class="chip-btn" id="admExportCsvBtn">${ms('download', 'ms-xs')} CSV</button>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input class="app-input" id="admSchFilterInp" placeholder="Search classes, codes, or teachers..." value="${escapeHtml(schoolFilterQuery)}" style="flex:1;min-width:180px">
            ${teacherObj ? `
              <button type="button" class="chip-btn" id="admClearTeacherFilter">${ms('close', 'ms-xs')} Teacher: ${escapeHtml(teacherObj.name)}</button>
            ` : ''}
          </div>
          ${filtered.length ? `
            <div class="set-pk-list">
              ${filtered.map(c => `
                <div class="set-method-row" style="flex-direction:column;align-items:stretch;gap:8px">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <div style="min-width:0;flex:1">
                      <div style="font-weight:600;font-size:14.5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span>${escapeHtml(c.name)}</span>
                        <span class="mono" style="font-size:11.5px;padding:2px 6px;border-radius:6px;background:var(--inset);color:var(--mute)">${escapeHtml(c.join_code)}</span>
                        ${c.join_locked ? `<span class="app-pill" style="font-size:10.5px">${ms('lock', 'ms-xs')} Locked</span>` : ''}
                      </div>
                      <div class="app-pos" style="font-size:12px;margin-top:2px">
                        ${escapeHtml(c.teacherName || 'Teacher')} · ${c.studentsCount || 0} students · ${c.booksCount || 0} books · ${c.setsCount || 0} sets · ${c.wordsCount || 0} words
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="app-btn" data-lock-cls="${escapeHtml(c.id)}" data-lock-next="${c.join_locked ? '0' : '1'}" style="flex:none;padding:6px 10px;font-size:12px">
                        ${ms(c.join_locked ? 'lock_open' : 'lock', 'ms-xs')} ${c.join_locked ? 'Unlock' : 'Lock'}
                      </button>
                      <button type="button" class="app-btn" data-regen-cls="${escapeHtml(c.id)}" style="flex:none;padding:6px 10px;font-size:12px" title="Generate new join code">
                        ${ms('refresh', 'ms-xs')} Code
                      </button>
                      <button type="button" class="app-btn" data-del-cls-ask="${escapeHtml(c.id)}" style="flex:none;padding:6px 10px;font-size:12px;color:var(--red)" title="Delete classroom">
                        ${ms('delete', 'ms-xs')}
                      </button>
                    </div>
                  </div>
                  ${confirmDeleteClassId === c.id ? `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(180,45,35,.08);border:1px solid rgba(180,45,35,.25);flex-wrap:wrap">
                      <span style="font-size:12.5px;color:var(--red);font-weight:600">Delete "${escapeHtml(c.name)}" and all its enrollments?</span>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="app-btn" id="admCancelDelCls" style="flex:none;padding:5px 10px;font-size:12px">Cancel</button>
                        <button type="button" class="app-btn p" data-del-cls-confirm="${escapeHtml(c.id)}" style="flex:none;padding:5px 10px;font-size:12px;background:var(--red);border-color:var(--red)">Delete Class</button>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No classrooms match this filter.</div>`}
        </div>
      </div>
    `
  }

  // section === 'students'
  let filtered = q
    ? students.filter(s => `${s.displayName} ${s.username} ${(s.classNames || []).join(' ')}`.toLowerCase().includes(q))
    : students
  if (studentMasteryFilter === 'support') filtered = filtered.filter(s => (s.masteryPct || 0) < 60)
  else if (studentMasteryFilter === 'ontrack') filtered = filtered.filter(s => (s.masteryPct || 0) >= 60)
  return `
    <div class="set-stack">
      ${platformBar}
      ${kpiBar}
      <div class="app-card set-card" style="padding:12px 14px;background:var(--inset)">
        <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink)">
          ${ms('shield', 'ms-sm')}
          <span><b>COPPA &amp; FERPA Protected Roster:</b> Raw student emails and personal word notes are never displayed. Students appear by first name and last initial only.</span>
        </div>
      </div>
      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('school', 'ms-xs')} Enrolled Students (${filtered.length})</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[['all', 'All'], ['support', 'Needs Support'], ['ontrack', 'On Track']].map(([k, l]) => `<button type="button" class="chip-btn ${studentMasteryFilter === k ? 'on' : ''}" data-stu-mfilt="${k}">${l}</button>`).join('')}
            ${students.length ? `<button type="button" class="chip-btn" id="admExportStudentsCsvBtn">${ms('download', 'ms-xs')} CSV</button>` : ''}
          </div>
        </div>
        <input class="app-input" id="admSchFilterInp" placeholder="Search students by name, @username, or class..." value="${escapeHtml(schoolFilterQuery)}">
        ${filtered.length ? `
          <div class="set-pk-list">
            ${filtered.map(s => `
              <div class="set-method-row" style="flex-direction:column;align-items:stretch;gap:8px">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                  <div style="min-width:0">
                    <div style="font-weight:600;font-size:14px">${escapeHtml(s.displayName)} ${s.username ? `<span class="mono" style="font-size:11.5px;color:var(--mute)">@${escapeHtml(s.username)}</span>` : ''}</div>
                    <div class="app-pos" style="font-size:12px">${s.wordsMastered || 0} / ${s.wordsPracticed || 0} words mastered</div>
                  </div>
                  <span class="app-pill" style="font-size:11.5px;font-weight:600">${s.masteryPct || 0}% Mastery</span>
                </div>
                ${(s.memberships || []).length ? `
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${s.memberships.map(m => `
                      <span class="app-pill" style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;padding:3px 8px">
                        ${escapeHtml(m.className)}
                        <button type="button" data-rm-stu-cls="${escapeHtml(m.classId)}" data-rm-stu-id="${escapeHtml(s.user_id)}" title="Remove student from ${escapeHtml(m.className)}" style="border:none;background:transparent;color:var(--mute);cursor:pointer;padding:0;display:inline-flex;align-items:center">
                          ${ms('close', 'ms-xs')}
                        </button>
                      </span>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : `<div class="app-pos">No students found for this filter.</div>`}
      </div>
    </div>
  `
}

function renderSchoolOverviewTab() {
  return renderSchoolView(schoolSubTab)
}

function render() {
  applyTheme()
  saveAdminDrafts()
  const root = document.getElementById('adminPageRoot')
  if (!root) return

  if (!status.loaded) {
    root.innerHTML = `<div style="padding:48px;text-align:center;color:var(--mute)">Verifying admin access...</div>`
    return
  }

  const backUrl = state.role === 'teacher' ? '/teacher' : '/app'
  const signedInUser = DB?.getUser?.()
  if (!signedInUser) {
    root.innerHTML = `
      <div style="min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px">
        <div class="app-card set-card" style="max-width:440px;width:100%;gap:14px;padding:26px 24px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <a href="/" style="text-decoration:none;color:inherit;display:inline-flex;align-items:center">${getWordmarkHtml(34)}</a>
            <span class="app-pill" style="font-size:11px;font-weight:600">${ms('admin_panel_settings', 'ms-xs')} Admin</span>
          </div>
          <div>
            <div class="app-eyebrow" style="color:var(--red)">ADMINISTRATOR PORTAL</div>
            <h1 class="serif" style="font-size:26px;margin:4px 0 6px;line-height:1.15">School &amp; District Sign In</h1>
            <div class="app-pos" style="font-size:13px;line-height:1.45">Sign in with your approved administrator account to manage teachers, classrooms, and COPPA/FERPA-safe student rosters.</div>
          </div>
          <button type="button" class="app-btn" id="admLoginGoogle" style="width:100%;padding:11px 14px;font-weight:600">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c.9-2.9 3.6-4.9 6.8-4.9z"/></svg>
            Continue with Google
          </button>
          ${DB?.isPasskeySupported?.() ? `<button type="button" class="app-btn" id="admLoginPasskey" style="width:100%;padding:10px 14px;font-weight:600">${ms('fingerprint', 'ms-sm')} Sign in with Passkey</button>` : ''}
          <div style="display:flex;align-items:center;gap:10px;color:var(--mute);font-size:11.5px;text-transform:uppercase;letter-spacing:.06em">
            <span style="flex:1;height:1px;background:var(--line)"></span>
            <span>or email</span>
            <span style="flex:1;height:1px;background:var(--line)"></span>
          </div>
          <form id="admLoginForm" style="display:flex;flex-direction:column;gap:10px">
            <input class="app-input" id="admLoginEmail" type="email" placeholder="Administrator email" autocomplete="email" required>
            <input class="app-input" id="admLoginPass" type="password" placeholder="Password" autocomplete="current-password" required>
            <div id="admLoginErr" class="app-pos" style="color:var(--danger,#9e3123);font-size:12.5px;display:none"></div>
            <button type="submit" class="app-btn p" id="admLoginSubmit" style="width:100%;padding:11px 16px">${ms('login', 'ms-sm')} Sign In to Admin Portal</button>
          </form>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:6px;border-top:1px solid var(--line);font-size:12.5px;flex-wrap:wrap">
            <a href="/login" style="color:var(--red);text-decoration:none;font-weight:600">Student &amp; Teacher Sign In →</a>
            <a href="/districts" style="color:var(--mute);text-decoration:none">Request District Access</a>
          </div>
        </div>
      </div>
    `
    const gBtn = root.querySelector('#admLoginGoogle')
    if (gBtn) gBtn.onclick = async () => {
      gBtn.disabled = true
      const res = await DB.signInWithGoogle()
      if (res?.error) { gBtn.disabled = false; showToast(res.error) }
    }
    const pkBtn = root.querySelector('#admLoginPasskey')
    if (pkBtn) pkBtn.onclick = async () => {
      pkBtn.disabled = true
      const res = await DB.signInWithPasskey()
      pkBtn.disabled = false
      if (res?.error) return showToast(res.error)
      await verifyAndEnterAdmin()
    }
    const form = root.querySelector('#admLoginForm')
    if (form) form.onsubmit = async e => {
      e.preventDefault()
      const email = (root.querySelector('#admLoginEmail')?.value || '').trim()
      const pass = root.querySelector('#admLoginPass')?.value || ''
      const errEl = root.querySelector('#admLoginErr')
      const subBtn = root.querySelector('#admLoginSubmit')
      if (errEl) { errEl.style.display = 'none'; errEl.textContent = '' }
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = 'Signing in...' }
      const res = await DB.signIn(email, pass)
      if (res?.error) {
        if (subBtn) { subBtn.disabled = false; subBtn.innerHTML = `${ms('login', 'ms-sm')} Sign In to Admin Portal` }
        if (errEl) { errEl.textContent = res.error; errEl.style.display = 'block' }
        return
      }
      await verifyAndEnterAdmin()
    }
    return
  }

  if (!status.isPlatformAdmin && !status.isDistrictAdmin) {
    root.innerHTML = `
      <div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px">
        <div class="app-card set-card" style="max-width:440px;width:100%;gap:12px">
          <div class="app-eyebrow set-label" style="color:var(--danger,#9e3123)">${ms('gpp_bad', 'ms-xs')} Access Restricted</div>
          <div class="serif" style="font-size:24px">Administrator Portal</div>
          <div class="app-pos" style="line-height:1.5">Signed in as <b>${escapeHtml(signedInUser.email || '')}</b>, which is not approved as a Vocabulum school or platform administrator.</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="app-btn p" href="${backUrl}" style="text-decoration:none;flex:none;padding:10px 16px">${ms('arrow_back', 'ms-sm')} Back to App</a>
            <button type="button" class="app-btn" id="admSwitchAcctBtn" style="flex:none;padding:10px 16px">${ms('logout', 'ms-sm')} Switch Account</button>
          </div>
        </div>
      </div>
    `
    const swBtn = root.querySelector('#admSwitchAcctBtn')
    if (swBtn) swBtn.onclick = async () => {
      swBtn.disabled = true
      await DB.signOut?.()
      status = { loaded: true, isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
      render()
    }
    return
  }

  const inboxCnt = (mailData.received || []).length
  const reportCnt = (exampleReports || []).filter(r => r.status !== 'resolved').length
  const reqCnt = (districtAdmins || []).filter(r => r.status === 'pending').length

  const tabs = status.isPlatformAdmin ? [
    { id: 'mail', icon: 'mail', label: 'Mail Center', badge: inboxCnt ? `${inboxCnt}` : '' },
    { id: 'reports', icon: 'flag', label: 'Reports', badge: reportCnt ? `${reportCnt}` : '', accent: reportCnt > 0 },
    { id: 'districts', icon: 'domain', label: 'District Admins', badge: reqCnt ? `${reqCnt}` : '', accent: reqCnt > 0 },
    { id: 'school', icon: 'account_balance', label: 'School Control' },
    { id: 'admins', icon: 'admin_panel_settings', label: 'Approved Admins' },
    { id: 'dev', icon: 'terminal', label: 'Dev Controls' }
  ] : [
    { id: 'school', icon: 'dashboard', label: 'Overview' },
    { id: 'school-teachers', icon: 'co_present', label: 'Teachers' },
    { id: 'school-classes', icon: 'groups', label: 'Classes' },
    { id: 'school-students', icon: 'school', label: 'Students' }
  ]
  if (!tabs.some(t => t.id === activeTab)) activeTab = tabs[0].id

  let bodyHtml = ''
  if (activeTab === 'mail') bodyHtml = renderMailTab()
  else if (activeTab === 'reports') bodyHtml = renderReportsTab()
  else if (activeTab === 'districts') bodyHtml = renderDistrictsTab()
  else if (activeTab === 'admins') bodyHtml = renderAdminsTab()
  else if (activeTab === 'dev') bodyHtml = renderDevTab()
  else if (activeTab === 'school-teachers') bodyHtml = renderSchoolView('teachers')
  else if (activeTab === 'school-classes') bodyHtml = renderSchoolView('classes')
  else if (activeTab === 'school-students') bodyHtml = renderSchoolView('students')
  else bodyHtml = status.isPlatformAdmin ? renderSchoolOverviewTab() : renderSchoolView('overview')

  const isDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
  document.body.classList.toggle('desktop-mode', isDesk)

  if (isDesk) {
    root.innerHTML = `
      <div class="desktop-shell active">
        <aside class="dk-sidebar set-sidebar">
          <div class="dk-brand">
            <a href="${backUrl}" style="display:flex;flex-direction:column;gap:3px;text-decoration:none;color:inherit;align-items:flex-start">
              ${getWordmarkHtml(34)}
              <div class="app-pos" style="font-size:11px;padding-left:2px;text-align:left">${status.isPlatformAdmin ? 'Owner Console' : 'School Admin'}</div>
            </a>
          </div>
          <a class="set-side-back" href="${backUrl}">
            ${ms('arrow_back', 'ms-xs')}
            <span>Back to App</span>
          </a>
          <nav class="dk-nav">
            <div class="dk-side-subhead">${status.isPlatformAdmin ? 'Platform' : 'School'}</div>
            ${tabs.map(t => `
              <button type="button" class="dk-nav-btn ${activeTab === t.id ? 'on' : ''}" data-atab="${t.id}">
                ${ms(t.icon, 'ms-sm')}
                <span class="dk-nav-label" style="flex:1;text-align:left">${t.label}</span>
                ${t.badge ? `<span class="set-nav-badge ${t.accent ? 'accent' : ''}">${escapeHtml(t.badge)}</span>` : ''}
              </button>
            `).join('')}
          </nav>
          <div class="dk-side-foot">
            <div class="dk-side-foot-row">
              <div class="dk-foot-user" title="${escapeHtml(signedInUser.email || '')}">
                <span class="dk-foot-name">${escapeHtml(status.isPlatformAdmin ? 'Owner Admin' : (status.districtSchool || 'School Admin'))}</span>
                <span class="dk-foot-handle">${escapeHtml(signedInUser.email || '')}</span>
              </div>
              <div class="dk-foot-btns">
                <a class="dk-foot-sq" href="/settings" title="Settings" aria-label="Settings">${ms('settings', 'ms-sm')}</a>
              </div>
            </div>
          </div>
        </aside>
        <main class="dk-main ${activeTab === 'mail' ? 'adm-mail-full' : ''}">
          ${activeTab === 'mail' ? `
            <div class="adm-mail-stage">${bodyHtml}</div>
          ` : `
            <div class="dk-inner adm-desk-inner dk-nav-enter">
              <div class="dk-top set-desk-top">
                <div>
                  <div class="app-eyebrow">${status.isPlatformAdmin ? 'Platform Admin' : escapeHtml(status.districtSchool || 'School Admin')}</div>
                  <h1 class="dk-h1">${escapeHtml(tabs.find(t => t.id === activeTab)?.label || 'Console')}</h1>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <a class="app-btn" href="/settings" style="flex:none;padding:8px 13px;text-decoration:none">${ms('settings', 'ms-sm')} Settings</a>
                  <a class="app-btn" href="${backUrl}" style="flex:none;padding:8px 14px;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back to App</a>
                </div>
              </div>
              ${bodyHtml}
            </div>
          `}
        </main>
      </div>
    `
  } else {
    const subs = {
      mail: 'Inbox, sent, compose & reply',
      reports: 'Review flagged example sentences',
      districts: 'Approve & revoke district admins',
      school: status.isPlatformAdmin ? 'Inspect schools & lock class joining' : 'School metrics, lock controls & exports',
      'school-teachers': 'All teachers, classes & word counts',
      'school-classes': 'Manage codes, joining & classrooms',
      'school-students': 'COPPA/FERPA protected mastery roster',
      admins: 'Platform admin approvals',
      dev: 'Clean tables, purge cache & inspect'
    }
    const showList = !mobAdminOpen && tabs.length > 1
    const tabLabel = tabs.find(t => t.id === activeTab)?.label || 'Console'
    if (showList) {
      root.innerHTML = `
        <div class="mob-set-shell">
          <div class="mob-set-head">
            <a class="detail-back" href="${backUrl}" style="margin:0;text-decoration:none">${ms('arrow_back', 'ms-sm')} App</a>
            <div class="app-brand" style="font-size:20px">${status.isPlatformAdmin ? 'Admin Console' : 'School Admin'}</div>
            <a class="gear-btn" href="/settings" style="width:34px;height:34px;text-decoration:none" aria-label="Settings">${ms('settings', 'ms-sm')}</a>
          </div>
          <div class="adm-mob-hero">
            <span class="mob-set-ic accent" style="width:42px;height:42px;border-radius:13px">${ms('admin_panel_settings', 'ms-md')}</span>
            <div style="min-width:0;flex:1">
              <div class="serif" style="font-size:18px;line-height:1.15">${escapeHtml(status.isPlatformAdmin ? 'Platform Admin' : (status.districtSchool || 'School Admin'))}</div>
              <div class="app-pos" style="font-size:12px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(signedInUser.email || '')}</div>
            </div>
          </div>
          <div class="mob-set-group">
            ${tabs.map(t => `
              <button type="button" class="mob-set-row" data-atab="${t.id}">
                <span class="mob-set-ic">${ms(t.icon, 'ms-sm')}</span>
                <span class="mob-set-txt"><b>${t.label}</b><small>${escapeHtml(subs[t.id] || '')}</small></span>
                ${t.badge ? `<span class="set-nav-badge ${t.accent ? 'accent' : ''}">${escapeHtml(t.badge)}</span>` : ''}
                <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `
    } else {
      root.innerHTML = `
        <div class="mob-set-shell">
          <div class="mob-set-head">
            ${tabs.length > 1
              ? `<button type="button" class="detail-back" id="admMobBack" style="margin:0">${ms('arrow_back', 'ms-sm')} ${status.isPlatformAdmin ? 'Admin' : 'School'}</button>`
              : `<a class="detail-back" href="${backUrl}" style="margin:0;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back</a>`}
            <div class="app-brand" style="font-size:19px">${escapeHtml(tabLabel)}</div>
            <span style="width:62px"></span>
          </div>
          <div class="mob-set-body dk-nav-enter">${bodyHtml}</div>
        </div>
      `
    }
  }

  bindEvents(root)
}

function bindEvents(root) {
  const mobBackBtn = root.querySelector('#admMobBack')
  if (mobBackBtn) mobBackBtn.onclick = () => { mobAdminOpen = false; openMsg = null; composeOpen = false; render() }
  root.querySelectorAll('[data-atab]').forEach(btn => {
    btn.onclick = () => { activeTab = btn.dataset.atab; mobAdminOpen = true; render(); loadTabData() }
  })
  root.querySelectorAll('[data-gm-folder]').forEach(btn => {
    btn.onclick = () => {
      mailFolder = btn.dataset.gmFolder
      openMsg = null
      inlineReplyOpen = false
      render()
    }
  })
  const gmSearch = root.querySelector('#gmSearchInp')
  if (gmSearch) gmSearch.oninput = e => {
    mailQuery = e.target.value
    const pos = e.target.selectionStart
    render()
    const inp = document.getElementById('gmSearchInp')
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos) }
  }
  const newMsgBtn = root.querySelector('#gmNewMsgBtn')
  if (newMsgBtn) newMsgBtn.onclick = () => {
    composeMode = 'new'
    composeDraft = { fromIdx: 1, to: '', subject: '', body: '', replyToName: '', branded: true }
    composeOpen = true
    render()
  }
  const closeComp = root.querySelector('#gmCloseCompose')
  if (closeComp) closeComp.onclick = () => { composeOpen = false; render() }
  const mobMailBack = root.querySelector('#gmMobBackList')
  if (mobMailBack) mobMailBack.onclick = () => { openMsg = null; loadingMsgId = ''; inlineReplyOpen = false; render() }

  root.querySelectorAll('[data-gm-open]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.gmOpen
      const kind = btn.dataset.gmKind
      inlineReplyOpen = false
      if (kind === 'sent') {
        const log = (mailData.logs || []).find(m => (m.resend_id || m.id) === id)
        const rItem = (mailData.resendRecent || []).find(e => e.id === id)
        openMsg = {
          kind: 'sent',
          id,
          from: log?.from_addr || rItem?.from || 'Vocabulum',
          to: log?.to_addr || (Array.isArray(rItem?.to) ? rItem.to.join(', ') : (rItem?.to || '')),
          subject: log?.subject || rItem?.subject || '(No subject)',
          text: log?.body_text || '',
          html: '',
          created_at: log?.created_at || rItem?.created_at,
          status: rItem?.last_event || 'sent'
        }
        render()
        if (id && !id.startsWith('local-')) {
          DB.callAdminConsole({ action: 'get-sent-email', id }).then(res => {
            if (res?.email && openMsg?.id === id) {
              if (res.email.html) openMsg.html = res.email.html
              if (!openMsg.text && res.email.text) openMsg.text = res.email.text
              render()
            }
          }).catch(() => {})
        }
        return
      }
      loadingMsgId = id
      render()
      const res = await DB.callAdminConsole({ action: 'get-received-email', id })
      loadingMsgId = ''
      if (res?.error) { showToast(res.error); render(); return }
      const em = res.email || {}
      const hdrs = em.headers || {}
      openMsg = {
        kind: 'received',
        id: em.id || id,
        from: em.from || '',
        to: Array.isArray(em.to) ? em.to.join(', ') : (em.to || ''),
        subject: em.subject || '(No subject)',
        text: em.text || '',
        html: em.html || '',
        message_id: em.message_id || hdrs['message-id'] || hdrs['Message-ID'] || '',
        references: hdrs['references'] || hdrs['References'] || '',
        created_at: em.created_at
      }
      render()
    }
  })

  const gmReplyBtn = root.querySelector('#gmReplyBtn')
  if (gmReplyBtn && openMsg) gmReplyBtn.onclick = () => {
    inlineReplyOpen = true
    render()
    document.getElementById('gmInlineBody')?.focus()
  }
  const gmCancelInline = root.querySelector('#gmCancelInlineReply')
  if (gmCancelInline) gmCancelInline.onclick = () => { inlineReplyOpen = false; render() }

  const gmSendInline = root.querySelector('#gmSendInlineReply')
  if (gmSendInline && openMsg) gmSendInline.onclick = async () => {
    const sender = getSenderDisplay(openMsg.from)
    const lockedAddr = resolveLockedFrom(openMsg)
    const rawReply = (root.querySelector('#gmInlineBody')?.value || '').trim()
    const branded = Boolean(root.querySelector('#gmInlineBranded')?.checked)
    if (!rawReply) return showToast('Write a reply message first')
    const subj = /^re:/i.test(openMsg.subject || '') ? openMsg.subject : `Re: ${openMsg.subject || 'Vocabulum'}`
    const origDate = openMsg.created_at ? new Date(openMsg.created_at).toLocaleString() : ''
    const quoteHeader = `On ${origDate}, ${openMsg.from} wrote:`
    const quoteText = (openMsg.text || '').trim()
    const refs = [openMsg.references, openMsg.message_id].filter(Boolean).join(' ').trim()
    gmSendInline.disabled = true; gmSendInline.textContent = 'Sending...'
    const res = await DB.callAdminConsole({
      action: 'send-mail',
      fromAddr: lockedAddr,
      to: sender.email,
      subject: subj,
      text: rawReply,
      quoteHeader,
      quoteText,
      branded,
      inReplyTo: openMsg.message_id || '',
      references: refs
    })
    gmSendInline.disabled = false; gmSendInline.innerHTML = `${ms('send', 'ms-xs')} Send Reply`
    if (res?.error) return showToast(res.error)
    inlineReplyOpen = false
    showToast(`Reply sent in thread to ${sender.email}`)
    loadTabData()
  }

  const gmFwdBtn = root.querySelector('#gmFwdBtn')
  if (gmFwdBtn && openMsg) gmFwdBtn.onclick = () => {
    composeMode = 'forward'
    const fwdSubj = /^fwd:/i.test(openMsg.subject || '') ? openMsg.subject : `Fwd: ${openMsg.subject || 'Vocabulum'}`
    composeDraft = {
      fromIdx: 1,
      lockedFrom: resolveLockedFrom(openMsg),
      to: '',
      subject: fwdSubj,
      body: `\n\n---------- Forwarded message ---------\nFrom: ${openMsg.from}\nDate: ${openMsg.created_at ? new Date(openMsg.created_at).toLocaleString() : ''}\nSubject: ${openMsg.subject}\nTo: ${openMsg.to}\n\n${openMsg.text || ''}`,
      replyToName: '',
      branded: false
    }
    composeOpen = true
    render()
  }

  const syncComposeInputs = () => {
    const f = root.querySelector('#admMailFrom')
    const t = root.querySelector('#admMailTo')
    const s = root.querySelector('#admMailSubj')
    const b = root.querySelector('#admMailBody')
    const br = root.querySelector('#admMailBranded')
    if (f) composeDraft.fromIdx = Number(f.value || 0)
    if (t) composeDraft.to = t.value
    if (s) composeDraft.subject = s.value
    if (b) composeDraft.body = b.value
    if (br) composeDraft.branded = Boolean(br.checked)
    saveAdminDrafts()
  }
  ;['#admMailFrom', '#admMailTo', '#admMailSubj', '#admMailBody', '#admMailBranded'].forEach(sel => {
    const el = root.querySelector(sel)
    if (el) { el.addEventListener('input', syncComposeInputs); el.addEventListener('change', syncComposeInputs) }
  })
  const htmlFrame = root.querySelector('#gmHtmlFrame')
  if (htmlFrame) {
    htmlFrame.addEventListener('load', () => {
      try {
        const h = htmlFrame.contentDocument?.documentElement?.scrollHeight || htmlFrame.contentDocument?.body?.scrollHeight || 0
        if (h > 120) htmlFrame.style.height = `${Math.min(2600, h + 28)}px`
      } catch {}
    })
  }
  root.querySelectorAll('[data-gm-vmode]').forEach(btn => {
    btn.onclick = () => { mailViewMode = btn.dataset.gmVmode; render() }
  })
  root.querySelectorAll('[data-gm-cfmt]').forEach(btn => {
    btn.onclick = () => { syncComposeInputs(); composeFormat = btn.dataset.gmCfmt; render() }
  })
  const insTpl = root.querySelector('#gmInsertHtmlTpl')
  if (insTpl) insTpl.onclick = () => {
    composeDraft.body = `<style>\n  body { margin: 0; padding: 24px; background: #efe5cf; font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #2a2018; }\n  .card { max-width: 560px; margin: 0 auto; background: #f7f0de; border: 1px solid #c8b896; border-radius: 16px; padding: 24px; }\n  h1 { font-family: Georgia, serif; font-size: 24px; margin: 0 0 10px; color: #8c2f20; }\n  p { font-size: 15px; line-height: 1.55; margin: 0 0 14px; }\n  .btn { display: inline-block; padding: 10px 18px; border-radius: 10px; background: #8c2f20; color: #fdfaf2; text-decoration: none; font-weight: 600; }\n</style>\n<div class="card">\n  <h1>Hello from Vocabulum</h1>\n  <p>Write your message here.</p>\n  <a class="btn" href="https://v.demopendium.org">Open Vocabulum</a>\n</div>`
    saveAdminDrafts()
    render()
  }
  const sendBtn = root.querySelector('#admSendMailBtn')
  if (sendBtn) sendBtn.onclick = async () => {
    syncComposeInputs()
    const fromIdx = Number(composeDraft.fromIdx || 0)
    const to = (composeDraft.to || '').trim()
    const subject = (composeDraft.subject || '').trim()
    const bodyVal = (composeDraft.body || '').trim()
    const isRawHtml = composeFormat === 'html' || composeFormat === 'preview'
    const branded = !isRawHtml && composeDraft.branded !== false
    if (!to || !subject || !bodyVal) return showToast('Fill in To, Subject, and Message')
    sendBtn.disabled = true; sendBtn.textContent = 'Sending...'
    const res = await DB.callAdminConsole({
      action: 'send-mail',
      fromIdx,
      fromAddr: composeDraft.lockedFrom || '',
      to,
      subject,
      text: isRawHtml ? '' : bodyVal,
      html: isRawHtml ? bodyVal : '',
      branded
    })
    sendBtn.disabled = false; sendBtn.innerHTML = `${ms('send', 'ms-xs')} Send`
    if (res?.error) return showToast(res.error)
    showToast(`Email sent to ${to}`)
    composeOpen = false
    composeFormat = 'text'
    composeDraft = { fromIdx: 1, lockedFrom: '', to: '', subject: '', body: '', replyToName: '', branded: true }
    loadTabData()
  }

  const refMail = root.querySelector('#admRefreshMailBtn')
  if (refMail) refMail.onclick = () => loadTabData()

  const genBtn = root.querySelector('#admGenPassBtn')
  if (genBtn) genBtn.onclick = () => {
    const inp = root.querySelector('#admDistPass')
    if (inp) inp.value = genPassword(12)
  }

  const createDist = root.querySelector('#admCreateDistBtn')
  if (createDist) createDist.onclick = async () => {
    const schoolName = (root.querySelector('#admDistSchool')?.value || '').trim()
    const email = (root.querySelector('#admDistEmail')?.value || '').trim()
    const password = (root.querySelector('#admDistPass')?.value || '').trim()
    const sendEmail = Boolean(root.querySelector('#admDistSendEmail')?.checked)
    if (!schoolName || !email || password.length < 8) return showToast('Enter school, email, and 8+ char password')
    createDist.disabled = true; createDist.textContent = 'Provisioning...'
    const res = await DB.callAdminConsole({ action: 'provision-district-admin', schoolName, email, password, sendEmail })
    createDist.disabled = false; createDist.innerHTML = `${ms('verified_user', 'ms-sm')} Approve District Admin`
    if (res?.error) return showToast(res.error)
    showToast(`District Admin approved for ${schoolName}`)
    loadTabData()
  }

  root.querySelectorAll('[data-revoke-da]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await DB.callAdminConsole({ action: 'revoke-district-admin', id: btn.dataset.revokeDa })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      showToast('District Admin revoked')
      loadTabData()
    }
  })

  const addAdm = root.querySelector('#admAddAdminBtn')
  if (addAdm) addAdm.onclick = async () => {
    const email = (root.querySelector('#admNewAdminEmail')?.value || '').trim()
    if (!email || !email.includes('@')) return showToast('Enter a valid email')
    addAdm.disabled = true
    const res = await DB.callAdminConsole({ action: 'add-admin', email })
    addAdm.disabled = false
    if (res?.error) return showToast(res.error)
    showToast(`${email} approved as Platform Admin`)
    loadTabData()
  }

  root.querySelectorAll('[data-rm-admin]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await DB.callAdminConsole({ action: 'remove-admin', email: btn.dataset.rmAdmin })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      showToast('Admin removed')
      loadTabData()
    }
  })

  const refRepBtn = root.querySelector('#admRefReportsBtn')
  if (refRepBtn) refRepBtn.onclick = () => loadTabData()
  root.querySelectorAll('[data-rep-act]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.repId
      const resolution = btn.dataset.repAct
      if (resolution === 'replace') {
        const card = btn.closest('.app-card') || btn.parentElement
        let box = card?.querySelector('.adm-rep-inline')
        if (box) { box.remove(); return }
        box = document.createElement('div')
        box.className = 'adm-rep-inline'
        box.style.cssText = 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap'
        box.innerHTML = `
          <input class="app-input" placeholder="Enter clean replacement example sentence..." style="flex:1;min-width:180px">
          <button type="button" class="app-btn p" style="flex:none;padding:8px 14px">Save</button>
          <button type="button" class="app-btn" style="flex:none;padding:8px 12px">Cancel</button>
        `
        card?.appendChild(box)
        const inp = box.querySelector('input')
        const [saveB, cancelB] = box.querySelectorAll('button')
        inp?.focus()
        cancelB.onclick = () => box.remove()
        saveB.onclick = async () => {
          const replacement = (inp?.value || '').trim()
          if (!replacement) return showToast('Enter a replacement sentence')
          saveB.disabled = true; saveB.textContent = 'Saving...'
          const res = await DB.callAdminConsole({ action: 'resolve-example-report', id, resolution, replacement })
          if (res?.error) { saveB.disabled = false; saveB.textContent = 'Save'; return showToast(res.error) }
          showToast('Replaced public example')
          loadTabData()
        }
        return
      }
      btn.disabled = true
      const res = await DB.callAdminConsole({ action: 'resolve-example-report', id, resolution, replacement: '' })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      showToast(resolution === 'clear_cache' ? 'Removed from public cache' : 'Report dismissed')
      loadTabData()
    }
  })

  const runDbClean = async dryRun => {
    if (cleanDbBusy) return
    cleanDbBusy = true
    render()
    const res = await DB.callAdminConsole({ action: 'clean-data-tables', dryRun })
    cleanDbBusy = false
    if (res?.error) { render(); return showToast(res.error) }
    cleanDbResult = res
    render()
    showToast(dryRun
      ? `Found ${res.total || 0} dead record${res.total === 1 ? '' : 's'}`
      : `Cleaned ${res.total || 0} dead record${res.total === 1 ? '' : 's'}`)
  }
  const scanDbBtn = root.querySelector('#admScanDbBtn')
  if (scanDbBtn) scanDbBtn.onclick = () => runDbClean(true)
  const cleanDbBtn = root.querySelector('#admCleanDbBtn')
  if (cleanDbBtn) cleanDbBtn.onclick = () => runDbClean(false)
  const clrCache = root.querySelector('#admClearCacheBtn')
  if (clrCache) clrCache.onclick = async () => {
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map(k => caches.delete(k)))
    }
    window.location.replace(`/admin?v=${Date.now()}`)
  }

  const toggleAddSchBtn = root.querySelector('#admToggleAddSchBtn')
  if (toggleAddSchBtn) toggleAddSchBtn.onclick = () => {
    schoolAddOpen = !schoolAddOpen
    if (!schoolAddOpen) { schoolAddQuery = ''; schoolAddResults = [] }
    render()
    if (schoolAddOpen) document.getElementById('admAddSchInp')?.focus()
  }
  const addSchInp = root.querySelector('#admAddSchInp')
  if (addSchInp) addSchInp.oninput = async e => {
    const q = e.target.value
    const pos = e.target.selectionStart
    schoolAddQuery = q
    if (q.trim().length >= 2 && window.VOCABULUM_SCHOOLS?.searchSchools) {
      try {
        schoolAddResults = await window.VOCABULUM_SCHOOLS.searchSchools(q.trim())
      } catch {
        schoolAddResults = []
      }
    } else {
      schoolAddResults = []
    }
    if (schoolAddQuery !== q) return
    render()
    const nextInp = document.getElementById('admAddSchInp')
    if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos) }
  }
  const commitAddSchool = async rawName => {
    const name = String(rawName || '').trim()
    if (name.length < 2) return showToast('Enter a school name')
    if (status.isPlatformAdmin) {
      schoolLookup = name
      schoolAddOpen = false
      schoolAddQuery = ''
      schoolAddResults = []
      schoolFilterQuery = ''
      schoolTeacherFilter = ''
      confirmDeleteClassId = ''
      loadTabData()
      return
    }
    const res = await DB.callAdminConsole({ action: 'district-add-school', schoolName: name })
    if (res?.error) return showToast(res.error)
    if (Array.isArray(res?.managedSchools)) status.managedSchools = res.managedSchools
    schoolLookup = name
    schoolAddOpen = false
    schoolAddQuery = ''
    schoolAddResults = []
    schoolFilterQuery = ''
    schoolTeacherFilter = ''
    confirmDeleteClassId = ''
    pushSchoolAudit(`Added managed school: ${name}`)
    showToast(`Added ${name}`)
    loadTabData()
  }
  const addCustomSchBtn = root.querySelector('#admAddCustomSchBtn')
  if (addCustomSchBtn) addCustomSchBtn.onclick = () => commitAddSchool(schoolAddQuery)
  root.querySelectorAll('[data-add-found-sch]').forEach(btn => {
    btn.onclick = () => commitAddSchool(btn.dataset.addFoundSch)
  })
  root.querySelectorAll('[data-pick-school]').forEach(btn => {
    btn.onclick = () => {
      schoolLookup = btn.dataset.pickSchool || ''
      schoolFilterQuery = ''
      schoolTeacherFilter = ''
      confirmDeleteClassId = ''
      loadTabData()
    }
  })
  root.querySelectorAll('[data-rm-school]').forEach(btn => {
    btn.onclick = async () => {
      const name = btn.dataset.rmSchool || ''
      if (!name) return
      btn.disabled = true
      const res = await DB.callAdminConsole({ action: 'district-remove-school', schoolName: name })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      if (Array.isArray(res?.managedSchools)) {
        status.managedSchools = res.managedSchools
        if (schoolLookup.toLowerCase() === name.toLowerCase()) schoolLookup = res.managedSchools[0] || ''
      }
      pushSchoolAudit(`Removed managed school: ${name}`)
      showToast(`Removed ${name}`)
      loadTabData()
    }
  })
  const copyEmailsBtn = root.querySelector('#admCopyTeacherEmailsBtn')
  if (copyEmailsBtn) copyEmailsBtn.onclick = async () => {
    const emails = (schoolOverview?.teachers || []).map(t => t.email).filter(Boolean)
    if (!emails.length) return showToast('No teacher emails to copy')
    try { await navigator.clipboard.writeText(emails.join(', ')) } catch {}
    showToast(`Copied ${emails.length} teacher email${emails.length === 1 ? '' : 's'}`)
  }
  root.querySelectorAll('[data-cls-sfilt]').forEach(btn => {
    btn.onclick = () => { classStatusFilter = btn.dataset.clsSfilt || 'all'; render() }
  })
  root.querySelectorAll('[data-stu-mfilt]').forEach(btn => {
    btn.onclick = () => { studentMasteryFilter = btn.dataset.stuMfilt || 'all'; render() }
  })

  const loadSchBtn = root.querySelector('#admSchoolLoadBtn')
  if (loadSchBtn) loadSchBtn.onclick = () => {
    schoolLookup = (root.querySelector('#admSchoolSearch')?.value || '').trim()
    schoolFilterQuery = ''
    schoolTeacherFilter = ''
    confirmDeleteClassId = ''
    loadTabData()
  }
  root.querySelectorAll('[data-sch-sub]').forEach(btn => {
    btn.onclick = () => {
      schoolSubTab = btn.dataset.schSub
      schoolFilterQuery = ''
      confirmDeleteClassId = ''
      render()
    }
  })
  root.querySelectorAll('[data-sch-jump]').forEach(btn => {
    btn.onclick = () => {
      const target = btn.dataset.schJump
      schoolFilterQuery = ''
      if (status.isPlatformAdmin) schoolSubTab = target
      else { activeTab = `school-${target}`; mobAdminOpen = true }
      render()
    }
  })
  root.querySelectorAll('[data-sch-teacher]').forEach(btn => {
    btn.onclick = () => {
      schoolTeacherFilter = btn.dataset.schTeacher
      schoolFilterQuery = ''
      if (status.isPlatformAdmin) schoolSubTab = 'classes'
      else { activeTab = 'school-classes'; mobAdminOpen = true }
      render()
    }
  })
  const clrTeacherBtn = root.querySelector('#admClearTeacherFilter')
  if (clrTeacherBtn) clrTeacherBtn.onclick = () => { schoolTeacherFilter = ''; render() }
  const schFilterInp = root.querySelector('#admSchFilterInp')
  if (schFilterInp) schFilterInp.oninput = e => {
    schoolFilterQuery = e.target.value
    const pos = e.target.selectionStart
    render()
    const inp = document.getElementById('admSchFilterInp')
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos) }
  }

  root.querySelectorAll('a[href="/app"], a[href="/teacher"]').forEach(a => {
    a.addEventListener('click', () => { try { sessionStorage.setItem('vocabulum_stay_in_app', '1') } catch {} })
  })
  const copyTInvBtn = root.querySelector('#admCopyTeacherInviteBtn')
  if (copyTInvBtn) copyTInvBtn.onclick = async () => {
    const sch = schoolOverview?.school || schoolLookup || status.districtSchool || ''
    if (!sch) return showToast('Select a school first')
    const url = `${window.location.origin}/login?school=${encodeURIComponent(sch)}&role=teacher`
    try { await navigator.clipboard.writeText(url) } catch {}
    pushSchoolAudit(`Copied teacher invite link for ${sch}`)
    showToast('Teacher invite link copied!')
    render()
  }

  const lockAllBtn = root.querySelector('#admLockAllBtn')
  if (lockAllBtn) lockAllBtn.onclick = async () => {
    const locked = lockAllBtn.dataset.lockAll === '1'
    lockAllBtn.disabled = true
    const res = await DB.callAdminConsole({
      action: 'district-lock-all',
      school: schoolOverview?.school || schoolLookup || status.districtSchool || '',
      locked
    })
    if (res?.error) { lockAllBtn.disabled = false; return showToast(res.error) }
    pushSchoolAudit(locked ? 'Locked joining for all school classes' : 'Unlocked joining for all school classes')
    showToast(locked ? 'Locked joining for all school classes' : 'Unlocked joining for all school classes')
    loadTabData()
  }

  root.querySelectorAll('[data-lock-cls]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await DB.callAdminConsole({
        action: 'district-toggle-lock',
        classId: btn.dataset.lockCls,
        locked: btn.dataset.lockNext === '1'
      })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      pushSchoolAudit(res.join_locked ? 'Locked class joining' : 'Unlocked class joining')
      showToast(res.join_locked ? 'Class joining locked' : 'Class joining unlocked')
      loadTabData()
    }
  })
  root.querySelectorAll('[data-regen-cls]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await DB.callAdminConsole({ action: 'district-regen-code', classId: btn.dataset.regenCls })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      pushSchoolAudit(`Regenerated join code -> ${res.join_code}`)
      showToast(`New join code: ${res.join_code}`)
      loadTabData()
    }
  })
  root.querySelectorAll('[data-del-cls-ask]').forEach(btn => {
    btn.onclick = () => {
      confirmDeleteClassId = confirmDeleteClassId === btn.dataset.delClsAsk ? '' : btn.dataset.delClsAsk
      render()
    }
  })
  const cancelDelCls = root.querySelector('#admCancelDelCls')
  if (cancelDelCls) cancelDelCls.onclick = () => { confirmDeleteClassId = ''; render() }
  root.querySelectorAll('[data-del-cls-confirm]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true; btn.textContent = 'Deleting...'
      const res = await DB.callAdminConsole({ action: 'district-delete-class', classId: btn.dataset.delClsConfirm })
      confirmDeleteClassId = ''
      if (res?.error) { render(); return showToast(res.error) }
      pushSchoolAudit('Deleted a classroom and its enrollments')
      showToast('Class deleted')
      loadTabData()
    }
  })
  root.querySelectorAll('[data-rm-stu-cls]').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true
      const res = await DB.callAdminConsole({
        action: 'district-remove-student',
        classId: btn.dataset.rmStuCls,
        studentId: btn.dataset.rmStuId
      })
      if (res?.error) { btn.disabled = false; return showToast(res.error) }
      pushSchoolAudit('Removed student enrollment from class')
      showToast('Student removed from class')
      loadTabData()
    }
  })
  const csvBtn = root.querySelector('#admExportCsvBtn')
  if (csvBtn && schoolOverview?.classes) {
    csvBtn.onclick = () => {
      const rows = [['Class Name', 'Teacher', 'Join Code', 'Students', 'Books', 'Sets', 'Words', 'Join Locked']]
      for (const c of schoolOverview.classes) {
        rows.push([c.name, c.teacherName || '', c.join_code, c.studentsCount || 0, c.booksCount || 0, c.setsCount || 0, c.wordsCount || 0, c.join_locked ? 'Yes' : 'No'])
      }
      const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `vocabulum-classes-${(schoolOverview.school || 'school').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }
  const stuCsvBtn = root.querySelector('#admExportStudentsCsvBtn')
  if (stuCsvBtn && schoolOverview?.students) {
    stuCsvBtn.onclick = () => {
      const rows = [['Student (De-identified)', 'Username', 'Classes', 'Words Practiced', 'Words Mastered', 'Mastery %']]
      for (const s of schoolOverview.students) {
        rows.push([s.displayName, s.username ? `@${s.username}` : '', (s.classNames || []).join('; '), s.wordsPracticed || 0, s.wordsMastered || 0, `${s.masteryPct || 0}%`])
      }
      const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `vocabulum-mastery-${(schoolOverview.school || 'school').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }
}

async function verifyAndEnterAdmin() {
  status = { ...status, loaded: false }
  render()
  if (DB?.getUser?.()) {
    const res = await DB.getAdminStatus(true)
    status = { ...res, loaded: true }
    if (!status.isPlatformAdmin && status.isDistrictAdmin) activeTab = 'school'
    if ((status.isPlatformAdmin || status.isDistrictAdmin) && window.location.pathname === '/admin/login') {
      try { window.history.replaceState(null, '', status.isPlatformAdmin ? '/admin' : '/school-admin') } catch {}
    }
    render()
    if (status.isPlatformAdmin || status.isDistrictAdmin) await loadTabData()
  } else {
    status = { loaded: true, isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
    render()
  }
}

async function boot() {
  applyTheme()
  render()
  if (DB?.initAuth) await DB.initAuth(() => {})
  await verifyAndEnterAdmin()
  let lastDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
  window.addEventListener('resize', () => {
    const nowDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
    if (nowDesk !== lastDesk) { lastDesk = nowDesk; render() }
  })
}

boot()
})()
