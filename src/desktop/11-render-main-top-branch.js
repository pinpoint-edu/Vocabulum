  let mainHtml = ''
  const inSettings = activeTab === 'settings'

  if (inSettings) {
    const user = deps.DB?.getUser?.()
    const perm = deps.getNotifState ? deps.getNotifState() : 'default'
    const upd = deps.getUpdateInfo ? deps.getUpdateInfo() : { updateAvailable: false, updateStatus: '' }
    const devOn = deps.getDevUnlocked ? deps.getDevUnlocked() : false
    const chosenIds = Array.isArray(state.profile.interests) ? state.profile.interests : []
    const appIcons = deps.APP_ICONS || []
    const secTitles = {
      account: ['ACCOUNT', 'Account & Security'],
      personalization: ['PERSONALIZATION', 'Appearance & Learning'],
      notifications: ['NOTIFICATIONS', 'Alerts & Reminders'],
      classes: ['CLASSES & SCHOOL', 'School & Sync'],
      about: ['ABOUT & LEGAL', 'About Vocabulum']
    }
    const [secEye, secTitle] = secTitles[dSettingsTab] || secTitles.account

    mainHtml = `
      <div class="dk-top">
        <div>
          <div class="app-eyebrow">${secEye}</div>
          <h1 class="dk-h1">${secTitle}</h1>
        </div>
        <button class="app-btn" id="dkSetBackApp" style="flex:none;padding:9px 15px">${ms('arrow_back', 'ms-sm')} Back to ${isTeacher ? 'Classes' : 'Home'}</button>
      </div>

      ${dSettingsTab === 'account' ? `
        <div class="dk-home-grid">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
              <div class="app-eyebrow set-label">${ms('verified_user', 'ms-xs')} Signed-In Account</div>
              <div class="prof-info-row"><span class="k">${ms('mail', 'ms-xs')} Email</span><span class="v">${escapeHtml(user?.email || 'Not signed in')}</span></div>
              <div class="prof-info-row"><span class="k">${ms('person', 'ms-xs')} Display Name</span><span class="v">${escapeHtml(getDisplayName())}</span></div>
              <div class="prof-info-row"><span class="k">${ms('alternate_email', 'ms-xs')} Username</span><span class="v">@${escapeHtml(state.profile.username || 'none')}</span></div>
              <div class="app-btns" style="margin-top:2px">
                <button class="app-btn" id="dkSetEditProfBtn">${ms('edit', 'ms-sm')} Edit Profile</button>
                <button class="app-btn" id="dkSetSyncBtn">${ms('sync', 'ms-sm')} Sync Now</button>
                <button class="app-btn" id="dkSetSignOutBtn" style="color:var(--red)">${ms('logout', 'ms-sm')} Sign Out</button>
              </div>
            </div>

            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('lock', 'ms-xs')} Change Password</div>
              <div class="app-pos">Update the password for your Vocabulum account (minimum 6 characters).</div>
              <input class="app-input" id="dkNewPassInp" type="password" placeholder="New password">
              <input class="app-input" id="dkConfPassInp" type="password" placeholder="Confirm new password">
              <button class="app-btn p" id="dkSavePassBtn" style="align-self:flex-start;flex:none;padding:9px 18px">${ms('key', 'ms-sm')} Update Password</button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div class="app-eyebrow set-label">${ms('passkey', 'ms-xs')} Passkeys</div>
                <span class="app-pill ${dPasskeyState.list.length ? '' : 'red'}" style="font-size:11px">${dPasskeyState.list.length ? `${dPasskeyState.list.length} Active` : 'None'}</span>
              </div>
              <div class="app-pos" style="line-height:1.5">Sign in instantly with Face ID, Touch ID, Windows Hello, or your device PIN without typing a password.</div>
              ${dPasskeyState.list.length ? `
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${dPasskeyState.list.map(pk => `
                    <div class="about-row">
                      <div style="min-width:0">
                        <div style="font-weight:600;font-size:13.5px">${escapeHtml(pk.device_name || 'Device Passkey')}</div>
                        <div class="app-pos" style="font-size:11.5px">Added ${new Date(pk.created_at).toLocaleDateString()}</div>
                      </div>
                      <button class="sq-del-btn icon-only" data-dk-delpk="${escapeHtml(pk.id)}" title="Remove passkey" aria-label="Remove passkey">${ms('delete', 'ms-xs')}</button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              ${deps.DB?.isPasskeySupported?.() ? `
                <button class="app-btn p" id="dkAddPasskeyBtn" style="align-self:flex-start;flex:none;padding:9px 16px">${ms('fingerprint', 'ms-sm')} Add Passkey</button>
              ` : `<div class="app-pos" style="font-size:12px">Passkeys are not supported in this browser.</div>`}
            </div>
            <div class="app-card danger-zone-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label" style="color:var(--red)">${ms('warning', 'ms-xs')} Danger Zone</div>
              <div class="serif" style="font-size:21px;line-height:1.2">Delete Account</div>
              <div class="app-pos" style="line-height:1.5">Permanently deletes your account, saved sets, progress, and <b>every class you created as a teacher</b> (students will no longer see those classes). This cannot be undone.</div>
              <input class="app-input" id="dkDelAcctInp" placeholder="Type DELETE to confirm">
              <button class="app-btn" id="dkDelAcctBtn" style="width:100%;color:var(--red);border-color:var(--red)">${ms('delete_forever', 'ms-sm')} Delete Account Permanently</button>
            </div>
          </div>
        </div>
      ` : dSettingsTab === 'personalization' ? `
        <div class="dk-home-grid">
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('palette', 'ms-xs')} Appearance</div>
              <div class="app-seg">
                <button class="${(state.theme || 'system') === 'system' ? 'on' : ''}" data-dk-settheme="system">${ms('contrast', 'ms-xs')}System</button>
                <button class="${state.theme === 'light' ? 'on' : ''}" data-dk-settheme="light">${ms('light_mode', 'ms-xs')}Light</button>
                <button class="${state.theme === 'dark' ? 'on' : ''}" data-dk-settheme="dark">${ms('dark_mode', 'ms-xs')}Dark</button>
                <button class="${state.theme === 'mesa' ? 'on' : ''}" data-dk-settheme="mesa">${ms('landscape', 'ms-xs')}Mesa</button>
              </div>
            </div>
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('apps', 'ms-xs')} Website Icon</div>
              <div class="icon-picker-grid">
                ${appIcons.map(ic => `
                  <button class="icon-opt ${(state.appIcon || 'mesa') === ic.id ? 'on' : ''}" data-dk-seticon="${ic.id}">
                    <img src="assets/logos/icon/${ic.id}/vocabulum-${ic.id}-512.png?v=153" alt="${ic.label}" width="64" height="64" decoding="async">
                    <span>${ic.label}</span>
                  </button>
                `).join('')}
              </div>
              <div class="app-pos" style="font-size:12px">Updates the browser tab favicon and sidebar logo immediately.</div>
            </div>
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div class="app-eyebrow set-label">${ms('speed', 'ms-xs')} Vocabulary Level</div>
              <div class="prof-info-row"><span class="k">Current Level</span><span class="v">${escapeHtml(state.profile.ageGroup || 'Intermediate')}</span></div>
              <button class="app-btn" id="dkSetCalibBtn" style="width:100%">${ms('speed', 'ms-sm')} Take 30-Second Level Check</button>
            </div>
          </div>

          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('interests', 'ms-xs')} Interests (${chosenIds.length} Selected)</div>
            <div class="dk-int-grid" style="grid-template-columns:repeat(3,1fr)">
              ${INTEREST_OPTIONS.map(opt => `
                <button class="interest-box ${chosenIds.includes(opt.id) ? 'on' : ''}" data-dk-profint="${opt.id}" style="padding:9px 8px;font-size:12.5px">${escapeHtml(opt.label)}</button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : dSettingsTab === 'notifications' ? `
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="app-eyebrow set-label">${ms('notifications_active', 'ms-xs')} Daily Reminders (${state.reminders.filter(r => r.enabled).length} Active)</div>
              <button class="app-btn p" id="dkSetManageRemBtn" style="flex:none;padding:7px 14px">Manage Reminders</button>
            </div>
            ${state.reminders.length ? state.reminders.map(r => `
              <div class="about-row">
                <span><b>${escapeHtml(r.time)}</b> <small style="color:var(--mute)">${escapeHtml(deps.describeReminderRule ? deps.describeReminderRule(r) : '')}</small></span>
                <button class="sq-toggle ${r.enabled ? 'on' : ''}" data-dk-remtog="${r.id}" aria-label="Toggle reminder"></button>
              </div>
            `).join('') : `<div class="app-pos">No reminders configured yet.</div>`}
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('notifications', 'ms-xs')} Browser Push Status</div>
            <div class="prof-info-row"><span class="k">Permission</span><span class="v" style="text-transform:capitalize">${escapeHtml(perm)}</span></div>
            ${perm !== 'granted' ? `<button class="app-btn p" id="dkSetEnableNotifBtn" style="width:100%">${ms('notifications_active', 'ms-sm')} Enable Browser Notifications</button>` : `<div class="app-pos">Background reminders and class invitation notifications are active on this browser.</div>`}
          </div>
        </div>
      ` : dSettingsTab === 'classes' ? `
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('account_balance', 'ms-xs')} School &amp; Role</div>
            <div class="prof-info-row"><span class="k">School</span><span class="v">${escapeHtml(state.profile.school || 'Not connected')}</span></div>
            <div class="prof-info-row"><span class="k">Account Role</span><span class="v" style="text-transform:capitalize">${escapeHtml(state.role || 'student')}</span></div>
            <div class="prof-info-row"><span class="k">${isTeacher ? 'Active Classes' : 'Joined Classes'}</span><span class="v">${isTeacher ? getTeacherClasses().length : (state.joinedClasses || []).length}</span></div>
            <div class="app-btns" style="margin-top:4px">
              <button class="app-btn" id="dkSetSchoolBtn">${ms('search', 'ms-sm')} ${state.profile.school ? 'Change School' : 'Find School'}</button>
              <button class="app-btn p" id="dkSetRefreshClsBtn">${ms('refresh', 'ms-sm')} Sync Classes</button>
            </div>
          </div>
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div class="app-eyebrow set-label">${ms('sync', 'ms-xs')} Sync Behavior</div>
            <div class="app-pos" style="line-height:1.5">Your classes, books, study sets, and syllabus units sync automatically on sign-in and whenever you click Sync Classes. If a teacher removes you from a class or deletes their account, those classes are automatically cleared from your view.</div>
          </div>
        </div>
      ` : `
        <div class="dk-home-grid">
          <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;align-items:center;gap:12px">
              <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="width:48px;height:48px;border:none;border-radius:0;background:transparent">
              <div>
                <div class="serif" style="font-size:20px;line-height:1.15">Vocabulum</div>
                <div class="app-pos" style="margin-top:2px">Daily English &amp; curriculum vocabulary</div>
              </div>
            </div>
            <div class="about-row" id="dkSetVerRow" style="cursor:pointer"><span>${ms('tag', 'ms-sm ms-mute')} Version</span><span class="mono">v${escapeHtml(deps.APP_VERSION || '')}</span></div>
            <div class="about-row"><span>${ms('build', 'ms-sm ms-mute')} Build</span><span class="mono">${escapeHtml(String(deps.APP_BUILD || '').replace('vocabulum-pwa-', ''))}</span></div>
            <div class="about-row"><span>${ms('record_voice_over', 'ms-sm ms-mute')} Voice Engine</span><span>${escapeHtml(deps.getVoiceStatus ? deps.getVoiceStatus() : '')}</span></div>
            <div class="about-row"><span>${ms('cloud', 'ms-sm ms-mute')} Cloud</span><span>${escapeHtml(deps.DB ? deps.DB.getStatusLabel() : 'Local Only')}</span></div>
            ${upd.updateStatus ? `<div class="app-pos" style="color:${upd.updateAvailable ? 'var(--red)' : 'var(--mute)'}">${escapeHtml(upd.updateStatus)}</div>` : ''}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
              <button class="app-btn" id="dkSetCheckUpdBtn" style="flex:1">${ms('refresh', 'ms-sm')} Check for Updates</button>
              ${upd.updateAvailable ? `<button class="app-btn p" id="dkSetApplyUpdBtn" style="flex:1">${ms('system_update', 'ms-sm')} Update Now</button>` : ''}
            </div>
            <div class="app-btns" style="margin-top:2px">
              <button class="app-btn" id="dkSetPrivacyBtn">${ms('shield', 'ms-xs')} Privacy Policy</button>
              <button class="app-btn" id="dkSetTermsBtn">${ms('gavel', 'ms-xs')} Terms of Service</button>
            </div>
          </div>

          ${devOn ? `
            <div class="app-card" style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="app-eyebrow set-label">${ms('terminal', 'ms-xs')} Dev Tools</div>
                <button class="chip-btn" id="dkHideDevBtn">Hide</button>
              </div>
              <button class="app-btn p" id="dkDevSwitchRoleBtn" style="width:100%">${ms(isTeacher ? 'school' : 'co_present', 'ms-sm')} Switch to ${isTeacher ? 'Student' : 'Teacher'} UI</button>
              ${isTeacher ? `
                <button class="app-btn ${state.districtPlan ? 'saved' : ''}" id="dkDevDistBtn" style="width:100%">${ms(state.districtPlan ? 'verified' : 'lock', 'ms-sm')} District Plan: ${state.districtPlan ? 'ON' : 'OFF'}</button>
              ` : ''}
            </div>
          ` : `
            <div class="app-card" style="display:flex;flex-direction:column;gap:8px;justify-content:center">
              <div class="app-eyebrow set-label">${ms('verified', 'ms-xs')} Free for Students &amp; Teachers</div>
              <div class="app-pos" style="line-height:1.5">Vocabulum is built with zero ads, zero clutter, and full U.S. student privacy compliance (FERPA / COPPA).</div>
            </div>
          `}
        </div>
      `}
    `
