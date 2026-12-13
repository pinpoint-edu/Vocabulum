;(() => {
const BOOK_LIBRARY = {
  gatsby: {
    id: 'gatsby',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    grade: 'Grades 9–12',
    subject: 'ELA 9',
    chapters: 'Ch. 1 to 3',
    cover: 'assets/gatsby.jpg',
    words: [
      { id: 'supercilious', word: 'Supercilious', pos: 'adj.', def: 'Behaving or looking as though one thinks one is superior to others.', synonyms: ['arrogant', 'snobby', 'stuck-up', 'patronizing'], source: 'The Great Gatsby', loc: 'Chapter 1 · Page 7', chapter: 'Ch. 1', quote: '...with a rather hard mouth and a supercilious manner.', schedule: '8:00 AM', track: 'ela' },
      { id: 'feigned', word: 'Feigned', pos: 'adj.', def: 'Simulated or pretended; not sincere or genuine.', synonyms: ['fake', 'pretended', 'faked', 'acted'], source: 'The Great Gatsby', loc: 'Chapter 1 · Page 1', chapter: 'Ch. 1', quote: 'I have feigned sleep, preoccupation, or a hostile levity.', schedule: '4:00 PM', track: 'ela' },
      { id: 'epigram', word: 'Epigram', pos: 'n.', def: 'A pithy, clever, or satirical saying expressing an idea concisely.', synonyms: ['witty saying', 'one-liner', 'quip', 'proverb'], source: 'The Great Gatsby', loc: 'Chapter 1 · Page 4', chapter: 'Ch. 1', quote: 'Life is much more successfully looked at from a single window, after all.', schedule: '7:30 PM', track: 'ela' },
      { id: 'incredulous', word: 'Incredulous', pos: 'adj.', def: 'Unwilling or unable to believe something; showing disbelief.', synonyms: ['disbelieving', 'skeptical', 'doubtful', 'unconvinced'], source: 'The Great Gatsby', loc: 'Chapter 1 · Page 10', chapter: 'Ch. 1', quote: 'She looked at me with an incredulous smile across the table.', schedule: 'TOMORROW', track: 'ela' },
      { id: 'fractious', word: 'Fractious', pos: 'adj.', def: 'Irritable, quarrelsome, and difficult to control.', synonyms: ['grumpy', 'unruly', 'cranky', 'irritable'], source: 'The Great Gatsby', loc: 'Chapter 1 · Page 7', chapter: 'Ch. 1', quote: 'Not even the effeminate swank of his riding clothes could hide a fractious temper.', schedule: 'NEXT', track: 'ela' },
      { id: 'contiguous', word: 'Contiguous', pos: 'adj.', def: 'Sharing a common border; touching or right next to something.', synonyms: ['touching', 'adjacent', 'neighboring', 'side-by-side'], source: 'The Great Gatsby', loc: 'Chapter 2 · Page 24', chapter: 'Ch. 2', quote: 'The valley of ashes bounded one side of the contiguous road.', schedule: 'NEXT', track: 'ela' }
    ]
  },
  mice: {
    id: 'mice',
    title: 'Of Mice and Men',
    author: 'John Steinbeck',
    grade: 'Grades 9–10',
    subject: 'ELA 9',
    chapters: 'Ch. 1 to 3',
    cover: 'assets/mice.jpg',
    words: [
      { id: 'gaunt', word: 'Gaunt', pos: 'adj.', def: 'Lean and haggard, especially because of suffering, hunger, or age.', synonyms: ['thin', 'bony', 'worn-out', 'scrawny'], source: 'Of Mice and Men', loc: 'Chapter 1 · Page 3', chapter: 'Ch. 1', quote: 'A gaunt, sharp-featured man stepped out from the brush.', schedule: '8:00 AM', track: 'ela' },
      { id: 'recoil', word: 'Recoil', pos: 'v.', def: 'To suddenly spring or flinch back in fear, horror, or disgust.', synonyms: ['flinch', 'pull back', 'shrink', 'wince'], source: 'Of Mice and Men', loc: 'Chapter 2 · Page 29', chapter: 'Ch. 2', quote: 'Lennie recoiled from the sudden shout in the bunkhouse.', schedule: '4:00 PM', track: 'ela' },
      { id: 'solemn', word: 'Solemn', pos: 'adj.', def: 'Formal, dignified, and deeply serious in tone or manner.', synonyms: ['serious', 'grave', 'formal', 'sober'], source: 'Of Mice and Men', loc: 'Chapter 3 · Page 45', chapter: 'Ch. 3', quote: 'The room fell into a solemn quiet as everyone listened.', schedule: '7:30 PM', track: 'ela' },
      { id: 'fretful', word: 'Fretful', pos: 'adj.', def: 'Feeling or expressing distress, irritation, or anxious restlessness.', synonyms: ['worried', 'uneasy', 'restless', 'tense'], source: 'Of Mice and Men', loc: 'Chapter 3 · Page 51', chapter: 'Ch. 3', quote: 'His fretful pacing told George something was wrong.', schedule: 'TOMORROW', track: 'ela' }
    ]
  },
  mockingbird: {
    id: 'mockingbird',
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    grade: 'Grades 8–10',
    subject: 'ELA 9',
    chapters: 'Ch. 1 to 4',
    cover: 'assets/mockingbird.jpg',
    words: [
      { id: 'assuage', word: 'Assuage', pos: 'v.', def: 'To make an unpleasant feeling less intense; to ease or soothe.', synonyms: ['ease', 'calm', 'relieve', 'soothe'], source: 'To Kill a Mockingbird', loc: 'Chapter 1 · Page 3', chapter: 'Ch. 1', quote: 'When it healed, Jem’s fears of never being able to play football were assuaged.', schedule: '8:00 AM', track: 'ela' },
      { id: 'taciturn', word: 'Taciturn', pos: 'adj.', def: 'Reserved or uncommunicative in speech; saying very little.', synonyms: ['quiet', 'reserved', 'silent', 'tight-lipped'], source: 'To Kill a Mockingbird', loc: 'Chapter 1 · Page 5', chapter: 'Ch. 1', quote: 'Their father was a taciturn man who rarely spoke at supper.', schedule: '4:00 PM', track: 'ela' },
      { id: 'benevolent', word: 'Benevolent', pos: 'adj.', def: 'Well-meaning, kind, and genuinely helpful toward others.', synonyms: ['kind', 'caring', 'generous', 'warmhearted'], source: 'To Kill a Mockingbird', loc: 'Chapter 4 · Page 43', chapter: 'Ch. 4', quote: 'Miss Maudie’s benevolence extended to every child on the block.', schedule: '7:30 PM', track: 'ela' },
      { id: 'auspicious', word: 'Auspicious', pos: 'adj.', def: 'Suggesting a positive and successful future; favorable.', synonyms: ['promising', 'lucky', 'hopeful', 'favorable'], source: 'To Kill a Mockingbird', loc: 'Chapter 4 · Page 32', chapter: 'Ch. 4', quote: 'The remainder of my schooldays were no more auspicious than the first.', schedule: 'TOMORROW', track: 'ela' }
    ]
  },
  apbio: {
    id: 'apbio',
    title: 'AP Biology · Cell Transport',
    author: 'Campbell Biology',
    grade: 'Grades 10–12',
    subject: 'AP Biology',
    chapters: 'Unit 2 · Ch. 7–8',
    cover: 'assets/apbio.jpg',
    words: [
      { id: 'homeostasis', word: 'Homeostasis', pos: 'n.', def: 'The steady internal state a living cell or organism maintains despite outside changes.', synonyms: ['balance', 'stability', 'equilibrium', 'steady state'], source: 'AP Biology · Unit 2', loc: 'Chapter 7 · Section 2', chapter: 'Ch. 7', quote: 'Membrane transport proteins help cells maintain homeostasis in changing environments.', schedule: '8:00 AM', track: 'bio' },
      { id: 'osmosis', word: 'Osmosis', pos: 'n.', def: 'The movement of water molecules across a selectively permeable membrane toward higher solute concentration.', synonyms: ['water diffusion', 'water balance', 'seeping'], source: 'AP Biology · Unit 2', loc: 'Chapter 7 · Section 3', chapter: 'Ch. 7', quote: 'Osmosis controls whether a plant cell stays firm or wilts.', schedule: '4:00 PM', track: 'bio' },
      { id: 'catalyst', word: 'Catalyst', pos: 'n.', def: 'A substance that speeds up a chemical reaction without being consumed by it.', synonyms: ['accelerator', 'spark', 'booster', 'trigger'], source: 'AP Biology · Unit 2', loc: 'Chapter 8 · Section 4', chapter: 'Ch. 8', quote: 'Enzymes act as biological catalysts to lower activation energy.', schedule: '7:30 PM', track: 'bio' },
      { id: 'mitosis', word: 'Mitosis', pos: 'n.', def: 'Cell division in which one nucleus divides into two genetically identical nuclei.', synonyms: ['cell splitting', 'exact copying', 'division'], source: 'AP Biology · Unit 2', loc: 'Chapter 12 · Section 1', chapter: 'Ch. 12', quote: 'Growth and tissue repair rely on accurate mitosis.', schedule: 'TOMORROW', track: 'bio' }
    ]
  },
  nineteeneightyfour: {
    id: 'nineteeneightyfour',
    title: '1984',
    author: 'George Orwell',
    grade: 'Grades 11–12 / College',
    subject: 'ELA 11',
    chapters: 'Part 1 · Ch. 1–4',
    cover: 'assets/1984.jpg',
    words: [
      { id: 'ubiquitous', word: 'Ubiquitous', pos: 'adj.', def: 'Present, appearing, or found everywhere at the same time.', synonyms: ['everywhere', 'all-around', 'nonstop', 'constant'], source: '1984', loc: 'Part 1 · Ch. 1', chapter: 'Ch. 1', quote: 'The telescreen was ubiquitous inside every flat and hallway.', schedule: '8:00 AM', track: 'ela' },
      { id: 'orthodox', word: 'Orthodox', pos: 'adj.', def: 'Strictly following traditional, official, or generally accepted rules and beliefs.', synonyms: ['traditional', 'by-the-book', 'conventional', 'strict'], source: '1984', loc: 'Part 1 · Ch. 2', chapter: 'Ch. 2', quote: 'To stay safe, he practiced an outwardly orthodox expression.', schedule: '4:00 PM', track: 'ela' },
      { id: 'mutable', word: 'Mutable', pos: 'adj.', def: 'Able or likely to change; not fixed permanently.', synonyms: ['changeable', 'shifting', 'flexible', 'unstable'], source: '1984', loc: 'Part 1 · Ch. 3', chapter: 'Ch. 3', quote: 'In the Ministry of Truth, even the past was treated as mutable.', schedule: '7:30 PM', track: 'ela' }
    ]
  }
}

const INTEREST_OPTIONS = [
  { id: 'everyday', label: 'Everyday Life' },
  { id: 'business', label: 'Business' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'tech', label: 'Tech & Coding' },
  { id: 'medicine', label: 'Medicine' },
  { id: 'science', label: 'Science' },
  { id: 'law', label: 'Law & Debate' },
  { id: 'writing', label: 'Writing' },
  { id: 'finance', label: 'Finance' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'psychology', label: 'Psychology' },
  { id: 'design', label: 'Arts & Design' },
  { id: 'history', label: 'History' }
]

const makeWords = (interestId, label, items) => items.map(([word, pos, def, synonyms, quote], i) => ({
  id: `${interestId}-${word.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
  word,
  pos,
  def,
  synonyms,
  source: label,
  loc: label,
  quote: quote || '',
  schedule: i === 0 ? '8:00 AM' : i === 1 ? '4:00 PM' : i === 2 ? '7:30 PM' : 'NEXT',
  track: 'ind',
  interestId
}))

const INDEPENDENT_TRACKS = {
  everyday: {
    id: 'everyday',
    label: 'Everyday Life',
    words: makeWords('everyday', 'Everyday Life', [
      ['Pragmatic', 'adj.', 'Dealing with things sensibly and realistically based on what actually works.', ['practical', 'down-to-earth', 'realistic', 'sensible'], 'We took a pragmatic approach and fixed the biggest problem first.'],
      ['Eloquent', 'adj.', 'Fluent, clear, and persuasive in speaking or writing.', ['clear', 'expressive', 'fluent', 'well-spoken'], 'Her eloquent toast had everyone in the room smiling.'],
      ['Candid', 'adj.', 'Truthful and straightforward without sugarcoating.', ['honest', 'direct', 'open', 'blunt'], 'Thanks for the candid advice—it actually helped.'],
      ['Resilient', 'adj.', 'Able to recover quickly from setbacks or tough situations.', ['tough', 'adaptable', 'strong', 'bounce-back'], 'Resilient people treat mistakes as lessons instead of dead ends.'],
      ['Nuance', 'n.', 'A subtle difference in meaning, tone, or expression.', ['subtle detail', 'fine point', 'shade of meaning'], 'Text messages often lose the nuance of hearing someone’s voice.'],
      ['Ambiguous', 'adj.', 'Open to more than one interpretation; not completely clear.', ['unclear', 'vague', 'fuzzy', 'mixed'], 'His ambiguous reply left us guessing whether he was coming.'],
      ['Diligent', 'adj.', 'Showing steady, careful effort in what you do.', ['hardworking', 'thorough', 'dedicated', 'careful'], 'Diligent practice for ten minutes a day beats cramming once a week.'],
      ['Empathy', 'n.', 'The ability to understand and share what another person is feeling.', ['understanding', 'compassion', 'caring'], 'Good listeners lead with empathy before giving advice.'],
      ['Inevitable', 'adj.', 'Certain to happen; unavoidable.', ['unavoidable', 'bound to happen', 'certain'], 'With that many clouds rolling in, rain felt inevitable.'],
      ['Plausible', 'adj.', 'Seeming reasonable, believable, or likely to be true.', ['believable', 'reasonable', 'likely', 'possible'], 'Her explanation sounded plausible enough to check out.'],
      ['Tactful', 'adj.', 'Careful not to offend or upset others when dealing with sensitive topics.', ['polite', 'considerate', 'diplomatic', 'thoughtful'], 'He found a tactful way to point out the typo.'],
      ['Versatile', 'adj.', 'Able to adapt to many different tasks, roles, or uses.', ['flexible', 'adaptable', 'all-around', 'handy'], 'A versatile jacket works for both rain and chilly nights.'],
      ['Skeptical', 'adj.', 'Not easily convinced; having doubts or reservations.', ['doubtful', 'unsure', 'questioning', 'cautious'], 'She was skeptical of any app promising instant fluency overnight.'],
      ['Spontaneous', 'adj.', 'Happening naturally on impulse without prior planning.', ['unplanned', 'impulsive', 'spur-of-the-moment'], 'Our spontaneous road trip turned into the best weekend of summer.'],
      ['Meticulous', 'adj.', 'Showing extreme attention to detail; very careful and precise.', ['careful', 'detailed', 'precise', 'perfectionist'], 'He kept meticulous notes for every project he built.'],
      ['Aloof', 'adj.', 'Not friendly or forthcoming; cool and distant.', ['distant', 'detached', 'standoffish', 'cold'], 'The new neighbor seemed aloof at first, just shy.'],
      ['Tedious', 'adj.', 'Too long, slow, or dull; tiresome to repeat.', ['boring', 'repetitive', 'tiresome', 'dragging'], 'Copying each row by hand was tedious until we automated it.'],
      ['Substantial', 'adj.', 'Of considerable importance, size, or worth.', ['large', 'solid', 'meaningful', 'major'], 'They made substantial progress over a single weekend.'],
      ['Coherent', 'adj.', 'Logical, clear, and easy to follow as a whole.', ['clear', 'logical', 'well-organized', 'connected'], 'Take a breath and give me a coherent summary of what happened.'],
      ['Authentic', 'adj.', 'Genuine and real; true to one’s own personality or origin.', ['real', 'genuine', 'true', 'original'], 'People connect fastest with creators who stay authentic.']
    ])
  },
  business: {
    id: 'business',
    label: 'Business',
    words: makeWords('business', 'Business', [
      ['Lucrative', 'adj.', 'Producing a great deal of profit or steady financial return.', ['profitable', 'high-earning', 'rewarding'], 'Annual contracts created a lucrative, predictable revenue stream.'],
      ['Leverage', 'v.', 'To use an existing advantage or resource to maximum effect.', ['use', 'capitalize on', 'build on'], 'We can leverage our local pilot to reach nearby districts.'],
      ['Scalable', 'adj.', 'Able to grow smoothly to handle much larger demand without breaking.', ['expandable', 'ready to grow', 'flexible'], 'A lightweight web app is far more scalable than manual spreadsheets.'],
      ['Viable', 'adj.', 'Capable of working successfully; feasible in practice.', ['workable', 'practical', 'doable', 'realistic'], 'They tested three prototypes to find the most viable design.'],
      ['Incentive', 'n.', 'Something that motivates or encourages a specific action.', ['motivation', 'reward', 'reason', 'perk'], 'Cutting costs in half gives schools a strong incentive to switch.'],
      ['Bottleneck', 'n.', 'A point of congestion that slows down an entire process.', ['holdup', 'choke point', 'slowdown'], 'Manual data entry was the biggest bottleneck in their workflow.'],
      ['Consensus', 'n.', 'General agreement among a group of people.', ['agreement', 'common ground', 'shared view'], 'The team reached a consensus before locking in the launch date.'],
      ['Mitigate', 'v.', 'To make a risk, problem, or loss less severe.', ['reduce', 'lessen', 'soften', 'limit'], 'Keeping backups helps mitigate the risk of losing work.'],
      ['Overhead', 'n.', 'Ongoing expenses required to run a business, like rent or hosting.', ['operating costs', 'upkeep', 'fixed costs'], 'Low cloud overhead keeps margins healthy even at small scale.'],
      ['Retention', 'n.', 'The ability to keep customers or users coming back over time.', ['keeping users', 'stickiness', 'loyalty'], 'Daily reminders drove much stronger retention than weekly emails.'],
      ['Delegate', 'v.', 'To entrust a task or responsibility to another person.', ['assign', 'hand off', 'entrust'], 'Learning when to delegate frees up time for bigger decisions.'],
      ['Stakeholder', 'n.', 'Anyone who has an interest in or is affected by a project or decision.', ['key person', 'involved party', 'partner'], 'Teachers, students, and principals are all stakeholders in the rollout.'],
      ['Benchmark', 'n.', 'A standard or point of reference used to measure performance.', ['standard', 'baseline', 'measuring stick'], 'We used last semester’s quiz scores as our benchmark.'],
      ['Streamline', 'v.', 'To make a system or process simpler, faster, and more efficient.', ['simplify', 'speed up', 'clean up'], 'Auto-extraction streamlines a task that used to take teachers an hour.'],
      ['Traction', 'n.', 'Visible momentum or growing adoption of a product or idea.', ['momentum', 'early growth', 'pickup'], 'Word of mouth gave the app real traction within two weeks.'],
      ['Contingency', 'n.', 'A backup plan prepared for an unexpected event.', ['backup plan', 'Plan B', 'fallback'], 'Always keep a contingency plan in case the Wi-Fi drops during a pitch.']
    ])
  },
  marketing: {
    id: 'marketing',
    label: 'Marketing',
    words: makeWords('marketing', 'Marketing', [
      ['Compelling', 'adj.', 'Evoking strong interest, attention, or conviction.', ['convincing', 'persuasive', 'gripping', 'strong'], 'A clear before-and-after demo makes a compelling story.'],
      ['Resonate', 'v.', 'To connect deeply with an audience’s feelings or experiences.', ['click with', 'hit home', 'connect'], 'The zero-ads message resonated immediately with students.'],
      ['Positioning', 'n.', 'How a product is framed in customers’ minds compared to alternatives.', ['angle', 'framing', 'brand space'], 'Smart positioning separates a study tool from a cluttered ad site.'],
      ['Demographic', 'n.', 'A specific segment of a population defined by age, role, or habits.', ['audience group', 'age bracket', 'segment'], 'High school students are our primary launch demographic.'],
      ['Conversion', 'n.', 'Turning an interested visitor or free user into an active or paying customer.', ['sign-up', 'upgrade', 'follow-through'], 'Free teacher accounts made district conversion much easier.'],
      ['Differentiator', 'n.', 'A unique feature that sets a product apart from competitors.', ['standout feature', 'edge', 'unique trait'], 'Simpler synonyms on the lock screen are our clearest differentiator.'],
      ['Organic', 'adj.', 'Growing naturally through word of mouth rather than paid ads.', ['natural', 'word-of-mouth', 'unpaid'], 'Almost all of their early sign-ups were completely organic.'],
      ['Friction', 'n.', 'Any obstacle or extra step that makes an experience harder to complete.', ['hassle', 'roadblock', 'extra steps'], 'Removing account walls cuts onboarding friction in half.'],
      ['Narrative', 'n.', 'The cohesive story a brand or presenter tells around an idea.', ['story', 'message', 'throughline'], 'A tight narrative keeps judges locked in from slide one.'],
      ['Credibility', 'n.', 'The quality of being trusted and believed in.', ['trustworthiness', 'believability', 'authority'], 'Citing real district numbers gives your pitch instant credibility.'],
      ['Affinity', 'n.', 'A natural liking or sense of connection toward a brand or group.', ['connection', 'fondness', 'pull'], 'Clean design builds quiet affinity over time.'],
      ['Advocate', 'n.', 'Someone who actively recommends or supports a product or cause.', ['supporter', 'champion', 'promoter'], 'One enthusiastic teacher can become your best advocate in a school.'],
      ['Concise', 'adj.', 'Giving information clearly in just a few well-chosen words.', ['brief', 'short and clear', 'to-the-point'], 'Keep headlines concise so people read them in two seconds.']
    ])
  },
  tech: {
    id: 'tech',
    label: 'Tech & Coding',
    words: makeWords('tech', 'Tech & Coding', [
      ['Deterministic', 'adj.', 'Always producing the exact same output from the same starting input.', ['predictable', 'consistent', 'repeatable'], 'Deterministic builds prevent mysterious bugs between devices.'],
      ['Idempotent', 'adj.', 'Producing the same result whether an action runs once or multiple times.', ['safe to retry', 'repeatable', 'unchanging'], 'Make the save handler idempotent so double taps never duplicate entries.'],
      ['Latent', 'adj.', 'Existing in the background but not yet visible or active.', ['hidden', 'dormant', 'underlying'], 'A latent edge case only appeared when a user had zero saved words.'],
      ['Ephemeral', 'adj.', 'Lasting for only a very short time; temporary.', ['short-lived', 'temporary', 'brief'], 'Toast alerts are ephemeral—they fade out after two seconds.'],
      ['Asynchronous', 'adj.', 'Running independently in the background without blocking other tasks.', ['non-blocking', 'background', 'parallel'], 'Fetching school lists asynchronously keeps scrolling smooth.'],
      ['Modular', 'adj.', 'Built from independent, interchangeable pieces that work together.', ['swappable', 'piece-by-piece', 'cleanly split'], 'Keeping data and UI modular makes updates much faster.'],
      ['Deprecated', 'adj.', 'Still present for compatibility, but discouraged and scheduled for removal.', ['outdated', 'phased out', 'replaced'], 'Avoid deprecated browser APIs so the app keeps working next year.'],
      ['Heuristic', 'n.', 'A practical rule-of-thumb shortcut that gets a good result fast.', ['shortcut', 'rule of thumb', 'smart guess'], 'Extracting longer words is a fast local heuristic for reading passages.'],
      ['Latency', 'n.', 'The delay between triggering an action and seeing the response.', ['lag', 'delay', 'wait time'], 'Caching assets offline drops launch latency to nearly zero.'],
      ['Abstraction', 'n.', 'Hiding complex inner details behind a simpler, easier interface.', ['simplification', 'wrapper', 'clean layer'], 'A single render helper is a clean abstraction over raw DOM updates.'],
      ['Immutable', 'adj.', 'Unable to be changed once created.', ['unchangeable', 'fixed', 'locked'], 'Treating state snapshots as immutable prevents accidental side effects.'],
      ['Concurrency', 'n.', 'Handling multiple tasks overlapping in time cleanly.', ['multitasking', 'parallel work', 'juggling tasks'], 'Good concurrency keeps animations smooth while data loads.'],
      ['Redundant', 'adj.', 'Duplicated unnecessarily—or kept as an extra backup for reliability.', ['extra', 'duplicate', 'backup'], 'A second school-search mirror acts as a redundant fallback.'],
      ['Telemetry', 'n.', 'Automated measurements collected from a running system to spot issues.', ['diagnostics', 'usage metrics', 'health data'], 'Lightweight telemetry shows where users drop off without invading privacy.']
    ])
  },
  medicine: {
    id: 'medicine',
    label: 'Medicine',
    words: makeWords('medicine', 'Medicine', [
      ['Benign', 'adj.', 'Gentle, harmless, or not cancerous.', ['harmless', 'mild', 'safe'], 'The scan confirmed the lump was completely benign.'],
      ['Acute', 'adj.', 'Sharp, intense, or developing rapidly over a short period.', ['sudden', 'sharp', 'short-term'], 'Acute pain shows up fast, unlike chronic aches that build over years.'],
      ['Alleviate', 'v.', 'To make pain, stress, or symptoms less severe.', ['ease', 'relieve', 'reduce', 'soothe'], 'Rest and hydration help alleviate mild headaches.'],
      ['Triage', 'n.', 'Sorting patients or tasks by urgency so the most critical come first.', ['prioritizing', 'sorting by urgency', 'ranking'], 'Calm triage keeps an emergency room moving smoothly.'],
      ['Prognosis', 'n.', 'A doctor’s forecast of the likely course and outcome of a condition.', ['outlook', 'expected recovery', 'forecast'], 'With physical therapy, her prognosis for a full recovery is great.'],
      ['Chronic', 'adj.', 'Persisting for a long time or constantly recurring.', ['long-term', 'ongoing', 'lasting'], 'Consistent sleep habits can reduce chronic fatigue.'],
      ['Efficacy', 'n.', 'The ability of a treatment to produce the intended result.', ['effectiveness', 'success rate', 'power'], 'Clinical trials measure both safety and efficacy before approval.'],
      ['Pathogen', 'n.', 'A microorganism—like a bacterium or virus—that can cause disease.', ['germ', 'infectious agent', 'bug'], 'Washing hands stops most common pathogens from spreading.'],
      ['Remission', 'n.', 'A temporary or permanent decrease or disappearance of disease symptoms.', ['recovery phase', 'relief', 'clearing up'], 'The family celebrated five years in complete remission.'],
      ['Systemic', 'adj.', 'Affecting the entire body or system rather than just one spot.', ['body-wide', 'overall', 'widespread'], 'A fever is a systemic response to infection.'],
      ['Contraindication', 'n.', 'A specific reason a drug or procedure should not be used.', ['warning sign', 'do-not-use rule', 'red flag'], 'Always check for allergies or other contraindications first.'],
      ['Placebo', 'n.', 'An inactive substance used as a control to test a real treatment.', ['sugar pill', 'control dose', 'blank'], 'Researchers compared the new medicine against a placebo group.'],
      ['Prophylactic', 'adj.', 'Intended to prevent disease before it starts.', ['preventive', 'protective', 'precautionary'], 'Vaccines are one of the most effective prophylactic tools in medicine.']
    ])
  },
  science: {
    id: 'science',
    label: 'Science',
    words: makeWords('science', 'Science', [
      ['Empirical', 'adj.', 'Based on observation and experiment rather than pure theory.', ['observed', 'evidence-based', 'tested'], 'Empirical measurements settled the debate in one afternoon.'],
      ['Hypothesis', 'n.', 'A testable explanation proposed as a starting point for investigation.', ['educated guess', 'working theory', 'prediction'], 'A good hypothesis can be proven right or wrong by an experiment.'],
      ['Anomaly', 'n.', 'Something that deviates from what is standard, normal, or expected.', ['outlier', 'oddity', 'exception'], 'One unusually warm winter stood out as an anomaly on the graph.'],
      ['Equilibrium', 'n.', 'A state in which opposing forces or rates are evenly balanced.', ['balance', 'stability', 'even state'], 'Heat flows until both objects reach thermal equilibrium.'],
      ['Entropy', 'n.', 'A measure of disorder or randomness in a physical system.', ['disorder', 'randomness', 'chaos'], 'Left untouched, a tidy room naturally drifts toward higher entropy.'],
      ['Catalyze', 'v.', 'To cause or speed up a significant reaction or change.', ['spark', 'trigger', 'accelerate'], 'A small temperature shift can catalyze crystal formation.'],
      ['Correlate', 'v.', 'To have a mutual relationship where two measurements move together.', ['link up', 'connect', 'track together'], 'Higher vocabulary scores strongly correlate with reading comprehension.'],
      ['Inert', 'adj.', 'Chemically inactive; not readily reacting with other substances.', ['unreactive', 'still', 'inactive'], 'Neon is an inert gas that glows without burning.'],
      ['Permeable', 'adj.', 'Allowing liquids or gases to pass through.', ['porous', 'pass-through', 'absorbent'], 'Sandy soil is far more permeable to rainwater than clay.'],
      ['Synthesis', 'n.', 'Combining separate parts or elements to form a connected whole.', ['combining', 'blending', 'building together'], 'Photosynthesis is the synthesis of sugar using sunlight.'],
      ['Velocity', 'n.', 'The speed of something in a specific direction.', ['directional speed', 'pace', 'rate'], 'Even at constant speed, turning a corner changes your velocity.'],
      ['Falsifiable', 'adj.', 'Capable of being proven false through evidence or testing.', ['testable', 'disprovable', 'verifiable'], 'Scientific claims must be falsifiable to be tested seriously.'],
      ['Kinetic', 'adj.', 'Relating to or resulting from motion.', ['moving', 'motion-based', 'active'], 'A rolling skateboard carries kinetic energy.'],
      ['Phenomenon', 'n.', 'An observable event or fact, especially an unusual or remarkable one.', ['occurrence', 'event', 'happening'], 'The northern lights are a breathtaking atmospheric phenomenon.'],
      ['Spectrum', 'n.', 'A continuous range of values, colors, or ideas between two extremes.', ['range', 'scale', 'band'], 'Visible light is just one narrow slice of the electromagnetic spectrum.']
    ])
  },
  law: {
    id: 'law',
    label: 'Law & Debate',
    words: makeWords('law', 'Law & Debate', [
      ['Precedent', 'n.', 'An earlier decision or action that serves as a guide for later cases.', ['prior example', 'past ruling', 'benchmark'], 'That court decision set a precedent for every school district.'],
      ['Corroborate', 'v.', 'To confirm or give support to a statement, theory, or finding.', ['back up', 'confirm', 'verify'], 'Two eyewitnesses corroborated her timeline of events.'],
      ['Rebuttal', 'n.', 'A direct response aimed at disproving an opposing argument.', ['counterargument', 'comeback', 'pushback'], 'His calm rebuttal dismantled the weakest claim in thirty seconds.'],
      ['Stipulate', 'v.', 'To demand or specify a condition as part of an agreement.', ['require', 'specify', 'lay down'], 'The contract stipulates that student accounts remain free.'],
      ['Arbitrary', 'adj.', 'Based on random choice or whim rather than clear reason or rules.', ['random', 'unfair', 'without reason'], 'Grading rubrics prevent arbitrary point deductions.'],
      ['Jurisdiction', 'n.', 'The official authority to make legal decisions within an area.', ['authority', 'territory', 'reach'], 'Local zoning falls under city jurisdiction, not federal courts.'],
      ['Unanimous', 'adj.', 'Fully in agreement; shared by every single person involved.', ['100% agreed', 'united', 'all-in'], 'The jury returned a unanimous verdict after an hour.'],
      ['Fallacy', 'n.', 'A mistaken belief or flaw in reasoning that makes an argument invalid.', ['logic flaw', 'bad reasoning', 'myth'], 'Attacking the speaker instead of the point is a classic fallacy.'],
      ['Liability', 'n.', 'Legal responsibility for something, especially damages or debt.', ['responsibility', 'accountability', 'risk'], 'Clear safety waivers reduce unexpected liability.'],
      ['Substantiate', 'v.', 'To provide solid evidence proving the truth of a claim.', ['prove', 'back up', 'support'], 'Always substantiate bold statistics with a real source.'],
      ['Impartial', 'adj.', 'Treating all rivals or disputants equally; fair and unbiased.', ['fair', 'neutral', 'unbiased'], 'A good referee stays completely impartial on every call.']
    ])
  },
  writing: {
    id: 'writing',
    label: 'Writing',
    words: makeWords('writing', 'Writing', [
      ['Evocative', 'adj.', 'Bringing strong images, memories, or feelings vividly to mind.', ['vivid', 'moving', 'expressive'], 'One evocative sentence can set the mood for an entire chapter.'],
      ['Succinct', 'adj.', 'Briefly and clearly expressed without wasted words.', ['short and sharp', 'crisp', 'tight'], 'A succinct closing line hits harder than a rambling paragraph.'],
      ['Juxtapose', 'v.', 'To place two contrasting things side by side for effect.', ['contrast', 'set side by side', 'compare'], 'The author juxtaposed quiet farm life with loud city ambition.'],
      ['Subtext', 'n.', 'The underlying meaning or unspoken feeling beneath the literal words.', ['hidden meaning', 'between the lines', 'undertone'], 'Great dialogue relies on subtext instead of spelling everything out.'],
      ['Cadence', 'n.', 'The natural rhythm and flow of spoken or written sentences.', ['rhythm', 'flow', 'beat'], 'Reading your draft out loud immediately reveals its cadence.'],
      ['Cliché', 'n.', 'A phrase or idea so overused that it loses original impact.', ['overused phrase', 'worn-out line', 'trope'], 'Swap out clichés for one specific, real-life detail.'],
      ['Allegory', 'n.', 'A story whose characters and events symbolize a deeper moral or political meaning.', ['symbolic story', 'parable', 'metaphor tale'], 'Many classic novels work as both adventures and allegories.'],
      ['Verbose', 'adj.', 'Using more words than necessary; overly wordy.', ['wordy', 'long-winded', 'rambling'], 'Trimming verbose sentences makes your essay twice as readable.'],
      ['Poignant', 'adj.', 'Evoking a sharp sense of sadness, nostalgia, or emotional truth.', ['touching', 'heartfelt', 'moving'], 'The final letter was the most poignant moment in the book.'],
      ['Lucid', 'adj.', 'Expressed clearly and effortlessly easy to understand.', ['crystal clear', 'plain', 'easy to follow'], 'Her lucid explanation turned a confusing chapter into common sense.'],
      ['Motif', 'n.', 'A recurring image, sound, or idea that reinforces a story’s theme.', ['recurring theme', 'pattern', 'symbol'], 'The green light acts as a central motif throughout Gatsby.'],
      ['Hyperbole', 'n.', 'Intentional, obvious exaggeration used for emphasis or humor.', ['exaggeration', 'overstatement', 'tall talk'], 'Saying you have a million tabs open is everyday hyperbole.'],
      ['Syntax', 'n.', 'The arrangement of words and phrases to create well-formed sentences.', ['sentence structure', 'word order', 'phrasing'], 'Varying your syntax keeps paragraphs from sounding robotic.'],
      ['Tone', 'n.', 'The writer’s attitude or mood conveyed through word choice.', ['mood', 'voice', 'vibe'], 'Changing one adjective can shift a sentence’s entire tone.'],
      ['Epilogue', 'n.', 'A short closing section at the end of a book that wraps up what happens next.', ['afterword', 'ending note', 'wrap-up'], 'The epilogue jumped ten years ahead to show where they landed.'],
      ['Prose', 'n.', 'Ordinary written or spoken language without poetic meter or rhyme.', ['plain writing', 'everyday text', 'storytelling'], 'Clean, punchy prose beats fancy words every time.']
    ])
  },
  finance: {
    id: 'finance',
    label: 'Finance',
    words: makeWords('finance', 'Finance', [
      ['Compound', 'v.', 'To grow faster over time as gains earn additional gains.', ['snowball', 'multiply', 'build on itself'], 'Small habits and savings both compound dramatically over years.'],
      ['Liquidity', 'n.', 'How quickly an asset can be converted into cash without losing value.', ['cash access', 'flexibility', 'spendability'], 'Keeping an emergency fund gives you instant liquidity.'],
      ['Diversify', 'v.', 'To spread investments or efforts across different areas to lower risk.', ['spread out', 'mix up', 'balance'], 'Diversifying across industries protects you if one sector dips.'],
      ['Equity', 'n.', 'Ownership value in a company or property after subtracting debts.', ['ownership share', 'stake', 'net value'], 'Founders trade equity carefully when raising early funding.'],
      ['Volatility', 'n.', 'How sharply and unpredictably a price swings up and down.', ['price swings', 'instability', 'up-and-down'], 'Tech stocks often show higher volatility than utility companies.'],
      ['Appreciation', 'n.', 'An increase in the value of an asset over time.', ['value growth', 'rise in worth', 'gain'], 'Long-term appreciation matters more than daily market noise.'],
      ['Depreciation', 'n.', 'A gradual decrease in an asset’s value due to age or wear.', ['value drop', 'wear-down', 'loss in worth'], 'A brand-new car experiences its steepest depreciation in year one.'],
      ['Principal', 'n.', 'The original amount of money borrowed or invested before interest.', ['starting amount', 'base sum', 'initial money'], 'Paying extra toward principal cuts down total loan interest.'],
      ['Dividend', 'n.', 'A portion of a company’s profits paid out regularly to shareholders.', ['profit payout', 'share bonus', 'cash return'], 'Reinvesting dividends helps a portfolio grow automatically.'],
      ['Inflation', 'n.', 'A general rise in prices that reduces what each dollar can buy.', ['rising prices', 'cost creep', 'less buying power'], 'Inflation explains why movie tickets cost more than twenty years ago.'],
      ['Solvent', 'adj.', 'Having enough money and assets to pay all debts as they come due.', ['financially healthy', 'able to pay', 'stable'], 'Keeping costs lean kept the startup solvent from day one.'],
      ['Yield', 'n.', 'The income or return generated by an investment over time.', ['return', 'payout rate', 'earnings'], 'Compare the annual yield before picking a savings account.'],
      ['Fiduciary', 'n.', 'Someone legally required to act strictly in your financial best interest.', ['trusted advisor', 'sworn steward', 'guardian'], 'A fiduciary must recommend what helps you, not what pays them most.']
    ])
  },
  engineering: {
    id: 'engineering',
    label: 'Engineering',
    words: makeWords('engineering', 'Engineering', [
      ['Tolerance', 'n.', 'The allowable range of variation in a physical measurement or part.', ['margin of error', 'wiggle room', 'exactness limit'], 'Aerospace bolts are machined to razor-thin tolerances.'],
      ['Prototype', 'n.', 'An early working model built to test and refine a concept.', ['test model', 'first build', 'draft version'], 'A quick cardboard prototype caught the grip flaw in five minutes.'],
      ['Torque', 'n.', 'A twisting force that causes rotation around an axis.', ['twisting force', 'turning power', 'spin pull'], 'Electric motors deliver maximum torque the instant you press the pedal.'],
      ['Tensile', 'adj.', 'Relating to the ability of a material to withstand being pulled apart.', ['pull-strength', 'stretch resistance'], 'Steel cables have enormous tensile strength for suspension bridges.'],
      ['Calibrate', 'v.', 'To adjust and fine-tune an instrument so its readings are accurate.', ['tune', 'zero in', 'adjust'], 'Calibrate the scale before weighing tiny lab samples.'],
      ['Ergonomic', 'adj.', 'Designed to fit the human body comfortably and efficiently.', ['comfortable', 'hand-friendly', 'well-shaped'], 'An ergonomic controller prevents wrist fatigue during long sessions.'],
      ['Load-bearing', 'adj.', 'Supporting the weight of a structure above it.', ['weight-supporting', 'structural', 'main support'], 'Never knock down a wall without checking if it’s load-bearing.'],
      ['Resonance', 'n.', 'Amplified vibration when an object is pushed at its natural frequency.', ['matching vibration', 'echoing shake'], 'Bridge designers dampen wind resonance so decks stay rock-steady.'],
      ['Fatigue', 'n.', 'Weakening of a material caused by repeated stress cycles over time.', ['metal wear', 'stress cracking', 'wear-out'], 'Inspecting aircraft wings early catches metal fatigue long before failure.'],
      ['Iterative', 'adj.', 'Improving a design step-by-step through repeated testing and revision.', ['step-by-step', 'trial-and-refine', 'repeating'], 'Great engineering is iterative—build, test, learn, and refine.'],
      ['Schematic', 'n.', 'A clean diagram showing how parts of a circuit or system connect.', ['blueprint', 'wiring map', 'diagram'], 'Check the schematic before soldering the power pins.']
    ])
  },
  leadership: {
    id: 'leadership',
    label: 'Leadership',
    words: makeWords('leadership', 'Leadership', [
      ['Accountable', 'adj.', 'Willing to own your actions, decisions, and results.', ['responsible', 'answerable', 'owning it'], 'Strong captains hold themselves accountable before blaming anyone else.'],
      ['Decisive', 'adj.', 'Able to make clear decisions quickly and confidently.', ['firm', 'clear-headed', 'action-ready'], 'Decisive leadership keeps a group from stalling in circles.'],
      ['Empower', 'v.', 'To give someone the tools, trust, and confidence to take ownership.', ['enable', 'back up', 'trust with'], 'Good coaches empower players to make smart reads on the field.'],
      ['Integrity', 'n.', 'Doing the right thing consistently, even when nobody is watching.', ['honesty', 'character', 'strong values'], 'Reputation is built slowly through everyday integrity.'],
      ['Alignment', 'n.', 'Having everyone on a team pulling toward the exact same goal.', ['on the same page', 'in sync', 'united'], 'Five minutes of alignment saves five hours of rework.'],
      ['Initiative', 'n.', 'The drive to spot what needs doing and act without waiting to be asked.', ['self-starter drive', 'stepping up', 'go-getter spirit'], 'Showing initiative turns small roles into major opportunities.'],
      ['Stewardship', 'n.', 'Responsible care and management of something entrusted to you.', ['caretaking', 'responsible leadership', 'guardianship'], 'Good stewardship leaves a club stronger than you found it.'],
      ['Mentor', 'n.', 'An experienced, trusted advisor who guides someone’s growth.', ['guide', 'coach', 'role model'], 'A great mentor asks sharp questions instead of doing the work for you.'],
      ['Composure', 'n.', 'The ability to stay calm and steady under pressure.', ['coolness', 'poise', 'calm control'], 'Keeping your composure during tough Q&A wins instant respect.'],
      ['Catalyst', 'n.', 'A person or event that sparks positive energy and forward motion.', ['spark', 'igniter', 'driver'], 'Her optimism became the catalyst that turned the whole season around.'],
      ['Transparent', 'adj.', 'Open, honest, and clear about decisions and reasoning.', ['open', 'upfront', 'straightforward'], 'Being transparent about setbacks builds deeper trust than hiding them.'],
      ['Visionary', 'adj.', 'Thinking ahead with clear imagination about what could be built.', ['forward-thinking', 'big-picture', 'far-sighted'], 'Visionary plans still need small daily steps to become real.'],
      ['Resolve', 'n.', 'Firm determination to stick with a goal despite obstacles.', ['grit', 'determination', 'willpower'], 'Testing the prototype ten times showed real resolve.'],
      ['Rapport', 'n.', 'A warm, natural sense of mutual understanding and trust.', ['chemistry', 'good vibe', 'connection'], 'Genuine curiosity builds rapport faster than small talk.'],
      ['Defer', 'v.', 'To respectfully yield to someone else’s expertise or judgment.', ['hand over to', 'respect', 'yield to'], 'Smart leaders defer to the person closest to the problem.']
    ])
  },
  psychology: {
    id: 'psychology',
    label: 'Psychology',
    words: makeWords('psychology', 'Psychology', [
      ['Cognitive', 'adj.', 'Relating to mental processes like thinking, memory, and learning.', ['mental', 'thinking-based', 'brain-related'], 'Spaced reminders work with your brain’s natural cognitive rhythm.'],
      ['Bias', 'n.', 'A built-in mental shortcut or inclination that skews judgment.', ['mental slant', 'blind spot', 'prejudice'], 'Spotting your own confirmation bias makes you a sharper thinker.'],
      ['Intrinsic', 'adj.', 'Coming naturally from within rather than from outside rewards.', ['built-in', 'self-driven', 'inner'], 'Intrinsic curiosity lasts much longer than chasing points.'],
      ['Perception', 'n.', 'The way the brain interprets and makes sense of sensory information.', ['viewpoint', 'impression', 'how you see it'], 'Lighting and music subtly shape our perception of a room.'],
      ['Conditioning', 'n.', 'Learning an automatic response through repeated association or practice.', ['habit training', 'wiring in', 'learned response'], 'Checking your phone at every buzz is classic behavioral conditioning.'],
      ['Dissonance', 'n.', 'Mental discomfort from holding two conflicting beliefs or actions.', ['inner clash', 'mental tension', 'conflict'], 'Cognitive dissonance hits when your habits don’t match your goals.'],
      ['Neuroplasticity', 'n.', 'The brain’s lifelong ability to rewire and form new connections.', ['brain adaptability', 'rewiring ability'], 'Learning a new skill strengthens neuroplasticity at any age.'],
      ['Subconscious', 'adj.', 'Happening in the mind beneath full conscious awareness.', ['below the surface', 'automatic', 'unspoken'], 'Body language sends subconscious signals before you say a word.'],
      ['Introspective', 'adj.', 'Thoughtfully examining your own thoughts, motives, and feelings.', ['self-reflective', 'inward-looking', 'thoughtful'], 'Quiet walks often spark the most introspective ideas.'],
      ['Apathy', 'n.', 'A lack of interest, enthusiasm, or emotional energy.', ['indifference', 'numbness', 'not caring'], 'Burnout can disguise itself as sudden apathy toward things you love.'],
      ['Catharsis', 'n.', 'Emotional release and relief after letting out strong pent-up feelings.', ['emotional release', 'letting it out', 'relief'], 'Writing a rough draft honestly can bring real catharsis.'],
      ['Salient', 'adj.', 'Most noticeable, standout, or important in a given moment.', ['standout', 'eye-catching', 'key'], 'Simpler synonyms make new words immediately salient in memory.'],
      ['Heuristic', 'n.', 'A fast mental shortcut the brain uses to make quick decisions.', ['mental shortcut', 'gut rule', 'quick filter'], 'Heuristics save time, though they can occasionally mislead us.']
    ])
  },
  design: {
    id: 'design',
    label: 'Arts & Design',
    words: makeWords('design', 'Arts & Design', [
      ['Aesthetic', 'n.', 'A distinct visual style, look, and sensory feel.', ['visual vibe', 'look and feel', 'style'], 'Warm paper and serif type give the app a calm, timeless aesthetic.'],
      ['Hierarchy', 'n.', 'Arranging elements by size and contrast so the eye knows where to look first.', ['visual order', 'priority layout', 'ranking'], 'Clear typographic hierarchy makes a screen effortless to scan.'],
      ['Minimalist', 'adj.', 'Stripped down to only the essential elements with zero clutter.', ['simple', 'clean', 'uncluttered'], 'Minimalist interfaces let the content take center stage.'],
      ['Contrast', 'n.', 'A striking difference between light and dark, or big and small, that creates clarity.', ['pop', 'visual difference', 'sharpness'], 'Strong ink-on-paper contrast keeps text easy to read outdoors.'],
      ['Tactile', 'adj.', 'Designed to feel physical, responsive, and satisfying to touch.', ['touch-friendly', 'physical-feeling', 'hands-on'], 'Springy swipe gestures make digital cards feel tactile.'],
      ['Symmetry', 'n.', 'Balanced, mirror-like proportion across an axis or layout.', ['even balance', 'mirroring', 'harmony'], 'Subtle symmetry gives a logo quiet confidence.'],
      ['Palette', 'n.', 'A curated set of colors chosen to work harmoniously together.', ['color set', 'color scheme', 'tones'], 'A three-color palette feels more cohesive than a rainbow.'],
      ['Silhouette', 'n.', 'The dark outline or overall shape of an object against a lighter background.', ['outline', 'shape', 'profile'], 'Iconic logos are recognizable from their silhouette alone.'],
      ['Proportion', 'n.', 'The harmonious size relationship between parts of a whole.', ['scale balance', 'ratio', 'sizing'], 'Good spacing is really just thoughtful proportion.'],
      ['Curate', 'v.', 'To thoughtfully select and organize the best items for an experience.', ['hand-pick', 'select', 'put together'], 'Curating ten great words beats dumping a hundred random ones.'],
      ['Cohesive', 'adj.', 'Fitting together naturally so every part feels like it belongs.', ['unified', 'matching', 'consistent'], 'Shared fonts and colors keep every screen cohesive.']
    ])
  },
  history: {
    id: 'history',
    label: 'History',
    words: makeWords('history', 'History', [
      ['Epoch', 'n.', 'A major period of history marked by distinct events or changes.', ['era', 'age', 'chapter of history'], 'The printing press launched an entirely new epoch of literacy.'],
      ['Sovereignty', 'n.', 'Supreme, independent authority of a nation to govern itself.', ['self-rule', 'independence', 'full control'], 'Treaties define borders and mutual respect for sovereignty.'],
      ['Artifact', 'n.', 'An object made by humans that offers clues about an earlier time.', ['relic', 'historical object', 'piece of the past'], 'Even everyday pottery shards are valuable archaeological artifacts.'],
      ['Chronicle', 'n.', 'A detailed, factual account of events arranged in the order they happened.', ['timeline record', 'historical account', 'log'], 'Diaries often become the most vivid chronicles of daily life.'],
      ['Reformation', 'n.', 'A major movement to overhaul and improve an existing institution.', ['overhaul', 'renewal', 'major reform'], 'Periods of reformation often reshape education and law together.'],
      ['Archival', 'adj.', 'Preserved in official historical records or collections.', ['historic', 'from the records', 'preserved'], 'Archival photographs captured the town square a century ago.'],
      ['Legacy', 'n.', 'Something lasting handed down from an earlier era or person.', ['lasting mark', 'heritage', 'impact'], 'Public libraries remain one of the strongest legacies of civic investment.'],
      ['Turbulent', 'adj.', 'Characterized by conflict, rapid upheaval, or disorder.', ['stormy', 'chaotic', 'unsettled'], 'Economic shifts made the 1930s a turbulent decade.'],
      ['Diplomacy', 'n.', 'Managing relations between groups or nations through negotiation.', ['negotiation', 'peacemaking', 'tactful talks'], 'Quiet diplomacy often resolves standoffs before they escalate.'],
      ['Anachronism', 'n.', 'Something placed in the wrong historical time period.', ['time-period slip', 'out-of-era detail'], 'A wristwatch in a medieval movie is a classic anachronism.'],
      ['Catalyst', 'n.', 'An event that triggers a chain of major historical change.', ['turning point', 'spark', 'trigger'], 'New trade routes served as a catalyst for cultural exchange.'],
      ['Ideology', 'n.', 'A system of core beliefs and ideals that guides political or social action.', ['belief system', 'worldview', 'philosophy'], 'Understanding an era’s ideology explains why leaders made certain choices.']
    ])
  },
  elementary: {
    id: 'elementary',
    label: 'Elementary Starter',
    words: makeWords('elementary', 'Elementary Starter', [
      ['Curious', 'adj.', 'Eager to know or learn something new.', ['interested', 'wondering', 'inquisitive'], 'The curious puppy sniffed every corner of the yard.'],
      ['Enormous', 'adj.', 'Very large in size, quantity, or extent.', ['huge', 'giant', 'massive', 'big'], 'They built an enormous snow fort after school.'],
      ['Clever', 'adj.', 'Quick to understand, learn, and think of smart ideas.', ['smart', 'bright', 'sharp', 'quick'], 'She found a clever shortcut to finish the puzzle.'],
      ['Brave', 'adj.', 'Ready to face something scary or hard without giving up.', ['courageous', 'bold', 'fearless'], 'It was brave to speak in front of the whole class.'],
      ['Gentle', 'adj.', 'Kind, calm, and careful not to hurt anything.', ['soft', 'kind', 'tender', 'calm'], 'Use a gentle touch when holding a baby chick.'],
      ['Dazzling', 'adj.', 'So bright or impressive that it amazes you.', ['sparkling', 'brilliant', 'amazing'], 'The fireworks put on a dazzling show over the lake.'],
      ['Swift', 'adj.', 'Moving very fast and smoothly.', ['fast', 'quick', 'speedy'], 'A swift hawk glided across the open field.'],
      ['Generous', 'adj.', 'Happy to share and give to others.', ['giving', 'kind', 'unselfish'], 'It was generous of him to share his extra markers.'],
      ['Puzzled', 'adj.', 'Unable to understand something right away; confused.', ['confused', 'stumped', 'unsure'], 'Everyone looked puzzled by the riddle on the board.'],
      ['Sturdy', 'adj.', 'Strong and solidly built so it will not break easily.', ['strong', 'solid', 'tough'], 'They crossed the creek over a sturdy wooden bridge.'],
      ['Cheerful', 'adj.', 'Noticeably happy, bright, and full of good energy.', ['happy', 'sunny', 'upbeat'], 'Her cheerful wave brightened the whole hallway.'],
      ['Discover', 'v.', 'To find something new or learn something for the first time.', ['find', 'uncover', 'spot'], 'We walked the trail to discover where the stream began.']
    ])
  }
}

const SAMPLE_STUDENTS = [
  { name: 'Student 1', period: 'Period 2' },
  { name: 'Student 2', period: 'Period 2' },
  { name: 'Student 3', period: 'Period 2' },
  { name: 'Student 4', period: 'Period 2' }
]

const LEVEL_WORDS = {
  'Middle School': makeWords('middle', 'Middle School', [
    ['Persevere', 'v.', 'To keep trying even when something gets tough.', ['keep going', 'push through', 'stick with it'], 'She chose to persevere until she nailed the kickflip.'],
    ['Elaborate', 'v.', 'To explain something in more detail.', ['expand on', 'explain more', 'add detail'], 'Could you elaborate on why that experiment worked?'],
    ['Reluctant', 'adj.', 'Unwilling or hesitant to do something.', ['hesitant', 'unsure', 'slow to agree'], 'He was reluctant to jump into the freezing lake first.'],
    ['Vivid', 'adj.', 'Producing bright, clear, lifelike images in the mind.', ['bright', 'colorful', 'clear', 'lifelike'], 'Her vivid description made the storm feel real.'],
    ['Peculiar', 'adj.', 'Strange, unusual, or different from what you expect.', ['weird', 'odd', 'unusual'], 'A peculiar humming sound came from the old locker.'],
    ['Baffled', 'adj.', 'Completely confused or unable to figure something out.', ['stumped', 'confused', 'puzzled'], 'The magician’s final trick left the whole row baffled.'],
    ['Scarce', 'adj.', 'Hard to find; in very short supply.', ['rare', 'limited', 'running low'], 'Fresh water was scarce along the desert trail.'],
    ['Thrive', 'v.', 'To grow strong, healthy, and successful.', ['flourish', 'grow well', 'do great'], 'Some plants thrive in shade while others need full sun.'],
    ['Cautious', 'adj.', 'Careful to avoid mistakes or danger.', ['careful', 'watchful', 'wary'], 'Be cautious when walking across wet marble steps.'],
    ['Glimpse', 'n.', 'A very quick or brief look at something.', ['quick look', 'peek', 'flash'], 'We caught a glimpse of a deer before it darted into the trees.'],
    ['Humble', 'adj.', 'Not boastful; modest about your own achievements.', ['modest', 'down-to-earth', 'grounded'], 'Even after winning MVP, he stayed completely humble.'],
    ['Fragment', 'n.', 'A small piece broken off or left over from a whole.', ['piece', 'bit', 'shard'], 'They found a pottery fragment near the riverbank.'],
    ['Adapt', 'v.', 'To adjust smoothly to new conditions or changes.', ['adjust', 'fit in', 'shift'], 'Good teams adapt quickly when plans change.'],
    ['Determined', 'adj.', 'Firmly set on reaching a goal without backing down.', ['focused', 'driven', 'resolved'], 'She was determined to finish the book before Friday.'],
    ['Fierce', 'adj.', 'Intense, powerful, and full of energy.', ['intense', 'strong', 'bold'], 'A fierce wind rattled the gym doors during practice.'],
    ['Mysterious', 'adj.', 'Hard to explain or understand; full of intrigue.', ['secretive', 'puzzling', 'unknown'], 'A mysterious note was taped inside the library book.']
  ]),
  'College': makeWords('college', 'College', [
    ['Paradigm', 'n.', 'A foundational framework or model that shapes how a field thinks.', ['framework', 'model', 'worldview'], 'Smartphones created a new paradigm for daily learning.'],
    ['Cogent', 'adj.', 'Clear, logical, and deeply convincing in argument.', ['convincing', 'sharp', 'well-reasoned'], 'Her cogent thesis paper earned top marks in the seminar.'],
    ['Dichotomy', 'n.', 'A sharp division or contrast between two opposing things.', ['split', 'two-way contrast', 'divide'], 'There is a clear dichotomy between cramming and spaced recall.'],
    ['Disparate', 'adj.', 'Fundamentally different in kind; not easily compared.', ['unrelated', 'very different', 'mixed'], 'The course weaves together disparate sources from law and art.'],
    ['Equivocal', 'adj.', 'Open to multiple interpretations, often deliberately unclear.', ['ambiguous', 'hedging', 'noncommittal'], 'His equivocal answer left both sides thinking he agreed.'],
    ['Ameliorate', 'v.', 'To make a bad or unsatisfactory situation noticeably better.', ['improve', 'ease', 'fix up'], 'Early tutoring can ameliorate reading gaps before finals.'],
    ['Ostensible', 'adj.', 'Stated or appearing to be true, though not necessarily the real reason.', ['apparent', 'surface-level', 'claimed'], 'The ostensible goal was speed, though cost mattered just as much.'],
    ['Axiom', 'n.', 'A statement accepted as obviously true and used as a starting point.', ['core truth', 'basic rule', 'given'], 'In geometry, every proof builds upward from a few simple axioms.'],
    ['Pellucid', 'adj.', 'Translucently clear in style, meaning, or appearance.', ['crystal clear', 'pure', 'effortless'], 'Great professors write pellucid notes that demystify hard ideas.'],
    ['Pedagogical', 'adj.', 'Relating to the methods and craft of effective teaching.', ['teaching-focused', 'educational', 'instructional'], 'Simpler-synonym anchoring is a practical pedagogical technique.'],
    ['Ubiquity', 'n.', 'The state of being present everywhere at once.', ['being everywhere', 'all-around presence'], 'The ubiquity of phones makes micro-learning effortless.'],
    ['Nuanced', 'adj.', 'Characterized by subtle shades of meaning rather than oversimplification.', ['subtle', 'layered', 'thoughtful'], 'College debates reward nuanced arguments over hot takes.'],
    ['Pragmatism', 'n.', 'Judging ideas by their practical, real-world results.', ['practicality', 'realism', 'results-first'], 'Engineering pragmatism balances perfection against shipping on time.'],
    ['Synthesis', 'n.', 'Weaving multiple ideas or sources into one unified insight.', ['blending', 'bringing together', 'combination'], 'Strong essays go beyond summary to real synthesis.'],
    ['Conjecture', 'n.', 'An opinion or conclusion formed without complete proof yet.', ['guesswork', 'speculation', 'unproven idea'], 'Without survey data, that estimate is pure conjecture.'],
    ['Salience', 'n.', 'The quality of standing out clearly and grabbing attention.', ['prominence', 'standout factor', 'clarity'], 'Repetition increases the salience of newly learned vocabulary.']
  ]),
  'Adult': makeWords('adult', 'Adult', [
    ['Discernment', 'n.', 'The ability to judge people, choices, and situations wisely.', ['good judgment', 'sharp eye', 'wisdom'], 'Good discernment helps you spot real value from hype.'],
    ['Candor', 'n.', 'Open, honest, and sincere expression without games.', ['honesty', 'openness', 'straight talk'], 'Everyone appreciated her candor during the budget review.'],
    ['Prudent', 'adj.', 'Acting with care and thought for the future.', ['wise', 'careful', 'sensible'], 'Keeping an emergency cushion is always a prudent move.'],
    ['Expedite', 'v.', 'To make an action or process happen sooner or more smoothly.', ['speed up', 'fast-track', 'move along'], 'Sending the forms early helped expedite the approval.'],
    ['Amicable', 'adj.', 'Friendly and cooperative, especially when resolving a disagreement.', ['friendly', 'civil', 'peaceful'], 'Both neighbors reached an amicable agreement over the fence.'],
    ['Forthright', 'adj.', 'Direct, outspoken, and straightforward in speech.', ['direct', 'upfront', 'plain-spoken'], 'A forthright email saves three rounds of awkward follow-ups.'],
    ['Equanimity', 'n.', 'Calm mental steadiness, especially in a stressful situation.', ['calmness', 'poise', 'level-headedness'], 'He handled the flight cancellation with remarkable equanimity.'],
    ['Reciprocal', 'adj.', 'Given, felt, or done equally in return by both sides.', ['mutual', 'two-way', 'shared'], 'Healthy partnerships rely on reciprocal respect.'],
    ['Judicious', 'adj.', 'Showing good sense and careful judgment in decisions.', ['smart', 'well-judged', 'thoughtful'], 'A judicious use of time beats working twice as many hours.'],
    ['Brevity', 'n.', 'Clear, concise use of few words; short duration.', ['shortness', 'conciseness', 'keeping it brief'], 'Busy people always respect brevity in a message.'],
    ['Conscientious', 'adj.', 'Wishing to do your work or duty thoroughly and well.', ['thorough', 'reliable', 'careful'], 'A conscientious mechanic double-checks every bolt.'],
    ['Steadfast', 'adj.', 'Firm, loyal, and unwavering through ups and downs.', ['steady', 'loyal', 'rock-solid'], 'Her steadfast support made a huge difference all year.'],
    ['Temperament', 'n.', 'A person’s natural emotional style and way of reacting.', ['nature', 'disposition', 'personality'], 'His calm temperament makes him great in high-pressure rooms.'],
    ['Deference', 'n.', 'Polite, respectful consideration for someone else’s view or experience.', ['respect', 'courtesy', 'regard'], 'Out of deference to the host, everyone arrived on time.'],
    ['Tact', 'n.', 'Skill and sensitivity in handling tricky situations gracefully.', ['grace', 'diplomacy', 'thoughtfulness'], 'Saying no with tact keeps relationships strong.'],
    ['Resilience', 'n.', 'The capacity to bounce back stronger after hard seasons.', ['grit', 'toughness', 'bounce-back'], 'Everyday resilience is built one small challenge at a time.']
  ])
}

const DEFAULT_STATE = {
  onboarded: false,
  role: 'student',
  tab: 'home',
  detailWordId: null,
  activeClass: 'all',
  schoolConnected: false,
  districtContract: true,
  profile: {
    firstName: '',
    lastName: '',
    username: '',
    avatar: '',
    school: '',
    schoolCity: '',
    ageGroup: 'High School',
    careerTrack: 'everyday',
    interests: ['everyday', 'business']
  },
  lastActiveAt: 0,
  reminders: [
    { id: 'r1', time: '8:00 AM', topics: ['everyday', 'business'], enabled: true },
    { id: 'r2', time: '4:00 PM', topics: ['all'], enabled: true }
  ],
  remHistory: [],
  wordViews: {},
  savedIds: ['supercilious', 'feigned', 'epigram', 'incredulous', 'everyday-pragmatic'],
  recalledIds: ['supercilious', 'feigned'],
  deliveryMode: 'random',
  activeBookId: 'gatsby',
  customWords: [],
  neuralTts: false,
  neuralVoice: 'af_heart'
}

const WORD_META = {
  supercilious: { pron: 'soo-per-SIL-ee-us', root: 'Latin supercilium ("eyebrow") — raising an eyebrow in disdain' },
  feigned: { pron: 'FAYND', root: 'Latin fingere ("to shape or invent") — same root as fiction' },
  epigram: { pron: 'EP-ih-gram', root: 'Greek epigramma ("inscription") — short enough to carve in stone' },
  incredulous: { pron: 'in-KREJ-uh-lus', root: 'Latin in- ("not") + credere ("to believe")' },
  fractious: { pron: 'FRAK-shus', root: 'Latin fractio ("a breaking") — easily agitated or split apart' },
  contiguous: { pron: 'kun-TIG-yoo-us', root: 'Latin con- ("together") + tangere ("to touch")' },
  gaunt: { pron: 'GAWNT', root: 'Middle English gaunt ("slender, thin")' },
  recoil: { pron: 'rih-KOYL', root: 'Latin re- ("back") + culus — literally to draw back' },
  solemn: { pron: 'SOL-um', root: 'Latin sollemnis ("ceremonial, established")' },
  fretful: { pron: 'FRET-ful', root: 'Old English fretan ("to gnaw or eat away")' },
  assuage: { pron: 'uh-SWAYJ', root: 'Latin ad- + suavis ("sweet") — to soften something harsh' },
  taciturn: { pron: 'TAS-ih-turn', root: 'Latin tacere ("to be silent")' },
  benevolent: { pron: 'buh-NEV-uh-lunt', root: 'Latin bene ("well") + velle ("to wish")' },
  auspicious: { pron: 'aw-SPISH-us', root: 'Latin auspicium — reading favorable signs' },
  homeostasis: { pron: 'hoh-mee-oh-STAY-sis', root: 'Greek homoios ("similar") + stasis ("standing steady")' },
  osmosis: { pron: 'oz-MOH-sis', root: 'Greek osmos ("a push or thrust")' },
  catalyst: { pron: 'KAT-uh-list', root: 'Greek katalysis ("dissolution")' },
  mitosis: { pron: 'my-TOH-sis', root: 'Greek mitos ("thread")' },
  ubiquitous: { pron: 'yoo-BIK-wih-tus', root: 'Latin ubique ("everywhere")' },
  orthodox: { pron: 'OR-thuh-doks', root: 'Greek orthos ("straight/right") + doxa ("belief")' },
  mutable: { pron: 'MYOO-tuh-bul', root: 'Latin mutare ("to change")' },
  'everyday-pragmatic': { pron: 'prag-MAT-ik', root: 'Greek pragma ("deed, action") — focused on what works in practice' },
  'everyday-eloquent': { pron: 'EL-uh-kwunt', root: 'Latin e- ("out") + loqui ("to speak")' },
  'everyday-candid': { pron: 'KAN-did', root: 'Latin candidus ("bright, clear, unfiltered")' },
  'everyday-resilient': { pron: 'rih-ZIL-yunt', root: 'Latin re- ("back") + salire ("to leap")' },
  'everyday-nuance': { pron: 'NOO-ahns', root: 'French nuer ("to shade") — subtle shades of meaning' },
  'everyday-meticulous': { pron: 'muh-TIK-yoo-lus', root: 'Latin metus ("fear") — extra careful not to miss a detail' },
  'business-lucrative': { pron: 'LOO-kruh-tiv', root: 'Latin lucrum ("gain or profit")' },
  'business-mitigate': { pron: 'MIT-ih-gayt', root: 'Latin mitis ("mild, soft")' },
  'marketing-compelling': { pron: 'kum-PEL-ing', root: 'Latin com- + pellere ("to drive forward")' },
  'marketing-concise': { pron: 'kun-SYSS', root: 'Latin concidere ("to cut short")' },
  'tech-deterministic': { pron: 'dih-ter-muh-NIS-tik', root: 'Latin determinare ("to set exact bounds")' },
  'tech-idempotent': { pron: 'eye-DEM-poh-tunt', root: 'Latin idem ("same") + potens ("power")' },
  'tech-ephemeral': { pron: 'ih-FEM-er-ul', root: 'Greek ephemeros ("lasting only a day")' },
  'medicine-benign': { pron: 'bih-NYNE', root: 'Latin bene ("well") + genus ("born")' },
  'medicine-alleviate': { pron: 'uh-LEE-vee-ayt', root: 'Latin ad- + levis ("light in weight")' },
  'medicine-triage': { pron: 'tree-AHZH', root: 'French trier ("to sort or sift")' },
  'science-empirical': { pron: 'em-PEER-ih-kul', root: 'Greek empeiria ("experience, observation")' },
  'science-entropy': { pron: 'EN-truh-pee', root: 'Greek en- + trope ("transformation")' },
  'law-corroborate': { pron: 'kuh-ROB-uh-rayt', root: 'Latin cor- + robur ("oak, strength") — to strengthen a claim' },
  'writing-juxtapose': { pron: 'juk-stuh-POHZ', root: 'Latin juxta ("next to") + ponere ("to place")' },
  'writing-poignant': { pron: 'POYN-yunt', root: 'Latin pungere ("to prick or pierce") — emotionally sharp' },
  'design-aesthetic': { pron: 'es-THET-ik', root: 'Greek aisthetikos ("of sense perception")' },
  'history-anachronism': { pron: 'uh-NAK-ruh-niz-um', root: 'Greek ana- ("against") + chronos ("time")' }
}

window.VOCABULUM_DATA = { BOOK_LIBRARY, INDEPENDENT_TRACKS, LEVEL_WORDS, SAMPLE_STUDENTS, DEFAULT_STATE, WORD_META, INTEREST_OPTIONS }
})()
