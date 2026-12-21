;(() => {
const EFFECTIVE_DATE = 'December 20, 2026'

const DEMO_BANNER_HTML = `
  <div class="legal-demo-bar">
    <span class="legal-tag red">PRE-RELEASE DEMO</span>
    <span>Vocabulum is currently in active development as a demo. Until full launch, we do not sign binding district contracts, DPAs/NDPAs, or commercial agreements.</span>
  </div>
`

const BOUNDARY_HTML = `
  <div class="legal-grid">
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">School Accounts</span>
        <span class="legal-tag red">school_managed</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> School or District</div>
      <div class="legal-kv"><b>Rules:</b> FERPA, COPPA, CA SOPIPA &amp; AB 1584. Educational use only. No ads, upsells, or AI training.</div>
    </div>
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">Individual (13+)</span>
        <span class="legal-tag">consumer</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> The User</div>
      <div class="legal-kv"><b>Rules:</b> Consumer terms and CA CCPA/CPRA rights. FERPA does not apply.</div>
    </div>
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">Individual (Under 13)</span>
        <span class="legal-tag">consumer</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> Parent or Guardian</div>
      <div class="legal-kv"><b>Rules:</b> Cloud signup blocked until parental consent, or local-only mode with zero data sent.</div>
    </div>
  </div>
`

function getPrivacyPolicyHtml() {
  return `
    <div class="legal-doc">
      <div class="legal-doc-head">
        <div class="legal-meta-row">
          <span class="legal-tag">EFFECTIVE ${EFFECTIVE_DATE}</span>
          <span class="legal-tag">v.demopendium.org/privacy</span>
        </div>
        <h1 class="serif">Privacy Policy</h1>
      </div>
      ${DEMO_BANNER_HTML}
      ${BOUNDARY_HTML}

      <div class="legal-sections">
        <section class="legal-sec">
          <h2>1. School Accounts <span class="legal-tag red">school_managed</span></h2>
          <ul>
            <li>Vocabulum operates as a FERPA "School Official" under the direct control of the school or district.</li>
            <li>Under COPPA, schools authorize under-13 student accounts strictly for educational use.</li>
            <li>Under California SOPIPA and AB 1584, student records belong to the district and are never sold, profiled, used for ads, or used to train AI models.</li>
            <li>School accounts are never auto-merged with personal accounts. Student accounts have no public profiles or messaging, and School Admin rosters redact student emails and personal notes.</li>
            <li>Because Vocabulum is currently a pre-release demo, formal DPAs/NDPAs are not yet executed.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. Individual Accounts <span class="legal-tag">consumer</span></h2>
          <ul>
            <li>Individual signups require a neutral birth month and year entry.</li>
            <li>Users under 13 cannot create a cloud account without Verifiable Parental Consent. They may use local-only practice with zero data sent to our servers.</li>
            <li>Users 13 and older consent directly. FERPA does not apply to individual accounts.</li>
            <li>No ads, ad trackers, or data selling on any account.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Data Collected</h2>
          <ul>
            <li><b>Account:</b> Name, @username, account type, email (if provided), profile photo, and school name (school accounts only).</li>
            <li><b>Learning:</b> Vocabulary progress, saved words/sets, personal word notes, class memberships, and reminder schedules.</li>
            <li><b>Teachers:</b> Class names, join codes, assigned books, custom word lists, and class mastery totals.</li>
            <li><b>Push (optional):</b> Web Push token only if reminders are enabled.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>4. Sub-Processors</h2>
          <ul>
            <li><b>Supabase:</b> PostgreSQL database (Row-Level Security) and authentication.</li>
            <li><b>Vercel:</b> Web hosting.</li>
            <li><b>Google:</b> Optional Sign-In and optional Google Classroom roster import.</li>
            <li><b>Groq:</b> Generates example sentences. Zero user or student PII is sent (only the word and part of speech).</li>
            <li><b>Resend:</b> Transactional emails (security alerts, password resets, consent notices, admin credentials).</li>
            <li><b>Audio:</b> Pronunciation runs locally on your device.</li>
          </ul>
        </section>

        <section class="legal-sec legal-sec-wide">
          <h2>5. Your Rights (California CCPA/CPRA &amp; Federal)</h2>
          <ul>
            <li><b>Export:</b> Settings -> About -> Download My Data.</li>
            <li><b>Delete:</b> Settings -> Security -> Delete Account.</li>
            <li><b>No Selling / GPC:</b> We do not sell or share data for ads and honor Global Privacy Control signals.</li>
            <li><b>Parent &amp; School Requests:</b> Email <b>privacy@v.demopendium.org</b> to inspect, export, or delete student data (completed within 30 days).</li>
            <li><b>Breach Notice:</b> Data is encrypted in transit and at rest. Affected users and districts are notified promptly under California Civil Code § 1798.82.</li>
          </ul>
        </section>
      </div>
    </div>
  `
}

function getTermsOfServiceHtml() {
  return `
    <div class="legal-doc">
      <div class="legal-doc-head">
        <div class="legal-meta-row">
          <span class="legal-tag">EFFECTIVE ${EFFECTIVE_DATE}</span>
          <span class="legal-tag">v.demopendium.org/terms</span>
        </div>
        <h1 class="serif">Terms of Service</h1>
      </div>
      ${DEMO_BANNER_HTML}
      ${BOUNDARY_HTML}

      <div class="legal-sections">
        <section class="legal-sec">
          <h2>1. Demo Status &amp; No Contracts</h2>
          <ul>
            <li>Vocabulum is currently a pre-release demo under active development.</li>
            <li>Until full launch, Vocabulum does not sign binding school or district contracts, DPAs/NDPAs, or commercial agreements.</li>
            <li>Features, data formats, or availability may change during development.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. School Accounts <span class="legal-tag red">school_managed</span></h2>
          <ul>
            <li>Teachers and school admins confirm they have school authority to test or use Vocabulum with students.</li>
            <li>School accounts are strictly for educational use.</li>
            <li>Teachers own the custom words and PDFs they upload and confirm they have the right to use them in class.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Individual Accounts <span class="legal-tag">consumer</span></h2>
          <ul>
            <li>Open to users 13+, or under 13 only with parental consent or in local-only mode.</li>
            <li>Individual accounts are not covered by FERPA or school policies.</li>
            <li>Do not merge a school account into a personal account without parent or school permission.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>4. Acceptable Use</h2>
          <ul>
            <li>Use respectful usernames.</li>
            <li>Do not spam join codes, abuse Report Example, or attempt to bypass class locks or security controls.</li>
          </ul>
        </section>

        <section class="legal-sec legal-sec-wide">
          <h2>5. Content, Liability &amp; Termination</h2>
          <ul>
            <li><b>Public Domain &amp; DMCA:</b> Built-in classics are U.S. public-domain works. Send copyright notices to <b>privacy@v.demopendium.org</b>.</li>
            <li><b>Provided "As Is":</b> Vocabulum is provided <b>"as is"</b> and <b>"as available"</b> without warranties. To the fullest extent permitted by law (without waiving mandatory California consumer rights), Vocabulum is not liable for indirect or consequential damages, including outages or data loss during demo testing.</li>
            <li><b>Termination:</b> Delete your account anytime in Settings. We may suspend accounts that violate these Terms or put students at risk.</li>
            <li><b>Contact:</b> <b>privacy@v.demopendium.org</b>.</li>
          </ul>
        </section>
      </div>
    </div>
  `
}

function getAboutUsHtml() {
  return `
    <div class="legal-doc">
      <div class="legal-doc-head">
        <div class="legal-meta-row">
          <span class="legal-tag">LEGAL NOTICE</span>
          <span class="legal-tag">EFFECTIVE ${EFFECTIVE_DATE}</span>
          <span class="legal-tag">v.demopendium.org/about</span>
        </div>
        <h1 class="serif">About Us</h1>
      </div>
      ${DEMO_BANNER_HTML}

      <div class="legal-sections">
        <section class="legal-sec">
          <h2>1. What Vocabulum Is</h2>
          <ul>
            <li>Vocabulum is an independent web-based vocabulary learning and classroom software project hosted at <b>v.demopendium.org</b>.</li>
            <li>It provides daily vocabulary practice, flashcards, quizzes, audio pronunciation, and classroom word management tools.</li>
            <li>Vocabulum is ad-free and does not sell user data.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. Current Status</h2>
          <ul>
            <li>Vocabulum is currently a <b>pre-release demo</b> in active development and is not yet a finished commercial product.</li>
            <li>We do not currently sell subscriptions, accept paid district orders, or execute binding contracts (including DPAs or NDPAs).</li>
            <li>Formal contracting and district agreements will only be offered once the platform exits demo status.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Operation &amp; Oversight</h2>
          <ul>
            <li>Vocabulum is built and maintained by an independent student developer.</li>
            <li>Any legal, administrative, or contracting matters requiring an adult signatory are overseen and supported by a parent/legal guardian.</li>
            <li>No business entity or corporation has been formed for Vocabulum during this demo stage.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>4. Official Contact</h2>
          <ul>
            <li><b>Privacy, Legal &amp; Data Requests:</b> <b>privacy@v.demopendium.org</b></li>
            <li><b>District Inquiries:</b> <b>districts@v.demopendium.org</b></li>
            <li><b>Website:</b> <b>https://v.demopendium.org</b></li>
          </ul>
        </section>
      </div>
    </div>
  `
}

function buildFormalPdfDoc(which) {
  const sections = []
  if (which === 'privacy' || which === 'all') {
    sections.push({
      title: 'PRIVACY POLICY',
      url: 'https://v.demopendium.org/privacy',
      body: `
        <div class="notice"><strong>NOTICE OF PRE-RELEASE DEMO STATUS:</strong> Vocabulum is currently in active development as a pre-release demonstration platform. Until full production launch, Vocabulum does not execute binding district contracts, Data Privacy Agreements (DPAs/NDPAs), or commercial agreements.</div>
        <h3>ARTICLE I. ACCOUNT PATHWAY BOUNDARY</h3>
        <table>
          <thead><tr><th>Account Pathway</th><th>Tag</th><th>Consenting Party</th><th>Governing Framework</th></tr></thead>
          <tbody>
            <tr><td>K-12 School &amp; Classroom</td><td>school_managed</td><td>School or District</td><td>FERPA, COPPA School Consent, CA SOPIPA &amp; AB 1584. Educational use only.</td></tr>
            <tr><td>Individual Consumer (13+)</td><td>consumer</td><td>The User</td><td>Consumer Terms &amp; CA CCPA/CPRA. FERPA does not apply.</td></tr>
            <tr><td>Individual Consumer (Under 13)</td><td>consumer</td><td>Parent / Guardian</td><td>Cloud account blocked until Verifiable Parental Consent, or local-only mode (zero data sent).</td></tr>
          </tbody>
        </table>
        <h3>ARTICLE II. SCHOOL ACCOUNTS (school_managed)</h3>
        <ol>
          <li>Vocabulum operates as a FERPA "School Official" under the direct control of the school or district.</li>
          <li>Under COPPA, schools authorize under-13 student accounts strictly for educational use.</li>
          <li>Under California SOPIPA and AB 1584, student records belong to the district and are never sold, profiled, used for targeted advertising, or used to train AI models.</li>
          <li>School accounts are never auto-merged with personal accounts. Student accounts have no public profiles or messaging, and School Admin rosters redact student emails and personal word notes.</li>
        </ol>
        <h3>ARTICLE III. INDIVIDUAL ACCOUNTS (consumer)</h3>
        <ol>
          <li>Individual signups require a neutral birth month and year entry with no pre-filled defaults.</li>
          <li>Users under 13 cannot create a cloud account without Verifiable Parental Consent, and may practice locally with zero personal data transmitted.</li>
          <li>Users 13 and older consent directly. FERPA does not apply to individual accounts.</li>
          <li>No advertisements, third-party ad trackers, or data selling occur on any account.</li>
        </ol>
        <h3>ARTICLE IV. DATA COLLECTED &amp; SUB-PROCESSORS</h3>
        <ol>
          <li><strong>Account Data:</strong> Name, @username, account origin tag, email (when provided), profile photo, and school name (school accounts only).</li>
          <li><strong>Learning &amp; Classroom Data:</strong> Vocabulary progress, saved words/sets, personal notes, class memberships, reminder schedules, teacher class lists, and mastery totals.</li>
          <li><strong>Sub-Processors:</strong> Supabase (PostgreSQL with Row-Level Security &amp; auth); Vercel (hosting); Google (optional Sign-In &amp; Classroom import); Groq (example sentence generation; zero user or student PII is transmitted, only the vocabulary word and part of speech); Resend (transactional email). Audio pronunciation runs locally on the user's device.</li>
        </ol>
        <h3>ARTICLE V. CALIFORNIA (CCPA/CPRA) &amp; FEDERAL RIGHTS</h3>
        <ol>
          <li><strong>Export &amp; Deletion:</strong> Export via Settings &rarr; About &rarr; Download My Data; permanently delete via Settings &rarr; Security &rarr; Delete Account.</li>
          <li><strong>No Selling / GPC:</strong> Vocabulum does not sell or share personal data for advertising and honors Global Privacy Control (GPC) browser signals.</li>
          <li><strong>Parent &amp; School Requests:</strong> Contact privacy@v.demopendium.org to inspect, export, or delete student data (fulfilled within 30 days).</li>
          <li><strong>Security &amp; Breach Notice:</strong> Data is encrypted in transit and at rest. Unauthorized disclosures are reported promptly in accordance with California Civil Code &sect; 1798.82.</li>
        </ol>
      `
    })
  }
  if (which === 'terms' || which === 'all') {
    sections.push({
      title: 'TERMS OF SERVICE',
      url: 'https://v.demopendium.org/terms',
      body: `
        <div class="notice"><strong>NOTICE OF PRE-RELEASE DEMO STATUS:</strong> Vocabulum is currently a pre-release demo under active development. Until full production launch, Vocabulum does not sign binding school or district contracts, DPAs/NDPAs, or commercial agreements.</div>
        <h3>ARTICLE I. DEMO STATUS &amp; SCOPE</h3>
        <ol>
          <li>Vocabulum is provided as a pre-release demonstration platform; features and data formats may change during active development.</li>
          <li>School accounts (<code>school_managed</code>) are authorized by a school or district strictly for educational use. Individual accounts (<code>consumer</code>) are self-directed and not covered by FERPA.</li>
        </ol>
        <h3>ARTICLE II. ELIGIBILITY &amp; AUTHORITY</h3>
        <ol>
          <li>Teachers and school administrators confirm they have school authority to test or use Vocabulum with students.</li>
          <li>Individual accounts are open to users 13+, or under 13 only with Verifiable Parental Consent or in local-only practice mode.</li>
          <li>Users must not merge a school-managed account into a personal consumer account without parent or school authorization.</li>
        </ol>
        <h3>ARTICLE III. ACCEPTABLE USE &amp; CONTENT</h3>
        <ol>
          <li>Teachers retain ownership of custom word lists and PDFs uploaded and confirm they have the right to use them in class.</li>
          <li>Users must maintain respectful usernames and must not spam class join codes, abuse Report Example, or attempt to bypass class locks or security controls.</li>
          <li>Built-in literary classics are U.S. public-domain works. Copyright or DMCA notices may be sent to privacy@v.demopendium.org.</li>
        </ol>
        <h3>ARTICLE IV. DISCLAIMER OF WARRANTIES &amp; LIMITATION OF LIABILITY</h3>
        <p>VOCABULUM IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. TO THE FULLEST EXTENT PERMITTED BY LAW (WITHOUT WAIVING MANDATORY CALIFORNIA CONSUMER RIGHTS WHERE PROHIBITED), VOCABULUM AND ITS OPERATORS SHALL NOT BE LIABLE FOR INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, INCLUDING SERVICE OUTAGES OR DATA LOSS DURING DEMO TESTING.</p>
        <h3>ARTICLE V. TERMINATION &amp; CONTACT</h3>
        <p>Users may delete their account at any time in Settings. Vocabulum may suspend accounts that violate these Terms or threaten student safety. Official contact: privacy@v.demopendium.org.</p>
      `
    })
  }
  if (which === 'about' || which === 'all') {
    sections.push({
      title: 'LEGAL NOTICE - ABOUT US',
      url: 'https://v.demopendium.org/about',
      body: `
        <div class="notice"><strong>NOTICE OF PRE-RELEASE DEMO STATUS:</strong> Vocabulum is an independent software project currently in pre-release development. It is not yet a commercial service and does not execute binding contracts.</div>
        <h3>ARTICLE I. PLATFORM DESCRIPTION</h3>
        <p>Vocabulum (https://v.demopendium.org) is an independent, ad-free web application providing daily vocabulary practice, flashcards, quizzes, on-device audio pronunciation, and classroom word management tools.</p>
        <h3>ARTICLE II. DEVELOPMENT &amp; CONTRACTING STATUS</h3>
        <p>Vocabulum is currently a pre-release demonstration build. Paid subscriptions, district orders, and binding legal agreements (including DPAs and NDPAs) are not offered or signed while in demo status.</p>
        <h3>ARTICLE III. OPERATION &amp; ADULT SIGNATORY OVERSIGHT</h3>
        <p>Vocabulum is built and maintained by an independent student developer. Any legal, administrative, or contracting matters requiring an adult signatory are overseen and supported by a parent/legal guardian. No corporate entity has been formed during the demo stage.</p>
        <h3>ARTICLE IV. OFFICIAL CONTACT</h3>
        <p>Privacy &amp; Legal: privacy@v.demopendium.org<br>District Inquiries: districts@v.demopendium.org<br>Website: https://v.demopendium.org</p>
      `
    })
  }
  return sections
}

function downloadLegalPdf(which = 'privacy') {
  const sections = buildFormalPdfDoc(which)
  if (!sections.length) return
  const docTitle = which === 'all'
    ? 'Vocabulum Legal Documents'
    : (which === 'terms' ? 'Vocabulum Terms of Service' : (which === 'about' ? 'Vocabulum Legal Notice' : 'Vocabulum Privacy Policy'))

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${docTitle}</title>
<style>
  @page { size: letter; margin: 0.85in 0.9in; }
  body {
    font-family: "Times New Roman", Georgia, serif;
    font-size: 11pt;
    line-height: 1.45;
    color: #111;
    margin: 0;
  }
  .doc-page { page-break-after: always; }
  .doc-page:last-child { page-break-after: auto; }
  .hdr {
    text-align: center;
    border-bottom: 2px solid #111;
    padding-bottom: 10pt;
    margin-bottom: 14pt;
  }
  .hdr .org {
    font-size: 9.5pt;
    letter-spacing: 1.8pt;
    text-transform: uppercase;
    color: #444;
  }
  .hdr h1 {
    font-size: 16pt;
    letter-spacing: 0.8pt;
    margin: 4pt 0 4pt;
    font-weight: 700;
  }
  .hdr .meta {
    font-size: 9.5pt;
    color: #333;
  }
  .notice {
    border: 1px solid #222;
    padding: 8pt 10pt;
    margin: 0 0 12pt;
    font-size: 10pt;
    background: #f7f7f7;
  }
  h3 {
    font-size: 11pt;
    font-weight: 700;
    letter-spacing: 0.4pt;
    margin: 13pt 0 5pt;
    text-transform: uppercase;
    border-bottom: 0.5pt solid #bbb;
    padding-bottom: 2pt;
  }
  p { margin: 0 0 8pt; text-align: justify; }
  ol { margin: 0 0 8pt; padding-left: 18pt; }
  li { margin-bottom: 4pt; text-align: justify; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 6pt 0 10pt;
    font-size: 9.5pt;
  }
  th, td {
    border: 0.75pt solid #444;
    padding: 5pt 6pt;
    text-align: left;
    vertical-align: top;
  }
  th { background: #efefef; font-weight: 700; }
  code { font-family: "Courier New", monospace; font-size: 9.5pt; }
  .ftr {
    margin-top: 16pt;
    padding-top: 6pt;
    border-top: 0.5pt solid #999;
    font-size: 8.5pt;
    color: #555;
    display: flex;
    justify-content: space-between;
  }
</style>
</head>
<body>
  ${sections.map(s => `
    <div class="doc-page">
      <div class="hdr">
        <div class="org">Vocabulum · v.demopendium.org</div>
        <h1>${s.title}</h1>
        <div class="meta">Effective Date: ${EFFECTIVE_DATE} &nbsp;|&nbsp; Status: Pre-Release Demo &nbsp;|&nbsp; ${s.url}</div>
      </div>
      ${s.body}
      <div class="ftr">
        <span>Vocabulum Legal Documentation (${s.title})</span>
        <span>Effective ${EFFECTIVE_DATE} · privacy@v.demopendium.org</span>
      </div>
    </div>
  `).join('')}
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(iframe)
  const doc = iframe.contentWindow?.document
  if (!doc) { iframe.remove(); return }
  doc.open()
  doc.write(html)
  doc.close()
  const prevTitle = document.title
  document.title = docTitle
  setTimeout(() => {
    try {
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    } finally {
      setTimeout(() => {
        document.title = prevTitle
        iframe.remove()
      }, 800)
    }
  }, 120)
}

window.VOCABULUM_LEGAL = {
  EFFECTIVE_DATE,
  getPrivacyPolicyHtml,
  getTermsOfServiceHtml,
  getAboutUsHtml,
  downloadLegalPdf
}
})()
