/* ---------- Modal Backdrops & Global Clicks ---------- */
document.getElementById('sheetBackdrop').onclick = e => {
  if (e.target.id === 'sheetBackdrop') closeSheet()
}
document.getElementById('avatarFileInput').onchange = e => {
  handleAvatarFile(e.target.files?.[0])
}

const CLASS_ICON_CATALOG = [
  // Humanities, Reading, Writing & Social Studies
  { id: 'auto_stories', label: 'Books & Reading', tags: 'english ela reading literature novel book story library fiction' },
  { id: 'history_edu', label: 'Literature & Quill', tags: 'ap honors rhetoric classic literature poetry writing quill humanities' },
  { id: 'edit_note', label: 'Writing & Composition', tags: 'writing essay composition creative notes grammar journal' },
  { id: 'local_library', label: 'Library & Research', tags: 'library research study reading reference literacy' },
  { id: 'account_balance', label: 'History & Civics', tags: 'history social studies civics government politics constitution museum' },
  { id: 'public', label: 'World & Geography', tags: 'geography global world earth culture international map travel' },
  { id: 'explore', label: 'Exploration & Maps', tags: 'geography compass navigation adventure map orienteering' },
  { id: 'gavel', label: 'Law & Debate', tags: 'law legal debate mock trial forensics court justice argument' },
  { id: 'balance', label: 'Ethics & Philosophy', tags: 'ethics philosophy justice law civics morality logic' },
  { id: 'psychology', label: 'Psychology & Mind', tags: 'psychology philosophy sociology mind brain behavior cognitive' },
  { id: 'groups', label: 'Sociology & Leadership', tags: 'sociology leadership student council club community teamwork' },
  { id: 'campaign', label: 'Speech & Communications', tags: 'speech public speaking communications debate rhetoric broadcast' },
  { id: 'newspaper', label: 'Journalism & Press', tags: 'journalism newspaper press yearbook media reporting writing' },
  { id: 'translate', label: 'World Languages', tags: 'spanish french german latin chinese japanese korean italian arabic esl ell language foreign' },
  { id: 'sign_language', label: 'Sign Language (ASL)', tags: 'asl sign language deaf communication interpreter' },
  { id: 'church', label: 'Religion & Theology', tags: 'religion theology world religions faith ethics humanities' },
  { id: 'castle', label: 'Medieval & Ancient History', tags: 'ancient medieval history mythology archaeology classics' },
  // STEM, Math & Sciences
  { id: 'calculate', label: 'Mathematics', tags: 'math algebra calculus geometry trigonometry precalc numbers' },
  { id: 'functions', label: 'Calculus & Algebra', tags: 'calculus algebra functions equations math stem' },
  { id: 'bar_chart', label: 'Statistics & Data', tags: 'statistics data analytics probability graphs math research' },
  { id: 'science', label: 'Chemistry & Lab', tags: 'chemistry science lab beaker experiment chemical stem' },
  { id: 'biotech', label: 'Biology & Microscope', tags: 'biology anatomy microscope genetics microbiology life science' },
  { id: 'bolt', label: 'Physics & Energy', tags: 'physics energy electricity magnetism mechanics quantum stem' },
  { id: 'rocket_launch', label: 'Astronomy & Space', tags: 'astronomy space astrophysics aerospace rocket planet stars cosmos' },
  { id: 'eco', label: 'Environmental Science', tags: 'environment ecology botany plant nature sustainability earth green' },
  { id: 'terrain', label: 'Geology & Earth Science', tags: 'geology earth science mountains rocks volcano geography' },
  { id: 'water_drop', label: 'Oceanography & Marine', tags: 'ocean marine biology water hydrology climate sea' },
  { id: 'cloud', label: 'Meteorology & Weather', tags: 'weather meteorology climate atmosphere clouds earth' },
  { id: 'pets', label: 'Zoology & Vet Science', tags: 'animal zoology veterinary wildlife biology pets agriculture' },
  { id: 'agriculture', label: 'Agriculture & FFA', tags: 'agriculture farming ffa horticulture tractor crops gardening' },
  { id: 'yard', label: 'Botany & Gardening', tags: 'garden botany plants flowers horticulture biology nature' },
  { id: 'code', label: 'Computer Science', tags: 'coding programming computer software web python java javascript cs tech' },
  { id: 'terminal', label: 'Systems & Scripting', tags: 'terminal linux command coding computer science cybersecurity' },
  { id: 'security', label: 'Cybersecurity', tags: 'cybersecurity security networking privacy defense tech computer' },
  { id: 'smart_toy', label: 'Robotics & AI', tags: 'robotics robot ai machine learning automation engineering stem' },
  { id: 'memory', label: 'Electronics & Hardware', tags: 'electronics circuits hardware microchip computer engineering' },
  { id: 'precision_manufacturing', label: 'Mechanical Engineering', tags: 'engineering mechanical manufacturing cad robotics stem' },
  { id: 'architecture', label: 'Architecture & Drafting', tags: 'architecture drafting cad design blueprint geometry building' },
  { id: 'flight', label: 'Aviation & Aerospace', tags: 'aviation flight pilot aerospace plane drones engineering' },
  // Arts, Music & Media
  { id: 'palette', label: 'Visual Art & Painting', tags: 'art painting drawing studio illustration fine arts color' },
  { id: 'brush', label: 'Drawing & Design', tags: 'drawing sketching graphic design art calligraphy crafts' },
  { id: 'music_note', label: 'Music & Choir', tags: 'music band choir orchestra singing theory concert' },
  { id: 'piano', label: 'Piano & Keyboard', tags: 'piano keyboard music composition theory instrument' },
  { id: 'headphones', label: 'Audio & Production', tags: 'audio podcast music production sound engineering dj radio' },
  { id: 'mic', label: 'Podcasting & Vocals', tags: 'podcast choir singing microphone broadcast speech radio' },
  { id: 'theater_comedy', label: 'Drama & Theater', tags: 'drama theater acting stage play improv comedy musical' },
  { id: 'movie', label: 'Film & Cinema', tags: 'film cinema video directing editing media production' },
  { id: 'photo_camera', label: 'Photography & Yearbook', tags: 'photography camera photo yearbook visual media journalism' },
  { id: 'checkroom', label: 'Fashion & Textiles', tags: 'fashion sewing textiles design clothing apparel home ec' },
  // Business, Career, Trades & Health
  { id: 'trending_up', label: 'Economics & Finance', tags: 'economics finance investing stocks accounting wealth business' },
  { id: 'account_balance_wallet', label: 'Personal Finance', tags: 'personal finance budgeting money banking literacy economics' },
  { id: 'storefront', label: 'Business & Marketing', tags: 'business marketing entrepreneurship commerce retail deca fbla' },
  { id: 'medical_services', label: 'Health & Medicine', tags: 'health medicine nursing first aid anatomy wellness hosa' },
  { id: 'favorite', label: 'Wellness & Counseling', tags: 'wellness mental health counseling care life skills' },
  { id: 'restaurant', label: 'Culinary & Cooking', tags: 'culinary cooking food baking chef nutrition hospitality home ec' },
  { id: 'bakery_dining', label: 'Baking & Pastry', tags: 'baking pastry culinary cooking food' },
  { id: 'construction', label: 'Woodshop & Trades', tags: 'woodshop shop carpentry construction trades tools welding' },
  { id: 'directions_car', label: 'Automotive & Driver Ed', tags: 'auto automotive mechanic car driver ed driving engine' },
  { id: 'child_care', label: 'Early Childhood Ed', tags: 'childcare child development teaching education parenting family' },
  // Athletics, Sports, Games & Clubs
  { id: 'fitness_center', label: 'PE & Weightlifting', tags: 'pe gym fitness weightlifting strength athletics workout' },
  { id: 'sports_soccer', label: 'Soccer', tags: 'soccer football sports athletics pe club' },
  { id: 'sports_basketball', label: 'Basketball', tags: 'basketball sports athletics pe gym' },
  { id: 'sports_football', label: 'Football', tags: 'football sports athletics pe' },
  { id: 'sports_baseball', label: 'Baseball & Softball', tags: 'baseball softball sports athletics pe' },
  { id: 'sports_tennis', label: 'Tennis & Racket Sports', tags: 'tennis badminton pickleball sports athletics' },
  { id: 'sports_volleyball', label: 'Volleyball', tags: 'volleyball sports athletics pe' },
  { id: 'pool', label: 'Swimming & Aquatics', tags: 'swimming swim pool water polo diving sports' },
  { id: 'directions_run', label: 'Track & Cross Country', tags: 'track running cross country marathon sports pe' },
  { id: 'self_improvement', label: 'Yoga & Mindfulness', tags: 'yoga mindfulness meditation stretching wellness health' },
  { id: 'sports_esports', label: 'Esports & Game Design', tags: 'esports gaming video games game design club coding' },
  { id: 'extension', label: 'Chess, Logic & Puzzles', tags: 'chess logic puzzle board games strategy critical thinking' },
  { id: 'hiking', label: 'Outdoors & Hiking', tags: 'hiking outdoors camping scouts nature adventure' },
  { id: 'volunteer_activism', label: 'Service & Volunteering', tags: 'volunteer service key club nhs charity community leadership' },
  { id: 'emoji_events', label: 'Honors & Competitions', tags: 'honors quiz bowl academic decathlon olympiad awards nhs' },
  { id: 'school', label: 'General Classroom', tags: 'school class homeroom advisory seminar study' },
  { id: 'menu_book', label: 'Study Hall & Course', tags: 'study hall textbook reading course seminar' }
]

