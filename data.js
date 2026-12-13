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
      {
        id: 'supercilious',
        word: 'Supercilious',
        pos: 'adj.',
        def: 'Behaving or looking as though one thinks one is superior to others.',
        synonyms: ['arrogant', 'snobby', 'stuck-up', 'patronizing'],
        source: 'The Great Gatsby',
        loc: 'Chapter 1 · Page 7',
        chapter: 'Ch. 1',
        quote: '...with a rather hard mouth and a supercilious manner.',
        schedule: '8:00 AM',
        track: 'ela'
      },
      {
        id: 'feigned',
        word: 'Feigned',
        pos: 'adj.',
        def: 'Simulated or pretended; not sincere or genuine.',
        synonyms: ['fake', 'pretended', 'faked', 'acted'],
        source: 'The Great Gatsby',
        loc: 'Chapter 1 · Page 1',
        chapter: 'Ch. 1',
        quote: 'I have feigned sleep, preoccupation, or a hostile levity.',
        schedule: '4:00 PM',
        track: 'ela'
      },
      {
        id: 'epigram',
        word: 'Epigram',
        pos: 'n.',
        def: 'A pithy, clever, or satirical saying or remark expressing an idea concisely.',
        synonyms: ['witty saying', 'one-liner', 'quip', 'proverb'],
        source: 'The Great Gatsby',
        loc: 'Chapter 1 · Page 4',
        chapter: 'Ch. 1',
        quote: 'Life is much more successfully looked at from a single window, after all.',
        schedule: '7:30 PM',
        track: 'ela'
      },
      {
        id: 'incredulous',
        word: 'Incredulous',
        pos: 'adj.',
        def: 'Unwilling or unable to believe something; showing disbelief.',
        synonyms: ['disbelieving', 'skeptical', 'doubtful', 'unconvinced'],
        source: 'The Great Gatsby',
        loc: 'Chapter 1 · Page 10',
        chapter: 'Ch. 1',
        quote: 'She looked at me with an incredulous smile across the table.',
        schedule: 'TOMORROW',
        track: 'ela'
      },
      {
        id: 'fractious',
        word: 'Fractious',
        pos: 'adj.',
        def: 'Irritable, quarrelsome, and difficult to control.',
        synonyms: ['grumpy', 'unruly', 'cranky', 'irritable'],
        source: 'The Great Gatsby',
        loc: 'Chapter 1 · Page 7',
        chapter: 'Ch. 1',
        quote: 'Not even the effeminate swank of his riding clothes could hide a fractious temper.',
        schedule: 'NEXT',
        track: 'ela'
      },
      {
        id: 'contiguous',
        word: 'Contiguous',
        pos: 'adj.',
        def: 'Sharing a common border; touching or right next to something.',
        synonyms: ['touching', 'adjacent', 'neighboring', 'side-by-side'],
        source: 'The Great Gatsby',
        loc: 'Chapter 2 · Page 24',
        chapter: 'Ch. 2',
        quote: 'The valley of ashes bounded one side of the contiguous road.',
        schedule: 'NEXT',
        track: 'ela'
      }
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
      {
        id: 'gaunt',
        word: 'Gaunt',
        pos: 'adj.',
        def: 'Lean and haggard, especially because of suffering, hunger, or age.',
        synonyms: ['thin', 'bony', 'worn-out', 'scrawny'],
        source: 'Of Mice and Men',
        loc: 'Chapter 1 · Page 3',
        chapter: 'Ch. 1',
        quote: 'A gaunt, sharp-featured man stepped out from the brush.',
        schedule: '8:00 AM',
        track: 'ela'
      },
      {
        id: 'recoil',
        word: 'Recoil',
        pos: 'v.',
        def: 'To suddenly spring or flinch back in fear, horror, or disgust.',
        synonyms: ['flinch', 'pull back', 'shrink', 'wince'],
        source: 'Of Mice and Men',
        loc: 'Chapter 2 · Page 29',
        chapter: 'Ch. 2',
        quote: 'Lennie recoiled from the sudden shout in the bunkhouse.',
        schedule: '4:00 PM',
        track: 'ela'
      },
      {
        id: 'solemn',
        word: 'Solemn',
        pos: 'adj.',
        def: 'Formal, dignified, and deeply serious in tone or manner.',
        synonyms: ['serious', 'grave', 'formal', 'sober'],
        source: 'Of Mice and Men',
        loc: 'Chapter 3 · Page 45',
        chapter: 'Ch. 3',
        quote: 'The room fell into a solemn quiet as everyone listened.',
        schedule: '7:30 PM',
        track: 'ela'
      },
      {
        id: 'fretful',
        word: 'Fretful',
        pos: 'adj.',
        def: 'Feeling or expressing distress, irritation, or anxious restlessness.',
        synonyms: ['worried', 'uneasy', 'restless', 'tense'],
        source: 'Of Mice and Men',
        loc: 'Chapter 3 · Page 51',
        chapter: 'Ch. 3',
        quote: 'His fretful pacing told George something was wrong.',
        schedule: 'TOMORROW',
        track: 'ela'
      }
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
      {
        id: 'assuage',
        word: 'Assuage',
        pos: 'v.',
        def: 'To make an unpleasant feeling less intense; to ease or soothe.',
        synonyms: ['ease', 'calm', 'relieve', 'soothe'],
        source: 'To Kill a Mockingbird',
        loc: 'Chapter 1 · Page 3',
        chapter: 'Ch. 1',
        quote: 'When it healed, Jem’s fears of never being able to play football were assuaged.',
        schedule: '8:00 AM',
        track: 'ela'
      },
      {
        id: 'taciturn',
        word: 'Taciturn',
        pos: 'adj.',
        def: 'Reserved or uncommunicative in speech; saying very little.',
        synonyms: ['quiet', 'reserved', 'silent', 'tight-lipped'],
        source: 'To Kill a Mockingbird',
        loc: 'Chapter 1 · Page 5',
        chapter: 'Ch. 1',
        quote: 'Their father was a taciturn man who rarely spoke at supper.',
        schedule: '4:00 PM',
        track: 'ela'
      },
      {
        id: 'benevolent',
        word: 'Benevolent',
        pos: 'adj.',
        def: 'Well-meaning, kind, and genuinely helpful toward others.',
        synonyms: ['kind', 'caring', 'generous', 'warmhearted'],
        source: 'To Kill a Mockingbird',
        loc: 'Chapter 4 · Page 43',
        chapter: 'Ch. 4',
        quote: 'Miss Maudie’s benevolence extended to every child on the block.',
        schedule: '7:30 PM',
        track: 'ela'
      },
      {
        id: 'auspicious',
        word: 'Auspicious',
        pos: 'adj.',
        def: 'Suggesting a positive and successful future; favorable.',
        synonyms: ['promising', 'lucky', 'hopeful', 'favorable'],
        source: 'To Kill a Mockingbird',
        loc: 'Chapter 4 · Page 32',
        chapter: 'Ch. 4',
        quote: 'The remainder of my schooldays were no more auspicious than the first.',
        schedule: 'TOMORROW',
        track: 'ela'
      }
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
      {
        id: 'homeostasis',
        word: 'Homeostasis',
        pos: 'n.',
        def: 'The steady internal state a living cell or organism maintains despite outside changes.',
        synonyms: ['balance', 'stability', 'equilibrium', 'steady state'],
        source: 'AP Biology · Unit 2',
        loc: 'Chapter 7 · Section 2',
        chapter: 'Ch. 7',
        quote: 'Membrane transport proteins help cells maintain homeostasis in changing environments.',
        schedule: '8:00 AM',
        track: 'bio'
      },
      {
        id: 'osmosis',
        word: 'Osmosis',
        pos: 'n.',
        def: 'The movement of water molecules across a selectively permeable membrane toward higher solute concentration.',
        synonyms: ['water diffusion', 'water balance', 'seeping'],
        source: 'AP Biology · Unit 2',
        loc: 'Chapter 7 · Section 3',
        chapter: 'Ch. 7',
        quote: 'Osmosis controls whether a plant cell stays firm or wilts.',
        schedule: '4:00 PM',
        track: 'bio'
      },
      {
        id: 'catalyst',
        word: 'Catalyst',
        pos: 'n.',
        def: 'A substance that speeds up a chemical reaction without being consumed by it.',
        synonyms: ['accelerator', 'spark', 'booster', 'trigger'],
        source: 'AP Biology · Unit 2',
        loc: 'Chapter 8 · Section 4',
        chapter: 'Ch. 8',
        quote: 'Enzymes act as biological catalysts to lower activation energy.',
        schedule: '7:30 PM',
        track: 'bio'
      },
      {
        id: 'mitosis',
        word: 'Mitosis',
        pos: 'n.',
        def: 'Cell division in which one nucleus divides into two genetically identical nuclei.',
        synonyms: ['cell splitting', 'exact copying', 'division'],
        source: 'AP Biology · Unit 2',
        loc: 'Chapter 12 · Section 1',
        chapter: 'Ch. 12',
        quote: 'Growth and tissue repair rely on accurate mitosis.',
        schedule: 'TOMORROW',
        track: 'bio'
      }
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
      {
        id: 'ubiquitous',
        word: 'Ubiquitous',
        pos: 'adj.',
        def: 'Present, appearing, or found everywhere at the same time.',
        synonyms: ['everywhere', 'all-around', 'nonstop', 'constant'],
        source: '1984',
        loc: 'Part 1 · Ch. 1',
        chapter: 'Ch. 1',
        quote: 'The telescreen was ubiquitous inside every flat and hallway.',
        schedule: '8:00 AM',
        track: 'ela'
      },
      {
        id: 'orthodox',
        word: 'Orthodox',
        pos: 'adj.',
        def: 'Strictly following traditional, official, or generally accepted rules and beliefs.',
        synonyms: ['traditional', 'by-the-book', 'conventional', 'strict'],
        source: '1984',
        loc: 'Part 1 · Ch. 2',
        chapter: 'Ch. 2',
        quote: 'To stay safe, he practiced an outwardly orthodox expression.',
        schedule: '4:00 PM',
        track: 'ela'
      },
      {
        id: 'mutable',
        word: 'Mutable',
        pos: 'adj.',
        def: 'Able or likely to change; not fixed permanently.',
        synonyms: ['changeable', 'shifting', 'flexible', 'unstable'],
        source: '1984',
        loc: 'Part 1 · Ch. 3',
        chapter: 'Ch. 3',
        quote: 'In the Ministry of Truth, even the past was treated as mutable.',
        schedule: '7:30 PM',
        track: 'ela'
      }
    ]
  }
}

