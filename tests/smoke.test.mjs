// Core end-to-end smoke test for Vocabulum:
//   login -> create class -> add word -> delete word -> delete class (cascade) -> role switch
// Runs headless against real index.html + built bundles in JSDOM with an in-memory DB stub.

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function createMockDb() {
  let authedUser = null
  let authCb = null
  let remoteState = null
  const publishedClasses = new Map()
  const deletedClassIds = []
  const pushedStates = []

  return {
    _calls: { publishedClasses, deletedClassIds, pushedStates },
    isAuthenticated: () => Boolean(authedUser),
    getUser: () => authedUser,
    initAuth: async cb => { authCb = cb; if (cb) cb(authedUser) },
    onPasswordRecovery: () => {},
    signIn: async (email, password) => {
      if (!email || password.length < 6) return { error: 'Invalid credentials' }
      authedUser = { id: 'test-teacher-uid', email }
      remoteState = {
        role: 'teacher',
        onboarded: true,
        profile: { firstName: 'Test', lastName: 'Teacher', username: 'testteacher', school: 'Test High' },
        teacherClasses: [],
        assignedBooks: [],
        customWords: [],
        customSets: []
      }
      if (authCb) authCb(authedUser)
      return { user: authedUser }
    },
    signOut: async () => { authedUser = null },
    pullUserState: async () => (remoteState ? structuredClone(remoteState) : null),
    pushUserState: async st => {
      remoteState = structuredClone(st)
      pushedStates.push(st.role)
      return { ok: true }
    },
    schedulePushState: () => {},
    getAdminStatus: async () => ({ isOwner: true, isPlatformAdmin: true, isDistrictAdmin: false, districtSchool: '' }),
    makeJoinCode: () => 'TST101',
    publishTeacherClass: async (cls, books, words, school, sets) => {
      publishedClasses.set(cls.id, { cls, books, words, school, sets })
      return { ok: true, id: cls.id }
    },
    deleteTeacherClass: async classId => {
      const id = typeof classId === 'string' ? classId : classId?.id
      deletedClassIds.push(id)
      publishedClasses.delete(id)
      return { ok: true }
    },
    getRemoteClassId: cls => cls?.remoteId || cls?.id || '',
    fetchClassRoster: async () => [],
    fetchCoTaughtClasses: async () => [],
    subscribeToTeacherRosters: () => () => {},
    getKnownAccounts: () => [],
    rememberKnownAccount: () => {},
    forgetKnownAccount: () => {},
    saveCurrentSessionToVault: () => {},
    isPasskeySupported: () => false,
    listPasskeys: async () => [],
    peekCachedExample: async () => null,
    generateWordExamples: async () => ({ ok: true, results: {} }),
    syncWordProgress: async () => ({ ok: true })
  }
}

async function bootApp(urlPath = '/login') {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi, '')

  const dom = new JSDOM(html, {
    url: `https://v.demopendium.org${urlPath}`,
    runScripts: 'dangerously',
    pretendToBeVisual: true
  })

  const { window } = dom
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 820, configurable: true })
  window.structuredClone = globalThis.structuredClone
  window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })
  window.scrollTo = () => {}
  window.requestAnimationFrame = cb => setTimeout(cb, 0)
  window.cancelAnimationFrame = id => clearTimeout(id)
  window.fetch = async () => ({ ok: false, json: async () => ({}), text: async () => '' })
  window.confirm = () => true

  const mockDb = createMockDb()
  window.VOCABULUM_DB = mockDb

  const scriptOrder = [
    'data.js',
    'wordmark.js',
    'audio.js',
    'schools.js',
    'quiz.js',
    'books.js',
    'legal.js',
    'classroom.js',
    'modals.js',
    'desktop.js',
    'app.js'
  ]
  for (const f of scriptOrder) {
    window.eval(fs.readFileSync(path.join(root, f), 'utf8'))
  }

  // Wait for async init() microtasks
  await new Promise(r => setTimeout(r, 40))
  return { dom, window, document: window.document, mockDb }
}

const tick = (ms = 25) => new Promise(r => setTimeout(r, ms))

