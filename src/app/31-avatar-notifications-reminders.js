/* ---------- Avatar Upload & Bottom Dock Profile Circle ---------- */
function cleanUsername(v) {
  return String(v || '').replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)
}

function generateUsername(first, last) {
  const f = String(first || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const l = String(last || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const num = String(Math.floor(10 + Math.random() * 90)) // 2-digit number (10..99)
  let base = ''
  if (f && l) base = f[0] + l
  else if (l) base = l
  else if (f) base = f
  else {
    const words = ['lexicon', 'scholar', 'reader', 'quill', 'folio', 'verbum', 'scribe']
    base = words[Math.floor(Math.random() * words.length)]
  }
  const maxBase = Math.max(1, 14 - num.length)
  return (base.slice(0, maxBase) + num).slice(0, 14)
}

function applyGoogleUserMeta(user) {
  if (!user) return false
  const meta = user.user_metadata || {}
  let changed = false
  let first = meta.given_name || ''
  let last = meta.family_name || ''
  if ((!first || !last) && (meta.full_name || meta.name)) {
    const parts = String(meta.full_name || meta.name).trim().split(/\s+/)
    if (!first && parts[0]) first = parts[0]
    if (!last && parts.length > 1) last = parts.slice(1).join(' ')
  }
  if (first && !state.profile.firstName) { state.profile.firstName = first; changed = true }
  if (last && !state.profile.lastName) { state.profile.lastName = last; changed = true }
  if (!state.profile.username && (state.profile.firstName || state.profile.lastName)) {
    state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
    changed = true
  }
  if ((meta.avatar_url || meta.picture) && !state.profile.avatar) {
    state.profile.avatar = meta.avatar_url || meta.picture
    changed = true
  }
  return changed
}

function syncDockAvatar() {
  const el = document.getElementById('dockAvatar')
  if (!el) return
  if (state.profile.avatar) {
    el.classList.add('has-photo')
    el.innerHTML = `<img src="${state.profile.avatar}" alt="">`
  } else {
    el.classList.remove('has-photo')
    el.innerHTML = `<span class="ic">${ICONS.prof}</span>`
  }
}

function triggerAvatarUpload() {
  const inp = document.getElementById('avatarFileInput')
  if (inp) {
    inp.value = ''
    inp.click()
  }
}

function openCropSheet(img) {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="serif" style="font-size:21px">Crop Photo</div>
      <button class="sheet-icon-btn" id="cropCancelBtn" aria-label="Cancel"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div class="crop-stage" id="cropStage">
      <canvas id="cropCanvas" width="220" height="220"></canvas>
    </div>
    <div class="crop-zoom-row">
      <span class="app-pos">ZOOM</span>
      <input type="range" id="cropZoom" min="1" max="3" step="0.02" value="1">
    </div>
    <button class="app-btn p" id="cropSaveBtn" style="width:100%">Save Photo</button>
  `

  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  const canvas = content.querySelector('#cropCanvas')
  const ctx = canvas.getContext('2d')
  const stage = content.querySelector('#cropStage')
  const zoomInp = content.querySelector('#cropZoom')

  const S = 220
  const baseScale = Math.max(S / img.width, S / img.height)
  let zoom = 1
  let ox = 0
  let oy = 0

  const clampOffsets = () => {
    const dw = img.width * baseScale * zoom
    const dh = img.height * baseScale * zoom
    const maxX = Math.max(0, (dw - S) / 2)
    const maxY = Math.max(0, (dh - S) / 2)
    ox = Math.max(-maxX, Math.min(maxX, ox))
    oy = Math.max(-maxY, Math.min(maxY, oy))
  }

  const draw = () => {
    clampOffsets()
    const dw = img.width * baseScale * zoom
    const dh = img.height * baseScale * zoom
    ctx.clearRect(0, 0, S, S)
    ctx.drawImage(img, (S - dw) / 2 + ox, (S - dh) / 2 + oy, dw, dh)
  }

  draw()

  let dragging = false, sx = 0, sy = 0, sox = 0, soy = 0
  stage.addEventListener('pointerdown', e => {
    e.stopPropagation()
    dragging = true
    sx = e.clientX; sy = e.clientY
    sox = ox; soy = oy
    stage.setPointerCapture?.(e.pointerId)
  })
  stage.addEventListener('pointermove', e => {
    if (!dragging) return
    e.stopPropagation()
    ox = sox + (e.clientX - sx)
    oy = soy + (e.clientY - sy)
    draw()
  })
  const stopDrag = () => { dragging = false }
  stage.addEventListener('pointerup', stopDrag)
  stage.addEventListener('pointercancel', stopDrag)

  zoomInp.oninput = e => {
    zoom = Number(e.target.value)
    draw()
  }

  content.querySelector('#cropCancelBtn').onclick = closeSheet
  content.querySelector('#cropSaveBtn').onclick = () => {
    state.profile.avatar = canvas.toDataURL('image/jpeg', 0.86)
    saveState()
    syncDockAvatar()
    renderProfilePane()
    closeSheet()
    showToast('Photo saved')
  }
}

function handleAvatarFile(file) {
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const img = new Image()
    img.onload = () => openCropSheet(img)
    img.src = reader.result
  }
  reader.readAsDataURL(file)
}

/* ---------- Interactive Notification Landing Sheet ---------- */
function openNotificationWordSheet(wordId) {
  const w = getWordById(wordId)
  if (!w) return
  const wm = getWordMeta(w.id)
  const saved = isSaved(w.id)
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'lock-scroll')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div class="app-eyebrow">${escapeHtml(w.source)}</div>
      <button class="sheet-icon-btn" id="notifCloseBtn" aria-label="Close"><span class="ic">${ICONS.xmark}</span></button>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div style="display:flex;align-items:baseline;gap:8px;min-width:0">
        <div class="serif" style="font-size:32px;line-height:1.1">${escapeHtml(w.word)}</div>
        <div class="app-pos">${escapeHtml(w.pos)}</div>
      </div>
      <button class="speak-btn" id="notifSpeakBtn" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
    </div>
    ${wm.pron ? `<div class="app-pos" style="margin-top:-8px">/${escapeHtml(wm.pron)}/</div>` : ''}
    <div class="app-def" style="margin:2px 0">${escapeHtml(w.def)}</div>
    <div class="app-syn" style="padding-top:10px"><b>Synonyms:</b> ${escapeHtml(w.synonyms.join(', '))}</div>
    <div class="app-btns" style="margin-top:4px">
      <button class="app-btn ${saved ? 'saved' : ''}" id="notifSaveBtn"><span class="ic">${ICONS.saved}</span>${saved ? 'Saved' : 'Save'}</button>
      <button class="app-btn p" id="notifGoBtn">Open Word →</button>
    </div>
  `

  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  content.querySelector('#notifCloseBtn').onclick = closeSheet
  const sp = content.querySelector('#notifSpeakBtn')
  sp.onclick = () => speakWord(w.word, sp)
  content.querySelector('#notifSaveBtn').onclick = () => {
    toggleSave(w.id)
    openNotificationWordSheet(w.id)
  }
  content.querySelector('#notifGoBtn').onclick = () => {
    closeSheet()
    const now = new Date()
    let h = now.getHours()
    const ap = h >= 12 ? 'PM' : 'AM'
    h = h % 12 || 12
    const nowStr = `Today · ${h}:${String(now.getMinutes()).padStart(2, '0')} ${ap}`
    openOverlay({ type: 'detail', wordId: w.id, listIds: getFeedWords().map(x => x.id), schedLabel: nowStr })
  }
}

function formatLiveTimeInput(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '')
  if (!digits) return ''
  let out = ''
  for (let i = 0; i < digits.length; i++) {
    const ch = digits[i]
    const n = parseInt(ch, 10)
    if (out.length === 0) {
      if (n === 0) continue // no leading zero hour
      out += ch
    } else if (out.length === 1) {
      const first = parseInt(out[0], 10)
      if (first === 1 && n <= 2) {
        out += ch // 10, 11, 12
      } else if (n <= 5) {
        out += ':' + ch // e.g. 5 + 3 -> 5:3
      }
      // else ignore invalid minute tens (6-9) like 5:9!
    } else if (!out.includes(':')) {
      // out is 10, 11, or 12 -> next digit must be 0..5
      if (n <= 5) out += ':' + ch
    } else {
      const afterColon = out.split(':')[1]
      if (afterColon.length === 0) {
        if (n <= 5) out += ch
      } else if (afterColon.length === 1) {
        out += ch
      }
    }
  }
  return out
}

function parseTypedTime(raw) {
  const formatted = formatLiveTimeInput(raw)
  if (!formatted) return
  if (formatted.includes(':')) {
    const [hs, ms] = formatted.split(':')
    const h = parseInt(hs, 10)
    const m = parseInt((ms || '0').padEnd(2, '0').slice(0, 2), 10)
    if (h >= 1 && h <= 12) remHour = h
    if (m >= 0 && m <= 59) remMin = m
  } else {
    const h = parseInt(formatted, 10)
    if (h >= 1 && h <= 12) { remHour = h; remMin = 0 }
  }
}

function attachReminderSwipe(wrap, remId) {
  const row = wrap.querySelector('.rem-row')
  const delBg = wrap.querySelector('.rem-delete-bg')
  if (!row) return
  let sx = 0, sy = 0, dx = 0, active = false, locked = null, revealed = false

  const deleteNow = () => {
    row.style.transform = 'translateX(-110%)'
    wrap.style.transition = 'max-height .2s ease, opacity .2s ease'
    wrap.style.maxHeight = wrap.offsetHeight + 'px'
    requestAnimationFrame(() => {
      wrap.style.maxHeight = '0px'
      wrap.style.opacity = '0'
    })
    setTimeout(() => {
      state.reminders = state.reminders.filter(x => x.id !== remId)
      saveState()
      renderAll()
      openRemindersModal()
    }, 200)
  }

  if (delBg) delBg.onclick = deleteNow

  const start = (x, y, target) => {
    if (target?.closest('.sq-toggle')) return
    sx = x; sy = y; dx = revealed ? -78 : 0; active = true; locked = null
  }
  const move = (x, y, e) => {
    if (!active) return
    const curDx = x - sx
    const curDy = y - sy
    if (locked === null && (Math.abs(curDx) > 7 || Math.abs(curDy) > 10)) {
      locked = Math.abs(curDx) >= Math.abs(curDy) * 0.7 ? 'h' : 'v'
      if (locked === 'h') row.classList.add('dragging')
    }
    if (locked === 'h') {
      if (e && e.cancelable) e.preventDefault()
      const base = revealed ? -78 : 0
      dx = Math.min(0, Math.max(-wrap.offsetWidth, base + curDx))
      row.style.transform = `translateX(${dx}px)`
    }
  }
  const end = () => {
    if (!active) return
    active = false
    row.classList.remove('dragging')
    if (locked === 'h') {
      const w = wrap.offsetWidth || 320
      if (dx < -w * 0.42) {
        deleteNow()
      } else if (dx < -46) {
        revealed = true
        row.style.transform = 'translateX(-78px)'
      } else {
        revealed = false
        row.style.transform = 'translateX(0)'
      }
    }
    locked = null
  }

  row.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }, { passive: true })
  row.addEventListener('touchmove', e => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
  row.addEventListener('touchend', end)
  row.addEventListener('touchcancel', end)
  row.addEventListener('mousedown', e => start(e.clientX, e.clientY, e.target))
  window.addEventListener('mousemove', e => { if (active && e.buttons === 1) move(e.clientX, e.clientY, null) })
  window.addEventListener('mouseup', end)
}

