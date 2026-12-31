import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('主站静态 HTML 包含 v2 品牌「中文游乐园」、SEO 与四个方向入口', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.match(html, /<title>丢词夺理 · 中文游乐园｜读诗词，写汉字，说好句，玩语文<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/diuci\.com\/"/)
  assert.match(html, /application\/ld\+json/)
  assert.match(html, /读诗词，写汉字，说好句，玩语文/)
  assert.match(html, /1200 篇课内与课外古诗文/)
  const metrics = JSON.parse(fs.readFileSync(path.join(ROOT, 'metrics.json'), 'utf8'))
  assert.match(html, new RegExp(Number(metrics.counts.ciju.public).toLocaleString('en-US') + ' 条公版好词好句'))
  assert.doesNotMatch(html, /大语文学习乐园/)
  for (const dir of ['xue', 'zan', 'dong', 'wan']) assert.match(html, new RegExp(`href="/${dir}/"`), `首页缺少方向入口 /${dir}/`)
  assert.ok(html.includes('park-xue park-card'), '首页八个乐园缺少读诗方向卡')
  assert.ok(html.includes('park-wan park-card'), '首页八个乐园缺少游戏方向卡')
})

test('主站不再指向旧游戏站内嵌路径，独立游戏站直接外链', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.doesNotMatch(html, /ink\.diuci\.com/)
  assert.doesNotMatch(html, /play\.diuci\.com\/(lost-moon|leitai)\//)
  assert.match(html, /https:\/\/moon\.diuci\.com\//)
  assert.match(html, /https:\/\/leitai\.diuci\.com\//)
  assert.match(html, /https:\/\/play\.diuci\.com\//)
})

test('四个方向落地页各有独立 SEO、外壳和高亮底栏', () => {
  const pillars = [
    { id: 'xue', tab: 'https://k12.diuci.com/', heading: '读诗' },
    { id: 'zan', tab: 'https://ciju.diuci.com/', heading: '好句' },
    { id: 'dong', tab: 'https://diuci.com/dong/', heading: '汉字' },
    { id: 'wan', tab: 'https://diuci.com/wan/', heading: '游戏' }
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
    assert.ok(html.includes('方向'), `${pillar.id} 页应使用 v2 的「方向」说法`)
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
  assert.match(legal, /中文游乐园/)
  assert.doesNotMatch(legal, /大语文学习乐园/)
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

test('首页 3.0：今天的小纸条、愿望墙、八个乐园与给家长的一条细栏（SSR 完整）', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  for (const id of ['today', 'wish', 'parks', 'about']) {
    assert.match(html, new RegExp(`id="${id}"`), `首页缺少模块 #${id}`)
  }
  for (const gone of ['today-quest', 'today-trail', 'theme-week', 'story-lines', 'explore-cta']) {
    assert.doesNotMatch(html, new RegExp(`id="${gone}"`), `v3 首页不应再有旧模块 #${gone}`)
  }
  assert.equal((html.match(/data-hero-kind="/g) || []).length, 0, '首页 4.0 不再使用大横幅拼贴')
  assert.equal((html.match(/data-note-kind="/g) || []).length, 6)
  assert.equal((html.match(/data-wish="/g) || []).length, 10, '愿望墙应有 10 扇小门')
  assert.equal((html.match(/class="[^"]*\bpark-card\b/g) || []).length, 8, '八个乐园应有 8 张卡')
  assert.equal((html.match(/<section class="sec /g) || []).length, 4, '首页正文应为 4 个 <section>（小纸条 / 愿望墙 / 八个乐园 / 家长细栏）')
  for (const target of ['href="/explore/"', 'href="/topics/"', 'href="/search/"', 'href="/sheets/"', 'href="/legal/"', 'https://moon.diuci.com/', 'https://leitai.diuci.com/', 'id="continue-reading"', 'class="stage-bar"']) {
    assert.ok(html.includes(target), `首页缺少 ${target}`)
  }
  // 学段筛选与愿望墙顺序：只存本机 diuci.stage.v1
  const app = fs.readFileSync(path.join(ROOT, 'src', 'App.vue'), 'utf8')
  assert.match(app, /diuci\.stage\.v1/)
  assert.match(app, /小学低年级/)
  assert.match(app, /高中/)
  // 给家长和老师细条：不再出现「学习档案 / 复习」之类学习助手词
  assert.doesNotMatch(html, /我的学习档案|今日三步|七日主题|四支柱/)
  const dailyGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'src', 'daily.json')), { level: 9 })
  assert.ok(dailyGz.length <= 72 * 1024, `daily.json gzip ${dailyGz.length} 超出 72KB 预算`)
})

test('我的小书箱：不出现复习队列，保留贴纸墙与本机搬运', () => {
  const html = fs.readFileSync(path.join(ROOT, 'me/index.html'), 'utf8')
  assert.match(html, /<title>我的小书箱<\/title>/)
  assert.match(html, /我的贴纸/)
  assert.match(html, /接着上次/)
  assert.doesNotMatch(html, /今日复习|复习队列|学习档案/)
  const vue = fs.readFileSync(path.join(ROOT, 'src', 'MeView.vue'), 'utf8')
  assert.doesNotMatch(vue, /markReview|dueList|REVIEW_DAYS/)
})

test('探索中心静态页含 SEO、七日主题、五条故事线与全部阅读路线', () => {
  const html = fs.readFileSync(path.join(ROOT, 'explore/index.html'), 'utf8')
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
  const trailCount = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'chinese-language-k12', 'gushi', 'trails.json'), 'utf8')).items.length
  assert.match(html, /rel="canonical" href="https:\/\/diuci\.com\/explore\/"/)
  assert.match(html, /按日、按周、按线找内容/)
  assert.doesNotMatch(html, /today-quest|主题学习包|学习单|学习档案/)
  for (const id of ['how', 'interest', 'time', 'themes', 'jieqi', 'lines', 'routes', 'tools']) assert.match(html, new RegExp(`id="${id}"`))
  for (const theme of ['ziyuan', 'shiwen', 'gushi', 'renwu', 'youxi', 'qinzi', 'huikan']) assert.match(html, new RegExp(`id="theme-${theme}"`))
  for (const line of ['shiwen', 'renwu', 'ziyuan', 'chengyu', 'wanfa']) assert.match(html, new RegExp(`id="line-${line}"`))
  assert.equal((html.match(/class="explore-route-card"/g) || []).length, trailCount)
  assert.equal((html.match(/class="[^"]*\binterest-card\b/g) || []).length, 5)
  assert.equal((html.match(/class="[^"]*\btime-card\b/g) || []).length, 3)
  assert.equal((html.match(/class="[^"]*\bterm-chip\b/g) || []).length, 24)
  assert.match(sitemap, /<loc>https:\/\/diuci\.com\/explore\/<\/loc>/)
})

test('主题探索包列表与 24 个详情页已换成玩的语言并保留旧 URL', () => {
  const list = fs.readFileSync(path.join(ROOT, 'topics/index.html'), 'utf8')
  assert.match(list, /主题探索包/)
  assert.match(list, /十五分钟，玩透一个主题/)
  assert.doesNotMatch(list, /主题学习包|已学完|开始学习/)
  const topics = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'topics.json'), 'utf8'))
  assert.equal(topics.length, 24)
  const one = fs.readFileSync(path.join(ROOT, 'topics', topics[0].slug, 'index.html'), 'utf8')
  assert.match(one, /三问小挑战/)
  assert.match(one, /15 分钟游玩顺序/)
  assert.doesNotMatch(one, /三问自测|学习顺序/)
})

test('移动底栏为五格（首页 / 读诗 / 好句 / 汉字 / 游戏）且页脚保留八站全量', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  const tabCount = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  assert.equal(tabCount, 5)
  for (const label of ['首页', '读诗', '好句', '汉字', '游戏']) assert.ok(html.includes(`<span class="tx">${label}</span>`), `底栏缺少 ${label}`)
  assert.doesNotMatch(html, /<span class="tx">[学攒懂玩]<\/span>/)
  for (const label of ['学语文', '积累馆', '画甲骨', '连词成句', '猜字谜', '汉兜', '游戏乐园']) assert.ok(html.includes(`>${label}</a>`), `页脚缺少 ${label}`)
  assert.ok(html.includes('中文游乐园'))
})