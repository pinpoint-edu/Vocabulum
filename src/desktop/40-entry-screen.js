function renderDesktopEntry(shell) {
  const {
    getState, saveState, renderAll, getAppIconUrl, getSealLogoUrl, getWordmarkHtml, applyTheme, cleanUsername,
    generateUsername, toggleInterest, STAGES, INTEREST_OPTIONS, ICONS, ms, escapeHtml, showToast,
    speakWord, DB, SCHOOLS
  } = deps
  const state = getState()
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []

  const authed = isDesktopAuthed()

  // Never allow Setup if not logged in
  if (!authed && dEntryMode === 'setup') {
    dEntryMode = 'login'
    pushDesktopUrl('/login', true)
  }

  // If already signed in (e.g. just returned from Google OAuth) and not yet onboarded, jump straight into Setup!
  if (authed && !state.onboarded && !dForceEntry && (dEntryMode === 'home' || dEntryMode === 'login')) {
    dEntryMode = 'setup'
    dSetupStep = 0
    pushDesktopUrl('/setup', true)
  }

  // Auto-populate username if name is already filled (e.g. from Google Sign-In)
  if (!state.profile.username && (state.profile.firstName || state.profile.lastName)) {
    state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
    saveState()
  }

  let bodyContent = ''
  if (dEntryMode === 'terms' || dEntryMode === 'privacy' || dEntryMode === 'about') {
    const LEGAL = window.VOCABULUM_LEGAL
    const docHtml = dEntryMode === 'privacy'
      ? (LEGAL?.getPrivacyPolicyHtml?.() || '')
      : (dEntryMode === 'terms' ? (LEGAL?.getTermsOfServiceHtml?.() || '') : (LEGAL?.getAboutUsHtml?.() || ''))
    const pdfLabel = dEntryMode === 'privacy' ? 'Privacy PDF' : (dEntryMode === 'terms' ? 'Terms PDF' : 'About PDF')
    bodyContent = `
      <div class="dk-legal-wrap">
        <div class="dk-legal-bar">
          <div class="dk-legal-bar-group">
            <button class="app-btn" id="dkLegalBack" style="flex:none;padding:8px 14px">${ms('arrow_back', 'ms-sm')} ${authed && state.onboarded ? 'Back to App' : 'Back'}</button>
            <a href="/privacy" class="app-btn ${dEntryMode === 'privacy' ? 'p' : ''}" id="dkLegalPrivTab" style="flex:none;padding:8px 14px;text-decoration:none">Privacy Policy</a>
            <a href="/terms" class="app-btn ${dEntryMode === 'terms' ? 'p' : ''}" id="dkLegalTermsTab" style="flex:none;padding:8px 14px;text-decoration:none">Terms of Service</a>
            <a href="/about" class="app-btn ${dEntryMode === 'about' ? 'p' : ''}" id="dkLegalAboutTab" style="flex:none;padding:8px 14px;text-decoration:none">About Us</a>
          </div>
          <div class="dk-legal-bar-group">
            <button type="button" class="app-btn" id="dkLegalPdfOne" style="flex:none;padding:8px 14px">${ms('picture_as_pdf', 'ms-sm')} Download ${pdfLabel}</button>
            <button type="button" class="app-btn" id="dkLegalPdfAll" style="flex:none;padding:8px 14px">${ms('download', 'ms-sm')} Download All (PDF)</button>
          </div>
        </div>
        ${docHtml}
      </div>
    `
  } else if (dEntryMode === 'home') {
    bodyContent = `
      <div class="dk-home-page">
        <div class="dk-land-body">
          <div class="dk-land-hero">
            <div class="app-eyebrow" style="color:var(--red)">FREE FOR STUDENTS &amp; TEACHERS</div>
            <h1 class="dk-land-h1">Advanced English, defined in words you already know.</h1>
            <p class="dk-land-sub">Daily vocabulary tailored to your classes, books, and interests. Zero ads, zero student paywalls, and built for both iPhone and Desktop.</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:6px">
              <a href="/login" class="app-btn p" id="dkHeroStart" style="flex:none;padding:12px 24px;text-decoration:none">${ms('rocket_launch', 'ms-sm')} Get Started Free</a>
              <a href="/login" class="app-btn" id="dkHeroLogin" style="flex:none;padding:12px 22px;text-decoration:none">${ms('login', 'ms-sm')} Sign In</a>
            </div>
          </div>

          <div class="dk-preview-card" style="align-self:center">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow">THE GREAT GATSBY · CHAPTER 1</div>
              <button class="speak-btn" id="dkPrevSpeak" aria-label="Listen"><span class="ic">${ICONS.speaker}</span></button>
            </div>
            <div style="display:flex;align-items:baseline;gap:8px;margin-top:6px">
              <span class="serif" style="font-size:32px">Supercilious</span>
              <span class="app-pos">adj. · /soo-per-SIL-ee-us/</span>
            </div>
            <div style="font-size:15px;line-height:1.5;margin:8px 0">Behaving or looking as though one thinks one is superior to others.</div>
            <div class="app-syn" style="font-size:14px"><b>Simpler synonyms:</b> arrogant, snobby, stuck-up, patronizing</div>
          </div>
        </div>

        <div class="dk-plan-grid">
          <div class="app-card dk-plan-card">
            <div class="app-eyebrow" style="color:var(--green)">ALWAYS FREE</div>
            <div class="serif" style="font-size:24px;margin:2px 0">Students &amp; Teachers</div>
            <div class="app-pos" style="line-height:1.5">Everything you expect in a study app, without ads or paywalls.</div>
            <ul class="dk-plan-list">
              <li>${ms('check_circle', 'ms-xs')} Daily words matched to your grade &amp; interests</li>
              <li>${ms('check_circle', 'ms-xs')} 24 full-text classics + chapter reader</li>
              <li>${ms('check_circle', 'ms-xs')} Flashcards, recall quizzes &amp; iOS lock-screen reminders</li>
              <li>${ms('check_circle', 'ms-xs')} 6-character class join codes for teachers</li>
            </ul>
          </div>
          <div class="app-card dk-plan-card district">
            <div class="app-eyebrow" style="color:var(--red)">FOR SCHOOLS &amp; DISTRICTS</div>
            <div class="serif" style="font-size:24px;margin:2px 0">District Plan</div>
            <div class="app-pos" style="line-height:1.5">Built for entire school districts syncing curriculum across classrooms.</div>
            <ul class="dk-plan-list">
              <li>${ms('sync', 'ms-xs')} Multi-class book syncing across synced periods</li>
              <li>${ms('insights', 'ms-xs')} District-wide mastery &amp; retention analytics</li>
              <li>${ms('menu_book', 'ms-xs')} Shared curriculum books &amp; department pacing</li>
              <li>${ms('verified', 'ms-xs')} Priority onboarding &amp; school directory sync</li>
            </ul>
            <a href="/districts" class="app-btn p" style="text-decoration:none;margin-top:auto;align-self:flex-start;padding:10px 18px">${ms('mail', 'ms-sm')} Contact Us</a>
          </div>
        </div>
      </div>
    `
  } else if (dEntryMode === 'login') {
    bodyContent = `
      <div class="dk-login-wrap">
        <div class="app-card dk-auth-card" style="max-width:440px;width:100%">
          <div class="app-eyebrow" style="color:var(--red)">WELCOME BACK</div>
          <div class="serif" style="font-size:30px;line-height:1.15">Sign in to Vocabulum</div>
          <div class="app-pos" style="line-height:1.45">Sync your saved words, classes, and reminders across iPhone and Desktop.</div>
          <button class="app-btn" id="dkEntGoogleBtn" style="width:100%;padding:12px 14px;font-weight:600">
            <svg viewBox="0 0 24 24" width="17" height="17" style="flex:none"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-6-2.2-7-5.1H1.1v3.1C3.1 21.3 7.2 24 12 24z"/><path fill="#FBBC05" d="M5 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V6.8H1.1C.4 8.3 0 10.1 0 12s.4 3.7 1.1 5.2L5 14.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.2 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.8L5 9.9c1-3 3.8-5.1 7-5.1z"/></svg>
            Continue with Google
          </button>
          ${DB?.isPasskeySupported?.() ? `
            <button class="app-btn" id="dkEntPasskeyBtn" style="width:100%;padding:11px 14px;font-weight:600">${ms('fingerprint', 'ms-sm')} Sign in with Passkey</button>
          ` : ''}
          <div class="dk-divider"><span>or with email</span></div>
          <div class="app-seg" style="margin-bottom:2px">
            <button type="button" class="${dLoginMethod === 'password' ? 'on' : ''}" data-dk-lm="password">${ms('lock', 'ms-xs')}Password</button>
            <button type="button" class="${dLoginMethod === 'code' ? 'on' : ''}" data-dk-lm="code">${ms('pin', 'ms-xs')}Email Code</button>
          </div>
          ${dLoginMethod === 'password' ? `
            <input class="app-input" id="dkEntEmail" type="email" placeholder="Email address" value="${escapeHtml(dPrefillLoginEmail)}">
            <input class="app-input" id="dkEntPass" type="password" placeholder="Password (6+ characters)">
            <button type="button" class="dk-inline-link" id="dkEntForgotBtn" style="align-self:flex-end;font-size:12.5px">Forgot password?</button>
            <div class="app-btns" style="margin-top:2px">
              <button class="app-btn p" id="dkEntSignIn">${ms('login', 'ms-sm')} Sign In</button>
              <button class="app-btn" id="dkEntSignUp">${ms('person_add', 'ms-sm')} Create Account</button>
            </div>
          ` : (!dOtpSentEmail ? `
            <div class="app-pos" style="font-size:12.5px;line-height:1.45">We'll email you a 6-digit one-time code to sign in without a password.</div>
            <input class="app-input" id="dkEntEmail" type="email" placeholder="Email address" value="${escapeHtml(dPrefillLoginEmail)}">
            <button class="app-btn p" id="dkEntSendOtp" style="width:100%">${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code</button>
          ` : `
            <div class="app-pos" style="font-size:12.5px;line-height:1.45">Enter the 6-digit code sent to <b>${escapeHtml(dOtpSentEmail)}</b>.</div>
            <input class="app-input" id="dkEntOtpCode" type="text" inputmode="numeric" maxlength="6" placeholder="000000" style="text-align:center;letter-spacing:0.35em;font-family:var(--mono);font-size:18px;font-weight:700">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
              <button type="button" class="dk-inline-link" id="dkEntResendOtp" ${dOtpCooldown > 0 ? 'disabled' : ''}>${dOtpCooldown > 0 ? `Resend in ${dOtpCooldown}s` : 'Resend code'}</button>
              <button type="button" class="dk-inline-link" id="dkEntChangeOtpEmail">Use another email</button>
            </div>
            <button class="app-btn p" id="dkEntVerifyOtp" style="width:100%">${ms('login', 'ms-sm')} Verify &amp; Sign In</button>
          `)}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <a href="/" class="dk-guest-link" id="dkEntGuest" style="text-decoration:none">← Back to Home</a>
            <a href="/admin/login" class="dk-guest-link" style="text-decoration:none;color:var(--red);font-weight:600">Administrator Sign In →</a>
          </div>
        </div>
      </div>
    `
  } else {
    const isTeacherRole = state.role === 'teacher'
    const isIndividual = !isTeacherRole && state.accountOrigin === 'consumer'
    const steps = isTeacherRole
      ? ['Profile', 'Level & Subjects', 'School']
      : (isIndividual ? ['Profile', 'Level & Interests'] : ['Profile', 'Level & Interests', 'School'])
    const maxStep = steps.length - 1
    if (dSetupStep > maxStep) dSetupStep = maxStep
    const teacherStages = ['Elementary', 'Middle School', 'High School', 'College']
    const chosenSubjects = Array.isArray(state.profile.subjects) ? state.profile.subjects : []
    const TEACHER_SUBJECTS = deps.TEACHER_SUBJECTS || []
    const nowD = new Date()
    const bM = Number(dBirthMonth || 0)
    const bY = /^\d{4}$/.test(String(dBirthYear || '').trim()) ? Number(dBirthYear) : 0
    const ageReady = bM >= 1 && bM <= 12 && bY >= 1900 && bY <= nowD.getFullYear()
    const calcAge = ageReady ? (nowD.getFullYear() - bY - (nowD.getMonth() + 1 < bM ? 1 : 0)) : -1
    const isUnder13Consumer = isIndividual && ageReady && calcAge < 13
    let stepPanel = ''
    if (dSetupStep === 0) {
      stepPanel = `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">Tell us about you</h2>
          <div class="app-pos" style="font-size:14px">${isIndividual ? 'Individual account (not connected to a school or district).' : 'School account covered by your school or district.'}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div>
            <div class="app-pos" style="margin-bottom:6px">ACCOUNT TYPE</div>
            <div class="app-seg">
              <button class="${!isTeacherRole && !isIndividual ? 'on' : ''}" data-dk-pathway="student">${ms('school', 'ms-xs')}Student</button>
              <button class="${isTeacherRole ? 'on' : ''}" data-dk-pathway="teacher">${ms('co_present', 'ms-xs')}Teacher</button>
              <button class="${isIndividual ? 'on' : ''}" data-dk-pathway="individual">${ms('person', 'ms-xs')}Individual</button>
            </div>
          </div>
          ${isIndividual ? `
            <div style="display:flex;gap:10px;max-width:420px;align-items:flex-end">
              <div style="flex:1.2">
                <div class="app-pos" style="margin-bottom:6px">BIRTH MONTH</div>
                <select class="app-input" id="dkObBirthMonth">
                  <option value="">Month</option>
                  ${['January','February','March','April','May','June','July','August','September','October','November','December'].map((m, i) => `<option value="${i + 1}" ${String(dBirthMonth) === String(i + 1) ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </div>
              <div style="flex:1">
                <div class="app-pos" style="margin-bottom:6px">BIRTH YEAR</div>
                <input class="app-input" id="dkObBirthYear" inputmode="numeric" maxlength="4" placeholder="YYYY" value="${escapeHtml(dBirthYear)}">
              </div>
            </div>
          ` : ''}
          ${isUnder13Consumer ? `
            <div class="app-card" style="background:var(--paper-2);border:1px solid var(--line);display:flex;flex-direction:column;gap:10px;padding:16px">
              <div class="serif" style="font-size:20px">Parent or Guardian Permission Needed</div>
              <div class="app-pos" style="font-size:13px;line-height:1.5">Under COPPA, learners under 13 outside of a school need a parent or guardian's consent before creating an account. You can request consent below or practice locally with zero personal data saved.</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input class="app-input" id="dkParentEmailInp" type="email" placeholder="Parent or guardian email" value="${escapeHtml(state.parentConsentEmail || '')}" style="flex:1;min-width:210px">
                <button type="button" class="app-btn p" id="dkReqParentBtn" style="flex:none;padding:9px 16px">Request Consent</button>
              </div>
              ${state.parentConsentPending ? `<div class="app-pos" style="color:var(--green);font-size:12.5px">Consent request recorded for <b>${escapeHtml(state.parentConsentEmail)}</b>. Cloud sync stays paused until verified.</div>` : ''}
              <div style="display:flex;align-items:center;gap:10px;padding-top:6px;border-top:1px solid var(--line);flex-wrap:wrap">
                <button type="button" class="app-btn" id="dkLocalOnlyBtn" style="flex:none;padding:9px 16px">Practice Locally (No Account)</button>
                <span class="app-pos" style="font-size:12px">Saves progress only on this device. Zero personal data sent.</span>
              </div>
            </div>
          ` : `
            <div class="dk-ob-grid-2">
              <div class="name-row">
                <div>
                  <div class="app-pos" style="margin-bottom:6px">FIRST NAME</div>
                  <input class="app-input" id="dkObFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
                </div>
                <div>
                  <div class="app-pos" style="margin-bottom:6px">LAST NAME</div>
                  <input class="app-input" id="dkObLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;justify-content:flex-end">
                <div>
                  <div class="app-pos" style="margin-bottom:6px">USERNAME (MAX 14 · ALPHANUMERIC)</div>
                  <div style="display:flex;gap:8px;align-items:center">
                    <div class="at-input-wrap" style="flex:1">
                      <span>@</span>
                      <input id="dkObUser" maxlength="14" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
                    </div>
                    <button class="app-btn" id="dkObRandUser" style="flex:none;padding:0 14px;height:44px" title="Randomize username">${ms('casino', 'ms-sm')} Randomize</button>
                  </div>
                </div>
                <div id="dkObUserStatus" class="app-pos" style="font-size:12px;min-height:16px">First initial + last name + number, or type your own.</div>
              </div>
            </div>
          `}
        </div>
      `
    } else if (dSetupStep === 1) {
      stepPanel = isTeacherRole ? `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">What grade level &amp; subjects do you teach?</h2>
          <div class="app-pos" style="font-size:14px">Vocabulum configures your Teacher Studio and class templates around what you teach.</div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:8px">PRIMARY GRADE LEVEL TAUGHT</div>
          <div class="dk-stage-row" style="grid-template-columns:repeat(4,1fr)">
            ${teacherStages.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-dk-stage="${st}" style="padding:12px 10px;font-size:14px">${st}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:8px">SUBJECTS YOU TEACH (${chosenSubjects.length} SELECTED)</div>
          <div class="dk-int-grid">
            ${TEACHER_SUBJECTS.map(subj => `<button class="interest-box ${chosenSubjects.includes(subj) ? 'on' : ''}" data-dk-subj="${escapeHtml(subj)}">${escapeHtml(subj)}</button>`).join('')}
          </div>
        </div>
      ` : `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">How well do you speak English?</h2>
          <div class="app-pos" style="font-size:14px">Vocabulum matches your daily words to your English level and interests.</div>
        </div>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;flex-wrap:wrap">
            <div class="app-pos">ENGLISH PROFICIENCY</div>
            <button class="app-btn" id="dkObPlaceQuizBtn" type="button" style="flex:none;padding:6px 12px;font-size:12.5px">${ms('quiz', 'ms-xs')} Not sure? Take a 10-question placement quiz</button>
          </div>
          <div class="dk-stage-row">
            ${STAGES.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-dk-stage="${st}" style="padding:12px 10px;font-size:14px">${st}</button>`).join('')}
          </div>
        </div>
        <div>
          <div class="app-pos" style="margin-bottom:8px">INTERESTS (${chosen.length} SELECTED)</div>
          <div class="dk-int-grid">
            ${INTEREST_OPTIONS.map(opt => `<button class="interest-box ${chosen.includes(opt.id) ? 'on' : ''}" data-dk-int="${opt.id}">${escapeHtml(opt.label)}</button>`).join('')}
          </div>
        </div>
      `
    } else {
      stepPanel = `
        <div class="dk-ob-head">
          <h2 class="serif" style="font-size:32px;margin:0">${isTeacherRole ? 'Where do you teach?' : 'Connect your school'}</h2>
          <div class="app-pos" style="font-size:14px">${isTeacherRole ? 'Search 95,000+ U.S. schools & colleges and optionally add your classroom/department.' : 'Optional. Search 95,000+ U.S. schools & colleges by name, district, or state.'}</div>
        </div>
        <div style="display:flex;gap:10px;max-width:560px">
          <input class="app-input" id="dkObSchInp" placeholder="Search school, district, or state..." value="${escapeHtml(dSchoolQ)}">
          <button class="app-btn p" id="dkObSchBtn" style="flex:none;padding:0 22px">Search</button>
        </div>
        ${isTeacherRole ? `
          <div style="max-width:560px">
            <div class="app-pos" style="margin-bottom:5px">ROOM / DEPARTMENT (OPTIONAL)</div>
            <input class="app-input" id="dkObRoom" placeholder="e.g. Room 204 · English Department" value="${escapeHtml(state.profile.room || '')}">
          </div>
        ` : ''}
        ${dSchoolErr ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(dSchoolErr)}</div>` : ''}
        <div class="school-results" style="max-height:240px;max-width:560px">
          ${dSchoolRes.map((s, i) => `
            <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-dk-sch="${i}">
              <div><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.city)}</small></div>
            </button>
          `).join('')}
        </div>
      `
    }

    bodyContent = `
      <div class="dk-ob-wrap">
        <div class="dk-ob-steps">
          ${steps.map((label, i) => `
            <div class="dk-ob-step ${i === dSetupStep ? 'on' : (i < dSetupStep ? 'done' : '')}">
              <span class="dk-ob-num">${i < dSetupStep ? '✓' : i + 1}</span>
              <span>${label}</span>
            </div>
          `).join('')}
        </div>
        <div class="app-card dk-ob-card">
          ${stepPanel}
          <div class="dk-ob-foot">
            <button class="app-btn" id="dkObBack" style="flex:none;padding:11px 22px">${dSetupStep === 0 ? '← Sign In' : 'Back'}</button>
            ${!isUnder13Consumer ? `<button class="app-btn p" id="dkObNext" style="flex:none;padding:11px 26px">${dSetupStep === maxStep ? (isIndividual || state.profile.school ? 'Launch Vocabulum →' : 'Skip & Launch →') : 'Continue →'}</button>` : ''}
          </div>
        </div>
      </div>
    `
  }

  shell.innerHTML = `
    <div class="dk-landing">
      <header class="dk-land-nav">
        <a href="/" class="dk-land-brand" id="dkLandHomeLogo" style="text-decoration:none;color:inherit">
          ${getWordmarkHtml(40)}
        </a>
        <div style="display:flex;align-items:center;gap:10px">
          <a href="/" class="app-btn ${dEntryMode === 'home' ? 'p' : ''}" id="dkLandHomeTab" style="flex:none;padding:8px 15px;text-decoration:none">Home</a>
          <a href="/login" class="app-btn ${dEntryMode === 'login' ? 'p' : ''}" id="dkLandLoginTab" style="flex:none;padding:8px 15px;text-decoration:none">Sign In</a>
        </div>
      </header>
      ${bodyContent}
      <footer class="dk-land-footer">
        <span>© 2026 Vocabulum · Pre-Release Demo</span>
        <div style="display:flex;gap:16px">
          <a href="/privacy" id="dkFootPrivacy">Privacy Policy</a>
          <a href="/terms" id="dkFootTerms">Terms of Service</a>
          <a href="/about" id="dkFootAbout">About Us</a>
        </div>
      </footer>
    </div>
  `

  const goEntry = (mode, url) => e => {
    if (e) e.preventDefault()
    dEntryMode = mode
    dForceEntry = mode !== 'home' || state.onboarded
    if (mode === 'setup') dSetupStep = 0
    pushDesktopUrl(url)
    render()
  }
  shell.querySelector('#dkLandHomeLogo').onclick = goEntry('home', '/')
  shell.querySelector('#dkLandHomeTab').onclick = goEntry('home', '/')
  shell.querySelector('#dkLandLoginTab').onclick = goEntry('login', '/login')
  const heroStart = shell.querySelector('#dkHeroStart')
  if (heroStart) heroStart.onclick = goEntry('login', '/login')
  const heroLogin = shell.querySelector('#dkHeroLogin')
  if (heroLogin) heroLogin.onclick = goEntry('login', '/login')
  const prevSp = shell.querySelector('#dkPrevSpeak')
  if (prevSp) prevSp.onclick = e => speakWord('Supercilious', e.currentTarget)
  const fPriv = shell.querySelector('#dkFootPrivacy')
  if (fPriv) fPriv.onclick = goEntry('privacy', '/privacy')
  const fTerms = shell.querySelector('#dkFootTerms')
  if (fTerms) fTerms.onclick = goEntry('terms', '/terms')
  const fAbout = shell.querySelector('#dkFootAbout')
  if (fAbout) fAbout.onclick = goEntry('about', '/about')

  if (dEntryMode === 'terms' || dEntryMode === 'privacy' || dEntryMode === 'about') {
    const lBack = shell.querySelector('#dkLegalBack')
    if (lBack) lBack.onclick = () => {
      if (authed && state.onboarded) {
        dForceEntry = false; dEntryMode = 'home'
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        render()
      } else {
        dEntryMode = 'home'; dForceEntry = false; pushDesktopUrl('/'); render()
      }
    }
    const lPriv = shell.querySelector('#dkLegalPrivTab')
    if (lPriv) lPriv.onclick = goEntry('privacy', '/privacy')
    const lTerms = shell.querySelector('#dkLegalTermsTab')
    if (lTerms) lTerms.onclick = goEntry('terms', '/terms')
    const lAbout = shell.querySelector('#dkLegalAboutTab')
    if (lAbout) lAbout.onclick = goEntry('about', '/about')
    const lPdfOne = shell.querySelector('#dkLegalPdfOne')
    if (lPdfOne) lPdfOne.onclick = () => window.VOCABULUM_LEGAL?.downloadLegalPdf?.(dEntryMode)
    const lPdfAll = shell.querySelector('#dkLegalPdfAll')
    if (lPdfAll) lPdfAll.onclick = () => window.VOCABULUM_LEGAL?.downloadLegalPdf?.('all')
    return
  } else if (dEntryMode === 'home') {
    return
  } else if (dEntryMode === 'login') {
    const pkBtn = shell.querySelector('#dkEntPasskeyBtn')
    if (pkBtn) pkBtn.onclick = async () => {
      pkBtn.disabled = true
      const res = await DB.signInWithPasskey()
      pkBtn.disabled = false
      if (res.error) return showToast(res.error)
      const remote = await DB.pullUserState()
      if (remote && remote.profile) {
        Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
      }
      state.onboarded = true
      dForceEntry = false
      pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
      saveState(); renderAll(); showToast('Signed in with Passkey')
    }
    const gBtn = shell.querySelector('#dkEntGoogleBtn')
    gBtn.onclick = async () => {
      gBtn.disabled = true
      const res = await DB.signInWithGoogle()
      if (res.error) { gBtn.disabled = false; showToast(res.error) }
    }
    shell.querySelectorAll('[data-dk-lm]').forEach(btn => {
      btn.onclick = () => {
        const em = shell.querySelector('#dkEntEmail')?.value
        if (em) dPrefillLoginEmail = em
        dLoginMethod = btn.dataset.dkLm
        if (dLoginMethod === 'password') dOtpSentEmail = ''
        render()
      }
    })
    const startDkOtpTimer = () => {
      clearInterval(dOtpTimer)
      dOtpCooldown = 45
      dOtpTimer = setInterval(() => {
        dOtpCooldown--
        const rb = document.getElementById('dkEntResendOtp')
        if (dOtpCooldown <= 0) {
          clearInterval(dOtpTimer)
          dOtpTimer = null
          if (rb) { rb.disabled = false; rb.textContent = 'Resend code' }
        } else if (rb) {
          rb.disabled = true
          rb.textContent = `Resend in ${dOtpCooldown}s`
        }
      }, 1000)
    }
    const sendOtpBtn = shell.querySelector('#dkEntSendOtp')
    if (sendOtpBtn) sendOtpBtn.onclick = async () => {
      const email = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      if (!email || !email.includes('@')) return showToast('Enter a valid email address')
      dPrefillLoginEmail = email
      sendOtpBtn.disabled = true; sendOtpBtn.textContent = 'Sending...'
      const res = await DB.sendEmailOtp(email)
      sendOtpBtn.disabled = false
      if (res.error) { sendOtpBtn.innerHTML = `${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code`; return showToast(res.error) }
      dOtpSentEmail = email
      startDkOtpTimer()
      render()
      showToast('6-digit sign-in code sent to your email')
    }
    const resendOtpBtn = shell.querySelector('#dkEntResendOtp')
    if (resendOtpBtn) resendOtpBtn.onclick = async () => {
      if (dOtpCooldown > 0 || !dOtpSentEmail) return
      resendOtpBtn.disabled = true
      const res = await DB.sendEmailOtp(dOtpSentEmail)
      if (res.error) { resendOtpBtn.disabled = false; return showToast(res.error) }
      startDkOtpTimer()
      showToast('New code sent')
    }
    const chgOtpEm = shell.querySelector('#dkEntChangeOtpEmail')
    if (chgOtpEm) chgOtpEm.onclick = () => { dOtpSentEmail = ''; clearInterval(dOtpTimer); dOtpCooldown = 0; render() }
    const verOtpBtn = shell.querySelector('#dkEntVerifyOtp')
    if (verOtpBtn) verOtpBtn.onclick = async () => {
      const code = (shell.querySelector('#dkEntOtpCode')?.value || '').trim()
      if (code.length < 6) return showToast('Enter the 6-digit code')
      verOtpBtn.disabled = true; verOtpBtn.textContent = 'Verifying...'
      const res = await DB.verifyEmailOtp(dOtpSentEmail, code)
      verOtpBtn.disabled = false
      if (res.error) { verOtpBtn.innerHTML = `${ms('login', 'ms-sm')} Verify & Sign In`; return showToast(res.error) }
      dOtpSentEmail = ''; clearInterval(dOtpTimer); dOtpCooldown = 0
      const remote = await DB.pullUserState()
      if (remote && remote.profile) {
        Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
      }
      if (state.onboarded) {
        dForceEntry = false
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        saveState(); renderAll(); showToast('Signed in')
      } else {
        dEntryMode = 'setup'; dSetupStep = 0; dForceEntry = true
        pushDesktopUrl('/setup')
        saveState(); render(); showToast('Signed in! Finish your profile')
      }
    }
    const dkSignInBtn = shell.querySelector('#dkEntSignIn')
    if (dkSignInBtn) dkSignInBtn.onclick = async e => {
      const email = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      const pass = shell.querySelector('#dkEntPass')?.value || ''
      if (!email || pass.length < 6) return showToast('Enter email & 6+ char password')
      const btn = e.currentTarget
      btn.disabled = true
      const res = await DB.signIn(email, pass)
      btn.disabled = false
      if (res.error) return showToast(res.error)
      const finishDeskSignIn = async () => {
        const remote = await DB.pullUserState()
        if (remote && remote.profile) {
          Object.assign(state, remote, { profile: { ...state.profile, ...(remote.profile || {}) } })
        } else {
          await DB.pushUserState(state)
        }
        state.onboarded = true
        dForceEntry = false
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        saveState(); renderAll(); showToast('Signed in')
      }
      if (res.mfaRequired) {
        deps.openMfaChallengeModal?.(finishDeskSignIn)
        return
      }
      await finishDeskSignIn()
    }
    const dkSignUpBtn = shell.querySelector('#dkEntSignUp')
    if (dkSignUpBtn) dkSignUpBtn.onclick = async e => {
      const email = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      const pass = shell.querySelector('#dkEntPass')?.value || ''
      if (!email || pass.length < 6) return showToast('Enter email & 6+ char password')
      const btn = e.currentTarget
      btn.disabled = true
      const res = await DB.signUp(email, pass)
      btn.disabled = false
      if (res.error) return showToast(res.error)
      if (res.needsConfirm) {
        showToast('Check your email to confirm your account')
      } else {
        dEntryMode = 'setup'; dSetupStep = 0; pushDesktopUrl('/setup'); render()
        showToast('Account created. Finish setup')
      }
    }
    const forgotBtn = shell.querySelector('#dkEntForgotBtn')
    if (forgotBtn) forgotBtn.onclick = () => {
      const em = (shell.querySelector('#dkEntEmail')?.value || '').trim()
      deps.openForgotPasswordModal?.(em)
    }
    shell.querySelector('#dkEntGuest').onclick = e => {
      e.preventDefault()
      dEntryMode = 'home'; dForceEntry = false; pushDesktopUrl('/'); render()
    }
  } else {
    shell.querySelectorAll('[data-dk-pathway]').forEach(b => {
      b.onclick = () => {
        const p = b.dataset.dkPathway
        if (p === 'teacher') {
          state.role = 'teacher'
          state.accountOrigin = 'school_managed'
        } else if (p === 'individual') {
          state.role = 'student'
          state.accountOrigin = 'consumer'
          state.profile.school = ''
          state.schoolConnected = false
        } else {
          state.role = 'student'
          state.accountOrigin = 'school_managed'
        }
        saveState(); render()
      }
    })
    const bmSel = shell.querySelector('#dkObBirthMonth')
    if (bmSel) bmSel.onchange = e => { dBirthMonth = e.target.value; render() }
    const byInp = shell.querySelector('#dkObBirthYear')
    if (byInp) byInp.oninput = e => {
      dBirthYear = e.target.value.replace(/\D/g, '').slice(0, 4)
      e.target.value = dBirthYear
      if (dBirthYear.length === 4 || dBirthYear.length === 0) render()
    }
    const reqParBtn = shell.querySelector('#dkReqParentBtn')
    if (reqParBtn) reqParBtn.onclick = () => {
      const em = (shell.querySelector('#dkParentEmailInp')?.value || '').trim()
      if (!em || !em.includes('@')) return showToast('Enter a valid parent email')
      state.parentConsentEmail = em
      state.parentConsentPending = true
      saveState(); render()
      showToast('Parental consent request saved')
    }
    const localOnlyBtn = shell.querySelector('#dkLocalOnlyBtn')
    if (localOnlyBtn) localOnlyBtn.onclick = () => {
      state.role = 'student'
      state.accountOrigin = 'consumer'
      state.localOnlyGuest = true
      state.profile.firstName = ''
      state.profile.lastName = ''
      state.profile.username = ''
      state.profile.school = ''
      state.onboarded = true
      dForceEntry = false
      saveState()
      pushDesktopUrl('/app')
      renderAll()
      showToast('Practicing locally (no data synced)')
    }
    const uStatus = shell.querySelector('#dkObUserStatus')
    let dkUserTimer = null
    const checkDkUser = async (val) => {
      const clean = cleanUsername(val)
      if (!clean) {
        if (uStatus) { uStatus.style.color = ''; uStatus.textContent = 'First initial + last name + number, or type your own.' }
        return true
      }
      if (uStatus) { uStatus.style.color = 'var(--mute)'; uStatus.textContent = 'Checking availability...' }
      const avail = await DB.isUsernameAvailable(clean)
      if (uInp && cleanUsername(uInp.value) !== clean) return avail
      if (uStatus) {
        uStatus.style.color = avail ? 'var(--green)' : 'var(--red)'
        uStatus.textContent = avail ? `@${clean} is available` : `@${clean} is already taken`
      }
      return avail
    }

    const syncAutoUser = () => {
      if (dUserManualEdit) return
      if (state.profile.firstName || state.profile.lastName) {
        state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
        const u = shell.querySelector('#dkObUser')
        if (u) u.value = state.profile.username
      }
    }
    const fInp = shell.querySelector('#dkObFirst')
    if (fInp) fInp.oninput = e => { state.profile.firstName = e.target.value; syncAutoUser(); saveState() }
    const lInp = shell.querySelector('#dkObLast')
    if (lInp) lInp.oninput = e => { state.profile.lastName = e.target.value; syncAutoUser(); saveState() }
    const uInp = shell.querySelector('#dkObUser')
    if (uInp) uInp.oninput = e => {
      dUserManualEdit = true
      state.profile.username = cleanUsername(e.target.value)
      e.target.value = state.profile.username
      saveState()
      clearTimeout(dkUserTimer)
      dkUserTimer = setTimeout(() => checkDkUser(state.profile.username), 300)
    }
    const randU = shell.querySelector('#dkObRandUser')
    if (randU) randU.onclick = async () => {
      dUserManualEdit = false
      let picked = generateUsername(state.profile.firstName, state.profile.lastName)
      for (let i = 0; i < 5; i++) {
        const cand = generateUsername(state.profile.firstName, state.profile.lastName)
        if (await DB.isUsernameAvailable(cand)) { picked = cand; break }
      }
      state.profile.username = picked
      if (uInp) uInp.value = state.profile.username
      saveState()
      checkDkUser(state.profile.username)
    }
    const dkPlaceBtn = shell.querySelector('#dkObPlaceQuizBtn')
    if (dkPlaceBtn) dkPlaceBtn.onclick = () => deps.openLevelCalibrationModal?.(() => render())

    shell.querySelectorAll('[data-dk-stage]').forEach(b => {
      b.onclick = () => { state.profile.ageGroup = b.dataset.dkStage; saveState(); render() }
    })
    shell.querySelectorAll('[data-dk-int]').forEach(b => {
      b.onclick = () => { toggleInterest(b.dataset.dkInt); render() }
    })
    shell.querySelectorAll('[data-dk-subj]').forEach(b => {
      b.onclick = () => { deps.toggleTeacherSubject?.(b.dataset.dkSubj); render() }
    })
    const dkRoomInp = shell.querySelector('#dkObRoom')
    if (dkRoomInp) dkRoomInp.oninput = e => { state.profile.room = e.target.value; saveState() }
    const schInp = shell.querySelector('#dkObSchInp')
    const schBtn = shell.querySelector('#dkObSchBtn')
    const runSch = async () => {
      dSchoolQ = (schInp?.value || '').trim()
      const { results, error } = await SCHOOLS.searchSchools(dSchoolQ, 5)
      dSchoolRes = results; dSchoolErr = error; render()
    }
    if (schInp) schInp.onkeydown = e => { if (e.key === 'Enter') runSch() }
    if (schBtn) schBtn.onclick = runSch
    shell.querySelectorAll('[data-dk-sch]').forEach(b => {
      b.onclick = () => {
        const s = dSchoolRes[Number(b.dataset.dkSch)]
        if (!s) return
        state.profile.school = s.name; state.profile.schoolCity = s.city; state.schoolConnected = true
        saveState(); render()
      }
    })
    shell.querySelector('#dkObBack').onclick = () => {
      if (dSetupStep === 0) { dEntryMode = 'login'; pushDesktopUrl('/login'); render() }
      else { dSetupStep--; render() }
    }
    const dkNextBtn = shell.querySelector('#dkObNext')
    if (dkNextBtn) dkNextBtn.onclick = async () => {
      const isInd = state.role !== 'teacher' && state.accountOrigin === 'consumer'
      const lastStep = isInd ? 1 : 2
      if (dSetupStep === 0 && isInd) {
        const m = Number(dBirthMonth || 0)
        const y = /^\d{4}$/.test(String(dBirthYear || '').trim()) ? Number(dBirthYear) : 0
        if (m < 1 || m > 12 || y < 1900 || y > new Date().getFullYear()) {
          return showToast('Enter your birth month and year')
        }
      }
      if (dSetupStep === 0 && state.profile.username) {
        const avail = await checkDkUser(state.profile.username)
        if (!avail) {
          showToast(`@${state.profile.username} is already taken`)
          return
        }
      }
      if (dSetupStep < lastStep) { dSetupStep++; render() }
      else {
        state.onboarded = true; dForceEntry = false; saveState()
        pushDesktopUrl(state.role === 'teacher' ? '/teacher' : '/app')
        if (DB?.getUser() && !state.localOnlyGuest && !state.parentConsentPending) DB.pushUserState(state)
        renderAll()
      }
    }
  }
}

let dPrefillLoginEmail = ''
let dBirthMonth = ''
let dBirthYear = ''

