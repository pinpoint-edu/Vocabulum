;(() => {
const EFFECTIVE_DATE = 'December 20, 2026'

const BOUNDARY_TABLE_HTML = `
  <div style="border:1px solid var(--line);border-radius:14px;padding:14px 16px;background:var(--paper-2);margin:14px 0 18px">
    <div class="app-eyebrow" style="color:var(--red);margin-bottom:6px">WHO AGREES TO WHAT (ACCOUNT BOUNDARY)</div>
    <p style="margin:0 0 10px;font-size:13.5px;line-height:1.5">Vocabulum strictly separates <b>K-12 School accounts</b> from <b>Individual Consumer accounts</b> in both our legal terms and database architecture. Different rules apply depending on how you sign up:</p>
    <div style="display:grid;gap:8px;font-size:13px;line-height:1.45">
      <div style="padding:10px 12px;border-radius:10px;background:var(--card);border:1px solid var(--line)">
        <b>1. School &amp; Classroom Accounts (<code>school_managed</code>)</b><br>
        <b>Who consents:</b> The School or District (acting as a "School Official" under FERPA and parent's agent under COPPA).<br>
        <b>What applies:</b> Part A below. Data is locked strictly to educational use. Zero ads, zero commercial upsells, zero AI training, and never auto-merged with personal accounts. Protected by <b>FERPA</b>, <b>COPPA</b>, and <b>California SOPIPA &amp; AB 1584</b>.
      </div>
      <div style="padding:10px 12px;border-radius:10px;background:var(--card);border:1px solid var(--line)">
        <b>2. Individual Consumer Accounts - Age 13+ (<code>consumer</code>)</b><br>
        <b>Who consents:</b> The User directly.<br>
        <b>What applies:</b> Part B below. Standard consumer terms and <b>California CCPA/CPRA</b> privacy rights apply. FERPA does not apply to self-directed individual accounts.
      </div>
      <div style="padding:10px 12px;border-radius:10px;background:var(--card);border:1px solid var(--line)">
        <b>3. Individual Consumer Accounts - Under Age 13 (<code>consumer</code>)</b><br>
        <b>Who consents:</b> A Parent or Legal Guardian (after passing our neutral birth month/year screen).<br>
        <b>What applies:</b> Personal data collection is blocked until Verifiable Parental Consent (VPC) is completed, or the learner may use anonymous local-only practice with zero personal data sent to our servers.
      </div>
    </div>
  </div>
`

function getPrivacyPolicyHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:32px;line-height:1.15;margin:4px 0 8px">Privacy Policy</h1>
      <p class="legal-lead">Vocabulum ("we," "our," or "us") serves both K-12 schools and individual learners. We design our privacy architecture to meet U.S. federal law (COPPA &amp; FERPA) and California's strict student and consumer privacy standards (SOPIPA, AB 1584, and CCPA/CPRA).</p>

      ${BOUNDARY_TABLE_HTML}

      <h2>Part A: K-12 School &amp; Classroom Accounts (<code>school_managed</code>)</h2>
      <p>This section governs accounts created or authorized by a school, district, or teacher. <b>These protections do not apply to self-directed individual consumer accounts.</b></p>
      <ul>
        <li><b>FERPA School Official:</b> Vocabulum acts as a "School Official" with a legitimate educational interest under the direct control of the school or district regarding Education Records.</li>
        <li><b>COPPA School Consent:</b> For students under 13 in a school pathway, the school or teacher authorizes educational use strictly for the benefit of the school. School consent is never used to authorize consumer marketing or non-educational features.</li>
        <li><b>California SOPIPA &amp; AB 1584:</b> Student Records remain the property of and under the control of the school district. We never sell student data, never run targeted advertising, never amass commercial profiles on K-12 students, and never use school data to train AI models.</li>
        <li><b>Strict Backend Segregation:</b> Every school account is tagged <code>school_managed</code>. Commercial features, consumer upsells, and behavioral ad SDKs are permanently disabled. School accounts are never auto-merged with personal consumer accounts unless a parent or school explicitly authorizes it.</li>
        <li><b>Locked-Down Student Profiles:</b> No public student profiles, no social feeds, and no student-to-student messaging. School Admin rosters automatically redact minor email addresses and personal word notes.</li>
        <li><b>District Agreements (SDPC NDPA):</b> We will sign the Student Data Privacy Consortium National Data Privacy Agreement (NDPA) or California-specific exhibit upon district request.</li>
      </ul>

      <h2>Part B: Individual Consumer Accounts (<code>consumer</code>)</h2>
      <p>This section governs self-directed learners who sign up as an Individual outside of a school or district. <b>FERPA does not apply to Individual accounts.</b></p>
      <ul>
        <li><b>Neutral Age Screen (Mixed-Audience COPPA):</b> Individual sign-ups pass a neutral birth month and year screen with no pre-filled defaults.</li>
        <li><b>Under-13 Individual Learners:</b> If an individual enters an age under 13, cloud account creation and personal data collection are blocked. They may either (a) practice locally on their device with zero personal data collected or synced, or (b) request Verifiable Parental Consent (FTC-approved Email-Plus / parental verification) before creating a cloud account.</li>
        <li><b>13+ Individual Learners:</b> Users age 13 and older consent directly to this Privacy Policy and Terms of Service.</li>
        <li><b>No Ads &amp; No Data Selling:</b> Even on consumer accounts, Vocabulum does not sell or share personal information for cross-context behavioral advertising.</li>
      </ul>

      <h2>Part C: Data Collected, Sub-Processors &amp; California Rights</h2>
      <h3>1. Data We Collect</h3>
      <ul>
        <li><b>Account details:</b> Name, @username, account origin tag (<code>school_managed</code> or <code>consumer</code>), school name (school accounts only), email address (when provided), and optional profile photo.</li>
        <li><b>Learning data:</b> Vocabulary progress and mastery stats, saved words and sets, personal word notes, class memberships, and reminder schedules.</li>
        <li><b>Teacher &amp; class content:</b> Class names, join codes, assigned books, custom word lists, and class mastery summaries.</li>
        <li><b>Notifications (optional):</b> Web Push subscription tokens only if you enable reminders.</li>
      </ul>

      <h3>2. Sub-Processors</h3>
      <ul>
        <li><b>Supabase:</b> Encrypted PostgreSQL database, Row-Level Security, and authentication.</li>
        <li><b>Vercel:</b> Web hosting and static asset delivery.</li>
        <li><b>Google:</b> Optional Google Sign-In and optional Google Classroom roster import for teachers.</li>
        <li><b>Groq:</b> Generating classroom-safe example sentences. <b>Zero student or user PII is sent to Groq</b> - only the vocabulary word and part of speech.</li>
        <li><b>Resend:</b> Transactional emails (security alerts, password resets, parental consent notices, and school admin credentials).</li>
      </ul>
      <p>Audio pronunciation runs locally on your device using WebAssembly (Piper) or your browser's speech engine.</p>

      <h3>3. California Privacy Rights (CCPA / CPRA) &amp; Data Deletion</h3>
      <p>California residents (and all Vocabulum users regardless of state) have the right to:</p>
      <ul>
        <li><b>Know &amp; Export:</b> Download a portable copy of your data anytime via <b>Settings -> About -> Download My Data</b>.</li>
        <li><b>Delete:</b> Permanently delete your account and associated records anytime via <b>Settings -> Security -> Delete Account</b>.</li>
        <li><b>Correct &amp; Opt-Out:</b> Edit profile data in Settings. We do not sell or share personal information for targeted ads, and we honor Global Privacy Control (GPC) browser signals.</li>
        <li><b>Parent &amp; School Requests:</b> Parents, guardians, and school administrators may review, export, or permanently delete a student's data by emailing <b>privacy@v.demopendium.org</b>. Requests are fulfilled within 30 days.</li>
      </ul>

      <h3>4. Security &amp; Breach Notice</h3>
      <p>All data is encrypted in transit (HTTPS/TLS) and at rest with Row-Level Security. In the event of an unauthorized disclosure affecting student or personal data, we notify affected users and school districts promptly in accordance with California Civil Code § 1798.82 and applicable education privacy laws.</p>
    </div>
  `
}

function getTermsOfServiceHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:32px;line-height:1.15;margin:4px 0 8px">Terms of Service</h1>
      <p class="legal-lead">These Terms govern your use of Vocabulum. Please review the boundary below to see which rules apply to your account type.</p>

      ${BOUNDARY_TABLE_HTML}

      <h2>Part A: K-12 School &amp; Classroom Terms (<code>school_managed</code>)</h2>
      <ul>
        <li><b>Authority:</b> Teachers and school administrators signing up a class or district confirm they have authority from their school or district to use third-party educational tools and to authorize student access for educational purposes.</li>
        <li><b>Educational Use Only:</b> School-managed accounts are strictly for classroom and educational vocabulary instruction.</li>
        <li><b>DPA Precedence:</b> If your school district executes a Student Data Privacy Agreement (such as the SDPC NDPA or California AB 1584 addendum) with Vocabulum, that agreement controls in the event of any conflict with these Terms regarding Student Data.</li>
        <li><b>Teacher Content:</b> Teachers retain ownership of custom word lists and PDFs they upload and confirm they have the right to use them in class.</li>
      </ul>

      <h2>Part B: Individual Consumer Terms (<code>consumer</code>)</h2>
      <ul>
        <li><b>Eligibility:</b> Individual accounts are available to users age 13 and older, or to users under 13 only with Verifiable Parental Consent (or in anonymous local-only practice mode with zero personal data collected).</li>
        <li><b>Independent Use:</b> Individual accounts are self-directed consumer accounts and are not covered by FERPA or school district agreements.</li>
        <li><b>Account Separation:</b> Do not attempt to merge a school-managed student account into a personal consumer account without parent or school authorization.</li>
      </ul>

      <h2>Part C: General Terms (Applies to All Users)</h2>
      <ul>
        <li><b>Acceptable Use:</b> Keep usernames respectful, do not spam class join codes, do not abuse the Report Example tool, and do not attempt to bypass classroom locks or security controls.</li>
        <li><b>Public Domain Books &amp; Copyright:</b> Built-in classics are U.S. public-domain works. Copyright or DMCA notices can be sent to <b>privacy@v.demopendium.org</b>.</li>
        <li><b>Provided "As Is":</b> Vocabulum is provided <b>"as is"</b> and <b>"as available"</b> without warranties of any kind. To the fullest extent permitted by law (without waiving mandatory California consumer protections where prohibited), Vocabulum is not liable for indirect, incidental, or consequential damages arising from use of the service or temporary downtime.</li>
        <li><b>Termination:</b> You may delete your account anytime in Settings. We may suspend accounts that violate these Terms or threaten student safety.</li>
        <li><b>Contact:</b> Questions, parent requests, or district agreements: <b>privacy@v.demopendium.org</b>.</li>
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
