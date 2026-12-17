;(() => {
const { DEFAULT_STATE } = window.VOCABULUM_DATA
const DB = window.VOCABULUM_DB
const STORAGE_KEY = 'vocabulum_pwa_v2'

let state = loadState()
let status = { loaded: false, isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
let activeTab = 'mail' // 'mail' | 'districts' | 'admins' | 'dev' | 'school'
let mailData = { fromOptions: [], logs: [], resendRecent: [], received: [] }
let mailSubTab = 'inbox' // 'inbox' | 'compose' | 'sent'
let openReceivedEmail = null
let loadingReceivedId = ''
let replyDraft = { to: '', subject: '' }
let districtAdmins = []
let platformAdmins = []
let schoolOverview = null
let schoolLookup = ''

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

function applyTheme() {
  const pref = state.theme || 'system'
  const resolved = pref === 'mesa'
    ? 'mesa'
    : (pref === 'dark' || (pref === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)')?.matches) ? 'dark' : 'light')
  document.documentElement.setAttribute('data-theme', resolved)
  const hex = resolved === 'dark' ? '#161310' : (resolved === 'mesa' ? '#8a3122' : '#efe5cf')
  document.documentElement.style.backgroundColor = hex
  document.body.style.backgroundColor = hex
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
    } else if (activeTab === 'school') {
      const r = await DB.callAdminConsole({ action: 'district-overview', school: schoolLookup || state.profile?.school || '' })
      if (!r?.error) schoolOverview = r
    }
  } else if (status.isDistrictAdmin) {
    const r = await DB.callAdminConsole({ action: 'district-overview' })
    if (!r?.error) schoolOverview = r
  }
  render()
}

function renderMailTab() {
  const fromOpts = mailData.fromOptions?.length ? mailData.fromOptions : ['Vocabulum <noreply@v.demopendium.org>']
  const allSent = mailData.logs || []
  const resendList = mailData.resendRecent || []
  const receivedList = mailData.received || []

  let panelHtml = ''
  if (mailSubTab === 'inbox') {
    panelHtml = `
      <div class="set-grid-2">
        <div class="app-card set-card">
          <div class="set-card-head">
            <div class="app-eyebrow set-label">${ms('inbox', 'ms-xs')} Received Mail (${receivedList.length})</div>
            <button type="button" class="chip-btn" id="admRefreshMailBtn">${ms('refresh', 'ms-xs')} Refresh</button>
          </div>
          ${receivedList.length ? `
            <div class="set-pk-list" style="max-height:460px;overflow-y:auto">
              ${receivedList.map(m => {
                const isSel = openReceivedEmail?.id === m.id || loadingReceivedId === m.id
                const toStr = Array.isArray(m.to) ? m.to.join(', ') : (m.to || '')
                return `
                  <button type="button" class="set-method-row" data-open-recv="${escapeHtml(m.id)}" style="width:100%;text-align:left;cursor:pointer;flex-direction:column;align-items:stretch;gap:4px;${isSel ? 'border-color:var(--red);background:var(--red-soft)' : ''}">
                    <div style="display:flex;justify-content:space-between;gap:8px;font-size:13.5px">
                      <b style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(m.subject || '(No subject)')}</b>
                      <span class="mono" style="font-size:11px;color:var(--mute);flex:none">${m.created_at ? new Date(m.created_at).toLocaleDateString() : ''}</span>
                    </div>
                    <div class="app-pos" style="font-size:12px">From: ${escapeHtml(m.from || 'Unknown')}</div>
                    <div class="app-pos" style="font-size:11px">To: ${escapeHtml(toStr)}</div>
                  </button>
                `
              }).join('')}
            </div>
          ` : `
            <div class="app-pos" style="line-height:1.55">
              No received emails yet. Make sure the inbound MX record (<b>Type: MX · Name: v · Value: receive.forge.rmta.net · Priority: 10</b>) is active in Cloudflare DNS for <b>demopendium.org</b>, then send a test email to <b>wyatt@v.demopendium.org</b>.
            </div>
          `}
        </div>

        <div class="app-card set-card" style="align-self:start">
          ${loadingReceivedId ? `
            <div class="app-pos" style="padding:24px;text-align:center">Loading message...</div>
          ` : openReceivedEmail ? `
            <div class="set-card-head">
              <div class="app-eyebrow set-label">${ms('drafts', 'ms-xs')} Message</div>
              <button type="button" class="app-btn p" id="admReplyRecvBtn" style="flex:none;padding:7px 13px;font-size:12.5px">${ms('reply', 'ms-xs')} Reply</button>
            </div>
            <div class="serif" style="font-size:21px;line-height:1.2">${escapeHtml(openReceivedEmail.subject || '(No subject)')}</div>
            <div class="app-pos" style="font-size:12.5px;line-height:1.45;padding-bottom:10px;border-bottom:1px solid var(--line)">
              <div><b>From:</b> ${escapeHtml(openReceivedEmail.from || '')}</div>
              <div><b>To:</b> ${escapeHtml(Array.isArray(openReceivedEmail.to) ? openReceivedEmail.to.join(', ') : (openReceivedEmail.to || ''))}</div>
              ${openReceivedEmail.created_at ? `<div><b>Date:</b> ${new Date(openReceivedEmail.created_at).toLocaleString()}</div>` : ''}
            </div>
            <div style="font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word;max-height:420px;overflow-y:auto">
              ${escapeHtml(openReceivedEmail.text || (openReceivedEmail.html ? openReceivedEmail.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '(Empty message body)'))}
            </div>
          ` : `
            <div class="app-pos" style="padding:28px 12px;text-align:center">Select a received email on the left to read it or reply.</div>
          `}
        </div>
      </div>
    `
  } else if (mailSubTab === 'compose') {
    panelHtml = `
      <div class="app-card set-card" style="max-width:680px">
        <div class="app-eyebrow set-label">${ms('send', 'ms-xs')} Compose Email (@v.demopendium.org)</div>
        <label class="set-field">
          <span>From</span>
          <select class="app-select" id="admMailFrom">
            ${fromOpts.map((f, i) => `<option value="${i}">${escapeHtml(f)}</option>`).join('')}
          </select>
        </label>
        <label class="set-field">
          <span>To</span>
          <input class="app-input" id="admMailTo" type="email" placeholder="recipient@school.edu" value="${escapeHtml(replyDraft.to || '')}">
        </label>
        <label class="set-field">
          <span>Subject</span>
          <input class="app-input" id="admMailSubj" placeholder="Vocabulum District Plan" value="${escapeHtml(replyDraft.subject || '')}">
        </label>
        <label class="set-field">
          <span>Message</span>
          <textarea class="app-input" id="admMailBody" rows="6" placeholder="Write your message..." style="resize:vertical;min-height:140px;padding:10px 12px;line-height:1.5"></textarea>
        </label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
          <input type="checkbox" id="admMailBranded" checked>
          <span>Use Vocabulum branded wax-seal email template</span>
        </label>
        <button type="button" class="app-btn p" id="admSendMailBtn" style="align-self:flex-start;padding:10px 18px">${ms('send', 'ms-sm')} Send Email</button>
      </div>
    `
  } else {
    panelHtml = `
      <div class="set-grid-2">
        <div class="app-card set-card">
          <div class="set-card-head">
            <div class="app-eyebrow set-label">${ms('mail', 'ms-xs')} Sent from Admin (${allSent.length})</div>
            <button type="button" class="chip-btn" id="admRefreshMailBtn">${ms('refresh', 'ms-xs')} Refresh</button>
          </div>
          ${allSent.length ? `
            <div class="set-pk-list" style="max-height:420px;overflow-y:auto">
              ${allSent.map(m => `
                <div class="set-method-row" style="flex-direction:column;align-items:stretch;gap:4px">
                  <div style="display:flex;justify-content:space-between;gap:8px;font-size:13px">
                    <b>${escapeHtml(m.subject)}</b>
                    <span class="mono" style="font-size:11px;color:var(--mute);flex:none">${new Date(m.created_at).toLocaleDateString()}</span>
                  </div>
                  <div class="app-pos" style="font-size:11.5px">To: ${escapeHtml(m.to_addr)} · From: ${escapeHtml(m.from_addr)}</div>
                  <div class="app-pos" style="font-size:12px;white-space:pre-line;opacity:.9">${escapeHtml((m.body_text || '').slice(0, 180))}${(m.body_text || '').length > 180 ? '...' : ''}</div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No emails sent from the Admin Console yet.</div>`}
        </div>

        <div class="app-card set-card">
          <div class="app-eyebrow set-label">${ms('cloud_done', 'ms-xs')} Recent Resend Delivery Feed (${resendList.length})</div>
          ${resendList.length ? `
            <div class="set-pk-list" style="max-height:420px;overflow-y:auto">
              ${resendList.slice(0, 20).map(e => `
                <div class="about-row" style="font-size:12px">
                  <span style="min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${escapeHtml(e.subject || '(no subject)')}</b> <small style="color:var(--mute)">→ ${escapeHtml(Array.isArray(e.to) ? e.to.join(', ') : (e.to || ''))}</small></span>
                  <span class="app-pill" style="font-size:10.5px;flex:none">${escapeHtml(e.last_event || 'sent')}</span>
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No recent Resend outbound deliveries found.</div>`}
        </div>
      </div>
    `
  }

  return `
    <div class="set-stack">
      <div class="app-seg" style="max-width:420px">
        <button type="button" class="${mailSubTab === 'inbox' ? 'on' : ''}" data-msub="inbox">${ms('inbox', 'ms-xs')}Inbox (${receivedList.length})</button>
        <button type="button" class="${mailSubTab === 'compose' ? 'on' : ''}" data-msub="compose">${ms('edit', 'ms-xs')}Compose</button>
        <button type="button" class="${mailSubTab === 'sent' ? 'on' : ''}" data-msub="sent">${ms('send', 'ms-xs')}Sent (${resendList.length || allSent.length})</button>
      </div>
      ${panelHtml}
    </div>
  `
}

function renderDistrictsTab() {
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
          <div style="display:flex;gap:8px">
            <input class="app-input" id="admDistPass" placeholder="Password" value="${escapeHtml(genPassword(12))}">
            <button type="button" class="app-btn" id="admGenPassBtn" style="flex:none;padding:0 12px">${ms('casino', 'ms-sm')}</button>
          </div>
        </label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
          <input type="checkbox" id="admDistSendEmail" checked>
          <span>Email credentials from districts@v.demopendium.org</span>
        </label>
        <button type="button" class="app-btn p" id="admCreateDistBtn" style="align-self:flex-start;padding:10px 18px">${ms('verified_user', 'ms-sm')} Approve District Admin</button>
      </div>

      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('domain', 'ms-xs')} Approved District Admins (${districtAdmins.filter(d => d.active).length})</div>
        ${districtAdmins.length ? `
          <div class="set-pk-list">
            ${districtAdmins.map(d => `
              <div class="set-method-row">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:13.5px">${escapeHtml(d.school_name)} ${!d.active ? '<span class="app-pill red" style="font-size:10px">Revoked</span>' : ''}</div>
                  <div class="app-pos" style="font-size:12px">${escapeHtml(d.email)} · Approved ${new Date(d.created_at).toLocaleDateString()}</div>
                </div>
                ${d.active ? `<button type="button" class="app-btn" data-revoke-da="${escapeHtml(d.id)}" style="flex:none;padding:6px 11px;font-size:12px;color:var(--red)">Revoke</button>` : ''}
              </div>
            `).join('')}
          </div>
        ` : `<div class="app-pos">No district admins provisioned yet.</div>`}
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

function renderDevTab() {
  const isTeacher = state.role === 'teacher'
  return `
    <div class="set-grid-2">
      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('terminal', 'ms-xs')} Role &amp; Plan Preview (Admin Only)</div>
        <div class="app-pos" style="line-height:1.45">Only visible to approved platform admins. Switch your local UI preview or test District Plan features.</div>
        <div class="app-btns">
          <button type="button" class="app-btn p" id="admRoleToggle">${ms(isTeacher ? 'school' : 'co_present', 'ms-sm')} Switch to ${isTeacher ? 'Student' : 'Teacher'} UI</button>
          <button type="button" class="app-btn ${state.districtPlan ? 'saved' : ''}" id="admDistPlanTog">District Plan: ${state.districtPlan ? 'ON' : 'OFF'}</button>
        </div>
      </div>

      <div class="app-card set-card">
        <div class="app-eyebrow set-label">${ms('cleaning_services', 'ms-xs')} Cache &amp; Service Worker</div>
        <div class="app-pos" style="line-height:1.45">Clear browser caches on this device and force-reload the latest production build.</div>
        <button type="button" class="app-btn" id="admClearCacheBtn" style="align-self:flex-start;padding:9px 16px">${ms('refresh', 'ms-sm')} Purge Cache &amp; Reload</button>
      </div>
    </div>
  `
}

function renderSchoolOverviewTab() {
  const ov = schoolOverview
  return `
    <div class="set-stack">
      ${status.isPlatformAdmin ? `
        <div class="app-card set-card" style="flex-direction:row;align-items:center;gap:10px;flex-wrap:wrap">
          <input class="app-input" id="admSchoolSearch" placeholder="Inspect school name..." value="${escapeHtml(schoolLookup || ov?.school || '')}" style="flex:1;min-width:200px">
          <button type="button" class="app-btn p" id="admSchoolLoadBtn" style="flex:none;padding:9px 16px">Load School</button>
        </div>
      ` : ''}
      <div class="set-summary-bar">
        <div class="set-sum-pill on">${ms('account_balance', 'ms-xs')} ${escapeHtml(ov?.school || status.districtSchool || 'No school selected')}</div>
        <div class="set-sum-pill">${ms('groups', 'ms-xs')} ${ov?.classes?.length || 0} Classes</div>
        <div class="set-sum-pill">${ms('co_present', 'ms-xs')} ${ov?.teachersCount || 0} Teachers</div>
        <div class="set-sum-pill">${ms('school', 'ms-xs')} ${ov?.studentsCount || 0} Students</div>
        <div class="set-sum-pill">${ms('spellcheck', 'ms-xs')} ${ov?.totalWords || 0} Words</div>
      </div>
      <div class="app-card set-card">
        <div class="set-card-head">
          <div class="app-eyebrow set-label">${ms('groups', 'ms-xs')} School Classrooms</div>
          ${ov?.classes?.length ? `<button type="button" class="chip-btn" id="admExportCsvBtn">${ms('download', 'ms-xs')} Export CSV</button>` : ''}
        </div>
        ${ov?.classes?.length ? `
          <div class="set-pk-list">
            ${ov.classes.map(c => `
              <div class="set-method-row">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:14px">${escapeHtml(c.name)} <span class="mono" style="font-size:11.5px;color:var(--mute)">${escapeHtml(c.join_code)}</span></div>
                  <div class="app-pos" style="font-size:12px">${c.booksCount} books · ${c.wordsCount} words · ${c.join_locked ? 'Joining Locked' : 'Joining Open'}</div>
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

function render() {
  applyTheme()
  const root = document.getElementById('adminPageRoot')
  if (!root) return

  if (!status.loaded) {
    root.innerHTML = `<div style="padding:48px;text-align:center;color:var(--mute)">Verifying admin access...</div>`
    return
  }

  const backUrl = state.role === 'teacher' ? '/teacher' : '/app'
  if (!status.isPlatformAdmin && !status.isDistrictAdmin) {
    root.innerHTML = `
      <div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px">
        <div class="app-card set-card" style="max-width:440px;width:100%">
          <div class="app-eyebrow set-label" style="color:var(--red)">${ms('gpp_bad', 'ms-xs')} Access Restricted</div>
          <div class="serif" style="font-size:24px">Admin Console</div>
          <div class="app-pos" style="line-height:1.5">This page is restricted to approved Vocabulum platform and district administrators.</div>
          <a class="app-btn p" href="${backUrl}" style="text-decoration:none;align-self:flex-start;padding:10px 18px">${ms('arrow_back', 'ms-sm')} Back to App</a>
        </div>
      </div>
    `
    return
  }

  const tabs = status.isPlatformAdmin ? [
    { id: 'mail', icon: 'mail', label: 'Mail Center' },
    { id: 'districts', icon: 'domain', label: 'District Admins' },
    { id: 'school', icon: 'account_balance', label: 'School Control' },
    { id: 'admins', icon: 'admin_panel_settings', label: 'Approved Admins' },
    { id: 'dev', icon: 'terminal', label: 'Dev Controls' }
  ] : [
    { id: 'school', icon: 'account_balance', label: 'District Control' }
  ]
  if (!tabs.some(t => t.id === activeTab)) activeTab = tabs[0].id

  let bodyHtml = ''
  if (activeTab === 'mail') bodyHtml = renderMailTab()
  else if (activeTab === 'districts') bodyHtml = renderDistrictsTab()
  else if (activeTab === 'admins') bodyHtml = renderAdminsTab()
  else if (activeTab === 'dev') bodyHtml = renderDevTab()
  else bodyHtml = renderSchoolOverviewTab()

  const isDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
  document.body.classList.toggle('desktop-mode', isDesk)

  if (isDesk) {
    root.innerHTML = `
      <div class="desktop-shell active">
        <aside class="dk-sidebar">
          <div class="dk-brand">
            <a class="dk-logo-btn" href="${backUrl}" style="text-decoration:none">
              <img src="assets/logos/seal/${state.appIcon || 'mesa'}/vocabulum-${state.appIcon || 'mesa'}-192.png?v=141" alt="Vocabulum" style="border:none;border-radius:0;background:transparent">
            </a>
            <div class="dk-brand-text">
              <div class="serif" style="font-size:20px;line-height:1.1">Vocabulum</div>
              <div class="app-pos" style="font-size:11px">${status.isPlatformAdmin ? 'Owner Console' : 'District Console'}</div>
            </div>
          </div>
          <nav class="dk-nav">
            ${tabs.map(t => `
              <button type="button" class="dk-nav-btn ${activeTab === t.id ? 'on' : ''}" data-atab="${t.id}">
                ${ms(t.icon, 'ms-sm')}
                <span class="dk-nav-label" style="flex:1;text-align:left">${t.label}</span>
              </button>
            `).join('')}
            <div class="dk-side-divider"></div>
            <a class="dk-nav-btn" href="/settings" style="text-decoration:none">${ms('settings', 'ms-sm')}<span class="dk-nav-label">Settings</span></a>
            <a class="dk-nav-btn" href="${backUrl}" style="text-decoration:none">${ms('arrow_back', 'ms-sm')}<span class="dk-nav-label">Back to App</span></a>
          </nav>
        </aside>
        <main class="dk-main">
          <div class="dk-inner">
            <div class="dk-top">
              <div>
                <div class="app-eyebrow">${status.isPlatformAdmin ? 'PLATFORM ADMIN' : 'DISTRICT ADMIN'}</div>
                <h1 class="dk-h1">${escapeHtml(tabs.find(t => t.id === activeTab)?.label || 'Console')}</h1>
              </div>
              <a class="app-btn" href="${backUrl}" style="flex:none;padding:9px 15px;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back to App</a>
            </div>
            ${bodyHtml}
          </div>
        </main>
      </div>
    `
  } else {
    root.innerHTML = `
      <div class="mob-set-shell">
        <div class="mob-set-head">
          <a class="detail-back" href="${backUrl}" style="margin:0;text-decoration:none">${ms('arrow_back', 'ms-sm')} Back</a>
          <div class="app-brand" style="font-size:20px">${status.isPlatformAdmin ? 'Admin' : 'District'}</div>
          <a class="gear-btn" href="/settings" style="width:34px;height:34px;text-decoration:none" aria-label="Settings">${ms('settings', 'ms-sm')}</a>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${tabs.map(t => `<button type="button" class="unit-tab ${activeTab === t.id ? 'on' : ''}" data-atab="${t.id}">${ms(t.icon, 'ms-xs')} ${t.label}</button>`).join('')}
        </div>
        <div class="mob-set-body">${bodyHtml}</div>
      </div>
    `
  }

  bindEvents(root)
}

function bindEvents(root) {
  root.querySelectorAll('[data-atab]').forEach(btn => {
    btn.onclick = () => { activeTab = btn.dataset.atab; render(); loadTabData() }
  })
  root.querySelectorAll('[data-msub]').forEach(btn => {
    btn.onclick = () => {
      mailSubTab = btn.dataset.msub
      if (mailSubTab !== 'compose') replyDraft = { to: '', subject: '' }
      render()
    }
  })
  root.querySelectorAll('[data-open-recv]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.openRecv
      loadingReceivedId = id
      render()
      const res = await DB.callAdminConsole({ action: 'get-received-email', id })
      loadingReceivedId = ''
      if (res?.error) { showToast(res.error); render(); return }
      openReceivedEmail = res.email || null
      render()
    }
  })
  const replyBtn = root.querySelector('#admReplyRecvBtn')
  if (replyBtn && openReceivedEmail) replyBtn.onclick = () => {
    const rawFrom = String(openReceivedEmail.from || '')
    const m = rawFrom.match(/<([^>]+)>/)
    const cleanTo = m ? m[1] : rawFrom.trim()
    const origSubj = String(openReceivedEmail.subject || '').trim()
    replyDraft = {
      to: cleanTo,
      subject: /^re:/i.test(origSubj) ? origSubj : `Re: ${origSubj || 'Vocabulum'}`
    }
    mailSubTab = 'compose'
    render()
  }

  const sendBtn = root.querySelector('#admSendMailBtn')
  if (sendBtn) sendBtn.onclick = async () => {
    const fromIdx = Number(root.querySelector('#admMailFrom')?.value || 0)
    const to = (root.querySelector('#admMailTo')?.value || '').trim()
    const subject = (root.querySelector('#admMailSubj')?.value || '').trim()
    const text = (root.querySelector('#admMailBody')?.value || '').trim()
    const branded = Boolean(root.querySelector('#admMailBranded')?.checked)
    if (!to || !subject || !text) return showToast('Fill in To, Subject, and Message')
    sendBtn.disabled = true; sendBtn.textContent = 'Sending...'
    const res = await DB.callAdminConsole({ action: 'send-mail', fromIdx, to, subject, text, branded })
    sendBtn.disabled = false; sendBtn.innerHTML = `${ms('send', 'ms-sm')} Send Email`
    if (res?.error) return showToast(res.error)
    showToast(`Email sent to ${to}`)
    replyDraft = { to: '', subject: '' }
    mailSubTab = 'sent'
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

  const roleTog = root.querySelector('#admRoleToggle')
  if (roleTog) roleTog.onclick = () => {
    state.role = state.role === 'teacher' ? 'student' : 'teacher'
    saveState()
    window.location.href = state.role === 'teacher' ? '/teacher' : '/app'
  }
  const distTog = root.querySelector('#admDistPlanTog')
  if (distTog) distTog.onclick = () => {
    state.districtPlan = !state.districtPlan
    saveState()
    render()
    showToast(`District Plan: ${state.districtPlan ? 'ON' : 'OFF'}`)
  }
  const clrCache = root.querySelector('#admClearCacheBtn')
  if (clrCache) clrCache.onclick = async () => {
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map(k => caches.delete(k)))
    }
    window.location.replace(`/admin?v=${Date.now()}`)
  }

  const loadSchBtn = root.querySelector('#admSchoolLoadBtn')
  if (loadSchBtn) loadSchBtn.onclick = () => {
    schoolLookup = (root.querySelector('#admSchoolSearch')?.value || '').trim()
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
      showToast(res.join_locked ? 'Class joining locked' : 'Class joining unlocked')
      loadTabData()
    }
  })
  const csvBtn = root.querySelector('#admExportCsvBtn')
  if (csvBtn && schoolOverview?.classes) {
    csvBtn.onclick = () => {
      const rows = [['Class Name', 'Join Code', 'Books', 'Words', 'Join Locked']]
      for (const c of schoolOverview.classes) rows.push([c.name, c.join_code, c.booksCount, c.wordsCount, c.join_locked ? 'Yes' : 'No'])
      const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `vocabulum-district-${(schoolOverview.school || 'school').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }
}

async function boot() {
  applyTheme()
  render()
  if (DB?.initAuth) await DB.initAuth(() => {})
  if (DB?.getUser?.()) {
    const res = await DB.getAdminStatus(true)
    status = { ...res, loaded: true }
    if (!status.isPlatformAdmin && status.isDistrictAdmin) activeTab = 'school'
    render()
    if (status.isPlatformAdmin || status.isDistrictAdmin) await loadTabData()
  } else {
    status = { loaded: true, isOwner: false, isPlatformAdmin: false, isDistrictAdmin: false, districtSchool: '' }
    render()
  }
  let lastDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
  window.addEventListener('resize', () => {
    const nowDesk = window.innerWidth >= 860 && !(window.navigator.standalone === true)
    if (nowDesk !== lastDesk) { lastDesk = nowDesk; render() }
  })
}

boot()
})()
