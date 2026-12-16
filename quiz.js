;(() => {
let deps = {}

function init(d) {
  deps = d || {}
}

function getExampleSentence(w, maskWord = false) {
  let text = (w.quote || '').trim()
  if (!text) {
    const word = String(w.word || '').trim()
    const lower = word.toLowerCase()
    const pos = String(w.pos || '').toLowerCase()
    if (pos.startsWith('adj')) text = `Their ${lower} approach stood out right away.`
    else if (pos.startsWith('v')) text = `We decided to ${lower} before making the final call.`
    else if (pos.startsWith('adv')) text = `She handled the situation ${lower}.`
    else text = `The ${lower} became the main focus of the discussion.`
  }
  if (maskWord && w.word) {
    const esc = String(w.word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    text = text.replace(new RegExp(`\\b${esc}\\w*\\b`, 'gi'), '______')
  }
  return text
}

function openRecallQuiz(wordId) {
  const { getWordById, getAllWords, getState, saveState, renderAll, closeSheet, speakWord, ICONS, ms, escapeHtml } = deps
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

  const letters = ['A', 'B', 'C', 'D']
  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">Test Recall</div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="speak-btn" id="quizSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
        <button class="sheet-icon-btn" id="rqCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
    </div>
    <div class="prac-stage" style="gap:12px">
      <div class="app-pos">PICK SIMPLER SYNONYMS</div>
      <div class="sheet-title" style="font-size:34px;margin:0">${escapeHtml(w.word)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="app-pos">${escapeHtml(w.pos)}</div>
        <button class="example-btn" id="rqExampleBtn">${ms('format_quote', 'ms-sm')} Example</button>
      </div>
      <div id="rqExampleWrap"></div>
      <div class="quiz-grid" style="margin-top:4px">
        ${options.map((opt, i) => `
          <button class="quiz-tile" data-oid="${opt.id}">
            <span class="qt-letter">${letters[i]}</span>
            <span>${escapeHtml(opt.synonyms.slice(0, 3).join(', '))}</span>
          </button>
        `).join('')}
      </div>
      <div id="quizFeedback" style="margin-top:6px;font-size:14px;min-height:22px;color:var(--mute);line-height:1.45"></div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#rqCloseBtn').onclick = closeSheet
  const sp = content.querySelector('#quizSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)

  const exBtn = content.querySelector('#rqExampleBtn')
  const exWrap = content.querySelector('#rqExampleWrap')
  exBtn.onclick = () => {
    const showing = exBtn.classList.toggle('on')
    exBtn.innerHTML = `${ms('format_quote', 'ms-sm')} ${showing ? 'Hide Example' : 'Example'}`
    exWrap.innerHTML = showing ? `<div class="example-box">"${escapeHtml(getExampleSentence(w, false))}"</div>` : ''
  }

  content.querySelectorAll('.quiz-tile').forEach(btn => {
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
}

function openPracticeMenu(wordIds, title = 'Saved Words') {
  const { getAllWords, closeSheet, ICONS, ms, escapeHtml } = deps
  const words = wordIds.map(id => getAllWords().find(w => w.id === id)).filter(Boolean)
  if (!words.length) return
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen')
  document.getElementById('sheetBackdrop').classList.remove('fullscreen-mode')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div>
        <div class="app-eyebrow">${escapeHtml(title)} · ${words.length}</div>
        <div class="sheet-title" style="margin:2px 0 0">Practice</div>
      </div>
      <button class="sheet-icon-btn" id="pracCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="mode-grid">
      <button class="mode-card" id="pickFlashcards">
        <div class="app-eyebrow set-label">${ms('style', 'ms-xs')} FLIP CARDS</div>
        <div class="mc-title">Flashcards</div>
        <div class="mc-sub">Tap to flip for definition, synonyms &amp; quote</div>
      </button>
      <button class="mode-card" id="pickQuiz">
        <div class="app-eyebrow set-label">${ms('quiz', 'ms-xs')} MULTIPLE CHOICE</div>
        <div class="mc-title">Quiz</div>
        <div class="mc-sub">Meanings, synonyms, fill-in-the-blank &amp; reverse match</div>
      </button>
    </div>
  `
  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#pracCloseBtn').onclick = closeSheet
  content.querySelector('#pickFlashcards').onclick = () => openFlashcards(words.map(w => w.id), title, 0, 0)
  content.querySelector('#pickQuiz').onclick = () => openMixedQuiz(words.map(w => w.id), title, 0, 0)
}

function openFlashcards(wordIds, title = 'Saved', idx = 0, known = 0) {
  const { getAllWords, getWordMeta, getState, saveState, renderSavedPane, closeSheet, speakWord, ICONS, escapeHtml } = deps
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
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Flashcards Done</div>
        <div class="sheet-title" style="font-size:32px;margin:2px 0">${known} / ${words.length} mastered</div>
        <div class="app-btns" style="margin-top:4px">
          <button class="app-btn" id="fcAgainBtn">Again</button>
          <button class="app-btn p" id="fcDoneBtn">Done</button>
        </div>
      </div>
    `
    content.querySelector('#fcAgainBtn').onclick = () => openFlashcards(wordIds, title, 0, 0)
    content.querySelector('#fcDoneBtn').onclick = closeSheet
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
                <div class="fc-hint">Tap to flip · Swipe left or right</div>
              </div>
              <div class="fc-face fc-back">
                <div>
                  <div class="app-eyebrow">${escapeHtml(w.word)} · ${escapeHtml(w.pos)}</div>
                  <div class="app-def" style="margin:6px 0 8px;font-size:15px">${escapeHtml(w.def)}</div>
                  ${w.quote ? `<div class="quote-box" style="margin:6px 0;font-size:13px"><i>"${escapeHtml(w.quote)}"</i></div>` : ''}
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
      <button class="app-btn" id="fcStillBtn">Still Learning</button>
      <button class="app-btn p" id="fcGotBtn">Got It ✓</button>
    </div>
  `

  const wrap = content.querySelector('#fcWrap')
  const dragShell = content.querySelector('#fcDragShell')
  const card = content.querySelector('#fcCard')
  const stampGot = content.querySelector('#fcStampGot')
  const stampStill = content.querySelector('#fcStampStill')

  content.querySelector('#fcExitBtn').onclick = closeSheet
  const sp = content.querySelector('#fcSpeakBtn')
  sp.onclick = e => { e.stopPropagation(); speakWord(w.word, sp) }

  let advancing = false
  const advance = gotIt => {
    if (advancing) return
    advancing = true
    deps.onWordAttempt?.(w, gotIt)
    if (gotIt && !state.recalledIds.includes(w.id)) {
      state.recalledIds.push(w.id)
      saveState()
      renderSavedPane()
    }
    dragShell.classList.remove('dragging')
    dragShell.style.transform = `translateX(${gotIt ? 150 : -150}px) scale(.86)`
    dragShell.style.opacity = '0'
    setTimeout(() => openFlashcards(wordIds, title, idx + 1, known + (gotIt ? 1 : 0)), 210)
  }

  let sx = 0, sy = 0, dx = 0, active = false, moved = false, lastTouchTs = 0
  const onStart = (x, y, target) => {
    if (target?.closest('button')) return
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
}

function openMixedQuiz(wordIds, title = 'Saved', idx = 0, score = 0) {
  const { getAllWords, getState, saveState, renderSavedPane, closeSheet, speakWord, ICONS, ms, escapeHtml } = deps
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
    content.innerHTML = `
      <div class="prac-stage" style="display:flex;flex-direction:column;gap:12px">
        <div class="prac-bar"><i style="width:100%"></i></div>
        <div class="app-eyebrow">${escapeHtml(title)} · Quiz Complete</div>
        <div class="sheet-title" style="font-size:34px;margin:2px 0">${score} / ${words.length}</div>
        <div class="app-btns" style="margin-top:4px">
          <button class="app-btn" id="qzAgainBtn">Try Again</button>
          <button class="app-btn p" id="qzDoneBtn">Done</button>
        </div>
      </div>
    `
    content.querySelector('#qzAgainBtn').onclick = () => openMixedQuiz(wordIds, title, 0, 0)
    content.querySelector('#qzDoneBtn').onclick = closeSheet
    return
  }

  const w = words[idx]
  const pool = getAllWords().filter(x => x.id !== w.id)
  const distractors = pool.sort(() => Math.random() - 0.5).slice(0, 3)
  const options = [w, ...distractors].sort(() => Math.random() - 0.5)
  const qTypes = ['syn', 'blank', 'def', 'rev']
  const qType = qTypes[idx % qTypes.length]
  const pct = Math.round((idx / words.length) * 100)

  let promptLabel = 'PICK SIMPLER SYNONYMS'
  let headline = escapeHtml(w.word)
  let sub = escapeHtml(w.pos)
  let optLabel = opt => escapeHtml(opt.synonyms.slice(0, 3).join(', '))

  const letters = ['A', 'B', 'C', 'D']
  const trimDef = s => s.length > 64 ? s.slice(0, 61).trim() + '…' : s
  if (qType === 'blank') {
    promptLabel = 'FILL IN THE BLANK'
    headline = `"${escapeHtml(getExampleSentence(w, true))}"`
    sub = `${escapeHtml(w.pos || 'word')}${w.source ? ' · ' + escapeHtml(w.source) : ''}`
    optLabel = opt => `<span class="serif" style="font-size:18px">${escapeHtml(opt.word)}</span><span class="mono" style="font-size:11px;color:var(--mute);margin-top:3px">${escapeHtml(opt.pos || '')}</span>`
  } else if (qType === 'def') {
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
        ${qType !== 'rev' && qType !== 'blank' ? `<button class="speak-btn" id="deckSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>` : ''}
        <button class="sheet-icon-btn" id="qzExitBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
      </div>
    </div>
    <div class="prac-stage" style="display:flex;flex-direction:column;gap:10px">
      <div class="app-pos">${promptLabel}</div>
      <div class="sheet-title" style="font-size:${qType === 'rev' || qType === 'blank' ? '21px' : '34px'};line-height:1.3;margin:0">${headline}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div class="app-pos" style="line-height:1.4">${sub}</div>
        <button class="example-btn" id="qzExampleBtn" style="flex:none">${ms('format_quote', 'ms-sm')} Example</button>
      </div>
      <div id="qzExampleWrap"></div>
      <div class="quiz-grid" style="margin-top:4px">
        ${options.map((opt, i) => `
          <button class="quiz-tile" data-oid="${opt.id}">
            <span class="qt-letter">${letters[i]}</span>
            ${optLabel(opt)}
          </button>
        `).join('')}
      </div>
    </div>
  `
  sheet.style.transform = ''
  bd.classList.add('open')

  content.querySelector('#qzExitBtn').onclick = closeSheet
  const sp = content.querySelector('#deckSpeakBtn')
  if (sp) sp.onclick = () => speakWord(w.word, sp)

  const qzExBtn = content.querySelector('#qzExampleBtn')
  const qzExWrap = content.querySelector('#qzExampleWrap')
  qzExBtn.onclick = () => {
    const showing = qzExBtn.classList.toggle('on')
    qzExBtn.innerHTML = `${ms('format_quote', 'ms-sm')} ${showing ? 'Hide Example' : 'Example'}`
    qzExWrap.innerHTML = showing ? `<div class="example-box">"${escapeHtml(getExampleSentence(w, qType === 'rev'))}"</div>` : ''
  }

  let answered = false
  content.querySelectorAll('[data-oid]').forEach(btn => {
    btn.onclick = () => {
      if (answered) return
      answered = true
      const ok = btn.dataset.oid === w.id
      btn.classList.add(ok ? 'correct' : 'wrong')
      deps.onWordAttempt?.(w, ok)
      if (!ok) {
        const right = content.querySelector(`[data-oid="${w.id}"]`)
        if (right) right.classList.add('correct')
      } else if (!state.recalledIds.includes(w.id)) {
        state.recalledIds.push(w.id)
        saveState()
        renderSavedPane()
      }
      setTimeout(() => openMixedQuiz(wordIds, title, idx + 1, score + (ok ? 1 : 0)), 620)
    }
  })
}

window.VOCABULUM_QUIZ = { init, getExampleSentence, openRecallQuiz, openPracticeMenu, openFlashcards, openMixedQuiz }
})()
