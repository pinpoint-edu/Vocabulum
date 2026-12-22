  } else if (!isTeacher) {
    /* ==================== STUDENT DESKTOP VIEWS ==================== */
    if (activeTab === 'home') {
      const cls = getEffectiveClass()
      const meta = getClassMeta(cls)
      const feed = getFeedWords()
      const mainW = (activeDetailId && getWordById(activeDetailId)) || feed[0]
      const wm = getWordMeta(mainW.id)
      const saved = isSaved(mainW.id)
      const cover = meta.cover || getCoverForWord(mainW)
      const activeRems = state.reminders.filter(r => r.enabled).length
      const upNext = feed.slice(0, 14)
      const isMastered = state.recalledIds.includes(mainW.id)
      const curPos = Math.max(1, feed.findIndex(w => w.id === mainW.id) + 1)
      const streakDays = deps.getStreakCount ? deps.getStreakCount() : 0
      const dueIds = deps.getDueReviewIds ? deps.getDueReviewIds() : []

      mainHtml = `
        <div class="dk-top">
          <div>
            <h1 class="dk-h1">Today's Words</h1>
            <div class="dk-inline-stats">
              <span><b>${validSavedCount}</b> Saved</span>
              <span>·</span>
              <span><b>${state.recalledIds.length}</b> Mastered</span>
              <span>·</span>
              <span><b>${streakDays}d</b> Streak</span>
              <span>·</span>
              <span>${escapeHtml(meta.label)} (${curPos}/${feed.length})</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <div class="class-wrap">
              <span>${escapeHtml(meta.label)}</span>
              <span class="ic class-chev">${ICONS.chevDown}</span>
              <select class="class-select-native" id="dkClassSelect">
                <option value="all" ${cls === 'all' ? 'selected' : ''}>All</option>
                ${state.schoolConnected ? Object.values(getCurriculumClasses()).map(c => `<option value="${c.id}" ${cls === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('') : ''}
                <option value="ind" ${cls === 'ind' ? 'selected' : ''}>Independent</option>
              </select>
            </div>
            <button class="app-btn ${(() => { const sp = window._dkSpinShuffle; window._dkSpinShuffle = false; return sp ? 'spinning' : '' })()}" id="dkRefreshBtn" style="flex:none;padding:8px 14px">${ms('refresh', 'ms-sm')} Refresh</button>
            <div class="cls-dots-wrap">
              <button class="app-btn p" id="dkCreateBtn" style="flex:none;padding:8px 14px">${ms('add', 'ms-sm')} Create ${ms('expand_more', 'ms-xs')}</button>
              <div class="cls-dots-menu" id="dkCreateMenu">
                <button type="button" id="dkCreateWordOpt">${ms('spellcheck', 'ms-xs')} Individual Word</button>
                <button type="button" id="dkCreateSetOpt">${ms('library_books', 'ms-xs')} Study Set</button>
              </div>
            </div>
          </div>
        </div>

        ${(() => {
          const nextAssign = (deps.getUpcomingClassAssignments ? deps.getUpcomingClassAssignments() : [])[0]
          return nextAssign ? `
            <button class="due-review-bar" id="dkDueAssignBtn">
              <span>${ms('assignment', 'ms-sm')} <b>${escapeHtml(nextAssign.dueLabel)}:</b> ${escapeHtml(nextAssign.title)} <span class="app-pos">(${escapeHtml(nextAssign.className)} · ${nextAssign.remaining} left)</span></span>
              <span class="app-pos" style="color:var(--red);font-weight:600">Practice →</span>
            </button>
          ` : ''
        })()}
        ${dueIds.length ? `
          <button class="due-review-bar" id="dkDueReviewBtn">
            <span>${ms('schedule', 'ms-sm')} <b>${dueIds.length} word${dueIds.length === 1 ? '' : 's'} due for spaced-repetition review</b></span>
            <span class="app-pos" style="color:var(--red);font-weight:600">Review Now →</span>
          </button>
        ` : ''}

        <div class="dk-home-grid">
          <div class="app-card dk-hero-card ${(() => { const d = dWordAnimDir; dWordAnimDir = ''; return d === 'blur-next' ? 'word-blur-next' : (d === 'blur-prev' ? 'word-blur-prev' : (d === 'next' ? 'word-slide-next' : (d === 'prev' ? 'word-slide-prev' : ''))) })()}"${window._dkHeroLockH ? ` style="height:${window._dkHeroLockH}px;overflow:hidden"` : ''}>
            <div class="dk-hero-top">
              <div class="src-row" style="min-width:0;flex:1">
                ${cover ? `<img class="src-cover" src="${cover}" alt="">` : ''}
                <div style="min-width:0">
                  <div class="app-eyebrow">${escapeHtml(mainW.source)}</div>
                  ${mainW.loc && mainW.loc.toLowerCase() !== (mainW.source || '').toLowerCase() ? `<div class="app-pos">${escapeHtml(mainW.loc)}</div>` : ''}
                </div>
              </div>
              <div class="dk-hero-top-actions">
                <button class="app-btn ${saved ? 'saved' : 'p'}" data-dk-save="${mainW.id}" title="Save word (Alt or S)" style="flex:none;padding:8px 14px">${ms(saved ? 'bookmark_added' : 'bookmark', 'ms-sm')} ${saved ? 'Saved' : 'Save'}</button>
                ${(() => {
                  const feedIdx = Math.max(0, feed.findIndex(w => w.id === mainW.id))
                  if (feed.length <= 1) return ''
                  const atStart = feedIdx === 0
                  const atEnd = feedIdx >= feed.length - 1
                  return `
                    <div class="dk-nav-split ${atStart ? 'at-start' : ''} ${atEnd ? 'at-end' : ''}">
                      <button type="button" class="dk-nav-half prev" id="dkPrevWordBtn" title="Previous word (←)" aria-label="Previous word">${ms('arrow_back', 'ms-sm')}</button>
                      <span class="dk-nav-sep"></span>
                      <button type="button" class="dk-nav-half next" id="dkNextWordBtn" title="Next word (→)" aria-label="Next word">${ms('arrow_forward', 'ms-sm')}</button>
                    </div>
                  `
                })()}
                <button class="icon-sq-btn" id="dkRemindersBtn" title="Daily Reminders (${activeRems}x / day)" aria-label="Daily Reminders">${ms('notifications_active', 'ms-sm')}</button>
                <button class="icon-sq-btn" id="dkKbdHelpBtn" title="Keyboard shortcuts" aria-label="Keyboard shortcuts">${ms('help_outline', 'ms-sm')}</button>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">
                <div class="serif" style="font-size:40px;line-height:1.1">${escapeHtml(mainW.word)}</div>
                <div class="app-pos" style="font-size:14px">${escapeHtml(mainW.pos)}</div>
                <span class="app-pill ${isMastered ? '' : 'red'}" style="font-size:11px;padding:3px 9px">${isMastered ? 'Mastered' : 'Learning'}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex:none">
                <button class="chip-btn ${state.slowAudio ? 'on' : ''}" id="dkSlowAudioBtn" title="Slow pronunciation (0.75x)" style="padding:6px 10px;font-size:11.5px;font-weight:700">0.75x</button>
                ${(() => {
                  const rcs = window.VOCABULUM_AUDIO?.getReadCardState?.()
                  const activeR = rcs && rcs.phase !== 'idle' && (rcs.wordId === String(mainW.id) || rcs.wordId === String(mainW.word))
                  return `
                    <button class="read-card-btn ${activeR ? rcs.phase : ''}" id="dkReadCardBtn" style="--read-prog:${activeR ? rcs.prog : 0}%" title="Read whole card aloud">
                      <span class="rcb-base">${ms('record_voice_over', 'ms-xs')} Read</span>
                      <span class="rcb-fill" aria-hidden="true">${ms('record_voice_over', 'ms-xs')} Read</span>
                    </button>
                  `
                })()}
                <button class="speak-btn" data-dk-speak="${escapeHtml(mainW.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            </div>
            ${wm.pron ? `<div class="app-pos">/${escapeHtml(wm.pron)}/</div>` : ''}
            <div class="app-def" style="font-size:17px;line-height:1.55">${escapeHtml(mainW.def)}</div>
            ${(() => {
              const exTxt = String(mainW.quote || mainW.example || '').trim()
              const attr = deps.buildBookQuoteAttributionHtml ? deps.buildBookQuoteAttributionHtml(mainW) : ''
              return exTxt ? `<div class="quote-box"><i>"${deps.highlightQuoteWord ? deps.highlightQuoteWord(exTxt, mainW) : escapeHtml(exTxt)}"</i>${attr}</div>` : ''
            })()}
            <div class="dk-syn-block">
              <div class="app-pos" style="margin-bottom:6px">Synonyms</div>
              <div class="dk-syn-chips">
                ${(mainW.synonyms || []).map(s => `<span class="prof-tag">${escapeHtml(s)}</span>`).join('')}
              </div>
            </div>
            ${wm.root ? `<div class="root-note"><b>Origin</b>${escapeHtml(wm.root)}</div>` : ''}
            ${(() => {
              const roots = deps.getWordRoots ? deps.getWordRoots(mainW) : []
              const related = deps.getRelatedWordsByRoot ? deps.getRelatedWordsByRoot(mainW, 5) : []
              if (!roots.length) return ''
              return `
                <div style="display:flex;flex-direction:column;gap:7px">
                  <div class="root-chip-row">
                    ${roots.map(r => `<span class="root-chip"><b>${escapeHtml(r.label)}</b> ${escapeHtml(r.meaning)}</span>`).join('')}
                  </div>
                  ${related.length ? `
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <span class="app-pos" style="font-size:11.5px">Same root:</span>
                      ${related.map(rw => `<button class="chip-btn" data-dk-open="${escapeHtml(rw.id)}" style="font-size:11.5px;padding:3px 9px">${escapeHtml(rw.word)}</button>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `
            })()}
            <div class="dk-hero-note-row">
              ${ms('edit_note', 'ms-sm ms-mute')}
              <input class="note-inline-inp" id="dkHeroNoteInp" data-note-wid="${escapeHtml(mainW.id)}" maxlength="140" placeholder="Add a personal memory note (shows on flashcards)..." value="${escapeHtml(state.wordNotes?.[mainW.id] || '')}">
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
              <button class="app-btn p" id="dkHeroPracticeBtn" style="flex:none;padding:10px 22px">${ms('school', 'ms-sm')} Practice</button>
              <button class="app-btn" data-dk-recall="${mainW.id}" style="flex:none;padding:10px 16px">${ms('quiz', 'ms-sm')} Test This Word</button>
            </div>
          </div>

          <div class="dk-upnext-col" style="display:flex;flex-direction:column;gap:8px">
            <div class="app-eyebrow" style="color:var(--mute)">Up Next (${upNext.length})</div>
            <div class="dk-flat-list dk-upnext-list" style="max-height:500px">
              ${upNext.map((w, i) => {
                const slotLbl = getScheduledSlotLabel(i)
                return `
                  <button class="dk-flat-row ${w.id === mainW.id ? 'on' : ''}" data-dk-word="${w.id}">
                    <div style="min-width:0;flex:1">
                      <div class="w" style="font-size:15.5px">${escapeHtml(w.word)} <span class="app-pos" style="font-size:11.5px;font-weight:400">${escapeHtml(w.pos || '')}</span></div>
                      <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</div>
                    </div>
                    ${slotLbl ? `<span class="tag">${escapeHtml(slotLbl)}</span>` : ''}
                  </button>
                `
              }).join('')}
            </div>
          </div>
        </div>
      `
    } else if (activeTab === 'saved') {
      const savedWords = state.savedIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
      const filtered = dSavedSearch
        ? savedWords.filter(w => w.word.toLowerCase().includes(dSavedSearch.toLowerCase()) || w.synonyms.join(' ').toLowerCase().includes(dSavedSearch.toLowerCase()))
        : savedWords
      const groups = new Map()
      for (const w of filtered) {
        const key = getCollectionName(w)
        if (!groups.has(key)) groups.set(key, { name: key, cover: getCoverForWord(w), words: [] })
        groups.get(key).words.push(w)
      }
      for (const g of groups.values()) {
        if (dSavedWordSort === 'az') g.words.sort((a, b) => a.word.localeCompare(b.word))
        else if (dSavedWordSort === 'review') g.words.sort((a, b) => Number(state.recalledIds.includes(a.id)) - Number(state.recalledIds.includes(b.id)))
      }
      const groupList = [...groups.values()]
      if (dSavedCollSort === 'count') groupList.sort((a, b) => b.words.length - a.words.length)
      else if (dSavedCollSort === 'az') groupList.sort((a, b) => a.name.localeCompare(b.name))
      const masteredCount = savedWords.filter(w => state.recalledIds.includes(w.id)).length
      const masteryPct = savedWords.length ? Math.round((masteredCount / savedWords.length) * 100) : 0
      const openColl = dOpenSavedColl ? groupList.find(g => g.name === dOpenSavedColl) : null

      if (openColl) {
        mainHtml = `
          <div class="dk-top">
            <div style="display:flex;align-items:center;gap:14px">
              <button class="app-btn" id="dkSavedBackColls" style="flex:none;padding:8px 14px">${ms('arrow_back', 'ms-sm')} All Sets</button>
              ${openColl.cover ? `<img src="${openColl.cover}" style="width:42px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--line)" alt="">` : ''}
              <div>
                <div class="app-eyebrow">SAVED SET · ${openColl.words.length} WORD${openColl.words.length === 1 ? '' : 'S'}</div>
                <h1 class="dk-h1" style="font-size:28px">${escapeHtml(openColl.name)}</h1>
              </div>
            </div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
              ${(() => {
                const cm = (state.customSets || []).find(s => !s.remoteClassId && s.name === openColl.name)
                return cm ? `<button class="app-btn" id="dkOpenCollEdit" data-dk-editset="${escapeHtml(cm.id)}" style="flex:none;padding:9px 14px">${ms('edit', 'ms-sm')} Edit Set</button>` : ''
              })()}
              <button class="app-btn" id="dkOpenCollPrint" style="flex:none;padding:9px 14px">${ms('print', 'ms-sm')} Print Quiz</button>
              <button class="app-btn" id="dkOpenCollFc" style="flex:none;padding:9px 15px">${ms('style', 'ms-sm')} Flashcards</button>
              <button class="app-btn p" id="dkOpenCollQz" style="flex:none;padding:9px 15px">${ms('quiz', 'ms-sm')} Quiz</button>
            </div>
          </div>
          <div class="dk-word-grid">
            ${openColl.words.map(w => `
              <div class="app-card" style="display:flex;flex-direction:column;gap:8px;cursor:pointer" data-dk-open="${w.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div class="serif" style="font-size:20px">${escapeHtml(w.word)}</div>
                  <div style="display:flex;gap:6px;align-items:center">
                    <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                    <button class="sq-del-btn icon-only" data-dk-unsave="${w.id}" aria-label="Remove">${ms('delete', 'ms-xs')}</button>
                  </div>
                </div>
                <div class="app-pos">${escapeHtml(w.pos || '')}${w.loc ? ' · ' + escapeHtml(w.loc) : ''}</div>
                <div style="font-size:13.5px;line-height:1.45">${escapeHtml(w.def || '')}</div>
                <div class="app-pos"><b>Synonyms:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
              </div>
            `).join('')}
          </div>
        `
      } else {
        mainHtml = `
          <div class="dk-top">
            <div style="min-width:0">
              <h1 class="dk-h1">Saved Sets</h1>
              <div class="dk-slim-progress-row">
                <span class="app-pos">${savedWords.length} word${savedWords.length === 1 ? '' : 's'} · ${groupList.length} set${groupList.length === 1 ? '' : 's'} · <b>${masteryPct}% mastered</b> (${masteredCount}/${savedWords.length})</span>
                <div class="dk-slim-bar"><i style="width:${masteryPct}%"></i></div>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input class="app-input" id="dkSavedSearch" placeholder="Search saved..." value="${escapeHtml(dSavedSearch)}" style="width:190px">
              <select class="app-select" id="dkSavedSortSel" style="width:auto;min-width:130px;padding:8px 28px 8px 12px;font-size:13px">
                <option value="recent" ${dSavedWordSort === 'recent' ? 'selected' : ''}>Sort: Recent</option>
                <option value="az" ${dSavedWordSort === 'az' ? 'selected' : ''}>Sort: A-Z</option>
                <option value="review" ${dSavedWordSort === 'review' ? 'selected' : ''}>Sort: Needs Review</option>
              </select>
              <button class="app-btn" id="dkOpenLookupModal" style="flex:none;padding:9px 14px">${ms('add', 'ms-sm')} Look Up Word</button>
              ${savedWords.length ? `
                <button class="app-btn p" id="dkSavedPracAll" style="flex:none;padding:9px 15px">${ms('school', 'ms-sm')} Practice All</button>
              ` : ''}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:20px">
            ${groupList.length ? `
              <div class="dk-sets-grid">
                ${groupList.map(g => `
                  <div class="saved-coll-row" data-dk-opencoll="${escapeHtml(g.name)}">
                    <div class="saved-coll-left">
                      ${g.cover ? `<img class="saved-coll-thumb" src="${g.cover}" alt="">` : ''}
                      <div style="min-width:0">
                        <div class="saved-coll-name">${escapeHtml(g.name)}</div>
                        <div class="app-pos" style="font-size:11.5px">${g.words.length} word${g.words.length === 1 ? '' : 's'}</div>
                      </div>
                    </div>
                    <div class="saved-coll-pills-wrap">
                      <div class="saved-coll-pills">
                        ${g.words.slice(0, 6).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
                      </div>
                      <span class="saved-coll-fade" aria-hidden="true"></span>
                    </div>
                    <button class="saved-coll-open" data-dk-opencoll="${escapeHtml(g.name)}">Open</button>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="dk-empty-box" style="padding:36px"><div class="app-eyebrow">No Saved Words Yet</div><div class="app-pos">Save words from Home or Classes, or click <b>+ Look Up Word</b> above to add any English word.</div></div>`}

            ${filtered.length ? `
              ${(() => {
                const gridWords = dSavedMasteryFilter === 'mastered'
                  ? filtered.filter(w => state.recalledIds.includes(w.id))
                  : dSavedMasteryFilter === 'learning'
                    ? filtered.filter(w => !state.recalledIds.includes(w.id))
                    : filtered
                return `
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap">
                      <div class="app-eyebrow" style="color:var(--mute)">All Saved Words (${gridWords.length})</div>
                      <div style="display:flex;gap:6px">
                        <button class="chip-btn ${dSavedMasteryFilter === 'all' ? 'on' : ''}" data-dk-mfilt="all">All</button>
                        <button class="chip-btn ${dSavedMasteryFilter === 'learning' ? 'on' : ''}" data-dk-mfilt="learning">Still Learning</button>
                        <button class="chip-btn ${dSavedMasteryFilter === 'mastered' ? 'on' : ''}" data-dk-mfilt="mastered">Mastered</button>
                      </div>
                    </div>
                    ${gridWords.length ? `
                      <div class="dk-flat-list">
                        ${gridWords.map(w => {
                          const mastered = state.recalledIds.includes(w.id)
                          return `
                            <div class="dk-flat-word-row" data-dk-open="${w.id}">
                              <div style="min-width:0;flex:1">
                                <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
                                  <span class="serif" style="font-size:19px;font-weight:600">${escapeHtml(w.word)}</span>
                                  <span class="app-pos" style="font-size:12px">${escapeHtml(w.pos || '')} · ${escapeHtml(getCollectionName(w))}</span>
                                  <span class="app-pill ${mastered ? '' : 'red'}" style="font-size:10px;padding:2px 7px">${mastered ? 'Mastered' : 'Learning'}</span>
                                </div>
                                <div style="font-size:13.5px;color:var(--ink-2);margin-top:2px;line-height:1.4">${escapeHtml(w.def || '')}</div>
                              </div>
                              <div style="display:flex;gap:6px;align-items:center;flex:none">
                                <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                                <button class="sq-del-btn icon-only" data-dk-unsave="${w.id}" aria-label="Remove">${ms('delete', 'ms-xs')}</button>
                              </div>
                            </div>
                          `
                        }).join('')}
                      </div>
                    ` : `<div class="app-pos" style="padding:18px 0">No words match this filter yet.</div>`}
                  </div>
                `
              })()}
            ` : ''}
          </div>
        `
      }
    } else if (activeTab === 'curriculum') {
      const studentClasses = deps.getStudentClasses ? deps.getStudentClasses() : []
      const openStuCls = dOpenStuClassId ? studentClasses.find(c => c.id === dOpenStuClassId) : null
      const joinedCodes = Array.isArray(state.joinedClasses) ? state.joinedClasses : []
      const gcThemes = ['terracotta', 'sage', 'slate', 'ochre']

      if (openStuCls) {
        const metaBits = [openStuCls.teacherName, openStuCls.period, openStuCls.room, openStuCls.subject].filter(Boolean).join(' · ')
        const clsWordIds = openStuCls.recentWords.map(w => w.id)
        const themeKey = openStuCls.color || gcThemes[Math.max(0, studentClasses.findIndex(c => c.id === openStuCls.id)) % gcThemes.length]

        mainHtml = `
          <div data-cls-theme="${escapeHtml(themeKey)}" style="display:flex;flex-direction:column;gap:20px">
          <div class="dk-gc-banner ${escapeHtml(themeKey)}">
            <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(openStuCls.subject || openStuCls.name, openStuCls.icon) : 'menu_book')}</span></div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap">
              <div style="display:flex;flex-direction:column;gap:6px">
                <button class="dk-gc-back" id="dkStuBackClasses">${ms('arrow_back', 'ms-xs')} All Classes</button>
                <div class="app-eyebrow" style="color:rgba(255,255,255,.82)">${escapeHtml(state.profile.school ? schoolAbbrev(state.profile.school) : 'CLASS')} · ${(openStuCls.sets || []).length} SET${(openStuCls.sets || []).length === 1 ? '' : 'S'} · ${openStuCls.books.length} BOOK${openStuCls.books.length === 1 ? '' : 'S'} · ${openStuCls.recentWords.length} WORD${openStuCls.recentWords.length === 1 ? '' : 'S'}</div>
                <h1 class="serif" style="font-size:34px;line-height:1.1;margin:0;color:#fff">${escapeHtml(openStuCls.name)}</h1>
                ${metaBits ? `<div style="font-size:14px;color:rgba(255,255,255,.9)">${escapeHtml(metaBits)}</div>` : ''}
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                ${clsWordIds.length ? `
                  <button class="app-btn" id="dkCurrFc" style="flex:none;padding:9px 15px;background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.32);color:#fff">${ms('style', 'ms-sm')} Flashcards</button>
                  <button class="app-btn" id="dkCurrQz" style="flex:none;padding:9px 16px;background:#fff;border-color:#fff;color:#1e1814">${ms('quiz', 'ms-sm')} Quiz (${clsWordIds.length})</button>
                ` : ''}
                <div class="cls-dots-wrap">
                  <button class="cls-dots-btn on-dark" style="width:40px;height:40px;border-radius:12px" data-dk-clsmenu-btn="${escapeHtml(openStuCls.id)}" aria-label="Class options">${ms('more_vert', 'ms-md')}</button>
                  <div class="cls-dots-menu" data-dk-clsmenu="${escapeHtml(openStuCls.id)}">
                    <button type="button" class="danger" data-dk-leavescls="${escapeHtml(openStuCls.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
                  </div>
                </div>
                <button class="cls-dots-btn on-dark" style="width:40px;height:40px;border-radius:12px" id="dkStuClsInfoBtn" title="Class Info" aria-label="Class Info">${ms('info', 'ms-md')}</button>
              </div>
            </div>
            <div style="margin-top:14px">
              <div class="dk-gc-tabs">
                <button class="${dStuClassSubTab === 'sets' ? 'on' : ''}" data-dk-stuclstab="sets">${ms('library_books', 'ms-xs')} Sets &amp; Books</button>
                <button class="${dStuClassSubTab === 'words' ? 'on' : ''}" data-dk-stuclstab="words">${ms('spellcheck', 'ms-xs')} Words (${openStuCls.recentWords.length})</button>
                <button class="${dStuClassSubTab === 'people' ? 'on' : ''}" data-dk-stuclstab="people">${ms('groups', 'ms-xs')} People (${(openStuCls.roster || []).length + 1})</button>
              </div>
            </div>
          </div>

          ${dStuClassSubTab === 'sets' ? `
            ${(() => {
              const allUnits = Array.isArray(openStuCls.units) ? openStuCls.units : []
              const activeUnits = allUnits.filter(u => u.active)
              const useCustomUnits = allUnits.length > 0
              const activeUnitIds = new Set(activeUnits.map(u => u.id))
              const autoBookTabs = !useCustomUnits && openStuCls.books.length > 1
                ? openStuCls.books.map(b => ({ id: 'bk:' + b.id, name: b.title }))
                : []
              const stuTabs = useCustomUnits ? activeUnits : autoBookTabs
              if (dStuUnitTab !== 'all' && !stuTabs.some(t => t.id === dStuUnitTab)) dStuUnitTab = 'all'

              let visSets = openStuCls.sets || []
              let visBooks = openStuCls.books || []
              if (useCustomUnits) {
                visSets = visSets.filter(s => !s.unitId || activeUnitIds.has(s.unitId))
                visBooks = visBooks.filter(b => !b.unitId || activeUnitIds.has(b.unitId))
                if (dStuUnitTab !== 'all') {
                  visSets = visSets.filter(s => s.unitId === dStuUnitTab)
                  visBooks = visBooks.filter(b => b.unitId === dStuUnitTab)
                }
              } else if (dStuUnitTab.startsWith('bk:')) {
                const targetBkId = dStuUnitTab.slice(3)
                visBooks = visBooks.filter(b => b.id === targetBkId)
                visSets = []
              }
              const visWords = dStuUnitTab === 'all'
                ? openStuCls.recentWords
                : [
                    ...visSets.flatMap(s => s.words || []),
                    ...visBooks.flatMap(b => b.words || [])
                  ]
              const clsMastered = visWords.filter(w => state.recalledIds.includes(w.id)).length
              const clsPct = visWords.length ? Math.round((clsMastered / visWords.length) * 100) : 0
              const isAllEmpty = !visSets.length && !visBooks.length && !visWords.length
              return `
                ${stuTabs.length ? `
                  <div class="unit-pill-bar">
                    <button class="unit-tab ${dStuUnitTab === 'all' ? 'on' : ''}" data-dk-stuunit="all">All Active</button>
                    ${stuTabs.map(t => `<button class="unit-tab ${dStuUnitTab === t.id ? 'on' : ''}" data-dk-stuunit="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`).join('')}
                  </div>
                ` : ''}
                ${isAllEmpty ? `
                  <div class="dk-empty-box" style="padding:48px 28px;text-align:center;align-items:center">
                    <div class="app-eyebrow set-label">${ms('auto_stories', 'ms-xs')} Nothing Assigned Yet</div>
                    <div class="serif" style="font-size:24px;line-height:1.2">Your teacher hasn't posted any sets or books yet</div>
                    <div class="app-pos" style="max-width:440px;line-height:1.5">Sets, reading units, and vocabulary from ${escapeHtml(openStuCls.teacherName || 'your teacher')} will appear here as soon as they're assigned.</div>
                    <div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap;justify-content:center">
                      <button class="app-btn" id="dkClsBrowseLib" style="flex:none;padding:9px 16px">${ms('local_library', 'ms-sm')} Browse Library</button>
                      <button class="app-btn p" id="dkClsPracSaved" style="flex:none;padding:9px 16px">${ms('style', 'ms-sm')} Practice Saved Words</button>
                    </div>
                  </div>
                ` : `
                <div class="dk-home-grid">
                  <div style="display:flex;flex-direction:column;gap:18px;min-width:0">
                    ${visSets.length ? `
                    <div>
                      <div class="cls-hscroll-head">
                        <div class="app-eyebrow" style="color:var(--mute)">Most Recent Sets (${visSets.length})</div>
                        ${visSets.length > 1 ? `
                          <div class="cls-hscroll-arrows">
                            <button class="cls-arrow-btn" data-hscroll-prev="dkStuSetsRow" aria-label="Scroll sets left">${ms('chevron_left', 'ms-sm')}</button>
                            <button class="cls-arrow-btn" data-hscroll-next="dkStuSetsRow" aria-label="Scroll sets right">${ms('chevron_right', 'ms-sm')}</button>
                          </div>
                        ` : ''}
                      </div>
                        <div class="cls-hscroll-row" id="dkStuSetsRow">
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
                                <div class="shared-set-foot" style="gap:8px">
                                  <button type="button" class="app-btn" data-dk-setfc="${escapeHtml(s.id)}" style="flex:1;padding:8px 10px;font-size:13px">${ms('style', 'ms-xs')} Flashcards</button>
                                  <button type="button" class="app-btn p" data-dk-setqz="${escapeHtml(s.id)}" style="flex:1;padding:8px 10px;font-size:13px">${ms('quiz', 'ms-xs')} Quiz</button>
                                </div>
                              ` : ''}
                            </div>
                          `).join('')}
                        </div>
                    </div>
                    ` : ''}

                    ${visBooks.length ? `
                    <div>
                      <div class="cls-hscroll-head">
                        <div class="app-eyebrow" style="color:var(--mute)">Books in ${escapeHtml(openStuCls.name)} (${visBooks.length})</div>
                        ${visBooks.length > 1 ? `
                          <div class="cls-hscroll-arrows">
                            <button class="cls-arrow-btn" data-hscroll-prev="dkStuBooksRow" aria-label="Scroll books left">${ms('chevron_left', 'ms-sm')}</button>
                            <button class="cls-arrow-btn" data-hscroll-next="dkStuBooksRow" aria-label="Scroll books right">${ms('chevron_right', 'ms-sm')}</button>
                          </div>
                        ` : ''}
                      </div>
                        <div class="cls-hscroll-row" id="dkStuBooksRow">
                          ${visBooks.map(b => `
                            <div class="app-card cls-hbook-card shared-set-card">
                              <div class="curr-book-top" style="align-items:flex-start">
                                <img class="curr-cover" src="${escapeHtml(BOOKS.getBookCover(b, openStuCls?.color))}" alt="" style="width:54px;height:78px;border-radius:8px;flex:none">
                                <div style="min-width:0;flex:1">
                                  <div class="shared-set-title serif" style="font-size:18px">${escapeHtml(b.title)}</div>
                                  <div class="app-pos" style="font-size:12px;margin-top:2px">${escapeHtml(b.author || '')}${b.chapters ? ' · ' + escapeHtml(b.chapters) : ''}</div>
                                  <div class="shared-set-meta">
                                    <span class="shared-set-pill">${(b.words || []).length} word${(b.words || []).length === 1 ? '' : 's'}</span>
                                    ${b.dueDate ? `<span class="shared-set-due">Due ${escapeHtml(deps.formatDueDate ? deps.formatDueDate(b.dueDate) : b.dueDate)}</span>` : ''}
                                  </div>
                                </div>
                              </div>
                              ${(b.words || []).length ? `
                                <div class="shared-set-foot" style="gap:8px">
                                  <button type="button" class="app-btn" data-dk-bkfc="${b.id}" style="flex:1;padding:8px 10px;font-size:13px">${ms('style', 'ms-xs')} Flashcards</button>
                                  <button type="button" class="app-btn p" data-dk-bkqz="${b.id}" style="flex:1;padding:8px 10px;font-size:13px">${ms('quiz', 'ms-xs')} Quiz</button>
                                </div>
                              ` : ''}
                            </div>
                          `).join('')}
                        </div>
                    </div>
                    ` : ''}
                  </div>

                  <div style="display:flex;flex-direction:column;gap:14px">
                    <div class="dk-flat-panel">
                      <div class="app-eyebrow set-label">${ms('insights', 'ms-xs')} Class Mastery</div>
                      <div style="display:flex;justify-content:space-between;align-items:baseline">
                        <div class="serif" style="font-size:28px">${clsPct}%</div>
                        <div class="app-pos">${clsMastered} of ${openStuCls.recentWords.length} mastered</div>
                      </div>
                      <div class="dk-slim-bar" style="width:100%"><i style="width:${clsPct}%"></i></div>
                      ${clsWordIds.length ? `
                        <div class="app-btns" style="margin-top:4px">
                          <button class="app-btn" data-dk-cls-sidefc="1">${ms('style', 'ms-sm')} Flashcards</button>
                          <button class="app-btn p" data-dk-cls-sideqz="1">${ms('quiz', 'ms-sm')} Quiz</button>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>

                ${visWords.length ? `
                <div style="margin-top:4px">
                  <div class="cls-hscroll-head">
                    <div class="app-eyebrow" style="color:var(--mute)">Recent Class Words (${visWords.length})</div>
                    ${visWords.length > 3 ? `
                      <div class="cls-hscroll-arrows">
                        <button class="cls-arrow-btn" data-hscroll-prev="dkStuWordsRow" aria-label="Scroll words left">${ms('chevron_left', 'ms-sm')}</button>
                        <button class="cls-arrow-btn" data-hscroll-next="dkStuWordsRow" aria-label="Scroll words right">${ms('chevron_right', 'ms-sm')}</button>
                      </div>
                    ` : ''}
                  </div>
                    <div class="cls-hscroll-row" id="dkStuWordsRow">
                      ${visWords.map(w => {
                        const wCover = getCoverForWord(w)
                        return `
                          <div class="app-card cls-hword-card" data-dk-open="${w.id}" style="cursor:pointer">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                              <div style="min-width:0">
                                <div class="serif" style="font-size:20px;line-height:1.15">${escapeHtml(w.word)}</div>
                                <div class="app-pos">${escapeHtml(w.pos || '')}${w.chapter ? ' · ' + escapeHtml(w.chapter) : ''}</div>
                              </div>
                              <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                            </div>
                            <div class="app-pos" style="font-size:12.5px"><b>Synonyms:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                            ${wCover ? `
                              <div class="cls-hword-src">
                                <img src="${wCover}" alt="">
                                <span>${escapeHtml(w.bookTitle || w.source || openStuCls.name)}</span>
                              </div>
                            ` : ''}
                          </div>
                        `
                      }).join('')}
                    </div>
                </div>
                ` : ''}
                `}
              `
            })()}
          ` : dStuClassSubTab === 'words' ? `
            ${openStuCls.recentWords.length ? `
              <div class="dk-word-grid">
                ${openStuCls.recentWords.map(w => `
                  <div class="app-card" style="display:flex;flex-direction:column;gap:8px;cursor:pointer" data-dk-open="${w.id}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <div class="serif" style="font-size:20px">${escapeHtml(w.word)}</div>
                      <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:32px;height:32px" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                    </div>
                    <div class="app-pos">${escapeHtml(w.pos || '')}${w.source ? ' · ' + escapeHtml(w.source) : ''}</div>
                    <div style="font-size:13.5px;line-height:1.45">${escapeHtml(w.def || '')}</div>
                    <div class="app-pos"><b>Synonyms:</b> ${escapeHtml((w.synonyms || []).slice(0, 3).join(', '))}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="app-card" style="color:var(--mute)">No vocabulary words posted in this class yet.</div>`}
          ` : `
            <div class="dk-home-grid">
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('school', 'ms-xs')} Teacher</div>
                <div class="app-item" style="cursor:default">
                  <div style="min-width:0">
                    <div class="w" style="font-size:16px">${escapeHtml(openStuCls.teacherName || 'Teacher')}</div>
                    <div class="s">${escapeHtml(openStuCls.subject || openStuCls.name)}</div>
                  </div>
                  <span class="app-pill" style="font-size:11px">Instructor</span>
                </div>
              </div>
              <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
                <div class="app-eyebrow set-label">${ms('groups', 'ms-xs')} Classmates (${(openStuCls.roster || []).length})</div>
                ${(openStuCls.roster || []).length ? `
                  <div class="app-list">
                    ${openStuCls.roster.map(s => `
                      <div class="app-item" style="cursor:default">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0">
                          <div class="avatar-btn ${s.avatar ? 'has-photo' : ''}" style="width:34px;height:34px;flex:none;cursor:default">
                            ${s.avatar ? `<img src="${escapeHtml(s.avatar)}" alt="">` : `<span class="ic" style="height:15px;opacity:.55">${ICONS.prof}</span>`}
                          </div>
                          <div style="min-width:0">
                            <div class="w" style="font-size:15.5px">${escapeHtml(s.name || s.email || 'Student')} ${s.username ? `<span class="app-pos" style="font-weight:500">@${escapeHtml(s.username)}</span>` : ''}</div>
                            ${s.email ? `<div class="s">${escapeHtml(s.email)}</div>` : ''}
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<div class="app-pos">No classmates listed on this roster yet.</div>`}
              </div>
            </div>
          `}
          </div>
        `
      } else {
        mainHtml = `
          <div class="dk-top">
            <div>
              <h1 class="dk-h1">Classes</h1>
              <div class="dk-inline-stats">
                <span>${state.profile.school ? escapeHtml(state.profile.school) : 'Independent Learner'}</span>
                <span>·</span>
                <button type="button" class="dk-inline-link" id="dkCurrChangeSchool">${state.profile.school ? 'Change School' : 'Connect School'}</button>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button class="app-btn" id="dkStuAutoJoinGcBtn" style="flex:none;padding:9px 14px">${ms('sync', 'ms-sm')} Sync Classroom</button>
              <button class="app-btn p" id="dkOpenJoinClassModal" style="flex:none;padding:9px 16px">${ms('add', 'ms-sm')} Join Class</button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:20px">
            ${(state.pendingInvites || []).length ? `
              <div class="app-card trouble-card" style="display:flex;flex-direction:column;gap:12px">
                <div class="app-eyebrow set-label" style="color:var(--red)">${ms('mail', 'ms-xs')} Pending Class Invitations (${state.pendingInvites.length})</div>
                ${state.pendingInvites.map(inv => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--line)">
                    <div style="min-width:0">
                      <div class="serif" style="font-size:20px;line-height:1.2">${escapeHtml(inv.name)}</div>
                      <div class="app-pos">Invited by ${escapeHtml(inv.teacherName || 'Teacher')}${inv.school ? ' · ' + escapeHtml(inv.school) : ''}</div>
                    </div>
                    <div style="display:flex;gap:8px;flex:none">
                      <button class="app-btn" data-dk-declineinv="${escapeHtml(inv.id)}" style="flex:none;padding:8px 14px">Decline</button>
                      <button class="app-btn p" data-dk-acceptinv="${escapeHtml(inv.id)}" style="flex:none;padding:8px 16px">${ms('check', 'ms-sm')} Join</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div class="dk-classes-grid-3">
              ${studentClasses.map((c, idx) => {
                const metaBits = [c.teacherName, c.period, c.room].filter(Boolean).join(' · ')
                return `
                  <div class="dk-gc-card" data-dk-openscls="${escapeHtml(c.id)}" style="cursor:pointer;overflow:visible">
                    <div class="dk-gc-card-head ${escapeHtml(c.color || gcThemes[idx % gcThemes.length])}" style="border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                      <div class="dk-banner-wm-clip"><span class="material-symbols-rounded dk-banner-wm" aria-hidden="true">${escapeHtml(deps.getSubjectIcon ? deps.getSubjectIcon(c.subject || c.name, c.icon) : 'menu_book')}</span></div>
                      <div style="min-width:0">
                        <div style="font-size:11px;opacity:.88;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(metaBits || 'Class')}</div>
                        <div class="serif" style="font-size:22px;line-height:1.15;color:#fff;margin-top:3px">${escapeHtml(c.name)}</div>
                      </div>
                      <div class="cls-dots-wrap">
                        <button class="cls-dots-btn on-dark" data-dk-clsmenu-btn="${escapeHtml(c.id)}" aria-label="Class options">${ms('more_vert', 'ms-sm')}</button>
                        <div class="cls-dots-menu" data-dk-clsmenu="${escapeHtml(c.id)}">
                          <button type="button" class="danger" data-dk-leavescls="${escapeHtml(c.id)}">${ms('logout', 'ms-xs')} Leave Class</button>
                        </div>
                      </div>
                    </div>
                    <div class="dk-gc-card-body">
                      <div class="app-pos">${c.books.length} book${c.books.length === 1 ? '' : 's'} · ${c.recentWords.length} word${c.recentWords.length === 1 ? '' : 's'}</div>
                      ${c.recentWords.length ? `
                        <div class="dk-syn-chips cls-card-words">
                          ${c.recentWords.slice(0, 14).map(w => `<span class="prof-tag">${escapeHtml(w.word)}</span>`).join('')}
                        </div>
                      ` : ''}
                      <button class="app-btn p" style="align-self:flex-start;padding:7px 14px;font-size:13px;margin-top:auto">Open Class →</button>
                    </div>
                  </div>
                `
              }).join('')}
              <button type="button" class="dk-join-dashed-card" id="dkJoinDashedBtn">
                ${ms('add_circle_outline', 'ms-md')}
                <span class="serif" style="font-size:18px">${studentClasses.length ? 'Join another class' : 'Join your first class'}</span>
                <span class="app-pos" style="font-size:12px">Enter a 6-character code from your teacher</span>
              </button>
            </div>

            ${(() => {
              const pack = Array.isArray(BOOKS?.PUBLIC_DOMAIN_PACK) ? BOOKS.PUBLIC_DOMAIN_PACK : []
              const shown = dLibExpanded ? pack : pack.slice(0, 12)
              return pack.length ? `
                <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
                    <div>
                      <div class="app-eyebrow set-label">${ms('local_library', 'ms-xs')} Library (${pack.length} Books)</div>
                      <div class="app-pos" style="font-size:12.5px;margin-top:2px">Click any classic to preview vocabulary straight from the text.</div>
                    </div>
                    <button class="chip-btn" id="dkToggleLibBtn">${dLibExpanded ? 'Show Less' : `View All ${pack.length}`}</button>
                  </div>
                  <div class="dk-lib-grid ${dLibExpanded ? 'expanded' : 'cls-lib-clamp'}">
                    ${shown.map(b => `
                      <button class="dk-lib-card" data-dk-libbook="${escapeHtml(b.id)}">
                        <img src="${escapeHtml(b.cover)}" alt="" loading="lazy">
                        <div style="min-width:0;flex:1">
                          <div class="app-eyebrow" style="font-size:10px">${escapeHtml(b.subject || 'Classic')}</div>
                          <div class="serif" style="font-size:15px;line-height:1.2;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.title)}</div>
                          <div class="app-pos" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(b.author)}</div>
                        </div>
                      </button>
                    `).join('')}
                  </div>
                </div>
              ` : ''
            })()}
          </div>
        `
      }
    } else {
      const chosenIds = Array.isArray(state.profile.interests) ? state.profile.interests : []
      const classBooks = state.schoolConnected ? getAssignedBooks() : []
      const profMeta = [
        state.profile.username ? '@' + state.profile.username : '',
        state.profile.school || 'Independent',
        state.profile.ageGroup || 'Intermediate'
      ].filter(Boolean).join(' · ')
      mainHtml = `
        <div class="dk-top">
          <h1 class="dk-h1">Profile</h1>
          <div style="display:flex;gap:8px;align-items:center">
            <button class="app-btn" id="dkProfCalibBtn" style="flex:none;padding:9px 14px">${ms('speed', 'ms-sm')} Placement Quiz</button>
            <button class="app-btn" id="dkEditProfBtn" style="flex:none;padding:9px 15px">${ms('edit', 'ms-sm')} Edit Profile</button>
          </div>
        </div>
        <div class="dk-prof-grid">
          <div class="dk-prof-banner">
            <div class="dk-prof-ident">
              <div class="avatar-btn ${state.profile.avatar ? 'has-photo' : ''}" style="cursor:default;width:76px;height:76px;flex:none">
                ${state.profile.avatar ? `<img src="${state.profile.avatar}" alt="">` : `<span class="ic" style="height:34px;opacity:.55">${ICONS.prof}</span>`}
              </div>
              <div style="min-width:0">
                <div class="serif" style="font-size:34px;line-height:1.1">${escapeHtml(getDisplayName())}</div>
                <div class="app-pos" style="font-size:14.5px;margin-top:4px">${escapeHtml(profMeta)}</div>
              </div>
            </div>
            <div class="dk-prof-stats">
              <div class="dk-prof-stat"><b>${validSavedCount}</b><small>Saved</small></div>
              <div class="dk-prof-stat"><b>${state.recalledIds.length}</b><small>Mastered</small></div>
              <div class="dk-prof-stat"><b>${deps.getStreakCount ? deps.getStreakCount() : 0}d</b><small>Streak</small></div>
            </div>
          </div>

          <div class="dk-flat-panel" style="grid-column:1 / -1">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="app-eyebrow set-label">${ms('interests', 'ms-xs')} Interests (${chosenIds.length} Selected)</div>
              <span class="app-pos" style="font-size:12px">Tap any topic to tailor your daily words</span>
            </div>
            <div class="dk-pill-cloud">
              ${INTEREST_OPTIONS.map(opt => `
                <button class="dk-int-pill ${chosenIds.includes(opt.id) ? 'on' : ''}" data-dk-profint="${opt.id}">${escapeHtml(opt.label)}</button>
              `).join('')}
            </div>
          </div>

          ${classBooks.length ? `
            <div class="dk-flat-panel" style="grid-column:1 / -1">
              <div class="app-eyebrow set-label">${ms('menu_book', 'ms-xs')} Reading in Class</div>
              <div class="prof-books">
                ${classBooks.map(b => `
                  <button class="prof-book-card" data-dk-pbook="${b.id}">
                    ${b.cover ? `<img src="${b.cover}" alt="">` : ''}
                    <span class="bs">${escapeHtml(b.subject)}</span>
                    <span class="bt">${escapeHtml(b.title)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${(() => {
            const streakDays = deps.getStreakCount ? deps.getStreakCount() : 0
            const wp = state.wordProgress || {}
            const dayCounts = new Map()
            const toKey = ts => {
              const d = new Date(ts)
              if (Number.isNaN(d.getTime())) return ''
              return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
            }
            for (const rec of Object.values(wp)) {
              const k = toKey(rec?.updatedAt || rec?.lastReviewedAt || rec?.nextReviewAt)
              if (k) dayCounts.set(k, (dayCounts.get(k) || 0) + Math.max(1, Number(rec?.attempts || 1)))
            }
            // Mark recent streak days active
            if (streakDays > 0) {
              for (let i = 0; i < Math.min(30, streakDays); i++) {
                const k = toKey(Date.now() - i * 86400000)
                if (k && !dayCounts.has(k)) dayCounts.set(k, 2)
              }
            }
            if (state.lastActiveAt) {
              const k = toKey(state.lastActiveAt)
              if (k && !dayCounts.has(k)) dayCounts.set(k, 1)
            }
            const cells = []
            for (let i = 29; i >= 0; i--) {
              const d = new Date(Date.now() - i * 86400000)
              const k = toKey(d.getTime())
              const cnt = dayCounts.get(k) || 0
              const lv = cnt >= 5 ? 'lv3' : cnt >= 2 ? 'lv2' : cnt >= 1 ? 'lv1' : ''
              const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              cells.push({ label, cnt, lv })
            }
            const allW = getAllWords()
            const masteredWords = (state.recalledIds || []).map(id => allW.find(w => w.id === id)).filter(Boolean)
            return `
              <div class="dk-activity-row">
                <div class="app-card" id="dkActivityCard" style="display:flex;flex-direction:column;gap:12px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div class="app-eyebrow set-label">${ms('local_fire_department', 'ms-xs')} 30-Day Study Activity</div>
                    <div style="display:flex;align-items:center;gap:6px">
                      ${(() => {
                        const sp = deps.getStreakPauseInfo ? deps.getStreakPauseInfo() : { active: false, remainingDays: 7 }
                        return `<button class="chip-btn ${sp.active ? 'on' : ''}" id="dkStreakPauseBtn" title="Pause streak (${sp.remainingDays}/7d bank)">${ms(sp.active ? 'pause_circle' : 'pause', 'ms-xs')} ${sp.active ? 'Paused' : 'Pause'}</button>`
                      })()}
                      <span class="app-pill ${streakDays ? '' : 'red'}" style="font-size:11px">${streakDays} day streak</span>
                    </div>
                  </div>
                  <div class="dk-heatmap-grid">
                    ${cells.map(c => `<div class="dk-hm-cell ${c.lv}" title="${escapeHtml(c.label)}: ${c.cnt ? `${c.cnt} review${c.cnt === 1 ? '' : 's'}` : 'No activity'}"></div>`).join('')}
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <span class="app-pos" style="font-size:11.5px">30 days ago</span>
                    <div style="display:flex;align-items:center;gap:5px;font-size:11px;color:var(--mute)">
                      <span>Less</span>
                      <span class="dk-hm-cell" style="width:12px;height:12px"></span>
                      <span class="dk-hm-cell lv1" style="width:12px;height:12px"></span>
                      <span class="dk-hm-cell lv2" style="width:12px;height:12px"></span>
                      <span class="dk-hm-cell lv3" style="width:12px;height:12px"></span>
                      <span>More</span>
                    </div>
                    <span class="app-pos" style="font-size:11.5px">Today</span>
                  </div>
                </div>

                <div class="app-card" id="dkMasteredCard" style="display:flex;flex-direction:column;gap:12px;align-self:start">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div class="app-eyebrow set-label">${ms('verified', 'ms-xs')} Recently Mastered (${(state.recalledIds || []).length})</div>
                    <button class="chip-btn" id="dkProfQuizBtn">Quick Quiz</button>
                  </div>
                  ${masteredWords.length ? `
                    <div class="dk-mastered-strip">
                      ${masteredWords.map(w => `
                        <div class="dk-mastered-chip" data-dk-open="${w.id}">
                          <span class="serif" style="font-weight:600">${escapeHtml(w.word)}</span>
                          <span class="app-pos" style="font-size:11px">${escapeHtml(w.pos || '')}</span>
                          <button class="speak-btn" data-dk-speak="${escapeHtml(w.word)}" style="width:24px;height:24px;border:none;background:transparent" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
                        </div>
                      `).join('')}
                    </div>
                  ` : `
                    <div class="app-pos" style="line-height:1.5">Words you recall in quizzes or flashcards appear here as you master them.</div>
                    <button class="app-btn p" id="dkProfStartQuiz" style="align-self:flex-start;flex:none;padding:8px 16px">${ms('quiz', 'ms-sm')} Start a Quick Quiz</button>
                  `}
                </div>
              </div>
            `
          })()}
        </div>
      `
    }
