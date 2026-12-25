// Zero-dependency local dev server for Vocabulum (mirrors vercel.json rewrites + auto-rebuilds src/)
// Usage: node scripts/dev-server.mjs [port]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cliArgs = process.argv.slice(2)
const portArg = cliArgs.find(a => /^\d+$/.test(a))
const openArg = cliArgs.find(a => a === '--open' || a.startsWith('--open='))
const port = Number(process.env.PORT || portArg || 8080)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm'
}

const EXACT_REWRITES = {
  '/': '/index.html',
  '/settings': '/settings.html',
  '/admin': '/admin.html',
  '/admin/login': '/admin.html',
  '/school-admin': '/admin.html',
  '/districts': '/districts.html',
  '/login': '/index.html',
  '/setup': '/index.html',
  '/terms': '/index.html',
  '/privacy': '/index.html',
  '/about': '/index.html',
  '/app': '/index.html',
  '/teacher': '/index.html'
}

function resolveFile(urlPath) {
  let clean = decodeURIComponent(urlPath.split('?')[0])
  if (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1)
  if (EXACT_REWRITES[clean]) clean = EXACT_REWRITES[clean]
  else if (clean.startsWith('/app/') || clean.startsWith('/teacher/')) clean = '/index.html'

  const abs = path.resolve(root, '.' + clean)
  if (!abs.startsWith(root)) return null
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs
  return null
}

let buildTimer = null
let building = false
function runBuild(reason = 'startup') {
  if (building) return
  building = true
  execFile(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: root }, (err, stdout, stderr) => {
    building = false
    if (err) console.error(`[build:${reason}] failed:`, stderr || err.message)
    else console.log(`[build:${reason}] ${stdout.trim().split('\n').join(' | ')}`)
  })
}

function watchSrc() {
  const dirs = ['src/app', 'src/desktop', 'src/styles'].map(d => path.join(root, d))
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue
    try {
      fs.watch(dir, (_evt, filename) => {
        if (!filename) return
        clearTimeout(buildTimer)
        buildTimer = setTimeout(() => runBuild(`watch:${filename}`), 120)
      })
    } catch {}
  }
}

runBuild('startup')
watchSrc()

const server = http.createServer((req, res) => {
  const filePath = resolveFile(req.url || '/')
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
    return
  }
  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store, no-cache, must-revalidate'
  })
  fs.createReadStream(filePath).pipe(res)
})

server.listen(port, '127.0.0.1', () => {
  const baseUrl = `http://localhost:${port}`
  console.log(`Vocabulum dev server ready at ${baseUrl}`)
  if (openArg) {
    const suffix = openArg.includes('=') ? openArg.split('=')[1] : ''
    const targetUrl = `${baseUrl}${suffix.startsWith('/') ? suffix : (suffix ? '/' + suffix : '')}`
    const opener = process.platform === 'darwin' ? 'open' : (process.platform === 'win32' ? 'cmd' : 'xdg-open')
    const openerArgs = process.platform === 'win32' ? ['/c', 'start', '', targetUrl] : [targetUrl]
    execFile(opener, openerArgs, () => {})
  }
})
