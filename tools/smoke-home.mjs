import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(file => fs.existsSync(file))
if (!CHROME) throw new Error('找不到 Chrome/Edge')
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' }
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  const file = path.resolve(ROOT, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end('not found')
    return
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const problems = []
try {
  for (const viewport of [{ width: 1180, height: 900 }, { width: 820, height: 900 }, { width: 390, height: 844 }, { width: 375, height: 812 }]) {
    const page = await browser.newPage()
    const errors = []
    const external = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
      if (!request.url().startsWith(`http://127.0.0.1:${port}/`) && !request.url().startsWith('data:')) external.push(request.url())
    })
    await page.setViewport(viewport)
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle0' })
    const state = await page.evaluate(() => ({
      title: document.title,
      tabs: [...document.querySelectorAll('.dc-tab')].length,
      links: [...document.querySelectorAll('.dc-nav-links a')].map(a => a.textContent.trim()),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      theme: document.documentElement.dataset.theme,
      hasCiju: [...document.querySelectorAll('a')].some(a => a.href === 'https://ciju.diuci.com/'),
      hasExcluded: [...document.querySelectorAll('a')].some(a => /(moon|ink)\.diuci\.com/.test(a.href))
    }))
    if (state.tabs !== 8) problems.push(`${viewport.width}px 底栏 ${state.tabs} 项`)
    if (!state.links.includes('好词好句')) problems.push(`${viewport.width}px 顶栏缺少好词好句`)
    if (state.overflow) problems.push(`${viewport.width}px 横向溢出`)
    if (!state.hasCiju) problems.push(`${viewport.width}px 缺少词句入口`)
    if (state.hasExcluded) problems.push(`${viewport.width}px 仍包含月冕或大作战`)
    if (errors.length) problems.push(`${viewport.width}px 页面错误：${errors.join(';')}`)
    if (external.length) problems.push(`${viewport.width}px 存在外部请求：${[...new Set(external)].join(',')}`)
    if (viewport.width <= 1080) {
      await page.click('#menuBtn')
      const opened = await page.$eval('#dcMenu', el => !el.hidden)
      if (!opened) problems.push(`${viewport.width}px 菜单无法打开`)
      await page.keyboard.press('Escape')
      const closed = await page.$eval('#dcMenu', el => el.hidden)
      if (!closed) problems.push(`${viewport.width}px Escape 无法关闭菜单`)
    }
    const before = await page.$eval('html', el => el.dataset.theme)
    await page.click('#themeBtn')
    const after = await page.$eval('html', el => el.dataset.theme)
    if (before === after) problems.push(`${viewport.width}px 主题无法切换`)
    await page.screenshot({ path: path.join(ROOT, '_shots', `home-${viewport.width}.png`), fullPage: true })
    await page.close()
  }
  const noJs = await browser.newPage()
  await noJs.setJavaScriptEnabled(false)
  await noJs.setViewport({ width: 390, height: 844 })
  await noJs.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle0' })
  const staticState = await noJs.evaluate(() => ({
    heading: document.querySelector('h1')?.textContent,
    parks: document.querySelectorAll('.path-row').length,
    ciju: [...document.querySelectorAll('a')].some(a => a.href === 'https://ciju.diuci.com/'),
    play: [...document.querySelectorAll('a')].some(a => a.href === 'https://play.diuci.com/'),
    visible: getComputedStyle(document.querySelector('.path-row')).opacity
  }))
  if (!staticState.heading?.includes('中文') || staticState.parks !== 5 || !staticState.ciju || !staticState.play || staticState.visible !== '1') problems.push('禁用 JavaScript 后核心内容不完整或不可见')
  await noJs.close()
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('[home] 浏览器 smoke 通过：1180 / 820 / 390 / 375px')
