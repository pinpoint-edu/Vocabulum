let mobAdm = { sec: '', busy: false, mail: null, mailFolder: 'inbox', openMail: null, reports: [], districts: [], admins: [], school: null, schoolQ: '', cleanRes: null }

async function loadMobAdminSection(sec) {
  mobAdm.sec = sec
  mobAdm.openMail = null
  if (sec === 'dev') { renderTeacherShell(); return }
  mobAdm.busy = true
  renderTeacherShell()
  try {
    if (sec === 'mail') {
      const r = await DB?.callAdminConsole?.({ action: 'list-mail' })
      if (r && !r.error) mobAdm.mail = r
    } else if (sec === 'reports') {
      const r = await DB?.callAdminConsole?.({ action: 'list-example-reports' })
      if (r && !r.error) mobAdm.reports = r.reports || []
    } else if (sec === 'districts') {
      const r = await DB?.callAdminConsole?.({ action: 'list-district-admins' })
      if (r && !r.error) mobAdm.districts = r.districtAdmins || []
    } else if (sec === 'admins') {
      const r = await DB?.callAdminConsole?.({ action: 'list-admins' })
      if (r && !r.error) mobAdm.admins = r.admins || []
    } else if (sec === 'school') {
      const r = await DB?.callAdminConsole?.({ action: 'district-overview', school: mobAdm.schoolQ || state.profile?.school || '' })
      if (r && !r.error) mobAdm.school = r
    }
  } catch {}
  mobAdm.busy = false
  renderTeacherShell()
}