function searchClassIcons(query = '', limit = 6) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return CLASS_ICON_CATALOG.slice(0, limit)
  const toks = q.split(/[\s,/&-]+/).filter(Boolean)
  const scored = CLASS_ICON_CATALOG.map((item, idx) => {
    const tagWords = item.tags.split(/\s+/)
    const hay = `${item.id.replace(/_/g, ' ')} ${item.label.toLowerCase()} ${item.tags}`
    let score = 0
    if (item.label.toLowerCase() === q || tagWords.includes(q)) score += 50
    else if (hay.includes(q)) score += 32
    for (const t of toks) {
      if (tagWords.includes(t)) score += 24
      else if (tagWords.some(w => w.startsWith(t))) score += 16
      else if (hay.includes(t)) score += 12
      else if (t.length >= 3 && tagWords.some(w => w.startsWith(t.slice(0, 3)) || t.startsWith(w.slice(0, 3)))) score += 5
    }
    return { item, score, idx }
  })
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx)
  return scored.slice(0, limit).map(s => s.item)
}

function getSubjectIcon(subject = '', customIcon = '') {
  if (customIcon && String(customIcon).trim()) return String(customIcon).trim()
  const s = String(subject || '').toLowerCase()
  if (/ap |honors|rhetoric|literature/.test(s)) return 'history_edu'
  if (/writing|composition|journalism|essay/.test(s)) return 'edit_note'
  if (/english|ela|reading|lang/.test(s)) return 'auto_stories'
  if (/history|social|civics|gov/.test(s)) return 'account_balance'
  if (/bio|anatomy|life/.test(s)) return 'biotech'
  if (/chem|science|lab/.test(s)) return 'science'
  if (/phys|engineer/.test(s)) return 'bolt'
  if (/math|alg|calc|geom|stat/.test(s)) return 'calculate'
  if (/span|fren|latin|german|world lang|esl|ell/.test(s)) return 'translate'
  if (/comp|code|tech|cs/.test(s)) return 'code'
  if (/art|music|drama|theater/.test(s)) return 'palette'
  if (/psych|socio|phil/.test(s)) return 'psychology'
  if (/econ|bus|fin/.test(s)) return 'trending_up'
  return 'menu_book'
}

