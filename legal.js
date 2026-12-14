;(() => {
const EFFECTIVE_DATE = 'December 14, 2026'

function getPrivacyPolicyHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:32px;line-height:1.15;margin:4px 0 8px">Privacy Policy</h1>
      <p class="legal-lead">Vocabulum ("Vocabulum," "we," "our," or "us") is built for students, teachers, lifelong learners, and U.S. schools and districts. We are committed to protecting your privacy and complying with U.S. federal law and the privacy and student data protection laws of all 50 U.S. states and the District of Columbia.</p>

      <h2>1. Core Privacy Commitments</h2>
      <ul>
        <li><b>No Ads &amp; No Data Selling:</b> We never display third-party behavioral advertising, never sell or rent personal information or student data, and never build commercial profiles of students.</li>
        <li><b>Data Minimization:</b> We collect only the minimum information required to provide vocabulary learning, class syncing, and reminders.</li>
        <li><b>School &amp; User Ownership:</b> Students, parents, and schools retain ownership and control over their data and education records.</li>
      </ul>

      <h2>2. Information We Collect</h2>
      <ul>
        <li><b>Account Information:</b> Email address, first and last name, username, and optional profile photo (including metadata provided when you choose "Continue with Google").</li>
        <li><b>Educational &amp; Learning Data:</b> Selected reading stage/level, interests, connected school name, joined class codes, saved words, recall quiz progress, spaced-repetition intervals, and reminder schedules.</li>
        <li><b>Teacher &amp; District Data:</b> Created class names, 6-character join codes, assigned books/passages, custom vocabulary lists, and aggregate class mastery analytics.</li>
        <li><b>Device &amp; Notification Data:</b> Web Push subscription endpoints (only if you explicitly grant notification permission) and local offline cache stored on your device.</li>
      </ul>

      <h2>3. How We Use Information</h2>
      <p>We use your information strictly to: (a) operate and personalize Vocabulum; (b) sync your saved words, classes, and progress across devices; (c) deliver scheduled vocabulary reminders you request; (d) provide teachers with aggregate class mastery analytics; and (e) maintain security, prevent abuse, and comply with legal obligations. We do not use student data to train third-party AI advertising models or for any non-educational commercial purpose.</p>

      <h2>4. U.S. Federal Law Compliance</h2>
      <ul>
        <li><b>FERPA (Family Educational Rights and Privacy Act, 20 U.S.C. § 1232g):</b> When Vocabulum is used by a school or district, Vocabulum operates as a "School Official" with a legitimate educational interest under the direct control of the school or district regarding the use and maintenance of Education Records. We never redisclose Education Records except as authorized by the school, parent, or eligible student, or as required by law.</li>
        <li><b>COPPA (Children's Online Privacy Protection Act, 15 U.S.C. § 6501 et seq.):</b> For children under 13, Vocabulum relies on verifiable parental consent or school/district authorization under FTC School Authorization Guidance strictly for educational use. Parents and legal guardians may review their child's personal information, request deletion, and refuse further collection or use at any time by contacting us or their school administrator.</li>
        <li><b>PPRA (Protection of Pupil Rights Amendment, 20 U.S.C. § 1232h):</b> Vocabulum does not collect sensitive personal information regarding political affiliations, mental/psychological issues, religious beliefs, or family income.</li>
        <li><b>CIPA &amp; Accessibility (ADA / Section 504):</b> Vocabulum provides an ad-free, age-appropriate educational environment and strives to conform to WCAG 2.1 Level AA accessibility standards.</li>
        <li><b>CAN-SPAM Act:</b> We send only essential transactional, account security, or user-requested educational notifications.</li>
      </ul>

      <h2>5. All 50 U.S. State Student Data &amp; Consumer Privacy Laws</h2>
      <p>Vocabulum is designed to meet or exceed the highest state-level privacy requirements across all 50 U.S. states and Washington, D.C., including:</p>
      <ul>
        <li><b>State Student Data Privacy Statutes:</b> California SOPIPA (Cal. Bus. &amp; Prof. Code §§ 22584-22586) &amp; AB 1584, New York Education Law § 2-d (including the Parents' Bill of Rights for Data Privacy and Security), Illinois SOPPA (105 ILCS 85/), Colorado Student Data Transparency and Security Act (C.R.S. § 22-16-101 et seq.), Texas SCOPE Act &amp; Educ. Code Ch. 32, Connecticut PA 16-189, Florida, Virginia, Washington, Massachusetts, Ohio, and all other state K-12 student privacy statutes and Student Data Privacy Consortium (SDPC) NDPA standards.</li>
        <li><b>State Comprehensive Consumer Privacy Laws:</b> California CCPA/CPRA, Virginia VCDPA, Colorado CPA, Connecticut CTDPA, Utah UCPA, Texas TDPSA, Oregon OCPA, Montana MCDPA, Delaware DPDPA, New Jersey NJDPA, New Hampshire NHPA, Nebraska NDPA, Iowa ICDPA, Indiana INCDPA, Tennessee TIPA, Minnesota MCDPA, Maryland MODPA, Kentucky KCDPA, Rhode Island RIDTPPA, and any newly enacted state privacy laws.</li>
        <li><b>Your State Privacy Rights:</b> Regardless of which U.S. state you reside in, you have the right to: (1) know and access the personal data we hold about you; (2) correct inaccurate personal data; (3) delete your personal data; (4) obtain a portable copy of your data; (5) opt out of any sale, targeted advertising, or profiling (we do not engage in any of these); and (6) exercise your rights without discrimination.</li>
      </ul>

      <h2>6. Data Security, Retention &amp; Breach Notification</h2>
      <ul>
        <li><b>Encryption &amp; Infrastructure:</b> All data is encrypted in transit (TLS 1.2+) and at rest using Supabase (PostgreSQL with Row-Level Security policies ensuring users and classes can access only authorized records).</li>
        <li><b>Retention &amp; Deletion:</b> We retain account and learning data only while your account or school contract is active. Upon account deletion or written request from a user, parent, or school district, we permanently delete personal data within 30 days (and backups within standard rolling cycles).</li>
        <li><b>Breach Notification:</b> In the event of an unauthorized disclosure of personal or student data, we will notify affected users, schools, districts, and state regulators promptly in accordance with all applicable federal and 50-state data breach notification laws (including NY Ed Law § 2-d timelines).</li>
      </ul>

      <h2>7. Subprocessors &amp; Third-Party Services</h2>
      <p>We use a limited set of vetted infrastructure providers solely to deliver Vocabulum: Supabase (authentication and encrypted database), Vercel (web hosting), and Google OAuth (optional sign-in). Audio pronunciation synthesis runs locally in your browser using WebAssembly or your device's built-in speech engine.</p>

      <h2>8. Contact &amp; Privacy Requests</h2>
      <p>To exercise your FERPA, COPPA, or state privacy rights, request account deletion, or request a signed Student Data Privacy Agreement (NDPA) for your school or district, contact us at <b>privacy@getvocabulum.com</b>.</p>
    </div>
  `
}

function getTermsOfServiceHtml() {
  return `
    <div class="legal-doc">
      <div class="app-eyebrow" style="color:var(--red)">EFFECTIVE ${EFFECTIVE_DATE}</div>
      <h1 class="serif" style="font-size:32px;line-height:1.15;margin:4px 0 8px">Terms of Service</h1>
      <p class="legal-lead">Welcome to Vocabulum. By accessing or using Vocabulum on the web or mobile (the "Service"), you agree to these Terms of Service ("Terms") and our Privacy Policy. If you are using Vocabulum on behalf of a school or school district, you represent that you have authority to bind that institution.</p>

      <h2>1. Eligibility &amp; Student Accounts</h2>
      <ul>
        <li>Vocabulum is available to students (grades 1-12 and college), educators, independent learners, and U.S. schools and districts.</li>
        <li>If you are under 13 years old, you may use Vocabulum only with verifiable parental/guardian consent or through an account authorized by your school or school district in compliance with COPPA and applicable state law.</li>
        <li>If you are between 13 and 18 (or the age of majority in your state), you confirm that your parent, guardian, or school has reviewed and agreed to these Terms.</li>
      </ul>

      <h2>2. Accounts &amp; Acceptable Use</h2>
      <ul>
        <li>You must sign in with a valid Google or email account to access the Service and are responsible for maintaining the security of your credentials.</li>
        <li>Usernames must be respectful, alphanumeric (up to 14 characters), and must not impersonate another person or violate school conduct policies.</li>
        <li>You agree not to misuse the Service, attempt unauthorized access to other users' accounts or class records, reverse-engineer security controls, or upload unlawful, infringing, or harmful content.</li>
      </ul>

      <h2>3. Free Access &amp; District Plans</h2>
      <ul>
        <li><b>Students &amp; Individual Teachers:</b> Core learning features, daily vocabulary, flashcards, quizzes, reminders, and individual teacher classrooms are provided free of charge with no ads.</li>
        <li><b>School &amp; District Plans:</b> Optional paid contracts for schools and districts unlock district-wide curriculum features, multi-class book syncing, and administrative analytics. Paid district agreements are governed by a written order form and applicable Student Data Privacy Agreement (NDPA).</li>
      </ul>

      <h2>4. Intellectual Property, Public Domain Texts &amp; DMCA</h2>
      <ul>
        <li><b>Vocabulum Content:</b> The Vocabulum brand, interface design, software code, and original curated word banks are owned by Vocabulum and protected by U.S. copyright and trademark law.</li>
        <li><b>Public Domain Literature:</b> Full-text literary classics included in Vocabulum's library are U.S. public-domain works (published prior to 1931).</li>
        <li><b>Teacher-Submitted Content:</b> Teachers retain ownership of custom vocabulary lists and passages they add. Teachers represent that any uploaded or pasted text complies with U.S. copyright law (including Fair Use under 17 U.S.C. § 107).</li>
        <li><b>DMCA Compliance (17 U.S.C. § 512):</b> If you believe content on Vocabulum infringes your copyright, send a written DMCA notice to <b>legal@getvocabulum.com</b> with identification of the work, location on the Service, and your contact details. We promptly investigate and remove infringing material where required.</li>
      </ul>

      <h2>5. Privacy &amp; 50-State Regulatory Compliance</h2>
      <p>Your use of Vocabulum is governed by our Privacy Policy, which incorporates our compliance with FERPA, COPPA, PPRA, and all 50 U.S. state student and consumer privacy laws. Where a school district enters into a separate Data Privacy Agreement (DPA/NDPA) with Vocabulum, the DPA controls in the event of any conflict regarding Student Data.</p>

      <h2>6. Service Availability, Disclaimers &amp; Liability</h2>
      <ul>
        <li>Vocabulum is provided on an "as is" and "as available" basis. While we strive for uninterrupted reliability and accurate educational definitions, we do not warrant that the Service will be error-free or uninterrupted.</li>
        <li>To the maximum extent permitted by applicable federal and state law (and subject to mandatory consumer protection laws in your state, which are never waived where prohibited by law), Vocabulum shall not be liable for indirect, incidental, or consequential damages arising from use of the Service.</li>
      </ul>

      <h2>7. Termination &amp; Data Export</h2>
      <p>You may stop using Vocabulum and request deletion of your account at any time. We may suspend or terminate accounts that violate these Terms or threaten student safety or platform security. Upon termination, user and student data is deleted in accordance with our Privacy Policy.</p>

      <h2>8. Governing Law &amp; Changes to Terms</h2>
      <p>These Terms are governed by applicable U.S. federal law and the laws of the state in which you reside (or, for public school districts, the laws of the district's home state, without overriding any mandatory state student privacy or public-entity sovereign immunity statutes). We will provide advance notice of material changes to these Terms.</p>

      <h2>9. Contact</h2>
      <p>Questions about these Terms or district agreements? Contact us at <b>legal@getvocabulum.com</b>.</p>
    </div>
  `
}

window.VOCABULUM_LEGAL = {
  EFFECTIVE_DATE,
  getPrivacyPolicyHtml,
  getTermsOfServiceHtml
}
})()