test('core smoke flow: login -> create class -> add word -> delete word -> delete class', async () => {
  const { dom, window, document, mockDb } = await bootApp('/login')
  try {
    // 1. Login on desktop entry screen
    const emailInp = document.querySelector('#dkEntEmail')
    const passInp = document.querySelector('#dkEntPass')
    const signInBtn = document.querySelector('#dkEntSignIn')
    assert.ok(emailInp && passInp && signInBtn, 'login form should render at /login')

    emailInp.value = 'teacher@example.edu'
    passInp.value = 'supersecret123'
    signInBtn.click()
    await tick(60)

    assert.equal(mockDb.isAuthenticated(), true, 'user should be authenticated after sign in')
    const addClsBtn = document.querySelector('#dkAddClsBtn')
    assert.ok(addClsBtn, 'teacher All Classes view with #dkAddClsBtn should render after login')

    // 2. Create class via wizard
    addClsBtn.click()
    await tick(20)
    const clsNameInp = document.querySelector('#wizClsName')
    assert.ok(clsNameInp, 'Create Class wizard step 1 should open')
    clsNameInp.value = 'Honors English 10'
    clsNameInp.dispatchEvent(new window.Event('input', { bubbles: true }))
    document.querySelector('#wizNextBtn').click() // step 0 -> 1
    await tick(10)
    document.querySelector('#wizNextBtn').click() // step 1 -> 2
    await tick(10)
    document.querySelector('#wizNextBtn').click() // step 2 -> Create Class
    await tick(40)

    const savedAfterCreate = JSON.parse(window.localStorage.getItem('vocabulum_pwa_v2'))
    assert.equal(savedAfterCreate.teacherClasses.length, 1, 'one class should exist in state')
    const clsId = savedAfterCreate.teacherClasses[0].id
    assert.equal(savedAfterCreate.teacherClasses[0].name, 'Honors English 10')
    assert.ok(mockDb._calls.publishedClasses.has(clsId), 'created class should publish to DB')

    // 3. Open the class and add a word in Add Words tab
    const openClsCard = document.querySelector(`[data-dk-opencls="${clsId}"]`)
    assert.ok(openClsCard, 'new class card should render')
    openClsCard.click()
    await tick(30)

    const wordsTabBtn = document.querySelector('[data-dk-clstab="words"]')
    assert.ok(wordsTabBtn, 'Add Words sub-tab should render inside class view')
    wordsTabBtn.click()
    await tick(30)

    const openAddWordBtn = document.querySelector('#dkOpenAddClsWordModal')
    assert.ok(openAddWordBtn, '+ Add Word button should render in Class Words header')
    openAddWordBtn.click()
    await tick(30)

    const wInp = document.querySelector('#dkClsWWord')
    const dInp = document.querySelector('#dkClsWDef')
    const qInp = document.querySelector('#dkClsWQuote')
    const addWordBtn = document.querySelector('#dkClsAddWordBtn')
    assert.ok(wInp && dInp && addWordBtn, 'Add Word modal form should render')

    wInp.value = 'Pragmatic'
    dInp.value = 'Dealing with things sensibly and realistically.'
    qInp.value = 'She took a pragmatic approach to the group project.'
    addWordBtn.click()
    await tick(40)

    const savedAfterAdd = JSON.parse(window.localStorage.getItem('vocabulum_pwa_v2'))
    assert.equal(savedAfterAdd.customWords.length, 1, 'word should be added to customWords')
    assert.equal(savedAfterAdd.customWords[0].word, 'Pragmatic')
    assert.equal(savedAfterAdd.customWords[0].classId, clsId)

    const wordId = savedAfterAdd.customWords[0].id
    const delWordBtn = document.querySelector(`[data-dk-delclsword="${wordId}"]`)
    assert.ok(delWordBtn, 'added word should appear immediately with delete button')

    // 4. Delete word and verify immediate UI removal (regression test for v1.2.56)
    delWordBtn.click()
    await tick(30)
    assert.equal(document.querySelector(`[data-dk-delclsword="${wordId}"]`), null, 'deleted word should disappear from DOM immediately')
    const savedAfterDelWord = JSON.parse(window.localStorage.getItem('vocabulum_pwa_v2'))
    assert.equal(savedAfterDelWord.customWords.length, 0, 'deleted word should be removed from state')

    // Add another word so we verify cascading delete on class deletion
    document.querySelector('#dkOpenAddClsWordModal').click()
    await tick(20)
    document.querySelector('#dkClsWWord').value = 'Ephemeral'
    document.querySelector('#dkClsWDef').value = 'Lasting for a very short time.'
    document.querySelector('#dkClsAddWordBtn').click()
    await tick(40)
    assert.equal(JSON.parse(window.localStorage.getItem('vocabulum_pwa_v2')).customWords.length, 1)

    // 5. Delete class and verify full cascade
    const delClsBtn = document.querySelector(`[data-dk-delcls="${clsId}"]`)
    assert.ok(delClsBtn, 'Delete Class button should exist')
    delClsBtn.click()
    await tick(40)

    const savedAfterDelCls = JSON.parse(window.localStorage.getItem('vocabulum_pwa_v2'))
    assert.equal(savedAfterDelCls.teacherClasses.length, 0, 'class should be removed')
    assert.equal(savedAfterDelCls.customWords.length, 0, 'class words should cascade-delete with the class')
    assert.ok(mockDb._calls.deletedClassIds.includes(clsId), 'DB.deleteTeacherClass should be called')
  } finally {
    dom.window.close()
  }
})

