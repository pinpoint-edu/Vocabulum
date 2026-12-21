function renderCurriculumPane() {
  const pane = document.getElementById('pane-curriculum')
  const studentClasses = getStudentClasses()
  const openCls = openStudentClassId ? studentClasses.find(c => c.id === openStudentClassId) : null
  const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

  if (openCls) {
    const metaBits = [openCls.teacherName, openCls.period, openCls.room, openCls.subject].filter(Boolean).join(' · ')
    const clsWordIds = openCls.recentWords.map(w => w.id)
    const themeKey = openCls.color || gcThemes[Math.max(0, studentClasses.findIndex(c => c.id === openCls.id)) % gcThemes.length]
    const isArch = (state.archivedClassIds || []).includes(openCls.id)

    pane.innerHTML = `
      ${ptrMarkup()}
      <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:14px">
      <div class="app-head">
        <button class="detail-back" id="stuBackClasses" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>All Classes</button>
        <div class="cls-dots-wrap">
          <button class="cls-dots-btn" data-cls-menu-btn="${escapeHtml(openCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
          <div class="cls-dots-menu" data-cls-menu="${escapeHtml(openCls.id)}">
            <button type="button" class="danger" data-leave-scls="${escapeHtml(openCls.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
          </div>
        </div>
      </div>

      <div class="stu-cls-hero ${escapeHtml(themeKey)}">
        <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${escapeHtml(state.profile.school ? schoolAbbrev(state.profile.school) : 'CLASS')} · ${(openCls.sets || []).length} SET${(openCls.sets || []).length === 1 ? '' : 'S'} · ${openCls.books.length} BOOK${openCls.books.length === 1 ? '' : 'S'}</div>
        <div class="serif" style="font-size:26px;line-height:1.15;color:#fff;margin:3px 0 4px">${escapeHtml(openCls.name)}</div>
        ${metaBits ? `<div style="font-size:12.5px;color:rgba(255,255,255,.88)">${escapeHtml(metaBits)}</div>` : ''}
        ${clsWordIds.length ? `
          <div class="app-btns" style="margin-top:12px">
            <button class="app-btn" id="currFlashcardsBtn" style="background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.32);color:#fff">${ms('style', 'ms-sm')} Flashcards</button>
            <button class="app-btn" id="currQuizBtn" style="background:#fff;border-color:#fff;color:#1e1814">${ms('quiz', 'ms-sm')} Quiz (${clsWordIds.length})</button>
          </div>
        ` : ''}
        <div class="dk-gc-tabs" style="margin-top:12px">
          <button class="${phoneStuClassTab === 'sets' ? 'on' : ''}" data-pcls-tab="sets">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
          <button class="${phoneStuClassTab === 'words' ? 'on' : ''}" data-pcls-tab="words">${ms('spellcheck', 'ms-xs')} Words (${openCls.recentWords.length})</button>
          <button class="${phoneStuClassTab === 'people' ? 'on' : ''}" data-pcls-tab="people">${ms('groups', 'ms-xs')} People (${(openCls.roster || []).length + 1})</button>
        </div>
      </div>

      ${phoneStuClassTab === 'sets' ? `
        ${(() => {
          const allUnits = Array.isArray(openCls.units) ? openCls.units : []
          const activeUnits = allUnits.filter(u => u.active)
          const useCustomUnits = allUnits.length > 0
          const activeIds = new Set(activeUnits.map(u => u.id))
          const autoBookTabs = !useCustomUnits && openCls.books.length > 1
            ? openCls.books.map(b => ({ id: 'bk:' + b.id, name: b.title }))
            : []
          const stuTabs = useCustomUnits ? activeUnits : autoBookTabs
          if (phoneStuUnitTab !== 'all' && !stuTabs.some(t => t.id === phoneStuUnitTab)) phoneStuUnitTab = 'all'
          let visSets = openCls.sets || []
          let visBooks = openCls.books || []
          if (useCustomUnits) {
            visSets = visSets.filter(s => !s.unitId || activeIds.has(s.unitId))
            visBooks = visBooks.filter(b => !b.unitId || activeIds.has(b.unitId))
            if (phoneStuUnitTab !== 'all') {
              visSets = visSets.filter(s => s.unitId === phoneStuUnitTab)
              visBooks = visBooks.filter(b => b.unitId === phoneStuUnitTab)
            }
          } else if (phoneStuUnitTab.startsWith('bk:')) {
            const bid = phoneStuUnitTab.slice(3)
            visBooks = visBooks.filter(b => b.id === bid)
            visSets = []
          }
          return `
            ${stuTabs.length ? `
              <div class="unit-pill-bar">
                <button class="unit-tab ${phoneStuUnitTab === 'all' ? 'on' : ''}" data-pcls-unit="all">All</button>
                ${stuTabs.map(t => `<button class="unit-tab ${phoneStuUnitTab === t.id ? 'on' : ''}" data-pcls-unit="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`).join('')}
              </div>
            ` : ''}
            ${visSets.length ? `
              <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${visSets.length})</div>
              <div style="display:flex;flex-direction:column;gap:10px">
                ${visSets.map(s => `
                  <div class="app-card shared-set-card">
                    <div class="shared-set-head">
                      <div style="min-width:0;flex:1">
                        <div class="shared-set-title serif">${escapeHtml(s.name)}</div>
                        <div class="shared-set-meta">
                          <span class="shared-set-pill">${(s.words || []).length} word${(s.words || []).length === 1 ? '' : 's'}</span>
                          ${s.dueDate ? `<span class="shared-set-due">Due ${escapeHtml(formatDueDate(s.dueDate))}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    ${s.description ? `<div class="app-pos" style="font-size:12.5px;line-height:1.4">${escapeHtml(s.description)}</div>` : ''}
                    ${(s.words || []).length ? `
                      <div class="shared-set-chips">
                        ${s.words.slice(0, 6).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                        ${s.words.length > 6 ? `<span class="saved-word-pill" style="opacity:.7">+${s.words.length - 6}</span>` : ''}
                      </div>
                      <div class="shared-set-foot">
                        <div class="app-btns" style="margin-top:0;width:100%">
                          <button type="button" class="app-btn" data-set-fc="${escapeHtml(s.id)}">${ms('style', 'ms-sm')} Flashcards</button>
                          <button type="button" class="app-btn p" data-set-qz="${escapeHtml(s.id)}">${ms('quiz', 'ms-sm')} Quiz</button>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${visBooks.length ? `
              <div class="app-eyebrow" style="color:var(--mute)">Books in ${escapeHtml(openCls.name)} (${visBooks.length})</div>
              <div class="cls-hscroll-row">
                ${visBooks.map(b => `
                  <div class="app-card cls-hbook-card shared-set-card">
                    <div class="curr-book-top" style="align-items:flex-start">
                      <img class="curr-cover" src="${escapeHtml(BOOKS.getBookCover(b, openCls?.color))}" alt="" style="width:52px;height:74px;border-radius:8px;flex:none">
                      <div style="min-width:0;flex:1">
                        <div class="shared-set-title serif" style="font-size:17.5px">${escapeHtml(b.title)}</div>
                        <div class="app-pos" style="font-size:12px;margin-top:2px">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                        <div class="shared-set-meta">
                          <span class="shared-set-pill">${(b.words || []).length} word${(b.words || []).length === 1 ? '' : 's'}</span>
                          ${b.dueDate ? `<span class="shared-set-due">Due ${escapeHtml(formatDueDate(b.dueDate))}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    ${(b.words || []).length ? `
                      <div class="shared-set-foot">
                        <div class="app-btns" style="margin-top:0;width:100%">
                          <button type="button" class="app-btn" data-bk-fc="${b.id}">${ms('style', 'ms-sm')} Flashcards</button>
                          <button type="button" class="app-btn p" data-bk-qz="${b.id}">${ms('quiz', 'ms-sm')} Quiz</button>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${!visSets.length && !visBooks.length ? `<div class="app-card"><div class="app-pos">No sets or books in this section yet.</div></div>` : ''}
          `
        })()}
      ` : phoneStuClassTab === 'words' ? `
        ${openCls.recentWords.length ? `
          <div class="app-list">
            ${openCls.recentWords.map((w, i) => `
              <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(getScheduledSlotLabel(i))}">
                <div style="min-width:0">
                  <div class="w">${escapeHtml(w.word)} <span class="app-pos" style="font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                  <div class="s">${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}${w.source ? ' · ' + escapeHtml(w.source) : ''}</div>
                </div>
                <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            `).join('')}
          </div>
        ` : `<div class="app-card"><div class="app-pos">No vocabulary words posted in this class yet.</div></div>`}
      ` : `
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="app-eyebrow">Teacher</div>
          <div class="app-item" style="cursor:default">
            <div style="min-width:0">
              <div class="w" style="font-size:16px">${escapeHtml(openCls.teacherName || 'Teacher')}</div>
              <div class="s">${escapeHtml(openCls.subject || openCls.name)}</div>
            </div>
            <span class="app-pill" style="font-size:11px">Teacher</span>
          </div>
        </div>
        <div class="app-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="app-eyebrow">Classmates (${(openCls.roster || []).length})</div>
          ${(openCls.roster || []).length ? `
            <div class="app-list">
              ${openCls.roster.map(s => `
                <div class="app-item" style="cursor:default">
                  <div style="min-width:0">
                    <div class="w" style="font-size:15.5px">${escapeHtml(s.name || s.email || 'Student')}</div>
                    ${s.email ? `<div class="s">${escapeHtml(s.email)}</div>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<div class="app-pos">No classmates listed on the roster yet.</div>`}
        </div>
      `}
      </div>
    `

    pane.querySelector('#stuBackClasses').onclick = () => { openStudentClassId = null; phoneStuClassTab = 'sets'; renderCurriculumPane() }
    pane.querySelectorAll('[data-pcls-tab]').forEach(btn => {
      btn.onclick = () => { phoneStuClassTab = btn.dataset.pclsTab; renderCurriculumPane() }
    })
    pane.querySelectorAll('[data-pcls-unit]').forEach(btn => {
      btn.onclick = () => { phoneStuUnitTab = btn.dataset.pclsUnit; renderCurriculumPane() }
    })
    pane.querySelectorAll('[data-set-fc]').forEach(btn => {
      btn.onclick = () => {
        const s = (openCls.sets || []).find(x => x.id === btn.dataset.setFc)
        if (s) openFlashcards((s.words || []).map(x => x.id), s.name, 0, 0)
      }
    })
    pane.querySelectorAll('[data-set-qz]').forEach(btn => {
      btn.onclick = () => {
        const s = (openCls.sets || []).find(x => x.id === btn.dataset.setQz)
        if (s) openMixedQuiz((s.words || []).map(x => x.id), s.name, 0, 0)
      }
    })
    pane.querySelectorAll('[data-cls-menu-btn]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        const m = pane.querySelector(`[data-cls-menu="${btn.dataset.clsMenuBtn}"]`)
        pane.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
        if (m) m.classList.toggle('open')
      }
    })
    pane.querySelectorAll('[data-leave-scls]').forEach(btn => {
      btn.onclick = e => { e.stopPropagation(); leaveStudentClassById(btn.dataset.leaveScls) }
    })
    const fcBtn = pane.querySelector('#currFlashcardsBtn')
    if (fcBtn) fcBtn.onclick = () => openFlashcards(clsWordIds, openCls.name, 0, 0)
    const qzBtn = pane.querySelector('#currQuizBtn')
    if (qzBtn) qzBtn.onclick = () => openMixedQuiz(clsWordIds, openCls.name, 0, 0)
    pane.querySelectorAll('[data-bk-fc]').forEach(btn => {
      btn.onclick = () => {
        const bk = openCls.books.find(x => x.id === btn.dataset.bkFc)
        if (bk) openFlashcards((bk.words || []).map(x => x.id), bk.title, 0, 0)
      }
    })
    pane.querySelectorAll('[data-bk-qz]').forEach(btn => {
      btn.onclick = () => {
        const bk = openCls.books.find(x => x.id === btn.dataset.bkQz)
        if (bk) openMixedQuiz((bk.words || []).map(x => x.id), bk.title, 0, 0)
      }
    })
    pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
      el.onclick = () => {
        if (Date.now() < suppressClickUntil) return
        openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: clsWordIds, schedLabel: el.dataset.sched })
      }
    })
    bindCommonHandlers(pane, true)
    return
  }

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand">Classes</div>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="gear-btn" id="phoneRefreshClsBtn" aria-label="Refresh classes" style="width:34px;height:34px">${ms('refresh', 'ms-sm')}</button>
        <div class="app-pill ${state.schoolConnected ? '' : 'red'}">${state.profile.school ? escapeHtml(schoolAbbrev(state.profile.school)) : (studentClasses.length ? `${studentClasses.length} JOINED` : 'JOIN')}</div>
      </div>
    </div>

    ${(state.pendingInvites || []).length ? `
      <div class="app-card trouble-card" style="display:flex;flex-direction:column;gap:10px">
        <div class="app-eyebrow set-label" style="color:var(--red)">${ms('mail', 'ms-xs')} Class Invitations (${state.pendingInvites.length})</div>
        ${state.pendingInvites.map(inv => `
          <div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--line)">
            <div>
              <div class="serif" style="font-size:18px;line-height:1.2">${escapeHtml(inv.name)}</div>
              <div class="app-pos">Invited by ${escapeHtml(inv.teacherName || 'Teacher')}${inv.school ? ' · ' + escapeHtml(inv.school) : ''}</div>
            </div>
            <div class="app-btns" style="margin-top:0">
              <button class="app-btn" data-p-declineinv="${escapeHtml(inv.id)}">Decline</button>
              <button class="app-btn p" data-p-acceptinv="${escapeHtml(inv.id)}">${ms('check', 'ms-sm')} Accept</button>
            </div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    ${studentClasses.length ? `
      <div style="display:flex;flex-direction:column;gap:12px">
        ${studentClasses.map((c, idx) => {
          const metaBits = [c.teacherName, c.period, c.room].filter(Boolean).join(' · ')
          return `
            <div class="dk-gc-card" data-open-scls="${escapeHtml(c.id)}" style="cursor:pointer;overflow:visible">
              <div class="dk-gc-card-head ${escapeHtml(c.color || gcThemes[idx % gcThemes.length])}" style="padding:14px 16px;border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                <div style="min-width:0">
                  <div style="font-size:11px;opacity:.88;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(metaBits || 'Class')}</div>
                  <div class="serif" style="font-size:21px;line-height:1.15;color:#fff;margin-top:2px">${escapeHtml(c.name)}</div>
                </div>
                <div class="cls-dots-wrap">
                  <button class="cls-dots-btn on-dark" data-cls-menu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                  <div class="cls-dots-menu" data-cls-menu="${escapeHtml(c.id)}">
                    <button type="button" class="danger" data-leave-scls="${escapeHtml(c.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
                  </div>
                </div>
              </div>
              <div class="dk-gc-card-body" style="padding:12px 14px">
                <div class="app-pos">${c.books.length} book${c.books.length === 1 ? '' : 's'} · ${c.recentWords.length} word${c.recentWords.length === 1 ? '' : 's'}</div>
                ${c.recentWords.length ? `
                  <div class="dk-syn-chips">
                    ${c.recentWords.slice(0, 4).map(w => `<span class="prof-tag">${escapeHtml(w.word)}</span>`).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          `
        }).join('')}
      </div>
    ` : ''}

    <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
      <div class="app-eyebrow">${state.profile.school ? escapeHtml(state.profile.school) : 'JOIN A CLASS'}</div>
      <div class="serif" style="font-size:20px;line-height:1.2">Enter class join code</div>
      <div class="app-pos" style="line-height:1.45">Sync books, recent words, and assignments directly from your teacher.</div>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="joinClassCodeInp" placeholder="Class code (e.g. A7K9P2)" style="text-transform:uppercase">
        <button class="app-btn p" id="joinClassCodeBtn" style="flex:none;padding:0 16px">Join</button>
      </div>
      ${!state.schoolConnected ? `<button class="app-btn" data-action="find-school" style="width:100%">Find &amp; Connect School</button>` : ''}
    </div>

    ${(() => {
      const pack = Array.isArray(BOOKS?.PUBLIC_DOMAIN_PACK) ? BOOKS.PUBLIC_DOMAIN_PACK.slice(0, 8) : []
      return pack.length ? `
        <div class="app-eyebrow set-label" style="color:var(--mute);margin-top:4px">${ms('local_library', 'ms-xs')} Library</div>
        <div class="app-list" style="gap:7px">
          ${pack.map(b => `
            <button type="button" class="app-item" data-phone-libbook="${escapeHtml(b.id)}" style="padding:8px 11px;gap:10px;text-align:left;color:var(--ink)">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                <img src="${escapeHtml(b.cover)}" alt="" loading="lazy" style="width:28px;height:40px;object-fit:cover;border-radius:5px;border:1px solid var(--line);flex:none">
                <div style="min-width:0;flex:1">
                  <div class="serif" style="font-size:14px;line-height:1.2;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                  <div class="app-pos" style="font-size:11.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author)}</div>
                </div>
              </div>
              <span style="color:var(--mute);flex:none">${ms('chevron_right', 'ms-sm')}</span>
            </button>
          `).join('')}
        </div>
      ` : ''
    })()}
  `
  const pRefCls = pane.querySelector('#phoneRefreshClsBtn')
  if (pRefCls) pRefCls.onclick = () => refreshClassesFromRemote()
  pane.querySelectorAll('[data-p-acceptinv]').forEach(btn => {
    btn.onclick = () => acceptClassInvite(btn.dataset.pAcceptinv)
  })
  pane.querySelectorAll('[data-p-declineinv]').forEach(btn => {
    btn.onclick = () => declineClassInvite(btn.dataset.pDeclineinv)
  })
  pane.querySelectorAll('[data-phone-libbook]').forEach(btn => {
    btn.onclick = async () => {
      const book = (BOOKS?.PUBLIC_DOMAIN_PACK || []).find(b => b.id === btn.dataset.phoneLibbook)
      if (!book) return
      const sheet = document.getElementById('sheet')
      const content = document.getElementById('sheetContent')
      const bd = document.getElementById('sheetBackdrop')
      sheet.classList.remove('tall', 'full', 'fullscreen')
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <img src="${escapeHtml(book.cover)}" style="width:38px;height:54px;object-fit:cover;border-radius:7px;border:1px solid var(--line)" alt="">
            <div style="min-width:0">
              <div class="app-eyebrow">${escapeHtml(book.subject || 'CLASSIC')}</div>
              <div class="serif" style="font-size:20px;line-height:1.15">${escapeHtml(book.title)}</div>
            </div>
          </div>
          <button class="sheet-icon-btn" id="pLibClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
        </div>
        <div id="pLibBody" class="app-pos" style="padding:14px 0;text-align:center">Loading vocabulary from Chapter 1...</div>
      `
      sheet.style.transform = ''
      bd.classList.add('open')
      content.querySelector('#pLibClose').onclick = closeSheet
      try {
        const chapters = await BOOKS.loadBookChapters(book.id)
        const ch = chapters[0]
        const words = ch ? await BOOKS.generateVocabFromText(ch.text, { bookTitle: book.title, chapterLabel: ch.label, limit: 6 }) : []
        const body = content.querySelector('#pLibBody')
        if (!body) return
        if (!words.length) { body.textContent = 'Could not load preview words.'; return }
        body.style.textAlign = 'left'; body.style.padding = '0'
        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;max-height:50dvh;overflow-y:auto">
            ${words.map((w, idx) => `
              <div style="padding:10px 12px;border-radius:12px;background:var(--inset);border:1px solid var(--line);display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div><b class="serif" style="font-size:15.5px">${escapeHtml(w.word)}</b> <span class="app-pos">${escapeHtml(w.pos || '')}</span></div>
                  <button class="chip-btn" data-plib-save="${idx}">${ms('bookmark', 'ms-xs')} Save</button>
                </div>
                <div style="font-size:13px;line-height:1.4">${escapeHtml(w.def || '')}</div>
              </div>
            `).join('')}
          </div>
        `
        body.querySelectorAll('[data-plib-save]').forEach(sb => {
          sb.onclick = () => {
            const w = words[Number(sb.dataset.plibSave)]
            if (!w) return
            if (!state.personalWords) state.personalWords = []
            if (!state.personalWords.some(x => x.id === w.id)) state.personalWords.unshift(w)
            if (!state.savedIds.includes(w.id)) state.savedIds.unshift(w.id)
            saveState(); sb.textContent = 'Saved'; sb.disabled = true; renderAll()
            showToast(`Saved "${w.word}"`)
          }
        })
      } catch {
        const body = content.querySelector('#pLibBody')
        if (body) body.textContent = 'Could not load preview words.'
      }
    }
  })
  pane.querySelectorAll('[data-open-scls]').forEach(card => {
    card.onclick = e => {
      if (e.target.closest('.cls-dots-wrap')) return
      openStudentClassId = card.dataset.openScls
      renderCurriculumPane()
    }
  })
  pane.querySelectorAll('[data-cls-menu-btn]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const m = pane.querySelector(`[data-cls-menu="${btn.dataset.clsMenuBtn}"]`)
      pane.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== m) x.classList.remove('open') })
      if (m) m.classList.toggle('open')
    }
  })
  pane.querySelectorAll('[data-leave-scls]').forEach(btn => {
    btn.onclick = e => { e.stopPropagation(); leaveStudentClassById(btn.dataset.leaveScls) }
  })
  const joinBtn = pane.querySelector('#joinClassCodeBtn')
  if (joinBtn) joinBtn.onclick = async () => {
    if (state.role === 'teacher') { showToast("Teachers can't join classes as students"); return }
    const code = (pane.querySelector('#joinClassCodeInp')?.value || '').trim().toUpperCase()
    if (!code) { showToast('Enter a class code'); return }
    const alreadyByCode = (state.joinedClasses || []).find(x => String(x.code || '').trim().toUpperCase() === code)
    if (alreadyByCode) { showToast(`You're already in ${alreadyByCode.name || 'this class'}`); return }
    joinBtn.disabled = true
    const { cls, error } = await DB.joinClassByCode(code)
    joinBtn.disabled = false
    if (error || !cls) { showToast(error || 'Class not found'); return }
    if ((state.joinedClassIds || []).includes(cls.id) || (state.joinedClasses || []).some(x => x.id === cls.id)) {
      showToast(`You're already in ${cls.name || 'this class'}`)
      return
    }
    const incomingBooks = (Array.isArray(cls.books_json) ? cls.books_json : []).map(b => ({ ...b, remoteClassId: cls.id }))
    const incomingWords = (Array.isArray(cls.custom_words_json) ? cls.custom_words_json : []).map(w => ({ ...w, remoteClassId: cls.id }))
    const incomingSets = (Array.isArray(cls.sets_json) ? cls.sets_json : []).map(s => ({ ...s, remoteClassId: cls.id, shared: true }))
    const incomingRoster = (Array.isArray(cls.roster_json) ? cls.roster_json : []).filter(r => r && !r.removed)
    const existingIds = new Set(getAssignedBooks().map(b => b.id))
    const merged = [...incomingBooks.filter(b => !existingIds.has(b.id)), ...getAssignedBooks()]
    state.assignedBooks = merged
    if (incomingWords.length) {
      const wIds = new Set(state.customWords.map(w => w.id))
      state.customWords = [...incomingWords.filter(w => !wIds.has(w.id)), ...state.customWords]
    }
    if (incomingSets.length) {
      const otherSets = (state.customSets || []).filter(s => s.remoteClassId !== cls.id)
      state.customSets = [...incomingSets, ...otherSets]
    }
    if (!state.joinedClassIds.includes(cls.id)) state.joinedClassIds = [...state.joinedClassIds, cls.id]
    state.joinedClasses = [...(state.joinedClasses || []).filter(x => x.id !== cls.id), {
      id: cls.id, name: cls.name, code: cls.join_code || code,
      teacherName: cls.teacher_name || incomingBooks[0]?.teacherName || 'Teacher',
      period: cls.period || incomingBooks[0]?.period || '',
      room: cls.room || incomingBooks[0]?.room || '',
      roster: incomingRoster
    }]
    if (cls.school && !state.profile.school) state.profile.school = cls.school
    state.schoolConnected = true
    if (merged[0]) state.activeBookId = merged[0].id
    saveState()
    startRealtimeClassSync()
    renderAll()
    showToast(`Joined ${cls.name} (live sync on)`)
  }
  bindCommonHandlers(pane, true)
}

