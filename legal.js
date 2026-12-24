;(() => {
const EFFECTIVE_DATE = 'December 24, 2026'

const DEMO_BANNER_HTML = `
  <div class="legal-demo-bar">
    <span class="legal-tag red">BETA</span>
    <span>In development. No paid contracts, DPAs, or NDPAs are signed yet.</span>
  </div>
`

const BOUNDARY_HTML = `
  <div class="legal-grid">
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">School Account</span>
        <span class="legal-tag red">SCHOOL</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> School or District</div>
      <div class="legal-kv"><b>Scope:</b> FERPA, COPPA, CA SOPIPA, AB 1584. Educational use only.</div>
    </div>
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">Individual (13+)</span>
        <span class="legal-tag">PERSONAL</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> User</div>
      <div class="legal-kv"><b>Scope:</b> Consumer terms and CA CCPA/CPRA. No FERPA.</div>
    </div>
    <div class="legal-box">
      <div class="legal-box-head">
        <span class="legal-box-title">Individual (Under 13)</span>
        <span class="legal-tag">PARENTAL</span>
      </div>
      <div class="legal-kv"><b>Consent:</b> Parent or Guardian</div>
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
        </div>
        <h1 class="serif">Privacy Policy</h1>
      </div>
      ${DEMO_BANNER_HTML}
      ${BOUNDARY_HTML}

      <div class="legal-sections">
        <section class="legal-sec">
          <h2>1. School Accounts <span class="legal-tag red">SCHOOL</span></h2>
          <ul>
            <li>Operates as a FERPA School Official under school or district control.</li>
            <li>Schools authorize under-13 student accounts strictly for educational use (COPPA).</li>
            <li>Student records belong to the district (CA SOPIPA / AB 1584): no ads, no selling, no profiling, no AI training.</li>
            <li>Never auto-merged with personal accounts. No public student profiles or messaging. Admin rosters hide student emails and notes.</li>
            <li>No formal DPAs/NDPAs are executed during demo status.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. Individual Accounts <span class="legal-tag">PERSONAL</span></h2>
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
          <h2>5. Google User Data (OAuth &amp; Google Classroom)</h2>
          <ul>
            <li><b>How We Use Google User Data:</b> When you sign in with Google or connect Google Classroom, Vocabulum accesses only the scopes you explicitly authorize: basic profile (name, email, avatar) for authentication, and Google Classroom courses, rosters, invitations, and coursework/grades strictly for teacher-initiated classroom sync (importing, creating, or updating classes; inviting or removing students; posting vocabulary assignments; and syncing grades).</li>
            <li><b>Limited Use &amp; No AI/ML Training:</b> Vocabulum's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. Vocabulum does not use Google Workspace API data to develop, improve, or train generalized AI or machine learning models, nor for advertising, data brokering, or any non-educational purpose.</li>
            <li><b>Data Protection Mechanisms:</b> All sensitive data and Google user data are encrypted in transit via HTTPS/TLS and encrypted at rest using AES-256 in Supabase PostgreSQL. Database access is strictly isolated per user and classroom via Row-Level Security (RLS). Google OAuth access tokens are short-lived, session-scoped, never shared with third parties, and never sent to external example-generation services (Groq receives only the vocabulary word and part of speech, with zero user PII).</li>
            <li><b>Retention &amp; Deletion of Google User Data:</b> Google OAuth tokens remain active only for your signed-in session and are cleared immediately upon sign-out or when you revoke access at <b>myaccount.google.com/permissions</b>. Synced Google Classroom class names, rosters, and links are retained only while the class or account is active. Deleting a class removes its linked data immediately; deleting your account via <b>Settings -> Security -> Delete Account</b> permanently deletes all associated Google user data immediately. You may also request deletion at any time by emailing <b>privacy@v.demopendium.org</b> (fulfilled within 30 days).</li>
          </ul>
        </section>

        <section class="legal-sec legal-sec-wide">
          <h2>6. Rights (CA CCPA/CPRA &amp; Federal)</h2>
          <ul>
            <li><b>Export:</b> Settings -> About -> Download My Data.</li>
            <li><b>Delete:</b> Settings -> Security -> Delete Account.</li>
            <li><b>Opt-Out:</b> No data selling or ad sharing. Global Privacy Control (GPC) honored.</li>
            <li><b>Requests:</b> Email <b>privacy@v.demopendium.org</b> (fulfilled within 30 days).</li>
            <li><b>Security:</b> Encrypted in transit (TLS) and at rest (AES-256). Breaches reported per CA Civil Code § 1798.82.</li>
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
        </div>
        <h1 class="serif">Terms of Service</h1>
      </div>
      ${DEMO_BANNER_HTML}
      ${BOUNDARY_HTML}

      <div class="legal-sections">
        <section class="legal-sec">
          <h2>1. Beta Status</h2>
          <ul>
            <li>Vocabulum is currently in beta and still in development.</li>
            <li>No binding school contracts, DPAs/NDPAs, or paid plans are signed yet.</li>
            <li>Features and availability may change.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>2. School Accounts <span class="legal-tag red">SCHOOL</span></h2>
          <ul>
            <li>Teachers and admins confirm school authority before inviting students.</li>
            <li>Educational use only.</li>
            <li>Teachers own uploaded lists/PDFs and are responsible for rights to use them.</li>
          </ul>
        </section>

        <section class="legal-sec">
          <h2>3. Individual Accounts <span class="legal-tag">PERSONAL</span></h2>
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
            <li>Currently in beta and still in development.</li>
            <li>No paid plans, district orders, or signed contracts/DPAs yet.</li>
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
      body: `
        <div class="notice"><strong>Beta Notice:</strong> Vocabulum is still in development. No binding contracts, DPAs, or NDPAs are signed yet.</div>
        <h3>I. ACCOUNT TYPES</h3>
        <table>
          <thead><tr><th>Account Type</th><th>Who Consents</th><th>Governing Rules</th></tr></thead>
          <tbody>
            <tr><td><strong>School Account</strong></td><td>School or District</td><td>FERPA, COPPA, CA SOPIPA, AB 1584. Educational use only.</td></tr>
            <tr><td><strong>Individual (13+)</strong></td><td>User</td><td>Consumer terms and CA CCPA/CPRA. FERPA does not apply.</td></tr>
            <tr><td><strong>Individual (Under 13)</strong></td><td>Parent or Guardian</td><td>Cloud account blocked until parental consent; local-only mode stores zero server data.</td></tr>
          </tbody>
        </table>
        <h3>II. SCHOOL ACCOUNTS</h3>
        <ol>
          <li>FERPA School Official under school or district control.</li>
          <li>Schools authorize under-13 accounts strictly for educational use (COPPA).</li>
          <li>Student records belong to the district (CA SOPIPA / AB 1584): no ads, selling, profiling, or AI training.</li>
          <li>Never auto-merged with personal accounts. No public profiles or messaging. Admin rosters redact student emails and notes.</li>
        </ol>
        <h3>III. INDIVIDUAL ACCOUNTS</h3>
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
        <h3>V. GOOGLE USER DATA (OAUTH &amp; CLASSROOM)</h3>
        <ol>
          <li><strong>Use &amp; Limited Use:</strong> Google profile and Classroom data (courses, rosters, invitations, coursework/grades) are used solely for optional sign-in and teacher-initiated Classroom sync. Complies with the Google API Services User Data Policy (Limited Use). Google Workspace API data is never used to train generalized AI/ML models or for ads.</li>
          <li><strong>Protection:</strong> TLS/HTTPS in transit, AES-256 at rest in Supabase with Row-Level Security (RLS), short-lived session-scoped OAuth tokens, and zero PII sent to Groq.</li>
          <li><strong>Retention &amp; Deletion:</strong> OAuth tokens clear on sign-out or revocation at myaccount.google.com/permissions. Synced class/roster data is retained only while active and permanently deleted immediately upon class deletion, Settings &rarr; Security &rarr; Delete Account, or email request to privacy@v.demopendium.org (within 30 days).</li>
        </ol>
        <h3>VI. RIGHTS (CA CCPA/CPRA &amp; FEDERAL)</h3>
        <ol>
          <li>Export: Settings &rarr; About &rarr; Download My Data. Delete: Settings &rarr; Security &rarr; Delete Account.</li>
          <li>No data selling. Global Privacy Control (GPC) honored. Requests: privacy@v.demopendium.org (30 days).</li>
          <li>Encrypted in transit (TLS) and at rest (AES-256). Breach notice per CA Civil Code &sect; 1798.82.</li>
        </ol>
      `
    })
  }
  if (which === 'terms' || which === 'all') {
    sections.push({
      title: 'TERMS OF SERVICE',
      body: `
        <div class="notice"><strong>Beta Notice:</strong> Vocabulum is still in development. No binding contracts, DPAs, or NDPAs are signed yet.</div>
        <h3>I. BETA STATUS</h3>
        <ol>
          <li>Vocabulum is in beta; features and availability may change.</li>
          <li>School accounts are educational only. Individual accounts are not covered by FERPA.</li>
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
          <li>Built-in classics are U.S. public domain. DMCA notices: privacy@v.demopendium.org.</li>
        </ol>
        <h3>IV. DISCLAIMER &amp; LIABILITY</h3>
        <p>PROVIDED "AS IS" WITHOUT WARRANTIES. NO LIABILITY FOR INDIRECT OR CONSEQUENTIAL DAMAGES, INCLUDING OUTAGES OR DEMO DATA LOSS, TO THE MAXIMUM EXTENT PERMITTED BY CALIFORNIA AND FEDERAL LAW.</p>
        <h3>V. TERMINATION</h3>
        <p>Delete account anytime in Settings. Violating accounts may be suspended.</p>
      `
    })
  }
  if (which === 'about' || which === 'all') {
    sections.push({
      title: 'LEGAL NOTICE - ABOUT US',
      body: `
        <div class="notice"><strong>Beta Notice:</strong> Independent project in development. Not a commercial service; no binding contracts signed yet.</div>
        <h3>I. PLATFORM</h3>
        <p>Vocabulum is an independent, ad-free web application for vocabulary study and classroom word management.</p>
        <h3>II. STATUS</h3>
        <p>Currently in beta. No paid plans, district orders, or signed contracts/DPAs yet.</p>
        <h3>III. OPERATION</h3>
        <p>Built and maintained by an independent student developer. Legal and contracting matters requiring an adult signatory are overseen by a parent/legal guardian. No corporate entity is formed during demo status.</p>
        <h3>IV. CONTACT</h3>
        <p>Legal &amp; Privacy: privacy@v.demopendium.org &nbsp;|&nbsp; Districts: districts@v.demopendium.org</p>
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
  @page { size: letter; margin: 0.55in 0.65in; }
  body {
    font-family: "Times New Roman", Georgia, serif;
    font-size: 9.8pt;
    line-height: 1.32;
    color: #111;
    margin: 0;
  }
  .doc-page { page-break-after: always; }
  .doc-page:last-child { page-break-after: auto; }
  .hdr {
    text-align: center;
    border-bottom: 1.25pt solid #111;
    padding-bottom: 5pt;
    margin-bottom: 8pt;
  }
  .hdr .org { font-size: 8.5pt; letter-spacing: 1.4pt; text-transform: uppercase; color: #444; }
  .hdr h1 { font-size: 13.5pt; letter-spacing: 0.5pt; margin: 2pt 0; font-weight: 700; }
  .hdr .meta { font-size: 8.5pt; color: #333; }
  .notice { border: 0.75pt solid #222; padding: 4.5pt 7pt; margin: 0 0 7pt; font-size: 9pt; background: #f7f7f7; }
  h3 { font-size: 9.8pt; font-weight: 700; margin: 8pt 0 3pt; text-transform: uppercase; border-bottom: 0.5pt solid #bbb; padding-bottom: 1.5pt; }
  p { margin: 0 0 5pt; }
  ol { margin: 0 0 5pt; padding-left: 16pt; }
  li { margin-bottom: 2pt; }
  table { width: 100%; border-collapse: collapse; margin: 4pt 0 7pt; font-size: 9pt; }
  th, td { border: 0.6pt solid #444; padding: 3pt 5pt; text-align: left; vertical-align: top; }
  th { background: #efefef; font-weight: 700; }
  .ftr { margin-top: 10pt; padding-top: 4pt; border-top: 0.5pt solid #999; font-size: 8pt; color: #555; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  ${sections.map(s => `
    <div class="doc-page">
      <div class="hdr">
        <div class="org">Vocabulum · v.demopendium.org</div>
        <h1>${s.title}</h1>
        <div class="meta">Effective ${EFFECTIVE_DATE}</div>
      </div>
      ${s.body}
      <div class="ftr">
        <span>Vocabulum · ${s.title}</span>
        <span>Effective ${EFFECTIVE_DATE}</span>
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
