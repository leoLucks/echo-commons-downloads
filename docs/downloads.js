function officialLink(value) {
  if (typeof value !== 'string' || !value) return undefined
  try {
    const url = new URL(value, location.href)
    if (url.protocol === 'https:' || url.origin === location.origin) return url.href
  } catch {
    return undefined
  }
}

async function showInstaller(entry, channels) {
  const { package: platform, extension } = entry.dataset
  const version = channels.versions?.[platform] || channels.version
  if (!/^v\d+\.\d+\.\d+$/.test(version)) return
  const filename = `echo-commons-${version}-${platform}.${extension}`
  const published = officialLink(channels.packages?.[platform])
  let href
  if (published && new URL(published).pathname.endsWith(`/${filename}`)) {
    href = published
  } else if (channels.localPackages !== false) {
    const local = new URL(`./packages/${filename}`, location.href)
    try {
      const response = await fetch(local, { method: 'HEAD', cache: 'no-cache' })
      if (response.ok && response.headers.get('content-type') === 'application/octet-stream') href = local.href
    } catch {
      return
    }
  }
  if (!href) return
  const link = entry.querySelector('a')
  link.href = href
  link.setAttribute('download', filename)
  link.hidden = false
  entry.querySelector('.package-status').hidden = true
  const label = document.createElement('span')
  label.textContent = ` · ${version}`
  entry.querySelector('.platform-system')?.append(label)
  const fallback = officialLink(channels.fallbacks?.[platform])
  if (fallback && new URL(fallback).pathname.endsWith(`/${filename}`) && fallback !== href) {
    const backup = document.createElement('a')
    backup.className = 'button button-download'
    backup.href = fallback
    backup.textContent = '备用下载（GitHub）'
    backup.setAttribute('download', filename)
    link.after(backup)
  }
}

async function showChannels() {
  let channels = {}
  try {
    const response = await fetch('./channels.json', { cache: 'no-cache' })
    if (response.ok) channels = await response.json()
  } catch {
    // The player link is still available from the self-hosted site.
  }
  const currentPlayer = /\/download(?:\/index\.html|\/)$/.test(location.pathname) ? '../' : undefined
  const player = officialLink(channels.appUrl || currentPlayer)
  if (player) {
    for (const link of document.querySelectorAll('[data-web-link]')) link.href = player
  }
  if (typeof channels.version === 'string' && channels.version) {
    const version = document.querySelector('[data-version]')
    version.textContent = `最新发行版本 ${channels.version} · 各平台版本见下方`
    version.hidden = false
  }
  await Promise.all([...document.querySelectorAll('[data-package]')].map((entry) => showInstaller(entry, channels)))
}

void showChannels()

const topButton = document.querySelector('.record-top')
function updateTopButton() {
  const overflow = Math.max(0, document.documentElement.scrollHeight - innerHeight)
  const offset = Math.min(overflow, Math.max(0, scrollY))
  topButton.hidden = overflow <= 2 || offset < Math.min(220, overflow / 3)
  topButton.style.setProperty('--cd-scroll-offset', offset)
}
addEventListener('scroll', updateTopButton, { passive: true })
addEventListener('resize', updateTopButton)
topButton.addEventListener('click', () => {
  document.querySelector('#top').focus({ preventScroll: true })
  scrollTo({ top: 0 })
})
updateTopButton()
