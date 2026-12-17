// 全量 HTML 内部链接 / 资源 / 锚点扫描（本地构建产物）。
// 用法：node tools/audit-links.mjs [--json=<path>]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WORKSPACE = path.resolve(ROOT, '..')
const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const i = a.indexOf('=')
  return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]
}))

const SITES = {
  'diuci.com': { id: 'home', roots: ['_deploy'], url: 'https://diuci.com/' },
  'www.diuci.com': { id: 'home', roots: ['_deploy'], url: 'https://diuci.com/' },
  'k12.diuci.com': { id: 'k12', roots: ['k12-site/site/.vitepress/dist'], url: 'https://k12.diuci.com/' },
  'ciju.diuci.com': { id: 'ciju', roots: ['ciju-site/www'], url: 'https://ciju.diuci.com/' },
  'jiagu.diuci.com': { id: 'jiagu', roots: ['jiagu-site/app/dist'], url: 'https://jiagu.diuci.com/' },
  'lian.diuci.com': { id: 'lian', roots: ['lian-site/dist'], url: 'https://lian.diuci.com/' },
  'handle.diuci.com': { id: 'handle', roots: ['handle-site/dist'], url: 'https://handle.diuci.com/' },
  'zimi.diuci.com': { id: 'zimi', roots: ['zimi-site/site/.vitepress/dist'], url: 'https://zimi.diuci.com/' },
  'play.diuci.com': { id: 'play', roots: ['play-site/dist'], url: 'https://play.diuci.com/' }
}

function htmlFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'src', '.build', '_shots'].includes(entry.name)) continue
      out.push(...htmlFiles(path.join(dir, entry.name)))
    } else if (entry.name.endsWith('.html')) out.push(path.join(dir, entry.name))
  }
  return out
}

const filesBySite = {}
for (const site of Object.values(SITES)) {
  filesBySite[site.id] = [...new Set(site.roots.flatMap(rel => htmlFiles(path.join(WORKSPACE, rel))))]
}
const idCache = new Map()
function idsOf(file) {
  if (idCache.has(file)) return idCache.get(file)
  const html = fs.readFileSync(file, 'utf8')
  const ids = new Set()
  for (const m of html.matchAll(/\b(?:id|name)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi)) {
    ids.add(m[1] || m[2] || m[3])
  }
  idCache.set(file, ids)
  return ids
}

function resolveTarget(site, fromFile, pathname) {
  const clean = decodeURIComponent(pathname || '/')
  const candidates = []
  if (clean.endsWith('/')) candidates.push(clean + 'index.html')
  else {
    candidates.push(clean)
    if (!/\.[a-z0-9]+$/i.test(clean)) {
      candidates.push(clean + '.html')
      candidates.push(clean + '/index.html')
    }
  }
  for (const rel of site.roots) {
    const base = path.join(WORKSPACE, rel)
    for (const cand of candidates) {
      const file = path.resolve(base, '.' + cand)
      if (!file.startsWith(base + path.sep)) continue
      if (fs.existsSync(file) && fs.statSync(file).isFile()) return { file, site }
    }
  }
  return { file: null, site }
}

const IGNORED_PREFIX = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i
const ALLOW_EXT = /\.(?:pdf|zip|json|gz|mpack|xml|txt|webmanifest|png|jpe?g|webp|svg|ico|css|js|mjs|woff2?|ttf|otf|mp3|mp4|webm|wasm)$/i

const problems = []
let checked = 0
let anchors = 0
for (const [host, site] of Object.entries(SITES)) {
  if (host.startsWith('www.')) continue
  for (const file of filesBySite[site.id]) {
    if (/[\\/](?:vendor|vendor\/diuci-core|chrome-runtime)[\\/]/.test(file)) continue
    const raw = fs.readFileSync(file, 'utf8')
    const rel = path.relative(path.join(WORKSPACE, site.roots[0]), file).replaceAll('\\', '/')
    const pageUrl = new URL(rel === 'index.html' ? '/' : '/' + rel, site.url)
    const html = raw
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
    const refs = []
    for (const m of html.matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      refs.push({ attr: m[1].toLowerCase(), value: (m[2] ?? m[3] ?? '').trim() })
    }
    for (const ref of refs) {
      const value = ref.value
      if (!value || value.startsWith('#') && value.length === 1) continue
      if (value.startsWith('data:') || value.startsWith('javascript:') || value.startsWith('mailto:') || value.startsWith('tel:')) continue
      if (value.includes('{{') || value.includes('${') || value.includes('<%')) continue
      if (value.startsWith('#')) {
        checked++
        anchors++
        const frag = decodeURIComponent(value.slice(1))
        if (frag && frag !== 'top' && !idsOf(file).has(frag)) {
          problems.push({ site: site.id, file: rel, ref: value, reason: 'anchor-not-found' })
        }
        continue
      }
      let url
      try {
        url = new URL(value, pageUrl)
      } catch {
        problems.push({ site: site.id, file: rel, ref: value, reason: 'bad-url' })
        continue
      }
      if (url.origin === 'null' || !/^https?:$/.test(url.protocol)) continue
      const targetSite = SITES[url.hostname]
      if (!targetSite) continue
      checked++
      const { file: target, site: resolvedSite } = resolveTarget(targetSite, file, url.pathname)
      if (!target) {
        problems.push({ site: site.id, file: rel, ref: value, reason: `missing:${url.hostname}${url.pathname}` })
        continue
      }
      if (url.hash && url.hash.length > 1) {
        anchors++
        const frag = decodeURIComponent(url.hash.slice(1))
        if (frag && !/^:~?:text=/.test(frag) && frag !== 'top' && !idsOf(target).has(frag)) {
          // 允许 SPA 动态页面内的软锚点由客户端处理（仅记录，不阻断）。
          problems.push({ site: site.id, file: rel, ref: value, reason: `anchor-not-found:${path.relative(WORKSPACE, target)}` })
        }
      }
    }
  }
}

const output = args.json || path.join(ROOT, '_shots', 'link-audit.json')
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, JSON.stringify({ checked, anchors, problems, generatedAt: new Date().toISOString() }, null, 2))
console.log(`[links] 检查 ${checked} 条引用（含 ${anchors} 个锚点），问题 ${problems.length}`)
for (const p of problems.slice(0, 80)) console.log(` - ${p.site}/${p.file} → ${p.ref} (${p.reason})`)
if (problems.length) process.exitCode = 1