const INDEPENDENT_TRACKS = {
  general: {
    id: 'general',
    label: 'Everyday & Life',
    tagline: 'Practical advanced English for daily conversations and writing',
    words: [
      {
        id: 'pragmatic',
        word: 'Pragmatic',
        pos: 'adj.',
        def: 'Dealing with things sensibly and realistically, based on practical rather than theoretical considerations.',
        synonyms: ['practical', 'down-to-earth', 'realistic', 'sensible'],
        source: 'Independent · Everyday & Life',
        loc: 'Daily Track',
        quote: 'We took a pragmatic approach and fixed the biggest bottleneck first.',
        schedule: '8:00 AM',
        track: 'ind'
      },
      {
        id: 'eloquent',
        word: 'Eloquent',
        pos: 'adj.',
        def: 'Fluent, clear, and persuasive in speaking or writing.',
        synonyms: ['clear', 'expressive', 'fluent', 'well-spoken'],
        source: 'Independent · Everyday & Life',
        loc: 'Daily Track',
        quote: 'Her eloquent pitch won over every judge in the room.',
        schedule: '4:00 PM',
        track: 'ind'
      },
      {
        id: 'candid',
        word: 'Candid',
        pos: 'adj.',
        def: 'Truthful and straightforward; frank without being fake.',
        synonyms: ['honest', 'direct', 'open', 'blunt'],
        source: 'Independent · Everyday & Life',
        loc: 'Daily Track',
        quote: 'Thanks for the candid feedback—it actually helps.',
        schedule: '7:30 PM',
        track: 'ind'
      },
      {
        id: 'resilient',
        word: 'Resilient',
        pos: 'adj.',
        def: 'Able to recover quickly from setbacks, pressure, or difficult conditions.',
        synonyms: ['tough', 'adaptable', 'strong', 'bounce-back'],
        source: 'Independent · Everyday & Life',
        loc: 'Daily Track',
        quote: 'Resilient teams treat mistakes as data instead of dead ends.',
        schedule: 'TOMORROW',
        track: 'ind'
      }
    ]
  },
  business: {
    id: 'business',
    label: 'Business & Marketing',
    tagline: 'Sharper words for pitches, leadership, and client communication',
    words: [
      {
        id: 'pragmatic',
        word: 'Pragmatic',
        pos: 'adj.',
        def: 'Dealing with decisions sensibly and realistically based on results rather than hype.',
        synonyms: ['practical', 'realistic', 'sensible', 'grounded'],
        source: 'Independent · Business & Marketing',
        loc: 'Career Track',
        quote: 'A pragmatic pricing model keeps student features free while districts pay for automation.',
        schedule: '8:00 AM',
        track: 'ind'
      },
      {
        id: 'lucrative',
        word: 'Lucrative',
        pos: 'adj.',
        def: 'Producing a great deal of profit or steady financial return.',
        synonyms: ['profitable', 'high-earning', 'rewarding', 'worthwhile'],
        source: 'Independent · Business & Marketing',
        loc: 'Career Track',
        quote: 'Annual district contracts create a lucrative, predictable revenue stream.',
        schedule: '4:00 PM',
        track: 'ind'
      },
      {
        id: 'compelling',
        word: 'Compelling',
        pos: 'adj.',
        def: 'Evoking strong interest, attention, or conviction in a convincing way.',
        synonyms: ['convincing', 'persuasive', 'gripping', 'strong'],
        source: 'Independent · Business & Marketing',
        loc: 'Career Track',
        quote: 'Cutting a district’s vocab bill in half is a compelling reason to switch.',
        schedule: '7:30 PM',
        track: 'ind'
      },
      {
        id: 'concise',
        word: 'Concise',
        pos: 'adj.',
        def: 'Giving a lot of information clearly and in a few words; brief but complete.',
        synonyms: ['brief', 'short and clear', 'to-the-point', 'crisp'],
        source: 'Independent · Business & Marketing',
        loc: 'Career Track',
        quote: 'Keep your slide headlines concise so the audience reads them in two seconds.',
        schedule: 'TOMORROW',
        track: 'ind'
      }
    ]
  },
  tech: {
    id: 'tech',
    label: 'Software & Engineering',
    tagline: 'Precision vocabulary for systems, docs, and design reviews',
    words: [
      {
        id: 'deterministic',
        word: 'Deterministic',
        pos: 'adj.',
        def: 'Always producing the exact same output from the same starting input.',
        synonyms: ['predictable', 'consistent', 'repeatable', 'exact'],
        source: 'Independent · Engineering',
        loc: 'Career Track',
        quote: 'Deterministic builds prevent mysterious bugs between laptops and production.',
        schedule: '8:00 AM',
        track: 'ind'
      },
      {
        id: 'idempotent',
        word: 'Idempotent',
        pos: 'adj.',
        def: 'Having the property that repeating an operation produces the same result as doing it once.',
        synonyms: ['safe to retry', 'repeatable', 'unchanging'],
        source: 'Independent · Engineering',
        loc: 'Career Track',
        quote: 'Make the sync button idempotent so double-clicking never duplicates words.',
        schedule: '4:00 PM',
        track: 'ind'
      },
      {
        id: 'latent',
        word: 'Latent',
        pos: 'adj.',
        def: 'Existing but not yet visible, active, or fully developed.',
        synonyms: ['hidden', 'dormant', 'underlying', 'waiting'],
        source: 'Independent · Engineering',
        loc: 'Career Track',
        quote: 'A latent edge case only showed up when a class had zero words.',
        schedule: '7:30 PM',
        track: 'ind'
      },
      {
        id: 'ephemeral',
        word: 'Ephemeral',
        pos: 'adj.',
        def: 'Lasting for only a very short time; temporary.',
        synonyms: ['short-lived', 'temporary', 'brief', 'fleeting'],
        source: 'Independent · Engineering',
        loc: 'Career Track',
        quote: 'Toast banners are ephemeral—they fade out after a few seconds.',
        schedule: 'TOMORROW',
        track: 'ind'
      }
    ]
  },
  medicine: {
    id: 'medicine',
    label: 'Medicine & Health',
    tagline: 'Clear clinical & science communication for pre-med and healthcare',
    words: [
      {
        id: 'benign',
        word: 'Benign',
        pos: 'adj.',
        def: 'Gentle, kindly, or in medicine, not harmful or cancerous.',
        synonyms: ['harmless', 'mild', 'safe', 'gentle'],
        source: 'Independent · Medicine & Health',
        loc: 'Career Track',
        quote: 'The lab results confirmed the growth was completely benign.',
        schedule: '8:00 AM',
        track: 'ind'
      },
      {
        id: 'acute',
        word: 'Acute',
        pos: 'adj.',
        def: 'Sharp, severe, or developing quickly over a short period.',
        synonyms: ['sudden', 'sharp', 'intense', 'short-term'],
        source: 'Independent · Medicine & Health',
        loc: 'Career Track',
        quote: 'Acute symptoms appear fast, unlike chronic conditions that build over years.',
        schedule: '4:00 PM',
        track: 'ind'
      },
      {
        id: 'alleviate',
        word: 'Alleviate',
        pos: 'v.',
        def: 'To make pain, stress, or a problem less severe.',
        synonyms: ['ease', 'reduce', 'lessen', 'relieve'],
        source: 'Independent · Medicine & Health',
        loc: 'Career Track',
        quote: 'Rest and hydration help alleviate mild headaches.',
        schedule: '7:30 PM',
        track: 'ind'
      },
      {
        id: 'triage',
        word: 'Triage',
        pos: 'n.',
        def: 'Sorting tasks or patients by urgency so the most critical ones come first.',
        synonyms: ['prioritizing', 'sorting by urgency', 'ranking'],
        source: 'Independent · Medicine & Health',
        loc: 'Career Track',
        quote: 'Good triage keeps an emergency room calm under pressure.',
        schedule: 'TOMORROW',
        track: 'ind'
      }
    ]
  },
  elementary: {
    id: 'elementary',
    label: 'Elementary Starter',
    tagline: 'Friendly, confidence-building words',
    words: [
      {
        id: 'curious',
        word: 'Curious',
        pos: 'adj.',
        def: 'Eager to know or learn something new.',
        synonyms: ['interested', 'inquisitive', 'wondering', 'nosy'],
        source: 'Independent · Grades 1–5',
        loc: 'Daily Track',
        quote: 'The curious puppy sniffed every corner of the yard.',
        schedule: '8:00 AM',
        track: 'ind'
      },
      {
        id: 'enormous',
        word: 'Enormous',
        pos: 'adj.',
        def: 'Very large in size, quantity, or extent.',
        synonyms: ['huge', 'giant', 'massive', 'big'],
        source: 'Independent · Grades 1–5',
        loc: 'Daily Track',
        quote: 'They built an enormous snow fort after school.',
        schedule: '4:00 PM',
        track: 'ind'
      },
      {
        id: 'clever',
        word: 'Clever',
        pos: 'adj.',
        def: 'Quick to understand, learn, and think of smart ideas.',
        synonyms: ['smart', 'bright', 'sharp', 'quick'],
        source: 'Independent · Grades 1–5',
        loc: 'Daily Track',
        quote: 'She found a clever shortcut to finish the puzzle.',
        schedule: '7:30 PM',
        track: 'ind'
      }
    ]
  }
}

