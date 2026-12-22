;(() => {
let deps = {}
let activeKeyHandler = null

function init(d) {
  deps = d || {}
}

function clearKeyHandler() {
  if (activeKeyHandler) {
    window.removeEventListener('keydown', activeKeyHandler)
    activeKeyHandler = null
  }
}

function setKeyHandler(fn) {
  clearKeyHandler()
  activeKeyHandler = e => {
    const bd = document.getElementById('sheetBackdrop')
    if (!bd || !bd.classList.contains('open')) {
      clearKeyHandler()
      return
    }
    fn(e)
  }
  window.addEventListener('keydown', activeKeyHandler)
}

function closeWithCleanup() {
  clearKeyHandler()
  deps.closeSheet?.()
}

function getExampleSentence(w, maskWord = false) {
  let text = String(w?.quote || w?.example || '').trim()
  if (!text) return ''
  if (maskWord && w.word) {
    const esc = String(w.word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    text = text.replace(new RegExp(`\\b${esc}\\w*\\b`, 'gi'), '______')
  }
  return text
}

function openRecallQuiz(wordId) {
  const { getWordById, getAllWords, getState, saveState, renderAll, speakWord, ICONS, ms, escapeHtml } = deps
  const state = getState()
  const w = getWordById(wordId)
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')

  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">Recall</div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="speak-btn" id="quizSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
        <button class="sheet-icon-btn" id="rqCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
    </div>
    <div class="prac-stage" style="gap:12px">
      <div class="app-pos">PICK SYNONYMS <span class="kbd-hint">1-4</span></div>
      <div class="sheet-title" style="font-size:34px;margin:0">${escapeHtml(w.word)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="app-pos">${escapeHtml(w.pos)}</div>
        <button class="example-btn" id="rqExampleBtn">${ms('format_quote', 'ms-sm')} Example</button>
      </div>
      <div id="rqExampleWrap"></div>
      <div class="quiz-grid" style="margin-top:4px">
        ${options.map((opt, i) => `
          <button class="quiz-tile" data-oid="${opt.id}" data-qnum="${i + 1}">
            <span class="qt-letter">${i + 1}</span>
            <span>${escapeHtml(opt.synonyms.slice(0, 3).join(', '))}</span>
          </button>
        `).join('')}
      </div>
      <div id="quizFeedback" style="margin-top:6px;font-size:14px;min-height:22px;color:var(--mute);line-height:1.45"></div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#rqCloseBtn').onclick = closeWithCleanup
  const sp = content.querySelector('#quizSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)

  const exBtn = content.querySelector('#rqExampleBtn')
  const exWrap = content.querySelector('#rqExampleWrap')
  const rqExText = getExampleSentence(w, false)
  if (!rqExText) {
    if (exBtn) exBtn.style.display = 'none'
    if (exWrap) exWrap.innerHTML = ''
  } else {
    const renderRqEx = showing => {
      exBtn.classList.toggle('on', showing)
      exBtn.innerHTML = `${ms('format_quote', 'ms-sm')} ${showing ? 'Hide Example' : 'Example'}`
      exWrap.innerHTML = showing ? `<div class="example-box">"${deps.highlightQuoteWord ? deps.highlightQuoteWord(rqExText, w) : escapeHtml(rqExText)}"</div>` : ''
    }
    renderRqEx(true)
    exBtn.onclick = () => renderRqEx(!exBtn.classList.contains('on'))
  }

  const tiles = [...content.querySelectorAll('.quiz-tile')]
  tiles.forEach(btn => {
    btn.onclick = () => {
      const ok = btn.dataset.oid === w.id
      btn.classList.add(ok ? 'correct' : 'wrong')
      deps.onWordAttempt?.(w, ok)
      const fb = document.getElementById('quizFeedback')
      if (ok) {
        if (!state.recalledIds.includes(w.id)) {
          state.recalledIds.push(w.id)
          saveState()
        }
        fb.innerHTML = `<b style="color:var(--green)">Correct.</b> ${escapeHtml(w.def)}`
        renderAll()
      } else {
        fb.innerHTML = `<b style="color:var(--red)">Try again.</b>`
      }
    }
  })

  setKeyHandler(e => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
    const num = Number(e.key)
    if (num >= 1 && num <= tiles.length) {
      e.preventDefault()
      tiles[num - 1].click()
    }
  })
}

function openPracticeMenu(wordIds, title = 'Saved Words') {
  clearKeyHandler()
  const { getAllWords, ICONS, ms, escapeHtml } = deps
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen')
  document.getElementById('sheetBackdrop').classList.remove('fullscreen-mode')

  let quizMode = 'defs' // 'defs' | 'context'
  const renderMenu = () => {
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">${escapeHtml(title)} · ${words.length} ${words.length === 1 ? 'WORD' : 'WORDS'}</div>
          <div class="sheet-title" style="margin:2px 0 0">Practice</div>
        </div>
        <button class="sheet-icon-btn" id="pracCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="mode-card" id="pickFlashcards" style="text-align:left">
          <div class="app-eyebrow set-label">${ms('style', 'ms-xs')} FLIP CARDS</div>
          <div class="mc-title">Flashcards</div>
          <div class="mc-sub">Flip cards with your personal memory notes · Space / arrows</div>
        </button>
        <div class="mode-card" style="cursor:default;display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div>
              <div class="app-eyebrow set-label">${ms('quiz', 'ms-xs')} RECALL QUIZ</div>
              <div class="mc-title">Recall Quiz</div>
            </div>
            <div class="app-seg" style="width:auto;min-width:190px">
              <button type="button" class="${quizMode === 'defs' ? 'on' : ''}" data-pm-qmode="defs">Definitions</button>
              <button type="button" class="${quizMode === 'context' ? 'on' : ''}" data-pm-qmode="context">Fill-in-Blank</button>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" class="app-btn p" id="pickQuickQuiz" style="flex:1;padding:9px 14px">${ms('play_arrow', 'ms-sm')} Start Quiz</button>
            <button type="button" class="app-btn" id="pickCustomQuiz" style="flex:none;padding:9px 12px" title="More quiz options">${ms('tune', 'ms-sm')}</button>
          </div>
        </div>
        <button class="mode-card" id="pickSpell" style="text-align:left">
          <div class="app-eyebrow set-label">${ms('hearing', 'ms-xs')} AUDIO DICTATION</div>
          <div class="mc-title">Listen &amp; Spell</div>
          <div class="mc-sub">Hear each word with neural voice (1x or 0.75x) and type its spelling</div>
        </button>
      </div>
    `
    content.querySelector('#pracCloseBtn').onclick = closeWithCleanup
    content.querySelector('#pickFlashcards').onclick = () => openFlashcards(words.map(w => w.id), title, 0, 0)
    content.querySelectorAll('[data-pm-qmode]').forEach(b => {
      b.onclick = () => { quizMode = b.dataset.pmQmode; renderMenu() }
    })
    content.querySelector('#pickQuickQuiz').onclick = () => {
      const runIds = [...words.map(w => w.id)].sort(() => Math.random() - 0.5)
      const types = quizMode === 'context' ? ['ctx', 'blank'] : ['mc', 'rev']
      openMixedQuiz(runIds, title, 0, 0, { types, shuffle: true })
    }
    content.querySelector('#pickCustomQuiz').onclick = () => openQuizSetup(words.map(w => w.id), title)
    content.querySelector('#pickSpell').onclick = () => openAudioSpelling(words.map(w => w.id), title, 0, 0, [])
  }

  renderMenu()
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')
}

function openQuizSetup(wordIds, title = 'Saved') {
  clearKeyHandler()
  const { getAllWords, ICONS, ms, escapeHtml } = deps
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  const opts = {
    types: { mc: true, ctx: true, blank: true, tf: false, rev: true },
    shuffle: true
  }

  const renderSetup = () => {
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">${escapeHtml(title)} · ${words.length} WORDS</div>
          <div class="sheet-title" style="margin:2px 0 0">Quiz Options</div>
        </div>
        <button class="sheet-icon-btn" id="qsCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
      <div>
        <div class="app-pos" style="margin-bottom:8px">QUESTION TYPES</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          ${[
            ['mc', 'Multiple Choice', 'Pick synonym or meaning (1-4)'],
            ['ctx', 'Context Sentence', 'Pick the word that fits the blank (1-4)'],
            ['blank', 'Type the Blank', 'Type the missing word in context'],
            ['tf', 'True / False', 'Judge if the definition matches (1-2)'],
            ['rev', 'Reverse Match', 'Pick the word from its meaning (1-4)']
          ].map(([k, lbl, sub]) => `
            <button type="button" class="interest-box ${opts.types[k] ? 'on' : ''}" data-qs-type="${k}" style="padding:11px 10px;text-align:left;display:flex;flex-direction:column;gap:3px">
              <span style="font-weight:700;font-size:13px">${lbl}</span>
              <span style="font-size:11px;opacity:.78;font-weight:400">${sub}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <button type="button" class="chip-btn ${opts.shuffle ? 'on' : ''}" id="qsShufTog">${ms('shuffle', 'ms-xs')} Shuffle Order</button>
        <div class="app-pos" style="font-size:11.5px">Keys 1-4 answer · Enter submits typed blanks</div>
      </div>
      <div class="app-btns" style="margin-top:4px">
        <button type="button" class="app-btn" id="qsCancelBtn">Cancel</button>
        <button type="button" class="app-btn p" id="qsStartBtn">${ms('play_arrow', 'ms-sm')} Start Quiz <span class="kbd-hint">Enter</span></button>
      </div>
    `
    content.querySelector('#qsCloseBtn').onclick = closeWithCleanup
    content.querySelector('#qsCancelBtn').onclick = closeWithCleanup
    content.querySelectorAll('[data-qs-type]').forEach(b => {
      b.onclick = () => {
        opts.types[b.dataset.qsType] = !opts.types[b.dataset.qsType]
        renderSetup()
      }
    })
    content.querySelector('#qsShufTog').onclick = () => {
      opts.shuffle = !opts.shuffle
      renderSetup()
    }
    const startNow = () => {
      const activeTypes = Object.entries(opts.types).filter(([, on]) => on).map(([k]) => k)
      if (!activeTypes.length) {
        deps.showToast?.('Pick at least one question type')
        return
      }
      const runIds = opts.shuffle ? [...words.map(w => w.id)].sort(() => Math.random() - 0.5) : words.map(w => w.id)
      openMixedQuiz(runIds, title, 0, 0, { types: activeTypes, shuffle: opts.shuffle })
    }
    content.querySelector('#qsStartBtn').onclick = startNow
    setKeyHandler(e => {
      if (e.key === 'Enter') { e.preventDefault(); startNow() }
    })
  }

  renderSetup()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function openFlashcards(wordIds, title = 'Saved', idx = 0, known = 0, missedIds = []) {
  clearKeyHandler()
  const { getAllWords, getWordMeta, getState, saveState, renderSavedPane, speakWord, ICONS, ms, escapeHtml } = deps
  const state = getState()
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode', 'open')
  sheet.style.transform = ''

  if (idx >= words.length) {
    const uniqMissed = [...new Set(Array.isArray(missedIds) ? missedIds : [])]
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Flashcards Done</div>
        <div class="sheet-title" style="font-size:32px;margin:2px 0">${known} / ${words.length} mastered</div>
        <div class="app-btns" style="margin-top:4px;flex-wrap:wrap">
          ${uniqMissed.length ? `<button class="app-btn" id="fcMissedBtn">${ms('replay', 'ms-xs')} Review Missed (${uniqMissed.length})</button>` : ''}
          <button class="app-btn" id="fcAgainBtn">Again</button>
          <button class="app-btn p" id="fcDoneBtn">Done</button>
        </div>
      </div>
    `
    const fcMiss = content.querySelector('#fcMissedBtn')
    if (fcMiss) fcMiss.onclick = () => openFlashcards(uniqMissed, `${title} · Missed`, 0, 0, [])
    content.querySelector('#fcAgainBtn').onclick = () => openFlashcards(wordIds, title, 0, 0, [])
    content.querySelector('#fcDoneBtn').onclick = closeWithCleanup
    setKeyHandler(e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeWithCleanup() }
    })
    return
  }

  const w = words[idx]
  const wm = getWordMeta(w.id)
  const pct = Math.round((idx / words.length) * 100)

  content.innerHTML = `
    <div class="prac-bar"><i style="width:${pct}%"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
      <button class="sheet-icon-btn" id="fcExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="prac-stage">
      <div class="fc-wrap" id="fcWrap">
        <span class="fc-stamp got" id="fcStampGot">Got It ✓</span>
        <span class="fc-stamp still" id="fcStampStill">Again</span>
        <div class="fc-drag-shell" id="fcDragShell">
          <div class="fc-scene" id="fcScene">
            <div class="fc-card" id="fcCard">
              <div class="fc-face fc-front">
                <button class="speak-btn" id="fcSpeakBtn" aria-label="Listen" style="margin-bottom:4px"><span class="ic">${ICONS.speaker}</span></button>
                <div class="serif" style="font-size:34px;line-height:1.1">${escapeHtml(w.word)}</div>
                <div class="app-pos">${escapeHtml(w.pos)}${wm.pron ? ' · /' + escapeHtml(wm.pron) + '/' : ''}</div>
                <div class="fc-hint">Tap or press Space to flip · Swipe or ← / →</div>
              </div>
              <div class="fc-face fc-back">
                <div>
                  <div class="app-eyebrow">${escapeHtml(w.word)} · ${escapeHtml(w.pos)}</div>
                  <div class="app-def" style="margin:6px 0 8px;font-size:15px">${escapeHtml(w.def)}</div>
                  ${w.quote ? `<div class="quote-box" style="margin:6px 0;font-size:13px"><i>"${escapeHtml(w.quote)}"</i></div>` : ''}
                  <div class="root-note" style="margin-top:6px;padding-top:6px;font-size:12.5px">
                    <b style="color:var(--red)">Memory Anchor</b>
                    <input type="text" class="note-inline-inp" id="fcWordNoteInp" maxlength="140" placeholder="Add a quick memory cue for this word..." value="${escapeHtml(state.wordNotes?.[w.id] || '')}" style="margin-top:3px;width:100%;font-size:12.5px">
                  </div>
                  ${wm.root ? `<div class="root-note" style="margin-top:6px;padding-top:6px;font-size:12px"><b>Origin</b>${escapeHtml(wm.root)}</div>` : ''}
                </div>
                <div class="app-syn" style="padding-top:8px"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="app-btns" style="margin-top:4px">
      <button class="app-btn" id="fcStillBtn">Still Learning <span class="kbd-hint">←</span></button>
      <button class="app-btn p" id="fcGotBtn">Got It ✓ <span class="kbd-hint">→</span></button>
    </div>
  `

  const wrap = content.querySelector('#fcWrap')
  const dragShell = content.querySelector('#fcDragShell')
  const card = content.querySelector('#fcCard')
  const stampGot = content.querySelector('#fcStampGot')
  const stampStill = content.querySelector('#fcStampStill')

  const cleanupWin = () => {
    window.removeEventListener('mousemove', onWinMove)
    window.removeEventListener('mouseup', onWinUp)
  }

  content.querySelector('#fcExitBtn').onclick = () => { cleanupWin(); closeWithCleanup() }
  const sp = content.querySelector('#fcSpeakBtn')
  sp.onclick = e => { e.stopPropagation(); speakWord(w.word, sp) }
  const fcNoteInp = content.querySelector('#fcWordNoteInp')
  if (fcNoteInp) {
    ;['click', 'mousedown', 'touchstart', 'pointerdown'].forEach(ev => fcNoteInp.addEventListener(ev, e => e.stopPropagation()))
    fcNoteInp.addEventListener('input', e => {
      if (!state.wordNotes || typeof state.wordNotes !== 'object') state.wordNotes = {}
      const val = e.target.value.trim()
      if (val) state.wordNotes[w.id] = val
      else delete state.wordNotes[w.id]
      saveState()
    })
  }

  let advancing = false
  const advance = (gotIt, fast = false) => {
    if (advancing) return
    advancing = true
    cleanupWin()
    clearKeyHandler()
    deps.onWordAttempt?.(w, gotIt)
    if (gotIt && !state.recalledIds.includes(w.id)) {
      state.recalledIds.push(w.id)
      saveState()
      renderSavedPane()
    }
    dragShell.classList.remove('dragging')
    if (fast) dragShell.classList.add('motion-blur-x')
    dragShell.style.transform = `translateX(${gotIt ? 150 : -150}px) skewX(${gotIt ? -4 : 4}deg) scale(.9)`
    dragShell.style.opacity = '0'
    const nextMissed = gotIt ? missedIds : [...missedIds, w.id]
    setTimeout(() => openFlashcards(wordIds, title, idx + 1, known + (gotIt ? 1 : 0), nextMissed), fast ? 115 : 210)
  }

  let sx = 0, sy = 0, dx = 0, active = false, moved = false, lastTouchTs = 0
  const onStart = (x, y, target) => {
    if (target?.closest('button, input, textarea')) return
    sx = x; sy = y; dx = 0; active = true; moved = false
    dragShell.classList.add('dragging')
  }
  const onMove = (x, y, e) => {
    if (!active) return
    const curDx = x - sx
    const curDy = y - sy
    if (Math.abs(curDx) > 10 || Math.abs(curDy) > 10) moved = true
    if (moved && Math.abs(curDx) >= Math.abs(curDy) * 0.6) {
      if (e && e.cancelable) e.preventDefault()
      dx = curDx
      const p = Math.min(1, Math.abs(dx) / 110)
      dragShell.style.transform = `translateX(${dx * 0.85}px) scale(${1 - p * 0.08})`
      stampGot.style.opacity = dx > 12 ? String(p) : '0'
      stampStill.style.opacity = dx < -12 ? String(p) : '0'
    }
  }
  const onEnd = () => {
    if (!active) return
    active = false
    dragShell.classList.remove('dragging')
    stampGot.style.opacity = '0'
    stampStill.style.opacity = '0'
    if (!moved) {
      card.classList.toggle('flipped')
      dragShell.style.transform = ''
    } else if (dx > 72) {
      advance(true)
    } else if (dx < -72) {
      advance(false)
    } else {
      dragShell.style.transform = ''
    }
  }

  wrap.addEventListener('touchstart', e => {
    lastTouchTs = Date.now()
    if (e.touches.length === 1) { e.stopPropagation(); onStart(e.touches[0].clientX, e.touches[0].clientY, e.target) }
  }, { passive: true })
  wrap.addEventListener('touchmove', e => {
    lastTouchTs = Date.now()
    if (e.touches.length === 1) { e.stopPropagation(); onMove(e.touches[0].clientX, e.touches[0].clientY, e) }
  }, { passive: false })
  wrap.addEventListener('touchend', e => {
    lastTouchTs = Date.now()
    e.stopPropagation()
    onEnd()
  })
  wrap.addEventListener('touchcancel', onEnd)
  wrap.addEventListener('mousedown', e => {
    if (Date.now() - lastTouchTs < 600) return
    e.stopPropagation()
    onStart(e.clientX, e.clientY, e.target)
  })
  const onWinMove = e => { if (active && e.buttons === 1) onMove(e.clientX, e.clientY, null) }
  const onWinUp = () => { if (active) onEnd() }
  window.addEventListener('mousemove', onWinMove)
  window.addEventListener('mouseup', onWinUp)

  content.querySelector('#fcStillBtn').onclick = () => advance(false)
  content.querySelector('#fcGotBtn').onclick = () => advance(true)

  setKeyHandler(e => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault()
      card.classList.toggle('flipped')
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      advance(false, Boolean(e.repeat))
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      advance(true, Boolean(e.repeat))
    }
  })
}

