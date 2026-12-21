;(() => {
let deps = null

function init(d) {
  deps = d || {}
}

function openLevelCalibrationModal(onComplete) {
  if (!deps) return
  const { getState, saveState, renderAll, closeSheet, ICONS, escapeHtml } = deps
  const state = getState()
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  const checks = [
    { level: 'Foundational', word: 'Curious', q: 'Eager to know or learn something new', opts: ['Eager to know or learn something new', 'Very tired after a long trip', 'Moving slowly without sound', 'Refusing to share with others'] },
    { level: 'Foundational', word: 'Generous', q: 'Willing to give and share freely with others', opts: ['Willing to give and share freely with others', 'Afraid of speaking in public', 'Always arriving late to events', 'Quick to get angry over small things'] },
    { level: 'Developing', word: 'Resilient', q: 'Able to recover quickly from difficulties', opts: ['Able to recover quickly from difficulties', 'Speaking in a very quiet voice', 'Easy to break under pressure', 'Happening only once a year'] },
    { level: 'Developing', word: 'Abundant', q: 'Existing in large amounts; more than enough', opts: ['Existing in large amounts; more than enough', 'Extremely rare and hard to find', 'Made of heavy stone or metal', 'Forgotten after a short time'] },
    { level: 'Intermediate', word: 'Pragmatic', q: 'Focused on practical results over theory', opts: ['Focused on practical results over theory', 'Overly emotional in an argument', 'Impossible to see clearly', 'Strictly following old traditions'] },
    { level: 'Intermediate', word: 'Candid', q: 'Truthful, direct, and open in speech', opts: ['Truthful, direct, and open in speech', 'Carefully hiding the real facts', 'Polite but overly formal', 'Confused by simple instructions'] },
    { level: 'Proficient', word: 'Ubiquitous', q: 'Present or found everywhere at once', opts: ['Present or found everywhere at once', 'Hidden deep underground', 'Lasting only a few seconds', 'Impossible to understand'] },
    { level: 'Proficient', word: 'Mitigate', q: 'To make something less severe or painful', opts: ['To make something less severe or painful', 'To argue loudly in a courtroom', 'To copy someone else\'s work', 'To speed up a slow process'] },
    { level: 'Advanced', word: 'Ephemeral', q: 'Lasting for a very short time', opts: ['Lasting for a very short time', 'Completely permanent and unchanging', 'Causing loud disagreement', 'Relating to ancient history'] },
    { level: 'Mastery', word: 'Perspicacious', q: 'Having sharp insight and quick understanding', opts: ['Having sharp insight and quick understanding', 'Stubbornly refusing to compromise', 'Extremely generous with money', 'Uncertain about what to do next'] }
  ]
  let idx = 0
  let correct = 0
  let skipped = 0

  const renderStep = () => {
    if (idx >= checks.length) {
      const tier = correct <= 1 ? 'Foundational' : correct <= 3 ? 'Developing' : correct <= 5 ? 'Intermediate' : correct <= 7 ? 'Proficient' : correct <= 9 ? 'Advanced' : 'Mastery'
      state.profile.ageGroup = tier
      saveState()
      renderAll()
      if (typeof onComplete === 'function') onComplete(tier)
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="app-eyebrow">Placement Complete</div>
          <button class="sheet-icon-btn confirm" id="calDoneBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
        </div>
        <div class="serif" style="font-size:28px;line-height:1.15">Placed at: ${escapeHtml(tier)}</div>
        <div class="app-pos" style="line-height:1.5">You answered ${correct} of ${checks.length} right${skipped ? ` (${skipped} marked "I don't know")` : ''}. Your English level is now set to <b>${escapeHtml(tier)}</b>.</div>
        <button class="app-btn p" id="calFinishBtn" style="width:100%">Continue</button>
      `
      content.querySelector('#calDoneBtn').onclick = closeSheet
      content.querySelector('#calFinishBtn').onclick = closeSheet
      return
    }
    const item = checks[idx]
    const shuffled = [...item.opts].sort(() => Math.random() - 0.5)
    const pct = Math.round((idx / checks.length) * 100)
    content.innerHTML = `
      <div class="prac-bar"><i style="width:${pct}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="app-eyebrow">ENGLISH PLACEMENT QUIZ · ${idx + 1} / ${checks.length}</div>
        <button class="sheet-icon-btn" id="calCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="serif" style="font-size:30px;line-height:1.15">${escapeHtml(item.word)}</div>
      <div class="app-pos">Pick the closest meaning (don't guess, tap "I don't know" if unsure):</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${shuffled.map((o, i) => `<button class="quiz-opt" data-cal-opt="${i}" style="text-align:left">${escapeHtml(o)}</button>`).join('')}
        <button class="app-btn" id="calIdkBtn" type="button" style="width:100%;margin-top:2px;color:var(--mute)">I don't know</button>
      </div>
    `
    content.querySelector('#calCloseBtn').onclick = closeSheet
    content.querySelector('#calIdkBtn').onclick = () => {
      skipped++
      idx++
      renderStep()
    }
    content.querySelectorAll('[data-cal-opt]').forEach(btn => {
      btn.onclick = () => {
        const picked = shuffled[Number(btn.dataset.calOpt)]
        if (picked === item.q) correct++
        idx++
        renderStep()
      }
    })
  }

  renderStep()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function printVocabQuiz(defaultTitle, words) {
  if (!deps) return
  const { getAllWords, closeSheet, showToast, ICONS, ms, escapeHtml } = deps
  const fullList = (Array.isArray(words) ? words : []).filter(w => w && w.word)
  if (!fullList.length) { showToast('No words to print'); return }

  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fixed-scroll')
  sheet.classList.add('fullscreen', 'lock-scroll', 'pq-fullscreen')
  bd.classList.add('fullscreen-mode')

  const opts = {
    format: 'quiz', // 'quiz' | 'guide'
    title: defaultTitle || 'Vocabulary Quiz',
    directions: 'Read each item carefully and write or circle the best answer.',
    count: Math.min(fullList.length, 12),
    shuffle: false,
    wordBank: true,
    answerKey: false, // Defaulted OFF; teachers can toggle or print Answer Key individually
    scaffolded: false, // IEP/504 modified version: 3 MC choices, word bank on, larger font
    types: { matching: true, mc: false, blank: false, shortDef: false }
  }

  let shuffledOrder = [...fullList].sort(() => Math.random() - 0.5)
  let shuffledBankSeed = Math.random()

  const buildExampleBlank = w => {
    let text = String(w.quote || '').trim()
    if (!text) {
      const lower = String(w.word || '').toLowerCase()
      const pos = String(w.pos || '').toLowerCase()
      if (pos.startsWith('adj')) text = `Their ${lower} approach stood out immediately.`
      else if (pos.startsWith('v')) text = `They decided to ${lower} before the deadline.`
      else if (pos.startsWith('adv')) text = `She responded ${lower} to the question.`
      else text = `The ${lower} became the central focus of the lesson.`
    }
    const esc = String(w.word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return text.replace(new RegExp(`\\b${esc}\\w*\\b`, 'gi'), '________________')
  }

  // Measure blocks on a real offscreen US Letter (816x1056px) sheet and split into pages whenever content overflows
  const paginateBlocks = (firstPageLeadHtml, contHeaderTitle, blockHtmls, labelPrefix = 'Page') => {
    const MAX_INNER_H = 1056 - 58 * 2 // 940px printable area inside 58px margins
    const measurer = document.createElement('div')
    measurer.className = 'pq-letter-sheet'
    measurer.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;height:auto;min-height:0;overflow:visible;pointer-events:none'
    document.body.appendChild(measurer)

    const pages = []
    let pageNum = 1
    let curBlocks = []
    const makeContHead = num => `<div class="pq-cont-head"><span>${escapeHtml(contHeaderTitle)}</span><span>Page ${num}</span></div>`

    const commitPage = () => {
      const lead = pageNum === 1 ? firstPageLeadHtml : makeContHead(pageNum)
      pages.push({
        label: `${labelPrefix} ${pageNum}`,
        html: lead + curBlocks.join('')
      })
      pageNum++
      curBlocks = []
    }

    if (!blockHtmls.length) {
      pages.push({ label: `${labelPrefix} 1`, html: firstPageLeadHtml })
      measurer.remove()
      return pages
    }

    for (const blk of blockHtmls) {
      const lead = pageNum === 1 ? firstPageLeadHtml : makeContHead(pageNum)
      measurer.innerHTML = lead + curBlocks.join('') + blk
      const h = measurer.scrollHeight - 58 * 2
      if (h > MAX_INNER_H && curBlocks.length > 0) {
        commitPage()
        curBlocks.push(blk)
      } else {
        curBlocks.push(blk)
      }
    }
    if (curBlocks.length) commitPage()
    measurer.remove()
    return pages
  }

  const buildDocumentPages = () => {
    const n = Math.max(1, Math.min(fullList.length, Number(opts.count) || fullList.length))
    const sourceList = opts.shuffle ? shuffledOrder : fullList
    const picked = sourceList.slice(0, n)

    if (opts.format === 'guide') {
      const guideHeader = `
        <div class="pq-header">
          <div>
            <h1 class="pq-title">${escapeHtml(opts.title || 'Vocabulary Study Guide')}</h1>
            <div class="pq-sub">Study Guide · ${picked.length} Terms${opts.directions ? ' · ' + escapeHtml(opts.directions) : ''}</div>
          </div>
          <div class="pq-fields">
            <span>Name: <span class="pq-field-line"></span></span>
            <span>Date: <span class="pq-field-line short"></span></span>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:195px 1fr;gap:14px;padding-bottom:6px;border-bottom:1.5px solid #161616;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#555">
          <span>Term</span>
          <span>Definition, Synonyms &amp; Context</span>
        </div>
      `
      const guideRows = picked.map((w, idx) => {
        const ex = String(w.quote || '').trim()
        const syns = (w.synonyms || []).slice(0, 4).join(', ')
        return `
          <div style="display:grid;grid-template-columns:195px 1fr;gap:14px;padding:10px 0;border-bottom:1px solid #e2e2e2;page-break-inside:avoid">
            <div>
              <div style="font-size:15px;font-weight:700;color:#161616">${idx + 1}. ${escapeHtml(w.word)}</div>
              ${w.pos ? `<div style="font-size:11.5px;color:#666;margin-top:2px">${escapeHtml(w.pos)}</div>` : ''}
            </div>
            <div style="font-size:12.5px;line-height:1.45;color:#161616">
              <div>${escapeHtml(w.def || '')}</div>
              ${syns ? `<div style="font-size:11.5px;color:#444;margin-top:3px"><b>Simpler:</b> ${escapeHtml(syns)}</div>` : ''}
              ${ex ? `<div style="font-size:11.5px;color:#555;font-style:italic;margin-top:3px">"${escapeHtml(ex)}"</div>` : ''}
            </div>
          </div>
        `
      })
      const mainPages = paginateBlocks(guideHeader, opts.title || 'Vocabulary Study Guide', guideRows, 'Study Guide · Page')
      return { mainPages, keyPages: [] }
    }

    const selectedTypes = Object.entries(opts.types).filter(([, on]) => on).map(([k]) => k)
    if (!selectedTypes.length) {
      return {
        mainPages: [{
          label: 'Page 1',
          html: `<div style="padding:120px 24px;text-align:center;color:#666;font-size:15px">Select at least one question type on the left to preview the worksheet.</div>`
        }],
        keyPages: []
      }
    }

    const allPool = getAllWords()
    const letters = ['A', 'B', 'C', 'D']
    const itemsHtml = []
    const keyItemsHtml = []
    const bankNeededWords = []

    picked.forEach((w, idx) => {
      const qType = selectedTypes[idx % selectedTypes.length]
      const num = idx + 1
      if (qType === 'matching') {
        bankNeededWords.push(w)
        itemsHtml.push(`
          <div class="pq-item">
            <b>${num}.</b> <span class="pq-blank"></span>
            <span>${escapeHtml(w.def || (w.synonyms || []).join(', '))}</span>
            ${w.pos ? `<span style="color:#666;font-size:12px"> (${escapeHtml(w.pos)})</span>` : ''}
          </div>
        `)
        keyItemsHtml.push(`<div class="pq-item"><b>${num}. ${escapeHtml(w.word)}</b> ${w.pos ? `<i>(${escapeHtml(w.pos)})</i>` : ''} - ${escapeHtml(w.def || '')}</div>`)
      } else if (qType === 'blank') {
        bankNeededWords.push(w)
        itemsHtml.push(`
          <div class="pq-item">
            <b>${num}.</b> ${escapeHtml(buildExampleBlank(w))}
            ${w.pos ? `<span style="color:#666;font-size:12px"> (${escapeHtml(w.pos)})</span>` : ''}
          </div>
        `)
        keyItemsHtml.push(`<div class="pq-item"><b>${num}. ${escapeHtml(w.word)}</b> (Fill in the blank)</div>`)
      } else if (qType === 'mc') {
        const distractors = allPool.filter(x => x && x.id !== w.id && x.def).slice(0, opts.scaffolded ? 2 : 3)
        const choices = [w, ...distractors]
        const rot = idx % choices.length
        const ordered = [...choices.slice(rot), ...choices.slice(0, rot)]
        const ansIdx = ordered.findIndex(c => c.id === w.id)
        itemsHtml.push(`
          <div class="pq-item">
            <b>${num}. ${escapeHtml(w.word)}</b> ${w.pos ? `<span style="color:#666;font-size:12px">(${escapeHtml(w.pos)})</span>` : ''}
            <div class="pq-mc-opts">
              ${ordered.map((c, ci) => `<div><b>${letters[ci]}.</b> ${escapeHtml(String(c.def || '').slice(0, 95))}</div>`).join('')}
            </div>
          </div>
        `)
        keyItemsHtml.push(`<div class="pq-item"><b>${num}. ${letters[Math.max(0, ansIdx)]}</b> - ${escapeHtml(w.word)}: ${escapeHtml(w.def || '')}</div>`)
      } else {
        itemsHtml.push(`
          <div class="pq-item">
            <b>${num}. ${escapeHtml(w.word)}</b> ${w.pos ? `<span style="color:#666;font-size:12px">(${escapeHtml(w.pos)})</span>` : ''} - Write the definition:
            <span class="pq-write-line"></span>
          </div>
        `)
        keyItemsHtml.push(`<div class="pq-item"><b>${num}. ${escapeHtml(w.word)}</b> - ${escapeHtml(w.def || '')}</div>`)
      }
    })

    const bankWords = [...bankNeededWords].sort((a, b) => {
      const ha = (String(a.word || '').charCodeAt(0) * 31 + shuffledBankSeed * 100) % 97
      const hb = (String(b.word || '').charCodeAt(0) * 31 + shuffledBankSeed * 100) % 97
      return ha - hb
    })

    const quizLead = `
      <div class="pq-header">
        <div>
          <h1 class="pq-title">${escapeHtml(opts.title || 'Vocabulary Quiz')}</h1>
          ${opts.directions ? `<div class="pq-sub">${escapeHtml(opts.directions)}</div>` : ''}
        </div>
        <div class="pq-fields">
          <span>Name: <span class="pq-field-line"></span></span>
          <span>Date: <span class="pq-field-line short"></span></span>
          <span>Period: <span class="pq-field-line short"></span></span>
        </div>
      </div>
      ${opts.wordBank && bankWords.length ? `
        <div class="pq-bank">
          <b>Word Bank (${bankWords.length}):</b> ${bankWords.map(w => escapeHtml(w.word)).join(' &nbsp;·&nbsp; ')}
        </div>
      ` : ''}
    `
    const keyLead = `
      <div class="pq-header">
        <div>
          <h1 class="pq-title">${escapeHtml(opts.title || 'Vocabulary Quiz')} - Answer Key</h1>
          <div class="pq-sub">${picked.length} Terms</div>
        </div>
      </div>
    `
    const mainPages = paginateBlocks(quizLead, opts.title || 'Vocabulary Quiz', itemsHtml, 'Page')
    const keyPages = paginateBlocks(keyLead, `${opts.title || 'Vocabulary Quiz'} · Answer Key`, keyItemsHtml, 'Answer Key · Page')
    return { mainPages, keyPages }
  }

  const executePrint = (mode = 'paper') => {
    if (opts.format === 'quiz') {
      const selectedTypes = Object.entries(opts.types).filter(([, on]) => on).map(([k]) => k)
      if (!selectedTypes.length) { showToast('Pick at least one question type'); return }
    }
    let root = document.getElementById('printQuizRoot')
    if (!root) {
      root = document.createElement('div')
      root.id = 'printQuizRoot'
      document.body.appendChild(root)
    }
    const { mainPages, keyPages } = buildDocumentPages()
    let pagesToPrint = []
    if (mode === 'key') {
      pagesToPrint = keyPages
    } else {
      pagesToPrint = opts.answerKey ? [...mainPages, ...keyPages] : mainPages
    }
    if (!pagesToPrint.length) { showToast('Nothing to print'); return }
    root.innerHTML = pagesToPrint.map(p => `<div class="pq-print-page">${p.html}</div>`).join('')
    cleanup()
    setTimeout(() => window.print(), 120)
  }

  let previewResizeObs = null
  const cleanup = () => {
    if (previewResizeObs) { previewResizeObs.disconnect(); previewResizeObs = null }
    sheet.classList.remove('pq-fullscreen')
    closeSheet()
  }

  const fitLetterPages = () => {
    const stage = content.querySelector('#pqStage')
    if (!stage) return
    const availW = Math.max(260, stage.clientWidth - 64)
    const scale = Math.min(1, availW / 816)
    const scaledW = Math.round(816 * scale)
    const scaledH = Math.round(1056 * scale)
    stage.querySelectorAll('.pq-letter-slot').forEach(slot => {
      slot.style.width = scaledW + 'px'
      slot.style.height = scaledH + 'px'
      const sheetEl = slot.querySelector('.pq-letter-sheet')
      if (sheetEl) sheetEl.style.transform = `scale(${scale})`
    })
    const zoomLbl = content.querySelector('#pqZoomLbl')
    if (zoomLbl) zoomLbl.textContent = `${Math.round(scale * 100)}% scale`
  }

  const renderPreviewHtml = () => {
    const { mainPages, keyPages } = buildDocumentPages()
    const visiblePages = (opts.format === 'quiz' && opts.answerKey) ? [...mainPages, ...keyPages] : mainPages
    const pageMeta = content.querySelector('#pqPageMeta')
    if (pageMeta) {
      pageMeta.textContent = `${visiblePages.length} Page${visiblePages.length === 1 ? '' : 's'} · US Letter (8.5 × 11 in)`
    }
    return visiblePages.map((p, idx) => `
      <div class="pq-page-wrap">
        <div class="pq-page-tag">${escapeHtml(p.label)} of ${visiblePages.length}</div>
        <div class="pq-letter-slot">
          <div class="pq-letter-sheet">${p.html}</div>
        </div>
      </div>
    `).join('')
  }

  const updatePreview = () => {
    const mount = content.querySelector('#pqPreviewMount')
    if (mount) {
      mount.innerHTML = renderPreviewHtml()
      fitLetterPages()
    }
    const cntLbl = content.querySelector('#pqCountLbl')
    if (cntLbl) cntLbl.textContent = `${opts.count} / ${fullList.length}`
  }

  const renderModal = () => {
    content.innerHTML = `
      <div class="pq-studio">
        <div class="pq-topbar">
          <div style="display:flex;align-items:center;gap:12px;min-width:0">
            <div style="min-width:0">
              <div class="serif" style="font-size:21px;line-height:1.1">Print Studio</div>
              <div class="app-pos" id="pqPageMeta" style="font-size:12px">US Letter (8.5 × 11 in)</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="app-pill mono" id="pqZoomLbl" style="font-size:11px">100% scale</span>
            ${opts.format === 'quiz' ? `
              <button type="button" class="app-btn" id="pqPrintKeyBtn" style="flex:none;padding:9px 14px">${ms('key', 'ms-sm')} Print Answer Key</button>
            ` : ''}
            <button type="button" class="app-btn p" id="pqPrintNowBtn" style="flex:none;padding:9px 18px">${ms('print', 'ms-sm')} Print ${opts.format === 'guide' ? 'Study Guide' : (opts.answerKey ? 'Paper + Key' : 'Paper')}</button>
            <button class="sheet-icon-btn" id="pqCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
          </div>
        </div>

        <div class="pq-workspace">
          <aside class="pq-sidebar">
            <div class="pq-section-card">
              <div class="app-eyebrow">Format</div>
              <div class="app-seg">
                <button type="button" class="${opts.format === 'quiz' ? 'on' : ''}" data-pq-fmt="quiz">${ms('quiz', 'ms-xs')} Quiz</button>
                <button type="button" class="${opts.format === 'guide' ? 'on' : ''}" data-pq-fmt="guide">${ms('menu_book', 'ms-xs')} Study Guide</button>
              </div>
            </div>

            <div class="pq-section-card">
              <div class="app-eyebrow">Paper Details</div>
              <div>
                <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">TITLE</div>
                <input class="app-input" id="pqTitleInp" value="${escapeHtml(opts.title)}" placeholder="Paper title">
              </div>
              <div>
                <div class="app-pos" style="margin-bottom:5px;font-size:11.5px">DIRECTIONS (OPTIONAL)</div>
                <input class="app-input" id="pqDirInp" value="${escapeHtml(opts.directions)}" placeholder="Instructions at top of paper">
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                  <span class="app-pos" style="font-size:11.5px">TOP # OF WORDS</span>
                  <span class="mono" id="pqCountLbl" style="font-size:13px;font-weight:600">${opts.count} / ${fullList.length}</span>
                </div>
                <input type="range" id="pqCountRange" min="1" max="${fullList.length}" value="${opts.count}" style="width:100%;accent-color:var(--red)">
              </div>
            </div>

            ${opts.format === 'quiz' ? `
              <div class="pq-section-card">
                <div class="app-eyebrow">Question Types</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                  ${[
                    ['matching', 'Matching / Bank'],
                    ['mc', 'Multiple Choice'],
                    ['blank', 'Fill in the Blank'],
                    ['shortDef', 'Write Definition']
                  ].map(([k, lbl]) => `
                    <button type="button" class="interest-box ${opts.types[k] ? 'on' : ''}" data-pq-type="${k}" style="padding:10px 8px;font-size:12.5px">${lbl}</button>
                  `).join('')}
                </div>
              </div>

              <div class="pq-section-card">
                <div class="app-eyebrow">Options</div>
                <div style="display:flex;gap:7px;flex-wrap:wrap">
                  <button type="button" class="chip-btn ${opts.wordBank ? 'on' : ''}" id="pqBankTog">${ms('list_alt', 'ms-xs')} Word Bank</button>
                  <button type="button" class="chip-btn ${opts.shuffle ? 'on' : ''}" id="pqShufTog">${ms('shuffle', 'ms-xs')} Shuffle</button>
                  <button type="button" class="chip-btn ${opts.answerKey ? 'on' : ''}" id="pqKeyTog">${ms('key', 'ms-xs')} Include Answer Key</button>
                  <button type="button" class="chip-btn ${opts.scaffolded ? 'on' : ''}" id="pqScafTog" title="IEP/504 accommodation: 3 choices, word bank on, larger text">${ms('accessibility_new', 'ms-xs')} Modified (IEP/504)</button>
                </div>
                <div class="app-pos" style="font-size:11.5px;line-height:1.45">Answer key is off by default for student copies. Use <b>Print Answer Key</b> above anytime to print the key by itself.</div>
              </div>
            ` : `
              <div class="pq-section-card">
                <div class="app-eyebrow">Options</div>
                <div style="display:flex;gap:7px;flex-wrap:wrap">
                  <button type="button" class="chip-btn ${opts.shuffle ? 'on' : ''}" id="pqShufTog">${ms('shuffle', 'ms-xs')} Shuffle Order</button>
                </div>
              </div>
            `}
          </aside>

          <section class="pq-stage" id="pqStage">
            <div class="pq-preview-shell" id="pqPreviewShell">
              <div id="pqPreviewMount" class="pq-preview-stack"></div>
            </div>
          </section>
        </div>
      </div>
    `
    content.querySelector('#pqCloseBtn').onclick = cleanup
    content.querySelector('#pqTitleInp').oninput = e => { opts.title = e.target.value; updatePreview() }
    content.querySelector('#pqDirInp').oninput = e => { opts.directions = e.target.value; updatePreview() }
    content.querySelector('#pqCountRange').oninput = e => { opts.count = Number(e.target.value); updatePreview() }
    content.querySelectorAll('[data-pq-fmt]').forEach(b => {
      b.onclick = () => {
        opts.format = b.dataset.pqFmt
        if (opts.format === 'guide' && /Quiz$/i.test(opts.title)) opts.title = opts.title.replace(/Quiz$/i, 'Study Guide')
        else if (opts.format === 'quiz' && /Study Guide$/i.test(opts.title)) opts.title = opts.title.replace(/Study Guide$/i, 'Quiz')
        renderModal()
      }
    })
    content.querySelectorAll('[data-pq-type]').forEach(b => {
      b.onclick = () => {
        opts.types[b.dataset.pqType] = !opts.types[b.dataset.pqType]
        b.classList.toggle('on', opts.types[b.dataset.pqType])
        updatePreview()
      }
    })
    const bankTog = content.querySelector('#pqBankTog')
    if (bankTog) bankTog.onclick = e => {
      opts.wordBank = !opts.wordBank
      e.currentTarget.classList.toggle('on', opts.wordBank)
      updatePreview()
    }
    const keyTog = content.querySelector('#pqKeyTog')
    if (keyTog) keyTog.onclick = e => {
      opts.answerKey = !opts.answerKey
      e.currentTarget.classList.toggle('on', opts.answerKey)
      const pBtn = content.querySelector('#pqPrintNowBtn')
      if (pBtn && opts.format === 'quiz') pBtn.innerHTML = `${ms('print', 'ms-sm')} Print ${opts.answerKey ? 'Paper + Key' : 'Paper'}`
      updatePreview()
    }
    const scafTog = content.querySelector('#pqScafTog')
    if (scafTog) scafTog.onclick = e => {
      opts.scaffolded = !opts.scaffolded
      if (opts.scaffolded) {
        opts.wordBank = true
        if (bankTog) bankTog.classList.add('on')
      }
      e.currentTarget.classList.toggle('on', opts.scaffolded)
      const mount = content.querySelector('#pqPreviewMount')
      if (mount) mount.classList.toggle('pq-scaffolded', opts.scaffolded)
      updatePreview()
    }
    const shufTog = content.querySelector('#pqShufTog')
    if (shufTog) shufTog.onclick = e => {
      opts.shuffle = !opts.shuffle
      if (opts.shuffle) {
        shuffledOrder = [...fullList].sort(() => Math.random() - 0.5)
        shuffledBankSeed = Math.random()
      }
      e.currentTarget.classList.toggle('on', opts.shuffle)
      updatePreview()
    }
    content.querySelector('#pqPrintNowBtn').onclick = () => executePrint('paper')
    const keyBtn = content.querySelector('#pqPrintKeyBtn')
    if (keyBtn) keyBtn.onclick = () => executePrint('key')

    const stageEl = content.querySelector('#pqStage')
    if (stageEl && typeof ResizeObserver !== 'undefined') {
      if (previewResizeObs) previewResizeObs.disconnect()
      previewResizeObs = new ResizeObserver(fitLetterPages)
      previewResizeObs.observe(stageEl)
    }
    updatePreview()
    requestAnimationFrame(fitLetterPages)
  }

  renderModal()
  sheet.style.transform = ''
  bd.classList.add('open')
}

window.VOCABULUM_MODALS = { init, openLevelCalibrationModal, printVocabQuiz }
})()
