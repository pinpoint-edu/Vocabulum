function openHome() {
  dEntryMode = 'home'
  dForceEntry = false
  pushDesktopUrl('/')
  render()
}

function openLegal(type) {
  dEntryMode = type === 'terms' ? 'terms' : 'privacy'
  dForceEntry = true
  pushDesktopUrl(type === 'terms' ? '/terms' : (type === 'about' ? '/about' : '/privacy'))
  render()
}

function openFullSettings(tab = 'account') {
  window.location.href = `/settings?tab=${encodeURIComponent(tab || 'account')}`
}

function onSignOut() {
  dEntryMode = 'home'
  dForceEntry = false
  pushDesktopUrl('/')
  render()
}

window.VOCABULUM_DESKTOP = { init, render, isDesktopViewport, openHome, openLegal, openFullSettings, onSignOut }
})()