function openMixedQuiz(wordIds, title = 'Saved', idx = 0, score = 0, quizOpts = null, missedIds = []) {
  if (idx === 0 && !quizOpts) {
    openQuizSetup(wordIds, title)
    return
  }
  clearKeyHandler()
  const { getAllWords, getState, saveState, renderSavedPane, speakWord, ICONS, ms, escapeHtml } = deps
  const state = getState()
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode', 'open')
  sheet.style.transform = ''

  const activeTypes = (quizOpts && Array.isArray(quizOpts.types) && quizOpts.types.length) ? quizOpts.types : ['mc', 'blank', 'rev']
  const uniqueMissed = [...new Set(Array.isArray(missedIds) ? missedIds : [])]

  if (idx >= words.length) {
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Quiz Complete</div>
        <div class="sheet-title" style="font-size:34px;margin:2px 0">${score} / ${words.length}</div>
        ${uniqueMissed.length ? `<div class="app-pos">You missed ${uniqueMissed.length} word${uniqueMissed.length === 1 ? '' : 's'}. Retry just those to lock them in.</div>` : `<div class="app-pos" style="color:var(--green)">Perfect score!</div>`}
        <div class="app-btns" style="margin-top:4px;flex-wrap:wrap">
          ${uniqueMissed.length ? `<button class="app-btn p" id="qzRetryMissedBtn">${ms('replay', 'ms-sm')} Retry ${uniqueMissed.length} Missed</button>` : ''}
          ${uniqueMissed.length ? `<button class="app-btn" id="qzFlashMissedBtn">${ms('style', 'ms-sm')} Flashcards</button>` : ''}
          <button class="app-btn" id="qzAgainBtn">New Quiz</button>
          <button class="app-btn ${uniqueMissed.length ? '' : 'p'}" id="qzDoneBtn">Done</button>
        </div>
      </div>
    `
    const retryBtn = content.querySelector('#qzRetryMissedBtn')
    if (retryBtn) retryBtn.onclick = () => openMixedQuiz(uniqueMissed, `${title} (Missed)`, 0, 0, quizOpts, [])
    const flashMissedBtn = content.querySelector('#qzFlashMissedBtn')
    if (flashMissedBtn) flashMissedBtn.onclick = () => openFlashcards(uniqueMissed, `${title} (Missed)`, 0, 0)
    content.querySelector('#qzAgainBtn').onclick = () => openQuizSetup(wordIds, title)
    content.querySelector('#qzDoneBtn').onclick = closeWithCleanup
    setKeyHandler(e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (uniqueMissed.length) openMixedQuiz(uniqueMissed, `${title} (Missed)`, 0, 0, quizOpts, [])
        else closeWithCleanup()
      }
    })
    return
  }

  const w = words[idx]
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)
  const mode = activeTypes[idx % activeTypes.length]
  const pct = Math.round((idx / words.length) * 100)

  const recordAndNext = (ok, delay = 650) => {
    clearKeyHandler()
    deps.onWordAttempt?.(w, ok)
    if (ok && !state.recalledIds.includes(w.id)) {
      state.recalledIds.push(w.id)
      saveState()
      renderSavedPane()
    }
    const nextMissed = ok ? uniqueMissed : [...uniqueMissed, w.id]
    setTimeout(() => openMixedQuiz(wordIds, title, idx + 1, score + (ok ? 1 : 0), quizOpts, nextMissed), delay)
  }

  // Context Fill-in-the-Blank (Multiple Choice 1-4)
  if (mode === 'ctx') {
    const maskedSentence = getExampleSentence(w, true)
    content.innerHTML = `
      <div class="prac-bar"><i style="width:${pct}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
        <button class="sheet-icon-btn" id="qzExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="app-pos">COMPLETE THE SENTENCE</div>
        <div class="sheet-title" style="font-size:21px;line-height:1.35;margin:0">"${escapeHtml(maskedSentence)}"</div>
        <div class="quiz-sq-grid">
          ${options.map((o, oi) => `
            <button type="button" class="quiz-sq-opt" data-ctx-id="${escapeHtml(o.id)}">
              <span class="kbd-hint" style="margin:0 0 4px">${oi + 1}</span>
              <span class="serif" style="font-size:19px">${escapeHtml(o.word)}</span>
              <span class="app-pos" style="font-size:11px">${escapeHtml(o.pos || '')}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `
    sheet.style.transform = ''
    bd.classList.add('open')
    content.querySelector('#qzExitBtn').onclick = closeWithCleanup
    let locked = false
    const btns = [...content.querySelectorAll('[data-ctx-id]')]
    const pick = btn => {
      if (locked || !btn) return
      locked = true
      const ok = btn.dataset.ctxId === w.id
      btn.classList.add(ok ? 'ok' : 'bad')
      if (!ok) {
        const right = btns.find(b => b.dataset.ctxId === w.id)
        if (right) right.classList.add('ok')
      }
      recordAndNext(ok, ok ? 650 : 1200)
    }
    btns.forEach(b => { b.onclick = () => pick(b) })
    setKeyHandler(e => {
      const k = Number(e.key)
      if (k >= 1 && k <= btns.length) { e.preventDefault(); pick(btns[k - 1]) }
    })
    return
  }

  // Typed Fill in the Blank
  if (mode === 'blank') {
    const maskedSentence = getExampleSentence(w, true)
    const cleanTarget = String(w.word || '').trim()
    content.innerHTML = `
      <div class="prac-bar"><i style="width:${pct}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
        <button class="sheet-icon-btn" id="qzExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="app-pos">FILL IN THE BLANK</div>
        <div class="sheet-title" style="font-size:22px;line-height:1.35;margin:0">"${escapeHtml(maskedSentence)}"</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div class="app-pos" style="line-height:1.4"><b>Meaning:</b> ${escapeHtml(w.def || (w.synonyms || []).join(', '))}</div>
          <button class="example-btn" id="qzHintBtn" type="button" style="flex:none">${ms('lightbulb', 'ms-sm')} Hint</button>
        </div>
        <div id="qzHintWrap"></div>
        <div style="display:flex;gap:8px;margin-top:4px">
          <input class="app-input" id="qzBlankInp" placeholder="Type the missing word..." autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;font-size:16px">
          <button class="app-btn p" id="qzBlankSub" type="button" style="flex:none;padding:0 18px">Check <span class="kbd-hint">Enter</span></button>
        </div>
        <div id="qzBlankFb" style="font-size:14px;min-height:22px;line-height:1.45"></div>
      </div>
    `
    sheet.style.transform = ''
    bd.classList.add('open')
    content.querySelector('#qzExitBtn').onclick = closeWithCleanup
    const inp = content.querySelector('#qzBlankInp')
    const fb = content.querySelector('#qzBlankFb')
    const hintBtn = content.querySelector('#qzHintBtn')
    const hintWrap = content.querySelector('#qzHintWrap')
    hintBtn.onclick = () => {
      const showing = hintBtn.classList.toggle('on')
      hintWrap.innerHTML = showing ? `<div class="example-box">Starts with <b>"${escapeHtml(cleanTarget[0] || '')}"</b> · ${cleanTarget.length} letters (${escapeHtml(w.pos || 'word')})</div>` : ''
    }
    let answered = false
    const checkTyped = () => {
      if (answered) return
      const guess = String(inp.value || '').trim().toLowerCase()
      if (!guess) return
      answered = true
      const norm = cleanTarget.toLowerCase()
      const ok = guess === norm || (norm.length >= 5 && (guess === norm + 's' || guess === norm + 'ed' || guess === norm + 'd' || guess === norm + 'ing'))
      inp.disabled = true
      if (ok) {
        fb.innerHTML = `<b style="color:var(--green)">Correct!</b> ${escapeHtml(w.word)} (${escapeHtml(w.pos || '')})`
        recordAndNext(true, 700)
      } else {
        fb.innerHTML = `<b style="color:var(--red)">Answer: ${escapeHtml(w.word)}</b> · ${escapeHtml(w.def || '')}`
        recordAndNext(false, 1250)
      }
    }
    content.querySelector('#qzBlankSub').onclick = checkTyped
    inp.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); checkTyped() }
    }
    requestAnimationFrame(() => inp.focus())
    return
  }

  // True / False
  if (mode === 'tf') {
    const isTrue = Math.random() < 0.5 || !distractors.length
    const shownDef = isTrue ? w.def : (distractors[0]?.def || w.def)
    content.innerHTML = `
      <div class="prac-bar"><i style="width:${pct}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="speak-btn" id="deckSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
          <button class="sheet-icon-btn" id="qzExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
        </div>
      </div>
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="app-pos">TRUE OR FALSE <span class="kbd-hint">1-2</span></div>
        <div class="sheet-title" style="font-size:34px;line-height:1.15;margin:0">${escapeHtml(w.word)}</div>
        <div class="app-card" style="padding:14px 16px;font-size:15px;line-height:1.5">${escapeHtml(shownDef)}</div>
        <div class="quiz-grid" style="margin-top:4px">
          <button class="quiz-tile" data-tf="true"><span class="qt-letter">1</span><span class="serif" style="font-size:20px">True</span></button>
          <button class="quiz-tile" data-tf="false"><span class="qt-letter">2</span><span class="serif" style="font-size:20px">False</span></button>
        </div>
        <div id="qzTfFb" style="font-size:14px;min-height:22px;line-height:1.45"></div>
      </div>
    `
    sheet.style.transform = ''
    bd.classList.add('open')
    content.querySelector('#qzExitBtn').onclick = closeWithCleanup
    const sp = content.querySelector('#deckSpeakBtn')
    if (sp) sp.onclick = () => speakWord(w.word, sp)
    const tfBtns = [...content.querySelectorAll('[data-tf]')]
    let answered = false
    tfBtns.forEach(btn => {
      btn.onclick = () => {
        if (answered) return
        answered = true
        const pickedTrue = btn.dataset.tf === 'true'
        const ok = pickedTrue === isTrue
        btn.classList.add(ok ? 'correct' : 'wrong')
        if (!ok) {
          const right = content.querySelector(`[data-tf="${isTrue ? 'true' : 'false'}"]`)
          if (right) right.classList.add('correct')
        }
        const fb = content.querySelector('#qzTfFb')
        if (fb) fb.innerHTML = ok ? `<b style="color:var(--green)">Correct.</b>` : `<b style="color:var(--red)">Actually:</b> ${escapeHtml(w.def)}`
        recordAndNext(ok, ok ? 650 : 1200)
      }
    })
    setKeyHandler(e => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      if (e.key === '1') { e.preventDefault(); tfBtns[0]?.click() }
      else if (e.key === '2') { e.preventDefault(); tfBtns[1]?.click() }
    })
    return
  }

  // Multiple Choice (alternating synonyms / definitions) or Reverse Match
  const mcSub = (idx % 2 === 0) ? 'syn' : 'def'
  const qType = mode === 'rev' ? 'rev' : mcSub
  const trimDef = s => s.length > 68 ? s.slice(0, 65).trim() + '…' : s

  let promptLabel = 'PICK SYNONYMS'
  let headline = escapeHtml(w.word)
  let sub = escapeHtml(w.pos)
  let optLabel = opt => escapeHtml(opt.synonyms.slice(0, 3).join(', '))

  if (qType === 'def') {
    promptLabel = 'WHAT DOES IT MEAN?'
    optLabel = opt => escapeHtml(trimDef(opt.def))
  } else if (qType === 'rev') {
    promptLabel = 'WHICH WORD MATCHES?'
    headline = escapeHtml(w.synonyms.slice(0, 3).join(', '))
    sub = escapeHtml(w.def)
    optLabel = opt => `<span class="serif" style="font-size:18px">${escapeHtml(opt.word)}</span><span class="mono" style="font-size:11px;color:var(--mute);margin-top:3px">${escapeHtml(opt.pos)}</span>`
  }

  content.innerHTML = `
    <div class="prac-bar"><i style="width:${pct}%"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(title)} · ${idx + 1} / ${words.length}</div>
      <div style="display:flex;gap:8px;align-items:center">
        ${qType !== 'rev' ? `<button class="speak-btn" id="deckSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>` : ''}
        <button class="sheet-icon-btn" id="qzExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
    </div>
    <div class="prac-stage" style="display:flex;flex-direction:column;gap:10px">
      <div class="app-pos">${promptLabel} <span class="kbd-hint">1-4</span></div>
      <div class="sheet-title" style="font-size:${qType === 'rev' ? '21px' : '34px'};line-height:1.3;margin:0">${headline}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="app-pos" style="line-height:1.4">${sub}</div>
        <button class="example-btn" id="qzExampleBtn" style="flex:none">${ms('format_quote', 'ms-sm')} Example</button>
      </div>
      <div id="qzExampleWrap"></div>
      <div class="quiz-grid" style="margin-top:4px">
        ${options.map((opt, i) => `
          <button class="quiz-tile" data-oid="${opt.id}" data-qnum="${i + 1}">
            <span class="qt-letter">${i + 1}</span>
            ${optLabel(opt)}
          </button>
        `).join('')}
      </div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#qzExitBtn').onclick = closeWithCleanup
  const sp = content.querySelector('#deckSpeakBtn')
  if (sp) sp.onclick = () => speakWord(w.word, sp)

  const qzExBtn = content.querySelector('#qzExampleBtn')
  const qzExWrap = content.querySelector('#qzExampleWrap')
  const qzExRaw = getExampleSentence(w, qType === 'rev')
  if (!qzExRaw) {
    if (qzExBtn) qzExBtn.style.display = 'none'
    if (qzExWrap) qzExWrap.innerHTML = ''
  } else {
    const renderQzEx = showing => {
      qzExBtn.classList.toggle('on', showing)
      qzExBtn.innerHTML = `${ms('format_quote', 'ms-sm')} ${showing ? 'Hide Example' : 'Example'}`
      qzExWrap.innerHTML = showing ? `<div class="example-box">"${qType === 'rev' ? escapeHtml(qzExRaw) : (deps.highlightQuoteWord ? deps.highlightQuoteWord(qzExRaw, w) : escapeHtml(qzExRaw))}"</div>` : ''
    }
    renderQzEx(true)
    qzExBtn.onclick = () => renderQzEx(!qzExBtn.classList.contains('on'))
  }

  let answered = false
  const tiles = [...content.querySelectorAll('[data-oid]')]
  tiles.forEach(btn => {
    btn.onclick = () => {
      if (answered) return
      answered = true
      const ok = btn.dataset.oid === w.id
      btn.classList.add(ok ? 'correct' : 'wrong')
      if (!ok) {
        const right = content.querySelector(`[data-oid="${w.id}"]`)
        if (right) right.classList.add('correct')
      }
      recordAndNext(ok, 620)
    }
  })

  setKeyHandler(e => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
    const num = Number(e.key)
    if (num >= 1 && num <= tiles.length) {
      e.preventDefault()
      tiles[num - 1].click()
    }
  })
}