const SAMPLE_STUDENTS = [
  { name: 'Wyatt B.', period: 'Period 2' },
  { name: 'Maya R.', period: 'Period 2' },
  { name: 'Lucas K.', period: 'Period 2' },
  { name: 'Ava T.', period: 'Period 2' }
]

const INTEREST_OPTIONS = [
  { id: 'everyday', label: 'Everyday Life', track: 'general' },
  { id: 'business', label: 'Business', track: 'business' },
  { id: 'marketing', label: 'Marketing', track: 'business' },
  { id: 'tech', label: 'Tech & Coding', track: 'tech' },
  { id: 'medicine', label: 'Medicine', track: 'medicine' },
  { id: 'science', label: 'Science', track: 'medicine' },
  { id: 'law', label: 'Law & Debate', track: 'general' },
  { id: 'writing', label: 'Writing', track: 'general' },
  { id: 'finance', label: 'Finance', track: 'business' },
  { id: 'engineering', label: 'Engineering', track: 'tech' },
  { id: 'leadership', label: 'Leadership', track: 'business' },
  { id: 'psychology', label: 'Psychology', track: 'medicine' },
  { id: 'design', label: 'Arts & Design', track: 'general' },
  { id: 'history', label: 'History', track: 'general' }
]

const DEFAULT_STATE = {
  onboarded: false,
  role: 'student',
  tab: 'home',
  detailWordId: null,
  activeClass: 'ela',
  schoolConnected: false,
  districtContract: true,
  profile: {
    name: '',
    username: '',
    avatar: '',
    school: '',
    schoolCity: '',
    ageGroup: 'High School',
    careerTrack: 'general',
    interests: ['everyday', 'business']
  },
  reminders: [
    { id: 'r1', time: '8:00 AM', mode: 'saved_random', wordId: null, subsetIds: [], enabled: true },
    { id: 'r2', time: '4:00 PM', mode: 'specific', wordId: 'supercilious', subsetIds: [], enabled: true }
  ],
  savedIds: ['supercilious', 'feigned', 'epigram', 'incredulous', 'pragmatic'],
  recalledIds: ['supercilious', 'feigned'],
  deliveryMode: 'random',
  activeBookId: 'gatsby',
  customWords: []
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
  fretful: { pron: 'FRET-ful', root: 'Old English fretan ("to gnaw or eat away") — worn down by worry' },
  assuage: { pron: 'uh-SWAYJ', root: 'Latin ad- + suavis ("sweet") — to make something harsh feel softer' },
  taciturn: { pron: 'TAS-ih-turn', root: 'Latin tacere ("to be silent") — same root as tacit' },
  benevolent: { pron: 'buh-NEV-uh-lunt', root: 'Latin bene ("well") + velle ("to wish")' },
  auspicious: { pron: 'aw-SPISH-us', root: 'Latin auspicium — reading favorable signs for the future' },
  homeostasis: { pron: 'hoh-mee-oh-STAY-sis', root: 'Greek homoios ("similar") + stasis ("standing steady")' },
  osmosis: { pron: 'oz-MOH-sis', root: 'Greek osmos ("a push or thrust")' },
  catalyst: { pron: 'KAT-uh-list', root: 'Greek katalysis ("dissolution") — triggers change without being used up' },
  mitosis: { pron: 'my-TOH-sis', root: 'Greek mitos ("thread") — referring to thread-like chromosomes' },
  ubiquitous: { pron: 'yoo-BIK-wih-tus', root: 'Latin ubique ("everywhere")' },
  orthodox: { pron: 'OR-thuh-doks', root: 'Greek orthos ("straight/right") + doxa ("opinion/belief")' },
  mutable: { pron: 'MYOO-tuh-bul', root: 'Latin mutare ("to change") — same root as mutate' },
  pragmatic: { pron: 'prag-MAT-ik', root: 'Greek pragma ("deed, action") — focused on what works in practice' },
  eloquent: { pron: 'EL-uh-kwunt', root: 'Latin e- ("out") + loqui ("to speak")' },
  candid: { pron: 'KAN-did', root: 'Latin candidus ("bright, white, pure") — clear and unfiltered' },
  resilient: { pron: 'rih-ZIL-yunt', root: 'Latin re- ("back") + salire ("to leap") — springing back up' },
  lucrative: { pron: 'LOO-kruh-tiv', root: 'Latin lucrum ("gain or profit")' },
  compelling: { pron: 'kum-PEL-ing', root: 'Latin com- + pellere ("to drive forward")' },
  concise: { pron: 'kun-SYSS', root: 'Latin concidere ("to cut short")' },
  deterministic: { pron: 'dih-ter-muh-NIS-tik', root: 'Latin determinare ("to set exact bounds")' },
  idempotent: { pron: 'eye-DEM-poh-tunt', root: 'Latin idem ("same") + potens ("power")' },
  latent: { pron: 'LAY-tunt', root: 'Latin latere ("to lie hidden")' },
  ephemeral: { pron: 'ih-FEM-er-ul', root: 'Greek ephemeros ("lasting only a day")' },
  benign: { pron: 'bih-NYNE', root: 'Latin bene ("well") + genus ("born") — kind or harmless' },
  acute: { pron: 'uh-KYOOT', root: 'Latin acutus ("sharpened, pointed")' },
  alleviate: { pron: 'uh-LEE-vee-ayt', root: 'Latin ad- + levis ("light in weight") — making a burden lighter' },
  triage: { pron: 'tree-AHZH', root: 'French trier ("to sort or sift")' },
  curious: { pron: 'KYOOR-ee-us', root: 'Latin cura ("care, attention")' },
  enormous: { pron: 'ih-NOR-mus', root: 'Latin ex- ("out of") + norma ("pattern/rule") — beyond normal size' },
  clever: { pron: 'KLEV-er', root: 'Middle English cliver ("quick to grasp")' }
}

window.VOCABULUM_DATA = { BOOK_LIBRARY, INDEPENDENT_TRACKS, SAMPLE_STUDENTS, DEFAULT_STATE, WORD_META, INTEREST_OPTIONS }
})()
