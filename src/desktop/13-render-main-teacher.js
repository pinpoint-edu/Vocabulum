  } else {
    /* ==================== TEACHER DESKTOP VIEWS ==================== */
    const tClasses = getTeacherClasses()
    if (!dTargetClassId || !tClasses.some(c => c.id === dTargetClassId)) dTargetClassId = tClasses[0]?.id || ''
    const targetCls = tClasses.find(c => c.id === dTargetClassId) || tClasses[0]
    const syncedTargets = targetCls ? getSyncedClasses(targetCls.id) : []
    const syncedPeers = syncedTargets.filter(c => c.id !== targetCls?.id)
    const books = getAssignedBooks()
    const syncGroups = ['', 'Group 1', 'Group 2', 'Group 3']

    if (activeTab === 'classes') {
      const mRows = deps.getMasteryRows?.() || []
      const mLoading = Boolean(deps.isMasteryLoading?.())
      const authed = isDesktopAuthed()
      const totalWords = books.reduce((n, b) => n + (b.words || []).length, 0) + state.customWords.length
      const openCls = dOpenClassId ? tClasses.find(c => c.id === dOpenClassId) : null
      const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

      if (openCls) {
        const rawClsBooks = books.filter(b => b.classId === openCls.id || b.subject === openCls.name)
        const clsBooks = deps.dedupeBooksArray ? deps.dedupeBooksArray(rawClsBooks) : rawClsBooks
        const clsSets = (state.customSets || []).filter(s => s.shared && s.classId === openCls.id).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        const clsWords = [
          ...clsSets.flatMap(s => s.words || []),
          ...state.customWords.filter(w => w.classId === openCls.id || w.source === openCls.name),
          ...clsBooks.flatMap(b => b.words || [])
        ]
        const peers = getSyncedClasses(openCls.id).filter(c => c.id !== openCls.id)
        const themeKey = openCls.color || gcThemes[Math.max(0, tClasses.findIndex(c => c.id === openCls.id)) % gcThemes.length]

        mainHtml = `
          <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:20px">
          <div class="dk-gc-banner ${escapeHtml(themeKey)}">
            <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(openCls.subject || openCls.name, openCls.icon) : 'menu_book')}</span></div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap">
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="dk-gc-back" id="dkBackClasses">${ms('arrow_back', 'ms-xs')} All Classes</button>
                <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${openCls.gcCourseId ? `GOOGLE CLASSROOM · ${(openCls.roster || []).length} STUDENT${(openCls.roster || []).length === 1 ? '' : 'S'}` : escapeHtml(state.profile.school || 'TEACHER CLASSROOM')} · ${clsBooks.length} BOOK${clsBooks.length === 1 ? '' : 'S'} · ${clsWords.length} WORD${clsWords.length === 1 ? '' : 'S'}</div>
                <h1 class="serif" style="font-size:34px;line-height:1.1;margin:0;color:#fff">${escapeHtml(openCls.name)}</h1>
                ${[openCls.teacherName || getDisplayName(), openCls.period, openCls.room, openCls.subject].filter(Boolean).length ? `<div style="font-size:13.5px;color:rgba(255,255,255,.88)">${escapeHtml([openCls.teacherName || getDisplayName(), openCls.period, openCls.room, openCls.subject].filter(Boolean).join(' · '))}</div>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                <button class="dk-gc-code-pill" data-dk-fscode="${openCls.id}" title="${openCls.joinLocked ? 'Join is locked' : 'Display fullscreen on smartboard'}">
                  <span style="font-size:11px;opacity:.8;text-transform:uppercase;letter-spacing:.06em">Class Code</span>
                  <span style="font:700 20px 'Geist',sans-serif;letter-spacing:.08em;font-variant-numeric:tabular-nums">${escapeHtml(openCls.joinCode || '')}</span>
                  ${ms(openCls.joinLocked ? 'lock' : 'fullscreen', 'ms-sm')}
                </button>
                <div class="cls-dots-wrap">
                  <button class="cls-dots-btn on-dark banner-match" data-dk-tclsmenu-btn="${escapeHtml(openCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-md')}</button>
                  <div class="cls-dots-menu translucent" data-dk-tclsmenu="${escapeHtml(openCls.id)}">
                    <button type="button" data-dk-copyinv="${escapeHtml(openCls.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                    <button type="button" data-dk-regencode="${escapeHtml(openCls.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                    <button type="button" data-dk-editcls="${escapeHtml(openCls.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                    <button type="button" class="danger" data-dk-delcls="${escapeHtml(openCls.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                  </div>
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap">
              <div class="dk-gc-tabs">
                <button class="${dClassSubTab === 'books' ? 'on' : ''}" data-dk-clstab="books">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
                <button class="${dClassSubTab === 'words' ? 'on' : ''}" data-dk-clstab="words">${ms('spellcheck', 'ms-xs')} Add Words</button>
                <button class="${dClassSubTab === 'students' ? 'on' : ''}" data-dk-clstab="students">${ms('groups', 'ms-xs')} Students (${(openCls.roster || []).filter(r => !r.removed).length})</button>
                <button class="${dClassSubTab === 'grades' ? 'on' : ''}" data-dk-clstab="grades">${ms('insights', 'ms-xs')} Grades</button>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                ${clsWords.length ? `
                  <button class="dk-gc-back" id="dkSmartboardBtn" style="margin:0;padding:8px 14px;font-size:13px;font-weight:700;background:rgba(255,255,255,.24);border-color:rgba(255,255,255,.45)" title="Project words fullscreen for smartboard">
                    ${ms('cast', 'ms-xs')} Smartboard
                  </button>
                ` : ''}
                <button class="dk-gc-back" id="dkToggleLockCls" style="margin:0;padding:8px 14px;font-size:13px;font-weight:700;${openCls.joinLocked ? 'background:#fff;color:#8a3122;border-color:#fff' : 'background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.35)'}" title="Lock or unlock new students from joining by code">
                  ${ms(openCls.joinLocked ? 'lock' : 'lock_open', 'ms-xs')} ${openCls.joinLocked ? 'Join Locked' : 'Lock Join'}
                </button>
                ${openCls.gcCourseId ? `
                  <button class="dk-gc-back" id="dkGcResyncBtn" style="margin:0;padding:7px 13px;font-size:12.5px">
                    ${ms('group_add', 'ms-xs')} Sync Roster (${(openCls.roster || []).length})
                  </button>
                ` : ''}
                ${state.districtPlan ? `
                  <button class="dk-gc-back" data-dk-opensync="${openCls.id}" style="margin:0;padding:7px 13px;font-size:12.5px">
                    ${ms('sync', 'ms-xs')} ${peers.length ? `Synced with ${peers.length} Class${peers.length === 1 ? '' : 'es'}` : 'Link / Sync Books'}
                  </button>
                ` : `<span class="dk-gc-plan-badge">${ms('lock', 'ms-xs')} Book Sync · District Plan</span>`}
              </div>
            </div>
          </div>
          ${state.districtPlan && peers.length ? `<div class="app-pos set-label" style="color:var(--red)">${ms('sync', 'ms-xs')} Synced with ${escapeHtml(peers.map(p => p.name).join(', '))}</div>` : ''}

          ${dClassSubTab === 'books' ? `
            ${(() => {
              const clsUnits = Array.isArray(openCls.units) ? openCls.units : []
              if (dTeacherUnitTab !== 'all' && !clsUnits.some(u => u.id === dTeacherUnitTab)) dTeacherUnitTab = 'all'
              const visSets = dTeacherUnitTab === 'all' ? clsSets : clsSets.filter(s => s.unitId === dTeacherUnitTab)
              const visBooks = dTeacherUnitTab === 'all' ? clsBooks : clsBooks.filter(b => b.unitId === dTeacherUnitTab)
              return `
                <div class="app-card" style="display:flex;flex-direction:column;gap:10px;padding:14px 16px;overflow:visible">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                    <div>
                      <div class="app-eyebrow set-label">${ms('folder_open', 'ms-xs')} Syllabus Groups / Units (${clsUnits.filter(u => u.active).length} active)</div>
                      <div class="app-pos" style="font-size:12px;margin-top:2px">Group books and sets by unit or book. Open a group's menu to show, hide, or remove it.</div>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center">
                      <input class="app-input" id="dkNewUnitInp" placeholder="New group (e.g. Gatsby Unit)" style="width:200px;padding:7px 11px;font-size:13px">
                      <button class="app-btn p" id="dkAddUnitBtn" style="flex:none;padding:7px 13px;font-size:12.5px">${ms('add', 'ms-xs')} Add</button>
                    </div>
                  </div>
                  ${clsUnits.length ? `
                    <div class="unit-pill-bar">
                      <button class="unit-tab ${dTeacherUnitTab === 'all' ? 'on' : ''}" data-dk-tunit="all">All (${clsSets.length + clsBooks.length})</button>
                      ${clsUnits.map(u => {
                        const otherUnits = clsUnits.filter(o => o.id !== u.id)
                        return `
                        <div class="unit-chip-wrap ${dTeacherUnitTab === u.id ? 'on' : ''} ${u.active ? '' : 'archived'}">
                          <button type="button" class="unit-chip-main" data-dk-tunit="${escapeHtml(u.id)}">${!u.active ? ms('visibility_off', 'ms-xs') : ''}<span>${escapeHtml(u.name)}</span></button>
                          <div class="cls-dots-wrap">
                            <button type="button" class="cls-dots-btn unit-dots-btn" data-dk-unitmenu-btn="${escapeHtml(u.id)}" title="Group options" aria-label="Group options">${ms('more_vert', 'ms-xs')}</button>
                            <div class="cls-dots-menu translucent unit-dots-menu" data-dk-unitmenu="${escapeHtml(u.id)}">
                              <button type="button" data-dk-togunit="${escapeHtml(u.id)}">${ms(u.active ? 'visibility_off' : 'visibility', 'ms-xs')} ${u.active ? 'Hide from students' : 'Show to students'}</button>
                              ${otherUnits.length ? `
                                <button type="button" data-dk-transunit-tog="${escapeHtml(u.id)}">${ms('drive_file_move', 'ms-xs')} Transfer ${ms('expand_more', 'ms-xs')}</button>
                                <div data-dk-transunit-list="${escapeHtml(u.id)}" style="display:none;flex-direction:column;gap:2px;padding:4px 0 4px 10px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:2px 0">
                                  ${otherUnits.map(o => `<button type="button" data-dk-transunit-from="${escapeHtml(u.id)}" data-dk-transunit-to="${escapeHtml(o.id)}" style="font-size:12px;padding:6px 8px">${ms('subdirectory_arrow_right', 'ms-xs')} ${escapeHtml(o.name)}</button>`).join('')}
                                  <button type="button" data-dk-transunit-from="${escapeHtml(u.id)}" data-dk-transunit-to="" style="font-size:12px;padding:6px 8px">${ms('subdirectory_arrow_right', 'ms-xs')} All (Ungrouped)</button>
                                </div>
                              ` : ''}
                              <button type="button" class="danger" data-dk-delunit="${escapeHtml(u.id)}">${ms('delete', 'ms-xs')} Remove group</button>
                            </div>
                          </div>
                        </div>
                      `}).join('')}
                    </div>
                  ` : ''}
                </div>

                <div class="cls-hscroll-head">
                  <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${visSets.length})</div>
                  <div style="display:flex;align-items:center;gap:8px">
                    ${visSets.length > 1 ? `
                      <div class="cls-hscroll-arrows">
                        <button class="cls-arrow-btn" data-hscroll-prev="dkTClsSetsRow" aria-label="Scroll sets left">${ms('chevron_left', 'ms-sm')}</button>
                        <button class="cls-arrow-btn" data-hscroll-next="dkTClsSetsRow" aria-label="Scroll sets right">${ms('chevron_right', 'ms-sm')}</button>
                      </div>
                    ` : ''}
                    <button class="app-btn p" id="dkClsCreateSet" style="flex:none;padding:9px 16px">${ms('library_books', 'ms-sm')} Create Set</button>
                  </div>
                </div>
                ${visSets.length ? `
                  <div class="cls-hscroll-row" id="dkTClsSetsRow">
                    ${visSets.map(s => `
                      <div class="app-card cls-hbook-card shared-set-card">
                        <div class="shared-set-head">
                          <div style="min-width:0;flex:1">
                            <div class="shared-set-title serif">${escapeHtml(s.name)}</div>
                            <div class="shared-set-meta">
                              <span class="shared-set-pill">${(s.words || []).length} word${(s.words || []).length === 1 ? '' : 's'}</span>
                              ${s.dueDate ? `<span class="shared-set-due">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(s.dueDate) : s.dueDate)}</span>` : ''}
                            </div>
                          </div>
                        </div>
                        ${s.description ? `<div class="app-pos" style="font-size:12.5px;line-height:1.4">${escapeHtml(s.description)}</div>` : ''}
                        ${(s.words || []).length ? `
                          <div class="shared-set-chips">
                            ${s.words.slice(0, 5).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                            ${s.words.length > 5 ? `<span class="saved-word-pill" style="opacity:.7">+${s.words.length - 5}</span>` : ''}
                          </div>
                        ` : ''}
                        ${clsUnits.length ? `
                          <select class="app-select" data-dk-itemunit="set:${escapeHtml(s.id)}" style="padding:5px 9px;font-size:12px">
                            <option value="">No Group (Always Visible)</option>
                            ${clsUnits.map(u => `<option value="${escapeHtml(u.id)}" ${s.unitId === u.id ? 'selected' : ''}>Group: ${escapeHtml(u.name)}</option>`).join('')}
                          </select>
                        ` : ''}
                        <div class="shared-set-foot">
                          <div style="display:flex;gap:5px;flex-wrap:wrap">
                            ${openCls.gcCourseId ? `<button type="button" class="chip-btn ${s.gcCourseWorkId ? 'on' : ''}" data-dk-gcset="${escapeHtml(s.id)}" title="Assign or update in Google Classroom">${ms('publish', 'ms-xs')} ${s.gcCourseWorkId ? 'Assigned' : 'Classroom'}</button>` : ''}
                            <button type="button" class="chip-btn" data-dk-shareset="${escapeHtml(s.id)}" title="Copy shareable link for other teachers">${ms('link', 'ms-xs')} Link</button>
                            <button type="button" class="chip-btn" data-dk-exportset="${escapeHtml(s.id)}" title="Export CSV to share">${ms('download', 'ms-xs')} CSV</button>
                            <button type="button" class="chip-btn" data-dk-printset="${escapeHtml(s.id)}">${ms('print', 'ms-xs')} Print</button>
                          </div>
                          <div style="display:flex;gap:5px">
                            <button type="button" class="speak-btn" data-dk-editset="${escapeHtml(s.id)}" style="width:30px;height:30px" title="Edit set" aria-label="Edit set">${ms('edit', 'ms-xs')}</button>
                            <button type="button" class="sq-del-btn icon-only" data-dk-delset="${escapeHtml(s.id)}" title="Delete set" aria-label="Delete set">${ms('delete', 'ms-xs')}</button>
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-card" style="color:var(--mute);padding:20px">No sets in this group yet. Click <b>Create Set</b> above to add one.</div>`}

                <div class="cls-hscroll-head" style="margin-top:6px">
                  <div class="app-eyebrow" style="color:var(--mute)">Assigned Books (${visBooks.length})</div>
                  <div style="display:flex;align-items:center;gap:8px">
                    ${visBooks.length > 1 ? `
                      <div class="cls-hscroll-arrows">
                        <button class="cls-arrow-btn" data-hscroll-prev="dkTClsBooksRow" aria-label="Scroll books left">${ms('chevron_left', 'ms-sm')}</button>
                        <button class="cls-arrow-btn" data-hscroll-next="dkTClsBooksRow" aria-label="Scroll books right">${ms('chevron_right', 'ms-sm')}</button>
                      </div>
                    ` : ''}
                    <button class="app-btn p" id="dkClsAssignBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Assign Book to ${escapeHtml(openCls.name)}</button>
                  </div>
                </div>
                ${visBooks.length ? `
                  <div class="cls-hscroll-row" id="dkTClsBooksRow">
                    ${visBooks.map(b => `
                      <div class="app-card cls-hbook-card">
                        <div style="display:flex;gap:12px;align-items:flex-start">
                      <img src="${escapeHtml(BOOKS.getBookCover(b, openCls?.color))}" style="width:54px;height:78px;object-fit:cover;border-radius:8px;border:1px solid var(--line);flex:none" alt="">
                          <div style="flex:1;min-width:0">
                            <div class="app-eyebrow">${(b.words || []).length} words${b.syncKey ? ' · SYNCED' : ''}</div>
                            <div class="serif" style="font-size:18px;margin:2px 0;line-height:1.2">${escapeHtml(b.title)}</div>
                            <div class="app-pos">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                            ${b.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600;margin-top:3px">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(b.dueDate) : b.dueDate)}</div>` : ''}
                          </div>
                        </div>
                        ${clsUnits.length ? `
                          <select class="app-select" data-dk-itemunit="book:${escapeHtml(b.id)}" style="padding:5px 9px;font-size:12px">
                            <option value="">No Group (Always Visible)</option>
                            ${clsUnits.map(u => `<option value="${escapeHtml(u.id)}" ${b.unitId === u.id ? 'selected' : ''}>Group: ${escapeHtml(u.name)}</option>`).join('')}
                          </select>
                        ` : ''}
                        <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:auto;flex-wrap:wrap">
                          ${openCls.gcCourseId ? `<button class="chip-btn ${b.gcCourseWorkId ? 'on' : ''}" data-dk-gcbook="${escapeHtml(b.id)}">${ms('publish', 'ms-xs')} ${b.gcCourseWorkId ? 'Assigned' : 'Classroom'}</button>` : ''}
                          <button class="chip-btn" data-dk-printbook="${escapeHtml(b.id)}">${ms('print', 'ms-xs')} Print</button>
                          <button class="sq-del-btn" data-dk-delbook="${b.id}" aria-label="Remove book">${ms('delete', 'ms-xs')} Delete</button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-card" style="text-align:center;padding:34px;color:var(--mute)">No books in this group yet. Click <b>Assign Book</b> above to get started.</div>`}
              `
            })()}

            <div class="cls-hscroll-head" style="margin-top:6px">
              <div class="app-eyebrow" style="color:var(--mute)">Class Words (${clsWords.length})</div>
              ${clsWords.length > 2 ? `
                <div class="cls-hscroll-arrows">
                  <button class="cls-arrow-btn" data-hscroll-prev="dkTClsWordsRow" aria-label="Scroll words left">${ms('chevron_left', 'ms-sm')}</button>
                  <button class="cls-arrow-btn" data-hscroll-next="dkTClsWordsRow" aria-label="Scroll words right">${ms('chevron_right', 'ms-sm')}</button>
                </div>
              ` : ''}
            </div>
            ${(() => {
              const mRows = (deps.getMasteryRows ? deps.getMasteryRows() : []).filter(r => r && Number(r.attempts || 0) > 0)
              const byWord = new Map()
              for (const r of mRows) {
                const k = String(r.word || '').toLowerCase()
                if (!k) continue
                const cur = byWord.get(k) || { word: r.word, attempts: 0, correct: 0 }
                cur.attempts += Number(r.attempts || 0)
                cur.correct += Number(r.correct || 0)
                byWord.set(k, cur)
              }
              const trouble = [...byWord.values()]
                .map(x => ({ ...x, acc: Math.round((x.correct / Math.max(1, x.attempts)) * 100) }))
                .filter(x => x.acc < 80)
                .sort((a, b) => a.acc - b.acc)
                .slice(0, 3)
              if (!trouble.length) return ''
              return `
                <div class="app-card" style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span class="app-eyebrow" style="color:var(--red)">${ms('warning', 'ms-xs')} Class Trouble Words:</span>
                    ${trouble.map(t => `<span class="app-pill red" style="font-size:11.5px">${escapeHtml(t.word)} (${t.acc}%)</span>`).join('')}
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${openCls.gcCourseId ? `<button class="chip-btn" id="dkGcTroubleAssignBtn">${ms('publish', 'ms-xs')} Assign to Struggling</button>` : ''}
                    <button class="chip-btn" id="dkProjectTroubleBtn">${ms('cast', 'ms-xs')} Project Trouble Words</button>
                  </div>
                </div>
              `
            })()}
            ${clsWords.length ? `
              <div class="cls-hscroll-row" id="dkTClsWordsRow">
                ${clsWords.map(w => {
                  const wCover = getCoverForWord(w)
                  return `
                    <div class="app-card cls-hword-card" data-dk-open="${escapeHtml(w.id)}" style="cursor:pointer">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                        <div style="min-width:0">
                          <div class="serif" style="font-size:19px;line-height:1.15">${escapeHtml(w.word)}</div>
                          <div class="app-pos">${escapeHtml(w.pos || '')}${w.chapter ? ' · ' + escapeHtml(w.chapter) : ''}</div>
                        </div>
                        <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                      </div>
                      <div class="app-pos" style="font-size:12.5px"><b>Simpler:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                      ${wCover ? `
                        <div class="cls-hword-src">
                          <img src="${wCover}" alt="">
                          <span>${escapeHtml(w.bookTitle || w.source || openCls.name)}</span>
                        </div>
                      ` : ''}
                    </div>
                  `
                }).join('')}
              </div>
            ` : `<div class="app-card" style="color:var(--mute)">No words in ${escapeHtml(openCls.name)} yet.</div>`}
          ` : dClassSubTab === 'words' ? (() => {
            const q = dClsWordSearch.trim().toLowerCase()
            const filteredClsWords = q
              ? clsWords.filter(w =>
                  String(w.word || '').toLowerCase().includes(q) ||
                  String(w.def || '').toLowerCase().includes(q) ||
                  String(w.pos || '').toLowerCase().includes(q)
                )
              : clsWords
            return `
            <div class="app-card cls-words-big-card">
              <div class="cls-words-big-head">
                <div style="display:flex;align-items:center;gap:10px;min-width:0">
                  <div class="app-eyebrow set-label">${ms('spellcheck', 'ms-xs')} Class Words (${filteredClsWords.length}${q ? ` / ${clsWords.length}` : ''})</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <input class="app-input" id="dkClsWordSearchInp" value="${escapeHtml(dClsWordSearch)}" placeholder="Filter words..." style="width:210px;padding:7px 11px;font-size:13px">
                  ${openCls.gcCourseId && clsWords.length ? `<button type="button" class="chip-btn" id="dkGcBellRingerBtn" title="Post 1-word warmup question to Google Classroom">${ms('quiz', 'ms-xs')} Warmup Question</button>` : ''}
                  ${filteredClsWords.length ? `<button type="button" class="chip-btn" id="dkCopyClsWordsBtn" title="Copy word list">${ms('content_copy', 'ms-xs')} Copy Words</button>` : ''}
                  <button type="button" class="app-btn p" id="dkOpenAddClsWordModal" style="flex:none;padding:7px 13px;font-size:13px" title="Add Word">${ms('add', 'ms-sm')} Add Word</button>
                </div>
              </div>
              ${filteredClsWords.length ? `
                <div class="cls-words-big-list">
                  ${filteredClsWords.map(w => `
                    <div class="app-item cls-word-big-row" data-dk-open="${escapeHtml(w.id)}" style="cursor:pointer;text-align:left">
                      <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:3px">
                        <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
                          <span class="serif" style="font-size:18px;font-weight:600;color:var(--ink)">${escapeHtml(w.word)}</span>
                          ${w.pos ? `<span class="app-pos" style="font-size:12px">${escapeHtml(w.pos)}</span>` : ''}
                        </div>
                        <div style="font-size:13px;line-height:1.45;color:var(--ink)">${escapeHtml(w.def || (w.synonyms || []).slice(0, 3).join(', '))}</div>
                        ${w.quote ? `<div class="app-pos" style="font-size:12px;font-style:italic;margin-top:2px">"${escapeHtml(w.quote)}"</div>` : ''}
                      </div>
                      <div style="display:flex;gap:6px;flex:none;align-items:center">
                        <button type="button" class="speak-btn" data-dk-editword="${escapeHtml(w.id)}" style="width:32px;height:32px" title="Edit word" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                        <button type="button" class="sq-del-btn icon-only" data-dk-delclsword="${escapeHtml(w.id)}" title="Delete word" aria-label="Delete word">${ms('delete', 'ms-xs')}</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : `<div class="app-pos" style="padding:36px 0;text-align:center">${q ? 'No matching words.' : 'No vocabulary words in this class yet. Click <b>+ Add Word</b> to add one.'}</div>`}
            </div>
          `
          })() : dClassSubTab === 'students' ? `
            <div style="display:flex;flex-direction:column;gap:16px">
              <div class="app-card cls-words-big-card">
                <div class="cls-words-big-head">
                  <div class="app-eyebrow set-label">${ms('groups', 'ms-xs')} Class Roster (${(openCls.roster || []).filter(r => !r.removed).length})</div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    ${openCls.gcCourseId ? `<button type="button" class="chip-btn" id="dkStuGcSyncBtn">${ms('sync', 'ms-xs')} Sync Classroom</button>` : ''}
                    <button type="button" class="chip-btn" id="dkRefRosterBtn">${ms('refresh', 'ms-xs')} Refresh</button>
                  </div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                  <input class="app-input" id="dkAddStuEmail" placeholder="Invite student by email or @username..." style="flex:1.4;min-width:210px">
                  <input class="app-input" id="dkAddStuName" placeholder="Name (optional)" style="flex:1;min-width:150px">
                  <button type="button" class="app-btn p" id="dkAddStuBtn" style="flex:none;padding:9px 16px">${ms('person_add', 'ms-sm')} Send Invite</button>
                </div>
                ${(openCls.roster || []).filter(r => !r.removed).length ? `
                  <div class="cls-words-big-list">
                    ${(openCls.roster || []).filter(r => !r.removed).map(s => `
                      <div class="app-item" style="cursor:default;padding:11px 14px">
                        <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1">
                          <div class="avatar-btn ${s.avatar ? 'has-photo' : ''}" style="width:36px;height:36px;flex:none;cursor:default">
                            ${s.avatar ? `<img src="${escapeHtml(s.avatar)}" alt="">` : `<span class="ic" style="height:16px;opacity:.55">${ICONS.prof}</span>`}
                          </div>
                          <div style="min-width:0;flex:1">
                            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                              <span class="w" style="font-size:15.5px">${escapeHtml(s.name || s.email)}</span>
                              ${s.username ? `<span class="app-pos" style="font-size:12px">@${escapeHtml(s.username)}</span>` : ''}
                              <span class="shared-set-pill" style="${s.status === 'joined' ? 'color:var(--green);border-color:var(--green)' : ''}">${s.status === 'joined' ? 'Joined' : (s.source === 'google_classroom' ? 'Classroom' : 'Invited')}</span>
                            </div>
                            ${s.email ? `<div class="s" style="font-size:12px;margin-top:2px">${escapeHtml(s.email)}</div>` : ''}
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;align-items:center;flex:none">
                          ${s.userId ? `<button type="button" class="chip-btn" data-dk-stuprog="${escapeHtml(s.userId)}" data-dk-stuname="${escapeHtml(s.name || s.email || 'Student')}">${ms('insights', 'ms-xs')} Progress</button>` : ''}
                          <button type="button" class="sq-del-btn icon-only" data-dk-rmstu="${escapeHtml(s.email || s.userId)}" title="Remove student" aria-label="Remove student">${ms('person_remove', 'ms-xs')}</button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-pos" style="padding:28px 0;text-align:center">No students on this roster yet. Invite by email or @username above, or share the class join code.</div>`}
              </div>

              <div class="app-card cls-words-big-card">
                <div class="cls-words-big-head">
                  <div class="app-eyebrow set-label">${ms('co_present', 'ms-xs')} Co-Teachers (${(openCls.coTeachers || []).length})</div>
                  ${openCls.isCoTeacher ? `<span class="app-pill" style="font-size:11px">You are a Co-Teacher</span>` : ''}
                </div>
                ${!openCls.isCoTeacher ? `
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <input class="app-input" id="dkAddCoTeachInp" type="email" placeholder="Invite co-teacher by email..." style="flex:1;min-width:200px">
                    <button type="button" class="app-btn p" id="dkAddCoTeachBtn" style="flex:none;padding:9px 15px">${ms('person_add', 'ms-sm')} Add Co-Teacher</button>
                  </div>
                ` : ''}
                ${(openCls.coTeachers || []).length ? `
                  <div style="display:flex;flex-direction:column;gap:6px">
                    ${(openCls.coTeachers || []).map(ct => `
                      <div class="about-row" style="padding:8px 10px;border-radius:10px;background:var(--inset)">
                        <span><b>${escapeHtml(ct.email)}</b> <small style="color:var(--mute)">· Co-Teacher</small></span>
                        ${!openCls.isCoTeacher ? `<button type="button" class="sq-del-btn icon-only" data-dk-rmcoteach="${escapeHtml(ct.email)}" title="Remove co-teacher" aria-label="Remove co-teacher">${ms('delete', 'ms-xs')}</button>` : ''}
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-pos" style="font-size:12.5px">No co-teachers added yet. Co-teachers can manage books, sets, and words for this class.</div>`}
              </div>
            </div>
          ` : `
            ${(() => {
              const trouble = mRows.filter(r => r.missPct > 0).sort((a, b) => b.missPct - a.missPct).slice(0, 3)
              return trouble.length ? `
                <div class="app-card trouble-card" style="display:flex;flex-direction:column;gap:10px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                    <div>
                      <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Class Trouble Words</div>
                      <div class="app-pos" style="margin-top:2px">Top most-missed words in ${escapeHtml(openCls.name)}.</div>
                    </div>
                    <button class="app-btn p" id="dkAssignTroubleBtn" style="flex:none;padding:8px 14px">${ms('replay', 'ms-sm')} Re-assign as Review Set</button>
                  </div>
                  <div class="dk-syn-chips">
                    ${trouble.map(r => `<span class="root-chip"><b>${escapeHtml(r.word)}</b> ${r.missPct}% missed</span>`).join('')}
                  </div>
                </div>
              ` : ''
            })()}
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} ${escapeHtml(openCls.name)} · Grades</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  ${openCls.gcCourseId ? `<button class="chip-btn on" id="dkGcPassbackBtn">${ms('publish', 'ms-xs')} Classroom Grades</button>` : ''}
                  <button class="chip-btn" id="dkExportCsvBtn">${ms('download', 'ms-xs')} Export CSV</button>
                  <button class="chip-btn" id="dkRefMasteryBtn">${mLoading ? 'Loading…' : 'Refresh'}</button>
                </div>
              </div>
              ${!authed ? `<div class="app-pos">Sign in to view real student retention stats from Supabase.</div>`
                : mRows.length ? mRows.map(r => `
                  <div class="about-row">
                    <span><b>${escapeHtml(r.word)}</b> <small style="color:var(--mute)">(${r.students} student${r.students === 1 ? '' : 's'} · ${r.attempts} tries)</small></span>
                    <span class="mono" style="color:${r.masteryPct >= 70 ? 'var(--green)' : 'var(--red)'}">${r.masteryPct}% mastered · ${r.missPct}% missed</span>
                  </div>
                `).join('')
                : `<div class="app-pos">Signed in &amp; connected. Share join code <b class="mono">${escapeHtml(openCls.joinCode || '')}</b> and click Refresh once students practice.</div>`}
            </div>
          `}
          </div>
        `
      } else {
        mainHtml = `
          <div class="dk-top">
            <div>
              ${state.profile.school ? `<div class="app-eyebrow">${escapeHtml(state.profile.school)}</div>` : ''}
              <h1 class="dk-h1">Your Classrooms</h1>
              <div class="dk-inline-stats">
                <span><b>${tClasses.length}</b> Class${tClasses.length === 1 ? '' : 'es'}</span>
                <span>·</span>
                <span><b>${books.length}</b> Book${books.length === 1 ? '' : 's'}</span>
                <span>·</span>
                <span><b>${totalWords}</b> Word${totalWords === 1 ? '' : 's'}</span>
                <span>·</span>
                <span>${state.districtPlan ? 'District Plan' : 'Free Teacher Plan'}</span>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button class="app-btn" id="dkRefreshClsBtn" style="flex:none;padding:9px 14px">${ms('refresh', 'ms-sm')} Refresh</button>
              <button class="app-btn" id="dkAddClsBtn" style="flex:none;padding:9px 15px">${ms('add_circle', 'ms-sm')} Add Class</button>
              <button class="app-btn p" id="dkTeacherAssignQuickBtn" style="flex:none;padding:9px 17px">${ms('menu_book', 'ms-sm')} Assign Words</button>
            </div>
          </div>
          <div class="dk-home-grid">
            ${tClasses.length ? `
              <div class="dk-word-grid">
                ${tClasses.map((c, idx) => {
                  const cBooks = books.filter(b => b.classId === c.id || b.subject === c.name)
                  const peers = getSyncedClasses(c.id).length - 1
                  const theme = c.color || gcThemes[idx % gcThemes.length]
                  return `
                    <div class="dk-gc-card" style="overflow:visible">
                      <div class="dk-gc-card-head ${theme}" data-dk-opencls="${c.id}" style="border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                        <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(c.subject || c.name, c.icon) : 'menu_book')}</span></div>
                        <div style="min-width:0">
                          <div style="font-size:11px;opacity:.85;text-transform:uppercase;letter-spacing:.05em">${escapeHtml([c.period, c.room, `${cBooks.length} book${cBooks.length === 1 ? '' : 's'}`].filter(Boolean).join(' · '))}</div>
                          <div class="serif" style="font-size:22px;line-height:1.15;color:#fff;margin-top:3px">${escapeHtml(c.name)}</div>
                        </div>
                        <div class="cls-dots-wrap">
                          <button class="cls-dots-btn on-dark" data-dk-tclsmenu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                          <div class="cls-dots-menu" data-dk-tclsmenu="${escapeHtml(c.id)}">
                            <button type="button" data-dk-copyinv="${escapeHtml(c.id)}">${ms('link', 'ms-xs')} Invite Link</button>
                            <button type="button" data-dk-regencode="${escapeHtml(c.id)}">${ms('refresh', 'ms-xs')} Regenerate Code</button>
                            ${state.districtPlan ? `<button type="button" data-dk-opensync="${escapeHtml(c.id)}">${ms('sync', 'ms-xs')} ${peers > 0 ? `Synced (${peers})` : 'Sync Books'}</button>` : ''}
                            <button type="button" data-dk-editcls="${escapeHtml(c.id)}">${ms('edit', 'ms-xs')} Edit Class</button>
                            <button type="button" class="danger" data-dk-delcls="${escapeHtml(c.id)}">${ms('delete', 'ms-xs')} Delete Class</button>
                          </div>
                        </div>
                      </div>
                      <div class="dk-gc-card-body">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                          <button class="dk-code-chip" data-dk-fscode="${c.id}" title="${c.joinLocked ? 'Join is locked' : 'Display fullscreen join code'}">
                            <span>${escapeHtml(c.joinCode || '')}</span>
                            ${ms(c.joinLocked ? 'lock' : 'fullscreen', 'ms-xs')}
                          </button>
                          <button class="app-btn p" data-dk-opencls="${c.id}" style="flex:none;padding:7px 14px;font-size:13px">Open Class →</button>
                        </div>
                      </div>
                    </div>
                  `
                }).join('')}
              </div>
            ` : `
              <div class="dk-empty-box" style="padding:42px 26px;align-items:flex-start">
                <div class="app-eyebrow">0 CLASSROOMS</div>
                <div class="serif" style="font-size:24px">No classrooms yet</div>
                <div class="app-pos">Create your first class with <b>+ Add Class</b> above (or import from Google Classroom inside Add Class).</div>
              </div>
            `}
            <div class="dk-flat-panel">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} Live Class Mastery</div>
                <div style="display:flex;gap:6px">
                  ${mRows.length ? `<button class="chip-btn" id="dkExportCsvBtn">${ms('download', 'ms-xs')} CSV</button>` : ''}
                  <button class="chip-btn" id="dkRefMasteryBtn">${mLoading ? 'Loading…' : 'Refresh'}</button>
                </div>
              </div>
              ${!authed ? `<div class="app-pos">Sign in to view real student retention stats from Supabase.</div>`
                : mRows.length ? mRows.slice(0, 10).map(r => `
                  <div class="about-row">
                    <span><b>${escapeHtml(r.word)}</b> <small style="color:var(--mute)">(${r.students} student${r.students === 1 ? '' : 's'} · ${r.attempts} tries)</small></span>
                    <span class="mono" style="color:${r.masteryPct >= 70 ? 'var(--green)' : 'var(--red)'}">${r.masteryPct}% mastered · ${r.missPct}% missed</span>
                  </div>
                `).join('')
                : `<div class="app-pos">Click Refresh once students complete quizzes to see real class mastery stats.</div>`}
            </div>
          </div>
        `
      }
    } else if (activeTab === 'books') {
      const visibleBooks = dFilterClassId === 'all' ? books : books.filter(b => b.classId === dFilterClassId)
      // Group identical books so synced classes or multi-chapter assignments never show self-duplicates
      const groupedMap = new Map()
      for (const b of visibleBooks) {
        const key = `${String(b.title || '').trim().toLowerCase()}|${String(b.author || '').trim().toLowerCase()}`
        if (!groupedMap.has(key)) {
          groupedMap.set(key, {
            key,
            primaryId: b.id,
            bookIds: [b.id],
            title: b.title,
            author: b.author || '',
            cover: b.cover || '',
            dueDate: b.dueDate || '',
            chapters: b.chapters ? [b.chapters] : [],
            classes: [{ id: b.classId || '', name: b.subject || 'Class', bookId: b.id }],
            words: [...(b.words || [])],
            synced: Boolean(b.syncKey)
          })
        } else {
          const g = groupedMap.get(key)
          g.bookIds.push(b.id)
          if (b.syncKey) g.synced = true
          if (!g.cover && b.cover) g.cover = b.cover
          if (!g.dueDate && b.dueDate) g.dueDate = b.dueDate
          if (b.chapters && !g.chapters.includes(b.chapters)) g.chapters.push(b.chapters)
          if (!g.classes.some(c => c.name === (b.subject || 'Class'))) {
            g.classes.push({ id: b.classId || '', name: b.subject || 'Class', bookId: b.id })
          }
          const seenW = new Set(g.words.map(w => String(w.word || '').toLowerCase()))
          for (const w of (b.words || [])) {
            const low = String(w.word || '').toLowerCase()
            if (!seenW.has(low)) { seenW.add(low); g.words.push(w) }
          }
        }
      }
      const groupedBooks = [...groupedMap.values()]
      const totalUniqueWords = groupedBooks.reduce((n, g) => n + g.words.length, 0)
      const quickClassics = (BOOKS?.PUBLIC_DOMAIN_PACK || []).slice(0, 4)

      mainHtml = `
        <div class="dk-top">
          <div>
            <div class="app-eyebrow">${groupedBooks.length} UNIQUE BOOK${groupedBooks.length === 1 ? '' : 'S'} · ${totalUniqueWords} VOCABULARY WORD${totalUniqueWords === 1 ? '' : 'S'}</div>
            <h1 class="dk-h1">Class Books</h1>
          </div>
          <div style="display:flex;gap:10px;align-items:center">
            <select class="app-select" id="dkBookFilterSel" style="width:auto">
              <option value="all" ${dFilterClassId === 'all' ? 'selected' : ''}>All Classes</option>
              ${tClasses.map(c => `<option value="${c.id}" ${dFilterClassId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
            <button class="app-btn p" id="dkGoAddBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Add Book</button>
          </div>
        </div>

        <div class="dk-home-grid">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
            ${groupedBooks.length ? groupedBooks.map(g => `
              <div class="app-card" style="display:flex;flex-direction:column;gap:12px;padding:18px 20px">
                <div style="display:flex;gap:16px;align-items:flex-start">
                  <img src="${escapeHtml(BOOKS.getBookCover(g, (tClasses.find(c => c.id === g.classes[0]?.id) || {}).color))}" style="width:62px;height:88px;object-fit:cover;border-radius:10px;border:1px solid var(--line);flex:none" alt="">
                  <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
                      <div style="min-width:0">
                        <div class="app-eyebrow">${g.words.length} WORD${g.words.length === 1 ? '' : 'S'}${g.synced ? ' · SYNCED' : ''}</div>
                        <div class="serif" style="font-size:22px;line-height:1.18;margin-top:2px">${escapeHtml(g.title)}</div>
                        <div class="app-pos" style="margin-top:2px">${escapeHtml(g.author)}${g.chapters.length ? ' · ' + escapeHtml(g.chapters.slice(0, 3).join(', ')) : ''}</div>
                      </div>
                      <div style="display:flex;gap:6px;flex:none">
                        <button class="chip-btn" data-dk-printbook="${escapeHtml(g.primaryId)}">${ms('print', 'ms-xs')} Print Quiz</button>
                        <button class="sq-del-btn" data-dk-delbookgroup="${escapeHtml(g.bookIds.join(','))}" aria-label="Remove book">${ms('delete', 'ms-xs')} Remove</button>
                      </div>
                    </div>
                    ${g.dueDate ? `<div class="app-pos" style="color:var(--red);font-weight:600">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(g.dueDate) : g.dueDate)}</div>` : ''}
                    <div class="dk-syn-chips" style="margin-top:2px">
                      ${g.classes.map(c => `<button class="chip-btn" data-dk-jumpcls="${escapeHtml(c.id)}" style="font-size:11.5px;padding:4px 10px">${ms('groups', 'ms-xs')} ${escapeHtml(c.name)}</button>`).join('')}
                    </div>
                  </div>
                </div>
                ${g.words.length ? `
                  <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:10px;border-top:1px solid var(--line)">
                    ${g.words.slice(0, 12).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                    ${g.words.length > 12 ? `<span class="app-pos" style="align-self:center;font-size:12px">+${g.words.length - 12} more</span>` : ''}
                  </div>
                ` : ''}
              </div>
            `).join('') : `
              <div class="dk-empty-box" style="min-height:170px">
                <div class="app-eyebrow set-label">${ms('menu_book', 'ms-xs')} No Books Assigned Yet</div>
                <div class="serif" style="font-size:22px">Assign your first class reading</div>
                <div class="app-pos">Pick a book from the built-in public-domain library or add custom words and quotes for your students.</div>
                <button class="app-btn p" id="dkEmptyAddBook" style="flex:none;padding:9px 16px">${ms('add_circle', 'ms-sm')} Add Book</button>
              </div>
            `}
          </div>

          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} Reading Overview</div>
              <div class="prof-info-row"><span class="k">${ms('menu_book', 'ms-xs')} Unique Books</span><span class="v">${groupedBooks.length}</span></div>
              <div class="prof-info-row"><span class="k">${ms('spellcheck', 'ms-xs')} Total Words</span><span class="v">${totalUniqueWords}</span></div>
              <div class="prof-info-row"><span class="k">${ms('groups', 'ms-xs')} Classes</span><span class="v">${tClasses.length}</span></div>
            </div>

            ${quickClassics.length ? `
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('local_library', 'ms-xs')} Quick Assign Classics</div>
                <div style="display:flex;flex-direction:column;gap:8px">
                  ${quickClassics.map(b => `
                    <button class="dk-lib-card" data-dk-quickbook="${escapeHtml(b.id)}" style="padding:9px 10px">
                      <img src="${escapeHtml(b.cover)}" style="width:36px;height:52px" alt="" loading="lazy">
                      <div style="min-width:0;flex:1">
                        <div class="serif" style="font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                        <div class="app-pos" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author)}</div>
                      </div>
                      <span class="app-pos" style="color:var(--red);font-weight:600;font-size:12px">+ Assign</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `
    } else if (activeTab === 'add') {
      const results = [...BOOKS.searchBooks(desktopBookQuery), ...(desktopBookQuery.trim().length >= 2 ? dExtBooks : [])]
      const renderReader = () => dParagraphs.slice(0, 24).map(p => {
        const body = p.text.split(/(\b[A-Za-z]{4,}\b)/g).map(tok => {
          if (!/^[A-Za-z]{4,}$/.test(tok)) return escapeHtml(tok)
          const low = tok.toLowerCase()
          const cls = dPickedWords.has(low) ? 'rw-tok rw-picked' : (dRecSet.has(low) ? 'rw-tok rw-rec' : 'rw-tok')
          return `<span class="${cls}" data-dk-rword="${low}">${escapeHtml(tok)}</span>`
        }).join('')
        return `<p class="cr-para"><span class="cr-pnum">¶${p.index}</span>${body}</p>`
      }).join('')

      const isPdfBook = Boolean(dSelectedBook?.isCustomPdf && Array.isArray(dSelectedBook.pages) && dSelectedBook.pages.length)
      const hasAnalyzableText = isPdfBook || (Boolean(dSelectedBook?.hasFullText) && dChapters.length > 0 && state.districtPlan)

      mainHtml = dCreateSetMode ? (() => {
        const setCls = tClasses.find(c => c.id === dCreateSet.classId) || targetCls
        const setUnits = Array.isArray(setCls?.units) ? setCls.units : []
        const eq = (dCreateSet.existingQ || '').trim().toLowerCase()
        const existingPool = getAllWords().filter(w => !eq || String(w.word || '').toLowerCase().includes(eq) || String(w.def || '').toLowerCase().includes(eq)).slice(0, 48)
        const addedLower = new Set(dCreateSet.words.map(w => String(w.word || '').toLowerCase()))
        const csBookResults = [...BOOKS.searchBooks(dCreateSet.bookQ || ''), ...((dCreateSet.bookQ || '').trim().length >= 2 ? (dCreateSet.bookExt || []) : [])].slice(0, 12)
        return `
        <div class="dk-top">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="app-btn" id="dkCancelCreateSet" style="flex:none;padding:8px 12px">${ms('arrow_back', 'ms-sm')} Back</button>
            <div>
              <div class="app-eyebrow">CUSTOM VOCABULARY SET</div>
              <h1 class="dk-h1" style="font-size:26px">Create a Set</h1>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${dCreateSet.words.length ? `<button type="button" class="app-btn" id="dkCsExportCsvBtn" style="flex:none;padding:9px 14px">${ms('download', 'ms-sm')} Export CSV</button>` : ''}
            <button class="app-btn p" id="dkSaveCreateSet" style="flex:none;padding:9px 18px" ${dCreateSet.busy || !dCreateSet.name.trim() || !dCreateSet.words.length ? 'disabled' : ''}>
              ${ms('check_circle', 'ms-sm')} Create Set (${dCreateSet.words.length})
            </button>
          </div>
        </div>

        <div class="dk-simple-picker">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
              <div class="app-eyebrow">SET DETAILS</div>
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">SET TITLE</div>
                  <input class="app-input" id="dkCsName" placeholder="e.g. Week 4 Vocabulary" value="${escapeHtml(dCreateSet.name)}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">ASSIGN TO CLASS</div>
                  <select class="app-select" id="dkCsClassSel">
                    ${tClasses.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === setCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="name-row">
                ${setUnits.length ? `
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">SYLLABUS GROUP</div>
                    <select class="app-select" id="dkCsUnitSel">
                      <option value="">General / No group</option>
                      ${setUnits.map(u => `<option value="${escapeHtml(u.id)}" ${dCreateSet.unitId === u.id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`).join('')}
                    </select>
                  </div>
                ` : `
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DESCRIPTION (OPTIONAL)</div>
                    <input class="app-input" id="dkCsDesc" placeholder="Short note or unit focus..." value="${escapeHtml(dCreateSet.description)}">
                  </div>
                `}
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DUE DATE (OPTIONAL)</div>
                  <input class="app-input" id="dkCsDue" type="date" value="${escapeHtml(dCreateSet.dueDate)}">
                </div>
              </div>
              ${setUnits.length ? `
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DESCRIPTION (OPTIONAL)</div>
                  <input class="app-input" id="dkCsDesc" placeholder="Short note or unit focus..." value="${escapeHtml(dCreateSet.description)}">
                </div>
              ` : ''}
            </div>

            <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
              <div class="app-eyebrow">ADD WORDS</div>
              <div class="cs-mode-tabs">
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'list' ? 'on' : ''}" data-dk-cstab="list">${ms('format_list_bulleted', 'ms-xs')} From List</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'manual' ? 'on' : ''}" data-dk-cstab="manual">${ms('edit_note', 'ms-xs')} Manual</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'csv' ? 'on' : ''}" data-dk-cstab="csv">${ms('upload_file', 'ms-xs')} Import CSV</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'book' ? 'on' : ''}" data-dk-cstab="book">${ms('menu_book', 'ms-xs')} From Book</button>
                <button type="button" class="cs-mode-tab ${dCreateSet.tab === 'existing' ? 'on' : ''}" data-dk-cstab="existing">${ms('playlist_add', 'ms-xs')} Existing</button>
              </div>

              ${dCreateSet.tab === 'list' ? `
                <div class="app-pos" style="font-size:12px;line-height:1.45">Enter one word per line. Plain words auto-fetch definitions and generate example sentences in one batch. Add <b>- definition</b> to supply your own definition.</div>
                <textarea class="app-textarea" id="dkCsPasteInp" style="min-height:148px" placeholder="Pragmatic&#10;Ephemeral&#10;Ubiquitous - present, appearing, or found everywhere">${escapeHtml(dCreateSet.pasteInp)}</textarea>
                <button type="button" class="app-btn p" id="dkCsImportBtn" style="align-self:flex-start;padding:9px 18px" ${dCreateSet.busy ? 'disabled' : ''}>
                  ${ms('add_circle', 'ms-sm')} ${dCreateSet.busy ? 'Building Words...' : 'Build Words from List'}
                </button>
              ` : dCreateSet.tab === 'manual' ? `
                <div class="name-row">
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">WORD</div>
                    <input class="app-input" id="dkCsWordInp" placeholder="e.g. Pragmatic" value="${escapeHtml(dCreateSet.wordInp)}">
                  </div>
                  <div>
                    <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">PART OF SPEECH</div>
                    <select class="app-select" id="dkCsPosSel">
                      <option value="" ${!dCreateSet.posSel ? 'selected' : ''}>Auto-detect</option>
                      <option value="n." ${dCreateSet.posSel === 'n.' ? 'selected' : ''}>Noun (n.)</option>
                      <option value="v." ${dCreateSet.posSel === 'v.' ? 'selected' : ''}>Verb (v.)</option>
                      <option value="adj." ${dCreateSet.posSel === 'adj.' ? 'selected' : ''}>Adjective (adj.)</option>
                      <option value="adv." ${dCreateSet.posSel === 'adv.' ? 'selected' : ''}>Adverb (adv.)</option>
                      <option value="prep." ${dCreateSet.posSel === 'prep.' ? 'selected' : ''}>Preposition (prep.)</option>
                      <option value="conj." ${dCreateSet.posSel === 'conj.' ? 'selected' : ''}>Conjunction (conj.)</option>
                      <option value="interj." ${dCreateSet.posSel === 'interj.' ? 'selected' : ''}>Interjection (interj.)</option>
                      <option value="phrase" ${dCreateSet.posSel === 'phrase' ? 'selected' : ''}>Phrase / Idiom</option>
                      <option value="other" ${dCreateSet.posSel === 'other' ? 'selected' : ''}>Other...</option>
                    </select>
                  </div>
                </div>
                <div id="dkCsPosOtherWrap" style="${dCreateSet.posSel === 'other' ? '' : 'display:none'}">
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">CUSTOM PART OF SPEECH</div>
                  <input class="app-input" id="dkCsPosOther" placeholder="e.g. pron., aux. v., prefix" value="${escapeHtml(dCreateSet.posOther || '')}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DEFINITION (AUTO-FILLS IF BLANK)</div>
                  <input class="app-input" id="dkCsDefInp" placeholder="Optional custom definition..." value="${escapeHtml(dCreateSet.defInp)}">
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                    <span class="app-pos" style="font-size:11.5px">EXAMPLE / QUOTE (OPTIONAL)</span>
                    <button type="button" class="chip-btn" id="dkCsGenExBtn" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate</button>
                  </div>
                  <input class="app-input" id="dkCsQuoteInp" placeholder="Optional example sentence..." value="${escapeHtml(dCreateSet.quoteInp)}">
                </div>
                <button type="button" class="app-btn p" id="dkCsAddWordBtn" style="align-self:flex-start;padding:9px 16px" ${dCreateSet.busy ? 'disabled' : ''}>
                  ${ms('add_circle', 'ms-sm')} ${dCreateSet.busy ? 'Looking Up...' : 'Add Word'}
                </button>
              ` : dCreateSet.tab === 'csv' ? `
                <div class="app-pos" style="font-size:12px;line-height:1.45">Upload a shared Vocabulum <b>.csv</b> file (columns: <b>word, pos, definition, example</b>) or paste CSV rows below. Missing definitions and examples fill in automatically.</div>
                <label class="cb-pdf-drop" style="padding:11px 14px">
                  <input type="file" id="dkCsCsvFile" accept=".csv,text/csv" style="display:none">
                  <div style="display:flex;align-items:center;gap:9px">
                    ${ms('upload_file', 'ms-sm')}
                    <span style="font-weight:600;font-size:13px">Choose .csv File</span>
                  </div>
                  <span class="chip-btn">Browse</span>
                </label>
                <textarea class="app-textarea" id="dkCsCsvInp" style="min-height:100px;font-family:'Geist Mono',monospace;font-size:12px" placeholder="word,pos,definition,example&#10;Pragmatic,adj.,&quot;dealing with things sensibly&quot;,&quot;She took a pragmatic approach to the project.&quot;">${escapeHtml(dCreateSet.csvInp || '')}</textarea>
                <button type="button" class="app-btn p" id="dkCsCsvImportBtn" style="align-self:flex-start;padding:9px 16px" ${dCreateSet.busy ? 'disabled' : ''}>
                  ${ms('upload', 'ms-sm')} ${dCreateSet.busy ? 'Importing CSV...' : 'Import CSV'}
                </button>
              ` : dCreateSet.tab === 'book' ? `
                ${dCreateSet.bookSel ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0">
                      <img src="${escapeHtml(BOOKS.getBookCover(dCreateSet.bookSel, setCls?.color))}" style="width:32px;height:46px;object-fit:cover;border-radius:5px;border:1px solid var(--line)" alt="">
                      <div style="min-width:0">
                        <div class="serif" style="font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(dCreateSet.bookSel.title)}</div>
                        <div class="app-pos" style="font-size:11.5px">${escapeHtml(dCreateSet.bookSel.author || '')}</div>
                      </div>
                    </div>
                    <button type="button" class="chip-btn" id="dkCsBookClearBtn">Change Book</button>
                  </div>
                  ${dCreateSet.bookChs.length ? `
                    <div class="name-row">
                      <select class="app-select" id="dkCsBookChSel">
                        ${dCreateSet.bookChs.map((c, ci) => `<option value="${ci}" ${ci === dCreateSet.bookChIdx ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
                      </select>
                      <select class="app-select" id="dkCsBookLimitSel">
                        ${[6, 10, 15, 20].map(n => `<option value="${n}" ${(dCreateSet.bookLimit || 10) === n ? 'selected' : ''}>Top ${n} words</option>`).join('')}
                      </select>
                    </div>
                    <button type="button" class="app-btn p" id="dkCsBookPullBtn" style="align-self:flex-start;padding:9px 16px" ${dCreateSet.busy ? 'disabled' : ''}>
                      ${ms('auto_awesome', 'ms-sm')} ${dCreateSet.busy ? 'Pulling Words...' : 'Pull Words into Set'}
                    </button>
                  ` : `<div class="app-pos" style="font-size:12.5px">This book does not have full text attached. Pick a public-domain classic or upload a PDF in <b>Create Book</b>.</div>`}
                ` : `
                  <input class="app-input" id="dkCsBookSearchInp" placeholder="Search books or authors..." value="${escapeHtml(dCreateSet.bookQ || '')}">
                  ${dCreateSet.bookBusy ? `<div class="app-pos" style="font-size:12px"><span class="search-dots">Searching</span></div>` : ''}
                  <div class="cb-lookup-list" style="max-height:240px">
                    ${csBookResults.map((b, bi) => `
                      <button type="button" class="cb-lookup-item" data-dk-csbookpick="${bi}">
                        <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
                        <div style="min-width:0;flex:1">
                          <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                          <div class="app-pos" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author || '')}${b.hasFullText ? ' · Full Text' : ''}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                `}
              ` : `
                <input class="app-input" id="dkCsExistingQ" placeholder="Filter existing words..." value="${escapeHtml(dCreateSet.existingQ || '')}">
                <div class="dk-word-chip-cloud" style="max-height:220px;overflow-y:auto">
                  ${existingPool.map(w => `
                    <button type="button" class="dk-word-chip ${addedLower.has(String(w.word || '').toLowerCase()) ? 'on' : ''}" data-dk-cspick="${escapeHtml(w.id)}">${escapeHtml(w.word)}</button>
                  `).join('')}
                </div>
              `}
            </div>
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="app-eyebrow">Words in Set (${dCreateSet.words.length})</div>
              ${dCreateSet.words.some(w => w.def && !w.quote) ? `<button type="button" class="chip-btn" id="dkCsBatchExBtn" style="padding:4px 10px;font-size:11.5px" ${dCreateSet.busy ? 'disabled' : ''}>${ms('format_quote', 'ms-xs')} ${dCreateSet.busy ? 'Generating...' : 'Fill Missing Examples'}</button>` : ''}
            </div>
            ${dCreateSet.words.length ? `
              <div class="app-list" style="max-height:540px;overflow-y:auto;padding-right:4px">
                ${dCreateSet.words.map((w, idx) => {
                  const isEd = dCreateSet.editingIdx === idx
                  if (isEd) {
                    return `
                      <div style="border:1.5px solid var(--red);border-radius:12px;padding:12px;background:var(--inset);display:flex;flex-direction:column;gap:8px">
                        <div class="name-row">
                          <input class="app-input" id="dkCsEdWord" value="${escapeHtml(w.word || '')}" placeholder="Word">
                          <input class="app-input" id="dkCsEdPos" value="${escapeHtml(w.pos || '')}" placeholder="PoS (e.g. adj., n.)">
                        </div>
                        <textarea class="app-textarea" id="dkCsEdDef" style="min-height:60px" placeholder="Definition">${escapeHtml(w.def || '')}</textarea>
                        <textarea class="app-textarea" id="dkCsEdQuote" style="min-height:54px" placeholder="Example sentence (optional)">${escapeHtml(w.quote || '')}</textarea>
                        <div style="display:flex;justify-content:flex-end;gap:6px">
                          <button type="button" class="chip-btn" id="dkCsEdCancel">Cancel</button>
                          <button type="button" class="app-btn p" id="dkCsEdSave" style="flex:none;padding:6px 14px;font-size:12.5px">${ms('check', 'ms-xs')} Save</button>
                        </div>
                      </div>
                    `
                  }
                  return `
                    <div class="gen-word-row" style="align-items:flex-start">
                      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px">
                        <div style="display:flex;align-items:baseline;gap:6px">
                          <span class="serif" style="font-size:16px">${escapeHtml(w.word)}</span>
                          ${w.pos ? `<span class="app-pos">${escapeHtml(w.pos)}</span>` : ''}
                        </div>
                        <div style="font-size:12.5px;line-height:1.4;color:var(--ink)">${escapeHtml(w.def || 'No definition yet')}</div>
                        ${w.quote ? `<div class="app-pos" style="font-size:11.5px;font-style:italic;margin-top:2px">"${escapeHtml(w.quote)}"</div>` : ''}
                      </div>
                      <div style="display:flex;gap:5px;flex:none;margin-top:2px">
                        <button type="button" class="speak-btn" data-dk-csedit="${idx}" style="width:30px;height:30px" title="Edit word" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                        <button type="button" class="sq-del-btn icon-only" data-dk-csdel="${idx}" aria-label="Remove word">${ms('delete', 'ms-xs')}</button>
                      </div>
                    </div>
                  `
                }).join('')}
              </div>
            ` : `<div class="app-pos" style="padding:24px 0;text-align:center">Add words on the left from a list, manually, CSV, book, or existing class words.</div>`}
          </div>
        </div>
      `
      })() : dCreateBookMode ? `
        <div class="dk-top">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="app-btn" id="dkCancelCreateBook" style="flex:none;padding:8px 12px">${ms('arrow_back', 'ms-sm')} Back</button>
            <div>
              <div class="app-eyebrow">CUSTOM BOOK</div>
              <h1 class="dk-h1" style="font-size:26px">Create a Book</h1>
            </div>
          </div>
          <button class="app-btn p" id="dkCreateBookContinue" style="flex:none;padding:9px 18px" ${dCreateBook.analyzing || !dCreateBook.title.trim() ? 'disabled' : ''}>
            ${ms('arrow_forward', 'ms-sm')} Continue to Words
          </button>
        </div>

        <div class="app-card" style="display:flex;flex-direction:column;gap:18px;max-width:860px">
          <div class="cb-grid">
            <div style="display:flex;flex-direction:column;gap:8px;align-items:stretch">
              <label class="cb-cover-box" title="Click to upload book cover image" style="border-style:${dCreateBook.cover ? 'solid' : 'solid'}">
                <input type="file" id="dkCbCoverFile" accept="image/*" style="display:none">
                <img id="dkCbCoverPreview" src="${escapeHtml(dCreateBook.cover || BOOKS.generateGenericBookCover(dCreateBook.title, dCreateBook.author, targetCls?.color))}" alt="">
              </label>
              <div style="display:flex;gap:6px">
                <button type="button" class="chip-btn" id="dkCbUploadCoverBtn" style="flex:1;justify-content:center;font-size:11.5px;padding:5px 8px">${ms('upload', 'ms-xs')} ${dCreateBook.cover ? 'Replace' : 'Upload'}</button>
                ${dCreateBook.cover ? `<button type="button" class="chip-btn" id="dkCbRemoveCoverBtn" style="flex:1;justify-content:center;font-size:11.5px;padding:5px 8px;color:var(--red)">${ms('delete_outline', 'ms-xs')} Remove</button>` : ''}
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px">
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:5px">BOOK TITLE</div>
                  <input class="app-input" id="dkCbTitle" placeholder="e.g. The Outsiders" value="${escapeHtml(dCreateBook.title)}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px">AUTHOR (OPTIONAL)</div>
                  <input class="app-input" id="dkCbAuthor" placeholder="e.g. S. E. Hinton" value="${escapeHtml(dCreateBook.author)}">
                </div>
              </div>

              <div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:8px">
                <div class="app-eyebrow set-label">${ms('search', 'ms-xs')} Book Lookup</div>
                <input class="app-input" id="dkCbLookupInp" placeholder="Search for a book cover and title..." value="${escapeHtml(dCreateBook.lookupQ)}">
                ${dCreateBook.lookupBusy ? `<div class="app-pos" style="font-size:12px"><span class="search-dots">Searching</span></div>` : ''}
                ${dCreateBook.lookupRes.length ? `
                  <div class="cb-lookup-list">
                    ${dCreateBook.lookupRes.slice(0, 6).map((b, idx) => `
                      <button type="button" class="cb-lookup-item" data-dk-cblookup="${idx}">
                        <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
                        <div style="min-width:0;flex:1">
                          <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                          <div class="app-pos" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author || '')}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          </div>

          <div style="border-top:1px solid var(--line);padding-top:14px;display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow set-label">${ms('picture_as_pdf', 'ms-xs')} Book PDF (Auto-Sort Chapters &amp; Pages)</div>
            <label class="cb-pdf-drop">
              <input type="file" id="dkCbPdfFile" accept=".pdf,application/pdf" style="display:none">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                ${ms('upload_file', 'ms-md')}
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:13.5px">${dCreateBook.analyzing ? `<span class="search-dots">${escapeHtml(dCreateBook.progress || 'Analyzing PDF')}</span>` : (dCreateBook.pdfName ? escapeHtml(dCreateBook.pdfName) : 'Upload a PDF of the book')}</div>
                  <div class="app-pos" style="font-size:12px">${dCreateBook.numPages ? `${dCreateBook.numPages} page${dCreateBook.numPages === 1 ? '' : 's'} · ${dCreateBook.chapters.length} chapter${dCreateBook.chapters.length === 1 ? '' : 's'} detected` : 'We sort it by chapter and page so you can pull words from any section.'}</div>
                </div>
              </div>
              <span class="chip-btn">${dCreateBook.pdfName ? 'Replace PDF' : 'Choose PDF'}</span>
            </label>
          </div>
        </div>
      ` : dSelectedBook ? `
        <div class="dk-top">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="app-btn" id="dkBackBooks" style="flex:none;padding:8px 12px">${ms('arrow_back', 'ms-sm')} Library</button>
            <img src="${escapeHtml(BOOKS.getBookCover(dSelectedBook, targetCls?.color))}" style="width:40px;height:56px;object-fit:cover;border-radius:7px;border:1px solid var(--line)" alt="">
            <div>
              <div class="app-eyebrow">${escapeHtml(dSelectedBook.author || 'Custom Book')}${isPdfBook ? ` · ${dSelectedBook.numPages} PAGES` : ''}</div>
              <h1 class="dk-h1" style="font-size:26px">${escapeHtml(dSelectedBook.title)}</h1>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select class="app-select" id="dkTargetClsSel" style="width:auto">
              ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
            </select>
            ${!isPdfBook && hasAnalyzableText ? `
              <select class="app-select" id="dkChSel" style="width:auto">
                ${dChapters.map((c, idx) => `<option value="${idx}" ${idx === dChapterIdx ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
              </select>
            ` : ''}
          </div>
        </div>
        ${syncedPeers.length ? `<div class="app-pos set-label" style="color:var(--red);margin-top:-6px">${ms('sync', 'ms-xs')} Changes also sync to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}

        <div class="dk-simple-picker">
          <div class="app-card" style="display:flex;flex-direction:column;gap:14px">
            ${hasAnalyzableText ? `
              ${isPdfBook ? `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div class="app-seg" style="min-width:220px">
                    <button type="button" class="${dPdfScope === 'chapters' ? 'on' : ''}" data-dk-pdfscope="chapters">${ms('menu_book', 'ms-xs')} Chapters</button>
                    <button type="button" class="${dPdfScope === 'pages' ? 'on' : ''}" data-dk-pdfscope="pages">${ms('find_in_page', 'ms-xs')} Page Numbers</button>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px">
                    <select class="app-select" id="dkWordCountSel" style="width:auto;padding:7px 10px;font-size:12.5px">
                      ${[6, 10, 15, 20].map(n => `<option value="${n}" ${dWordCount === n ? 'selected' : ''}>Top ${n} words</option>`).join('')}
                    </select>
                    <button type="button" class="app-btn p" id="dkAutoGen" style="flex:none;padding:8px 14px" ${dBusy ? 'disabled' : ''}>${ms('auto_awesome', 'ms-xs')} ${dBusy ? 'Finding...' : 'Pull Words'}</button>
                  </div>
                </div>
                ${dPdfScope === 'chapters' ? `
                  <div>
                    <div class="app-pos" style="font-size:12px;margin-bottom:8px">Pick one or more chapters:</div>
                    <div class="dk-word-chip-cloud">
                      ${dChapters.map((ch, idx) => `
                        <button type="button" class="dk-word-chip ${dPdfSelectedChIdxs.has(idx) ? 'on' : ''}" data-dk-pdfch="${idx}">${escapeHtml(ch.label)}</button>
                      `).join('')}
                    </div>
                  </div>
                ` : `
                  <div>
                    <div class="app-pos" style="font-size:12px;margin-bottom:6px">Enter page number(s) from 1 to ${dSelectedBook.numPages} (e.g. 12, 14-18, 25):</div>
                    <input class="app-input" id="dkPdfPagesInp" placeholder="e.g. 1-5, 12, 18-22" value="${escapeHtml(dPdfPagesInp)}">
                  </div>
                `}
              ` : `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div class="app-eyebrow set-label">${ms('auto_awesome', 'ms-xs')} Suggested Words</div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <select class="app-select" id="dkWordCountSel" style="width:auto;padding:7px 10px;font-size:12.5px">
                      ${[6, 10, 15, 20].map(n => `<option value="${n}" ${dWordCount === n ? 'selected' : ''}>Top ${n} words</option>`).join('')}
                    </select>
                    <button type="button" class="app-btn p" id="dkAutoGen" style="flex:none;padding:8px 14px" ${dBusy ? 'disabled' : ''}>${ms('auto_awesome', 'ms-xs')} ${dBusy ? 'Finding...' : 'Auto-Pick'}</button>
                  </div>
                </div>
              `}

              ${dRecSet.size ? `
                <div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:8px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <div class="app-pos" style="font-size:12px">Tap any words below to add them:</div>
                    ${dPickedWords.size ? `<button type="button" class="app-btn p" id="dkUsePicked" style="flex:none;padding:6px 12px;font-size:12.5px" ${dBusy ? 'disabled' : ''}>${dBusy ? 'Loading...' : `Add Selected (${dPickedWords.size})`}</button>` : ''}
                  </div>
                  <div class="dk-word-chip-cloud">
                    ${[...dRecSet].slice(0, 28).map(w => `
                      <button type="button" class="dk-word-chip ${dPickedWords.has(w) ? 'on' : ''}" data-dk-rchip="${escapeHtml(w)}">${escapeHtml(w[0].toUpperCase() + w.slice(1))}</button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${dParagraphs.length ? `
                <div style="border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:8px">
                  <button type="button" class="chip-btn" id="dkTogglePassage" style="align-self:flex-start">${ms(dShowPassage ? 'expand_less' : 'menu_book', 'ms-xs')} ${dShowPassage ? 'Hide Passage Text' : 'Browse Passage Text'}</button>
                  ${dShowPassage ? `<div class="chapter-reader" id="dkReaderBox" style="max-height:360px">${renderReader()}</div>` : ''}
                </div>
              ` : ''}
            ` : `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <div class="app-eyebrow set-label">${ms('edit_note', 'ms-xs')} Add Words Manually</div>
                <label class="chip-btn" style="cursor:pointer">
                  <input type="file" id="dkAttachPdfFile" accept=".pdf,application/pdf" style="display:none">
                  ${ms('picture_as_pdf', 'ms-xs')} Upload PDF Instead
                </label>
              </div>
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:5px">WORD</div>
                  <input class="app-input" id="dkFreeWord" placeholder="e.g. Supercilious">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:5px">CHAPTER / PAGE</div>
                  <input class="app-input" id="dkFreeLoc" placeholder="e.g. Ch. 1 · p. 7">
                </div>
              </div>
              <div>
                <div class="app-pos" style="margin-bottom:5px">BOOK QUOTE (OPTIONAL)</div>
                <textarea class="app-textarea" id="dkFreeQuote" placeholder="Paste or type a quote from ${escapeHtml(dSelectedBook.title)}..." style="min-height:80px"></textarea>
              </div>
              <button class="app-btn p" id="dkFreeAddBtn" style="align-self:flex-start;padding:9px 16px" ${dBusy ? 'disabled' : ''}>${ms('add_circle', 'ms-sm')} ${dBusy ? 'Looking Up...' : 'Add Word'}</button>
            `}
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow">Words to Assign (${dSelWordIds.size})</div>
            ${dGenWords.length ? `
              <div class="app-list" style="max-height:420px;overflow-y:auto">
                ${dGenWords.map(w => {
                  const on = dSelWordIds.has(w.id)
                  return `
                    <div class="gen-word-row">
                      <button class="gen-word-chk ${on ? 'on' : ''}" data-dk-gchk="${w.id}">${on ? ms('check', 'ms-xs') : ''}</button>
                      <div style="flex:1;min-width:0">
                        <div class="serif" style="font-size:16px">${escapeHtml(w.word)} <span class="app-pos">${escapeHtml(w.pos)}</span></div>
                        <div style="font-size:12.5px;margin-top:2px">${escapeHtml(w.def)}</div>
                      </div>
                      <button type="button" class="sq-del-btn icon-only" data-dk-delgenw="${escapeHtml(w.id)}" title="Remove word" aria-label="Remove word">${ms('delete', 'ms-xs')}</button>
                    </div>
                  `
                }).join('')}
              </div>
              <div>
                <div class="app-pos" style="margin-bottom:4px">DUE DATE (OPTIONAL)</div>
                <input class="app-input" id="dkDueDateInp" type="date">
              </div>
              <button class="app-btn saved" id="dkAssignBtn" style="width:100%">${ms('check_circle', 'ms-sm')} Assign to ${syncedTargets.length > 1 ? `${syncedTargets.length} Synced Classes` : escapeHtml(targetCls?.name || 'Class')}</button>
            ` : `<div class="app-pos" style="padding:18px 0">Pick words on the left or click Pull Words to review and assign them.</div>`}
          </div>
        </div>
      ` : `
        <div class="dk-top">
          <div>
            <div class="app-eyebrow">TEACHER STUDIO</div>
            <h1 class="dk-h1">Create</h1>
          </div>
          <input class="app-input" id="dkBookSearch" placeholder="Search books or authors..." value="${escapeHtml(desktopBookQuery)}" style="width:280px">
        </div>
        <div class="create-hub-grid">
          <button type="button" class="app-card create-hub-card" id="dkHubCreateWord">
            <span class="create-hub-ic">${ms('spellcheck', 'ms-md')}</span>
            <div style="text-align:left">
              <div class="serif" style="font-size:18px;font-weight:600">Create Word</div>
              <div class="app-pos" style="font-size:12px;margin-top:2px">Add a single word with auto-definition and example to a class.</div>
            </div>
          </button>
          <button type="button" class="app-card create-hub-card" id="dkOpenCreateSet">
            <span class="create-hub-ic">${ms('style', 'ms-md')}</span>
            <div style="text-align:left">
              <div class="serif" style="font-size:18px;font-weight:600">Create Set</div>
              <div class="app-pos" style="font-size:12px;margin-top:2px">Build a study set from a list, manual entries, CSV, book, or existing words.</div>
            </div>
          </button>
          <button type="button" class="app-card create-hub-card" id="dkOpenCreateBook">
            <span class="create-hub-ic">${ms('menu_book', 'ms-md')}</span>
            <div style="text-align:left">
              <div class="serif" style="font-size:18px;font-weight:600">Create Book Set</div>
              <div class="app-pos" style="font-size:12px;margin-top:2px">Upload a PDF or custom book cover and pull chapter vocabulary.</div>
            </div>
          </button>
        </div>
        <div class="app-eyebrow" style="color:var(--mute);margin-top:6px">OR PICK FROM BOOK LIBRARY</div>
        ${dExtBusy ? `<div class="app-pos" style="font-size:12.5px"><span class="search-dots">Searching</span></div>` : ''}
        <div class="dk-word-grid">
          ${results.map((b, i) => `
            <button class="book-pick-row" data-dk-bpick="${i}">
              <img src="${escapeHtml(BOOKS.getBookCover(b))}" alt="">
              <div style="flex:1;min-width:0">
                <div class="app-eyebrow">${escapeHtml(b.subject || 'Book')} · ${b.hasFullText ? 'FULL TEXT' : 'COVER & MANUAL WORDS'}</div>
                <div class="w" style="font-size:16px;font-weight:600;margin-top:2px">${escapeHtml(b.title)}</div>
                <div class="s" style="font-size:12px;color:var(--mute)">${escapeHtml(b.author)}${b.year ? ` · ${b.year}` : ''}</div>
              </div>
            </button>
          `).join('')}
        </div>
      `
    } else {
      mainHtml = `
        <div class="dk-top"><h1 class="dk-h1">Custom Class Words</h1></div>
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow">Add Custom Word</div>
            <select class="app-select" id="dkWClsSel">
              ${tClasses.map(c => `<option value="${c.id}" ${c.id === targetCls?.id ? 'selected' : ''}>${escapeHtml(c.name)}${state.districtPlan && getSyncedClasses(c.id).length > 1 ? ' (Synced)' : ''}</option>`).join('')}
            </select>
            ${syncedPeers.length ? `<div class="app-pos set-label" style="color:var(--red)">${ms('sync', 'ms-xs')} Mirrors to ${escapeHtml(syncedPeers.map(p => p.name).join(', '))}</div>` : ''}
            <input class="app-input" id="dkWWord" placeholder="Word (auto-fills definition if blank)">
            <input class="app-input" id="dkWDef" placeholder="Definition (optional)">
            <input class="app-input" id="dkWSyn" placeholder="Simpler synonyms (optional)">
            <button class="app-btn saved" id="dkWAddBtn" style="width:100%">${ms('add_circle', 'ms-sm')} Add Word</button>
          </div>
          <div class="app-list">
            ${state.customWords.length ? state.customWords.map(w => `
              <div class="app-item" style="cursor:default">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(w.word)}</div>
                  <div class="s">${escapeHtml(w.source || 'Class')} · ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                </div>
                <div style="display:flex;gap:8px;align-items:center">
                  <button type="button" class="speak-btn" data-dk-editword="${escapeHtml(w.id)}" style="width:32px;height:32px" title="Edit word" aria-label="Edit word">${ms('edit', 'ms-xs')}</button>
                  <button class="sq-del-btn" data-dk-delw="${w.id}" aria-label="Delete word">${ms('delete', 'ms-xs')} Delete</button>
                </div>
              </div>
            `).join('') : `<div class="app-card" style="color:var(--mute)">No custom words added yet.</div>`}
          </div>
        </div>
      `
    }
  }

