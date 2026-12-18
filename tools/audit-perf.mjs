// 性能报告：LCP / CLS / TBT / 资源体积 / 请求数（本地静态服务）。
// 用法：node tools/audit-perf.mjs [--json=<path>] [--budget=1]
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
  home: 'http://127.0.0.1:4181/', k12: 'http://127.0.0.1:4182/', ciju: 'http://127.0.0.1:4183/', jiagu: 'http://127.0.0.1:4184/',
  lian: 'http://127.0.0.1:4185/', handle: 'http://127.0.0.1:4186/', zimi: 'http://127.0.0.1:4187/', play: 'http://127.0.0.1:4188/'
}
const pages = [
  ['home', '/'], ['home', '/search/'], ['k12', '/'], ['k12', '/poems/%E5%B0%8F%E5%AD%A6/%E4%B8%80%E5%B9%B4%E7%BA%A7%E4%B8%8A%E5%86%8C/%E5%92%8F%E9%B9%85'],
  ['ciju', '/'], ['ciju', '/chengyu/'], ['jiagu', '/stories/'], ['play', '/'], ['play', '/lost-moon/'], ['lian', '/'], ['handle', '/'], ['zimi', '/book/list']
]
// 非游戏页预算（解码后字节 / 首屏时间）
const BUDGET = { js: 650 * 1024, css: 220 * 1024, font: 220 * 1024, img: 900 * 1024, total: 2200 * 1024, lcp: 2500, cls: 0.05, tbt: 350, requests: 120, thirdParty: 0 }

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
const results = []
for (const [site, route] of pages) {
  for (const width of [1440, 390]) {
    const context = await browser.createBrowserContext()
    const page = await context.newPage()
    try {
      await page.setViewport({ width, height: width <= 390 ? 844 : 900 })
      await page.evaluateOnNewDocument(() => {
        window.__perf = { lcp: 0, cls: 0, longtasks: [], events: [], lcpEl: '' }
        try {
          new PerformanceObserver(list => {
            for (const e of list.getEntries()) {
              if (e.startTime >= window.__perf.lcp) {
                window.__perf.lcp = e.startTime
                window.__perf.lcpEl = e.element ? (e.element.tagName + (e.element.className ? '.' + String(e.element.className).split(' ')[0] : '')) : ''
              }
            }
          }).observe({ type: 'largest-contentful-paint', buffered: true })
        } catch (e) {}
        try {
          new PerformanceObserver(list => {
            for (const e of list.getEntries()) {
              if (!e.hadRecentInput) window.__perf.cls += e.value
            }
          }).observe({ type: 'layout-shift', buffered: true })
        } catch (e) {}
        try {
          new PerformanceObserver(list => {
            for (const e of list.getEntries()) window.__perf.longtasks.push({ start: e.startTime, dur: e.duration })
          }).observe({ type: 'longtask', buffered: true })
        } catch (e) {}
        try {
          new PerformanceObserver(list => {
            for (const e of list.getEntries()) window.__perf.events.push(e.duration)
          }).observe({ type: 'event', durationThreshold: 40, buffered: true })
        } catch (e) {}
      })
      let url = route
      if (!url.endsWith('/') && !/\.[a-z0-9]+$/i.test(url) && !url.includes('?')) url += '.html'
      const t0 = Date.now()
      await page.goto(origins[site] + url.replace(/^\//, ''), { waitUntil: 'networkidle2', timeout: 45000 })
      await new Promise(r => setTimeout(r, 600))
      const data = await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource').map(r => ({
          name: r.name,
          type: r.initiatorType || 'other',
          transfer: r.transferSize || 0,
          decoded: r.decodedBodySize || 0,
          duration: Math.round(r.duration)
        }))
        const nav = performance.getEntriesByType('navigation')[0]
        const ext = name => {
          const p = name.split('?')[0].toLowerCase()
          if (/\.m?js$/.test(p)) return 'js'
          if (/\.css$/.test(p)) return 'css'
          if (/\.(woff2?|ttf|otf|eot)$/.test(p)) return 'font'
          if (/\.(png|jpe?g|webp|gif|svg|ico|avif)$/.test(p)) return 'img'
          if (/\.(json|gz)$/.test(p)) return 'data'
          return 'other'
        }
        const bytes = { js: 0, css: 0, font: 0, img: 0, data: 0, other: 0 }
        for (const r of resources) bytes[ext(r.name)] += r.decoded
        const longtasks = window.__perf.longtasks || []
        const tbt = longtasks.reduce((sum, t) => sum + Math.max(0, t.dur - 50), 0)
        const events = window.__perf.events || []
        const thirdPartyUrls = [...new Set(resources.map(r => r.name).filter(u => {
          try { return new URL(u).origin !== location.origin } catch { return false }
        }))]
        return {
          lcp: Math.round(window.__perf.lcp || 0),
          lcpEl: window.__perf.lcpEl || '',
          cls: Number((window.__perf.cls || 0).toFixed(4)),
          tbt: Math.round(tbt),
          maxEvent: Math.round(events.length ? Math.max(...events) : 0),
          domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
          load: nav ? Math.round(nav.loadEventEnd) : 0,
          requests: resources.length + 1,
          thirdParty: thirdPartyUrls.length,
          thirdPartyUrls: thirdPartyUrls.slice(0, 5),
          bytes: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)])),
          totalKB: Math.round(Object.values(bytes).reduce((a, b) => a + b, 0) / 1024)
        }
      })
      data.loadedMs = Date.now() - t0
      const isGame = site === 'play' && route.includes('lost-moon')
      const bad = isGame ? [] : Object.entries({
        js: data.bytes.js * 1024 > BUDGET.js,
        css: data.bytes.css * 1024 > BUDGET.css,
        font: data.bytes.font * 1024 > BUDGET.font,
        img: data.bytes.img * 1024 > BUDGET.img,
        total: data.totalKB * 1024 > BUDGET.total,
        lcp: data.lcp > BUDGET.lcp,
        cls: data.cls > BUDGET.cls,
        tbt: data.tbt > BUDGET.tbt,
        requests: data.requests > BUDGET.requests,
        thirdParty: data.thirdParty > 0
      }).filter(([, v]) => v).map(([k]) => k)
      results.push({ site, route, width, ...data, budget: isGame ? 'excluded-game' : BUDGET, overBudget: bad })
    } catch (error) {
      results.push({ site, route, width, error: String(error).slice(0, 200) })
    }
    await page.close()
    await context.close()
  }
}
await browser.close()
const output = args.json || path.join(ROOT, '_shots', 'perf-report.json')
fs.writeFileSync(output, JSON.stringify({ generatedAt: new Date().toISOString(), budget: BUDGET, results }, null, 2))
console.log('[perf] 页面/宽度 | LCP | CLS | TBT | JS/CSS/字体/图片/总 KB | 请求 | 第三方 | 预算')
for (const r of results) {
  if (r.error) { console.log(` - ${r.site}${r.route}@${r.width}: ERROR ${r.error}`); continue }
  console.log(` - ${r.site}${r.route}@${r.width} | ${r.lcp}ms | ${r.cls} | ${r.tbt}ms | ${r.bytes.js}/${r.bytes.css}/${r.bytes.font}/${r.bytes.img}/${r.totalKB} | ${r.requests} | ${r.thirdParty ?? '?'} | ${r.overBudget.length ? 'OVER:' + r.overBudget.join(',') : 'ok'}${r.budget === 'excluded-game' ? ' (game)' : ''}`)
}
if (args.budget === '1' && results.some(r => r.overBudget?.length || r.error)) process.exitCode = 1