test('phone quick settings: opens bottom sheet and switches theme icon', async () => {
  const { dom, window, document } = await bootApp('/login')
  try {
    // Sign in as teacher
    document.querySelector('#dkEntEmail').value = 'teacher@example.edu'
    document.querySelector('#dkEntPass').value = 'supersecret123'
    document.querySelector('#dkEntSignIn').click()
    await tick(60)

    // Switch viewport to phone size and open iOS Quick Settings
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true })
    window.dispatchEvent(new window.Event('resize'))
    await tick(30)

    const gearBtn = document.querySelector('#tOpenSettingsBtn')
    assert.ok(gearBtn, 'teacher phone Quick Settings gear button should render')
    gearBtn.click()
    await tick(30)

    const inkBtn = document.querySelector('[data-qs-icon="classic"]')
    assert.ok(inkBtn, 'Quick Settings sheet should render Ink icon theme option')
    assert.equal(document.querySelector('#qsSwitchRoleBtn'), null, 'dev role switch button should be removed')
    inkBtn.click()
    await tick(30)

    const saved = JSON.parse(window.localStorage.getItem('vocabulum_pwa_v2'))
    assert.equal(saved.appIcon, 'classic', 'tapping Ink icon should update state.appIcon')
  } finally {
    dom.window.close()
  }
})

test('one-tap practice sheet: exposes flashcards, recall quiz modes, and listen & spell', async () => {
  const { dom, window, document } = await bootApp('/login')
  try {
    document.querySelector('#dkEntEmail').value = 'teacher@example.edu'
    document.querySelector('#dkEntPass').value = 'supersecret123'
    document.querySelector('#dkEntSignIn').click()
    await tick(60)

    const QUIZ = window.VOCABULUM_QUIZ
    assert.equal(typeof QUIZ.openAudioSpelling, 'function', 'openAudioSpelling should be exported')
    const sampleWord = Object.values(window.VOCABULUM_DATA.LEVEL_WORDS)[0][0]
    QUIZ.openPracticeMenu([sampleWord.id], 'Test Deck')
    await tick(20)

    assert.ok(document.querySelector('#pickFlashcards'), 'Flashcards option should render')
    assert.ok(document.querySelector('#pickQuickQuiz'), 'Recall Quiz option should render')
    assert.ok(document.querySelector('[data-pm-qmode="context"]'), 'Fill-in-Blank pill toggle should render')
    assert.ok(document.querySelector('#pickSpell'), 'Listen & Spell option should render')

    // Launch Listen & Spell and verify spelling input + progressive letter hint render
    document.querySelector('#pickSpell').click()
    await tick(30)
    assert.ok(document.querySelector('#spInp'), 'Listen & Spell input should render')
    assert.ok(document.querySelector('#spSlowBtn'), '0.75x Slow button should render in Listen & Spell')
    const letterBtn = document.querySelector('#spLetterBtn')
    assert.ok(letterBtn, 'Reveal letter hint button should render')
    letterBtn.click()
    const letterBox = document.querySelector('#spLetterBox')
    assert.ok(letterBox && letterBox.textContent.startsWith(sampleWord.word[0]), 'Reveal letter should show first letter')
    await tick(220)
  } finally {
    dom.window.close()
  }
})