async function addCoTeacherToClass(clsId, rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase()
  if (!email || !email.includes('@')) { showToast('Enter a valid co-teacher email'); return false }
  const tClasses = getTeacherClasses()
  const cls = tClasses.find(c => c.id === clsId)
  if (!cls) return false
  if (cls.isCoTeacher) { showToast('Only the primary teacher can add co-teachers'); return false }
  if (!Array.isArray(cls.coTeachers)) cls.coTeachers = []
  if (cls.coTeachers.some(ct => String(ct.email || '').toLowerCase() === email)) {
    showToast('Already a co-teacher')
    return false
  }
  cls.coTeachers.push({ email, addedAt: Date.now() })
  saveState()
  const books = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
  const customWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
  const sharedSets = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
  await DB?.publishTeacherClass?.(cls, books, customWords, state.profile.school || '', sharedSets)
  renderAll()
  showToast(`Added ${email} as co-teacher`)
  return true
}

async function removeCoTeacherFromClass(clsId, rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase()
  const tClasses = getTeacherClasses()
  const cls = tClasses.find(c => c.id === clsId)
  if (!cls || cls.isCoTeacher) return false
  cls.coTeachers = (cls.coTeachers || []).filter(ct => String(ct.email || '').toLowerCase() !== email)
  saveState()
  const books = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
  const customWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
  const sharedSets = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
  await DB?.publishTeacherClass?.(cls, books, customWords, state.profile.school || '', sharedSets)
  renderAll()
  showToast(`Removed co-teacher ${email}`)
  return true
}