/* ---------- Compact Redesigned Reminders Sheet ---------- */
function openRemindersModal() {
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  const perm = getNotifState()
  const isDesk = document.body.classList.contains('desktop-mode')
  const showHint = !isDesk && !state.seenRemSwipeHint && state.reminders.length > 0

  const topicChoices = [
    { id: 'all', label: 'All Topics' },
    ...(state.schoolConnected && getActiveBook() ? [{ id: 'school', label: getActiveBook().title }] : []),
    ...INTEREST_OPTIONS
  ]
  const savedPool = state.savedIds.map(id => getWordById(id)).filter(Boolean)
  if (remWordId && !savedPool.some(w => w.id === remWordId)) {
    const extra = getWordById(remWordId)
    if (extra) savedPool.unshift(extra)
  }

  sheet.classList.remove('tall', 'fixed-scroll', 'lock-scroll', 'fullscreen')
  if (isDesk) sheet.classList.add('tall', 'fixed-scroll')

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex:none">
      <div class="serif" style="font-size:22px">Reminders</div>
      <button class="sheet-icon-btn confirm" id="closeRemBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
    </div>

    ${perm === 'needs-install' ? `<div class="notif-status" style="flex:none"><b>iOS Alerts:</b> Share → <b>Add to Home Screen</b>, then open from your Home Screen.</div>` : ''}
    ${perm === 'default' ? `<button class="app-btn p" id="enableNotifBtn" style="width:100%;flex:none">${isDesk ? 'Enable Browser Notifications' : 'Enable iOS Notifications'}</button>` : ''}

    <div class="dk-modal-2col" style="min-height:0">
      <div class="dk-modal-col">
        <div class="rem-composer" style="flex:none">
          <div class="rem-composer-top">
            ${!remWheelOpen ? `
              <button class="rem-time-pill" id="openTimeEditBtn">
                <b>${formatTime(remHour, remMin, remAmpm)}</b>
                <small>Edit</small>
              </button>
            ` : `
              <div class="rem-time-edit">
                <input class="rem-time-input" id="remTimeInput" inputmode="numeric" maxlength="5" value="${remHour}:${String(remMin).padStart(2, '0')}" aria-label="Time">
                <button class="ampm-btn" id="ampmToggleBtn" type="button">${remAmpm}</button>
                <button class="sheet-icon-btn confirm" id="saveTypedTimeBtn" style="width:28px;height:28px" aria-label="Save time"><span class="ic" style="height:12px">${ICONS.checkmark}</span></button>
              </div>
            `}
            <button class="app-btn p" id="addRemBtn" style="padding:10px 18px;border-radius:14px">+ Add</button>
          </div>

          <div>
            <div class="app-pos" style="margin-bottom:6px">TOPIC</div>
            ${isDesk ? `
              <div class="topic-strip">
                ${topicChoices.map(t => `
                  <button class="subset-chip ${!remWordId && remTopics.includes(t.id) ? 'on' : ''}" data-rtopic="${t.id}">${escapeHtml(t.label)}</button>
                `).join('')}
              </div>
            ` : `
              <select class="app-select" id="remTopicSel">
                ${topicChoices.map(t => `<option value="${escapeHtml(t.id)}" ${!remWordId && remTopics.includes(t.id) ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
              </select>
            `}
          </div>

          <div>
            <div class="app-pos" style="margin-bottom:6px">ASSIGN SPECIFIC WORD (OPTIONAL)</div>
            <select class="app-select" id="remWordSel">
              <option value="">Random from selected topic</option>
              ${savedPool.map(w => `<option value="${escapeHtml(w.id)}" ${remWordId === w.id ? 'selected' : ''}>${escapeHtml(w.word)} (${escapeHtml(getCollectionName(w))})</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="dk-modal-col" style="min-height:0">
        <div class="app-pos" style="flex:none">ACTIVE (${state.reminders.length})</div>
        <div class="rem-list-scroll" id="remListScroll" style="${!isDesk ? 'max-height:210px;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-right:2px' : ''}">
          ${state.reminders.length ? state.reminders.map((r, idx) => isDesk ? `
            <div class="rem-row" style="margin-bottom:8px">
              <div>
                <div class="rtime">${escapeHtml(r.time)}</div>
                <div class="rmeta">${escapeHtml(describeReminderRule(r))}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-toggle-rem="${r.id}" aria-label="Toggle reminder"></button>
                <button class="sq-del-btn" data-del-rem="${r.id}" aria-label="Delete reminder">${ms('delete', 'ms-xs')} Delete</button>
              </div>
            </div>
          ` : `
            <div class="rem-swipe-wrap ${showHint && idx === 0 ? 'hint-demo' : ''}" data-remwrap="${r.id}">
              <div class="rem-delete-bg">Delete</div>
              <div class="rem-row">
                <div>
                  <div class="rtime">${escapeHtml(r.time)}</div>
                  <div class="rmeta">${escapeHtml(describeReminderRule(r))}</div>
                </div>
                <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-toggle-rem="${r.id}" aria-label="Toggle reminder"></button>
              </div>
              ${showHint && idx === 0 ? '<span class="rem-finger-dot" aria-hidden="true"></span>' : ''}
            </div>
          `).join('') : `<div class="app-pos" style="text-align:center;padding:12px">No reminders yet</div>`}
        </div>
      </div>
    </div>
  `

  sheet.style.transform = ''
  document.getElementById('sheetBackdrop').classList.add('open')

  if (showHint) {
    state.seenRemSwipeHint = true
    saveState()
  }

  content.querySelector('#closeRemBtn').onclick = closeSheet
  const enBtn = content.querySelector('#enableNotifBtn')
  if (enBtn) enBtn.onclick = async () => { await requestNotifPermission(); openRemindersModal() }

  const openEditBtn = content.querySelector('#openTimeEditBtn')
  if (openEditBtn) openEditBtn.onclick = () => { remWheelOpen = true; openRemindersModal() }

  if (remWheelOpen) {
    const inp = content.querySelector('#remTimeInput')
    const apBtn = content.querySelector('#ampmToggleBtn')
    const okBtn = content.querySelector('#saveTypedTimeBtn')
    if (inp) {
      inp.focus()
      inp.select()
      inp.oninput = () => {
        const clean = formatLiveTimeInput(inp.value)
        if (inp.value !== clean) inp.value = clean
      }
      inp.onkeydown = e => {
        if (e.key === 'Enter') {
          parseTypedTime(inp.value)
          remWheelOpen = false
          openRemindersModal()
        }
      }
    }
    if (apBtn) apBtn.onclick = () => {
      if (inp) parseTypedTime(inp.value)
      remAmpm = remAmpm === 'AM' ? 'PM' : 'AM'
      apBtn.textContent = remAmpm
    }
    if (okBtn) okBtn.onclick = () => {
      if (inp) parseTypedTime(inp.value)
      remWheelOpen = false
      openRemindersModal()
    }
  }

  content.querySelectorAll('[data-rtopic]').forEach(btn => {
    btn.onclick = () => {
      remWordId = ''
      const wordSel = content.querySelector('#remWordSel')
      if (wordSel) wordSel.value = ''
      const id = btn.dataset.rtopic
      if (id === 'all') {
        remTopics = ['all']
      } else {
        const next = remTopics.filter(x => x !== 'all')
        if (next.includes(id)) {
          const filtered = next.filter(x => x !== id)
          remTopics = filtered.length ? filtered : ['all']
        } else {
          remTopics = [...next, id]
        }
      }
      // Update chip active states in place without rebuilding/resetting horizontal scroll!
      content.querySelectorAll('[data-rtopic]').forEach(b => {
        b.classList.toggle('on', remTopics.includes(b.dataset.rtopic))
      })
    }
  })

  const remTopicSel = content.querySelector('#remTopicSel')
  if (remTopicSel) {
    remTopicSel.onchange = e => {
      remWordId = ''
      const wordSel = content.querySelector('#remWordSel')
      if (wordSel) wordSel.value = ''
      remTopics = [e.target.value || 'all']
    }
  }
  const remWordSel = content.querySelector('#remWordSel')
  if (remWordSel) {
    remWordSel.onchange = e => {
      remWordId = e.target.value || ''
      content.querySelectorAll('[data-rtopic]').forEach(b => {
        b.classList.toggle('on', !remWordId && remTopics.includes(b.dataset.rtopic))
      })
    }
  }
  const remCreateWordBtn = content.querySelector('#remCreateWordBtn')
  if (remCreateWordBtn) {
    remCreateWordBtn.onclick = () => {
      openCreateWordModal('', createdWord => {
        if (createdWord?.id) remWordId = createdWord.id
        openRemindersModal()
      })
    }
  }

  const addBtn = content.querySelector('#addRemBtn')
  if (addBtn) {
    addBtn.onclick = () => {
      const inp = content.querySelector('#remTimeInput')
      if (inp) parseTypedTime(inp.value)
      const pinned = remWordId ? getWordById(remWordId) : null
      state.reminders = [
        ...state.reminders,
        {
          id: 'r-' + Date.now(),
          time: formatTime(remHour, remMin, remAmpm),
          topics: [...remTopics],
          wordId: pinned ? pinned.id : '',
          wordLabel: pinned ? pinned.word : '',
          enabled: true
        }
      ]
      remWordId = ''
      remWheelOpen = false
      saveState()
      renderAll()
      openRemindersModal()
    }
  }

  content.querySelectorAll('[data-toggle-rem]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation()
      const r = state.reminders.find(x => x.id === btn.dataset.toggleRem)
      if (r) {
        r.enabled = !r.enabled
        btn.classList.toggle('on', r.enabled)
        saveState()
        renderAll()
      }
    }
  })

  if (isDesk) {
    content.querySelectorAll('[data-del-rem]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation()
        state.reminders = state.reminders.filter(r => r.id !== btn.dataset.delRem)
        saveState()
        renderAll()
        openRemindersModal()
        showToast('Reminder deleted')
      }
    })
  } else {
    content.querySelectorAll('[data-remwrap]').forEach(wrap => {
      attachReminderSwipe(wrap, wrap.dataset.remwrap)
    })
  }
}

