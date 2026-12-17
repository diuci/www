// 视觉回归基线：20 个代表页 × 4 宽度 × 明/暗主题截图与对比。
// 用法：node tools/audit-visual.mjs --update   建立/更新基线
//       node tools/audit-visual.mjs            与基线对比（超阈值失败）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import puppeteer from 'puppeteer-core'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const i = a.indexOf('=')
  return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]
}))
const origins = {
  home: 'http://127.0.0.1:4181/', k12: 'http://127.0.0.1:4182/', ciju: 'http://127.0.0.1:4183/', jiagu: 'http://127.0.0.1:4184/',
  lian: 'http://127.0.0.1:4185/', handle: 'http://127.0.0.1:4186/', zimi: 'http://127.0.0.1:4187/', play: 'http://127.0.0.1:4188/'
}
const pages = [
  ['home', '/'], ['home', '/search/'], ['home', '/xue/'], ['home', '/zan/'], ['home', '/dong/'], ['home', '/wan/'],
  ['k12', '/'], ['k12', '/poems/%E5%B0%8F%E5%AD%A6/%E4%B8%80%E5%B9%B4%E7%BA%A7%E4%B8%8A%E5%86%8C/%E5%92%8F%E9%B9%85'], ['k12', '/jieqi/'], ['k12', '/mingju'], ['k12', '/shenglv/'],
  ['ciju', '/'], ['ciju', '/chengyu/'],
  ['jiagu', '/stories/'], ['jiagu', '/stories/ri/'],
  ['play', '/'], ['play', '/lost-moon/'], ['lian', '/'], ['handle', '/'], ['zimi', '/book/list']
]
const widths = [1440, 1180, 820, 390]
const themes = ['light', 'dark']
const BASELINE = path.join(ROOT, '_shots', 'visual-baseline')
const DIFF_DIR = path.join(ROOT, '_shots', 'visual-diff')
fs.mkdirSync(BASELINE, { recursive: true })
const slug = (site, route) => (site + '-' + route.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) + '-').replace(/-+/g, '-') || site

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
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f))
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const allJobs = []
for (const [site, route] of pages) for (const width of widths) for (const theme of themes) allJobs.push({ site, route, width, theme, file: path.join(BASELINE, `${slug(site, route)}${width}-${theme}.png`) })
const jobs = args.match ? allJobs.filter(j => j.file.includes(args.match)) : allJobs
const update = args.update === '1'
const results = []
let cursor = 0
async function worker() {
  const context = await browser.createBrowserContext()
  while (cursor < jobs.length) {
    const job = jobs[cursor++]
    const page = await context.newPage()
    try {
      await page.setViewport({ width: job.width, height: job.width <= 390 ? 844 : 900 })
      const freezeGame = job.site === 'play' && job.route === '/lost-moon/'
      await page.evaluateOnNewDocument((theme, freezeGame) => {
        try { localStorage.setItem('dc-theme', theme) } catch (e) {}
        // 遗失月冕的 iframe 内为持续 rAF 渲染的游戏画面：以合成时间戳推进固定 240 帧后冻结并回报，保证视觉基线可复现。
        if (freezeGame) {
          if (window === window.top) {
            window.__gameFrozen = false
          } else {
            const addStyle = () => {
              const s = document.createElement('style')
              s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
              ;(document.head || document.documentElement).appendChild(s)
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addStyle)
            else addStyle()
            let seed = 20261217
            Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
            const orig = window.requestAnimationFrame.bind(window)
            let frames = 0, now = 0
            try { Object.defineProperty(performance, 'now', { value: () => now, configurable: true }) } catch (e) {}
            const baseDate = 1765929600000
            try { Date.now = () => baseDate + now } catch (e) {}
            window.requestAnimationFrame = cb => {
              if (frames >= 240) { try { window.top.__gameFrozen = true } catch (e) {} ; return 0 }
              return orig(() => {
                now = frames * (1000 / 60); frames++
                cb(now)
                if (frames >= 240) { try { window.top.__gameFrozen = true } catch (e) {} }
              })
            }
          }
        }
      }, job.theme, freezeGame)
      let url = job.route
      if (!url.endsWith('/') && !/\.[a-z0-9]+$/i.test(url) && !url.includes('?')) url += '.html'
      await page.goto(origins[job.site] + url.replace(/^\//, ''), { waitUntil: 'networkidle2', timeout: 45000 })
      if (freezeGame) await page.waitForFunction(() => window.__gameFrozen === true, { timeout: 15000 })
      await page.evaluate(async () => {
        try { await document.fonts.ready } catch (e) {}
        const style = document.createElement('style')
        style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
        document.head.appendChild(style)
        window.scrollTo(0, 0)
      })
      await new Promise(r => setTimeout(r, 160))
      const png = await page.screenshot({ type: 'png', fullPage: false })
      if (update || !fs.existsSync(job.file)) {
        fs.writeFileSync(job.file, png)
        results.push({ ...job, file: path.relative(ROOT, job.file), status: fs.existsSync(job.file) ? (update ? 'updated' : 'missing-baseline-created') : 'error' })
      } else {
        const base = fs.readFileSync(job.file)
        const imgA = PNG.sync.read(base)
        const imgB = PNG.sync.read(png)
        if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
          results.push({ ...job, file: path.relative(ROOT, job.file), status: 'size-mismatch', base: [imgA.width, imgA.height], actual: [imgB.width, imgB.height] })
        } else {
          const diff = new PNG({ width: imgA.width, height: imgA.height })
          const mismatched = pixelmatch(imgA.data, imgB.data, diff.data, imgA.width, imgA.height, { threshold: 0.12 })
          const ratio = mismatched / (imgA.width * imgA.height)
          const bad = ratio > 0.0035
          if (bad) {
            fs.mkdirSync(DIFF_DIR, { recursive: true })
            fs.writeFileSync(path.join(DIFF_DIR, path.basename(job.file)), PNG.sync.write(diff))
          }
          results.push({ ...job, file: path.relative(ROOT, job.file), status: bad ? 'diff' : 'ok', ratio: Number(ratio.toFixed(5)), mismatched })
        }
      }
    } catch (error) {
      results.push({ ...job, file: path.relative(ROOT, job.file), status: 'error', error: String(error).slice(0, 200) })
    }
    await page.close()
  }
  await context.close()
}
try {
  await Promise.all(Array.from({ length: 3 }, () => worker()))
} finally {
  await browser.close()
}
const summary = { generatedAt: new Date().toISOString(), mode: update ? 'update' : 'compare', total: results.length, ok: results.filter(r => ['ok', 'updated'].includes(r.status)).length, diff: results.filter(r => ['diff', 'size-mismatch'].includes(r.status)).length, errors: results.filter(r => r.status === 'error').length, results }
fs.writeFileSync(path.join(ROOT, '_shots', 'visual-diff.json'), JSON.stringify(summary, null, 2))
console.log(`[visual] ${update ? '基线更新' : '视觉对比'}：${results.length} 张，通过 ${summary.ok}，差异 ${summary.diff}，异常 ${summary.errors}`)
for (const r of results.filter(r => ['diff', 'size-mismatch', 'error'].includes(r.status)).slice(0, 40)) console.log(` - ${r.status} ${r.file}${r.ratio != null ? ` (${(r.ratio * 100).toFixed(2)}%)` : ''}${r.error ? ' ' + r.error : ''}`)
if (!update && (summary.diff || summary.errors)) process.exitCode = 1