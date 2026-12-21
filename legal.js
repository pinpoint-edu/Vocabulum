;(() => {
const EFFECTIVE_DATE = 'December 20, 2026'

const BOUNDARY_HTML = `
  <div class="legal-grid">
    <div class="legal-box">
      <div class="app-eyebrow" style="color:var(--red)">SCHOOL ACCOUNTS</div>
      <b>Consent:</b> School or District<br>
      <b>Tag:</b> <code>school_managed</code><br>
      <b>Rules:</b> FERPA, COPPA, CA SOPIPA &amp; AB 1584. Educational use only. No ads, upsells, or AI training.
    </div>
    <div class="legal-box">
      <div class="app-eyebrow">INDIVIDUAL (13+)</div>
      <b>Consent:</b> The User<br>
      <b>Tag:</b> <code>consumer</code><br>
      <b>Rules:</b> Consumer terms and CA CCPA/CPRA rights. FERPA does not apply.
    </div>
    <div class="legal-box">
      <div class="app-eyebrow">INDIVIDUAL (UNDER 13)</div>
      <b>Consent:</b> Parent or Guardian<br>
      <b>Tag:</b> <code>consumer</code><br>
      <b>Rules:</b> Cloud signup blocked until parental consent, or local-only mode with zero data sent.
    </div>
  </div>
`

function getPrivacyPolicyHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:30px;line-height:1.15;margin:2px 0 6px">Privacy Policy</h1>
      ${BOUNDARY_HTML}

      <h2>1. School Accounts (<code>school_managed</code>)</h2>
      <ul>
        <li>Vocabulum acts as a FERPA "School Official" under the direct control of the school or district.</li>
        <li>Under COPPA, schools authorize under-13 student accounts strictly for educational use.</li>
        <li>Under California SOPIPA and AB 1584, student records belong to the district and are never sold, used for ads, profiled, or used to train AI models.</li>
        <li>School accounts are never auto-merged with personal accounts. Student accounts have no public profiles or messaging, and School Admin rosters redact student emails and personal notes.</li>
        <li>We sign the SDPC National Data Privacy Agreement (NDPA) upon district request.</li>
      </ul>

      <h2>2. Individual Accounts (<code>consumer</code>)</h2>
      <ul>
        <li>Individual signups require a neutral birth month and year entry.</li>
        <li>Users under 13 cannot create a cloud account without Verifiable Parental Consent. They may use local-only practice with zero data sent to our servers.</li>
        <li>Users 13 and older consent directly. FERPA does not apply to individual accounts.</li>
        <li>We do not run ads, use ad trackers, or sell personal data on any account.</li>
      </ul>

      <h2>3. Data We Collect</h2>
      <ul>
        <li><b>Account:</b> Name, @username, account type, email (if provided), profile photo, and school name (school accounts only).</li>
        <li><b>Learning:</b> Vocabulary progress, saved words/sets, personal word notes, class memberships, and reminder schedules.</li>
        <li><b>Teachers:</b> Class names, join codes, assigned books, custom word lists, and class mastery totals.</li>
        <li><b>Push (optional):</b> Web Push subscription token only if reminders are enabled.</li>
      </ul>

      <h2>4. Sub-Processors</h2>
      <ul>
        <li><b>Supabase:</b> Database (PostgreSQL with Row-Level Security) and authentication.</li>
        <li><b>Vercel:</b> Web hosting.</li>
        <li><b>Google:</b> Optional Sign-In and optional Google Classroom roster import.</li>
        <li><b>Groq:</b> Generates example sentences. Zero user or student PII is sent (only the word and part of speech).</li>
        <li><b>Resend:</b> Transactional emails (security alerts, password resets, consent notices, admin credentials).</li>
      </ul>
      <p>Audio pronunciation runs locally on your device.</p>

      <h2>5. Your Rights (California CCPA/CPRA &amp; Federal)</h2>
      <ul>
        <li><b>Export:</b> Settings -> About -> Download My Data.</li>
        <li><b>Delete:</b> Settings -> Security -> Delete Account.</li>
        <li><b>No Selling / GPC:</b> We do not sell or share data for ads and honor Global Privacy Control signals.</li>
        <li><b>Parent &amp; School Requests:</b> Email <b>privacy@v.demopendium.org</b> to inspect, export, or delete student data (completed within 30 days).</li>
        <li><b>Breach Notice:</b> Data is encrypted in transit and at rest. Affected users and districts are notified promptly under California Civil Code § 1798.82.</li>
      </ul>
    </div>
  `
}

function getTermsOfServiceHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:30px;line-height:1.15;margin:2px 0 6px">Terms of Service</h1>
      ${BOUNDARY_HTML}

      <h2>1. School Accounts (<code>school_managed</code>)</h2>
      <ul>
        <li>Teachers and school admins confirm they have school or district authority to use Vocabulum with students.</li>
        <li>School accounts are for educational use only.</li>
        <li>If a district signs a Student Data Privacy Agreement (NDPA / CA AB 1584) with Vocabulum, that agreement controls over these Terms for student data.</li>
        <li>Teachers own the custom words and PDFs they upload and confirm they have the right to use them in class.</li>
      </ul>

      <h2>2. Individual Accounts (<code>consumer</code>)</h2>
      <ul>
        <li>Open to users 13+, or under 13 only with parental consent or in local-only mode.</li>
        <li>Individual accounts are not covered by FERPA or school agreements.</li>
        <li>Do not merge a school account into a personal account without parent or school permission.</li>
      </ul>

      <h2>3. Acceptable Use</h2>
      <ul>
        <li>Use respectful usernames. Do not spam join codes, abuse Report Example, or attempt to bypass class locks or security controls.</li>
      </ul>

      <h2>4. Content &amp; Liability</h2>
      <ul>
        <li>Built-in classics are U.S. public-domain works. Send copyright or DMCA notices to <b>privacy@v.demopendium.org</b>.</li>
        <li>Vocabulum is provided <b>"as is"</b> and <b>"as available"</b> without warranties. To the fullest extent permitted by law (without waiving mandatory California consumer rights), Vocabulum is not liable for indirect or consequential damages, including outages.</li>
      </ul>

      <h2>5. Termination &amp; Contact</h2>
      <ul>
        <li>You may delete your account anytime in Settings. We may suspend accounts that violate these Terms or put students at risk.</li>
        <li>Contact: <b>privacy@v.demopendium.org</b>.</li>
      </ul>
    </div>
  `
}

window.VOCABULUM_LEGAL = {
  EFFECTIVE_DATE,
  getPrivacyPolicyHtml,
  getTermsOfServiceHtml
}
})()