test('settings page: renders continuous sections, animates toggles in-place, and exposes legal links', async () => {
  const html = fs.readFileSync(path.join(root, 'settings.html'), 'utf8')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi, '')
  const dom = new JSDOM(html, { url: 'https://v.demopendium.org/settings', runScripts: 'dangerously', pretendToBeVisual: true })
  const { window } = dom
  const { document } = window
  try {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    window.structuredClone = globalThis.structuredClone
    window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })
    window.requestAnimationFrame = cb => setTimeout(cb, 0)
    window.cancelAnimationFrame = id => clearTimeout(id)
    window.fetch = async () => ({ ok: false, json: async () => ({}), text: async () => '' })
    const mockDb = createMockDb()
    mockDb.getStatusLabel = () => 'Local Only'
    mockDb.getAuthMethods = async () => ({ email: 'test@example.edu', identities: [] })
    mockDb.listSecurityEvents = async () => []
    window.VOCABULUM_DB = mockDb

    for (const f of ['data.js', 'wordmark.js', 'legal.js', 'settings.js']) {
      window.eval(fs.readFileSync(path.join(root, f), 'utf8'))
    }
    await tick(40)

    const secs = document.querySelectorAll('[data-set-sec]')
    assert.equal(secs.length, 7, 'Settings should render all 7 continuous sections on one page')
    const dysTog = document.querySelector('#setDyslexiaTog')
    assert.ok(dysTog, 'Dyslexia squircle toggle should render')
    dysTog.click()
    assert.ok(dysTog.classList.contains('on'), 'Toggle should update .on class in-place without destroying DOM node')
    assert.ok(document.querySelector('a[href="/privacy"]'), 'Privacy Policy link should render in About section')
    assert.ok(document.querySelector('a[href="/terms"]'), 'Terms of Service link should render in About section')
    assert.ok(document.querySelector('a[href="/about"]'), 'About Us link should render in About section')
  } finally {
    dom.window.close()
  }
})

test('admin console: boots as owner and renders all tabs including fullscreen Mail Center without errors', async () => {
  const html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi, '')
  const dom = new JSDOM(html, { url: 'https://v.demopendium.org/admin', runScripts: 'dangerously', pretendToBeVisual: true })
  const { window } = dom
  const { document } = window
  try {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true })
    window.structuredClone = globalThis.structuredClone
    window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })
    window.requestAnimationFrame = cb => setTimeout(cb, 0)
    window.cancelAnimationFrame = id => clearTimeout(id)
    window.fetch = async () => ({ ok: false, json: async () => ({}), text: async () => '' })
    const mockDb = createMockDb()
    await mockDb.signIn('owner@v.demopendium.org', 'supersecret123')
    mockDb.callAdminConsole = async ({ action }) => {
      if (action === 'list-mail') return { fromOptions: ['Vocabulum <noreply@v.demopendium.org>'], logs: [], resendRecent: [], received: [] }
      if (action === 'list-reports') return { reports: [] }
      if (action === 'list-districts') return { admins: [] }
      if (action === 'list-admins') return { admins: [{ email: 'owner@v.demopendium.org', is_owner: true }] }
      if (action === 'school-overview') return { school: 'Test High', classes: [], teachers: [], students: [], managedSchools: ['Test High'] }
      return { ok: true }
    }
    window.VOCABULUM_DB = mockDb

    for (const f of ['data.js', 'wordmark.js', 'schools.js', 'admin.js']) {
      window.eval(fs.readFileSync(path.join(root, f), 'utf8'))
    }
    await tick(60)

    assert.ok(document.querySelector('.dk-main.adm-mail-full'), 'Mail Center should render fullscreen edge-to-edge on desktop')
    const composeBtn = document.querySelector('#gmNewMsgBtn')
    assert.ok(composeBtn, 'Compose button should render in Mail Center toolbar')
    composeBtn.click()
    await tick(20)
    assert.ok(document.querySelector('#gmComposeDock'), 'Clicking Compose should open compose dock')

    for (const tabId of ['reports', 'districts', 'school', 'admins', 'dev']) {
      const btn = document.querySelector(`[data-atab="${tabId}"]`)
      assert.ok(btn, `Admin tab ${tabId} should exist`)
      btn.click()
      await tick(25)
    }
  } finally {
    dom.window.close()
  }
})