function renderProfilePane() {
  const pane = document.getElementById('pane-profile')
  const activeRems = state.reminders.filter(r => r.enabled).length
  const chosenInterests = (Array.isArray(state.profile.interests) ? state.profile.interests : [])
    .map(id => (INTEREST_OPTIONS.find(o => o.id === id) || {}).label)
    .filter(Boolean)
  const classBooks = state.schoolConnected ? getAssignedBooks() : []
  const offlineCount = (() => {
    try { return Object.keys(JSON.parse(localStorage.getItem('vocabulum_offline_packs_v1') || '{}') || {}).length } catch { return 0 }
  })()

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div style="display:flex;align-items:center;gap:8px">
        <div class="app-brand">Profile</div>
        ${offlineCount ? `<span class="app-pill" style="font-size:10.5px;padding:3px 8px">${ms('offline_pin', 'ms-xs')} Offline Ready</span>` : ''}
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="gear-btn" id="editProfileBtn" aria-label="Edit Profile">${ms('edit', 'ms-sm')}</button>
        <button class="gear-btn" id="openSettingsBtn" aria-label="Settings"><span class="ic">${ICONS.gear}</span></button>
      </div>
    </div>

    <div class="profile-hero">
      <div class="profile-hero-info">
        <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(getDisplayName())}</div>
        ${state.profile.username ? `<div class="app-pos">@${escapeHtml(state.profile.username)}</div>` : ''}
      </div>
      <button class="avatar-btn ${state.profile.avatar ? 'has-photo' : ''}" id="avatarUploadBtn" aria-label="Upload profile photo">
        ${state.profile.avatar ? `<img src="${state.profile.avatar}" alt="">` : `<span class="ic" style="height:30px;opacity:.55">${ICONS.prof}</span>`}
        <span class="avatar-badge">${state.profile.avatar ? `<span class="ic" style="height:12px">${ICONS.pencil}</span>` : '+'}</span>
      </button>
    </div>

    <div class="prof-stats">
      <div class="prof-stat">${ms('bookmark', 'ms-sm')}<b>${state.savedIds.length}</b><small>Saved</small></div>
      <div class="prof-stat">${ms('verified', 'ms-sm')}<b>${state.recalledIds.length}</b><small>Mastered</small></div>
      <button type="button" class="prof-stat" id="phoneStreakPauseBtn" style="cursor:pointer;color:inherit;font:inherit">${ms(getStreakPauseInfo().active ? 'pause_circle' : 'local_fire_department', 'ms-sm')}<b>${getStreakCount()}d</b><small>${getStreakPauseInfo().active ? 'Paused' : 'Streak'}</small></button>
    </div>

    <div class="prof-info-card">
      <div class="prof-info-row">
        <span class="k">${ms('account_balance', 'ms-xs')} School</span>
        <span class="v">
          ${state.profile.school ? escapeHtml(state.profile.school) : 'Independent'}
          ${state.profile.school && state.profile.schoolCity ? `<span class="sub">${escapeHtml(state.profile.schoolCity)}</span>` : ''}
        </span>
      </div>
      <div class="prof-info-row" style="border-top:1px solid var(--line);padding-top:10px">
        <span class="k">${ms('school', 'ms-xs')} Level</span>
        <span class="v">${escapeHtml(state.profile.ageGroup || 'Intermediate')}</span>
      </div>
      <button class="app-btn" id="phoneCalibBtn" style="width:100%;margin-top:4px">${ms('speed', 'ms-sm')} 30-Second Level Check</button>
    </div>

    ${classBooks.length ? `
      <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('menu_book', 'ms-xs')} Reading in Class</div>
      <div class="prof-books">
        ${classBooks.map(b => `
          <button class="prof-book-card" data-prof-book="${b.id}">
            ${b.cover ? `<img src="${b.cover}" alt="${escapeHtml(b.title)}">` : ''}
            <span class="bs">${escapeHtml(b.subject)}</span>
            <span class="bt">${escapeHtml(b.title)}</span>
          </button>
        `).join('')}
      </div>
    ` : ''}

    ${chosenInterests.length ? `
      <div class="app-eyebrow set-label" style="color:var(--mute)">${ms('interests', 'ms-xs')} Interests</div>
      <div class="prof-tags">
        ${chosenInterests.map(label => `<span class="prof-tag">${escapeHtml(label)}</span>`).join('')}
      </div>
    ` : ''}
  `

  const pStreakBtn = pane.querySelector('#phoneStreakPauseBtn')
  if (pStreakBtn) pStreakBtn.onclick = () => openStreakPauseModal()
  const pCalBtn = pane.querySelector('#phoneCalibBtn')
  if (pCalBtn) pCalBtn.onclick = () => openLevelCalibrationModal()
  pane.querySelector('#editProfileBtn').onclick = openEditProfileSheet
  pane.querySelector('#openSettingsBtn').onclick = openSettingsSheet
  pane.querySelector('#avatarUploadBtn').onclick = triggerAvatarUpload
  pane.querySelectorAll('[data-prof-book]').forEach(btn => {
    btn.onclick = () => {
      const bid = btn.dataset.profBook
      const classes = getCurriculumClasses()
      for (const c of Object.values(classes)) {
        if (c.bookIds.includes(bid)) { currClass = c.id; break }
      }
      state.activeBookId = bid
      saveState()
      renderCurriculumPane()
      switchTab('curriculum')
    }
  })
  bindCommonHandlers(pane)
}

function getTeacherClasses() {
  if (!Array.isArray(state.teacherClasses)) state.teacherClasses = []
  let patched = false
  for (const c of state.teacherClasses) {
    if (!c.joinCode) { c.joinCode = DB?.makeJoinCode() || 'CLS101'; patched = true }
    if (!Array.isArray(c.syncedWith)) {
      c.syncedWith = []
      delete c.syncGroup
      patched = true
    }
    if (!Array.isArray(c.roster)) { c.roster = []; patched = true }
  }
  if (patched) saveState()
  return state.teacherClasses
}

