import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('主站静态 HTML 包含新品牌、SEO 与四支柱内容', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.match(html, /<title>丢词夺理 · 大语文学习乐园｜读诗词，写汉字，说好句，玩语文<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/diuci\.com\/"/)
  assert.match(html, /application\/ld\+json/)
  assert.match(html, /读诗词，写汉字，说好句，玩语文/)
  assert.match(html, /1200 篇课内与课外古诗文/)
  assert.match(html, /6,337 条公版好词好句/)
  for (const pillar of ['xue', 'zan', 'dong', 'wan']) assert.match(html, new RegExp(`href="/${pillar}/"`))
  assert.match(html, /class="[^"]*pillar-card-xue[^"]*"/)
  assert.match(html, /class="[^"]*pillar-card-wan[^"]*"/)
})

test('主站不包含旧游戏站入口', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.doesNotMatch(html, /https:\/\/(moon|ink)\.diuci\.com\//)
  assert.match(html, /https:\/\/play\.diuci\.com\//)
})

test('四个支柱落地页各有独立 SEO、外壳和高亮底栏', () => {
  const pillars = [
    { id: 'xue', tab: 'https://k12.diuci.com/', heading: '先把课本读厚' },
    { id: 'zan', tab: 'https://ciju.diuci.com/', heading: '攒一句刚好懂你的话' },
    { id: 'dong', tab: 'https://diuci.com/dong/', heading: '先弄懂它的来处' },
    { id: 'wan', tab: 'https://diuci.com/wan/', heading: '玩着玩着就记住了' }
  ]
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
  for (const pillar of pillars) {
    const file = path.join(ROOT, pillar.id, 'index.html')
    assert.ok(fs.existsSync(file), `缺少 ${pillar.id}/index.html`)
    const html = fs.readFileSync(file, 'utf8')
    assert.match(html, new RegExp(`rel="canonical" href="https://diuci\\.com/${pillar.id}/"`))
    assert.match(html, /class="dc-nav"/)
    assert.match(html, /class="dc-foot"/)
    assert.match(html, new RegExp(`<a class="(?:dc-tab on|on dc-tab)" href="${pillar.tab.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*aria-current="page"`))
    assert.ok(html.includes(pillar.heading), `${pillar.id} 页缺少主标题 ${pillar.heading}`)
    assert.ok(sitemap.includes(`<loc>https://diuci.com/${pillar.id}/</loc>`))
    assert.ok(html.includes('href="/"'), `${pillar.id} 页缺少回首页链接`)
  }
})

test('主站法律中心是独立静态页并进入 sitemap', () => {
  const legal = fs.readFileSync(path.join(ROOT, 'legal/index.html'), 'utf8')
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
  assert.match(legal, /rel="canonical" href="https:\/\/diuci\.com\/legal\/"/)
  assert.match(legal, /版权、来源与免责/)
  assert.match(legal, /隐私与本地数据/)
  assert.match(legal, /verified_public/)
  assert.match(legal, /大语文学习乐园/)
  assert.match(sitemap, /<loc>https:\/\/diuci\.com\/legal\/<\/loc>/)
})

test('全站搜索页与八站索引完整', () => {
  const search = fs.readFileSync(path.join(ROOT, 'search/index.html'), 'utf8')
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'search-index.meta.json'), 'utf8'))
  const gz = fs.readFileSync(path.join(ROOT, 'search-index.json.gz'))
  const json = zlib.gunzipSync(gz).toString('utf8')
  const index = JSON.parse(json)
  assert.match(search, /rel="canonical" href="https:\/\/diuci\.com\/search\/"/)
  assert.match(search, /\/assets\/search\.js/)
  assert.match(search, />积累馆</)
  assert.ok(meta.count > 9000)
  assert.equal(meta.count, index.count)
  assert.deepEqual(index.sites, ['home', 'k12', 'ciju', 'jiagu', 'lian', 'zimi', 'handle', 'play'])
  assert.equal(crypto.createHash('sha256').update(json).digest('hex'), meta.hash)
  for (const site of index.sites) assert.ok(meta.sites[site] > 0)
})

test('首页 2.0 每日探索、今日三步与七条故事线在 SSR 中完整呈现', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  for (const id of ['today-quest', 'today-trail', 'today', 'theme-week', 'story-lines', 'explore-cta', 'pillars']) {
    assert.match(html, new RegExp(`id="${id}"`), `首页缺少模块 #${id}`)
  }
  assert.equal((html.match(/data-step-kind="/g) || []).length, 3)
  assert.equal((html.match(/data-note-kind="/g) || []).length, 6)
  assert.equal((html.match(/data-hero-kind="/g) || []).length, 3)
  assert.match(html, /href="\/explore\/"/)
  assert.match(html, /href="\/explore\/#lines"/)
  assert.match(html, /href="\/explore\/#themes"/)
  assert.match(html, /href="\/explore\/#routes"/)
  assert.match(html, /id="continue-reading"/)
  assert.ok((html.match(/class="week-card/g) || []).length === 7)
  const dailyGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'src', 'daily.json')), { level: 9 })
  assert.ok(dailyGz.length <= 60 * 1024, `daily.json gzip ${dailyGz.length} 超出 60KB 预算`)
})

test('探索中心静态页含 SEO、七日主题、五条故事线与七条路线', () => {
  const html = fs.readFileSync(path.join(ROOT, 'explore/index.html'), 'utf8')
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
  assert.match(html, /rel="canonical" href="https:\/\/diuci\.com\/explore\/"/)
  assert.match(html, /探索中心：从任意一个入口/)
  for (const id of ['how', 'interest', 'time', 'themes', 'jieqi', 'lines', 'routes', 'tools']) assert.match(html, new RegExp(`id="${id}"`))
  for (const theme of ['ziyuan', 'shiwen', 'gushi', 'renwu', 'youxi', 'qinzi', 'huikan']) assert.match(html, new RegExp(`id="theme-${theme}"`))
  for (const line of ['shiwen', 'renwu', 'ziyuan', 'chengyu', 'wanfa']) assert.match(html, new RegExp(`id="line-${line}"`))
  assert.equal((html.match(/class="explore-route-card"/g) || []).length, 7)
  assert.equal((html.match(/class="[^"]*\binterest-card\b/g) || []).length, 5)
  assert.equal((html.match(/class="[^"]*\btime-card\b/g) || []).length, 3)
  assert.equal((html.match(/class="[^"]*\bterm-chip\b/g) || []).length, 24)
  assert.match(sitemap, /<loc>https:\/\/diuci\.com\/explore\/<\/loc>/)
})

test('移动底栏为五格且页脚保留八站全量', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  const tabCount = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  assert.equal(tabCount, 5)
  for (const label of ['首页', '学', '攒', '懂', '玩']) assert.ok(html.includes(`<span class="tx">${label}</span>`), `底栏缺少 ${label}`)
  for (const label of ['学语文', '积累馆', '画甲骨', '连词成句', '猜字谜', '汉兜', '游戏乐园']) assert.ok(html.includes(`>${label}</a>`), `页脚缺少 ${label}`)
})