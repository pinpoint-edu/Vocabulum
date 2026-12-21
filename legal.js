;(() => {
const EFFECTIVE_DATE = 'December 20, 2026'

const DEMO_BANNER_HTML = `
  <div class="legal-demo-bar">
    <span class="legal-tag red">PRE-RELEASE DEMO</span>
    <span>Active development demo. No paid contracts, DPAs, or NDPAs are signed until full launch.</span>
  </div>
`

const BOUNDARY_HTML = `
  <div class="legal-grid">
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">School</span>
        <span class="legal-tag red">school_managed</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> School / District</div>
      <div class="legal-kv"><b>Scope:</b> FERPA, COPPA, CA SOPIPA, AB 1584. Educational use only.</div>
    </div>
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">Individual (13+)</span>
        <span class="legal-tag">consumer</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> User</div>
      <div class="legal-kv"><b>Scope:</b> Consumer terms and CA CCPA/CPRA. No FERPA.</div>
    </div>
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">Individual (Under 13)</span>
        <span class="legal-tag">consumer</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> Parent / Guardian</div>
      <div class="legal-kv"><b>Scope:</b> Cloud signup blocked without parental consent. Local-only mode stores zero server data.</div>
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
            <li>Operates as a FERPA School Official under school or district control.</li>
            <li>Schools authorize under-13 student accounts strictly for educational use (COPPA).</li>
            <li>Student records belong to the district (CA SOPIPA / AB 1584): no ads, no selling, no profiling, no AI training.</li>
            <li>Never auto-merged with personal accounts. No public student profiles or messaging. Admin rosters hide student emails and notes.</li>
            <li>No formal DPAs/NDPAs are executed during demo status.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. Individual Accounts <span class="legal-tag">consumer</span></h2>
          <ul>
            <li>Requires neutral birth month and year entry.</li>
            <li>Under 13: cloud account blocked without Verifiable Parental Consent; local-only mode sends zero data.</li>
            <li>13+: user consents directly. FERPA does not apply.</li>
            <li>No ads, ad trackers, or data selling.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Data Collected</h2>
          <ul>
            <li><b>Account:</b> Name, @username, account type, email (if provided), photo, school (school accounts only).</li>
            <li><b>Learning:</b> Mastery stats, saved words/sets, personal notes, classes, reminders.</li>
            <li><b>Teachers:</b> Classes, join codes, books, custom lists, class mastery totals.</li>
            <li><b>Push:</b> Web Push token only if reminders are enabled.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>4. Sub-Processors</h2>
          <ul>
            <li><b>Supabase:</b> PostgreSQL database (Row-Level Security) and auth.</li>
            <li><b>Vercel:</b> Web hosting.</li>
            <li><b>Google:</b> Optional Sign-In and Google Classroom import.</li>
            <li><b>Groq:</b> Example sentences. Zero PII sent (word and part of speech only).</li>
            <li><b>Resend:</b> Transactional emails.</li>
            <li><b>Audio:</b> Runs locally on device.</li>
          </ul>
        </section>

        <section class="legal-sec legal-sec-wide">
          <h2>5. Rights (CA CCPA/CPRA &amp; Federal)</h2>
          <ul>
            <li><b>Export:</b> Settings -> About -> Download My Data.</li>
            <li><b>Delete:</b> Settings -> Security -> Delete Account.</li>
            <li><b>Opt-Out:</b> No data selling or ad sharing. Global Privacy Control (GPC) honored.</li>
            <li><b>Requests:</b> Email <b>privacy@v.demopendium.org</b> (fulfilled within 30 days).</li>
            <li><b>Security:</b> Encrypted in transit and at rest. Breaches reported per CA Civil Code § 1798.82.</li>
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
          <h2>1. Demo Status</h2>
          <ul>
            <li>Pre-release demo in active development.</li>
            <li>No binding school contracts, DPAs/NDPAs, or commercial agreements until full launch.</li>
            <li>Features and availability may change without notice.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. School Accounts <span class="legal-tag red">school_managed</span></h2>
          <ul>
            <li>Teachers and admins confirm school authority before inviting students.</li>
            <li>Educational use only.</li>
            <li>Teachers own uploaded lists/PDFs and are responsible for rights to use them.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Individual Accounts <span class="legal-tag">consumer</span></h2>
          <ul>
            <li>Age 13+, or under 13 with parental consent or local-only mode.</li>
            <li>Not covered by FERPA or school policies.</li>
            <li>Do not merge school and personal accounts without parent or school permission.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>4. Acceptable Use</h2>
          <ul>
            <li>No offensive usernames, join-code spam, false reports, or bypassing locks/security.</li>
          </ul>
        </section>

        <section class="legal-sec legal-sec-wide">
          <h2>5. Content, Liability &amp; Termination</h2>
          <ul>
            <li><b>Public Domain / DMCA:</b> Built-in classics are U.S. public domain. Copyright notices: <b>privacy@v.demopendium.org</b>.</li>
            <li><b>As Is:</b> Provided "as is" without warranties. No liability for indirect or consequential damages, including outages or demo data loss, to the maximum extent permitted by California and federal law.</li>
            <li><b>Termination:</b> Delete your account anytime in Settings. Violating accounts may be suspended.</li>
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
          <h2>1. Platform</h2>
          <ul>
            <li>Independent web software for vocabulary study and classroom word management at <b>v.demopendium.org</b>.</li>
            <li>Ad-free. Does not sell user data.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. Status</h2>
          <ul>
            <li>Pre-release demo in active development.</li>
            <li>No paid plans, district orders, or signed contracts/DPAs during demo status.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Operation</h2>
          <ul>
            <li>Built and operated by an independent student developer.</li>
            <li>Legal and contracting matters requiring an adult signatory are overseen by a parent/legal guardian.</li>
            <li>No corporate entity is formed during demo status.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>4. Contact</h2>
          <ul>
            <li><b>Legal &amp; Privacy:</b> <b>privacy@v.demopendium.org</b></li>
            <li><b>Districts:</b> <b>districts@v.demopendium.org</b></li>
            <li><b>URL:</b> <b>https://v.demopendium.org</b></li>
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
        <div class="notice"><strong>PRE-RELEASE DEMO:</strong> Active development demo. No binding contracts, DPAs, or NDPAs are executed until full launch.</div>
        <h3>I. ACCOUNT BOUNDARY</h3>
        <table>
          <thead><tr><th>Pathway</th><th>Tag</th><th>Consent</th><th>Rules</th></tr></thead>
          <tbody>
            <tr><td>School</td><td>school_managed</td><td>School / District</td><td>FERPA, COPPA, CA SOPIPA, AB 1584. Educational use only.</td></tr>
            <tr><td>Individual (13+)</td><td>consumer</td><td>User</td><td>Consumer terms, CA CCPA/CPRA. No FERPA.</td></tr>
            <tr><td>Individual (&lt;13)</td><td>consumer</td><td>Parent / Guardian</td><td>Cloud blocked until VPC; local-only sends zero data.</td></tr>
          </tbody>
        </table>
        <h3>II. SCHOOL ACCOUNTS (school_managed)</h3>
        <ol>
          <li>FERPA School Official under school or district control.</li>
          <li>Schools authorize under-13 accounts strictly for educational use (COPPA).</li>
          <li>Student records belong to the district (CA SOPIPA / AB 1584): no ads, selling, profiling, or AI training.</li>
          <li>Never auto-merged with personal accounts. No public profiles or messaging. Admin rosters redact student emails and notes.</li>
        </ol>
        <h3>III. INDIVIDUAL ACCOUNTS (consumer)</h3>
        <ol>
          <li>Neutral birth month/year screen required.</li>
          <li>Under 13: cloud account blocked without Verifiable Parental Consent; local-only mode stores zero server data.</li>
          <li>13+: user consents directly. FERPA does not apply.</li>
          <li>No ads, ad trackers, or data selling.</li>
        </ol>
        <h3>IV. DATA &amp; SUB-PROCESSORS</h3>
        <ol>
          <li><strong>Data:</strong> Name, @username, account type, email (if provided), photo, school (school only), mastery stats, saved words/sets, notes, classes, reminders, optional Web Push token.</li>
          <li><strong>Sub-Processors:</strong> Supabase (DB/auth), Vercel (hosting), Google (optional Sign-In/Classroom), Groq (example sentences; zero PII, word/PoS only), Resend (transactional email). Audio runs locally.</li>
        </ol>
        <h3>V. RIGHTS (CA CCPA/CPRA &amp; FEDERAL)</h3>
        <ol>
          <li>Export: Settings &rarr; About &rarr; Download My Data. Delete: Settings &rarr; Security &rarr; Delete Account.</li>
          <li>No data selling. Global Privacy Control (GPC) honored.</li>
          <li>Parent/school requests: privacy@v.demopendium.org (30 days).</li>
          <li>Encrypted in transit/at rest. Breach notice per CA Civil Code &sect; 1798.82.</li>
        </ol>
      `
    })
  }
  if (which === 'terms' || which === 'all') {
    sections.push({
      title: 'TERMS OF SERVICE',
      url: 'https://v.demopendium.org/terms',
      body: `
        <div class="notice"><strong>PRE-RELEASE DEMO:</strong> Active development demo. No binding contracts, DPAs, or NDPAs are executed until full launch.</div>
        <h3>I. DEMO STATUS</h3>
        <ol>
          <li>Pre-release demo; features and availability may change without notice.</li>
          <li>School accounts (<code>school_managed</code>) are educational only. Individual accounts (<code>consumer</code>) are not covered by FERPA.</li>
        </ol>
        <h3>II. AUTHORITY &amp; ELIGIBILITY</h3>
        <ol>
          <li>Teachers and admins confirm school authority before inviting students.</li>
          <li>Individual accounts: age 13+, or under 13 with parental consent or local-only mode.</li>
          <li>No merging school and personal accounts without parent or school permission.</li>
        </ol>
        <h3>III. ACCEPTABLE USE &amp; CONTENT</h3>
        <ol>
          <li>Teachers own uploaded lists/PDFs and confirm rights to use them.</li>
          <li>No offensive usernames, join-code spam, false reports, or bypassing security/locks.</li>
          <li>Built-in classics are U.S. public domain. DMCA: privacy@v.demopendium.org.</li>
        </ol>
        <h3>IV. DISCLAIMER &amp; LIABILITY</h3>
        <p>PROVIDED "AS IS" WITHOUT WARRANTIES. NO LIABILITY FOR INDIRECT OR CONSEQUENTIAL DAMAGES, INCLUDING OUTAGES OR DEMO DATA LOSS, TO THE MAXIMUM EXTENT PERMITTED BY CALIFORNIA AND FEDERAL LAW.</p>
        <h3>V. TERMINATION &amp; CONTACT</h3>
        <p>Delete account anytime in Settings. Violating accounts may be suspended. Contact: privacy@v.demopendium.org.</p>
      `
    })
  }
  if (which === 'about' || which === 'all') {
    sections.push({
      title: 'LEGAL NOTICE - ABOUT US',
      url: 'https://v.demopendium.org/about',
      body: `
        <div class="notice"><strong>PRE-RELEASE DEMO:</strong> Independent project in active development. Not a commercial service; no binding contracts signed.</div>
        <h3>I. PLATFORM</h3>
        <p>Vocabulum (https://v.demopendium.org) is an independent, ad-free web application for vocabulary study and classroom word management.</p>
        <h3>II. STATUS</h3>
        <p>Pre-release demo. No paid plans, district orders, or signed contracts/DPAs during demo status.</p>
        <h3>III. OPERATION</h3>
        <p>Built and maintained by an independent student developer. Legal and contracting matters requiring an adult signatory are overseen by a parent/legal guardian. No corporate entity is formed during demo status.</p>
        <h3>IV. CONTACT</h3>
        <p>Legal/Privacy: privacy@v.demopendium.org | Districts: districts@v.demopendium.org | https://v.demopendium.org</p>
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
    line-height: 1.42;
    color: #111;
    margin: 0;
  }
  .doc-page { page-break-after: always; }
  .doc-page:last-child { page-break-after: auto; }
  .hdr {
    text-align: center;
    border-bottom: 1.5pt solid #111;
    padding-bottom: 8pt;
    margin-bottom: 12pt;
  }
  .hdr .org { font-size: 9pt; letter-spacing: 1.5pt; text-transform: uppercase; color: #444; }
  .hdr h1 { font-size: 15pt; letter-spacing: 0.6pt; margin: 3pt 0; font-weight: 700; }
  .hdr .meta { font-size: 9pt; color: #333; }
  .notice { border: 0.75pt solid #222; padding: 6pt 9pt; margin: 0 0 10pt; font-size: 9.5pt; background: #f7f7f7; }
  h3 { font-size: 10.5pt; font-weight: 700; margin: 11pt 0 4pt; text-transform: uppercase; border-bottom: 0.5pt solid #bbb; padding-bottom: 2pt; }
  p { margin: 0 0 7pt; }
  ol { margin: 0 0 7pt; padding-left: 18pt; }
  li { margin-bottom: 3pt; }
  table { width: 100%; border-collapse: collapse; margin: 5pt 0 9pt; font-size: 9.5pt; }
  th, td { border: 0.75pt solid #444; padding: 4pt 6pt; text-align: left; vertical-align: top; }
  th { background: #efefef; font-weight: 700; }
  code { font-family: "Courier New", monospace; font-size: 9.5pt; }
  .ftr { margin-top: 14pt; padding-top: 5pt; border-top: 0.5pt solid #999; font-size: 8.5pt; color: #555; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  ${sections.map(s => `
    <div class="doc-page">
      <div class="hdr">
        <div class="org">Vocabulum · v.demopendium.org</div>
        <h1>${s.title}</h1>
        <div class="meta">Effective: ${EFFECTIVE_DATE} | Pre-Release Demo | ${s.url}</div>
      </div>
      ${s.body}
      <div class="ftr">
        <span>Vocabulum (${s.title})</span>
        <span>${EFFECTIVE_DATE} · privacy@v.demopendium.org</span>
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