async function syncCoTaughtClasses() {
  const user = DB?.getUser?.()
  if (!user?.email || !DB?.fetchCoTaughtClasses) return
  const rows = await DB.fetchCoTaughtClasses(user.email)
  if (!Array.isArray(state.teacherClasses)) state.teacherClasses = []
  const remoteIds = new Set(rows.map(r => r.id))
  // Remove stale co-taught classes if removed by owner
  state.teacherClasses = state.teacherClasses.filter(c => !c.isCoTeacher || remoteIds.has(c.remoteId || c.id))
  for (const r of rows) {
    const existing = state.teacherClasses.find(c => (c.remoteId || c.id) === r.id)
    if (existing) {
      existing.name = r.name || existing.name
      existing.subject = r.subject || existing.subject || ''
      existing.color = r.color || existing.color || 'terracotta'
      existing.joinCode = r.join_code || existing.joinCode
      existing.joinLocked = Boolean(r.join_locked)
      existing.coTeachers = Array.isArray(r.co_teachers_json) ? r.co_teachers_json : []
      existing.roster = Array.isArray(r.roster_json) ? r.roster_json : existing.roster
      existing.units = Array.isArray(r.units_json) ? r.units_json : existing.units
    } else {
      state.teacherClasses.push({
        id: r.id,
        remoteId: r.id,
        name: r.name,
        subject: r.subject || '',
        color: r.color || 'terracotta',
        joinCode: r.join_code,
        joinLocked: Boolean(r.join_locked),
        coTeachers: Array.isArray(r.co_teachers_json) ? r.co_teachers_json : [],
        roster: Array.isArray(r.roster_json) ? r.roster_json : [],
        units: Array.isArray(r.units_json) ? r.units_json : [],
        isCoTeacher: true
      })
    }
  }
  saveState()
  renderAll()
}

function readCardAloud(wordObj, btn) {
  window.VOCABULUM_AUDIO?.readCardAloud?.(wordObj, btn)
}

function toggleSlowAudio() {
  state.slowAudio = !state.slowAudio
  window.VOCABULUM_AUDIO?.setSlowMode?.(Boolean(state.slowAudio))
  saveState()
  renderAll()
  showToast(state.slowAudio ? 'Slow pronunciation (0.75x) ON' : 'Normal pronunciation speed')
}

