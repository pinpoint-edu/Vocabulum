;(() => {
let deps = null

function init(d) {
  deps = d || {}
}

function openLevelCalibrationModal(onComplete) {
  if (!deps) return
  const { getState, saveState, renderAll, closeSheet, showToast, speakWord, highlightQuoteWord, ICONS, ms, escapeHtml } = deps
  const state = getState()
  const sheet = document.getElementById('sheet')
  const bd = document.getElementById('sheetBackdrop')
  const content = document.getElementById('sheetContent')
  sheet.classList.remove('tall', 'full', 'fullscreen', 'lock-scroll', 'fixed-scroll')
  bd.classList.remove('fullscreen-mode')

  // General-vocabulary bank (60 non-niche words across 6 tiers, balanced option lengths)
  const BANK = {
    Foundational: [
      { word: 'Curious', pos: 'adj.', q: 'Eager to know or learn something new', example: 'The curious student stayed after class to ask how the experiment worked.', opts: ['Eager to know or learn something new', 'Exhausted after a long afternoon walk', 'Moving quietly through a crowded room', 'Refusing to share supplies with others'] },
      { word: 'Generous', pos: 'adj.', q: 'Willing to give and share freely with others', example: 'Our neighbor was generous enough to lend us tools for the entire weekend.', opts: ['Willing to give and share freely with others', 'Nervous about speaking in front of a crowd', 'Always arriving several minutes behind schedule', 'Quick to lose patience over small mistakes'] },
      { word: 'Cautious', pos: 'adj.', q: 'Careful to avoid danger or mistakes', example: 'She was cautious when crossing the icy bridge after the storm.', opts: ['Careful to avoid danger or mistakes', 'Eager to take bold, unplanned chances', 'Speaking loudly enough to fill a hall', 'Restless and unable to sit in one spot'] },
      { word: 'Reliable', pos: 'adj.', q: 'Consistently dependable and trustworthy', example: 'He is a reliable friend who always shows up when he promises.', opts: ['Consistently dependable and trustworthy', 'Frequently changing plans at the last minute', 'Difficult to follow without written directions', 'Expensive to repair or replace after damage'] },
      { word: 'Grateful', pos: 'adj.', q: 'Feeling or showing thanks and appreciation', example: 'They were grateful for the extra time to finish their group project.', opts: ['Feeling or showing thanks and appreciation', 'Frustrated about an unexpected short delay', 'Interested in exploring an unfamiliar town', 'Worn out from working all afternoon outside'] },
      { word: 'Patient', pos: 'adj.', q: 'Able to wait calmly without getting frustrated', example: 'Learning a new skill takes patient practice every day.', opts: ['Able to wait calmly without getting frustrated', 'Rushing through every task as fast as possible', 'Forgetting important details from a short note', 'Speaking much louder than everyone else nearby'] },
      { word: 'Humble', pos: 'adj.', q: 'Modest and not boastful about achievements', example: 'Despite winning first place, he remained humble and thanked his teammates.', opts: ['Modest and not boastful about achievements', 'Loudly bragging about every small victory', 'Confused by simple everyday conversations', 'Quick to blame others when plans go wrong'] },
      { word: 'Eager', pos: 'adj.', q: 'Strongly wanting to do or have something', example: 'The whole group was eager to see how the prototype would perform.', opts: ['Strongly wanting to do or have something', 'Reluctant to join in a new conversation', 'Tired after staying up far past midnight', 'Uncertain which direction to walk next'] },
      { word: 'Polite', pos: 'adj.', q: 'Showing good manners and respect for others', example: 'A polite reminder at the start kept the discussion calm and friendly.', opts: ['Showing good manners and respect for others', 'Ignoring rules whenever nobody is looking', 'Speaking so fast that words blur together', 'Forgetting to bring materials to a meeting'] },
      { word: 'Steady', pos: 'adj.', q: 'Firmly fixed, balanced, and consistent', example: 'Keeping a steady pace helped her finish the five-mile run comfortably.', opts: ['Firmly fixed, balanced, and consistent', 'Shaking nervously before a big performance', 'Changing speed wildly every few minutes', 'Too slippery to stand on without support'] }
    ],
    Developing: [
      { word: 'Resilient', pos: 'adj.', q: 'Able to recover quickly from difficulties', example: 'Even after a tough loss, the resilient team came back stronger the next week.', opts: ['Able to recover quickly from difficulties', 'Speaking in a soft, barely audible voice', 'Fragile and likely to crack under pressure', 'Occurring on a fixed date once every year'] },
      { word: 'Abundant', pos: 'adj.', q: 'Existing in large amounts; more than enough', example: 'After the spring rains, wildflowers were abundant along the trail.', opts: ['Existing in large amounts; more than enough', 'Extremely uncommon and difficult to locate', 'Built from heavy layers of stone and metal', 'Quickly forgotten after only a brief visit'] },
      { word: 'Diligent', pos: 'adj.', q: 'Showing steady, careful effort in work', example: 'Her diligent note-taking made reviewing for the final exam much easier.', opts: ['Showing steady, careful effort in work', 'Working only while someone is watching closely', 'Easily distracted by minor background noise', 'Quick to give up whenever a task gets tricky'] },
      { word: 'Scarce', pos: 'adj.', q: 'In short supply and hard to find', example: 'Fresh drinking water became scarce during the long summer drought.', opts: ['In short supply and hard to find', 'Spread evenly across every single region', 'Worn down from years of heavy daily use', 'Packed away safely for the winter months'] },
      { word: 'Vivid', pos: 'adj.', q: 'Producing clear, bright mental images', example: 'He gave a vivid description of the sunset over the mountains.', opts: ['Producing clear, bright mental images', 'Faded and hard to picture accurately later', 'Subtle and barely noticeable from afar', 'Written in overly long, complex paragraphs'] },
      { word: 'Adaptable', pos: 'adj.', q: 'Able to adjust easily to new conditions', example: 'An adaptable schedule helped the club keep meeting despite the weather.', opts: ['Able to adjust easily to new conditions', 'Unwilling to consider any unfamiliar method', 'Delicate and likely to snap when bent slightly', 'Bound tightly to a strict step-by-step routine'] },
      { word: 'Thrifty', pos: 'adj.', q: 'Using money and resources carefully', example: 'Being thrifty with supplies let the art class fund an extra mural.', opts: ['Using money and resources carefully', 'Spending recklessly without checking prices', 'Borrowing items and forgetting to return them', 'Collecting rare objects for their high value'] },
      { word: 'Sincere', pos: 'adj.', q: 'Genuine, honest, and free from pretense', example: 'Her sincere apology immediately eased the tension between the partners.', opts: ['Genuine, honest, and free from pretense', 'Polished and rehearsed purely to impress', 'Unclear and open to wild misunderstandings', 'Delivered hastily without much forethought'] },
      { word: 'Frugal', pos: 'adj.', q: 'Economical and avoiding unnecessary waste', example: 'A frugal meal plan kept the camping trip well under budget.', opts: ['Economical and avoiding unnecessary waste', 'Lavish and overflowing with extra luxuries', 'Fragile enough to shatter if dropped once', 'Prepared hastily from leftover scraps only'] },
      { word: 'Versatile', pos: 'adj.', q: 'Able to serve many different purposes well', example: 'A good cast-iron skillet is versatile enough for baking or searing.', opts: ['Able to serve many different purposes well', 'Designed strictly for one narrow task only', 'Too heavy to carry across a short room', 'Difficult to clean after a single afternoon'] }
    ],
    Intermediate: [
      { word: 'Pragmatic', pos: 'adj.', q: 'Focused on practical results over theory', example: 'We took a pragmatic approach and fixed the biggest bottleneck first.', opts: ['Focused on practical results over theory', 'Overly emotional during a heated debate', 'Blurred and impossible to see clearly', 'Strictly committed to outdated traditions'] },
      { word: 'Candid', pos: 'adj.', q: 'Truthful, direct, and open in speech', example: 'I appreciated her candid feedback on how to tighten the presentation.', opts: ['Truthful, direct, and open in speech', 'Deliberately hiding the most awkward facts', 'Courteous yet stiffly formal in every reply', 'Puzzled by even the simplest instructions'] },
      { word: 'Ambiguous', pos: 'adj.', q: 'Open to more than one interpretation', example: 'The instructions were ambiguous, so half the class formatted the paper differently.', opts: ['Open to more than one interpretation', 'Stated with unmistakable, exact precision', 'Repeated several times for extra emphasis', 'Approved unanimously by everyone present'] },
      { word: 'Concise', pos: 'adj.', q: 'Expressing much clearly in few words', example: 'A concise summary on the first page saved everyone ten minutes of reading.', opts: ['Expressing much clearly in few words', 'Packed with unnecessary background stories', 'Delivered in a playful, lighthearted tone', 'Leaving out the most important conclusion'] },
      { word: 'Plausible', pos: 'adj.', q: 'Seeming reasonable, believable, or likely', example: 'His explanation for the missing keys sounded plausible enough to check.', opts: ['Seeming reasonable, believable, or likely', 'Clearly impossible right from the outset', 'Confirmed beyond any shadow of a doubt', 'Completely unrelated to the main question'] },
      { word: 'Tangible', pos: 'adj.', q: 'Real and concrete enough to measure', example: 'Higher attendance was the first tangible sign that the new schedule worked.', opts: ['Real and concrete enough to measure', 'Existing only as an unverified rumor', 'Far too fragile to pick up or inspect', 'Kept completely hidden from public view'] },
      { word: 'Coherent', pos: 'adj.', q: 'Logical, consistent, and clearly connected', example: 'Reordering the paragraphs turned rough notes into a coherent argument.', opts: ['Logical, consistent, and clearly connected', 'Scattered and jumping randomly across topics', 'Spoken too softly to hear from the back row', 'Dependent on outside help to stay upright'] },
      { word: 'Alleviate', pos: 'v.', q: 'To make pain or a problem less severe', example: 'Opening a second checkout line helped alleviate the midday crowd.', opts: ['To make pain or a problem less severe', 'To lift a heavy crate onto a high shelf', 'To ignore a warning until it grows worse', 'To split a single group into smaller teams'] },
      { word: 'Impartial', pos: 'adj.', q: 'Treating all sides fairly without bias', example: 'An impartial judge listens carefully to both arguments before deciding.', opts: ['Treating all sides fairly without bias', 'Favoring close friends over unfamiliar faces', 'Leaving a project only halfway completed', 'Refusing to answer any direct questions'] },
      { word: 'Scrutinize', pos: 'v.', q: 'To examine something closely and critically', example: 'Before signing the lease, they paused to scrutinize every single clause.', opts: ['To examine something closely and critically', 'To glance through a booklet in five seconds', 'To summarize a long chapter in two lines', 'To store old records inside a locked cabinet'] }
    ],
    Proficient: [
      { word: 'Ubiquitous', pos: 'adj.', q: 'Present or found everywhere at once', example: 'Smartphones have become ubiquitous in classrooms, cafes, and offices alike.', opts: ['Present or found everywhere at once', 'Buried deep beneath layers of earth', 'Surviving for only a few brief seconds', 'Too technical for a newcomer to grasp'] },
      { word: 'Mitigate', pos: 'v.', q: 'To make less severe, harmful, or painful', example: 'Planting trees along the street helped mitigate the summer heat.', opts: ['To make less severe, harmful, or painful', 'To argue forcefully in front of a panel', 'To duplicate another person\'s finished work', 'To accelerate a slow, gradual reaction'] },
      { word: 'Nuance', pos: 'n.', q: 'A subtle difference in meaning or tone', example: 'Reading the essay aloud revealed a nuance in tone that I had missed silently.', opts: ['A subtle difference in meaning or tone', 'A sharp disagreement between two sides', 'A rigid policy allowing zero exceptions', 'A brief recap placed at a chapter\'s end'] },
      { word: 'Corroborate', pos: 'v.', q: 'To confirm a statement with evidence', example: 'Two independent witnesses were able to corroborate her account of the event.', opts: ['To confirm a statement with evidence', 'To dispute a claim without offering proof', 'To postpone a final vote until next week', 'To draft a brand-new report from scratch'] },
      { word: 'Disparate', pos: 'adj.', q: 'Fundamentally different and distinct in kind', example: 'The committee brought together disparate viewpoints from across the community.', opts: ['Fundamentally different and distinct in kind', 'Nearly identical in shape, weight, and style', 'Anxious to finish before the final deadline', 'Operating smoothly without any disagreement'] },
      { word: 'Bolster', pos: 'v.', q: 'To strengthen, reinforce, or support', example: 'Adding concrete examples will bolster the main claim of your essay.', opts: ['To strengthen, reinforce, or support', 'To undermine a rival\'s growing confidence', 'To replace an aging framework entirely', 'To trace the origin of a strange rumor'] },
      { word: 'Exacerbate', pos: 'v.', q: 'To make a bad situation even worse', example: 'Interrupting during the debate only served to exacerbate the tension.', opts: ['To make a bad situation even worse', 'To calm a heated argument in seconds', 'To measure the exact depth of a river', 'To repeat a familiar story word for word'] },
      { word: 'Benevolent', pos: 'adj.', q: 'Well-meaning, kind, and charitable', example: 'A benevolent donor funded new instruments for the entire school band.', opts: ['Well-meaning, kind, and charitable', 'Bitter and resentful toward former peers', 'Indifferent to whether a project succeeds', 'Driven solely by short-term personal gain'] },
      { word: 'Tenacious', pos: 'adj.', q: 'Persistent and unwilling to let go easily', example: 'Her tenacious research uncovered an archived letter nobody had noticed.', opts: ['Persistent and unwilling to let go easily', 'Quick to lose interest after one setback', 'Cautious about expressing any firm view', 'Fragile and worn thin from constant handling'] },
      { word: 'Arduous', pos: 'adj.', q: 'Requiring great effort and tiring work', example: 'The final stretch up the rocky ridge was arduous but worth the view.', opts: ['Requiring great effort and tiring work', 'Effortless enough to finish in five minutes', 'Filled with unexpected twists and surprises', 'Repeated automatically on a daily timer'] }
    ],
    Advanced: [
      { word: 'Ephemeral', pos: 'adj.', q: 'Lasting for only a very short time', example: 'Morning fog over the valley is ephemeral, vanishing as soon as the sun rises.', opts: ['Lasting for only a very short time', 'Built to endure permanently without change', 'Sparking loud disagreement across a crowd', 'Connected to ancient historical records'] },
      { word: 'Equivocal', pos: 'adj.', q: 'Deliberately vague or open to two meanings', example: 'The spokesperson gave an equivocal answer that avoided committing to a date.', opts: ['Deliberately vague or open to two meanings', 'Balanced evenly in both weight and value', 'Spoken with blunt, unmistakable honesty', 'Simple to verify with a single quick check'] },
      { word: 'Fastidious', pos: 'adj.', q: 'Very attentive to accuracy and small details', example: 'The editor was fastidious about checking every citation before publication.', opts: ['Very attentive to accuracy and small details', 'Rushing through drafts without fixing errors', 'Indifferent toward structure or formal rules', 'Easily won over by casual compliments'] },
      { word: 'Laconic', pos: 'adj.', q: 'Using very few words; brief and terse', example: 'His laconic reply of "Done." told us everything we needed to know.', opts: ['Using very few words; brief and terse', 'Wandering off topic without making a point', 'Charged with intense, dramatic emotion', 'Overly polite and eager to apologize'] },
      { word: 'Ostentatious', pos: 'adj.', q: 'Showy and designed to impress others', example: 'They preferred a quiet dinner over an ostentatious celebration.', opts: ['Showy and designed to impress others', 'Modest, restrained, and quietly tasteful', 'Carefully organized on a narrow budget', 'Outdated and rarely seen in modern use'] },
      { word: 'Recalcitrant', pos: 'adj.', q: 'Stubbornly resistant to authority or rules', example: 'Even after several reminders, the recalcitrant hinge refused to close smoothly.', opts: ['Stubbornly resistant to authority or rules', 'Quick to cooperate with every suggestion', 'Prone to changing opinions every few days', 'Quietly watching events from the sidelines'] },
      { word: 'Capricious', pos: 'adj.', q: 'Given to sudden, unpredictable mood shifts', example: 'Spring weather in the mountains is capricious, swinging from sun to sleet.', opts: ['Given to sudden, unpredictable mood shifts', 'Steady and predictable from dawn to dusk', 'Generous with time and patient guidance', 'Carefully calculated weeks ahead of time'] },
      { word: 'Enervate', pos: 'v.', q: 'To drain someone of energy or vitality', example: 'Hours of humid heat began to enervate even the most seasoned hikers.', opts: ['To drain someone of energy or vitality', 'To spark a burst of sudden excitement', 'To rebuild a damaged structure from stone', 'To clarify a confusing technical diagram'] },
      { word: 'Obfuscate', pos: 'v.', q: 'To deliberately make unclear or confusing', example: 'Dense legal phrasing only seemed to obfuscate a very simple rule.', opts: ['To deliberately make unclear or confusing', 'To illuminate a topic with vivid examples', 'To verify every number against the ledger', 'To condense a long speech into one line'] },
      { word: 'Loquacious', pos: 'adj.', q: 'Tending to talk a great deal; chatty', example: 'Our loquacious tour guide filled the bus ride with local stories.', opts: ['Tending to talk a great deal; chatty', 'Silent and reluctant to speak a word', 'Strictly logical with zero digressions', 'Nervous about meeting unfamiliar guests'] }
    ],
    Mastery: [
      { word: 'Perspicacious', pos: 'adj.', q: 'Having sharp insight and quick judgment', example: 'Her perspicacious question cut straight to the flaw in the proposal.', opts: ['Having sharp insight and quick judgment', 'Refusing stubbornly to meet halfway', 'Remarkably open-handed with personal wealth', 'Hesitant and unsure which step comes next'] },
      { word: 'Magnanimous', pos: 'adj.', q: 'Generous and forgiving toward a rival', example: 'In a magnanimous gesture, the winner praised her opponent\'s strategy.', opts: ['Generous and forgiving toward a rival', 'Holding onto a bitter grudge for years', 'Obsessed with enforcing minor regulations', 'Speaking in a booming, theatrical voice'] },
      { word: 'Ineffable', pos: 'adj.', q: 'Too great or intense to put into words', example: 'Standing at the rim of the canyon brought a sense of ineffable calm.', opts: ['Too great or intense to put into words', 'Simple to capture in a single brief phrase', 'Likely to collapse under close inspection', 'Repeated so often that it loses all force'] },
      { word: 'Sycophant', pos: 'n.', q: 'Someone who flatters leaders to gain favor', example: 'A good leader prefers honest critics over a room full of sycophants.', opts: ['Someone who flatters leaders to gain favor', 'A person who prefers working completely alone', 'A scholar devoted to studying dead languages', 'A competitor who plays strictly by the rules'] },
      { word: 'Verisimilitude', pos: 'n.', q: 'The appearance of being true or realistic', example: 'Everyday dialogue gave the historical novel remarkable verisimilitude.', opts: ['The appearance of being true or realistic', 'A wild exaggeration meant for comic effect', 'A stark visual contrast between two shades', 'A dense catalog of unrelated minor facts'] },
      { word: 'Intransigent', pos: 'adj.', q: 'Unwilling to shift views or compromise', example: 'Talks stalled because both sides remained intransigent on the final clause.', opts: ['Unwilling to shift views or compromise', 'Ready to split the difference right away', 'Easily tripped up by specialized jargon', 'Shifting rapidly from one place to another'] },
      { word: 'Sanguine', pos: 'adj.', q: 'Optimistic and confident despite difficulty', example: 'Despite the rainy forecast, she remained sanguine about the outdoor concert.', opts: ['Optimistic and confident despite difficulty', 'Deeply skeptical of every hopeful claim', 'Exhausted from traveling across time zones', 'Careless with fragile glass instruments'] },
      { word: 'Abstruse', pos: 'adj.', q: 'Difficult to understand; deeply obscure', example: 'The professor translated an abstruse theory into an everyday analogy.', opts: ['Difficult to understand; deeply obscure', 'Plain enough for a child to follow easily', 'Widely quoted across popular magazines', 'Arranged neatly in alphabetical sequence'] },
      { word: 'Garrulous', pos: 'adj.', q: 'Excessively talkative about trivial matters', example: 'The garrulous barber turned a ten-minute trim into an hour of stories.', opts: ['Excessively talkative about trivial matters', 'Reserved and careful with every sentence', 'Eager to finish work ahead of schedule', 'Bitter about an old neighborhood dispute'] },
      { word: 'Pellucid', pos: 'adj.', q: 'Translucently clear in meaning or style', example: 'Her pellucid prose made even the densest policy memo a joy to read.', opts: ['Translucently clear in meaning or style', 'Clouded by tangents and vague metaphors', 'Written in a stiff, archaic legal dialect', 'Overloaded with dramatic exclamation marks'] }
    ]
  }

  const RECENT_KEY = 'vocabulum_cal_recent_v1'
  let recentWords = []
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    if (Array.isArray(parsed)) recentWords = parsed
  } catch {}
  const recentSet = new Set(recentWords.map(w => String(w || '').toLowerCase()))

  const pickFreshRandom = (arr, n) => {
    const fresh = arr.filter(x => !recentSet.has(x.word.toLowerCase())).sort(() => Math.random() - 0.5)
    const stale = arr.filter(x => recentSet.has(x.word.toLowerCase())).sort(() => Math.random() - 0.5)
    return [...fresh, ...stale].slice(0, n)
  }
  const checks = [
    ...pickFreshRandom(BANK.Foundational, 2).map(x => ({ ...x, level: 'Foundational' })),
    ...pickFreshRandom(BANK.Developing, 2).map(x => ({ ...x, level: 'Developing' })),
    ...pickFreshRandom(BANK.Intermediate, 2).map(x => ({ ...x, level: 'Intermediate' })),
    ...pickFreshRandom(BANK.Proficient, 2).map(x => ({ ...x, level: 'Proficient' })),
    ...pickFreshRandom(BANK.Advanced, 1).map(x => ({ ...x, level: 'Advanced' })),
    ...pickFreshRandom(BANK.Mastery, 1).map(x => ({ ...x, level: 'Mastery' }))
  ].sort(() => Math.random() - 0.5)

  try {
    const nextRecent = [...checks.map(c => c.word), ...recentWords].slice(0, 30)
    localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent))
  } catch {}

  let idx = 0
  let correct = 0
  let skipped = 0
  let showExample = true
  let lastCorrectSlot = -1
  let curShuffled = []
  let curShuffledIdx = -1

  const getShuffledOpts = (item, qIdx) => {
    if (curShuffledIdx === qIdx && curShuffled.length) return curShuffled
    let arr = [...item.opts].sort(() => Math.random() - 0.5)
    for (let tries = 0; tries < 10 && arr.indexOf(item.q) === lastCorrectSlot; tries++) {
      arr = [...item.opts].sort(() => Math.random() - 0.5)
    }
    if (arr.indexOf(item.q) === lastCorrectSlot) {
      const ci = arr.indexOf(item.q)
      const swapI = (ci + 1) % arr.length
      ;[arr[ci], arr[swapI]] = [arr[swapI], arr[ci]]
    }
    curShuffled = arr
    curShuffledIdx = qIdx
    return arr
  }

  const findSavedWordId = wordText => {
    const key = String(wordText || '').toLowerCase()
    const pw = (state.personalWords || []).find(w => String(w?.word || '').toLowerCase() === key)
    if (pw && (state.savedIds || []).includes(pw.id)) return pw.id
    return ''
  }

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
    const shuffled = getShuffledOpts(item, idx)
    const pct = Math.round((idx / checks.length) * 100)
    const isSavedWord = Boolean(findSavedWordId(item.word))
    const renderedEx = item.example
      ? (highlightQuoteWord ? highlightQuoteWord(item.example, item) : escapeHtml(item.example))
      : ''
    content.innerHTML = `
      <div class="prac-bar"><i style="width:${pct}%"></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="app-eyebrow">Placement Quiz · ${idx + 1} / ${checks.length}</div>
        <button class="sheet-icon-btn" id="calCloseBtn" aria-label="Close"><span class="ic">${ICONS.close}</span></button>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div style="display:flex;align-items:baseline;gap:8px;min-width:0;flex-wrap:wrap">
          <div class="serif" style="font-size:30px;line-height:1.15">${escapeHtml(item.word)}</div>
          <span class="app-pos" style="font-size:13px">${escapeHtml(item.pos || '')}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex:none">
          <button type="button" class="chip-btn ${state.slowAudio ? 'on' : ''}" id="calSlowBtn" title="Slow pronunciation (0.75x)" style="padding:6px 9px;font-size:11.5px;font-weight:700">0.75x</button>
          <button type="button" class="chip-btn ${isSavedWord ? 'on' : ''}" id="calSaveBtn" title="${isSavedWord ? 'Remove from Saved Vocab' : 'Save to My Vocab'}" style="padding:6px 10px;font-size:12px">
            ${ms ? ms(isSavedWord ? 'bookmark_added' : 'bookmark', 'ms-xs') : ''} ${isSavedWord ? 'Saved' : 'Vocab'}
          </button>
          <button type="button" class="speak-btn" id="calSpeakBtn" aria-label="Pronounce word" title="Listen">
            <span class="ic">${ICONS.speaker}</span>
          </button>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div class="app-pos">Pick the closest meaning (tap "I don't know" if unsure):</div>
        <button type="button" class="dk-inline-link" id="calExBtn" style="font-size:12px">${showExample ? 'Hide example' : 'Show example'}</button>
      </div>
      ${showExample && renderedEx ? `<div class="quote-box dk-nav-enter" style="margin:0;font-size:13.5px"><i>"${renderedEx}"</i></div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px">
        ${shuffled.map((o, i) => `<button class="quiz-opt" data-cal-opt="${i}" style="text-align:left">${escapeHtml(o)}</button>`).join('')}
        <button class="app-btn" id="calIdkBtn" type="button" style="width:100%;margin-top:2px;color:var(--mute)">I don't know</button>
      </div>
    `
    content.querySelector('#calCloseBtn').onclick = closeSheet
    const slowBtn = content.querySelector('#calSlowBtn')
    if (slowBtn) slowBtn.onclick = () => {
      state.slowAudio = !state.slowAudio
      window.VOCABULUM_AUDIO?.setSlowMode?.(state.slowAudio)
      saveState()
      slowBtn.classList.toggle('on', Boolean(state.slowAudio))
      showToast?.(state.slowAudio ? 'Slow audio (0.75x) on' : 'Normal audio speed')
    }
    const spkBtn = content.querySelector('#calSpeakBtn')
    if (spkBtn) spkBtn.onclick = () => speakWord?.(item.word, spkBtn)
    const saveBtn = content.querySelector('#calSaveBtn')
    if (saveBtn) saveBtn.onclick = () => {
      const existingId = findSavedWordId(item.word)
      if (existingId) {
        state.savedIds = (state.savedIds || []).filter(id => id !== existingId)
        state.personalWords = (state.personalWords || []).filter(w => w?.id !== existingId)
        saveState()
        renderAll()
        saveBtn.classList.remove('on')
        saveBtn.title = 'Save to My Vocab'
        saveBtn.innerHTML = `${ms ? ms('bookmark', 'ms-xs') : ''} Vocab`
        showToast?.(`Removed "${item.word}" from Vocab`)
        return
      }
      const key = item.word.toLowerCase()
      const wId = `cal-${key}-${Date.now()}`
      const newW = {
        id: wId,
        word: item.word,
        pos: item.pos || 'word',
        def: item.q,
        quote: item.example || '',
        synonyms: [],
        source: 'Placement Quiz',
        loc: item.level
      }
      if (!Array.isArray(state.personalWords)) state.personalWords = []
      if (!Array.isArray(state.savedIds)) state.savedIds = []
      state.personalWords.unshift(newW)
      if (!state.savedIds.includes(wId)) state.savedIds.unshift(wId)
      saveState()
      renderAll()
      saveBtn.classList.add('on')
      saveBtn.title = 'Remove from Saved Vocab'
      saveBtn.innerHTML = `${ms ? ms('bookmark_added', 'ms-xs') : ''} Saved`
      showToast?.(`Saved "${item.word}" to Vocab`)
    }
    const exBtn = content.querySelector('#calExBtn')
    if (exBtn) exBtn.onclick = () => {
      showExample = !showExample
      renderStep()
    }
    const advance = wasCorrect => {
      if (wasCorrect) correct++
      lastCorrectSlot = shuffled.indexOf(item.q)
      idx++
      showExample = true
      renderStep()
    }
    content.querySelector('#calIdkBtn').onclick = () => {
      skipped++
      advance(false)
    }
    content.querySelectorAll('[data-cal-opt]').forEach(btn => {
      btn.onclick = () => {
        const picked = shuffled[Number(btn.dataset.calOpt)]
        advance(picked === item.q)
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