function openAudioSpelling(wordIds, title = 'Saved', idx = 0, score = 0, missedIds = []) {
  clearKeyHandler()
  const { getAllWords, getState, saveState, renderSavedPane, speakWord, ICONS, ms, escapeHtml } = deps
  const state = getState()
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll', 'fixed-scroll')
  sheet.classList.add('fullscreen')
  bd.classList.add('fullscreen-mode', 'open')
  sheet.style.transform = ''

  if (idx >= words.length) {
    const uniqMissed = [...new Set(missedIds)]
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Listen &amp; Spell Done</div>
        <div class="sheet-title" style="font-size:32px;margin:2px 0">${score} / ${words.length} spelled right</div>
        <div class="app-btns" style="margin-top:4px;flex-wrap:wrap">
          ${uniqMissed.length ? `<button class="app-btn" id="spMissedBtn">${ms('replay', 'ms-xs')} Review Missed (${uniqMissed.length})</button>` : ''}
          <button class="app-btn" id="spAgainBtn">Again</button>
          <button class="app-btn p" id="spDoneBtn">Done</button>
        </div>
      </div>
    `
    const mb = content.querySelector('#spMissedBtn')
    if (mb) mb.onclick = () => openAudioSpelling(uniqMissed, `${title} · Missed`, 0, 0, [])
    content.querySelector('#spAgainBtn').onclick = () => openAudioSpelling(wordIds, title, 0, 0, [])
    content.querySelector('#spDoneBtn').onclick = closeWithCleanup
    setKeyHandler(e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeWithCleanup() }
    })
    return
  }

  const w = words[idx]
  const pct = Math.round((idx / words.length) * 100)
  const hintDef = String(w.def || '').trim()

  content.innerHTML = `
    <div class="prac-bar"><i style="width:${pct}%"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(title)} · Listen &amp; Spell · ${idx + 1} / ${words.length}</div>
      <button class="sheet-icon-btn" id="spExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px;max-width:460px;width:100%;margin:auto">
      <div style="display:flex;justify-content:center;gap:10px;align-items:center">
        <button type="button" class="app-btn p" id="spPlayBtn" style="flex:none;padding:12px 22px;font-size:15px">
          <span class="ic">${ICONS.speaker}</span> Listen
        </button>
        <button type="button" class="app-btn" id="spSlowBtn" style="flex:none;padding:12px 16px;font-size:14px">
          0.75x Slow
        </button>
      </div>
      <div style="text-align:center">
        <div class="app-pos">${escapeHtml(w.pos || 'vocabulary')} · ${w.word.length} letters</div>
        <div style="display:flex;justify-content:center;gap:12px;margin-top:5px;flex-wrap:wrap">
          <button type="button" class="dk-inline-link" id="spHintTog" style="font-size:12.5px">Show definition hint</button>
          <button type="button" class="dk-inline-link" id="spLetterBtn" style="font-size:12.5px">Reveal letter</button>
        </div>
        <div id="spLetterBox" class="mono" style="display:none;margin-top:6px;font-size:15px;letter-spacing:.14em;color:var(--red);font-weight:600"></div>
        <div id="spHintBox" class="app-pos" style="display:none;margin-top:6px;font-size:13px;line-height:1.45;color:var(--ink)">${escapeHtml(hintDef)}</div>
      </div>
      <input class="app-input" id="spInp" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type the word you heard... (Tab to replay)" style="font-size:18px;text-align:center;padding:13px 14px">
      <div id="spFeedback" style="min-height:24px;text-align:center;font-size:14px;line-height:1.4"></div>
      <div class="app-btns" style="margin-top:2px">
        <button type="button" class="app-btn" id="spSkipBtn">Skip</button>
        <button type="button" class="app-btn p" id="spCheckBtn">${ms('check', 'ms-sm')} Check Spelling</button>
      </div>
    </div>
  `

  content.querySelector('#spExitBtn').onclick = closeWithCleanup
  const playBtn = content.querySelector('#spPlayBtn')
  const slowBtn = content.querySelector('#spSlowBtn')
  const inp = content.querySelector('#spInp')
  const fb = content.querySelector('#spFeedback')
  const checkBtn = content.querySelector('#spCheckBtn')
  const skipBtn = content.querySelector('#spSkipBtn')
  const hintTog = content.querySelector('#spHintTog')
  const hintBox = content.querySelector('#spHintBox')
  const letterBtn = content.querySelector('#spLetterBtn')
  const letterBox = content.querySelector('#spLetterBox')
  let revealedCount = 0

  const speakAt = (slow) => {
    const prevSlow = Boolean(state.slowAudio)
    window.VOCABULUM_AUDIO?.setSlowMode?.(slow)
    speakWord(w.word, slow ? slowBtn : playBtn)
    setTimeout(() => window.VOCABULUM_AUDIO?.setSlowMode?.(prevSlow), 350)
  }
  playBtn.onclick = () => speakAt(false)
  slowBtn.onclick = () => speakAt(true)
  setTimeout(() => speakAt(false), 180)

  if (hintTog && hintBox) {
    hintTog.onclick = () => {
      const open = hintBox.style.display !== 'none'
      hintBox.style.display = open ? 'none' : 'block'
      hintTog.textContent = open ? 'Show definition hint' : 'Hide definition hint'
    }
  }
  if (letterBtn && letterBox) {
    letterBtn.onclick = () => {
      const target = String(w.word || '')
      revealedCount = Math.min(Math.max(1, target.length - 1), revealedCount + 1)
      const masked = target.split('').map((ch, i) => (i < revealedCount || ch === ' ' || ch === '-') ? ch : '_').join(' ')
      letterBox.textContent = masked
      letterBox.style.display = 'block'
      if (revealedCount >= target.length - 1) letterBtn.disabled = true
    }
  }

  let done = false
  const finish = ok => {
    if (done) return
    done = true
    deps.onWordAttempt?.(w, ok)
    const nextMissed = ok ? missedIds : [...missedIds, w.id]
    if (ok) {
      if (!state.recalledIds.includes(w.id)) {
        state.recalledIds.push(w.id)
        saveState()
        renderSavedPane()
      }
      fb.innerHTML = `<b style="color:var(--green)">Correct!</b> ${escapeHtml(w.word)}`
    } else {
      fb.innerHTML = `<b style="color:var(--danger,var(--red))">Correct spelling:</b> <b>${escapeHtml(w.word)}</b>${hintDef ? `<div class="app-pos" style="margin-top:3px;font-size:12px">${escapeHtml(hintDef)}</div>` : ''}`
    }
    setTimeout(() => openAudioSpelling(wordIds, title, idx + 1, score + (ok ? 1 : 0), nextMissed), ok ? 650 : 1500)
  }

  const submit = () => {
    const guess = (inp.value || '').trim().toLowerCase()
    if (!guess) return
    finish(guess === String(w.word || '').trim().toLowerCase())
  }
  checkBtn.onclick = submit
  skipBtn.onclick = () => finish(false)
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); submit() }
    else if (e.key === 'Tab') { e.preventDefault(); speakAt(e.shiftKey) }
  })
  setTimeout(() => inp.focus(), 60)
}

window.VOCABULUM_QUIZ = { init, getExampleSentence, openRecallQuiz, openPracticeMenu, openQuizSetup, openFlashcards, openMixedQuiz, openAudioSpelling }
})()
