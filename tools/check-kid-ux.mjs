// tools/check-kid-ux.mjs —— 儿童可用性守卫（B4）：真浏览器量首屏字号 / 可点尺寸 / 溢出 / 大字模式。
// 用构建产物起临时静态服务，在 390×844 与 1280×800 检查首页与 /me/：
//   · 无横向溢出；正文 ≥ 16px；输入框 ≥ 16px（防 iOS 自动放大）
//   · 顶栏圆钮 / 主按钮 / 学段 chip / 愿望墙小门 高度 ≥ 44px（核心令牌 48px）
//   · 点顶栏「大字」后 html[data-text-size=large]、正文变大、刷新后保持
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(f => fs.existsSync(f))
if (!CHROME) throw new Error('找不到 Chrome/Edge')
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' }
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  let file = path.resolve(ROOT, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] })
const problems = []
try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    for (const route of ['/', '/me/']) {
      const page = await browser.newPage()
      await page.setViewport(viewport)
      await page.goto(base + route, { waitUntil: 'networkidle0' })
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth
        const bodyFs = parseFloat(getComputedStyle(document.body).fontSize)
        const smallFonts = [...document.querySelectorAll('input, textarea, select')]
          .filter(el => el.offsetParent)
          .filter(el => parseFloat(getComputedStyle(el).fontSize) < 16).length
        const selectors = '.dc-nav-links a, .dc-nav-gbtn, .dc-menu-btn, .dc-theme-btn, .dc-textsize-btn, .dc-tab, .dc-button, .stage-chip, .wish-grid a, .hero-actions a, .hero-actions button, .dc-global-search input'
        const undersized = []
        for (const el of document.querySelectorAll(selectors)) {
          if (!el.offsetParent) continue
          const b = el.getBoundingClientRect()
          if (b.width === 0 || b.height === 0) continue
          if (b.height < 44 || b.width < 44) undersized.push(`${el.tagName.toLowerCase()}.${String(el.className || '').split(' ')[0]}:${Math.round(b.width)}x${Math.round(b.height)}`)
        }
        return {
          overflow: document.documentElement.scrollWidth > vw + 1,
          bodyFs, smallFonts, undersized: [...new Set(undersized)].slice(0, 8),
          viewportMeta: document.querySelector('meta[name=viewport]')?.content || '',
        }
      })
      const tag = `${viewport.width}px ${route}`
      if (r.overflow) problems.push(`${tag} 横向溢出`)
      if (r.bodyFs < 16) problems.push(`${tag} 正文 ${r.bodyFs}px < 16px`)
      if (r.smallFonts) problems.push(`${tag} ${r.smallFonts} 个输入控件字号 < 16px`)
      if (r.undersized.length) problems.push(`${tag} 可点元素不足 44px：${r.undersized.join(', ')}`)
      if (/user-scalable\s*=\s*no/.test(r.viewportMeta)) problems.push(`${tag} viewport 禁止缩放`)

      if (viewport.width === 390 && route === '/') {
        const before = r.bodyFs
        await page.click('#textSizeBtn')
        const after = await page.evaluate(() => ({
          attr: document.documentElement.getAttribute('data-text-size'),
          fs: parseFloat(getComputedStyle(document.body).fontSize),
          pressed: document.getElementById('textSizeBtn')?.getAttribute('aria-pressed'),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        }))
        if (after.attr !== 'large') problems.push('大字按钮未设置 data-text-size=large')
        if (!(after.fs > before)) problems.push(`大字模式正文未变大（${before}→${after.fs}）`)
        if (after.pressed !== 'true') problems.push('大字按钮 aria-pressed 未同步')
        if (after.overflow) problems.push('大字模式下横向溢出')
        await page.reload({ waitUntil: 'networkidle0' })
        const kept = await page.evaluate(() => document.documentElement.getAttribute('data-text-size'))
        if (kept !== 'large') problems.push('大字模式刷新后丢失')
        await page.click('#textSizeBtn')
      }
      await page.close()
    }
  }
} finally {
  await browser.close()
  server.close()
}
if (problems.length) {
  console.error('[check-kid-ux] 未通过：')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
console.log('[check-kid-ux] 通过：390 / 1280 首屏无横向溢出，正文与输入 ≥16px，关键可点元素 ≥44px，大字模式可切换并保持')