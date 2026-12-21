function openClassSyncSheet(classId) {
  const list = getTeacherClasses()
  const cls = list.find(c => c.id === classId)
  if (!cls) return
  const others = list.filter(c => c.id !== cls.id)
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  const renderSyncBody = () => {
    const linked = new Set(cls.syncedWith || [])
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="app-eyebrow">${ms('sync', 'ms-xs')} DIRECT BOOK SYNC</div>
          <div class="serif" style="font-size:22px;margin-top:2px">${escapeHtml(cls.name)}</div>
        </div>
        <button class="sheet-icon-btn confirm" id="closeSyncSheetBtn" aria-label="Done"><span class="ic">${ICONS.checkmark}</span></button>
      </div>
      <div class="app-pos" style="line-height:1.45">Select any classes to keep directly synced with <b>${escapeHtml(cls.name)}</b>. Adding or removing a book mirrors across linked classes automatically.</div>
      ${others.length ? `
        <div class="app-list">
          ${others.map(o => {
            const on = linked.has(o.id)
            return `
              <button class="app-item" data-toggle-link="${o.id}" style="text-align:left;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'}">
                <div>
                  <div class="w" style="font-size:16px">${escapeHtml(o.name)}</div>
                  <div class="s">${escapeHtml([o.period, o.room, o.subject].filter(Boolean).join(' · ') || 'Class')}</div>
                </div>
                <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
              </button>
            `
          }).join('')}
        </div>
      ` : `<div class="app-card" style="color:var(--mute)">Create another class first to link books between classes.</div>`}
    `
    content.querySelector('#closeSyncSheetBtn').onclick = () => { closeSheet(); renderAll() }
    content.querySelectorAll('[data-toggle-link]').forEach(btn => {
      btn.onclick = () => {
        toggleClassSyncLink(cls.id, btn.dataset.toggleLink)
        renderSyncBody()
        renderAll()
      }
    })
  }
  renderSyncBody()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function openAddClassWizard() {
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')
  const CLS_DRAFT_KEY = 'vocabulum_create_cls_draft_v1'
  const savedCls = (() => { try { return JSON.parse(localStorage.getItem(CLS_DRAFT_KEY) || '{}') || {} } catch { return {} } })()
  setOpenModalPersist('create-class')

  let step = Number.isInteger(savedCls.step) ? Math.max(0, Math.min(2, savedCls.step)) : 0
  const CLASS_COLORS = [
    { id: 'terracotta', label: 'Mesa Red', hex: '#b84a36' },
    { id: 'forest', label: 'Forest', hex: '#2f6b4f' },
    { id: 'amber', label: 'Gold', hex: '#9c6b1f' },
    { id: 'navy', label: 'Navy', hex: '#2a4c73' },
    { id: 'plum', label: 'Plum', hex: '#872b59' },
    { id: 'teal', label: 'Deep Teal', hex: '#1f6870' },
    { id: 'indigo', label: 'Indigo', hex: '#3c3f87' },
    { id: 'crimson', label: 'Crimson', hex: '#8f2430' },
    { id: 'espresso', label: 'Espresso', hex: '#5c4033' },
    { id: 'charcoal', label: 'Charcoal', hex: '#3a3d42' }
  ]
  const PRESET_SUBJS = TEACHER_SUBJECTS.slice(0, 7)
  const draft = {
    name: '', subject: PRESET_SUBJS[0] || 'English / ELA', isOther: false, customSubject: '', icon: '', iconQ: '', period: '', room: '', color: 'terracotta', linkedIds: [],
    ...(savedCls.draft && typeof savedCls.draft === 'object' ? savedCls.draft : {})
  }
  const saveClsDraft = () => {
    try { localStorage.setItem(CLS_DRAFT_KEY, JSON.stringify({ step, draft })) } catch {}
  }
  const existing = getTeacherClasses()

  const renderWiz = () => {
    saveClsDraft()
    const total = 3
    let panel = ''
    if (step === 0) {
      panel = `
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
          <div>
            <div class="serif" style="font-size:24px;line-height:1.15">Create a Classroom</div>
            <div class="app-pos" style="margin-top:2px">Give your class a name, banner color, and subject.</div>
          </div>
          ${state.districtPlan ? `
            <button type="button" class="chip-btn" id="wizGcImportBtn" style="padding:7px 12px">${ms('download', 'ms-xs')} Import from Google Classroom</button>
          ` : ''}
        </div>
        <div class="dk-modal-2col" style="margin-top:2px">
          <div class="dk-modal-col">
            <div>
              <div class="app-pos" style="margin-bottom:5px">CLASS NAME</div>
              <input class="app-input" id="wizClsName" placeholder="e.g. Honors ELA 11" value="${escapeHtml(draft.name)}" style="font-size:15px;padding:10px 13px">
            </div>
            <div>
              <div class="app-pos" style="margin-bottom:6px">BANNER &amp; ACCENT COLOR</div>
              <div class="cls-color-row">
                ${CLASS_COLORS.map(c => `
                  <button type="button" class="cls-color-swatch ${draft.color === c.id ? 'on' : ''}" data-wiz-color="${c.id}">
                    <span class="cls-color-dot" style="background:${c.hex}"></span>
                    <span>${c.label}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
          <div class="dk-modal-col">
            <div>
              <div class="app-pos" style="margin-bottom:6px">SUBJECT</div>
              <div class="interest-grid" style="grid-template-columns:repeat(2,1fr)">
                ${PRESET_SUBJS.map(s => `
                  <button type="button" class="interest-box ${!draft.isOther && draft.subject === s ? 'on' : ''}" data-wiz-subj="${escapeHtml(s)}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(s)}</button>
                `).join('')}
                <button type="button" class="interest-box ${draft.isOther ? 'on' : ''}" data-wiz-subj="__other__" style="padding:9px 8px;font-size:12.5px">Other</button>
              </div>
            </div>
            ${draft.isOther ? `
              <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
                <div class="name-row">
                  <input class="app-input" id="wizCustomSubj" placeholder="Subject name (e.g. Drama)" value="${escapeHtml(draft.customSubject)}">
                  <input class="app-input" id="wizIconQ" placeholder="Search icon (e.g. space, sports)" value="${escapeHtml(draft.iconQ)}">
                </div>
                <div class="cls-icon-pick-grid" id="wizIconGrid">
                  ${searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6).map(ic => `
                    <button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-wiz-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `
    } else if (step === 1) {
      panel = `
        <div class="serif" style="font-size:26px;line-height:1.15">When &amp; where does it meet?</div>
        <div class="app-pos">Optional details shown on your classroom banner for students.</div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <div>
            <div class="app-pos" style="margin-bottom:5px">PERIOD / SECTION</div>
            <input class="app-input" id="wizClsPer" placeholder="e.g. Period 3" value="${escapeHtml(draft.period)}">
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:5px">ROOM NUMBER</div>
            <input class="app-input" id="wizClsRoom" placeholder="e.g. Room 204" value="${escapeHtml(draft.room || state.profile.room || '')}">
          </div>
        </div>
      `
    } else {
      panel = `
        <div class="serif" style="font-size:26px;line-height:1.15">Sync books with another class?</div>
        ${state.districtPlan ? `
          <div class="app-pos">Select any existing classes to directly share books &amp; assignments with <b>${escapeHtml(draft.name || 'this class')}</b>.</div>
          ${existing.length ? `
            <div class="app-list" style="max-height:220px;overflow-y:auto">
              ${existing.map(c => {
                const on = draft.linkedIds.includes(c.id)
                return `
                  <button class="app-item" data-wiz-link="${c.id}" style="text-align:left;border:${on ? '1.5px solid var(--red)' : '1px solid var(--line)'}">
                    <div>
                      <div class="w" style="font-size:15.5px">${escapeHtml(c.name)}</div>
                      <div class="s">${escapeHtml([c.period, c.room, c.subject].filter(Boolean).join(' · ') || 'Class')}</div>
                    </div>
                    <span class="gen-word-chk ${on ? 'on' : ''}">${on ? ms('check', 'ms-xs') : ''}</span>
                  </button>
                `
              }).join('')}
            </div>
          ` : `<div class="app-pos">You can link classes anytime once you have more than one class.</div>`}
        ` : `
          <div class="app-pos">You're all set to create <b>${escapeHtml(draft.name || 'your class')}</b>.</div>
        `}
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--paper-2);cursor:pointer;margin-top:4px">
          <input type="checkbox" id="wizCreateGcChk" ${draft.createInGc ? 'checked' : ''} style="flex:none">
          <span>Also create this class in Google Classroom</span>
        </label>
      `
    }

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="display:flex;gap:6px;align-items:center">
          ${Array.from({ length: total }, (_, i) => `<span class="onboard-dot ${i === step ? 'on' : ''}" style="width:${i === step ? '20px' : '7px'}"></span>`).join('')}
        </div>
        <button class="sheet-icon-btn" id="wizCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;padding:4px 0;overflow-y:auto;max-height:calc(82vh - 135px)">${panel}</div>
      <div class="app-btns" style="margin-top:4px">
        <button class="app-btn" id="wizBackBtn" style="${step === 0 ? 'visibility:hidden' : ''}">Back</button>
        <button class="app-btn p" id="wizNextBtn">${step === 2 ? 'Create Class' : (step === 1 && !draft.period && !draft.room ? 'Skip →' : 'Next →')}</button>
      </div>
    `

    content.querySelector('#wizCloseBtn').onclick = closeSheet
    const wizGcBtn = content.querySelector('#wizGcImportBtn')
    if (wizGcBtn) wizGcBtn.onclick = () => { closeSheet(); openGoogleClassroomImportModal() }
    const nInp = content.querySelector('#wizClsName')
    if (nInp) {
      nInp.focus()
      nInp.oninput = e => { draft.name = e.target.value; saveClsDraft() }
      nInp.onkeydown = e => { if (e.key === 'Enter') content.querySelector('#wizNextBtn').click() }
    }
    content.querySelectorAll('[data-wiz-subj]').forEach(b => {
      b.onclick = () => {
        if (b.dataset.wizSubj === '__other__') {
          draft.isOther = true
          if (!draft.icon) draft.icon = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 1)[0]?.id || 'school'
        } else {
          draft.isOther = false
          draft.subject = b.dataset.wizSubj
          draft.icon = ''
        }
        renderWiz()
      }
    })
    const wCs = content.querySelector('#wizCustomSubj')
    if (wCs) wCs.oninput = e => { draft.customSubject = e.target.value; saveClsDraft() }
    const wIq = content.querySelector('#wizIconQ')
    if (wIq) wIq.oninput = e => {
      draft.iconQ = e.target.value; saveClsDraft()
      const grid = content.querySelector('#wizIconGrid')
      if (grid) {
        const hits = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6)
        grid.innerHTML = hits.map(ic => `<button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-wiz-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>`).join('')
        grid.querySelectorAll('[data-wiz-icon]').forEach(ib => {
          ib.onclick = () => { draft.icon = ib.dataset.wizIcon; saveClsDraft(); grid.querySelectorAll('[data-wiz-icon]').forEach(x => x.classList.toggle('on', x.dataset.wizIcon === draft.icon)) }
        })
      }
    }
    content.querySelectorAll('[data-wiz-icon]').forEach(ib => {
      ib.onclick = () => {
        draft.icon = ib.dataset.wizIcon
        saveClsDraft()
        content.querySelectorAll('[data-wiz-icon]').forEach(x => x.classList.toggle('on', x.dataset.wizIcon === draft.icon))
      }
    })
    content.querySelectorAll('[data-wiz-color]').forEach(b => {
      b.onclick = () => { draft.color = b.dataset.wizColor; renderWiz() }
    })
    const pInp = content.querySelector('#wizClsPer')
    if (pInp) pInp.oninput = e => { draft.period = e.target.value; saveClsDraft() }
    const rInp = content.querySelector('#wizClsRoom')
    if (rInp) rInp.oninput = e => { draft.room = e.target.value; saveClsDraft() }
    content.querySelectorAll('[data-wiz-link]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.wizLink
        draft.linkedIds = draft.linkedIds.includes(id) ? draft.linkedIds.filter(x => x !== id) : [...draft.linkedIds, id]
        renderWiz()
      }
    })
    const wizGcChk = content.querySelector('#wizCreateGcChk')
    if (wizGcChk) wizGcChk.onchange = e => { draft.createInGc = Boolean(e.target.checked); saveClsDraft() }
    content.querySelector('#wizBackBtn').onclick = () => { if (step > 0) { step--; renderWiz() } }
    content.querySelector('#wizNextBtn').onclick = async () => {
      if (step === 0) {
        if (!draft.name.trim()) { showToast('Enter a class name first'); return }
        step = 1; renderWiz(); return
      }
      if (step === 1) { step = 2; renderWiz(); return }
      const newId = 'cls-' + Date.now()
      const newCls = {
        id: newId,
        name: draft.name.trim(),
        period: draft.period.trim(),
        room: (draft.room || state.profile.room || '').trim(),
        subject: draft.isOther ? (draft.customSubject.trim() || 'Other') : draft.subject,
        icon: draft.isOther ? (draft.icon || '') : '',
        color: draft.color || 'terracotta',
        teacherName: getDisplayName(),
        joinCode: DB?.makeJoinCode() || 'CLS101',
        units: [{ id: 'unit-general', name: 'General', active: true }],
        syncedWith: state.districtPlan ? [...draft.linkedIds] : []
      }
      let gcToastMsg = ''
      if (draft.createInGc && GC?.createCourse) {
        const token = DB?.getGoogleToken?.()
        if (!token) {
          saveClsDraft()
          showToast('Connecting Google Classroom to create course...')
          DB?.connectGoogleClassroom?.()
          return
        }
        const nextBtn = content.querySelector('#wizNextBtn')
        if (nextBtn) { nextBtn.disabled = true; nextBtn.textContent = 'Creating in Classroom...' }
        const gcRes = await GC.createCourse(token, {
          name: newCls.name,
          section: newCls.period,
          room: newCls.room,
          descriptionHeading: newCls.subject
        })
        if (gcRes?.needsAuth) {
          DB?.clearGoogleToken?.()
          saveClsDraft()
          showToast('Re-authorize Google Classroom to create courses...')
          DB?.connectGoogleClassroom?.()
          return
        }
        if (gcRes?.ok && gcRes.course?.id) {
          newCls.gcCourseId = gcRes.course.id
          newCls.gcLink = gcRes.course.alternateLink || ''
          if (gcRes.course.enrollmentCode) newCls.joinCode = gcRes.course.enrollmentCode.toUpperCase()
          newCls.gcSyncedAt = Date.now()
          gcToastMsg = `Created ${newCls.name} in Vocabulum & Google Classroom`
        } else if (gcRes?.error) {
          gcToastMsg = `Created locally (Google Classroom: ${gcRes.error})`
        }
      }
      const nextList = [...getTeacherClasses(), newCls]
      if (state.districtPlan && draft.linkedIds.length) {
        for (const c of nextList) {
          if (draft.linkedIds.includes(c.id)) {
            c.syncedWith = [...new Set([...(c.syncedWith || []), newId])]
          }
        }
      }
      state.teacherClasses = nextList
      try { localStorage.removeItem(CLS_DRAFT_KEY) } catch {}
      saveState()
      syncPublishedTeacherClasses([newCls])
      closeSheet()
      renderAll()
      showToast(gcToastMsg || `Created ${newCls.name}`)
    }
  }

  renderWiz()
  sheet.style.transform = ''
  bd.classList.add('open')
}

function openEditClassModal(classId) {
  const cls = getTeacherClasses().find(c => c.id === classId)
  if (!cls) return
  const bd = document.getElementById('sheetBackdrop')
  const sheet = document.getElementById('sheet')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'fullscreen', 'fixed-scroll', 'lock-scroll')
  bd.classList.remove('fullscreen-mode')

  const CLASS_COLORS = [
    { id: 'terracotta', label: 'Mesa Red', hex: '#b84a36' },
    { id: 'forest', label: 'Forest', hex: '#2f6b4f' },
    { id: 'amber', label: 'Gold', hex: '#9c6b1f' },
    { id: 'navy', label: 'Navy', hex: '#2a4c73' },
    { id: 'plum', label: 'Plum', hex: '#872b59' },
    { id: 'teal', label: 'Deep Teal', hex: '#1f6870' },
    { id: 'indigo', label: 'Indigo', hex: '#3c3f87' },
    { id: 'crimson', label: 'Crimson', hex: '#8f2430' },
    { id: 'espresso', label: 'Espresso', hex: '#5c4033' },
    { id: 'charcoal', label: 'Charcoal', hex: '#3a3d42' }
  ]
  const PRESET_SUBJS = TEACHER_SUBJECTS.slice(0, 7)
  const initIsOther = Boolean(cls.icon || (cls.subject && !PRESET_SUBJS.includes(cls.subject)))
  const draft = {
    name: cls.name || '',
    subject: initIsOther ? 'Other' : (cls.subject || 'English / ELA'),
    isOther: initIsOther,
    customSubject: initIsOther ? (cls.subject || '') : '',
    icon: cls.icon || '',
    iconQ: '',
    period: cls.period || '',
    room: cls.room || '',
    color: cls.color || 'terracotta',
    highlightWordsInQuotes: cls.highlightWordsInQuotes !== false
  }

  let gcPickOpen = false
  let gcPickLoading = false
  let gcPickCourses = []

  const renderEdit = () => {
    const liveRef = getTeacherClasses().find(c => c.id === classId) || cls
    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="app-eyebrow">Edit Classroom</div>
          <div class="serif" style="font-size:24px;line-height:1.15">${escapeHtml(cls.name)}</div>
        </div>
        <button class="sheet-icon-btn" id="ecCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div class="dk-modal-2col">
        <div class="dk-modal-col">
          <div>
            <div class="app-pos" style="margin-bottom:5px">CLASS NAME</div>
            <input class="app-input" id="ecNameInp" value="${escapeHtml(draft.name)}" placeholder="Class name">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div>
              <div class="app-pos" style="margin-bottom:5px">PERIOD / SECTION</div>
              <input class="app-input" id="ecPerInp" value="${escapeHtml(draft.period)}" placeholder="e.g. Period 3">
            </div>
            <div>
              <div class="app-pos" style="margin-bottom:5px">ROOM</div>
              <input class="app-input" id="ecRoomInp" value="${escapeHtml(draft.room)}" placeholder="e.g. Room 204">
            </div>
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:6px">BANNER &amp; ACCENT COLOR</div>
            <div class="cls-color-row">
              ${CLASS_COLORS.map(c => `
                <button type="button" class="cls-color-swatch ${draft.color === c.id ? 'on' : ''}" data-ec-color="${c.id}">
                  <span class="cls-color-dot" style="background:${c.hex}"></span>
                  <span>${c.label}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="dk-modal-col">
          <div>
            <div class="app-pos" style="margin-bottom:6px">SUBJECT</div>
            <div class="interest-grid" style="grid-template-columns:repeat(2,1fr)">
              ${PRESET_SUBJS.map(s => `
                <button type="button" class="interest-box ${!draft.isOther && draft.subject === s ? 'on' : ''}" data-ec-subj="${escapeHtml(s)}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(s)}</button>
              `).join('')}
              <button type="button" class="interest-box ${draft.isOther ? 'on' : ''}" data-ec-subj="__other__" style="padding:9px 8px;font-size:12.5px">Other</button>
            </div>
          </div>
          ${draft.isOther ? `
            <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
              <div class="name-row">
                <input class="app-input" id="ecCustomSubj" placeholder="Subject name (e.g. Drama)" value="${escapeHtml(draft.customSubject)}">
                <input class="app-input" id="ecIconQ" placeholder="Search icon (e.g. theater, music)" value="${escapeHtml(draft.iconQ)}">
              </div>
              <div class="cls-icon-pick-grid" id="ecIconGrid">
                ${searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6).map(ic => `
                  <button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-ec-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
            <div>
              <div style="font-weight:600;font-size:13px">Highlight Word in Examples</div>
              <div class="app-pos" style="font-size:11.5px">Highlight vocabulary words inside quotes &amp; examples</div>
            </div>
            <button type="button" class="sq-toggle ${draft.highlightWordsInQuotes ? 'on' : ''}" id="ecHlToggle" aria-label="Toggle word highlight in examples"></button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--inset)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <div style="font-weight:600;font-size:13px">Google Classroom</div>
              ${liveRef.gcCourseId ? `<span class="app-pill" style="font-size:10.5px;color:var(--green)">Linked</span>` : `<span class="app-pos" style="font-size:11.5px">Not linked</span>`}
            </div>
            ${liveRef.gcCourseId ? `
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="chip-btn" id="ecGcSyncNowBtn">${ms('sync', 'ms-xs')} Sync Roster</button>
                <span class="app-pos" style="font-size:11.5px;align-self:center">Saving updates course details in Classroom</span>
              </div>
            ` : `
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="chip-btn" id="ecGcLinkExistBtn">${ms('link', 'ms-xs')} Sync with Existing Class</button>
                <button type="button" class="chip-btn on" id="ecGcCreateNewBtn">${ms('add', 'ms-xs')} Create in Classroom</button>
              </div>
              ${gcPickOpen ? `
                <div style="display:flex;flex-direction:column;gap:6px;max-height:140px;overflow-y:auto;padding-top:4px;border-top:1px solid var(--line)">
                  ${gcPickLoading ? `<div class="app-pos" style="font-size:12px">Loading Google Classroom courses...</div>`
                    : gcPickCourses.length ? gcPickCourses.map(c => `
                      <button type="button" class="app-item" data-ec-bindgc="${escapeHtml(c.id)}" style="text-align:left;padding:7px 10px">
                        <div style="min-width:0">
                          <div class="w" style="font-size:13.5px">${escapeHtml(c.name)}</div>
                          <div class="s" style="font-size:11px">${escapeHtml([c.section, c.room].filter(Boolean).join(' · ') || 'Active')}</div>
                        </div>
                        <span class="chip-btn" style="flex:none">Link</span>
                      </button>
                    `).join('') : `<div class="app-pos" style="font-size:12px">No active Google Classroom courses found.</div>`}
                </div>
              ` : ''}
            `}
          </div>
          <div class="app-btns" style="margin-top:auto">
            <button type="button" class="app-btn" id="ecCancelBtn">Cancel</button>
            <button type="button" class="app-btn p" id="ecSaveBtn">${ms('check', 'ms-sm')} Save</button>
          </div>
        </div>
      </div>
    `
    content.querySelector('#ecCloseBtn').onclick = closeSheet
    content.querySelector('#ecCancelBtn').onclick = closeSheet
    const nInp = content.querySelector('#ecNameInp')
    if (nInp) nInp.oninput = e => { draft.name = e.target.value }
    const pInp = content.querySelector('#ecPerInp')
    if (pInp) pInp.oninput = e => { draft.period = e.target.value }
    const rInp = content.querySelector('#ecRoomInp')
    if (rInp) rInp.oninput = e => { draft.room = e.target.value }
    content.querySelectorAll('[data-ec-color]').forEach(b => {
      b.onclick = () => { draft.color = b.dataset.ecColor; renderEdit() }
    })
    content.querySelectorAll('[data-ec-subj]').forEach(b => {
      b.onclick = () => {
        if (b.dataset.ecSubj === '__other__') {
          draft.isOther = true
          if (!draft.icon) draft.icon = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 1)[0]?.id || 'school'
        } else {
          draft.isOther = false
          draft.subject = b.dataset.ecSubj
          draft.icon = ''
        }
        renderEdit()
      }
    })
    const ecCs = content.querySelector('#ecCustomSubj')
    if (ecCs) ecCs.oninput = e => { draft.customSubject = e.target.value }
    const ecIq = content.querySelector('#ecIconQ')
    if (ecIq) ecIq.oninput = e => {
      draft.iconQ = e.target.value
      const grid = content.querySelector('#ecIconGrid')
      if (grid) {
        const hits = searchClassIcons(draft.iconQ || draft.customSubject || draft.name, 6)
        grid.innerHTML = hits.map(ic => `<button type="button" class="cls-icon-pick-btn ${draft.icon === ic.id ? 'on' : ''}" data-ec-icon="${ic.id}" title="${escapeHtml(ic.label)}">${ms(ic.id, 'ms-sm')}</button>`).join('')
        grid.querySelectorAll('[data-ec-icon]').forEach(ib => {
          ib.onclick = () => { draft.icon = ib.dataset.ecIcon; grid.querySelectorAll('[data-ec-icon]').forEach(x => x.classList.toggle('on', x.dataset.ecIcon === draft.icon)) }
        })
      }
    }
    content.querySelectorAll('[data-ec-icon]').forEach(ib => {
      ib.onclick = () => {
        draft.icon = ib.dataset.ecIcon
        content.querySelectorAll('[data-ec-icon]').forEach(x => x.classList.toggle('on', x.dataset.ecIcon === draft.icon))
      }
    })
    const hlTog = content.querySelector('#ecHlToggle')
    if (hlTog) hlTog.onclick = () => { draft.highlightWordsInQuotes = !draft.highlightWordsInQuotes; renderEdit() }
    const ecGcSyncNow = content.querySelector('#ecGcSyncNowBtn')
    if (ecGcSyncNow) ecGcSyncNow.onclick = () => resyncGoogleClassroomRoster(classId)
    const ecGcLinkExist = content.querySelector('#ecGcLinkExistBtn')
    if (ecGcLinkExist) ecGcLinkExist.onclick = async () => {
      const token = await ensureGcToken()
      if (!token) return
      gcPickOpen = true; gcPickLoading = true; renderEdit()
      const res = await GC.fetchTeacherCourses(token)
      gcPickLoading = false
      if (res?.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      gcPickCourses = res?.ok ? (res.courses || []) : []
      renderEdit()
    }
    content.querySelectorAll('[data-ec-bindgc]').forEach(b => {
      b.onclick = async () => {
        const cid = b.dataset.ecBindgc
        const picked = gcPickCourses.find(x => x.id === cid)
        const liveCls = getTeacherClasses().find(c => c.id === classId) || cls
        if (!picked || !liveCls) return
        liveCls.gcCourseId = picked.id
        liveCls.gcLink = picked.alternateLink || ''
        if (picked.enrollmentCode) liveCls.joinCode = picked.enrollmentCode.toUpperCase()
        liveCls.gcSyncedAt = Date.now()
        saveState()
        syncPublishedTeacherClasses([liveCls])
        gcPickOpen = false
        renderEdit()
        showToast(`Linked to "${picked.name}"`)
        resyncGoogleClassroomRoster(classId)
      }
    })
    const ecGcCreateNew = content.querySelector('#ecGcCreateNewBtn')
    if (ecGcCreateNew) ecGcCreateNew.onclick = async () => {
      const token = await ensureGcToken()
      if (!token) return
      const liveCls = getTeacherClasses().find(c => c.id === classId) || cls
      ecGcCreateNew.disabled = true; ecGcCreateNew.textContent = 'Creating...'
      const res = await GC.createCourse(token, {
        name: (content.querySelector('#ecNameInp')?.value ?? draft.name).trim() || liveCls.name,
        section: (content.querySelector('#ecPerInp')?.value ?? draft.period).trim(),
        room: (content.querySelector('#ecRoomInp')?.value ?? draft.room).trim(),
        descriptionHeading: draft.isOther ? (draft.customSubject || 'Other') : draft.subject
      })
      if (res?.needsAuth) { DB.clearGoogleToken?.(); DB.connectGoogleClassroom(); return }
      if (!res?.ok) { ecGcCreateNew.disabled = false; ecGcCreateNew.textContent = 'Create in Classroom'; return showToast(res?.error || 'Failed to create course') }
      liveCls.gcCourseId = res.course.id
      liveCls.gcLink = res.course.alternateLink || ''
      if (res.course.enrollmentCode) liveCls.joinCode = res.course.enrollmentCode.toUpperCase()
      liveCls.gcSyncedAt = Date.now()
      saveState()
      syncPublishedTeacherClasses([liveCls])
      renderEdit()
      showToast(`Created "${liveCls.name}" in Google Classroom`)
    }
    content.querySelector('#ecSaveBtn').onclick = async () => {
      const liveName = (content.querySelector('#ecNameInp')?.value ?? draft.name).trim()
      const livePeriod = (content.querySelector('#ecPerInp')?.value ?? draft.period).trim()
      const liveRoom = (content.querySelector('#ecRoomInp')?.value ?? draft.room).trim()
      const liveCustomSubj = (content.querySelector('#ecCustomSubj')?.value ?? draft.customSubject).trim()
      if (!liveName) { showToast('Class name cannot be empty'); return }
      const liveCls = getTeacherClasses().find(c => c.id === classId) || cls
      const oldName = liveCls.name
      liveCls.name = liveName
      liveCls.period = livePeriod
      liveCls.room = liveRoom
      liveCls.subject = draft.isOther ? (liveCustomSubj || 'Other') : draft.subject
      liveCls.icon = draft.isOther ? (draft.icon || '') : ''
      liveCls.color = draft.color || 'terracotta'
      liveCls.highlightWordsInQuotes = draft.highlightWordsInQuotes
      for (const b of getAssignedBooks()) {
        if (b.classId === liveCls.id) {
          b.highlightWordsInQuotes = liveCls.highlightWordsInQuotes
          b.classIcon = liveCls.icon || ''
        }
      }
      if (oldName !== liveCls.name) {
        for (const b of getAssignedBooks()) {
          if (b.classId === liveCls.id) b.subject = liveCls.name
        }
      }
      if (liveCls.gcCourseId && GC?.updateCourse) {
        const gcTok = DB?.getGoogleToken?.()
        if (gcTok) {
          await GC.updateCourse(gcTok, liveCls.gcCourseId, {
            name: liveCls.name,
            section: liveCls.period,
            room: liveCls.room,
            descriptionHeading: liveCls.subject
          }).catch(() => {})
        }
      }
      saveState()
      if (DB?.getUser?.()) DB.pushUserState?.(state)
      syncPublishedTeacherClasses([liveCls])
      closeSheet()
      renderAll()
      showToast(`Saved ${liveCls.name}`)
    }
  }

  renderEdit()
  sheet.style.transform = ''
  bd.classList.add('open')
}