function renderTeacherShell() {
  const shell = document.getElementById('teacherShell')
  if (!shell) return
  const isTeacher = state.role === 'teacher'
  shell.classList.toggle('active', isTeacher)
  if (!isTeacher) return

  const tClasses = getTeacherClasses()
  if (!tTargetClassId || !tClasses.some(c => c.id === tTargetClassId)) {
    tTargetClassId = tClasses[0]?.id || ''
  }
  const targetCls = tClasses.find(c => c.id === tTargetClassId) || tClasses[0]
  const syncedTargets = targetCls ? getSyncedClasses(targetCls.id) : []
  const syncedPeers = syncedTargets.filter(c => c.id !== targetCls?.id)

  const books = getAssignedBooks()
  const visibleBooks = tFilterClassId === 'all'
    ? books
    : books.filter(b => b.classId === tFilterClassId || b.subject === tClasses.find(c => c.id === tFilterClassId)?.name)
  const displayResults = [...BOOKS.searchBooks(tBookQuery), ...(tBookQuery.trim().length >= 2 ? tExtBooks : [])]
  const syncGroups = ['', 'Group 1', 'Group 2', 'Group 3']

  const renderReaderHtml = () => {
    const paras = tBookParagraphs.slice(0, 18)
    if (!paras.length) return '<div class="app-pos">No paragraphs in this chapter.</div>'
    return paras.map(p => {
      const tokens = p.text.split(/(\b[A-Za-z]{4,}\b)/g)
      const body = tokens.map(tok => {
        if (!/^[A-Za-z]{4,}$/.test(tok)) return escapeHtml(tok)
        const low = tok.toLowerCase()
        const isPicked = tReaderPicked.has(low)
        const isRec = tReaderRecSet.has(low)
        const cls = isPicked ? 'rw-tok rw-picked' : (isRec ? 'rw-tok rw-rec' : 'rw-tok')
        return `<span class="${cls}" data-rword="${low}">${escapeHtml(tok)}</span>`
      }).join('')
      return `<p class="cr-para"><span class="cr-pnum">¶${p.index}</span>${body}</p>`
    }).join('')
  }

  let bodyHtml = ''
  if (teacherTab === 'classes') {
    const openTCls = openTeacherClassId ? tClasses.find(c => c.id === openTeacherClassId) : null
    const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

    if (openTCls) {
      const clsBooks = books.filter(b => b.classId === openTCls.id || b.subject === openTCls.name)
      const clsSets = (state.customSets || []).filter(s => s.shared && s.classId === openTCls.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      const clsWords = [
        ...clsSets.flatMap(s => s.words || []),
        ...state.customWords.filter(w => w.classId === openTCls.id || w.source === openTCls.name),
        ...clsBooks.flatMap(b => b.words || [])
      ]
      const peers = getSyncedClasses(openTCls.id).filter(c => c.id !== openTCls.id)
      const themeKey = openTCls.color || gcThemes[Math.max(0, tClasses.findIndex(c => c.id === openTCls.id)) % gcThemes.length]
      const metaBits = [openTCls.teacherName || getDisplayName(), openTCls.period, openTCls.room, openTCls.subject].filter(Boolean).join(' · ')
      const activeRoster = (openTCls.roster || []).filter(r => !r.removed)

      bodyHtml = `
        <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:14px">
          <div class="app-head">
            <button class="detail-back" id="tBackClassesBtn" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>All Classes</button>
            <div style="display:flex;align-items:center;gap:8px">
              <span class="app-pill mono" style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px">${escapeHtml(openTCls.joinCode || '')}${openTCls.joinLocked ? ms('lock', 'ms-xs') : ''}</span>
              <div class="cls-dots-wrap">
                <button class="cls-dots-btn" data-tcls-menu-btn="${escapeHtml(openTCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                <div class="cls-dots-menu" data-tcls-menu="${escapeHtml(openTCls.id)}">
                  <button type="button" id="tMobToggleLockBtn">${ms(openTCls.joinLocked ? 'lock_open' : 'lock', 'ms-xs')} ${openTCls.joinLocked ? 'Unlock Joining' : 'Lock Joining'}</button>
                  ${state.districtPlan ? `<button type="button" data-open-sync="${openTCls.id}">${ms('sync', 'ms-xs')} ${peers.length ? `Synced (${peers.length})` : 'Sync Books'}</button>` : ''}
                  ${openTCls.gcCourseId ? `<button type="button" id="tMobileGcResync">${ms('group_add', 'ms-xs')} Sync Roster</button><button type="button" id="tMobileGcPassback">${ms('publish', 'ms-xs')} Passback Grades</button>` : ''}
                  <div class="cls-menu-sep"></div>
                  <button type="button" data-t-copyinv="${escapeHtml(openTCls.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                  <button type="button" data-t-regencode="${escapeHtml(openTCls.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                  <button type="button" data-t-editcls="${escapeHtml(openTCls.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                  <button type="button" class="danger" data-t-delcls="${escapeHtml(openTCls.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                </div>
              </div>
            </div>
          </div>

          <div class="stu-cls-hero ${escapeHtml(themeKey)}">
            <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${openTCls.gcCourseId ? `GOOGLE CLASSROOM · ${activeRoster.length} STUDENTS` : escapeHtml(state.profile.school ? schoolAbbrev(state.profile.school) : 'CLASSROOM')} · ${clsSets.length} SET${clsSets.length === 1 ? '' : 'S'} · ${clsBooks.length} BOOK${clsBooks.length === 1 ? '' : 'S'}</div>
            <div class="serif" style="font-size:26px;line-height:1.15;color:#fff;margin:3px 0 4px">${escapeHtml(openTCls.name)}</div>
            ${metaBits ? `<div style="font-size:12.5px;color:rgba(255,255,255,.88)">${escapeHtml(metaBits)}</div>` : ''}
            <div class="dk-gc-tabs" style="margin-top:12px">
              <button class="${mobTeacherClsTab === 'sets' ? 'on' : ''}" data-tcls-tab="sets">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
              <button class="${mobTeacherClsTab === 'words' ? 'on' : ''}" data-tcls-tab="words">${ms('spellcheck', 'ms-xs')} Words (${clsWords.length})</button>
              <button class="${mobTeacherClsTab === 'students' ? 'on' : ''}" data-tcls-tab="students">${ms('groups', 'ms-xs')} Students (${activeRoster.length})</button>
            </div>
          </div>

          ${mobTeacherClsTab === 'sets' ? `
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${clsSets.length})</div>
              <button class="chip-btn on" id="tOpenClsCreateSet">+ Share Set</button>
            </div>
            ${clsSets.length ? `
              <div style="display:flex;flex-direction:column;gap:10px">
                ${clsSets.map(s => `
                  <div class="app-card shared-set-card">
                    <div class="shared-set-head">
                      <div style="min-width:0;flex:1">
                        <div class="shared-set-title serif">${escapeHtml(s.name)}</div>
                        <div class="shared-set-meta">
                          <span class="shared-set-pill">${(s.words || []).length} word${(s.words || []).length === 1 ? '' : 's'}</span>
                          ${s.dueDate ? `<span class="shared-set-due">Due ${escapeHtml(formatDueDate(s.dueDate))}</span>` : ''}
                        </div>
                      </div>
                      <div class="shared-set-acts">
                        <button type="button" class="speak-btn" data-mob-editset="${escapeHtml(s.id)}" style="width:30px;height:30px" title="Edit set" aria-label="Edit set">${ms('edit', 'ms-xs')}</button>
                        <button type="button" class="sq-del-btn icon-only" data-mob-delset="${escapeHtml(s.id)}" title="Delete set" aria-label="Delete set">${ms('delete', 'ms-xs')}</button>
                      </div>
                    </div>
                    ${s.description ? `<div class="app-pos" style="font-size:12px;line-height:1.4">${escapeHtml(s.description)}</div>` : ''}
                    ${(s.words || []).length ? `
                      <div class="shared-set-chips">
                        ${s.words.slice(0, 5).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                        ${s.words.length > 5 ? `<span class="saved-word-pill" style="opacity:.7">+${s.words.length - 5}</span>` : ''}
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card"><div class="app-pos">No study sets shared with ${escapeHtml(openTCls.name)} yet.</div></div>`}

            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow" style="color:var(--mute)">Books (${clsBooks.length})</div>
              <button class="chip-btn on" id="tOpenClsAddBook">+ Assign Book</button>
            </div>
            ${clsBooks.length ? `
              <div class="cls-hscroll-row">
                ${clsBooks.map(b => `
                  <div class="app-card cls-hbook-card">
                    <div class="curr-book-top">
                      <img class="curr-cover" src="${escapeHtml(BOOKS.getBookCover(b, openTCls?.color))}" alt="">
                      <div style="min-width:0;flex:1">
                        <div class="app-eyebrow">${(b.words || []).length} WORDS</div>
                        <div class="app-word" style="font-size:18px;margin:2px 0">${escapeHtml(b.title)}</div>
                        <div class="app-pos">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                        ${b.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600;margin-top:3px">Due ${escapeHtml(formatDueDate(b.dueDate))}</div>` : ''}
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card"><div class="app-pos">No books assigned to ${escapeHtml(openTCls.name)} yet.</div></div>`}
          ` : mobTeacherClsTab === 'words' ? `
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow" style="color:var(--mute)">Class Words (${clsWords.length})</div>
              <button class="chip-btn on" id="tOpenClsAddWord">+ Add Word</button>
            </div>
            ${clsWords.length ? `
              <div class="app-list">
                ${clsWords.map(w => `
                  <div class="app-item" data-action="open-word" data-id="${escapeHtml(w.id)}" style="cursor:pointer">
                    <div style="min-width:0;flex:1">
                      <div class="w" style="font-size:16px">${escapeHtml(w.word)} <span class="app-pos" style="font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                      <div class="s">${escapeHtml(w.def || (w.synonyms || []).slice(0, 3).join(', '))}</div>
                    </div>
                    <div style="display:flex;gap:5px;flex:none;align-items:center">
                      <button type="button" class="speak-btn" data-action="edit-word-def" data-id="${escapeHtml(w.id)}" style="width:30px;height:30px" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                      <button type="button" class="sq-del-btn icon-only" data-mob-delclsword="${escapeHtml(w.id)}" aria-label="Delete word">${ms('delete', 'ms-xs')}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card"><div class="app-pos">No words added to ${escapeHtml(openTCls.name)} yet.</div></div>`}
          ` : `
            <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
              <div class="app-eyebrow">Invite Student by Email or @Username</div>
              <div style="display:flex;gap:8px">
                <input class="app-input" id="tMobAddStuEmail" placeholder="Email or @username">
                <button class="app-btn p" id="tMobAddStuBtn" style="flex:none;padding:0 14px">Invite</button>
              </div>
              ${activeRoster.length ? activeRoster.map(s => `
                <div class="about-row">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden">
                    <div class="avatar-btn ${s.avatar ? 'has-photo' : ''}" style="width:30px;height:30px;flex:none;cursor:default">
                      ${s.avatar ? `<img src="${escapeHtml(s.avatar)}" alt="">` : `<span class="ic" style="height:13px;opacity:.55">${ICONS.prof}</span>`}
                    </div>
                    <span style="min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${escapeHtml(s.name || s.email)}</b> ${s.username ? `<small style="color:var(--mute)">@${escapeHtml(s.username)}</small>` : ''}</span>
                  </div>
                  <button class="chip-btn" data-mob-rmstu="${escapeHtml(s.email || s.userId)}" style="color:var(--red);flex:none">Remove</button>
                </div>
              `).join('') : `<div class="app-pos">No students on roster yet. Invite by email or @username, or share the invite link.</div>`}
            </div>
          `}
        </div>
      `
    } else {
      bodyHtml = `
        <div class="app-head">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${getSealLogoUrl(192)}" alt="" class="app-brand-seal" style="width:32px;height:32px">
            <div>
              ${state.profile.school ? `<div class="app-eyebrow">${escapeHtml(state.profile.school)}</div>` : ''}
              <div class="app-brand" style="font-size:25px;line-height:1.1">Classes</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="gear-btn" id="tOpenNotifBtn" aria-label="Notifications &amp; Reminders"><span class="ic">${ICONS.bell}</span></button>
            <button class="gear-btn" id="tOpenSettingsBtn" aria-label="Settings"><span class="ic">${ICONS.gear}</span></button>
          </div>
        </div>
        <div class="app-btns" style="margin-top:0">
          <button class="app-btn p" id="tOpenAddClassWiz">${ms('add_circle', 'ms-sm')} Add Class</button>
          ${state.districtPlan ? `<button class="app-btn" id="tGcImportBtn">${ms('download', 'ms-sm')} Google Classroom</button>` : ''}
        </div>
        <div class="app-eyebrow set-label" style="color:var(--mute)">${ms(state.districtPlan ? 'sync' : 'groups', 'ms-xs')} Your Classes (${tClasses.length})</div>
        ${tClasses.length ? `
          <div style="display:flex;flex-direction:column;gap:12px" id="tClassesList">
            ${tClasses.map((c, idx) => {
              const cBooks = books.filter(b => b.classId === c.id || b.subject === c.name).length
              const cSets = (state.customSets || []).filter(s => s.shared && s.classId === c.id).length
              const peers = getSyncedClasses(c.id).length - 1
              const theme = c.color || gcThemes[idx % gcThemes.length]
              const metaBits = [c.period, c.room, c.subject].filter(Boolean).join(' · ')
              return `
                <div class="dk-gc-card" data-open-tcls="${escapeHtml(c.id)}" style="cursor:pointer;overflow:visible">
                  <div class="dk-gc-card-head ${escapeHtml(theme)}" style="padding:14px 16px;border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                    <div style="min-width:0">
                      <div style="font-size:11px;opacity:.88;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(metaBits || 'Classroom')}</div>
                      <div class="serif" style="font-size:21px;line-height:1.15;color:#fff;margin-top:2px">${escapeHtml(c.name)}</div>
                    </div>
                    <div class="cls-dots-wrap">
                      <button class="cls-dots-btn on-dark" data-tcls-menu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                      <div class="cls-dots-menu" data-tcls-menu="${escapeHtml(c.id)}">
                        <button type="button" data-t-copyinv="${escapeHtml(c.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                        <button type="button" data-t-regencode="${escapeHtml(c.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                        <button type="button" data-t-editcls="${escapeHtml(c.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                        <button type="button" class="danger" data-t-delcls="${escapeHtml(c.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                      </div>
                    </div>
                  </div>
                  <div class="dk-gc-card-body" style="padding:12px 14px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                      <div class="app-pos">${cSets} set${cSets === 1 ? '' : 's'} · ${cBooks} book${cBooks === 1 ? '' : 's'} · Code <b class="mono">${escapeHtml(c.joinCode || '')}</b>${c.joinLocked ? ` ${ms('lock', 'ms-xs')}` : ''}</div>
                      ${state.districtPlan && peers > 0 ? `<span class="chip-btn on" style="font-size:11px;padding:3px 8px">Synced (${peers})</span>` : ''}
                    </div>
                  </div>
                </div>
              `
            }).join('')}
          </div>
        ` : `<div class="app-card" style="text-align:center;color:var(--mute);padding:24px">No classes yet. Tap <b>Add Class</b> above to create your first classroom.</div>`}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
          <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('insights', 'ms-xs')} Class Mastery Analytics</div>
          <div style="display:flex;gap:6px">
            ${tMasteryRows.length ? `<button class="chip-btn" id="tExportCsvBtn">CSV</button>` : ''}
            <button class="chip-btn" id="tRefreshMasteryBtn">${tMasteryLoading ? 'Loading…' : 'Refresh'}</button>
          </div>
        </div>
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          ${!isLoggedIn() ? `<div class="app-pos">Sign in via Settings to view live student mastery across your classes.</div>`
            : tMasteryRows.length ? tMasteryRows.slice(0, 6).map(r => `
              <div class="about-row">
                <span><b>${escapeHtml(r.word)}</b> <small style="color:var(--mute)">(${r.attempts} tries)</small></span>
                <span class="mono" style="color:${r.masteryPct >= 70 ? 'var(--green)' : 'var(--red)'}">${r.masteryPct}% mastered</span>
              </div>
            `).join('')
            : `<div class="app-pos">Signed in &amp; connected. No student quiz attempts recorded yet. Tap Refresh once students practice.</div>`}
        </div>
      `
    }
  } else if (teacherTab === 'books') {
    const dedupMap = new Map()
    for (const b of visibleBooks) {
      const k = `${String(b.title || '').trim().toLowerCase()}|${String(b.author || '').trim().toLowerCase()}`
      if (!dedupMap.has(k)) {
        dedupMap.set(k, { ...b, allIds: [b.id], subjects: [b.subject || 'Class'] })
      } else {
        const g = dedupMap.get(k)
        g.allIds.push(b.id)
        if (b.subject && !g.subjects.includes(b.subject)) g.subjects.push(b.subject)
      }
    }
    const dedupBooks = [...dedupMap.values()]
    const sharedSets = (state.customSets || []).filter(s => s.shared && (tFilterClassId === 'all' || s.classId === tFilterClassId))
    bodyHtml = `
      <div class="app-head">
        <div class="app-brand" style="font-size:26px">Books &amp; Sets</div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="class-wrap" style="padding:5px 10px 5px 12px;font-size:12.5px">
            <span>${tFilterClassId === 'all' ? 'All Classes' : escapeHtml(tClasses.find(c => c.id === tFilterClassId)?.name || 'Class')}</span>
            <span class="ic class-chev">${ICONS.chevDown}</span>
            <select class="class-select-native" id="tFilterClassSel" aria-label="Filter class">
              <option value="all" ${tFilterClassId === 'all' ? 'selected' : ''}>All Classes</option>
              ${tClasses.map(c => `<option value="${c.id}" ${tFilterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <button class="app-btn p" id="tMobCreateSetBtn" style="width:100%">${ms('library_books', 'ms-sm')} Create &amp; Share Study Set</button>
      ${sharedSets.length ? `
        <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('library_books', 'ms-xs')} Shared Sets (${sharedSets.length})</div>
        <div class="app-list">
          ${sharedSets.map(s => `
            <div class="app-item" style="cursor:default">
              <div style="min-width:0">
                <div class="w" style="font-size:16px">${escapeHtml(s.name)}</div>
                <div class="s">${(s.words || []).length} word${(s.words || []).length === 1 ? '' : 's'}</div>
              </div>
              <div style="display:flex;gap:6px">
                <button class="chip-btn" data-mob-editset="${escapeHtml(s.id)}">Edit</button>
                <button class="chip-btn" data-mob-delset="${escapeHtml(s.id)}" style="color:var(--red)">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${dedupBooks.length ? `
        <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('auto_stories', 'ms-xs')} Assigned Books (${dedupBooks.length}) · swipe to delete</div>
        <div class="app-list" id="tAssignedBooksList">
          ${dedupBooks.map(b => `
            <div class="swipe-del-wrap" data-swipe-id="${b.id}">
              <div class="swipe-del-bg" data-del-btn="${b.id}">Delete</div>
              <div class="book-pick-row swipe-del-fg" style="cursor:default">
                <img src="${escapeHtml(BOOKS.getBookCover(b, (tClasses.find(c => c.id === b.classId) || {}).color))}" alt="">
                <div style="flex:1;min-width:0">
                  <div class="app-eyebrow">${escapeHtml(b.subjects.join(', '))} · ${(b.words || []).length} words${b.syncKey ? ' · SYNCED' : ''}</div>
                  <div class="w" style="font-size:16px;font-weight:600;margin-top:1px">${escapeHtml(b.title)}</div>
                  <div class="s" style="font-size:12px;color:var(--mute)">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:10px;text-align:center;padding:24px 18px">
          <div class="serif" style="font-size:22px">No books assigned yet</div>
          <div class="app-pos" style="line-height:1.45">Pick a book, choose a chapter and paragraph, and auto-generate vocabulary for your classes.</div>
          <button class="app-btn p" id="tEmptyAddBtn" style="width:100%;margin-top:4px">${ms('add_circle', 'ms-sm')} Add a Book</button>
        </div>
      `}
    `
  } else if (teacherTab === 'add') {
    bodyHtml = `
      <div class="app-head">
        <div>
          <div class="app-eyebrow">TEACHER STUDIO</div>
          <div class="app-brand" style="font-size:26px">Create</div>
        </div>
      </div>
      ${!tSelectedBook ? `
        <div class="app-btns" style="margin-top:0">
          <button type="button" class="app-btn" id="tCreateHubWord">${ms('spellcheck', 'ms-sm')} Create Word</button>
          <button type="button" class="app-btn p" id="tCreateHubSet">${ms('style', 'ms-sm')} Create Set</button>
        </div>
      ` : ''}
      ${tSelectedBook ? `
        <button class="detail-back" id="tBackSearchBtn"><span class="ic">${ICONS.chevLeft}</span>All Books</button>
        <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
          <div style="display:flex;gap:12px;align-items:center">
            <img src="${escapeHtml(BOOKS.getBookCover(tSelectedBook, targetCls?.color))}" style="width:48px;height:68px;object-fit:cover;border-radius:8px;border:1px solid var(--line)" alt="">
            <div style="min-width:0">
              <div class="app-eyebrow">${tSelectedBook.hasFullText ? 'FULL-TEXT CLASSIC' : escapeHtml(tSelectedBook.sourceType || 'BOOK')}</div>
              <div class="serif" style="font-size:19px;line-height:1.2">${escapeHtml(tSelectedBook.title)}</div>
              <div class="app-pos">${escapeHtml(tSelectedBook.author || '')}</div>
            </div>
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:5px">ASSIGN TO CLASS</div>
            <select class="app-select" id="tTargetClassSel">
              ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
            </select>
            ${syncedPeers.length ? `<div class="app-pos set-label" style="margin-top:5px;color:var(--red)">${ms('sync', 'ms-xs')} Also syncs to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}
          </div>
          ${state.districtPlan ? `
            <div>
              <div class="app-pos" style="margin-bottom:5px">CHAPTER (${tBookChapters.length} available)</div>
              <select class="app-select" id="tChapterSel">
                ${tBookChapters.map((c, idx) => `<option value="${idx}" ${idx === tSelectedChapterIdx ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
              </select>
            </div>
            <div class="app-seg">
              <button class="${tBookMode === 'paragraphs' ? 'on' : ''}" data-tbmode="paragraphs">${ms('format_list_numbered', 'ms-xs')}Paragraphs</button>
              <button class="${tBookMode === 'reader' ? 'on' : ''}" data-tbmode="reader">${ms('auto_stories', 'ms-xs')}Read Chapter</button>
            </div>
            ${tBookMode === 'paragraphs' ? `
              <div>
                <div class="app-pos" style="margin-bottom:5px">PARAGRAPH (${tBookParagraphs.length} in chapter)</div>
                <select class="app-select" id="tParaSel">
                  <option value="-1" ${tSelectedParaIdx === -1 ? 'selected' : ''}>All of ${escapeHtml(tBookChapters[tSelectedChapterIdx]?.label || 'Chapter')}</option>
                  ${tBookParagraphs.map((p, idx) => `<option value="${idx}" ${idx === tSelectedParaIdx ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
                </select>
              </div>
              <button class="app-btn p" id="tGenVocabBtn" style="width:100%" ${tGenerating ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} ${tGenerating ? 'Generating Vocab…' : 'Auto-Generate Vocab'}</button>
            ` : `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div class="app-pos" style="font-size:11.5px">Highlighted = recommended · Tap any word</div>
                ${tReaderPicked.size ? `<button class="chip-btn" id="tClearPickedBtn">Clear (${tReaderPicked.size})</button>` : ''}
              </div>
              <div class="chapter-reader" id="tChapterReader">${renderReaderHtml()}</div>
              <button class="app-btn p" id="tUseReaderWordsBtn" style="width:100%" ${tGenerating || !tReaderPicked.size ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} ${tGenerating ? 'Looking Up Words…' : `Use Tapped Words (${tReaderPicked.size})`}</button>
            `}
            <details style="border-top:1px solid var(--line);padding-top:10px">
              <summary class="app-pos" style="cursor:pointer;color:var(--mute)">Paste passage manually ▾</summary>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
                <textarea class="app-textarea" id="tPassageInp" placeholder="Optional: paste a passage to extract words..."></textarea>
                <button class="app-btn" id="tGenPassageBtn" style="width:100%" ${tGenerating ? 'disabled' : ''}>${ms('auto_awesome', 'ms-sm')} Extract from Passage</button>
              </div>
            </details>
          ` : `
            <div class="district-lock-pill">${ms('lock', 'ms-xs')} Full-text chapters are on the District Plan. Add words &amp; quotes manually for free:</div>
            <input class="app-input" id="tFreeWordInp" placeholder="Word (e.g. Supercilious)">
            <input class="app-input" id="tFreeChInp" placeholder="Chapter / Page (e.g. Ch. 1 · p. 7)">
            <textarea class="app-textarea" id="tFreeQuoteInp" placeholder="Book quote containing this word (optional)..." style="min-height:66px"></textarea>
            <button class="app-btn p" id="tFreeAddWordBtn" style="width:100%" ${tGenerating ? 'disabled' : ''}>${ms('add_circle', 'ms-sm')} ${tGenerating ? 'Looking Up…' : 'Add Word & Quote to Book'}</button>
          `}
        </div>
        ${tGeneratedWords.length ? `
          <div class="app-eyebrow" style="color:var(--mute)">Words Ready (${tSelectedWordIds.size}/${tGeneratedWords.length} selected)</div>
          <div class="app-list">
            ${tGeneratedWords.map(w => {
              const on = tSelectedWordIds.has(w.id)
              return `
                <div class="gen-word-row">
                  <button class="gen-word-chk ${on ? 'on' : ''}" data-gchk="${w.id}" aria-label="Toggle word">${on ? ms('check', 'ms-xs') : ''}</button>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;align-items:baseline;gap:6px">
                      <span class="serif" style="font-size:17px">${escapeHtml(w.word)}</span>
                      <span class="app-pos">${escapeHtml(w.pos)}</span>
                    </div>
                    <div style="font-size:12.5px;line-height:1.35;margin-top:2px">${escapeHtml(w.def)}</div>
                    <div class="app-pos" style="margin-top:3px">Synonyms: ${escapeHtml((w.synonyms || []).join(', '))}</div>
                    ${w.quote ? `<div class="app-pos" style="margin-top:3px;font-style:italic">"${highlightQuoteWord(w.quote.slice(0, 120), w)}${w.quote.length > 120 ? '…' : ''}"</div>` : ''}
                  </div>
                  <button type="button" class="speak-btn" data-action="edit-word-def" data-id="${escapeHtml(w.id)}" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                </div>
              `
            }).join('')}
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:4px">DUE DATE (OPTIONAL)</div>
            <input class="app-input" id="tDueDateInp" type="date">
          </div>
          <button class="app-btn saved" id="tAssignBookBtn" style="width:100%">${ms('check_circle', 'ms-sm')} Assign to ${syncedTargets.length > 1 ? `${syncedTargets.length} Synced Classes` : escapeHtml(targetCls?.name || 'Class')} (${tSelectedWordIds.size})</button>
        ` : ''}
      ` : `
        <input class="app-input" id="tBookSearchInp" placeholder="Search 70,000+ classics & Open Library books..." value="${escapeHtml(tBookQuery)}">
        <div class="app-eyebrow" style="color:var(--mute)">Public Domain Classics (${displayResults.length})</div>
        <div class="app-list">
          ${displayResults.length ? displayResults.map((b, i) => `
            <button class="book-pick-row" data-bpick="${i}">
              <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
              <div style="flex:1;min-width:0">
                <div class="app-eyebrow">${escapeHtml(b.subject)} · FULL TEXT</div>
                <div class="w" style="font-size:16px;font-weight:600;margin-top:1px">${escapeHtml(b.title)}</div>
                <div class="s" style="font-size:12px;color:var(--mute)">${escapeHtml(b.author || '')}${b.year ? ' · ' + (b.year < 0 ? Math.abs(b.year) + ' BC' : b.year) : ''}</div>
              </div>
            </button>
          `).join('') : `<div class="app-pos">No matching classics found.</div>`}
        </div>
      `}
    `
  } else if (teacherTab === 'admin') {
    const isPlat = Boolean(adminStatus.isPlatformAdmin)
    const admSecs = isPlat ? [
      { id: 'mail', icon: 'mail', label: 'Mail Center', sub: 'Inbox, sent & quick compose' },
      { id: 'reports', icon: 'flag', label: 'Reports', sub: 'Review flagged example sentences' },
      { id: 'districts', icon: 'domain', label: 'District Admins', sub: 'Approve & revoke school admins' },
      { id: 'school', icon: 'account_balance', label: 'School Control', sub: 'Inspect schools & lock joining' },
      { id: 'admins', icon: 'admin_panel_settings', label: 'Approved Admins', sub: 'Platform admin emails' },
      { id: 'dev', icon: 'terminal', label: 'Dev Controls', sub: 'Switch UI, clean tables, purge cache' }
    ] : [
      { id: 'school', icon: 'account_balance', label: 'District Control', sub: adminStatus.districtSchool || 'School overview' }
    ]
    const curSec = (!isPlat && !mobAdm.sec) ? 'school' : mobAdm.sec
    const curMeta = admSecs.find(x => x.id === curSec)

    if (!curSec) {
      bodyHtml = `
        <div class="app-head">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${getSealLogoUrl(192)}" alt="" class="app-brand-seal" style="width:32px;height:32px">
            <div>
              <div class="app-eyebrow">${isPlat ? 'PLATFORM OWNER' : 'DISTRICT ADMIN'}</div>
              <div class="app-brand" style="font-size:25px;line-height:1.1">Admin Console</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="gear-btn" id="tOpenNotifBtn" aria-label="Notifications &amp; Reminders"><span class="ic">${ICONS.bell}</span></button>
            <button class="gear-btn" id="tOpenSettingsBtn" aria-label="Settings"><span class="ic">${ICONS.gear}</span></button>
          </div>
        </div>
        <div class="mob-set-group">
          ${admSecs.map(s => `
            <button type="button" class="mob-set-row" data-mob-admsec="${s.id}">
              <span class="mob-set-ic">${ms(s.icon, 'ms-sm')}</span>
              <span class="mob-set-txt"><b>${s.label}</b><small>${escapeHtml(s.sub)}</small></span>
              <span class="mob-set-chev">${ms('chevron_right', 'ms-sm')}</span>
            </button>
          `).join('')}
        </div>
      `
    } else {
      let secHtml = ''
      if (mobAdm.busy) {
        secHtml = `<div class="app-card"><div class="app-pos" style="padding:18px 0;text-align:center"><span class="search-dots">Loading</span></div></div>`
      } else if (curSec === 'dev') {
        const cr = mobAdm.cleanRes
        const r = cr?.report || {}
        secHtml = `
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('terminal', 'ms-xs')} Role &amp; Plan Preview</div>
            <div class="app-btns" style="margin-top:0">
              <button type="button" class="app-btn p" id="mobAdmRoleBtn">${ms('school', 'ms-xs')} Student UI</button>
              <button type="button" class="app-btn ${state.districtPlan ? 'saved' : ''}" id="mobAdmDistBtn">District: ${state.districtPlan ? 'ON' : 'OFF'}</button>
            </div>
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('database', 'ms-xs')} Clean Data Tables</div>
            <div class="app-pos" style="font-size:12px;line-height:1.4">Purges orphaned classes, dead progress, stale profile items, expired challenges, and empty cache rows.</div>
            <div class="app-btns" style="margin-top:0">
              <button type="button" class="app-btn" id="mobAdmScanDbBtn">${ms('search', 'ms-xs')} Scan</button>
              <button type="button" class="app-btn p" id="mobAdmCleanDbBtn">${ms('delete_sweep', 'ms-xs')} Clean</button>
            </div>
            ${cr ? `
              <div style="padding:10px 12px;border-radius:11px;background:var(--inset);border:1px solid var(--line);font-size:12px">
                <b>${cr.dryRun ? `Found ${cr.total || 0} dead` : `Cleaned ${cr.total || 0} dead`}</b> · Classes ${r.orphanClasses || 0}, Progress ${r.orphanWordProgress || 0}, Profiles ${r.staleProfileItems || 0}, Challenges ${r.expiredChallenges || 0}
              </div>
            ` : ''}
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow set-label">${ms('cleaning_services', 'ms-xs')} Cache &amp; Reload</div>
            <button type="button" class="app-btn" id="mobAdmPurgeBtn">${ms('refresh', 'ms-xs')} Purge Cache &amp; Reload</button>
          </div>
        `
      } else if (curSec === 'mail') {
        const md = mobAdm.mail || { received: [], logs: [], resendRecent: [] }
        const list = mobAdm.mailFolder === 'inbox'
          ? (md.received || []).map(m => ({ id: m.id, who: m.from || 'Unknown', subj: m.subject || '(No subject)' }))
          : (md.logs || []).map(m => ({ id: m.id, who: m.to_email || '', subj: m.subject || '(No subject)' }))
        secHtml = `
          <div class="app-btns" style="margin-top:0">
            <button type="button" class="app-btn ${mobAdm.mailFolder === 'inbox' ? 'p' : ''}" data-mob-mfold="inbox">Inbox (${(md.received || []).length})</button>
            <button type="button" class="app-btn ${mobAdm.mailFolder === 'sent' ? 'p' : ''}" data-mob-mfold="sent">Sent (${(md.logs || []).length})</button>
            <a class="app-btn" href="/admin" style="text-decoration:none">${ms('open_in_new', 'ms-xs')} Full</a>
          </div>
          ${list.length ? `
            <div class="app-list">
              ${list.slice(0, 20).map(m => `
                <div class="app-item" style="cursor:default;flex-direction:column;align-items:flex-start;gap:3px">
                  <div class="w" style="font-size:14.5px">${escapeHtml(m.subj)}</div>
                  <div class="s" style="font-size:12px">${escapeHtml(m.who)}</div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-card"><div class="app-pos">No messages in ${mobAdm.mailFolder}.</div></div>`}
        `
      } else if (curSec === 'reports') {
        const reps = mobAdm.reports || []
        secHtml = reps.length ? `
          <div class="app-list">
            ${reps.map(r => `
              <div class="app-card" style="display:flex;flex-direction:column;gap:8px;padding:13px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div class="serif" style="font-size:17px">${escapeHtml(r.word)}</div>
                  <span class="app-pill" style="font-size:10.5px">${escapeHtml(r.status || 'open')}</span>
                </div>
                <div class="app-pos" style="font-style:italic">"${escapeHtml(r.example_text || '')}"</div>
                ${r.status === 'open' ? `
                  <div class="app-btns" style="margin-top:0">
                    <button type="button" class="app-btn" data-mob-repact="dismissed" data-mob-repid="${escapeHtml(r.id)}">Dismiss</button>
                    <button type="button" class="app-btn p" data-mob-repact="clear_cache" data-mob-repid="${escapeHtml(r.id)}">Remove</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : `<div class="app-card"><div class="app-pos">No reported examples right now.</div></div>`
      } else if (curSec === 'districts') {
        const dList = mobAdm.districts || []
        secHtml = `
          <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow">Approved District Admins (${dList.length})</div>
            ${dList.length ? dList.map(d => `
              <div class="about-row">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${escapeHtml(d.school_name || d.email)}</b><br><small>${escapeHtml(d.email)}</small></span>
                ${d.active ? `<button type="button" class="chip-btn" data-mob-revda="${escapeHtml(d.id)}" style="color:var(--red)">Revoke</button>` : `<span class="app-pos">Revoked</span>`}
              </div>
            `).join('') : `<div class="app-pos">No district admins yet.</div>`}
            <a class="app-btn" href="/admin" style="text-decoration:none;margin-top:4px">${ms('open_in_new', 'ms-xs')} Provision in Full Admin</a>
          </div>
        `
      } else if (curSec === 'admins') {
        const aList = mobAdm.admins || []
        secHtml = `
          <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow">Approved Platform Admins (${aList.length})</div>
            <div style="display:flex;gap:8px">
              <input class="app-input" id="mobAdmNewEmail" placeholder="admin@email.com">
              <button type="button" class="app-btn p" id="mobAdmAddBtn" style="flex:none;padding:0 14px">Add</button>
            </div>
            ${aList.map(a => `
              <div class="about-row">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${escapeHtml(a.email)}</span>
                <button type="button" class="chip-btn" data-mob-rmadm="${escapeHtml(a.email)}" style="color:var(--red)">Remove</button>
              </div>
            `).join('')}
          </div>
        `
      } else if (curSec === 'school') {
        const ov = mobAdm.school
        secHtml = `
          ${isPlat ? `
            <div style="display:flex;gap:8px">
              <input class="app-input" id="mobAdmSchInp" placeholder="School name..." value="${escapeHtml(mobAdm.schoolQ || ov?.school || '')}">
              <button type="button" class="app-btn p" id="mobAdmSchLoad" style="flex:none;padding:0 14px">Load</button>
            </div>
          ` : ''}
          <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div class="app-eyebrow">${escapeHtml(ov?.school || 'School Overview')}</div>
              <span class="app-pill" style="font-size:10.5px">COPPA / FERPA Safe</span>
            </div>
            <div class="app-pos">${ov?.classes?.length || 0} Classes · ${ov?.teachersCount || 0} Teachers · ${ov?.studentsCount || 0} Students · ${ov?.totalWords || 0} Words · ${ov?.avgMasteryPct || 0}% Mastery</div>
            <a class="app-btn p" href="/school-admin" style="text-decoration:none;margin-top:2px">${ms('account_balance', 'ms-xs')} Open Full School Admin UI</a>
            ${(ov?.classes || []).map(c => `
              <div class="about-row">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis"><b>${escapeHtml(c.name)}</b> <small class="mono">${escapeHtml(c.join_code || '')}</small><br><small>${escapeHtml(c.teacherName || 'Teacher')} · ${c.studentsCount || 0} students</small></span>
                <button type="button" class="chip-btn" data-mob-admlock="${escapeHtml(c.id)}" data-mob-admnext="${c.join_locked ? '0' : '1'}">${c.join_locked ? 'Unlock' : 'Lock'}</button>
              </div>
            `).join('')}
          </div>
        `
      }
      bodyHtml = `
        <div class="app-head">
          ${isPlat ? `<button type="button" class="detail-back" id="mobAdmBackBtn" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>Admin</button>` : `<span style="width:40px"></span>`}
          <div class="app-brand" style="font-size:20px">${escapeHtml(curMeta?.label || 'Admin')}</div>
          <button type="button" class="gear-btn" id="mobAdmRefBtn" aria-label="Refresh">${ms('refresh', 'ms-sm')}</button>
        </div>
        ${secHtml}
      `
    }
  } else {
    bodyHtml = `
      <div class="app-head">
        <div>
          <div class="app-eyebrow">ASSIGNED VOCABULARY</div>
          <div class="app-brand" style="font-size:26px">Words</div>
        </div>
      </div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:9px">
        <div class="app-eyebrow set-label">${ms('add_circle', 'ms-xs')} Add Custom Word</div>
        <select class="app-select" id="tWordClassSel">
          ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
        </select>
        ${syncedPeers.length ? `<div class="app-pos set-label" style="color:var(--red)">${ms('sync', 'ms-xs')} Mirrors to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}
        <input class="app-input" id="tWordInp" placeholder="Word (auto-fills definition if left blank)">
        <input class="app-input" id="tDefInp" placeholder="Definition (optional)">
        <input class="app-input" id="tSynInp" placeholder="Simpler synonyms (optional)">
        <button class="app-btn saved" id="tAddWordBtn" style="width:100%">${ms('add_circle', 'ms-sm')} Add to ${syncedTargets.length > 1 ? `${syncedTargets.length} Synced Classes` : escapeHtml(targetCls?.name || 'Class')}</button>
      </div>
      <div class="app-eyebrow" style="color:var(--mute)">Custom Words (${state.customWords.length})</div>
      ${state.customWords.length ? `
        <div class="app-list" id="tCustomWordsList">
          ${state.customWords.map(w => `
            <div class="swipe-del-wrap" data-swipe-id="${w.id}">
              <div class="swipe-del-bg" data-del-btn="${w.id}">Delete</div>
              <div class="app-item swipe-del-fg" style="cursor:default">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(w.word)}</div>
                  <div class="s">${escapeHtml(w.source || 'Class')} · ${escapeHtml((w.synonyms || []).slice(0, 2).join(', '))}</div>
                </div>
                <button type="button" class="speak-btn" data-action="edit-word-def" data-id="${escapeHtml(w.id)}" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="app-pos">No custom words added yet.</div>`}
    `
  }

  const hasAdminTab = Boolean(adminStatus.isPlatformAdmin || adminStatus.isDistrictAdmin)
  const T_TABS = hasAdminTab ? ['classes', 'add', 'books', 'admin'] : ['classes', 'add', 'books', 'words']
  const tDockIdx = Math.max(0, T_TABS.indexOf(teacherTab))
  shell.innerHTML = `
    <div class="teacher-body" id="teacherBody">${ptrMarkup()}${bodyHtml}</div>
    <nav class="teacher-dock" id="teacherDock" aria-label="Teacher Navigation">
      <div class="dock-pill" id="teacherDockPill" aria-hidden="true" style="transform:translateX(${tDockIdx * 100}%)"></div>
      <button class="t-dock-btn ${teacherTab === 'classes' ? 'on' : ''}" data-ttab="classes" data-tidx="0">${ms('groups', 'ms-sm')}<span>Classes</span></button>
      <button class="t-dock-btn ${teacherTab === 'add' ? 'on' : ''}" data-ttab="add" data-tidx="1">${ms('add_circle', 'ms-sm')}<span>Create</span></button>
      <button class="t-dock-btn ${teacherTab === 'books' ? 'on' : ''}" data-ttab="books" data-tidx="2">${ms('menu_book', 'ms-sm')}<span>Library</span></button>
      ${hasAdminTab
        ? `<button class="t-dock-btn ${teacherTab === 'admin' ? 'on' : ''}" data-ttab="admin" data-tidx="3">${ms('admin_panel_settings', 'ms-sm')}<span>Admin</span></button>`
        : `<button class="t-dock-btn ${teacherTab === 'words' ? 'on' : ''}" data-ttab="words" data-tidx="3">${ms('spellcheck', 'ms-sm')}<span>Words</span></button>`}
    </nav>
  `

  const tNotifBtn = shell.querySelector('#tOpenNotifBtn')
  if (tNotifBtn) tNotifBtn.onclick = () => openRemindersModal()
  const tSetBtn = shell.querySelector('#tOpenSettingsBtn')
  if (tSetBtn) tSetBtn.onclick = openSettingsSheet

  const tBodyEl = shell.querySelector('#teacherBody')
  attachPullToRefresh(tBodyEl, async () => {
    if (DB?.getUser?.()) {
      const remote = await DB.pullUserState?.()
      if (remote && remote.profile) {
        state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      }
    }
    if (openTeacherClassId) await refreshTeacherRosters(openTeacherClassId)
    else await refreshTeacherRosters()
    saveState()
    renderTeacherShell()
    showToast('Classes refreshed')
  })

  // Draggable Liquid Glass Pill Slider for Teacher Dock (matches Student Dock!)
  const tDock = shell.querySelector('#teacherDock')
  const tPill = shell.querySelector('#teacherDockPill')
  if (tDock && tPill) {
    let tdActive = false
    let tdTargetIdx = tDockIdx
    const updateTeacherDockDrag = clientX => {
      const rect = tDock.getBoundingClientRect()
      const innerW = rect.width - 10
      const slotW = innerW / 4
      const relX = Math.max(0, Math.min(innerW - slotW, clientX - rect.left - 5 - slotW / 2))
      const frac = relX / slotW
      tPill.style.transform = `translateX(${frac * 100}%) scale(1.12, 1.14)`
      tdTargetIdx = Math.max(0, Math.min(3, Math.round(frac)))
      tDock.querySelectorAll('.t-dock-btn').forEach((b, i) => b.classList.toggle('on', i === tdTargetIdx))
    }
    tDock.addEventListener('pointerdown', e => {
      tdActive = true
      tdTargetIdx = tDockIdx
      tDock.setPointerCapture?.(e.pointerId)
      tPill.classList.add('dragging')
      updateTeacherDockDrag(e.clientX)
    })
    tDock.addEventListener('pointermove', e => {
      if (!tdActive) return
      updateTeacherDockDrag(e.clientX)
    })
    const finishTeacherDock = () => {
      if (!tdActive) return
      tdActive = false
      tPill.classList.remove('dragging')
      tPill.style.transform = `translateX(${tdTargetIdx * 100}%)`
      const nextTab = T_TABS[tdTargetIdx] || 'classes'
      if (nextTab !== teacherTab) {
        teacherTab = nextTab
        if (nextTab === 'admin') mobAdm.sec = ''
        renderTeacherShell()
      }
    }
    tDock.addEventListener('pointerup', finishTeacherDock)
    tDock.addEventListener('pointercancel', finishTeacherDock)
    tDock.querySelectorAll('[data-ttab]').forEach(btn => {
      btn.onclick = () => {
        const nextTab = btn.dataset.ttab
        if (nextTab && nextTab !== teacherTab) {
          teacherTab = nextTab
          if (nextTab === 'admin') mobAdm.sec = ''
          renderTeacherShell()
        }
      }
    })
  }
  shell.querySelectorAll('[data-mob-admsec]').forEach(btn => {
    btn.onclick = () => loadMobAdminSection(btn.dataset.mobAdmsec)
  })
  const mobAdmBack = shell.querySelector('#mobAdmBackBtn')
  if (mobAdmBack) mobAdmBack.onclick = () => { mobAdm.sec = ''; renderTeacherShell() }
  const mobAdmRef = shell.querySelector('#mobAdmRefBtn')
  if (mobAdmRef) mobAdmRef.onclick = () => loadMobAdminSection(mobAdm.sec || 'school')
  const mobAdmRole = shell.querySelector('#mobAdmRoleBtn')
  if (mobAdmRole) mobAdmRole.onclick = () => switchRoleWithReload('student')
  const mobAdmDist = shell.querySelector('#mobAdmDistBtn')
  if (mobAdmDist) mobAdmDist.onclick = () => {
    state.districtPlan = !state.districtPlan
    saveState()
    if (DB?.getUser?.()) DB.pushUserState(state).catch(() => {})
    renderTeacherShell()
    showToast(`District Plan: ${state.districtPlan ? 'ON' : 'OFF'}`)
  }
  const runMobDbClean = async dryRun => {
    const res = await DB?.callAdminConsole?.({ action: 'clean-data-tables', dryRun })
    if (res?.error) return showToast(res.error)
    mobAdm.cleanRes = res
    renderTeacherShell()
    showToast(dryRun ? `Found ${res.total || 0} dead records` : `Cleaned ${res.total || 0} dead records`)
  }
  const mobScanDb = shell.querySelector('#mobAdmScanDbBtn')
  if (mobScanDb) mobScanDb.onclick = () => runMobDbClean(true)
  const mobCleanDb = shell.querySelector('#mobAdmCleanDbBtn')
  if (mobCleanDb) mobCleanDb.onclick = () => runMobDbClean(false)
  const mobPurge = shell.querySelector('#mobAdmPurgeBtn')
  if (mobPurge) mobPurge.onclick = async () => {
    if ('caches' in window) {
      const ks = await caches.keys()
      await Promise.all(ks.map(k => caches.delete(k)))
    }
    window.location.replace(`/?v=${Date.now()}`)
  }
  shell.querySelectorAll('[data-mob-mfold]').forEach(btn => {
    btn.onclick = () => { mobAdm.mailFolder = btn.dataset.mobMfold; renderTeacherShell() }
  })
  shell.querySelectorAll('[data-mob-repact]').forEach(btn => {
    btn.onclick = async () => {
      const res = await DB?.callAdminConsole?.({ action: 'resolve-example-report', id: btn.dataset.mobRepid, resolution: btn.dataset.mobRepact })
      if (res?.error) return showToast(res.error)
      showToast('Updated report')
      loadMobAdminSection('reports')
    }
  })
  shell.querySelectorAll('[data-mob-revda]').forEach(btn => {
    btn.onclick = async () => {
      const res = await DB?.callAdminConsole?.({ action: 'revoke-district-admin', id: btn.dataset.mobRevda })
      if (res?.error) return showToast(res.error)
      showToast('Revoked')
      loadMobAdminSection('districts')
    }
  })
  const mobAdmAdd = shell.querySelector('#mobAdmAddBtn')
  if (mobAdmAdd) mobAdmAdd.onclick = async () => {
    const em = (shell.querySelector('#mobAdmNewEmail')?.value || '').trim()
    if (!em) return
    const res = await DB?.callAdminConsole?.({ action: 'add-admin', email: em })
    if (res?.error) return showToast(res.error)
    showToast('Added admin')
    loadMobAdminSection('admins')
  }
  shell.querySelectorAll('[data-mob-rmadm]').forEach(btn => {
    btn.onclick = async () => {
      const res = await DB?.callAdminConsole?.({ action: 'remove-admin', email: btn.dataset.mobRmadm })
      if (res?.error) return showToast(res.error)
      showToast('Removed admin')
      loadMobAdminSection('admins')
    }
  })
  const mobSchLoad = shell.querySelector('#mobAdmSchLoad')
  if (mobSchLoad) mobSchLoad.onclick = () => {
    mobAdm.schoolQ = (shell.querySelector('#mobAdmSchInp')?.value || '').trim()
    loadMobAdminSection('school')
  }
  shell.querySelectorAll('[data-mob-admlock]').forEach(btn => {
    btn.onclick = async () => {
      const res = await DB?.callAdminConsole?.({ action: 'district-toggle-lock', classId: btn.dataset.mobAdmlock, locked: btn.dataset.mobAdmnext === '1' })
      if (res?.error) return showToast(res.error)
      loadMobAdminSection('school')
    }
  })
  const openMobAddClassWordModal = (defaultClsId = '') => {
    const tList = getTeacherClasses()
    if (!tList.length) return showToast('Create a class first')
    const initClsId = defaultClsId || openTeacherClassId || tTargetClassId || tList[0].id
    const sheet = document.getElementById('sheet')
    const bd = document.getElementById('sheetBackdrop')
    const content = document.getElementById('sheetContent')
    if (!sheet || !bd || !content) return
    sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
    bd.classList.remove('fullscreen-mode')
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">ADD CLASS WORD</div>
          <div class="serif" style="font-size:23px;line-height:1.15">Add Word</div>
        </div>
        <button type="button" class="sheet-icon-btn" id="mobCwClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      ${!defaultClsId ? `
        <select class="app-select" id="mobCwCls">
          ${tList.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === initClsId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
      ` : ''}
      <input class="app-input" id="mobCwWord" placeholder="Word (e.g. Pragmatic)">
      <select class="app-select" id="mobCwPos">
        <option value="">Part of speech (auto-detect)</option>
        <option value="n.">Noun (n.)</option>
        <option value="v.">Verb (v.)</option>
        <option value="adj.">Adjective (adj.)</option>
        <option value="adv.">Adverb (adv.)</option>
        <option value="phrase">Phrase / Idiom</option>
        <option value="other">Other...</option>
      </select>
      <input class="app-input" id="mobCwPosOther" placeholder="Custom part of speech" style="display:none">
      <textarea class="app-textarea" id="mobCwDef" style="min-height:64px" placeholder="Definition (auto-fills if blank)..."></textarea>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="app-pos" style="font-size:11.5px">EXAMPLE (OPTIONAL)</span>
        <button type="button" class="chip-btn" id="mobCwGenEx" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate Example</button>
      </div>
      <textarea class="app-textarea" id="mobCwQuote" style="min-height:56px" placeholder="Example sentence..."></textarea>
      <div class="app-btns" style="margin-top:2px">
        <button type="button" class="app-btn" id="mobCwCancel">Cancel</button>
        <button type="button" class="app-btn p" id="mobCwSave">${ms('add_circle', 'ms-sm')} Add Word</button>
      </div>
    `
    sheet.style.transform = ''
    bd.classList.add('open')
    content.querySelector('#mobCwClose').onclick = closeSheet
    content.querySelector('#mobCwCancel').onclick = closeSheet
    const pSel = content.querySelector('#mobCwPos')
    const pOth = content.querySelector('#mobCwPosOther')
    pSel.onchange = () => { pOth.style.display = pSel.value === 'other' ? '' : 'none'; if (pSel.value === 'other') pOth.focus() }
    const genB = content.querySelector('#mobCwGenEx')
    genB.onclick = async () => {
      const wTxt = (content.querySelector('#mobCwWord')?.value || '').trim()
      const dTxt = (content.querySelector('#mobCwDef')?.value || '').trim()
      if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
      genB.disabled = true; genB.textContent = 'Loading...'
      const res = await DB?.generateWordExamples?.([{ word: wTxt, def: dTxt, pos: pSel.value === 'other' ? pOth.value.trim() : pSel.value }])
      genB.disabled = false; genB.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
      const arr = res?.ok ? (res.results[DB.makeExampleKey(wTxt, dTxt)] || []) : []
      if (!arr.length) return showToast(res?.error || 'Could not generate example')
      content.querySelector('#mobCwQuote').value = arr[0]
    }
    const saveB = content.querySelector('#mobCwSave')
    saveB.onclick = async () => {
      const cid = defaultClsId || content.querySelector('#mobCwCls')?.value || initClsId
      const cls = getTeacherClasses().find(c => c.id === cid)
      const word = (content.querySelector('#mobCwWord')?.value || '').trim()
      let def = (content.querySelector('#mobCwDef')?.value || '').trim()
      let pos = pSel.value === 'other' ? pOth.value.trim() : pSel.value
      const quote = (content.querySelector('#mobCwQuote')?.value || '').trim()
      if (!cls || !word) return showToast('Enter a word first')
      saveB.disabled = true
      let synonyms = []
      if (!def || !pos) {
        const info = await BOOKS.lookupWordDetails(word)
        if (!def) def = info.def
        synonyms = info.synonyms
        if (!pos) pos = info.pos || 'word'
      }
      const targets = getSyncedClasses(cls.id)
      const syncKey = targets.length > 1 ? ('wsync-' + Date.now()) : ''
      const added = targets.map((c, idx) => ({
        id: `custom-${Date.now()}-${idx}`, classId: c.id, syncKey,
        word: word[0].toUpperCase() + word.slice(1), pos, def, synonyms,
        source: c.name, loc: 'Class Word', chapter: 'Custom', quote, schedule: 'NOW', track: 'ela'
      }))
      state.customWords = [...added, ...state.customWords]
      state.schoolConnected = true
      closeSheet(); saveState(); syncPublishedTeacherClasses(targets); renderAll(); generateWordAudio(word)
      showToast(`Added ${word} to ${cls.name}`)
    }
    setTimeout(() => content.querySelector('#mobCwWord')?.focus(), 50)
  }
  const tCreateHubWord = shell.querySelector('#tCreateHubWord')
  if (tCreateHubWord) tCreateHubWord.onclick = () => openMobAddClassWordModal('')
  const tCreateHubSet = shell.querySelector('#tCreateHubSet')
  if (tCreateHubSet) tCreateHubSet.onclick = () => openCreateSetModal(tTargetClassId || openTeacherClassId || '')
  const tOpenClsAddWord = shell.querySelector('#tOpenClsAddWord')
  if (tOpenClsAddWord) tOpenClsAddWord.onclick = () => openMobAddClassWordModal(openTeacherClassId || '')
  shell.querySelectorAll('[data-mob-delclsword]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const wid = btn.dataset.mobDelclsword
      if (!wid) return
      const cw = (state.customWords || []).find(w => w.id === wid)
      state.customWords = cw?.syncKey
        ? (state.customWords || []).filter(w => w.syncKey !== cw.syncKey)
        : (state.customWords || []).filter(w => w.id !== wid)
      for (const b of (state.assignedBooks || [])) {
        if (Array.isArray(b.words)) b.words = b.words.filter(w => w && w.id !== wid)
      }
      for (const s of (state.customSets || [])) {
        if (Array.isArray(s.words)) s.words = s.words.filter(w => w && w.id !== wid)
      }
      saveState()
      syncPublishedTeacherClasses(getTeacherClasses())
      renderAll()
      showToast('Deleted word')
    }
  })
  const emptyAdd = shell.querySelector('#tEmptyAddBtn')
  if (emptyAdd) emptyAdd.onclick = () => { teacherTab = 'add'; renderTeacherShell() }

  // Classes tab handlers
  const addWizBtn = shell.querySelector('#tOpenAddClassWiz')
  if (addWizBtn) addWizBtn.onclick = openAddClassWizard
  const tGcBtn = shell.querySelector('#tGcImportBtn')
  if (tGcBtn) tGcBtn.onclick = openGoogleClassroomImportModal
  shell.querySelectorAll('[data-open-tcls]').forEach(row => {
    row.onclick = e => {
      if (e.target.closest('button') || e.target.closest('.cls-dots-wrap') || Date.now() < suppressClickUntil) return
      openTeacherClassId = row.dataset.openTcls
      mobTeacherClsTab = 'sets'
      renderTeacherShell()
      refreshTeacherRosters(openTeacherClassId)
    }
  })
  shell.querySelectorAll('[data-tcls-tab]').forEach(btn => {
    btn.onclick = () => { mobTeacherClsTab = btn.dataset.tclsTab; renderTeacherShell() }
  })
  const tOpenClsSet = shell.querySelector('#tOpenClsCreateSet')
  if (tOpenClsSet) tOpenClsSet.onclick = () => openCreateSetModal(openTeacherClassId || '')
  shell.querySelectorAll('[data-tcls-menu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = shell.querySelector(`[data-tcls-menu="${btn.dataset.tclsMenuBtn}"]`)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  shell.querySelectorAll('[data-t-copyinv]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const c = getTeacherClasses().find(x => x.id === btn.dataset.tCopyinv)
      if (c) copyClassInviteLink(c)
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
    }
  })
  shell.querySelectorAll('[data-t-regencode]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      regenerateClassCode(btn.dataset.tRegencode)
    }
  })
  shell.querySelectorAll('[data-t-editcls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      openEditClassModal(btn.dataset.tEditcls)
    }
  })
  shell.querySelectorAll('[data-t-delcls]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))
      const id = btn.dataset.tDelcls
      if (openTeacherClassId === id) openTeacherClassId = null
      deleteTeacherClassById(id)
    }
  })
  shell.querySelectorAll('.cls-dots-menu button').forEach(b => b.addEventListener('click', () => shell.querySelectorAll('.cls-dots-menu.open').forEach(x => x.classList.remove('open'))))
  const tBackCls = shell.querySelector('#tBackClassesBtn')
  if (tBackCls) tBackCls.onclick = () => { openTeacherClassId = null; renderTeacherShell() }
  const tCopyInv = shell.querySelector('#tCopyInviteBtn')
  if (tCopyInv) tCopyInv.onclick = () => {
    const cls = getTeacherClasses().find(c => c.id === openTeacherClassId)
    if (cls) copyClassInviteLink(cls)
  }
  const tMobAddBk = shell.querySelector('#tOpenClsAddBook')
  if (tMobAddBk) tMobAddBk.onclick = () => {
    if (openTeacherClassId) tTargetClassId = openTeacherClassId
    teacherTab = 'add'
    renderTeacherShell()
  }
  const tMobResync = shell.querySelector('#tMobileGcResync')
  if (tMobResync) tMobResync.onclick = () => resyncGoogleClassroomRoster(openTeacherClassId)
  const tMobLock = shell.querySelector('#tMobToggleLockBtn')
  if (tMobLock && openTeacherClassId) tMobLock.onclick = () => toggleClassJoinLock(openTeacherClassId)
  const tMobPass = shell.querySelector('#tMobileGcPassback')
  if (tMobPass) tMobPass.onclick = () => passbackClassGradesToGoogleClassroom(openTeacherClassId)
  const tMobAddStu = shell.querySelector('#tMobAddStuBtn')
  if (tMobAddStu) tMobAddStu.onclick = () => {
    const email = (shell.querySelector('#tMobAddStuEmail')?.value || '').trim()
    if (addStudentToClassByEmail(openTeacherClassId, email)) renderTeacherShell()
  }
  shell.querySelectorAll('[data-mob-rmstu]').forEach(btn => {
    btn.onclick = () => { removeStudentFromClass(openTeacherClassId, btn.dataset.mobRmstu); renderTeacherShell() }
  })
  shell.querySelectorAll('[data-open-sync]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); openClassSyncSheet(btn.dataset.openSync) }
  })

  attachSwipeToDelete(shell.querySelector('#tClassesList'), id => {
    deleteTeacherClassById(id)
    renderTeacherShell()
  })

  const expCsvBtn = shell.querySelector('#tExportCsvBtn')
  if (expCsvBtn) expCsvBtn.onclick = () => exportMasteryCsv(tMasteryRows, 'vocabulum-class-mastery')
  const refMast = shell.querySelector('#tRefreshMasteryBtn')
  if (refMast) refMast.onclick = refreshTeacherMastery

  // Books tab filter + synced delete
  const filterSel = shell.querySelector('#tFilterClassSel')
  if (filterSel) filterSel.onchange = e => { tFilterClassId = e.target.value; renderTeacherShell() }
  const mobCreateSet = shell.querySelector('#tMobCreateSetBtn')
  if (mobCreateSet) mobCreateSet.onclick = () => openCreateSetModal(tFilterClassId !== 'all' ? tFilterClassId : '')
  shell.querySelectorAll('[data-mob-editset]').forEach(btn => {
    btn.onclick = () => openCreateSetModal('', btn.dataset.mobEditset)
  })
  shell.querySelectorAll('[data-mob-delset]').forEach(btn => {
    btn.onclick = () => deleteCustomSet(btn.dataset.mobDelset)
  })

  attachSwipeToDelete(shell.querySelector('#tAssignedBooksList'), id => {
    const target = getAssignedBooks().find(b => b.id === id)
    if (target?.syncKey) {
      const before = getAssignedBooks().length
      state.assignedBooks = getAssignedBooks().filter(b => b.syncKey !== target.syncKey)
      const diff = before - state.assignedBooks.length
      showToast(diff > 1 ? `Removed from ${diff} synced classes` : 'Removed book')
    } else {
      state.assignedBooks = getAssignedBooks().filter(b => b.id !== id)
      showToast('Removed book')
    }
    if (!state.assignedBooks.some(b => b.id === state.activeBookId)) {
      state.activeBookId = state.assignedBooks[0]?.id || ''
    }
    saveState()
    renderAll()
  })

  // Add Book tab handlers (instant live search, 0ms!)
  const bsInp = shell.querySelector('#tBookSearchInp')
  if (bsInp) {
    bsInp.oninput = e => {
      tBookQuery = e.target.value
      clearTimeout(tExtTimer)
      const q = tBookQuery.trim()
      if (q.length < 2) {
        tExtBooks = []
      } else {
        tExtTimer = setTimeout(async () => {
          const hits = await BOOKS.searchExternalBooks(q)
          if (tBookQuery.trim() !== q) return
          tExtBooks = hits
          renderTeacherShell()
          const ni = document.getElementById('tBookSearchInp')
          if (ni) { ni.focus(); ni.selectionStart = ni.selectionEnd = ni.value.length }
        }, 360)
      }
      renderTeacherShell()
      const n = document.getElementById('tBookSearchInp')
      if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
    }
  }

  const loadChapterData = chIdx => {
    const ch = tBookChapters[chIdx]
    tBookParagraphs = ch ? BOOKS.splitChapterParagraphs(ch.text) : []
    tReaderRecSet = ch ? BOOKS.getRecommendedWordSet(ch.text, 32) : new Set()
    tReaderPicked = new Set()
  }

  shell.querySelectorAll('[data-bpick]').forEach(btn => {
    btn.onclick = async () => {
      const picked = displayResults[Number(btn.dataset.bpick)]
      if (!picked) return
      tSelectedBook = picked
      tGeneratedWords = []
      tSelectedWordIds = new Set()
      tSelectedChapterIdx = 0
      tSelectedParaIdx = -1
      tBookMode = 'paragraphs'
      tBookChapters = await BOOKS.loadBookChapters(picked.id)
      loadChapterData(0)
      renderTeacherShell()
    }
  })

  const backSearch = shell.querySelector('#tBackSearchBtn')
  if (backSearch) backSearch.onclick = () => { tSelectedBook = null; tGeneratedWords = []; tReaderPicked = new Set(); renderTeacherShell() }

  const targetSel = shell.querySelector('#tTargetClassSel')
  if (targetSel) targetSel.onchange = e => { tTargetClassId = e.target.value; renderTeacherShell() }

  shell.querySelectorAll('[data-tbmode]').forEach(btn => {
    btn.onclick = () => { tBookMode = btn.dataset.tbmode; renderTeacherShell() }
  })

  const chSel = shell.querySelector('#tChapterSel')
  if (chSel) chSel.onchange = e => {
    tSelectedChapterIdx = Number(e.target.value)
    tSelectedParaIdx = -1
    loadChapterData(tSelectedChapterIdx)
    renderTeacherShell()
  }
  const paraSel = shell.querySelector('#tParaSel')
  if (paraSel) paraSel.onchange = e => { tSelectedParaIdx = Number(e.target.value) }

  // Interactive Chapter Reader: tap ANY word to toggle selection without losing scroll position!
  const readerEl = shell.querySelector('#tChapterReader')
  if (readerEl) {
    readerEl.onclick = e => {
      const tok = e.target.closest('[data-rword]')
      if (!tok) return
      const w = tok.dataset.rword
      if (tReaderPicked.has(w)) tReaderPicked.delete(w)
      else tReaderPicked.add(w)
      const isPicked = tReaderPicked.has(w)
      // Update all instances of this word in the reader in-place (zero scroll jump!)
      readerEl.querySelectorAll(`[data-rword="${w}"]`).forEach(sp => {
        sp.classList.toggle('rw-picked', isPicked)
      })
      const useBtn = shell.querySelector('#tUseReaderWordsBtn')
      if (useBtn) {
        useBtn.disabled = tReaderPicked.size === 0
        useBtn.innerHTML = `${ms('auto_awesome', 'ms-sm')} Use Tapped Words (${tReaderPicked.size})`
      }
      const clrBtn = shell.querySelector('#tClearPickedBtn')
      if (clrBtn) clrBtn.textContent = `Clear (${tReaderPicked.size})`
    }
  }
  const clrPicked = shell.querySelector('#tClearPickedBtn')
  if (clrPicked) clrPicked.onclick = () => { tReaderPicked = new Set(); renderTeacherShell() }

  const useReaderBtn = shell.querySelector('#tUseReaderWordsBtn')
  if (useReaderBtn) useReaderBtn.onclick = async () => {
    const ch = tBookChapters[tSelectedChapterIdx]
    if (!ch || !tReaderPicked.size) return
    tGenerating = true
    renderTeacherShell()
    const pickedEntries = [...tReaderPicked].map(w => ({
      word: w,
      quote: BOOKS.findSentenceForWord(ch.text, w)
    }))
    tGeneratedWords = await BOOKS.enrichPickedWords(pickedEntries, {
      bookTitle: tSelectedBook.title,
      chapterLabel: ch.label
    })
    tSelectedWordIds = new Set(tGeneratedWords.map(w => w.id))
    tGenerating = false
    renderTeacherShell()
  }

  const genBtn = shell.querySelector('#tGenVocabBtn')
  if (genBtn) genBtn.onclick = async () => {
    const ch = tBookChapters[tSelectedChapterIdx]
    if (!ch) return
    const para = tSelectedParaIdx >= 0 ? tBookParagraphs[tSelectedParaIdx] : null
    const srcText = para ? para.text : ch.text
    const locLabel = para ? `${ch.label} · ¶ ${para.index}` : ch.label
    tGenerating = true
    renderTeacherShell()
    tGeneratedWords = await BOOKS.generateVocabFromText(srcText, {
      bookTitle: tSelectedBook.title,
      chapterLabel: locLabel,
      limit: 6
    })
    tSelectedWordIds = new Set(tGeneratedWords.map(w => w.id))
    tGenerating = false
    renderTeacherShell()
  }

  const freeAddBtn = shell.querySelector('#tFreeAddWordBtn')
  if (freeAddBtn) freeAddBtn.onclick = async () => {
    const raw = (shell.querySelector('#tFreeWordInp')?.value || '').trim()
    if (!raw) { showToast('Enter a word first'); return }
    const chTxt = (shell.querySelector('#tFreeChInp')?.value || 'Ch. 1').trim()
    const qTxt = (shell.querySelector('#tFreeQuoteInp')?.value || '').trim()
    tGenerating = true
    renderTeacherShell()
    const info = await BOOKS.lookupWordDetails(raw)
    const wObj = {
      id: 'bk-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms,
      source: tSelectedBook.title, loc: chTxt, chapter: chTxt, quote: qTxt, schedule: 'NEXT', track: 'ela'
    }
    tGeneratedWords = [wObj, ...tGeneratedWords]
    tSelectedWordIds.add(wObj.id)
    tGenerating = false
    renderTeacherShell()
  }

  const quickWordBtn = shell.querySelector('#tQuickAddWordBtn')
  if (quickWordBtn) quickWordBtn.onclick = async () => {
    const raw = (shell.querySelector('#tQuickWordInp')?.value || '').trim()
    if (!raw) { showToast('Type a word first'); return }
    const chTxt = (shell.querySelector('#tManualChInp')?.value || 'Ch. 1').trim()
    const pTxt = (shell.querySelector('#tManualParaInp')?.value || '').trim()
    const locLabel = [chTxt, pTxt].filter(Boolean).join(' · ')
    tGenerating = true
    renderTeacherShell()
    const info = await BOOKS.lookupWordDetails(raw)
    const wObj = {
      id: 'bk-' + Date.now() + '-' + raw.toLowerCase().replace(/[^a-z0-9]/g, ''),
      word: raw[0].toUpperCase() + raw.slice(1),
      pos: info.pos, pron: info.pron, def: info.def, synonyms: info.synonyms,
      source: tSelectedBook.title, loc: locLabel, chapter: chTxt, quote: '', schedule: 'NEXT', track: 'ela'
    }
    tGeneratedWords = [wObj, ...tGeneratedWords]
    tSelectedWordIds.add(wObj.id)
    tGenerating = false
    renderTeacherShell()
  }

  const genPassBtn = shell.querySelector('#tGenPassageBtn')
  if (genPassBtn) genPassBtn.onclick = async () => {
    const txt = (shell.querySelector('#tPassageInp')?.value || '').trim()
    if (txt.length < 20) { showToast('Paste a paragraph first'); return }
    tGenerating = true
    renderTeacherShell()
    tGeneratedWords = await BOOKS.generateVocabFromText(txt, {
      bookTitle: tSelectedBook.title,
      chapterLabel: 'Passage',
      limit: 6
    })
    tSelectedWordIds = new Set(tGeneratedWords.map(w => w.id))
    tGenerating = false
    renderTeacherShell()
  }

  shell.querySelectorAll('[data-gchk]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.gchk
      if (tSelectedWordIds.has(id)) tSelectedWordIds.delete(id)
      else tSelectedWordIds.add(id)
      renderTeacherShell()
    }
  })

  const assignBtn = shell.querySelector('#tAssignBookBtn')
  if (assignBtn) assignBtn.onclick = () => {
    const chosen = tGeneratedWords.filter(w => tSelectedWordIds.has(w.id))
    if (!chosen.length) { showToast('Select at least 1 word'); return }
    const ch = tBookChapters[tSelectedChapterIdx]
    const para = tSelectedParaIdx >= 0 ? tBookParagraphs[tSelectedParaIdx] : null
    const chLabel = para ? `${ch.label} · ¶ ${para.index}` : (ch ? ch.label : 'Assigned Reading')
    const dueDate = (shell.querySelector('#tDueDateInp')?.value || '').trim()
    const syncKey = syncedTargets.length > 1 ? ('sync-' + Date.now()) : ''

    const created = syncedTargets.map((cls, idx) => ({
      id: `${tSelectedBook.id}-${cls.id}-${Date.now()}-${idx}`,
      classId: cls.id,
      syncKey,
      title: tSelectedBook.title,
      author: tSelectedBook.author || '',
      subject: cls.name,
      chapters: chLabel,
      dueDate,
      cover: tSelectedBook.cover || '',
      words: chosen.map(w => ({ ...w, id: `${w.id}-${cls.id}` }))
    }))
    state.assignedBooks = [...created, ...getAssignedBooks()]
    state.activeBookId = created[0].id
    state.schoolConnected = true
    saveState()
    syncPublishedTeacherClasses(syncedTargets)
    tSelectedBook = null
    tGeneratedWords = []
    teacherTab = 'books'
    renderAll()
    showToast(created.length > 1 ? `Assigned to ${created.length} synced classes` : `Assigned to ${created[0].subject}`)
  }

  // Words tab: custom word with synced class mirroring
  const wordClsSel = shell.querySelector('#tWordClassSel')
  if (wordClsSel) wordClsSel.onchange = e => { tTargetClassId = e.target.value; renderTeacherShell() }

  const addWBtn = shell.querySelector('#tAddWordBtn')
  if (addWBtn) addWBtn.onclick = async () => {
    const word = (shell.querySelector('#tWordInp')?.value || '').trim()
    let def = (shell.querySelector('#tDefInp')?.value || '').trim()
    const synRaw = (shell.querySelector('#tSynInp')?.value || '').trim()
    if (!word) { showToast('Enter a word'); return }
    let synonyms = synRaw ? synRaw.split(',').map(s => s.trim()).filter(Boolean) : []
    let pos = 'word'
    if (!def || !synonyms.length) {
      showToast(`Looking up "${word}"…`)
      const info = await BOOKS.lookupWordDetails(word)
      if (!def) def = info.def
      if (!synonyms.length) synonyms = info.synonyms
      pos = info.pos
    }
    const syncKey = syncedTargets.length > 1 ? ('wsync-' + Date.now()) : ''
    const added = syncedTargets.map((cls, idx) => ({
      id: `custom-${Date.now()}-${idx}`,
      classId: cls.id,
      syncKey,
      word: word[0].toUpperCase() + word.slice(1),
      pos, def, synonyms,
      source: cls.name, loc: 'Added Today', chapter: 'Custom', quote: '', schedule: 'NOW', track: 'ela'
    }))
    state.customWords = [...added, ...state.customWords]
    state.schoolConnected = true
    saveState()
    renderAll()
    generateWordAudio(word)
    showToast(added.length > 1 ? `Added to ${added.length} synced classes` : `Added ${word}`)
  }

  attachSwipeToDelete(shell.querySelector('#tCustomWordsList'), id => {
    const target = state.customWords.find(w => w.id === id)
    if (target?.syncKey) {
      const before = state.customWords.length
      state.customWords = state.customWords.filter(w => w.syncKey !== target.syncKey)
      const diff = before - state.customWords.length
      showToast(diff > 1 ? `Deleted from ${diff} synced classes` : 'Deleted word')
    } else {
      state.customWords = state.customWords.filter(w => w.id !== id)
      showToast('Deleted word')
    }
    saveState()
    renderAll()
  })

  bindCommonHandlers(shell, true)
}

