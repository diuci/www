import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(file => fs.existsSync(file))
if (!CHROME) throw new Error('找不到 Chrome/Edge')
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' }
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
async function fixedPage(iso, viewport = { width: 1180, height: 900 }) {
  const page = await browser.newPage()
  await page.setViewport(viewport)
  await page.evaluateOnNewDocument((fixedIso) => {
    const fixed = new Date(fixedIso).getTime()
    const RealDate = Date
    class MockDate extends RealDate {
      constructor(...args) { if (args.length === 0) super(fixed); else super(...args) }
      static now() { return fixed }
    }
    window.Date = MockDate
  }, iso)
  return page
}
try {
  // 1) 跨日边界：北京时间 2026-12-18 00:00（UTC 前一天 16:00）
  const page = await fixedPage('2026-12-17T16:00:00Z')
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(`${base}/`, { waitUntil: 'networkidle0' })
  const state = await page.evaluate(() => ({
    date: document.querySelector('.daily-hero')?.getAttribute('data-date'),
    badge: document.querySelector('time.daily-badge')?.getAttribute('datetime'),
    kicker: document.querySelector('.daily-kicker')?.textContent || '',
    heroCards: document.querySelectorAll('[data-hero-kind]').length,
    heroText: [...document.querySelectorAll('[data-hero-kind]')].map(el => el.textContent.trim()),
    steps: document.querySelectorAll('[data-step-kind]').length,
    notes: document.querySelectorAll('[data-note-kind]').length,
    weekCards: document.querySelectorAll('.week-card').length,
    weekToday: document.querySelector('.week-card.is-today')?.textContent.replace(/\s+/g, ' ').trim() || '',
    trailDays: document.querySelectorAll('.trail-week-day').length,
    lineCards: document.querySelectorAll('.line-card').length,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    exploreLinks: [...document.querySelectorAll('a')].filter(a => a.getAttribute('href') === '/explore/').length
  }))
  if (state.date !== '2026-12-18' || state.badge !== '2026-12-18') problems.push(`北京时间跨日错误：${state.date} / ${state.badge}`)
  if (!state.kicker.includes('12月18日') || !state.kicker.includes('周五') || !state.kicker.includes('游戏日')) problems.push(`刊头日期/主题错误：${state.kicker}`)
  if (state.heroCards !== 3 || state.steps !== 3 || state.notes !== 6 || state.weekCards !== 7 || state.trailDays !== 7 || state.lineCards !== 3) problems.push(`每日模块数量异常：${JSON.stringify(state)}`)
  if (!state.weekToday.includes('游戏日') || !state.weekToday.includes('今天')) problems.push(`七日主题今天高亮错误：${state.weekToday}`)
  if (state.overflow) problems.push('1180px 首页横向溢出')
  if (state.exploreLinks < 1) problems.push('首页缺少 /explore/ 入口')

  // 2) 今日三步勾选、刷新保留、全部完成后明天预告、足迹、清空
  await page.click('.quest-check')
  await page.reload({ waitUntil: 'networkidle0' })
  let after1 = await page.evaluate(() => ({
    pressed: [...document.querySelectorAll('.quest-check')].map(b => b.getAttribute('aria-pressed')),
    store: localStorage.getItem('diuci.home.explore.v1') || '',
    footprints: document.querySelectorAll('.footprint.has').length,
    complete: Boolean(document.querySelector('.quest-complete'))
  }))
  if (after1.pressed[0] !== 'true' || !after1.store.includes('2026-12-18') || after1.footprints < 1 || after1.complete) problems.push(`第一步勾选/刷新保留异常：${JSON.stringify(after1)}`)
  await page.focus('.quest-card:nth-child(2) .quest-check')
  await page.keyboard.press('Enter')
  await page.click('.quest-card:nth-child(3) .quest-check')
  const after3 = await page.evaluate(() => ({
    done: [...document.querySelectorAll('.quest-check')].map(b => b.getAttribute('aria-pressed')),
    complete: document.querySelector('.quest-complete')?.textContent.replace(/\s+/g, ' ').trim() || '',
    footprintFull: document.querySelectorAll('.footprint.is-today.full').length
  }))
  if (after3.done.join(',') !== 'true,true,true' || !after3.complete.includes('明天会换成新的一组内容') || after3.footprintFull !== 1) problems.push(`三步完成态异常：${JSON.stringify(after3)}`)
  await page.click('[data-clear-explore]')
  const cleared = await page.evaluate(() => ({ raw: localStorage.getItem('diuci.home.explore.v1'), done: [...document.querySelectorAll('.quest-check')].filter(b => b.getAttribute('aria-pressed') === 'true').length }))
  if (cleared.raw !== null || cleared.done !== 0) problems.push(`清空足迹异常：${JSON.stringify(cleared)}`)
  if (errors.length) problems.push(`首页脚本错误：${errors.join('; ')}`)

  // 3) 次日内容确有变化（同一访客固定时钟）
  const next = await fixedPage('2026-12-18T16:00:00Z', { width: 390, height: 844 })
  await next.goto(`${base}/`, { waitUntil: 'networkidle0' })
  const nextState = await next.evaluate(() => ({
    date: document.querySelector('.daily-hero')?.getAttribute('data-date'),
    heroText: [...document.querySelectorAll('[data-hero-kind]')].map(el => el.textContent.trim()),
    theme: document.querySelector('.week-card.is-today')?.textContent.replace(/\s+/g, ' ').trim() || '',
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    stepButtons: [...document.querySelectorAll('.quest-check')].map(b => Math.round(b.getBoundingClientRect().height))
  }))
  if (nextState.date !== '2026-12-19') problems.push(`次日日期错误：${nextState.date}`)
  if (JSON.stringify(nextState.heroText) === JSON.stringify(state.heroText)) problems.push('次日首页三纸卡内容没有变化')
  if (!nextState.theme.includes('亲子共读日')) problems.push(`次日主题日错误：${nextState.theme}`)
  if (nextState.overflow) problems.push('390px 首页横向溢出')
  if (nextState.stepButtons.some(h => h < 44)) problems.push(`移动端今日勾选按钮触控高度不足：${nextState.stepButtons.join(',')}`)

  // 4) 探索中心：静态完整、无溢出、无错误（桌面 + 手机）
  for (const width of [1180, 390]) {
    const p = await fixedPage('2026-12-17T16:00:00Z', { width, height: 900 })
    const errs = []
    p.on('pageerror', e => errs.push(e.message))
    await p.goto(`${base}/explore/`, { waitUntil: 'networkidle0' })
    const ex = await p.evaluate(() => ({
      h1: document.querySelectorAll('h1').length,
      themes: document.querySelectorAll('.explore-theme-card').length,
      routes: document.querySelectorAll('.explore-route-card').length,
      lines: document.querySelectorAll('.line-card').length,
      interests: document.querySelectorAll('.interest-card').length,
      times: document.querySelectorAll('.time-card').length,
      terms: document.querySelectorAll('.term-chip').length,
      todayCard: document.querySelectorAll('.explore-today-card h2').length,
      today: document.querySelectorAll('.explore-theme-card.is-today').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    }))
    if (ex.h1 !== 1 || ex.themes !== 7 || ex.routes !== 7 || ex.lines !== 5 || ex.interests !== 5 || ex.times !== 3 || ex.terms !== 24 || ex.todayCard !== 1 || ex.today !== 1 || ex.overflow) problems.push(`探索中心 ${width}px 异常：${JSON.stringify(ex)}`)
    // 暗色切换：无弹窗、一次点击生效、无脚本错误（默认主题跟随系统，故比较切换前后）
    const beforeTheme = await p.evaluate(() => document.documentElement.getAttribute('data-theme'))
    await p.click('#themeBtn')
    const dark = await p.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), label: document.querySelector('#themeBtn')?.getAttribute('aria-label'), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }))
    if (dark.theme === beforeTheme || !['dark', 'light'].includes(dark.theme) || !/切换(深色|浅色)模式/.test(dark.label || '') || dark.overflow) problems.push(`探索中心 ${width}px 暗色切换异常：${JSON.stringify({ beforeTheme, ...dark })}`)
    await p.click('#themeBtn')
    // reduced-motion 下动画时长应被压到 0.01ms 级
    await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    const rm = await p.evaluate(() => { const el = document.querySelector('.interest-card'); return el ? getComputedStyle(el).animationDuration : 'missing' })
    if (rm === 'missing' || parseFloat(rm) > 0.01) problems.push(`探索中心 ${width}px reduced-motion 未关闭动画：${rm}`)
    if (errs.length) problems.push(`探索中心 ${width}px 脚本错误：${errs.join('; ')}`)
    await p.close()
  }
  await page.close(); await next.close()
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log('[daily] 浏览器验收通过：北京时间跨日、次日内容变化、三步勾选与刷新保留、完成态与足迹、清空、探索中心双视口')