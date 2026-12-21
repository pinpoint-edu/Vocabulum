/* ---------- Onboarding / Introduction Screen ---------- */
function isLoggedIn() {
  return Boolean(DB?.isAuthenticated?.())
}

function renderOnboarding() {
  const el = document.getElementById('onboardOverlay')
  const authed = isLoggedIn()
  if (authed && state.onboarded) {
    el.classList.remove('open')
    return
  }
  el.classList.add('open')

  // Require login before entering onboarding or the app
  if (!authed) onboardStep = -1

  // Pre-Intro Phone Home Screen (no scroll, logo/title top, features middle, Google/Email auth bottom)
  if (onboardStep === -1) {
    el.innerHTML = `
      <div class="pre-intro-wrap">
        <div class="pre-intro-top">
          <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="border:none;border-radius:0;background:transparent;box-shadow:none">
          <div class="serif" style="font-size:32px;line-height:1.1">Vocabulum</div>
          <p class="pre-intro-sub">Advanced English, defined in words you already know.</p>
        </div>

        <div class="pre-intro-feats">
          <div class="pre-feat-row">
            <span class="pre-feat-ic">${ms('volunteer_activism', 'ms-sm')}</span>
            <div>
              <b>Free &amp; Ad-Free</b>
              <small>Daily words, class books, quizzes, and reminders.</small>
            </div>
          </div>
          <div class="pre-feat-row">
            <span class="pre-feat-ic">${ms('auto_stories', 'ms-sm')}</span>
            <div>
              <b>School &amp; Individual</b>
              <small>Join a class or study independently.</small>
            </div>
          </div>
          <div class="pre-feat-row">
            <span class="pre-feat-ic">${ms('domain', 'ms-sm')}</span>
            <div>
              <b>Schools (Demo)</b>
              <small>Admin console &amp; roster tools. <a href="/districts" style="color:var(--red);font-weight:600;text-decoration:none">Contact →</a></small>
            </div>
          </div>
        </div>

        <div class="pre-intro-actions">
          <button class="app-btn" id="preGoogleBtn" style="width:100%;padding:13px 14px;font-weight:600">
            <svg viewBox="0 0 24 24" width="17" height="17" style="flex:none"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-6-2.2-7-5.1H1.1v3.1C3.1 21.3 7.2 24 12 24z"/><path fill="#FBBC05" d="M5 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V6.8H1.1C.4 8.3 0 10.1 0 12s.4 3.7 1.1 5.2L5 14.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.2 15.2 0 12 0 7.2 0 3.1 2.7 1.1 6.8L5 9.9c1-3 3.8-5.1 7-5.1z"/></svg>
            Continue with Google
          </button>
          <button class="app-btn p" id="preEmailBtn" style="width:100%;padding:13px 14px">${ms('mail', 'ms-sm')} Continue with Email</button>
          ${DB?.isPasskeySupported?.() ? `<button class="app-btn" id="prePasskeyBtn" style="width:100%;padding:11px 14px;font-weight:600">${ms('fingerprint', 'ms-sm')} Sign in with Passkey</button>` : ''}
          <div class="pre-legal-links">
            <a href="/admin/login" style="color:var(--red);font-weight:600;text-decoration:none">Admin</a>
            <span>·</span>
            <button type="button" id="prePrivacyBtn">Privacy</button>
            <span>·</span>
            <button type="button" id="preTermsBtn">Terms</button>
            <span>·</span>
            <button type="button" id="preAboutBtn">About</button>
          </div>
        </div>

        ${preEmailModalOpen ? `
          <div class="pre-modal-bd" id="preEmailModalBd">
            <div class="app-card pre-modal-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="serif" style="font-size:22px">Sign in with Email</div>
                <button class="sheet-icon-btn" id="preEmailClose" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
              </div>
              <div class="app-seg" style="margin-bottom:2px">
                <button type="button" class="${preEmailMode === 'password' ? 'on' : ''}" data-pre-lm="password">${ms('lock', 'ms-xs')}Password</button>
                <button type="button" class="${preEmailMode === 'code' ? 'on' : ''}" data-pre-lm="code">${ms('pin', 'ms-xs')}Email Code</button>
              </div>
              ${preEmailMode === 'password' ? `
                <input class="app-input" id="preEmailInp" type="email" placeholder="Email address" autocomplete="email" value="${escapeHtml(preOtpEmail)}">
                <input class="app-input" id="prePassInp" type="password" placeholder="Password (6+ characters)" autocomplete="current-password">
                <button type="button" class="dk-inline-link" id="preForgotBtn" style="align-self:flex-end;font-size:12.5px">Forgot password?</button>
                <div class="app-btns" style="margin-top:2px">
                  <button class="app-btn p" id="preEmailSignIn">${ms('login', 'ms-sm')} Sign In</button>
                  <button class="app-btn" id="preEmailSignUp">${ms('person_add', 'ms-sm')} Sign Up</button>
                </div>
              ` : (!preOtpEmail ? `
                <div class="app-pos" style="font-size:12.5px;line-height:1.45">We'll email you a 6-digit one-time code to sign in without a password.</div>
                <input class="app-input" id="preEmailInp" type="email" placeholder="Email address" autocomplete="email">
                <button class="app-btn p" id="preSendOtpBtn" style="width:100%">${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code</button>
              ` : `
                <div class="app-pos" style="font-size:12.5px;line-height:1.45">Enter the 6-digit code sent to <b>${escapeHtml(preOtpEmail)}</b>.</div>
                <input class="app-input" id="preOtpCodeInp" type="text" inputmode="numeric" maxlength="6" placeholder="000000" style="text-align:center;letter-spacing:0.35em;font-family:var(--mono);font-size:18px;font-weight:700">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
                  <button type="button" class="dk-inline-link" id="preResendOtpBtn" ${preOtpCooldown > 0 ? 'disabled' : ''}>${preOtpCooldown > 0 ? `Resend in ${preOtpCooldown}s` : 'Resend code'}</button>
                  <button type="button" class="dk-inline-link" id="preChangeOtpEm">Use another email</button>
                </div>
                <button class="app-btn p" id="preVerifyOtpBtn" style="width:100%">${ms('login', 'ms-sm')} Verify &amp; Sign In</button>
              `)}
            </div>
          </div>
        ` : ''}
      </div>
    `

    el.querySelector('#preGoogleBtn').onclick = async e => {
      e.currentTarget.disabled = true
      const res = await DB.signInWithGoogle()
      if (res.error) { e.currentTarget.disabled = false; showToast(res.error) }
    }
    el.querySelector('#preEmailBtn').onclick = () => {
      preEmailModalOpen = true
      renderOnboarding()
    }
    const prePkBtn = el.querySelector('#prePasskeyBtn')
    if (prePkBtn) prePkBtn.onclick = async () => {
      prePkBtn.disabled = true
      const res = await DB.signInWithPasskey()
      prePkBtn.disabled = false
      if (res.error) { showToast(res.error); return }
      const remote = await DB.pullUserState()
      if (remote && remote.profile) {
        state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
      }
      if (state.onboarded) { saveState(); renderOnboarding(); renderAll(); showToast('Signed in with Passkey') }
      else { onboardStep = 0; saveState(); renderOnboarding(); showToast('Signed in with Passkey') }
    }
    const prePriv = el.querySelector('#prePrivacyBtn')
    if (prePriv) prePriv.onclick = () => openLegalSheet('privacy', false)
    const preTerms = el.querySelector('#preTermsBtn')
    if (preTerms) preTerms.onclick = () => openLegalSheet('terms', false)
    const preAbout = el.querySelector('#preAboutBtn')
    if (preAbout) preAbout.onclick = () => openLegalSheet('about', false)
    if (preEmailModalOpen) {
      el.querySelector('#preEmailClose').onclick = () => { preEmailModalOpen = false; preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0; renderOnboarding() }
      el.querySelector('#preEmailModalBd').onclick = e => {
        if (e.target.id === 'preEmailModalBd') { preEmailModalOpen = false; preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0; renderOnboarding() }
      }
      el.querySelectorAll('[data-pre-lm]').forEach(btn => {
        btn.onclick = () => {
          preEmailMode = btn.dataset.preLm
          if (preEmailMode === 'password') { preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0 }
          renderOnboarding()
        }
      })
      const startPreOtpTimer = () => {
        clearInterval(preOtpTimer)
        preOtpCooldown = 45
        preOtpTimer = setInterval(() => {
          preOtpCooldown--
          const rb = document.getElementById('preResendOtpBtn')
          if (preOtpCooldown <= 0) {
            clearInterval(preOtpTimer)
            preOtpTimer = null
            if (rb) { rb.disabled = false; rb.textContent = 'Resend code' }
          } else if (rb) {
            rb.disabled = true
            rb.textContent = `Resend in ${preOtpCooldown}s`
          }
        }, 1000)
      }
      const sendOtpBtn = el.querySelector('#preSendOtpBtn')
      if (sendOtpBtn) sendOtpBtn.onclick = async () => {
        const em = (el.querySelector('#preEmailInp')?.value || '').trim()
        if (!em || !em.includes('@')) return showToast('Enter a valid email address')
        sendOtpBtn.disabled = true; sendOtpBtn.textContent = 'Sending...'
        const res = await DB.sendEmailOtp(em)
        sendOtpBtn.disabled = false
        if (res.error) { sendOtpBtn.innerHTML = `${ms('mark_email_read', 'ms-sm')} Send 6-Digit Code`; return showToast(res.error) }
        preOtpEmail = em
        startPreOtpTimer()
        renderOnboarding()
        showToast('6-digit code sent to your email')
      }
      const resendOtpBtn = el.querySelector('#preResendOtpBtn')
      if (resendOtpBtn) resendOtpBtn.onclick = async () => {
        if (preOtpCooldown > 0 || !preOtpEmail) return
        resendOtpBtn.disabled = true
        const res = await DB.sendEmailOtp(preOtpEmail)
        if (res.error) { resendOtpBtn.disabled = false; return showToast(res.error) }
        startPreOtpTimer()
        showToast('New code sent')
      }
      const chgOtpEm = el.querySelector('#preChangeOtpEm')
      if (chgOtpEm) chgOtpEm.onclick = () => { preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0; renderOnboarding() }
      const verOtpBtn = el.querySelector('#preVerifyOtpBtn')
      if (verOtpBtn) verOtpBtn.onclick = async () => {
        const code = (el.querySelector('#preOtpCodeInp')?.value || '').trim()
        if (code.length < 6) return showToast('Enter the 6-digit code')
        verOtpBtn.disabled = true; verOtpBtn.textContent = 'Verifying...'
        const res = await DB.verifyEmailOtp(preOtpEmail, code)
        verOtpBtn.disabled = false
        if (res.error) { verOtpBtn.innerHTML = `${ms('login', 'ms-sm')} Verify & Sign In`; return showToast(res.error) }
        preOtpEmail = ''; clearInterval(preOtpTimer); preOtpCooldown = 0
        const remote = await DB.pullUserState()
        if (remote && remote.profile) {
          state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
        }
        preEmailModalOpen = false
        if (state.onboarded) { saveState(); renderOnboarding(); renderAll(); showToast('Signed in') }
        else { onboardStep = 0; saveState(); renderOnboarding(); showToast('Signed in') }
      }
      const preForgot = el.querySelector('#preForgotBtn')
      if (preForgot) preForgot.onclick = () => {
        const em = (el.querySelector('#preEmailInp')?.value || '').trim()
        preEmailModalOpen = false
        renderOnboarding()
        openForgotPasswordModal(em)
      }
      const preSignInBtn = el.querySelector('#preEmailSignIn')
      if (preSignInBtn) preSignInBtn.onclick = async e => {
        const email = (el.querySelector('#preEmailInp')?.value || '').trim()
        const pass = el.querySelector('#prePassInp')?.value || ''
        if (!email || pass.length < 6) { showToast('Enter email & 6+ char password'); return }
        const btn = e.currentTarget
        btn.disabled = true
        const res = await DB.signIn(email, pass)
        btn.disabled = false
        if (res.error) { showToast(res.error); return }
        const finishPhoneSignIn = async () => {
          const remote = await DB.pullUserState()
          if (remote && remote.profile) {
            state = { ...state, ...remote, profile: { ...state.profile, ...(remote.profile || {}) } }
          } else {
            await DB.pushUserState(state)
          }
          preEmailModalOpen = false
          if (state.onboarded) { saveState(); renderOnboarding(); renderAll(); showToast('Signed in') }
          else { onboardStep = 0; saveState(); renderOnboarding(); showToast('Signed in') }
        }
        if (res.mfaRequired) {
          preEmailModalOpen = false
          renderOnboarding()
          openMfaChallengeModal(finishPhoneSignIn)
          return
        }
        await finishPhoneSignIn()
      }
      const preSignUpBtn = el.querySelector('#preEmailSignUp')
      if (preSignUpBtn) preSignUpBtn.onclick = async e => {
        const email = (el.querySelector('#preEmailInp')?.value || '').trim()
        const pass = el.querySelector('#prePassInp')?.value || ''
        if (!email || pass.length < 6) { showToast('Enter email & 6+ char password'); return }
        const btn = e.currentTarget
        btn.disabled = true
        const res = await DB.signUp(email, pass)
        btn.disabled = false
        if (res.error) { showToast(res.error); return }
        preEmailModalOpen = false
        if (res.needsConfirm) {
          renderOnboarding()
          showToast('Check your email to confirm account')
        } else {
          onboardStep = 0
          renderOnboarding()
          showToast('Account created')
        }
      }
    }
    return
  }

  const isTeacherRole = state.role === 'teacher'
  const isIndividual = !isTeacherRole && state.accountOrigin === 'consumer'
  const totalSteps = isIndividual ? 4 : 5
  const chosen = Array.isArray(state.profile.interests) ? state.profile.interests : []
  const chosenSubjects = Array.isArray(state.profile.subjects) ? state.profile.subjects : []
  const teacherStages = ['Elementary', 'Middle School', 'High School', 'College']
  if (typeof window._obBirthMonth !== 'string') window._obBirthMonth = ''
  if (typeof window._obBirthYear !== 'string') window._obBirthYear = ''
  const nowD = new Date()
  const obBM = Number(window._obBirthMonth || 0)
  const obBY = /^\d{4}$/.test(window._obBirthYear.trim()) ? Number(window._obBirthYear) : 0
  const obAgeReady = obBM >= 1 && obBM <= 12 && obBY >= 1900 && obBY <= nowD.getFullYear()
  const obAge = obAgeReady ? (nowD.getFullYear() - obBY - (nowD.getMonth() + 1 < obBM ? 1 : 0)) : -1
  const obUnder13 = isIndividual && obAgeReady && obAge < 13
  let bodyHtml = ''

  if (onboardStep === 0) {
    bodyHtml = `
      <div class="onboard-hero" style="margin-bottom:4px">
        <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="width:60px;height:60px;border:none;border-radius:0;background:transparent;box-shadow:none">
        <div class="serif" style="font-size:30px;line-height:1.1">Vocabulum</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:11px">
        <div>
          <div class="app-pos" style="margin-bottom:5px">ACCOUNT TYPE</div>
          <div class="app-seg">
            <button class="${!isTeacherRole && !isIndividual ? 'on' : ''}" data-obpathway="student">${ms('school', 'ms-xs')}Student</button>
            <button class="${isTeacherRole ? 'on' : ''}" data-obpathway="teacher">${ms('co_present', 'ms-xs')}Teacher</button>
            <button class="${isIndividual ? 'on' : ''}" data-obpathway="individual">${ms('person', 'ms-xs')}Individual</button>
          </div>
        </div>
        ${isIndividual ? `
          <div style="display:flex;gap:8px;align-items:flex-end">
            <div style="flex:1.2">
              <div class="app-pos" style="margin-bottom:5px">BIRTH MONTH</div>
              <select class="app-input" id="obBirthMonth">
                <option value="">Month</option>
                ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => `<option value="${i + 1}" ${window._obBirthMonth === String(i + 1) ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div style="flex:1">
              <div class="app-pos" style="margin-bottom:5px">BIRTH YEAR</div>
              <input class="app-input" id="obBirthYear" inputmode="numeric" maxlength="4" placeholder="YYYY" value="${escapeHtml(window._obBirthYear)}">
            </div>
          </div>
        ` : ''}
        ${obUnder13 ? `
          <div class="app-card" style="background:var(--paper-2);display:flex;flex-direction:column;gap:8px;padding:12px">
            <div class="serif" style="font-size:18px">Parent Permission Needed</div>
            <div class="app-pos" style="font-size:12.5px;line-height:1.45">Learners under 13 outside of a school need parent permission for an account, or can practice locally with zero data saved.</div>
            <input class="app-input" id="obParentEmail" type="email" placeholder="Parent or guardian email" value="${escapeHtml(state.parentConsentEmail || '')}">
            <button type="button" class="app-btn p" id="obReqParentBtn" style="width:100%">Request Consent</button>
            ${state.parentConsentPending ? `<div class="app-pos" style="color:var(--green);font-size:12px">Consent requested for ${escapeHtml(state.parentConsentEmail)}.</div>` : ''}
            <button type="button" class="app-btn" id="obLocalOnlyBtn" style="width:100%">Practice Locally (No Account)</button>
          </div>
        ` : `
          <div class="name-row">
            <div>
              <div class="app-pos" style="margin-bottom:5px">FIRST NAME</div>
              <input class="app-input" id="obFirst" placeholder="First" value="${escapeHtml(state.profile.firstName || '')}">
            </div>
            <div>
              <div class="app-pos" style="margin-bottom:5px">LAST NAME</div>
              <input class="app-input" id="obLast" placeholder="Last" value="${escapeHtml(state.profile.lastName || '')}">
            </div>
          </div>
          <div>
            <div class="app-pos" style="margin-bottom:5px">USERNAME (MAX 14)</div>
            <div style="display:flex;gap:8px;align-items:center">
              <div class="at-input-wrap" style="flex:1">
                <span>@</span>
                <input id="obUsername" maxlength="14" placeholder="username" value="${escapeHtml(state.profile.username || '')}">
              </div>
              <button class="app-btn" id="obRandUser" style="flex:none;padding:0 12px;height:42px" aria-label="Randomize username">${ms('casino', 'ms-sm')}</button>
            </div>
            <div id="obUserStatus" class="app-pos" style="font-size:12px;margin-top:4px;min-height:16px"></div>
          </div>
        `}
      </div>
    `
  } else if (onboardStep === 1) {
    bodyHtml = isTeacherRole ? `
      <div class="serif" style="font-size:28px;line-height:1.15">What grade level do you teach?</div>
      <p class="onboard-desc">Select the primary grade level for your classrooms.</p>
      <div class="stage-grid">
        ${teacherStages.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-obstage="${st}">${st}</button>`).join('')}
      </div>
    ` : `
      <div class="serif" style="font-size:28px;line-height:1.15">How well do you speak English?</div>
      <p class="onboard-desc">Pick your English level so your daily words fit just right.</p>
      <div class="stage-grid">
        ${STAGES.map(st => `<button class="stage-opt ${state.profile.ageGroup === st ? 'on' : ''}" data-obstage="${st}">${st}</button>`).join('')}
      </div>
      <button class="app-btn" id="obPlaceQuizBtn" type="button" style="width:100%;margin-top:4px">${ms('quiz', 'ms-sm')} Not sure? Take a 10-question placement quiz</button>
    `
  } else if (onboardStep === 2) {
    bodyHtml = isTeacherRole ? `
      <div class="serif" style="font-size:28px;line-height:1.15">What subjects do you teach?</div>
      <p class="onboard-desc">Select the subjects you teach so Vocabulum tailors your Teacher Studio.</p>
      <div class="interest-grid">
        ${TEACHER_SUBJECTS.map(subj => `
          <button class="interest-box ${chosenSubjects.includes(subj) ? 'on' : ''}" data-obsubj="${escapeHtml(subj)}">${escapeHtml(subj)}</button>
        `).join('')}
      </div>
    ` : `
      <div class="serif" style="font-size:28px;line-height:1.15">What are you into?</div>
      <p class="onboard-desc">Tap any interests you want your daily words tailored to.</p>
      <div class="interest-grid">
        ${INTEREST_OPTIONS.map(opt => `
          <button class="interest-box ${chosen.includes(opt.id) ? 'on' : ''}" data-obint="${opt.id}">${escapeHtml(opt.label)}</button>
        `).join('')}
      </div>
    `
  } else if (onboardStep === 3 && !isIndividual) {
    bodyHtml = `
      <div class="serif" style="font-size:28px;line-height:1.15">${isTeacherRole ? 'Where do you teach?' : 'Find your school'}</div>
      <p class="onboard-desc">${isTeacherRole ? 'Connect your school so students can see your school & classroom details.' : 'Connect your school to sync vocabulary with your class books, or skip to use Vocabulum on your own.'}</p>
      <div style="display:flex;gap:8px">
        <input class="app-input" id="schoolSearchInput" placeholder="Search school, district, or state..." value="${escapeHtml(schoolQuery)}">
        <button class="app-btn p" id="schoolSearchBtn" style="flex:none;padding:0 16px">Go</button>
      </div>
      ${isTeacherRole ? `
        <input class="app-input" id="obTeacherRoom" placeholder="Optional: Room or Dept (e.g. Room 204 · English)" value="${escapeHtml(state.profile.room || '')}">
      ` : ''}
      ${schoolLoading ? `<div class="app-pos"><span class="search-dots">Searching</span></div>` : ''}
      ${schoolError ? `<div class="app-pos" style="color:var(--red)">${escapeHtml(schoolError)}</div>` : ''}
      <div class="school-results">
        ${schoolResults.map((s, i) => `
          <button class="school-row ${state.profile.school === s.name ? 'on' : ''}" data-sidx="${i}">
            <div>
              <b>${escapeHtml(s.name)}</b>
              <small>${escapeHtml(s.city || 'United States')}</small>
            </div>
          </button>
        `).join('')}
      </div>
    `
  } else {
    const perm = getNotifState()
    bodyHtml = `
      <div class="serif" style="font-size:28px;line-height:1.15">Daily reminders</div>
      <p class="onboard-desc">Get your words and simpler synonyms right on your iPhone lock screen throughout the day.</p>
      <div class="notif-anim" aria-label="How to enable iOS notifications">
        <div class="na-step na-s1">
          <div class="na-ic">↑<span class="na-ring"></span></div>
          <div class="na-txt"><b>1. Tap Share in Safari</b><small>Bottom bar on your iPhone</small></div>
        </div>
        <div class="na-step na-s2">
          <div class="na-ic">+<span class="na-ring"></span></div>
          <div class="na-txt"><b>2. Add to Home Screen</b><small>Installs Vocabulum as an app</small></div>
        </div>
        <div class="na-step na-s3">
          <div class="na-ic"><span class="ic" style="height:15px">${ICONS.bell}</span><span class="na-ring"></span></div>
          <div class="na-txt"><b>3. Open &amp; Tap Allow</b><small>Enables daily lock-screen alerts</small></div>
        </div>
      </div>
      ${perm === 'granted' ? `<div class="notif-status"><b>Enabled.</b> You're all set for daily word reminders.</div>` :
        perm === 'default' ? `<button class="app-btn p" id="obNotifBtn" style="width:100%">Enable iOS Notifications</button>` : ''}
    `
  }

  const stepChanged = onboardStep !== lastOnboardStep
  lastOnboardStep = onboardStep

  el.innerHTML = `
    <div class="onboard-dots">
      ${Array.from({ length: totalSteps }, (_, i) => `<span class="onboard-dot ${i === onboardStep ? 'on' : ''}"></span>`).join('')}
    </div>
    <div class="onboard-body ${onboardStep === 0 || onboardStep === 2 ? 'top-aligned' : ''} ${stepChanged ? 'slide-swap' : ''}">${bodyHtml}</div>
    <div class="onboard-nav">
      <button class="app-btn" id="obBack">Back</button>
      ${!obUnder13 ? `<button class="app-btn p" id="obNext">${onboardStep === totalSteps - 1 ? 'Start' : (!isIndividual && onboardStep === 3 && !state.profile.school ? 'Skip' : 'Next')}</button>` : ''}
    </div>
  `

  const obUserStatus = el.querySelector('#obUserStatus')
  let obUserTimer = null
  const checkObUser = async (val) => {
    const clean = cleanUsername(val)
    if (!clean) {
      if (obUserStatus) obUserStatus.textContent = ''
      return true
    }
    if (obUserStatus) { obUserStatus.style.color = 'var(--mute)'; obUserStatus.textContent = 'Checking...' }
    const avail = await DB.isUsernameAvailable(clean)
    if (userInp && cleanUsername(userInp.value) !== clean) return avail
    if (obUserStatus) {
      obUserStatus.style.color = avail ? 'var(--green)' : 'var(--red)'
      obUserStatus.textContent = avail ? `@${clean} is available` : `@${clean} is already taken`
    }
    return avail
  }

  const autoFillObUsername = () => {
    if (usernameEditedManually) return
    if (state.profile.firstName || state.profile.lastName) {
      state.profile.username = generateUsername(state.profile.firstName, state.profile.lastName)
      const u = el.querySelector('#obUsername')
      if (u) u.value = state.profile.username
    }
  }
  const firstInp = el.querySelector('#obFirst')
  if (firstInp) firstInp.oninput = e => { state.profile.firstName = e.target.value; autoFillObUsername(); saveState() }
  const lastInp = el.querySelector('#obLast')
  if (lastInp) lastInp.oninput = e => { state.profile.lastName = e.target.value; autoFillObUsername(); saveState() }
  const userInp = el.querySelector('#obUsername')
  if (userInp) userInp.oninput = e => {
    usernameEditedManually = true
    state.profile.username = cleanUsername(e.target.value)
    e.target.value = state.profile.username
    saveState()
    clearTimeout(obUserTimer)
    obUserTimer = setTimeout(() => checkObUser(state.profile.username), 300)
  }
  const randBtn = el.querySelector('#obRandUser')
  if (randBtn) randBtn.onclick = async () => {
    usernameEditedManually = false
    state.profile.username = await findAvailableUsername(state.profile.firstName, state.profile.lastName)
    if (userInp) userInp.value = state.profile.username
    saveState()
    checkObUser(state.profile.username)
  }
  const obPlaceBtn = el.querySelector('#obPlaceQuizBtn')
  if (obPlaceBtn) obPlaceBtn.onclick = () => openLevelCalibrationModal(() => renderOnboarding())

  el.querySelectorAll('[data-obpathway]').forEach(btn => {
    btn.onclick = () => {
      const p = btn.dataset.obpathway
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
      saveState()
      renderOnboarding()
    }
  })
  const obBMel = el.querySelector('#obBirthMonth')
  if (obBMel) obBMel.onchange = e => { window._obBirthMonth = e.target.value; renderOnboarding() }
  const obBYel = el.querySelector('#obBirthYear')
  if (obBYel) obBYel.oninput = e => {
    window._obBirthYear = e.target.value.replace(/\D/g, '').slice(0, 4)
    e.target.value = window._obBirthYear
    if (window._obBirthYear.length === 4 || window._obBirthYear.length === 0) renderOnboarding()
  }
  const obReqP = el.querySelector('#obReqParentBtn')
  if (obReqP) obReqP.onclick = () => {
    const em = (el.querySelector('#obParentEmail')?.value || '').trim()
    if (!em || !em.includes('@')) return showToast('Enter a valid parent email')
    state.parentConsentEmail = em
    state.parentConsentPending = true
    saveState(); renderOnboarding()
    showToast('Consent request saved')
  }
  const obLocBtn = el.querySelector('#obLocalOnlyBtn')
  if (obLocBtn) obLocBtn.onclick = () => {
    state.role = 'student'
    state.accountOrigin = 'consumer'
    state.localOnlyGuest = true
    state.profile.firstName = ''
    state.profile.lastName = ''
    state.profile.username = ''
    state.profile.school = ''
    state.onboarded = true
    saveState()
    el.classList.remove('open')
    renderAll()
    showToast('Practicing locally (no data synced)')
  }
  el.querySelectorAll('[data-obsubj]').forEach(btn => {
    btn.onclick = () => {
      toggleTeacherSubject(btn.dataset.obsubj)
      const activeSet = new Set(state.profile.subjects || [])
      el.querySelectorAll('[data-obsubj]').forEach(b => b.classList.toggle('on', activeSet.has(b.dataset.obsubj)))
    }
  })
  const roomInp = el.querySelector('#obTeacherRoom')
  if (roomInp) roomInp.oninput = e => { state.profile.room = e.target.value; saveState() }

  el.querySelectorAll('[data-obstage]').forEach(btn => {
    btn.onclick = () => {
      state.profile.ageGroup = btn.dataset.obstage
      saveState()
      el.querySelectorAll('[data-obstage]').forEach(b => b.classList.toggle('on', b.dataset.obstage === state.profile.ageGroup))
    }
  })
  el.querySelectorAll('[data-obint]').forEach(btn => {
    btn.onclick = () => {
      toggleInterest(btn.dataset.obint)
      const activeSet = new Set(state.profile.interests || [])
      el.querySelectorAll('[data-obint]').forEach(b => b.classList.toggle('on', activeSet.has(b.dataset.obint)))
    }
  })

  if (onboardStep === 3 && !isIndividual) {
    bindSchoolPickerHandlers(el, () => renderOnboarding())
  }
  const nBtn = el.querySelector('#obNotifBtn')
  if (nBtn) nBtn.onclick = async () => { await requestNotifPermission(); renderOnboarding() }

  el.querySelector('#obBack').onclick = () => {
    if (onboardStep > -1) { onboardStep--; renderOnboarding() }
  }
  const obNextBtn = el.querySelector('#obNext')
  if (obNextBtn) obNextBtn.onclick = async () => {
    if (onboardStep === 0 && isIndividual && !obAgeReady) {
      showToast('Enter your birth month and year')
      return
    }
    if (onboardStep === 0 && state.profile.username) {
      const avail = await checkObUser(state.profile.username)
      if (!avail) {
        showToast(`@${state.profile.username} is already taken`)
        return
      }
    }
    if (onboardStep < totalSteps - 1) {
      onboardStep++
      renderOnboarding()
    } else {
      state.onboarded = true
      saveState()
      el.classList.remove('open')
      renderAll()
    }
  }
}

