// 搜索 2.5 浏览器验收：正常搜索 + 各站计数 + 键盘 + 历史 + 无结果建议。
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(f => fs.existsSync(f))
if (!CHROME) throw new Error('找不到 Chrome/Edge')
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.xml': 'application/xml' }
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  let file = path.resolve(ROOT, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${server.address().port}`
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] })
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m) } else { fail++; console.log('  ✗ ' + m) } }
try {
  const page = await browser.newPage()
  const errs = []
  page.on('pageerror', e => errs.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await page.setViewport({ width: 1280, height: 900 })
  await page.goto(`${base}/search/?q=%E6%98%8E%E6%9C%88`, { waitUntil: 'networkidle0', timeout: 30000 })
  await page.waitForSelector('.search-result', { timeout: 15000 }).catch(() => {})
  const res = await page.evaluate(() => ({
    count: document.querySelectorAll('.search-result').length,
    status: document.getElementById('search-status')?.textContent || '',
    summary: document.getElementById('search-site-summary')?.textContent || '',
    emptyHidden: document.getElementById('search-empty')?.hidden
  }))
  ok(res.count > 0, `搜索「明月」有结果（${res.count} 条）`)
  ok(res.status.includes('找到') || res.status.includes('条'), `结果顶部显示数量：${res.status.slice(0, 30)}`)
  ok(res.summary.includes('学语文') || res.summary.includes('积累馆'), `结果顶部显示中文站名计数：${res.summary.slice(0, 46)}`)
  ok(!res.summary.includes('k12 ') && !res.summary.includes('ciju '), '站点计数不暴露内部英文站点 id')
  ok(res.emptyHidden === true, '有结果时不显示无结果区')

  // 键盘：Ctrl+K 聚焦搜索框；清空后再输入并回车提交
  await page.evaluate(() => { document.activeElement && document.activeElement.blur() })
  await page.keyboard.down('Control'); await page.keyboard.press('KeyK'); await page.keyboard.up('Control')
  const focused = await page.evaluate(() => document.activeElement?.id || '')
  ok(focused === 'global-q', 'Ctrl+K 聚焦全站搜索框')
  await page.type('#global-q', '苏轼')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => new URLSearchParams(location.search).get('q') === '苏轼', { timeout: 10000 }).catch(() => {})
  await page.waitForSelector('.search-result', { timeout: 15000 }).catch(() => {})
  const afterEnter = await page.evaluate(() => ({ q: new URLSearchParams(location.search).get('q'), count: document.querySelectorAll('.search-result').length }))
  ok(afterEnter.q === '苏轼' && afterEnter.count > 0, '输入后回车提交搜索并出结果')

  // 历史：记录最近搜索；点清除历史后隐藏
  const histBefore = await page.evaluate(() => ({ hidden: document.getElementById('search-history')?.hidden, text: document.getElementById('search-history')?.textContent || '' }))
  ok(histBefore.hidden === false && histBefore.text.includes('苏轼'), '搜索后出现最近搜索历史')
  const clearBtn = await page.$('#search-clear-history')
  if (clearBtn) { await clearBtn.click(); await new Promise(r => setTimeout(r, 150)) }
  const histAfter = await page.evaluate(() => ({ hidden: document.getElementById('search-history')?.hidden }))
  ok(histAfter.hidden === true, '清除历史按钮清空并隐藏历史')

  // 无结果：显示建议按钮，含去分站找与在全部八站再搜
  await page.goto(`${base}/search/?q=zzzzqqqq`, { waitUntil: 'networkidle0', timeout: 30000 })
  await page.waitForSelector('#search-empty:not([hidden])', { timeout: 15000 }).catch(() => {})
  const empty = await page.evaluate(() => ({
    visible: document.getElementById('search-empty')?.hidden === false,
    rows: [...document.querySelectorAll('#search-empty-actions .search-empty-row > b')].map(x => x.textContent.trim()),
    siteBtns: document.querySelectorAll('#search-empty-actions [data-empty-site]').length,
    siteText: document.getElementById('search-empty-actions')?.textContent || ''
  }))
  ok(empty.visible, '无结果时显示无结果区')
  ok(empty.rows.includes('去分站找') && empty.siteBtns >= 7 && empty.siteText.includes('只搜学语文'), '无结果给出「去分站找」的分站按钮')
  // 点到某一个分站仍无结果时，出现「在全部八站再搜一次」
  await page.click('#search-empty-actions [data-empty-site="k12"]')
  await page.waitForFunction(() => new URLSearchParams(location.search).get('site') === 'k12' && document.getElementById('search-empty')?.hidden === false, { timeout: 10000 }).catch(() => {})
  const filtered = await page.evaluate(() => ({
    site: new URLSearchParams(location.search).get('site'),
    allBtn: [...document.querySelectorAll('#search-empty-actions [data-empty-all]')].some(b => b.textContent.includes('在全部八站再搜一次')),
    status: document.getElementById('search-status')?.textContent || ''
  }))
  ok(filtered.site === 'k12' && filtered.status.includes('学语文'), '点「只搜学语文」切到分站搜索')
  ok(filtered.allBtn, '分站无结果时给出「在全部八站再搜一次」入口')
  await page.click('#search-empty-actions [data-empty-all]')
  await page.waitForFunction(() => !new URLSearchParams(location.search).get('site'), { timeout: 10000 }).catch(() => {})
  const backAll = await page.evaluate(() => new URLSearchParams(location.search).get('site'))
  ok(!backAll, '点「在全部八站再搜一次」回到全部站点')
  ok(errs.length === 0, `搜索页无控制台/页面错误${errs.length ? '：' + errs.slice(0, 2).join('; ') : ''}`)
} finally {
  await browser.close()
  server.close()
}
console.log(`\n[search] 搜索 2.5 验收：${pass} 通过 / ${fail} 失败`)
if (fail) process.exit(1)