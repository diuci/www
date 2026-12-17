// axe-core 自动化无障碍审计（代表页 × 桌面/移动 × 明/暗）。
// 用法：node tools/audit-a11y.mjs [--json=<path>] [--only=a11y?] [--filter=site:route]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const i = a.indexOf('=')
  return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]
}))
const origins = {
  home: 'http://127.0.0.1:4181/',
  k12: 'http://127.0.0.1:4182/',
  ciju: 'http://127.0.0.1:4183/',
  jiagu: 'http://127.0.0.1:4184/',
  lian: 'http://127.0.0.1:4185/',
  handle: 'http://127.0.0.1:4186/',
  zimi: 'http://127.0.0.1:4187/',
  play: 'http://127.0.0.1:4188/'
}
const routes = [
  ['home', '/'], ['home', '/search/'], ['home', '/xue/'], ['home', '/zan/'], ['home', '/dong/'], ['home', '/wan/'],
  ['k12', '/'], ['k12', '/guide'], ['k12', '/recite'], ['k12', '/poems/%E5%B0%8F%E5%AD%A6/%E4%B8%80%E5%B9%B4%E7%BA%A7%E4%B8%8A%E5%86%8C/%E5%92%8F%E9%B9%85'], ['k12', '/rhetoric/'], ['k12', '/wenyan/'], ['k12', '/jieqi/'], ['k12', '/shenglv/'], ['k12', '/mingju'], ['k12', '/zibian/'],
  ['ciju', '/'], ['ciju', '/scenes/'], ['ciju', '/chengyu/'], ['ciju', '/daily/'], ['ciju', '/xiehouyu/'],
  ['jiagu', '/'], ['jiagu', '/stories/'], ['jiagu', '/stories/ri/'],
  ['lian', '/'], ['handle', '/'],
  ['zimi', '/'], ['zimi', '/book/'], ['zimi', '/book/list'], ['zimi', '/book/lamp/'],
  ['play', '/'], ['play', '/feihua/'], ['play', '/chengyu/'], ['play', '/lost-moon/']
].filter(([s, r]) => !args.filter || `${s}:${r}`.includes(args.filter))

async function ensureServers() {
  try {
    const res = await fetch(origins.home, { signal: AbortSignal.timeout(1500) })
    if (res.ok) return
  } catch {}
  const child = spawn(process.execPath, [path.join(ROOT, '_shots', 'serve-all.mjs')], { cwd: ROOT, detached: true, stdio: 'ignore' })
  child.unref()
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200))
    try {
      const res = await fetch(origins.home, { signal: AbortSignal.timeout(1000) })
      if (res.ok) return
    } catch {}
  }
  throw new Error('本地静态服务未启动：请先运行 node _shots/serve-all.mjs')
}

await ensureServers()
const axeSource = fs.readFileSync(path.join(ROOT, 'node_modules/axe-core/axe.min.js'), 'utf8')
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f))
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const combos = []
for (const [site, route] of routes) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) combos.push({ site, route, width, theme })
const results = []
let cursor = 0
async function worker() {
  const context = await browser.createBrowserContext()
  while (cursor < combos.length) {
    const job = combos[cursor++]
    const page = await context.newPage()
    const pageErrors = []
    page.on('pageerror', e => pageErrors.push(String(e).slice(0, 160)))
    try {
      await page.setViewport({ width: job.width, height: job.width <= 390 ? 844 : 900 })
      await page.evaluateOnNewDocument(theme => {
        try { localStorage.setItem('dc-theme', theme) } catch (e) {}
      }, job.theme)
      let url = job.route
      if (!url.endsWith('/') && !/\.[a-z0-9]+$/i.test(url) && !url.includes('?')) url += '.html'
      await page.goto(origins[job.site] + url.replace(/^\//, ''), { waitUntil: 'networkidle2', timeout: 45000 })
      await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' })
      await new Promise(r => setTimeout(r, 160))
      await page.evaluate(axeSource)
      const report = await page.evaluate(async () => {
        const res = await axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          resultTypes: ['violations']
        })
        const simple = res.violations.map(v => ({
          id: v.id,
          impact: v.impact || 'minor',
          help: v.help,
          nodes: v.nodes.slice(0, 4).map(n => ({ target: n.target, summary: (n.failureSummary || '').split('\n').slice(1, 3).join(' ').slice(0, 180) })),
          count: v.nodes.length
        }))
        return { violations: simple, title: document.title }
      })
      const serious = report.violations.filter(v => ['critical', 'serious'].includes(v.impact))
      results.push({ ...job, title: report.title, count: report.violations.length, serious: serious.length, violations: report.violations, pageErrors })
    } catch (error) {
      results.push({ ...job, error: String(error).slice(0, 240) })
    }
    await page.close()
  }
  await context.close()
}
try {
  await Promise.all(Array.from({ length: 4 }, () => worker()))
} finally {
  await browser.close()
}
const output = args.json || path.join(ROOT, '_shots', 'a11y-audit.json')
fs.writeFileSync(output, JSON.stringify({ generatedAt: new Date().toISOString(), total: results.length, results }, null, 2))
const failed = results.filter(r => r.error || r.serious > 0 || r.pageErrors?.length)
const summary = new Map()
for (const r of results) {
  for (const v of r.violations || []) {
    if (!['critical', 'serious'].includes(v.impact)) continue
    const key = `${v.id} | ${v.help}`
    const entry = summary.get(key) || { id: v.id, impact: v.impact, help: v.help, pages: 0, nodes: 0, samples: [] }
    entry.pages++
    entry.nodes += v.count
    if (entry.samples.length < 3 && v.nodes?.[0]) entry.samples.push(`${r.site}${r.route}@${r.width}/${r.theme}: ${JSON.stringify(v.nodes[0].target)}`)
    summary.set(key, entry)
  }
}
console.log(`[a11y] 审计 ${results.length} 个页面状态；严重问题状态 ${failed.length} 个`)
for (const item of [...summary.values()].sort((a, b) => b.nodes - a.nodes)) {
  console.log(` - [${item.impact}] ${item.id} × ${item.pages} 页/${item.nodes} 节点：${item.help}`)
  for (const s of item.samples) console.log(`     ${s}`)
}
const errors = results.filter(r => r.error)
for (const e of errors.slice(0, 10)) console.log(` ! ${e.site}${e.route}@${e.width}/${e.theme}: ${e.error}`)
if (failed.length) process.exitCode = 1