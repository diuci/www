import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(file => fs.existsSync(file))
if (!CHROME) throw new Error('找不到 Chrome/Edge')
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' }
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  let file = path.resolve(ROOT, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end('not found')
    return
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] })
const problems = []
const base = `http://127.0.0.1:${port}`
try {
  for (const viewport of [{ width: 1180, height: 900 }, { width: 820, height: 900 }, { width: 390, height: 844 }, { width: 375, height: 812 }]) {
    const page = await browser.newPage()
    const errors = []
    const external = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
      if (!request.url().startsWith(`${base}/`) && !request.url().startsWith('data:')) external.push(request.url())
    })
    await page.setViewport(viewport)
    await page.goto(`${base}/`, { waitUntil: 'networkidle0' })
    const state = await page.evaluate(() => ({
      title: document.title,
      tabs: [...document.querySelectorAll('.dc-tab')].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href'), on: a.classList.contains('on') })),
      nav: [...document.querySelectorAll('.dc-nav-links > a, .dc-nav-gbtn')].map(el => el.textContent.trim()),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      theme: document.documentElement.dataset.theme,
      hasCiju: [...document.querySelectorAll('a')].some(a => a.href === 'https://ciju.diuci.com/'),
      hasK12: [...document.querySelectorAll('a')].some(a => a.href === 'https://k12.diuci.com/'),
      hasPillars: ['/xue/', '/zan/', '/dong/', '/wan/'].every(href => [...document.querySelectorAll('a')].some(a => a.getAttribute('href') === href)),
      hasExcluded: [...document.querySelectorAll('a')].some(a => /(moon|ink)\.diuci\.com/.test(a.href))
    }))
    if (state.tabs.length !== 5) problems.push(`${viewport.width}px 底栏 ${state.tabs.length} 项`)
    if (JSON.stringify(state.tabs.map(tab => tab.text)) !== JSON.stringify(['首页', '读诗', '好句', '汉字', '游戏'])) problems.push(`${viewport.width}px 底栏标签错误：${state.tabs.map(tab => tab.text).join(',')}`)
    if (!state.tabs[0].on) problems.push(`${viewport.width}px 底栏首页未高亮`)
    if (!['首页', '读诗', '好句', '汉字', '游戏'].every(label => state.nav.includes(label) || state.nav.some(t => t.startsWith(label)))) problems.push(`${viewport.width}px 顶栏缺少方向入口：${state.nav.join(',')}`)
    if (state.overflow) problems.push(`${viewport.width}px 横向溢出`)
    if (!state.hasCiju || !state.hasK12) problems.push(`${viewport.width}px 缺少学语文或积累馆入口`)
    if (!state.hasPillars) problems.push(`${viewport.width}px 缺少四支柱落地页入口`)
    if (state.hasExcluded) problems.push(`${viewport.width}px 仍包含月冕或大作战`)
    if (errors.length) problems.push(`${viewport.width}px 页面错误：${errors.join(';')}`)
    if (external.length) problems.push(`${viewport.width}px 存在外部请求：${[...new Set(external)].join(',')}`)
    if (viewport.width > 1080) {
      await page.click('.dc-nav-gbtn[aria-controls="dcNav-dong"]')
      const opened = await page.$eval('#dcNav-dong', el => !el.hidden)
      const expanded = await page.$eval('.dc-nav-gbtn[aria-controls="dcNav-dong"]', el => el.getAttribute('aria-expanded'))
      if (!opened || expanded !== 'true') problems.push(`${viewport.width}px 顶栏分组无法点击展开`)
      await page.keyboard.press('Escape')
      const closed = await page.$eval('#dcNav-dong', el => el.hidden)
      if (!closed) problems.push(`${viewport.width}px Escape 无法收起顶栏分组`)
      await page.focus('.dc-nav-gbtn[aria-controls="dcNav-zan"]')
      await page.keyboard.press('Enter')
      const keyboardOpen = await page.$eval('#dcNav-zan', el => !el.hidden)
      if (!keyboardOpen) problems.push(`${viewport.width}px 键盘无法展开顶栏分组`)
      await page.keyboard.press('Escape')
    } else {
      await page.click('#menuBtn')
      const menu = await page.evaluate(() => ({
        opened: !document.getElementById('dcMenu').hidden,
        groups: document.querySelectorAll('#dcMenu .dc-menu-group').length,
        sites: [...document.querySelectorAll('#dcMenu .dc-menu-links a')].map(a => a.textContent.trim())
      }))
      if (!menu.opened) problems.push(`${viewport.width}px 菜单无法打开`)
      if (menu.groups !== 4) problems.push(`${viewport.width}px 菜单分组 ${menu.groups} 个`)
      for (const label of ['学语文', '积累馆', '画甲骨', '猜字谜', '汉兜', '连词成句', '游戏乐园']) if (!menu.sites.includes(label)) problems.push(`${viewport.width}px 菜单缺少 ${label}`)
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

  const pillarTabs = { xue: 'https://k12.diuci.com/', zan: 'https://ciju.diuci.com/', dong: 'https://diuci.com/dong/', wan: 'https://diuci.com/wan/' }
  for (const [id, tabHref] of Object.entries(pillarTabs)) {
    for (const width of [1180, 390]) {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.setViewport({ width, height: 900 })
      await page.goto(`${base}/${id}/`, { waitUntil: 'networkidle0' })
      const state = await page.evaluate(() => ({
        h1: document.querySelector('h1')?.textContent || '',
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        on: [...document.querySelectorAll('.dc-tab.on')].map(a => a.getAttribute('href')),
        footer: Boolean(document.querySelector('.dc-foot')),
        title: document.title
      }))
      if (!state.h1.trim()) problems.push(`${id} 页 ${width}px 缺少主标题`)
      if (state.overflow) problems.push(`${id} 页 ${width}px 横向溢出`)
      if (state.on.length !== 1 || state.on[0] !== tabHref) problems.push(`${id} 页 ${width}px 底栏高亮错误：${state.on.join(',')}`)
      if (!state.footer) problems.push(`${id} 页 ${width}px 缺少页脚`)
      if (state.title.includes('中文游乐园') === false) problems.push(`${id} 页 ${width}px 标题缺少品牌`)
      if (errors.length) problems.push(`${id} 页 ${width}px 页面错误：${errors.join(';')}`)
      await page.screenshot({ path: path.join(ROOT, '_shots', `pillar-${id}-${width}.png`), fullPage: true })
      await page.close()
    }
  }

  const noJs = await browser.newPage()
  await noJs.setJavaScriptEnabled(false)
  await noJs.setViewport({ width: 390, height: 844 })
  await noJs.goto(`${base}/`, { waitUntil: 'networkidle0' })
  const staticState = await noJs.evaluate(() => ({
    heading: document.querySelector('h1')?.textContent,
    cards: document.querySelectorAll('.park-card').length,
    ciju: [...document.querySelectorAll('a')].some(a => a.href === 'https://ciju.diuci.com/'),
    play: [...document.querySelectorAll('a')].some(a => a.href === 'https://play.diuci.com/'),
    visible: getComputedStyle(document.querySelector('.park-card')).opacity
  }))
  if (!staticState.heading?.trim() || staticState.cards !== 8 || !staticState.ciju || !staticState.play || staticState.visible !== '1') problems.push('禁用 JavaScript 后核心内容不完整或不可见')
  await noJs.close()
} finally {
  await browser.close()
  await new Promise(resolve => server.close(resolve))
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('[home] 浏览器 smoke 通过：首页四档视口、顶栏下拉、移动菜单、四方向落地页与无 JS 静态回退')