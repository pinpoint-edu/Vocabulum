/* ---------- Pager & Draggable Dock Sync ---------- */
function getTabIndex() {
  const i = TABS.indexOf(state.tab)
  return i >= 0 ? i : 0
}

function setPagerPosition(idx, animate = true) {
  const track = document.getElementById('pagerTrack')
  const pill = document.getElementById('dockPill')
  track.classList.toggle('dragging', !animate)
  pill.classList.toggle('dragging', !animate)
  track.style.transform = `translateX(${-idx * 25}%)`
  pill.style.transform = `translateX(${idx * 100}%)`
  document.querySelectorAll('#appDock .dock-btn').forEach((b, i) => {
    b.classList.toggle('on', i === idx)
  })
}

function switchTab(tabName) {
  state.tab = tabName
  saveState()
  setPagerPosition(getTabIndex(), true)
}

/* ---------- Overlay (Word Detail / Teacher / School Finder) ---------- */
function openOverlay(spec) {
  const el = document.getElementById('overlayView')
  if (
    spec?.type === 'detail' &&
    activeOverlay?.type === 'detail' &&
    activeOverlay.wordId === spec.wordId &&
    el?.classList.contains('open')
  ) {
    closeOverlay()
    return
  }
  activeOverlay = spec
  renderOverlay()
  el.style.transform = ''
  requestAnimationFrame(() => el.classList.add('open'))
}