async function toggleClassJoinLock(clsId) {
  const tClasses = getTeacherClasses()
  const cls = tClasses.find(c => c.id === clsId)
  if (!cls) return
  cls.joinLocked = !cls.joinLocked
  saveState()
  const books = getAssignedBooks().filter(b => b.classId === cls.id || b.subject === cls.name)
  const customWords = state.customWords.filter(w => w.classId === cls.id || w.source === cls.name)
  const sharedSets = (state.customSets || []).filter(s => s.shared && s.classId === cls.id)
  await DB?.publishTeacherClass?.(cls, books, customWords, state.profile.school || '', sharedSets)
  renderAll()
  showToast(cls.joinLocked ? `Locked joining for ${cls.name}` : `Unlocked joining for ${cls.name}`)
}

function openSmartboardWordModal(words, startIdx = 0) {
  const list = Array.isArray(words) ? words.filter(Boolean) : []
  if (!list.length) return showToast('No words to project')
  let idx = Math.max(0, Math.min(list.length - 1, Number(startIdx) || 0))
  const savedSb = state.smartboardPrefs || {}
  let showDef = savedSb.showDef !== false
  let showEx = savedSb.showEx !== false
  let showPronBtn = Boolean(savedSb.showPronBtn)
  const persistSbPrefs = () => {
    state.smartboardPrefs = { showDef, showEx, showPronBtn }
    saveState()
  }

  const overlay = document.createElement('div')
  overlay.className = 'dk-code-fs'
  overlay.id = 'smartboardWordOverlay'

  const renderSlide = () => {
    const w = list[idx]
    const exTxt = String(w.quote || w.example || '').trim()
    const hasRight = showDef || (showEx && Boolean(exTxt))
    const wLen = String(w.word || '').length
    const wordSize = wLen >= 16
      ? 'clamp(26px, 3vw, 44px)'
      : wLen >= 13
        ? 'clamp(30px, 3.6vw, 54px)'
        : wLen >= 10
          ? 'clamp(36px, 4.4vw, 66px)'
          : 'clamp(44px, 5.8vw, 84px)'
    overlay.innerHTML = `
      <div class="dk-code-fs-top">
        <div>
          <div class="app-eyebrow" style="color:var(--red)">WORD ${idx + 1} OF ${list.length}</div>
          ${w.source ? `<div class="app-pos">${escapeHtml(w.source)}</div>` : ''}
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <div class="cls-dots-wrap">
            <button type="button" class="cls-dots-btn" id="sbMenuBtn" style="width:38px;height:38px;border-radius:11px" aria-label="Smartboard options">${ms('more_vert', 'ms-sm')}</button>
            <div class="cls-dots-menu translucent" id="sbMenuDrop" style="min-width:210px">
              <button type="button" id="sbOptDef">${ms(showDef ? 'visibility_off' : 'visibility', 'ms-xs')} ${showDef ? 'Hide Definition' : 'Show Definition'}</button>
              <button type="button" id="sbOptEx">${ms(showEx ? 'visibility_off' : 'format_quote', 'ms-xs')} ${showEx ? 'Hide Example' : 'Show Example'}</button>
              <button type="button" id="sbOptPron">${ms(showPronBtn ? 'volume_off' : 'volume_up', 'ms-xs')} ${showPronBtn ? 'Hide Pronounce Button' : 'Show Pronounce Button'}</button>
              <button type="button" id="sbOptSlow">${ms('speed', 'ms-xs')} Slow Speed (0.75x): ${state.slowAudio ? 'ON' : 'OFF'}</button>
            </div>
          </div>
          <button type="button" class="app-btn" id="sbCloseBtn" style="flex:none;padding:9px 16px">${ms('close', 'ms-sm')} Close</button>
        </div>
      </div>
      <div class="dk-code-fs-center" style="width:100%;padding:0 clamp(16px, 4vw, 48px)">
        <div class="sb-split-grid ${hasRight ? '' : 'single'}">
          <div class="sb-left-col">
            <div class="serif" style="font-size:${wordSize};line-height:1.08;color:var(--ink);overflow-wrap:break-word;max-width:100%">${escapeHtml(w.word)}</div>
            ${(w.pos || w.pron) ? `<div class="app-pos" style="font-size:clamp(18px, 2vw, 26px)">${escapeHtml(w.pos || '')}${w.pron ? ' · ' + escapeHtml(w.pron) : ''}</div>` : ''}
            ${showPronBtn ? `
              <div style="margin-top:10px">
                <button type="button" class="app-btn p" id="sbSpeakBtn" style="flex:none;padding:11px 20px;font-size:15px">${ms('volume_up', 'ms-sm')} Pronounce</button>
              </div>
            ` : ''}
          </div>
          ${hasRight ? `
            <div class="sb-right-col">
              ${showDef ? `<div class="sb-def-card">${escapeHtml(w.def || 'No definition set.')}</div>` : ''}
              ${showEx && exTxt ? `<div class="sb-ex-card">"${escapeHtml(exTxt)}"${buildBookQuoteAttributionHtml(w)}</div>` : ''}
            </div>
          ` : ''}
        </div>
        ${list.length > 1 ? `
          <div style="display:flex;gap:12px;margin-top:26px">
            ${idx > 0 ? `<button type="button" class="app-btn" id="sbPrevBtn" style="flex:none;padding:10px 18px">← Prev</button>` : ''}
            ${idx < list.length - 1 ? `<button type="button" class="app-btn" id="sbNextBtn" style="flex:none;padding:10px 18px">Next →</button>` : ''}
          </div>
        ` : ''}
      </div>
    `
    overlay.querySelector('#sbCloseBtn').onclick = cleanup
    const menuBtn = overlay.querySelector('#sbMenuBtn')
    const menuDrop = overlay.querySelector('#sbMenuDrop')
    if (menuBtn && menuDrop) {
      menuBtn.onclick = e => {
        e.stopPropagation()
        menuDrop.classList.toggle('open')
      }
    }
    overlay.onclick = e => {
      if (!e.target.closest('.cls-dots-wrap') && menuDrop) menuDrop.classList.remove('open')
    }
    overlay.querySelector('#sbOptDef').onclick = () => { showDef = !showDef; persistSbPrefs(); renderSlide() }
    overlay.querySelector('#sbOptEx').onclick = () => { showEx = !showEx; persistSbPrefs(); renderSlide() }
    overlay.querySelector('#sbOptPron').onclick = () => { showPronBtn = !showPronBtn; persistSbPrefs(); renderSlide() }
    overlay.querySelector('#sbOptSlow').onclick = () => { toggleSlowAudio(); renderSlide() }
    const spBtn = overlay.querySelector('#sbSpeakBtn')
    if (spBtn) spBtn.onclick = e => speakWord(w.word, e.currentTarget)
    const sbPrev = overlay.querySelector('#sbPrevBtn')
    if (sbPrev) sbPrev.onclick = () => { if (idx > 0) { idx--; renderSlide() } }
    const sbNext = overlay.querySelector('#sbNextBtn')
    if (sbNext) sbNext.onclick = () => { if (idx < list.length - 1) { idx++; renderSlide() } }
  }

  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); cleanup() }
    else if (e.key === ' ') { e.preventDefault(); const cur = list[idx]; if (cur) speakWord(cur.word, overlay.querySelector('#sbSpeakBtn')) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (idx < list.length - 1) { idx++; renderSlide() } }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (idx > 0) { idx--; renderSlide() } }
  }
  const cleanup = () => {
    window.removeEventListener('keydown', onKey)
    overlay.remove()
  }
  window.addEventListener('keydown', onKey)
  renderSlide()
  document.body.appendChild(overlay)
}

