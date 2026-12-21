;(() => {
const EFFECTIVE_DATE = 'December 20, 2026'

function getPrivacyPolicyHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:32px;line-height:1.15;margin:4px 0 8px">Privacy Policy</h1>
      <p class="legal-lead">Vocabulum ("we," "our," or "us") is a vocabulary learning app built for students, teachers, and K-12 schools. This policy explains in plain English what we collect, who processes it, and how you can view or delete your data.</p>

      <h2>1. Our Commitments</h2>
      <ul>
        <li><b>No ads or trackers:</b> We do not show ads, run third-party ad trackers, sell student data, or build commercial profiles.</li>
        <li><b>COPPA &amp; FERPA:</b> Vocabulum is designed to comply with the Children's Online Privacy Protection Act (COPPA) and the Family Educational Rights and Privacy Act (FERPA).</li>
        <li><b>District Agreements:</b> We will sign a standard Student Data Privacy Agreement (SDPC NDPA) upon request from any school or district.</li>
      </ul>

      <h2>2. Data We Collect</h2>
      <ul>
        <li><b>Account details:</b> Name, @username, school name, email address (when provided), and optional profile photo.</li>
        <li><b>Learning data:</b> Vocabulary progress and mastery stats, saved words and sets, personal word notes, class memberships, and reminder schedules.</li>
        <li><b>Teacher &amp; class content:</b> Class names, join codes, assigned books, custom word lists, and class mastery summaries.</li>
        <li><b>Notifications (optional):</b> Web Push subscription tokens only if you enable reminders.</li>
      </ul>
      <p>We do not collect sensitive personal data (such as home address, phone number, grades outside Vocabulum, or behavioral tracking across other sites).</p>

      <h2>3. Children Under 13 (COPPA)</h2>
      <ul>
        <li><b>School Official model:</b> For students under 13, Vocabulum is intended for use through a school or teacher acting as the parent's agent for educational purposes under COPPA and FERPA. Independent under-13 signups require a parent or guardian's email and consent.</li>
        <li><b>Locked-down student profiles:</b> Student accounts have no public profiles, no social feeds, and no student-to-student messaging. School admin rosters automatically redact student emails and personal word notes.</li>
      </ul>

      <h2>4. Sub-Processors (What Runs Under the Hood)</h2>
      <p>We use a small set of infrastructure providers solely to operate Vocabulum:</p>
      <ul>
        <li><b>Supabase:</b> Encrypted PostgreSQL database, Row-Level Security, and user authentication.</li>
        <li><b>Vercel:</b> Web application hosting and static asset delivery.</li>
        <li><b>Google:</b> Optional Google Sign-In and optional Google Classroom roster import for teachers.</li>
        <li><b>Groq:</b> Generating classroom-safe example sentences. <b>No student PII is ever sent to Groq</b> - only the vocabulary word and part of speech.</li>
        <li><b>Resend:</b> Transactional emails (security alerts, password resets, and school admin credentials).</li>
      </ul>
      <p>Audio pronunciation runs locally on your device using WebAssembly (Piper) or your browser's built-in speech engine.</p>

      <h2>5. Parent, Student &amp; School Rights</h2>
      <ul>
        <li><b>View &amp; export:</b> You can download a copy of your data anytime from <b>Settings -> About -> Download My Data</b>.</li>
        <li><b>Permanent deletion:</b> You can permanently delete your account and associated records anytime from <b>Settings -> Security -> Delete Account</b>.</li>
        <li><b>Parent or school requests:</b> Parents, guardians, and school administrators may request to review, export, or permanently delete a student's data by emailing <b>privacy@v.demopendium.org</b>. We respond promptly and delete records within 30 days.</li>
      </ul>

      <h2>6. Security &amp; Contact</h2>
      <p>Data is encrypted in transit (HTTPS/TLS) and at rest, with Row-Level Security restricting access to authorized users and classes. Questions, deletion requests, or NDPA requests can be sent to <b>privacy@v.demopendium.org</b>.</p>
    </div>
  `
}

function getTermsOfServiceHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:32px;line-height:1.15;margin:4px 0 8px">Terms of Service</h1>
      <p class="legal-lead">By using Vocabulum, you agree to these Terms and our Privacy Policy. If you are using Vocabulum for a school or district, you confirm that you have authority from your institution to use third-party educational tools.</p>

      <h2>1. Age &amp; Authority</h2>
      <ul>
        <li>Students under 13 may use Vocabulum only through an account authorized by their school/teacher or with verifiable parent/guardian consent.</li>
        <li>Teachers and school administrators confirm they have the necessary school or district authorization before inviting students or importing class rosters.</li>
      </ul>

      <h2>2. Acceptable Use</h2>
      <ul>
        <li><b>Teachers:</b> You are responsible for the custom words, sets, and PDFs you upload and confirm you have the right to use them in your classroom.</li>
        <li><b>Students:</b> Keep usernames respectful, do not spam class join codes, and do not abuse the Report Example tool.</li>
        <li><b>Security:</b> Do not attempt to access other users' accounts, bypass classroom locks, or disrupt the service.</li>
      </ul>

      <h2>3. Content &amp; Public Domain Books</h2>
      <p>Built-in literary classics are U.S. public-domain works. Teachers retain ownership of the custom vocabulary lists they create. If you believe any content infringes your copyright, email <b>privacy@v.demopendium.org</b> and we will review and remove it promptly.</p>

      <h2>4. Service Provided "As Is"</h2>
      <p>Vocabulum is provided <b>"as is"</b> and <b>"as available"</b> without warranties of any kind. While we work hard to keep the service reliable and accurate, we cannot guarantee uninterrupted uptime. To the fullest extent permitted by law, Vocabulum and its creators are not liable for indirect, incidental, or consequential damages arising from your use of the service (including outages or lost study time).</p>

      <h2>5. Termination &amp; Changes</h2>
      <p>You may stop using Vocabulum or delete your account at any time. We may suspend accounts that violate these Terms or put student safety at risk. If we make material changes to these Terms, we will update the effective date above.</p>

      <h2>6. Contact</h2>
      <p>Questions about these Terms or school agreements? Email <b>privacy@v.demopendium.org</b>.</p>
    </div>
  `
}

window.VOCABULUM_LEGAL = {
  EFFECTIVE_DATE,
  getPrivacyPolicyHtml,
  getTermsOfServiceHtml
}
})()
