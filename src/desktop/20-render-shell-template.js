  const collapsed = !inSettings && Boolean(state.sidebarCollapsed)
  const themeLabel = (state.theme || 'system')[0].toUpperCase() + (state.theme || 'system').slice(1)
  const settingsNavItems = [
    { id: 'account', icon: 'person', label: 'Account' },
    { id: 'personalization', icon: 'palette', label: 'Personalization' },
    { id: 'notifications', icon: 'notifications_active', label: 'Notifications' },
    { id: 'classes', icon: 'groups', label: 'Classes & School' },
    { id: 'about', icon: 'info', label: 'About & Legal' }
  ]

  shell.innerHTML = `
    <aside class="dk-sidebar ${collapsed ? 'collapsed' : ''}">
      <div class="dk-brand">
        ${collapsed ? `
          <button class="dk-logo-btn" id="dkSidebarToggle" data-tip="Expand Sidebar" aria-label="Expand Sidebar">
            <img src="${getSealLogoUrl(192)}" alt="Vocabulum" style="border:none;border-radius:0;background:transparent">
            <span class="dk-logo-overlay">${ms('left_panel_open', 'ms-sm')}</span>
          </button>
        ` : (inSettings ? `
          <div style="display:flex;flex-direction:column;gap:3px;min-width:0;align-items:flex-start">
            ${getWordmarkHtml(36)}
            <div class="app-pos" style="font-size:11px;padding-left:2px;text-align:left">${isTeacher ? 'Teacher Studio' : 'for Desktop'}</div>
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;align-items:flex-start">
            <button class="dk-wm-toggle" id="dkSidebarToggle" data-tip="Collapse Sidebar" aria-label="Collapse Sidebar">
              ${getWordmarkHtml(36)}
              <span class="dk-wm-collapse-ic">${ms('left_panel_close', 'ms-sm')}</span>
            </button>
            <div class="app-pos" style="font-size:11px;padding-left:2px;text-align:left">${isTeacher ? 'Teacher Studio' : 'for Desktop'}</div>
          </div>
        `)}
      </div>

      <nav class="dk-nav">
        ${(() => {
          const tClasses = isTeacher ? getTeacherClasses() : []
          const hasOpenTeacherClass = isTeacher && activeTab === 'classes' && Boolean(dOpenClassId && tClasses.some(c => c.id === dOpenClassId))
          return navItems.map(n => {
            const isNavOn = (isTeacher && n.id === 'classes')
              ? (activeTab === 'classes' && !hasOpenTeacherClass)
              : (activeTab === n.id)
            return `
          <button class="dk-nav-btn ${isNavOn ? 'on' : ''}" data-dk-nav="${n.id}" data-tip="${escapeHtml(n.label)}">
            ${ms(n.icon, 'ms-sm')}
            <span class="dk-nav-label" style="flex:1;text-align:left">${n.label}</span>
            ${n.badge ? `<span class="dk-badge">${n.badge}</span>` : ''}
          </button>
        `
          }).join('')
        })()}
        ${(() => {
          const adm = deps.getAdminStatus ? deps.getAdminStatus() : null
          if (!adm || (!adm.isPlatformAdmin && !adm.isDistrictAdmin)) return ''
          return `
            <a class="dk-nav-btn" href="/admin" style="text-decoration:none;color:var(--red)" data-tip="${adm.isPlatformAdmin ? 'Admin Console' : 'District Console'}">
              ${ms('admin_panel_settings', 'ms-sm')}
              <span class="dk-nav-label" style="flex:1;text-align:left">${adm.isPlatformAdmin ? 'Admin Console' : 'District Console'}</span>
            </a>
          `
        })()}
        ${isTeacher && !inSettings ? (() => {
          const tList = getTeacherClasses()
          const gcPalette = ['terracotta', 'sage', 'slate', 'ochre']
          if (!tList.length) return ''
          return `
            <div class="dk-side-divider"></div>
            <div class="dk-side-subhead">Classes</div>
            <div class="dk-side-cls-list">
              ${tList.map((c, idx) => {
                const cTheme = c.color || gcPalette[idx % gcPalette.length]
                const subjIc = deps.getSubjectIcon ? deps.getSubjectIcon(c.subject || c.name, c.icon) : 'menu_book'
                const isOpen = activeTab === 'classes' && dOpenClassId === c.id
                return `
                  <button class="dk-nav-btn dk-side-cls-btn ${isOpen ? 'on' : ''}" data-dk-sidecls="${escapeHtml(c.id)}" data-tip="${escapeHtml(c.name)}${c.isCoTeacher ? ' (Co-Teacher)' : ''}">
                    <span class="dk-side-cls-ic ${escapeHtml(cTheme)}">${ms(subjIc, 'ms-xs')}</span>
                    <span class="dk-nav-label" style="flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(c.name)}</span>
                    ${c.isCoTeacher ? `<span class="dk-badge" title="Co-Teacher" style="font-size:9.5px;padding:1px 5px">Co</span>` : ''}
                  </button>
                `
              }).join('')}
            </div>
          `
        })() : ''}
        ${inSettings ? `
          <div class="dk-side-divider"></div>
          <div class="dk-side-subhead">Settings</div>
          ${settingsNavItems.map(s => `
            <button class="dk-nav-btn ${dSettingsTab === s.id ? 'on' : ''}" data-dk-settab="${s.id}">
              ${ms(s.icon, 'ms-sm')}
              <span class="dk-nav-label" style="flex:1;text-align:left">${s.label}</span>
            </button>
          `).join('')}
        ` : ''}
      </nav>

      <div class="dk-side-foot">
        <div class="dk-side-foot-row">
          <div class="dk-foot-user" title="${escapeHtml(getDisplayName())}">
            <span class="dk-foot-name">${escapeHtml(state.profile.firstName || getDisplayName())}</span>
            ${state.profile.username ? `<span class="dk-foot-handle">@${escapeHtml(state.profile.username)}</span>` : ''}
          </div>
          <div class="dk-foot-btns">
            <button class="dk-foot-sq ${inSettings ? 'on' : ''}" id="dkSettingsBtn" title="Settings" data-tip="Settings" aria-label="Settings">
              ${ms('settings', 'ms-sm')}
            </button>
            <button class="dk-foot-sq dk-foot-avatar" id="dkSideAccountBtn" title="${escapeHtml(getDisplayName())}" data-tip="Account" aria-label="Account menu">
              ${state.profile.avatar ? `<img src="${escapeHtml(state.profile.avatar)}" alt="">` : ms('person', 'ms-sm')}
            </button>
          </div>
        </div>
      </div>
    </aside>
    <main class="dk-main">
      <div class="dk-inner ${(() => {
        const navKey = `${isTeacher ? 't' : 's'}|${activeTab}|${dOpenClassId || ''}|${dOpenStuClassId || ''}|${dClassSubTab}|${dStuClassSubTab}`
        const changed = dLastNavKey && dLastNavKey !== navKey
        dLastNavKey = navKey
        return changed ? 'dk-nav-enter' : ''
      })()}">${mainHtml}</div>
    </main>
    ${dFullscreenCode ? `
      <div class="dk-code-fs" id="dkCodeFsOverlay">
        <div class="dk-code-fs-top">
          <div>
            <div class="app-eyebrow" style="color:var(--red)">JOIN CLASSROOM</div>
            <div class="serif" style="font-size:28px">${escapeHtml(dFullscreenCode.name)}</div>
          </div>
          <button class="app-btn" id="dkFsClose" style="flex:none;padding:10px 18px">${ms('close', 'ms-sm')} Close (Esc)</button>
        </div>
        <div class="dk-code-fs-center">
          <div class="dk-code-fs-val">${escapeHtml(dFullscreenCode.code)}</div>
          <div class="dk-code-fs-steps">
            <span><b>1.</b> Go to <b>v.demopendium.org</b> &amp; sign in</span>
            <span><b>2.</b> Open <b>Classes</b></span>
            <span><b>3.</b> Enter this code or open the invite link</span>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
            <button class="app-btn p" id="dkFsCopy" style="flex:none;padding:12px 24px;font-size:15px">${ms('content_copy', 'ms-sm')} Copy Join Code</button>
            <button class="app-btn" id="dkFsCopyLink" style="flex:none;padding:12px 24px;font-size:15px">${ms('link', 'ms-sm')} Copy Invite Link</button>
          </div>
        </div>
      </div>
    ` : ''}
  `

