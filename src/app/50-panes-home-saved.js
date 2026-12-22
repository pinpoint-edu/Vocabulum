/* ---------- Render All 4 Pager Panes ---------- */
function buildWordCardHtml(w, meta, saved, activeRems) {
  const wm = getWordMeta(w.id)
  const cover = meta.cover || getCoverForWord(w)
  return `
    <div class="src-row" data-action="open-word" data-id="${w.id}">
      ${cover ? `<img class="src-cover" src="${cover}" alt="">` : ''}
      <div>
        <div class="app-eyebrow">${escapeHtml(w.source)}</div>
        ${w.loc && w.loc.toLowerCase() !== (w.source || '').toLowerCase() ? `<div class="app-pos">${escapeHtml(w.loc)}</div>` : ''}
      </div>
    </div>
    <div data-action="open-word" data-id="${w.id}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
          <div class="app-word">${escapeHtml(w.word)}</div>
          <div class="app-pos">${escapeHtml(w.pos)}</div>
        </div>
        <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
      </div>
      ${wm.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(wm.pron)}/</div>` : ''}
      <div class="app-def">${escapeHtml(w.def)}</div>
      <div class="app-syn"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
    </div>
    <div class="app-btns">
      <button class="app-btn ${saved ? 'saved' : 'p'}" data-action="toggle-save" data-id="${w.id}">
        <span class="ic">${ICONS.saved}</span>${saved ? 'Saved' : 'Save'}
      </button>
      <button class="app-btn" data-action="open-reminders">
        <span class="ic">${ICONS.bell}</span>${activeRems}x / day
      </button>
    </div>
  `
}

function ptrMarkup() {
  return `
    <div class="ptr-indicator" data-ptr-ind>
      <div class="ptr-spinner" data-ptr-spin>
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="3.5" r="2.1" opacity="1"/>
          <circle cx="18" cy="6" r="2" opacity="0.86"/>
          <circle cx="20.5" cy="12" r="1.9" opacity="0.72"/>
          <circle cx="18" cy="18" r="1.8" opacity="0.58"/>
          <circle cx="12" cy="20.5" r="1.7" opacity="0.44"/>
          <circle cx="6" cy="18" r="1.6" opacity="0.32"/>
          <circle cx="3.5" cy="12" r="1.5" opacity="0.22"/>
          <circle cx="6" cy="6" r="1.4" opacity="0.14"/>
        </svg>
      </div>
    </div>
  `
}

function attachPullToRefresh(scrollEl, onRefresh) {
  if (!scrollEl || scrollEl.dataset.ptrBound === '1') return
  scrollEl.dataset.ptrBound = '1'
  let rStartY = 0, rStartX = 0, rPull = 0, rActive = false

  const startPtr = (x, y, target) => {
    if (ptrRefreshing || scrollEl.scrollTop > 2) return
    if (target?.closest('select, input, textarea')) return
    const upEl = target?.closest('#upNextList')
    if (upEl && upEl.scrollTop > 0) return
    rStartY = y
    rStartX = x
    rPull = 0
    rActive = true
  }

  const movePtr = (x, y, e) => {
    if (!rActive || ptrRefreshing) return
    if (scrollEl.scrollTop > 2) { rActive = false; return }
    const dy = y - rStartY
    const dx = x - rStartX
    if (dy <= 6 || Math.abs(dx) > dy * 0.9) return
    if (e && e.cancelable) e.preventDefault()
    rPull = Math.min(82, dy * 0.55)
    const ind = scrollEl.querySelector('[data-ptr-ind]')
    const sp = scrollEl.querySelector('[data-ptr-spin]')
    if (ind) {
      ind.classList.add('dragging')
      ind.style.height = `${rPull}px`
      ind.style.opacity = String(Math.min(1, rPull / 36))
    }
    if (sp) sp.style.transform = `rotate(${rPull * 5}deg)`
  }

  const finishPtr = () => {
    if (!rActive) return
    rActive = false
    const ind = scrollEl.querySelector('[data-ptr-ind]')
    if (!ind) return
    ind.classList.remove('dragging')
    if (rPull >= 46) {
      ptrRefreshing = true
      ind.style.height = ''
      ind.style.opacity = ''
      ind.classList.add('refreshing')
      const startedAt = Date.now()
      Promise.resolve(onRefresh?.())
        .catch(() => {})
        .finally(() => {
          const wait = Math.max(0, 320 - (Date.now() - startedAt))
          setTimeout(() => {
            ptrRefreshing = false
            document.querySelectorAll('[data-ptr-ind]').forEach(el => {
              el.classList.remove('refreshing', 'dragging')
              el.style.height = '0px'
              el.style.opacity = '0'
            })
          }, wait)
        })
    } else {
      ind.style.height = '0px'
      ind.style.opacity = '0'
    }
    rPull = 0
  }

  scrollEl.addEventListener('touchstart', e => {
    if (e.touches.length === 1) startPtr(e.touches[0].clientX, e.touches[0].clientY, e.target)
  }, { passive: true })
  scrollEl.addEventListener('touchmove', e => {
    if (e.touches.length === 1) movePtr(e.touches[0].clientX, e.touches[0].clientY, e)
  }, { passive: false })
  scrollEl.addEventListener('touchend', finishPtr)
  scrollEl.addEventListener('touchcancel', finishPtr)
  scrollEl.addEventListener('mousedown', e => startPtr(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (rActive && e.buttons === 1) movePtr(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', finishPtr)
}

function renderHomePane() {
  const pane = document.getElementById('pane-home')
  const cls = getEffectiveClass()
  const meta = getClassMeta(cls)
  const feed = getFeedWords()
  homeIndex = ((homeIndex % feed.length) + feed.length) % feed.length
  const main = feed[homeIndex]
  const prevW = feed[(homeIndex - 1 + feed.length) % feed.length]
  const nextW = feed[(homeIndex + 1) % feed.length]
  const upNextLimit = cls === 'all' ? 16 : 4
  const upNext = feed.slice(0, upNextLimit)
  const saved = isSaved(main.id)
  const activeRems = state.reminders.filter(r => r.enabled).length

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand app-brand-logo">${getWordmarkHtml(34)}</div>
      <div style="display:flex;align-items:center;gap:8px">
        <div class="class-wrap">
          <span>${escapeHtml(meta.label)}</span>
          <span class="ic class-chev">${ICONS.chevDown}</span>
          <select class="class-select-native" id="classSelect" aria-label="Select class or track">
            <option value="all" ${cls === 'all' ? 'selected' : ''}>All</option>
            ${state.schoolConnected ? Object.values(getCurriculumClasses()).map(c => `<option value="${c.id}" ${cls === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('') : ''}
            <option value="ind" ${cls === 'ind' ? 'selected' : ''}>Independent</option>
          </select>
        </div>
        <button class="cls-dots-btn" id="phoneNotifBtn" aria-label="Notifications &amp; Reminders" title="Notifications &amp; Reminders" style="position:relative">
          <span class="ic">${ICONS.bell}</span>
          ${activeRems > 0 ? `<span style="position:absolute;top:6px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--red)"></span>` : ''}
        </button>
        <div class="cls-dots-wrap">
          <button class="cls-dots-btn" id="phoneCreateBtn" aria-label="Create word or set">${ms('add', 'ms-sm')}</button>
          <div class="cls-dots-menu" id="phoneCreateMenu">
            <button type="button" id="phoneCreateWordOpt">${ms('spellcheck', 'ms-xs')} Individual Word</button>
            <button type="button" id="phoneCreateSetOpt">${ms('library_books', 'ms-xs')} Study Set</button>
          </div>
        </div>
      </div>
    </div>

    ${(() => {
      const nextAssign = getUpcomingClassAssignments()[0]
      const due = getDueReviewIds()
      return `
        ${nextAssign ? `
          <button class="due-review-bar" id="phoneDueAssignBtn">
            <span>${ms('assignment', 'ms-sm')} <b>${escapeHtml(nextAssign.dueLabel)}:</b> ${escapeHtml(nextAssign.title)}</span>
            <span class="app-pos" style="color:var(--red);font-weight:600">Practice →</span>
          </button>
        ` : ''}
        ${due.length ? `
          <button class="due-review-bar" id="phoneDueReviewBtn">
            <span>${ms('schedule', 'ms-sm')} <b>${due.length} word${due.length === 1 ? '' : 's'} due for review</b></span>
            <span class="app-pos" style="color:var(--red);font-weight:600">Review →</span>
          </button>
        ` : ''}
      `
    })()}

    <div class="swipe-deck" id="swipeDeck">
      <div class="app-card swipe-ghost" id="swipeGhostPrev">${buildWordCardHtml(prevW, meta, isSaved(prevW.id), activeRems)}</div>
      <div class="app-card swipe-ghost" id="swipeGhostNext">${buildWordCardHtml(nextW, meta, isSaved(nextW.id), activeRems)}</div>
      <div class="app-card swipe-card" id="swipeCard">${buildWordCardHtml(main, meta, saved, activeRems)}</div>
    </div>

    <div class="swipe-dots">
      ${(() => {
        const count = Math.min(6, feed.length)
        const activeDot = homeIndex % count
        return Array.from({ length: count }, (_, i) => `<span class="swipe-dot ${i === activeDot ? 'on' : ''}" data-dot="${i}"></span>`).join('')
      })()}
    </div>

    <div class="app-eyebrow" style="color:var(--mute)">${cls === 'ela' || cls === 'bio' ? 'Next 48 Hours' : 'Up Next'}</div>
    <div class="app-list ${cls === 'all' ? 'up-next-scroll' : ''}" id="upNextList">
      ${upNext.map((w, i) => {
        const slot = getScheduledSlotLabel(i)
        return cls === 'all' ? `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(slot)}" style="padding:10px 14px">
            <div class="w" style="font-size:17px">${escapeHtml(w.word)}</div>
            ${slot ? `<span class="tag">${escapeHtml(slot)}</span>` : ''}
          </div>
        ` : `
          <div class="app-item" data-action="open-word" data-id="${w.id}" data-sched="${escapeHtml(slot)}">
            <div>
              <div class="w">${escapeHtml(w.word)}</div>
              <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}${w.loc && w.loc.toLowerCase() !== (w.source || '').toLowerCase() ? ' · ' + escapeHtml(w.loc) : ''}</div>
            </div>
            ${slot ? `<span class="tag">${escapeHtml(slot)}</span>` : ''}
          </div>
        `
      }).join('')}
    </div>
  `

  const pDueAssign = pane.querySelector('#phoneDueAssignBtn')
  if (pDueAssign) pDueAssign.onclick = () => {
    const next = getUpcomingClassAssignments()[0]
    if (next?.wordIds?.length) openPracticeMenu(next.wordIds, next.title)
  }
  const pNotifBtn = pane.querySelector('#phoneNotifBtn')
  if (pNotifBtn) pNotifBtn.onclick = () => openRemindersModal()
  const pCreateBtn = pane.querySelector('#phoneCreateBtn')
  const pCreateMenu = pane.querySelector('#phoneCreateMenu')
  if (pCreateBtn && pCreateMenu) {
    pCreateBtn.onclick = e => {
      e.stopPropagation()
      document.querySelectorAll('.cls-dots-menu.open').forEach(x => { if (x !== pCreateMenu) x.classList.remove('open') })
      pCreateMenu.classList.toggle('open')
    }
  }
  const pCreateWord = pane.querySelector('#phoneCreateWordOpt')
  if (pCreateWord) pCreateWord.onclick = e => { e.stopPropagation(); pCreateMenu?.classList.remove('open'); openCreateWordModal() }
  const pCreateSet = pane.querySelector('#phoneCreateSetOpt')
  if (pCreateSet) pCreateSet.onclick = e => { e.stopPropagation(); pCreateMenu?.classList.remove('open'); openCreateSetModal() }

  const classSel = pane.querySelector('#classSelect')
  if (classSel) {
    classSel.onchange = e => {
      state.activeClass = e.target.value
      homeIndex = 0
      saveState()
      renderHomePane()
    }
  }
  pane.querySelectorAll('[data-dot]').forEach(dot => {
    dot.onclick = () => {
      const count = Math.min(6, feed.length)
      const base = Math.floor(homeIndex / count) * count
      homeIndex = (base + Number(dot.dataset.dot)) % feed.length
      renderHomePane()
    }
  })
  const dueBtn = pane.querySelector('#phoneDueReviewBtn')
  if (dueBtn) dueBtn.onclick = () => {
    const due = getDueReviewIds()
    if (due.length) openMixedQuiz(due, 'Due for Review', 0, 0)
  }
  attachCardSwipe(pane.querySelector('#swipeDeck'), feed.length)
  bindCommonHandlers(pane)
}

function openManageCollectionsSheet(allCollNames) {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:22px">Manage Sets</div>
      <button class="sheet-icon-btn confirm" id="mngDoneBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    <div>
      <div class="app-pos" style="margin-bottom:6px">SORT WORDS</div>
      <div class="app-seg">
        <button class="${savedWordSort === 'recent' ? 'on' : ''}" data-wsort="recent">Recent</button>
        <button class="${savedWordSort === 'az' ? 'on' : ''}" data-wsort="az">A – Z</button>
        <button class="${savedWordSort === 'review' ? 'on' : ''}" data-wsort="review">Unrecalled</button>
      </div>
    </div>

    <div>
      <div class="app-pos" style="margin-bottom:6px">SORT SETS</div>
      <div class="app-seg">
        <button class="${savedCollSort === 'default' ? 'on' : ''}" data-csort="default">Default</button>
        <button class="${savedCollSort === 'count' ? 'on' : ''}" data-csort="count">Most Words</button>
        <button class="${savedCollSort === 'az' ? 'on' : ''}" data-csort="az">A – Z</button>
      </div>
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#mngDoneBtn').onclick = closeSheet
  content.querySelectorAll('[data-wsort]').forEach(btn => {
    btn.onclick = () => {
      savedWordSort = btn.dataset.wsort
      renderSavedPane()
      openManageCollectionsSheet(allCollNames)
    }
  })
  content.querySelectorAll('[data-csort]').forEach(btn => {
    btn.onclick = () => {
      savedCollSort = btn.dataset.csort
      renderSavedPane()
      openManageCollectionsSheet(allCollNames)
    }
  })
}

function renderSavedPane() {
  const pane = document.getElementById('pane-saved')
  const savedWords = state.savedIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  const filtered = savedSearch
    ? savedWords.filter(w => w.word.toLowerCase().includes(savedSearch.toLowerCase()) || w.synonyms.join(' ').toLowerCase().includes(savedSearch.toLowerCase()))
    : savedWords

  // Group saved words automatically into Book & Interest collections
  const groups = new Map()
  for (const w of filtered) {
    const key = getCollectionName(w)
    if (!groups.has(key)) groups.set(key, { name: key, cover: getCoverForWord(w), words: [] })
    groups.get(key).words.push(w)
  }

  let groupList = [...groups.values()]
  for (const g of groupList) {
    if (savedWordSort === 'az') g.words.sort((a, b) => a.word.localeCompare(b.word))
    else if (savedWordSort === 'review') g.words.sort((a, b) => Number(state.recalledIds.includes(a.id)) - Number(state.recalledIds.includes(b.id)))
  }
  if (savedCollSort === 'count') groupList.sort((a, b) => b.words.length - a.words.length)
  else if (savedCollSort === 'az') groupList.sort((a, b) => a.name.localeCompare(b.name))

  const allCollNames = groupList.map(g => g.name)
  const openColl = openSavedCollName ? groupList.find(g => g.name === openSavedCollName) : null

  if (openColl) {
    pane.innerHTML = `
      ${ptrMarkup()}
      <div class="app-head">
        <button class="detail-back" id="savedBackColls" style="margin:0"><span class="ic">${ICONS.chevLeft}</span>Saved</button>
        <span class="app-pill" style="font-size:11px">${openColl.words.length} WORD${openColl.words.length === 1 ? '' : 'S'}</span>
      </div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;gap:12px">
          ${openColl.cover ? `<img class="curr-cover" src="${openColl.cover}" style="width:46px;height:66px" alt="">` : ''}
          <div style="min-width:0">
            <div class="app-eyebrow">SET</div>
            <div class="serif" style="font-size:24px;line-height:1.15;margin-top:2px">${escapeHtml(openColl.name)}</div>
          </div>
        </div>
        <div class="app-btns" style="margin-top:0">
          <button class="app-btn" id="collFcBtn">${ms('style', 'ms-sm')} Flashcards</button>
          <button class="app-btn p" id="collQzBtn">${ms('quiz', 'ms-sm')} Quiz</button>
        </div>
        ${(() => {
          const customMatch = (state.customSets || []).find(s => !s.remoteClassId && s.name === openColl.name)
          return customMatch ? `
            <div class="app-btns" style="margin-top:0">
              <button class="app-btn" id="collEditSetBtn" data-edit-set="${escapeHtml(customMatch.id)}">${ms('edit', 'ms-sm')} Edit Set</button>
              <button class="app-btn" id="collPrintBtn">${ms('print', 'ms-sm')} Print Quiz</button>
            </div>
          ` : ''
        })()}
      </div>
      <div class="app-list">
        ${openColl.words.map(w => {
          const done = state.recalledIds.includes(w.id)
          return `
            <div class="swipe-del-wrap compact" data-swipe-id="${w.id}">
              <div class="swipe-del-bg" data-del-btn="${w.id}">Remove</div>
              <div class="saved-row swipe-del-fg" data-action="open-word" data-id="${w.id}" data-coll="${escapeHtml(openColl.name)}">
                <div class="saved-row-main">
                  <span class="w">${escapeHtml(w.word)}</span>
                  <span class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</span>
                </div>
                <span class="saved-status-ic ${done ? 'done' : ''}"><span class="ic">${done ? ICONS.check : ICONS.saved}</span></span>
              </div>
            </div>
          `
        }).join('')}
      </div>
    `
    pane.querySelector('#savedBackColls').onclick = () => { openSavedCollName = null; renderSavedPane() }
    pane.querySelector('#collFcBtn').onclick = () => openFlashcards(openColl.words.map(x => x.id), openColl.name, 0, 0)
    pane.querySelector('#collQzBtn').onclick = () => openMixedQuiz(openColl.words.map(x => x.id), openColl.name, 0, 0)
    const editSetBtn = pane.querySelector('#collEditSetBtn')
    if (editSetBtn) editSetBtn.onclick = () => openCreateSetModal('', editSetBtn.dataset.editSet)
    const printSetBtn = pane.querySelector('#collPrintBtn')
    if (printSetBtn) printSetBtn.onclick = () => printVocabQuiz(openColl.name, openColl.words)
    pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
      el.onclick = () => {
        if (Date.now() < suppressClickUntil) return
        openOverlay({ type: 'detail', wordId: el.dataset.id, listIds: openColl.words.map(x => x.id) })
      }
    })
    attachSwipeToDelete(pane, id => {
      state.savedIds = state.savedIds.filter(x => x !== id)
      saveState()
      renderAll()
      showToast('Removed from Saved')
    })
    bindCommonHandlers(pane, true)
    return
  }

  pane.innerHTML = `
    ${ptrMarkup()}
    <div class="app-head">
      <div class="app-brand">Saved</div>
      <button class="chip-btn set-label" id="manageSavedBtn">${ms('tune', 'ms-xs')} Manage</button>
    </div>
    <input class="app-input" id="savedSearchInput" placeholder="Search saved..." value="${escapeHtml(savedSearch)}">
    <div style="display:flex;gap:8px">
      <input class="app-input" id="phoneLookupInp" placeholder="Look up any word...">
      <button class="app-btn p" id="phoneLookupBtn" style="flex:none;padding:0 14px">${ms('add', 'ms-sm')} Save</button>
    </div>
    ${savedWords.length ? `<button class="app-btn p" data-action="practice-all" style="width:100%">Practice All (${savedWords.length})</button>` : ''}
    ${groupList.length ? `
      <div style="display:flex;flex-direction:column;gap:9px">
        ${groupList.map(g => `
          <div class="saved-coll-row" data-open-coll="${escapeHtml(g.name)}">
            <div class="saved-coll-left">
              ${g.cover ? `<img class="saved-coll-thumb" src="${g.cover}" alt="">` : ''}
              <div style="min-width:0">
                <div class="saved-coll-name">${escapeHtml(g.name)}</div>
                <div class="app-pos" style="font-size:11px">${g.words.length} word${g.words.length === 1 ? '' : 's'}</div>
              </div>
            </div>
            <div class="saved-coll-pills-wrap">
              <div class="saved-coll-pills">
                ${g.words.slice(0, 6).map(w => `<span class="saved-word-pill">${escapeHtml(w.word)}</span>`).join('')}
              </div>
              <span class="saved-coll-fade" aria-hidden="true"></span>
            </div>
            <button class="saved-coll-open" data-open-coll="${escapeHtml(g.name)}">Open</button>
          </div>
        `).join('')}
      </div>
    ` : `<div class="app-card" style="text-align:center;color:var(--mute)">No saved words</div>`}
  `

  const pLookBtn = pane.querySelector('#phoneLookupBtn')
  const pLookInp = pane.querySelector('#phoneLookupInp')
  const runPhoneLookup = async () => {
    const raw = (pLookInp?.value || '').trim()
    if (!raw) return
    if (pLookBtn) pLookBtn.disabled = true
    showToast(`Looking up "${raw}"…`)
    const w = await lookupAndSavePersonalWord(raw)
    if (pLookBtn) pLookBtn.disabled = false
    if (w) {
      if (pLookInp) pLookInp.value = ''
      renderAll()
      showToast(`Saved "${w.word}"`)
    }
  }
  if (pLookBtn) pLookBtn.onclick = runPhoneLookup
  if (pLookInp) pLookInp.onkeydown = e => { if (e.key === 'Enter') runPhoneLookup() }

  pane.querySelectorAll('[data-open-coll]').forEach(el => {
    el.onclick = e => {
      e.stopPropagation()
      openSavedCollName = el.dataset.openColl
      renderSavedPane()
    }
  })
  pane.querySelector('#manageSavedBtn').onclick = () => openManageCollectionsSheet(allCollNames)
  const inp = pane.querySelector('#savedSearchInput')
  inp.oninput = e => {
    savedSearch = e.target.value
    renderSavedPane()
    const n = document.getElementById('savedSearchInput')
    if (n) { n.focus(); n.selectionStart = n.selectionEnd = n.value.length }
  }
  const pracAll = pane.querySelector('[data-action="practice-all"]')
  if (pracAll) pracAll.onclick = () => openPracticeMenu([...state.savedIds], 'All Saved')
  pane.querySelectorAll('[data-practice-coll]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const g = groups.get(btn.dataset.practiceColl)
      if (g) openPracticeMenu(g.words.map(w => w.id), g.name)
    }
  })
  pane.querySelectorAll('[data-toggle-coll]').forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.toggleColl
      if (collapsedColls.has(name)) collapsedColls.delete(name)
      else collapsedColls.add(name)
      renderSavedPane()
    }
  })
  pane.querySelectorAll('[data-action="open-word"]').forEach(el => {
    el.onclick = () => {
      if (Date.now() < suppressClickUntil) return
      const g = groups.get(el.dataset.coll)
      const listIds = g ? g.words.map(x => x.id) : state.savedIds
      openOverlay({ type: 'detail', wordId: el.dataset.id, listIds })
    }
  })
  attachSwipeToDelete(pane, id => {
    state.savedIds = state.savedIds.filter(x => x !== id)
    saveState()
    renderAll()
    showToast('Removed from Saved')
  })
  bindCommonHandlers(pane, true)
}