function openEditWordModal(wordId) {
  const w = getWordById(wordId)
  if (!w) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll', 'pq-fullscreen')
  bd.classList.remove('fullscreen-mode')

  const stdPos = ['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'interj.', 'phrase']
  const curPos = String(w.pos || '').trim()
  const isOtherPos = Boolean(curPos && !stdPos.includes(curPos))
  const assignedBk = getAssignedBooks().find(b => (b.words || []).some(x => x && x.id === w.id))
  const origBookQuote = String(
    w.originalBookQuote ||
    ((w.quoteFromBook === true || (w.quoteFromBook !== false && assignedBk)) ? (w.quote || '') : '')
  ).trim()
  let quoteFromBookDraft = Boolean(origBookQuote && String(w.quote || '').trim() === origBookQuote && w.quoteFromBook !== false)

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="app-eyebrow">Edit Class Word</div>
        <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(w.word)}</div>
      </div>
      <button class="sheet-icon-btn" id="ewCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
    </div>
    <div class="name-row">
      <div>
        <div class="app-pos" style="margin-bottom:5px">WORD</div>
        <input class="app-input" id="ewWordInp" value="${escapeHtml(w.word || '')}" placeholder="Word">
      </div>
      <div>
        <div class="app-pos" style="margin-bottom:5px">PART OF SPEECH</div>
        <select class="app-select" id="ewPosSel">
          <option value="" ${!curPos ? 'selected' : ''}>Select...</option>
          <option value="n." ${curPos === 'n.' ? 'selected' : ''}>Noun (n.)</option>
          <option value="v." ${curPos === 'v.' ? 'selected' : ''}>Verb (v.)</option>
          <option value="adj." ${curPos === 'adj.' ? 'selected' : ''}>Adjective (adj.)</option>
          <option value="adv." ${curPos === 'adv.' ? 'selected' : ''}>Adverb (adv.)</option>
          <option value="prep." ${curPos === 'prep.' ? 'selected' : ''}>Preposition (prep.)</option>
          <option value="conj." ${curPos === 'conj.' ? 'selected' : ''}>Conjunction (conj.)</option>
          <option value="interj." ${curPos === 'interj.' ? 'selected' : ''}>Interjection (interj.)</option>
          <option value="phrase" ${curPos === 'phrase' ? 'selected' : ''}>Phrase / Idiom</option>
          <option value="other" ${isOtherPos ? 'selected' : ''}>Other...</option>
        </select>
      </div>
    </div>
    <div id="ewPosOtherWrap" style="${isOtherPos ? '' : 'display:none'}">
      <div class="app-pos" style="margin-bottom:5px">CUSTOM PART OF SPEECH</div>
      <input class="app-input" id="ewPosInp" value="${escapeHtml(isOtherPos ? curPos : '')}" placeholder="e.g. pron., aux. v., prefix">
    </div>
    <div>
      <div class="app-pos" style="margin-bottom:5px">DEFINITION</div>
      <textarea class="app-textarea" id="ewDefInp" style="min-height:92px" placeholder="Enter definition...">${escapeHtml(w.def || '')}</textarea>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px">
        <span class="app-pos">QUOTE / EXAMPLE (OPTIONAL)</span>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          ${origBookQuote ? `<button type="button" class="chip-btn" id="ewRestoreBookQuoteBtn" style="padding:3px 9px;font-size:11.5px;${quoteFromBookDraft ? 'display:none' : ''}">${ms('menu_book', 'ms-xs')} Use Book Quote</button>` : ''}
          <button type="button" class="chip-btn" id="ewGenExBtn" style="padding:3px 9px;font-size:11.5px">${ms('format_quote', 'ms-xs')} Generate</button>
          <button type="button" class="chip-btn" id="ewReportExBtn" style="padding:3px 8px;font-size:11.5px;color:var(--red);${(!w.quote || quoteFromBookDraft) ? 'display:none' : ''}" title="Report inappropriate example">${ms('flag', 'ms-xs')} Report</button>
        </div>
      </div>
      <textarea class="app-textarea" id="ewQuoteInp" style="min-height:68px" placeholder="Optional quote or example sentence...">${escapeHtml(w.quote || '')}</textarea>
    </div>
    <div>
      <div class="app-pos" style="margin-bottom:5px">SYNONYMS (COMMA-SEPARATED)</div>
      <input class="app-input" id="ewSynInp" value="${escapeHtml((Array.isArray(w.synonyms) ? w.synonyms : []).join(', '))}" placeholder="e.g. practical, realistic, sensible">
    </div>
    <div class="app-btns" style="margin-top:4px">
      <button type="button" class="app-btn" id="ewCancelBtn">Cancel</button>
      <button type="button" class="app-btn p" id="ewSaveBtn">${ms('check', 'ms-sm')} Save</button>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#ewCloseBtn').onclick = closeSheet
  content.querySelector('#ewCancelBtn').onclick = closeSheet
  const ewPosSel = content.querySelector('#ewPosSel')
  const ewPosOtherWrap = content.querySelector('#ewPosOtherWrap')
  if (ewPosSel && ewPosOtherWrap) {
    ewPosSel.onchange = () => {
      ewPosOtherWrap.style.display = ewPosSel.value === 'other' ? '' : 'none'
      if (ewPosSel.value === 'other') content.querySelector('#ewPosInp')?.focus()
    }
  }
  const ewQuoteEl = content.querySelector('#ewQuoteInp')
  const ewRestoreBtn = content.querySelector('#ewRestoreBookQuoteBtn')
  const ewReportBtn = content.querySelector('#ewReportExBtn')
  const ewGenExBtn = content.querySelector('#ewGenExBtn')
  let ewCachedEx = ''

  const syncGenLabel = async () => {
    if (!ewGenExBtn) return
    const wTxt = (content.querySelector('#ewWordInp')?.value || '').trim()
    const dTxt = (content.querySelector('#ewDefInp')?.value || '').trim()
    if (!wTxt || !dTxt) {
      ewCachedEx = ''
      ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate`
      return
    }
    const hit = await DB.peekCachedExample?.(wTxt, dTxt)
    ewCachedEx = hit || ''
    ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} ${ewCachedEx ? 'Use Example' : 'Generate'}`
  }

  const syncRestoreVisibility = () => {
    const curVal = (ewQuoteEl?.value || '').trim()
    quoteFromBookDraft = Boolean(origBookQuote && curVal && curVal === origBookQuote)
    if (ewRestoreBtn && origBookQuote) ewRestoreBtn.style.display = quoteFromBookDraft ? 'none' : ''
    if (ewReportBtn) ewReportBtn.style.display = (curVal && !quoteFromBookDraft) ? '' : 'none'
  }
  if (ewQuoteEl) ewQuoteEl.oninput = syncRestoreVisibility
  content.querySelector('#ewWordInp')?.addEventListener('blur', syncGenLabel)
  content.querySelector('#ewDefInp')?.addEventListener('blur', syncGenLabel)
  syncGenLabel()

  if (ewRestoreBtn) ewRestoreBtn.onclick = () => {
    if (ewQuoteEl && origBookQuote) {
      ewQuoteEl.value = origBookQuote
      quoteFromBookDraft = true
      syncRestoreVisibility()
    }
  }
  if (ewReportBtn) ewReportBtn.onclick = () => {
    const curVal = (ewQuoteEl?.value || '').trim()
    if (!curVal) return
    const wTxt = (content.querySelector('#ewWordInp')?.value || w.word || '').trim()
    const dTxt = (content.querySelector('#ewDefInp')?.value || w.def || '').trim()
    let box = content.querySelector('#ewReportInlineBox')
    if (box) { box.remove(); return }
    box = document.createElement('div')
    box.id = 'ewReportInlineBox'
    box.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--red);background:var(--inset);margin-top:6px'
    box.innerHTML = `
      <div class="app-pos" style="color:var(--red);font-weight:600;font-size:12px">Report this example sentence for admin review</div>
      <input class="app-input" id="ewReportReasonInp" placeholder="Optional reason (e.g. off-topic, too dark)...">
      <div class="app-btns" style="margin-top:0">
        <button type="button" class="app-btn" id="ewReportCancelBtn">Cancel</button>
        <button type="button" class="app-btn p" id="ewReportSendBtn">Send Report</button>
      </div>
    `
    ewQuoteEl?.parentElement?.appendChild(box)
    box.querySelector('#ewReportReasonInp')?.focus()
    box.querySelector('#ewReportCancelBtn').onclick = () => box.remove()
    box.querySelector('#ewReportSendBtn').onclick = async e => {
      const sendBtn = e.currentTarget
      const reason = (box.querySelector('#ewReportReasonInp')?.value || '').trim()
      sendBtn.disabled = true; sendBtn.textContent = 'Sending...'
      const res = await DB.reportWordExample?.({ word: wTxt, def: dTxt, example: curVal, reason })
      if (!res?.ok) { sendBtn.disabled = false; sendBtn.textContent = 'Send Report'; return showToast(res?.error || 'Could not send report') }
      box.remove()
      showToast('Reported example to admin review')
    }
  }
  if (ewGenExBtn) ewGenExBtn.onclick = async () => {
    const wTxt = (content.querySelector('#ewWordInp')?.value || '').trim()
    const dTxt = (content.querySelector('#ewDefInp')?.value || '').trim()
    const pSel = content.querySelector('#ewPosSel')?.value || ''
    const pTxt = pSel === 'other' ? (content.querySelector('#ewPosInp')?.value || '').trim() : pSel
    if (!wTxt || !dTxt) return showToast('Enter a word and definition first')
    if (ewCachedEx) {
      if (ewQuoteEl) ewQuoteEl.value = ewCachedEx
      quoteFromBookDraft = false
      syncRestoreVisibility()
      return
    }
    ewGenExBtn.disabled = true
    ewGenExBtn.textContent = 'Generating...'
    const res = await DB.generateWordExamples([{ word: wTxt, def: dTxt, pos: pTxt }])
    ewGenExBtn.disabled = false
    if (!res.ok) {
      ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate`
      return showToast(res.error || 'Could not generate example')
    }
    const list = res.results[DB.makeExampleKey(wTxt, dTxt)] || []
    if (!list.length) {
      ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Generate`
      return showToast('No example returned')
    }
    ewCachedEx = list[0]
    ewGenExBtn.innerHTML = `${ms('format_quote', 'ms-xs')} Use Example`
    if (ewQuoteEl) ewQuoteEl.value = ewCachedEx
    quoteFromBookDraft = false
    syncRestoreVisibility()
  }
  content.querySelector('#ewSaveBtn').onclick = () => {
    const nextWord = (content.querySelector('#ewWordInp')?.value || '').trim()
    const selPosVal = content.querySelector('#ewPosSel')?.value || ''
    const nextPos = selPosVal === 'other'
      ? (content.querySelector('#ewPosInp')?.value || '').trim()
      : selPosVal.trim()
    const nextDef = (content.querySelector('#ewDefInp')?.value || '').trim()
    const nextQuote = (content.querySelector('#ewQuoteInp')?.value || '').trim()
    const nextSyns = (content.querySelector('#ewSynInp')?.value || '').split(',').map(s => s.trim()).filter(Boolean)
    if (!nextWord) return showToast('Word cannot be empty')
    if (!nextDef) return showToast('Definition cannot be empty')

    const patch = item => {
      item.word = nextWord
      item.pos = nextPos || item.pos || ''
      item.def = nextDef
      if (origBookQuote && !item.originalBookQuote) item.originalBookQuote = origBookQuote
      item.quote = nextQuote
      item.quoteFromBook = Boolean(origBookQuote && nextQuote && nextQuote === origBookQuote)
      item.synonyms = nextSyns
    }

    let updated = false
    for (const cw of (state.customWords || [])) {
      if (cw && cw.id === wordId) { patch(cw); updated = true }
    }
    for (const bk of getAssignedBooks()) {
      for (const bw of (bk.words || [])) {
        if (bw && bw.id === wordId) { patch(bw); updated = true }
      }
    }
    for (const st of (state.customSets || [])) {
      for (const sw of (st.words || [])) {
        if (sw && sw.id === wordId) { patch(sw); updated = true }
      }
    }
    if (!updated) {
      // Fallback: also patch base object if it came from built-in catalog
      patch(w)
    }

    saveState()
    if (state.role === 'teacher') syncPublishedTeacherClasses(getTeacherClasses())
    closeSheet()
    renderAll()
    if (activeOverlay?.type === 'detail') renderOverlay()
    showToast(`Updated "${nextWord}"`)
  }
}

function closeOverlay() {
  const el = document.getElementById('overlayView')
  el.classList.remove('open', 'dragging')
  el.style.transform = ''
  activeOverlay = null
}

function renderOverlay() {
  const el = document.getElementById('overlayView')
  if (!activeOverlay) return

  if (activeOverlay.type === 'detail') {
    const w = getWordById(activeOverlay.wordId)
    const listIds = Array.isArray(activeOverlay.listIds) && activeOverlay.listIds.length
      ? activeOverlay.listIds
      : getFeedWords().map(x => x.id)
    const idx = listIds.indexOf(w.id)
    const hasMulti = listIds.length > 1
    const canPrev = hasMulti && idx > 0
    const canNext = hasMulti && idx >= 0 && idx < listIds.length - 1
    const prevId = canPrev ? listIds[idx - 1] : w.id
    const nextId = canNext ? listIds[idx + 1] : w.id
    const prevW = getWordById(prevId)
    const nextW = getWordById(nextId)
    const saved = isSaved(w.id)
    const cover = getCoverForWord(w)
    const wm = getWordMeta(w.id)
    const enabledCount = state.reminders.filter(r => r.enabled).length
    const schedLabel = activeOverlay.schedLabel || getScheduledSlotLabel(Math.max(0, idx))

    const buildDetailCard = (item, isMain = false) => {
      const c = getCoverForWord(item)
      const m = getWordMeta(item.id)
      const rcs = isMain ? window.VOCABULUM_AUDIO?.getReadCardState?.() : null
      const activeR = Boolean(rcs && rcs.phase !== 'idle' && (rcs.wordId === String(item.id) || rcs.wordId === String(item.word)))
      return `
        <div class="src-row">
          ${c ? `<img class="src-cover" src="${c}" alt="">` : ''}
          <div>
            <div class="app-eyebrow">${escapeHtml(item.source)}</div>
            ${item.loc && item.loc.toLowerCase() !== (item.source || '').toLowerCase() ? `<div class="app-pos">${escapeHtml(item.loc)}</div>` : ''}
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
            <div class="app-word">${escapeHtml(item.word)}</div>
            <div class="app-pos">${escapeHtml(item.pos || '')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex:none">
            ${state.role === 'teacher' ? `<button class="speak-btn" data-action="edit-word-def" data-id="${escapeHtml(item.id)}" title="Edit definition" aria-label="Edit word">${ms('edit', 'ms-sm')}</button>` : ''}
            <button type="button" class="chip-btn ${state.slowAudio ? 'on' : ''}" ${isMain ? 'id="detailSlowAudioBtn"' : ''} title="Slow pronunciation (0.75x)" style="padding:6px 9px;font-size:11.5px;font-weight:700">0.75x</button>
            <button type="button" class="read-card-btn ${activeR ? rcs.phase : ''}" ${isMain ? 'id="detailReadCardBtn"' : ''} style="--read-prog:${activeR ? rcs.prog : 0}%" title="Read whole card aloud">
              <span class="rcb-base">${ms('record_voice_over', 'ms-xs')} Read</span>
              <span class="rcb-fill" aria-hidden="true">${ms('record_voice_over', 'ms-xs')} Read</span>
            </button>
            <button class="speak-btn" data-action="speak" data-word="${escapeHtml(item.word)}" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
          </div>
        </div>
        ${m.pron ? `<div class="app-pos" style="margin-top:2px">/${escapeHtml(m.pron)}/</div>` : ''}
        <div class="app-def">${escapeHtml(item.def || '')}</div>
        ${(() => {
          const exTxt = String(item.quote || item.example || '').trim()
          return exTxt ? `<div class="quote-box"><i>"${highlightQuoteWord(exTxt, item)}"</i>${buildBookQuoteAttributionHtml(item)}</div>` : ''
        })()}
      `
    }

    const wMeta = getWordMeta(w.id)
    const wRoots = getWordRoots(w)
    const wRelated = getRelatedWordsByRoot(w, 4)

    el.innerHTML = `
      <div class="app-head">
        <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
        ${schedLabel ? `<div class="app-pill">${escapeHtml(schedLabel)}</div>` : ''}
      </div>
      <div class="swipe-deck" id="detailSwipeDeck">
        <div class="app-card swipe-ghost" id="detailGhostPrev">${buildDetailCard(prevW, false)}</div>
        <div class="app-card swipe-ghost" id="detailGhostNext">${buildDetailCard(nextW, false)}</div>
        <div class="app-card swipe-card" id="detailWordCard">${buildDetailCard(w, true)}</div>
      </div>

      <div class="app-card" style="display:flex;flex-direction:column;gap:10px;padding:13px 15px">
        <div class="app-eyebrow set-label">${ms('edit_note', 'ms-xs')} Study Notes</div>
        <input class="note-inline-inp" id="detailWordNoteInp" maxlength="140" placeholder="Add a personal memory note (shows on flashcards)..." value="${escapeHtml(state.wordNotes?.[w.id] || '')}">
        ${Array.isArray(w.synonyms) && w.synonyms.length ? `<div class="app-syn" style="margin:0;padding-top:6px;border-top:1px solid var(--line)"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>` : ''}
        ${wMeta.root ? `<div class="root-note" style="margin:0;padding-top:6px"><b>Origin</b>${escapeHtml(wMeta.root)}</div>` : ''}
        ${wRoots.length ? `
          <div style="display:flex;flex-direction:column;gap:6px;padding-top:4px">
            <div class="root-chip-row">
              ${wRoots.map(r => `<span class="root-chip"><b>${escapeHtml(r.label)}</b> ${escapeHtml(r.meaning)}</span>`).join('')}
            </div>
            ${wRelated.length ? `
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="app-pos" style="font-size:11.5px">Same root:</span>
                ${wRelated.map(rw => `<button class="chip-btn" data-root-jump="${escapeHtml(rw.id)}" style="font-size:11.5px;padding:3px 9px">${escapeHtml(rw.word)}</button>`).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>

      <div class="app-btns" style="margin-top:2px">
        ${canPrev ? `<button class="app-btn" id="detailPrevBtn">Prev</button>` : ''}
        <button class="app-btn ${saved ? 'saved' : ''}" data-action="toggle-save" data-id="${w.id}">${saved ? 'Saved ✓' : 'Save'}</button>
        <button class="app-btn p" data-action="quiz" data-id="${w.id}">Recall</button>
        ${canNext ? `<button class="app-btn" id="detailNextBtn">Next</button>` : ''}
      </div>
    `
    const noteInp = el.querySelector('#detailWordNoteInp')
    if (noteInp) noteInp.oninput = e => setWordNote(w.id, e.target.value)
    const dSlowBtn = el.querySelector('#detailSlowAudioBtn')
    if (dSlowBtn) dSlowBtn.onclick = e => {
      e.stopPropagation()
      toggleSlowAudio()
      dSlowBtn.classList.toggle('on', Boolean(state.slowAudio))
    }
    const dReadBtn = el.querySelector('#detailReadCardBtn')
    if (dReadBtn) dReadBtn.onclick = e => {
      e.stopPropagation()
      readCardAloud(w, dReadBtn)
    }
    const dPrevBtn = el.querySelector('#detailPrevBtn')
    if (dPrevBtn) dPrevBtn.onclick = () => {
      activeOverlay = { type: 'detail', wordId: prevW.id, listIds }
      renderOverlay()
    }
    const dNextBtn = el.querySelector('#detailNextBtn')
    if (dNextBtn) dNextBtn.onclick = () => {
      activeOverlay = { type: 'detail', wordId: nextW.id, listIds }
      renderOverlay()
    }
    el.querySelectorAll('[data-root-jump]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        activeOverlay = { type: 'detail', wordId: btn.dataset.rootJump, listIds }
        renderOverlay()
      }
    })
    attachDetailDeckSwipe(el.querySelector('#detailSwipeDeck'), hasMulti, dir => {
      if (dir > 0 && !canNext) return
      if (dir < 0 && !canPrev) return
      activeOverlay = { type: 'detail', wordId: dir > 0 ? nextW.id : prevW.id, listIds }
      renderOverlay()
    })
    bindCommonHandlers(el)
  } else if (activeOverlay.type === 'teacher') {
    const book = getActiveBook()
    el.innerHTML = `
      <div class="app-head">
        <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
        <div class="app-pill ${state.districtContract ? 'red' : ''}">${state.districtContract ? 'DISTRICT' : 'FREE'}</div>
      </div>
      <div class="app-brand" style="font-size:26px">Teacher Studio</div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="app-eyebrow">Book Sync</div>
          <button class="chip-btn ${state.districtContract ? 'on' : ''}" data-taction="toggle-tier">
            ${state.districtContract ? 'District Sync ✓' : 'Manual ($0)'}
          </button>
        </div>
        ${state.districtContract ? `
          <select class="app-select" data-taction="pick-book">
            ${getAssignedBooks().map(b => `<option value="${b.id}" ${b.id === state.activeBookId ? 'selected' : ''}>${escapeHtml(b.title)} (${escapeHtml(b.chapters || 'Class')})</option>`).join('')}
          </select>
        ` : `<div class="app-pos">Book auto-sync requires District Sync. Add words manually below.</div>`}
        <div>
          <div class="app-pos" style="margin-bottom:5px">DELIVERY</div>
          <div class="app-seg">
            <button class="${state.deliveryMode === 'random' ? 'on' : ''}" data-taction="delivery" data-mode="random">Random</button>
            <button class="${state.deliveryMode === 'ordered' ? 'on' : ''}" data-taction="delivery" data-mode="ordered">In Order</button>
            <button class="${state.deliveryMode === 'scheduled' ? 'on' : ''}" data-taction="delivery" data-mode="scheduled">Scheduled</button>
          </div>
        </div>
        <button class="app-btn p" data-taction="send-class" style="width:100%">Send to Class (${(book?.words || []).length})</button>
        <details style="border-top:1px solid var(--line);padding-top:10px">
          <summary class="app-pos" style="cursor:pointer;color:var(--ink)">Extract from passage ▾</summary>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
            <textarea class="app-textarea" id="tPassage" placeholder="Paste a paragraph..."></textarea>
            <button class="app-btn" data-taction="extract-passage" style="width:100%">Extract Words</button>
          </div>
        </details>
      </div>
      <div class="app-eyebrow" style="color:var(--mute)"><span class="set-label">${ms('add_circle', 'ms-xs')} Add Word</span></div>
      <div class="app-card" style="display:flex;flex-direction:column;gap:9px">
        <input class="app-input" id="tWord" placeholder="Word">
        <input class="app-input" id="tDef" placeholder="Definition">
        <input class="app-input" id="tSyn" placeholder="Synonyms (comma separated)">
        <button class="app-btn saved" data-taction="add-word" style="width:100%;margin-top:2px">${ms('add_circle', 'ms-sm')} Add to Class</button>
      </div>
      ${state.customWords.length ? `
        <div class="app-eyebrow" style="color:var(--mute)">Custom Book Words (${state.customWords.length})</div>
        <div class="app-list" id="teacherCustomList">
          ${state.customWords.map(w => `
            <div class="swipe-del-wrap" data-swipe-id="${w.id}">
              <div class="swipe-del-bg" data-del-btn="${w.id}">Delete</div>
              <div class="app-item swipe-del-fg" style="cursor:default">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(w.word)}</div>
                  <div class="s">${escapeHtml(w.synonyms.slice(0, 2).join(', '))}</div>
                </div>
                <button class="speak-btn" data-action="speak" data-word="${escapeHtml(w.word)}" aria-label="Play audio"><span class="ic">${ICONS.speaker}</span></button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `
    bindCommonHandlers(el)
    bindTeacherHandlers(el)
  } else if (activeOverlay.type === 'school') {
    el.innerHTML = `
      <button class="detail-back" data-action="close-overlay"><span class="ic">${ICONS.chevLeft}</span>Back</button>
      <div class="app-brand" style="font-size:26px">Find School</div>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="schoolSearchInput" placeholder="Search school, district, or state..." value="${escapeHtml(schoolQuery)}">
        <button class="app-btn p" id="schoolSearchBtn" style="flex:none;padding:0 16px">Go</button>
      </div>
      ${schoolLoading ? `<div class="app-pos" style="text-align:center;padding:14px"><span class="search-dots">Searching</span></div>` : ''}
      ${schoolError ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(schoolError)}</div>` : ''}
      <div class="school-results" style="max-height:none">
        ${schoolResults.map((s, i) => `
          <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-sidx="${i}">
            <div>
              <b>${escapeHtml(s.name)}</b>
              <small>${escapeHtml(s.city || 'United States')}</small>
            </div>
          </button>
        `).join('')}
      </div>
      ${state.profile.school ? `<button class="app-btn" id="clearSchoolBtn" style="width:100%">Remove School (Independent)</button>` : ''}
    `
    bindCommonHandlers(el)
    bindSchoolPickerHandlers(el, () => {
      closeOverlay()
      renderAll()
    })
    const clr = el.querySelector('#clearSchoolBtn')
    if (clr) clr.onclick = () => {
      state.profile.school = ''
      state.profile.schoolCity = ''
      state.schoolConnected = false
      state.activeClass = 'ind'
      saveState()
      closeOverlay()
      renderAll()
    }
  }
}

function bindSchoolPickerHandlers(root, onPick) {
  const inp = root.querySelector('#schoolSearchInput')
  const go = root.querySelector('#schoolSearchBtn')
  if (inp) {
    inp.oninput = e => { schoolQuery = e.target.value }
    inp.onkeydown = e => { if (e.key === 'Enter') searchUSSchools(inp.value) }
  }
  if (go) go.onclick = () => searchUSSchools(inp?.value || schoolQuery)
  root.querySelectorAll('[data-sidx]').forEach(btn => {
    btn.onclick = () => {
      const s = schoolResults[Number(btn.dataset.sidx)]
      if (!s) return
      state.profile.school = s.name
      state.profile.schoolCity = s.city || ''
      state.schoolConnected = true
      state.activeClass = 'ela'
      saveState()
      showToast(s.name)
      onPick()
    }
  })
}

