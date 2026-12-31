import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
const legal = fs.readFileSync(path.join(ROOT, 'legal/index.html'), 'utf8')
const search = fs.readFileSync(path.join(ROOT, 'search/index.html'), 'utf8')
const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8')
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
const problems = []
const HOME_TITLE = '丢词夺理 · 中文游乐园｜读诗词，写汉字，说好句，玩语文'
const STATS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'today.json'), 'utf8')).stats || {}
const fmt = n => Number(n || 0).toLocaleString('en-US')
const inClass = (STATS.stages?.小学||0)+(STATS.stages?.初中||0)+(STATS.stages?.高中||0)
const required = [
  `<title>${HOME_TITLE}</title>`,
  'rel="canonical" href="https://diuci.com/"',
  'property="og:title"',
  'name="twitter:card"',
  'application/ld+json',
  '读诗词，写汉字，说好句，玩语文',
  `${STATS.poems} 篇课内与课外古诗文`,
  `${fmt(STATS.ciju)} 条公版好词好句`,
  'https://k12.diuci.com/',
  'https://ciju.diuci.com/',
  'https://play.diuci.com/',
  'class="dc-tabbar"',
  '>首页</span>',
  '>读诗</span>',
  '>好句</span>',
  '>汉字</span>',
  '>游戏</span>',
  'data-wish="poem"',
  'id="wish"',
  'id="parks"',
  'href="/xue/"',
  'href="/zan/"',
  'href="/dong/"',
  'href="/wan/"',
  'class="dc-nav-group"'
]
for (const needle of required) if (!html.includes(needle)) problems.push(`index.html 缺少 ${needle}`)
const forbidden = ['大语文学习乐园', '我的学习档案', '今日三步', '四支柱', 'https://ink.diuci.com/', 'play.diuci.com/lost-moon/', 'play.diuci.com/leitai/', '7,910 条好词好句', '253 篇', '110</span>', '71</span>', '72</span>', '>学古诗<', '>猜谜</a>', '>词句</span>', '中文学习与文字乐园', '500 篇课内与课外古诗文', '187 篇课外名篇', '98 道古典字谜']
for (const needle of forbidden) if (html.includes(needle)) problems.push(`index.html 仍包含旧内容 ${needle}`)
const tabCount = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
if (tabCount !== 5) problems.push('移动底栏不是五项（首页 + 读诗 / 好句 / 汉字 / 游戏）')
for (const group of ['xue', 'zan', 'dong', 'wan']) {
  if (!html.includes(`aria-controls="dcNav-${group}"`) || !html.includes(`id="dcNav-${group}"`)) problems.push(`顶栏缺少 ${group} 分组下拉`)
}
if (!robots.includes('Sitemap: https://diuci.com/sitemap.xml')) problems.push('robots.txt 缺少 sitemap')
if (!sitemap.includes('<loc>https://diuci.com/</loc>')) problems.push('sitemap.xml 缺少主站 URL')

const pillars = [
  { id: 'xue', title: '读诗 · 学语文｜丢词夺理 · 中文游乐园', tab: 'https://k12.diuci.com/', needles: [String(STATS.poems), String(inClass), String(STATS.stages?.课外||0), '小学古诗文', '初中古诗文', '高中古诗文', '课外名篇', '文言词语', '语言知识卡', '诗人小传', '词牌格律'] },
  { id: 'zan', title: '好句 · 积累馆｜丢词夺理 · 中文游乐园', tab: 'https://ciju.diuci.com/', needles: [fmt(STATS.ciju), '歇后语', '成语典故', '名言警句', '对联', '每日好句', '按场景找', '故事馆', String(STATS.xiehouyu), String(STATS.chengyu)] },
  { id: 'dong', title: '汉字 · 懂汉字｜丢词夺理 · 中文游乐园', tab: 'https://diuci.com/dong/', needles: [String(STATS.jiaguChars), String(STATS.stories), `${STATS.riddles} 篇字谜`, `${STATS.lamps} 条灯谜`, '画甲骨', '猜字谜', '汉兜'] },
  { id: 'wan', title: '游戏 · 玩语文｜丢词夺理 · 中文游乐园', tab: 'https://diuci.com/wan/', needles: ['月冕', '连词成句', '游戏乐园', '拆字合体'] }
]
for (const pillar of pillars) {
  const file = path.join(ROOT, pillar.id, 'index.html')
  if (!fs.existsSync(file)) { problems.push(`缺少支柱页 ${pillar.id}/index.html`); continue }
  const page = fs.readFileSync(file, 'utf8')
  const canonical = `https://diuci.com/${pillar.id}/`
  if (!page.includes(`<title>${pillar.title}</title>`)) problems.push(`${pillar.id} 页 title 不符`)
  if (!page.includes(`rel="canonical" href="${canonical}"`)) problems.push(`${pillar.id} 页 canonical 不符`)
  if (!page.includes('property="og:url"') || !page.includes('application/ld+json')) problems.push(`${pillar.id} 页 OG/JSON-LD 缺失`)
  if (!page.includes('class="dc-nav"') || !page.includes('class="dc-foot"') || !page.includes('class="dc-tabbar"')) problems.push(`${pillar.id} 页外壳不完整`)
  const activeRe = new RegExp(`<a class="(?:dc-tab on|on dc-tab)" href="${pillar.tab.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*aria-current="page"`)
  if (!activeRe.test(page)) problems.push(`${pillar.id} 页底栏未高亮对应支柱`)
  for (const needle of pillar.needles) if (!page.includes(needle)) problems.push(`${pillar.id} 页缺少 ${needle}`)
  if (!sitemap.includes(`<loc>${canonical}</loc>`)) problems.push(`sitemap.xml 缺少 ${canonical}`)
  if (page.includes('https://ink.diuci.com/') || page.includes('play.diuci.com/lost-moon/') || page.includes('play.diuci.com/leitai/')) problems.push(`${pillar.id} 页含旧游戏站路径`)
}

for (const needle of ['rel="canonical" href="https://diuci.com/legal/"', '版权、来源与免责', '隐私与本地数据', 'verified_public', `${fmt(STATS.cijuOffArchive)} 条下架留档`, `${fmt(STATS.ciju)} 条`, 'https://diuci.com/legal/', '中文游乐园', '学语文', '积累馆']) if (!legal.includes(needle)) problems.push(`法律中心缺少 ${needle}`)
if (!sitemap.includes('<loc>https://diuci.com/legal/</loc>')) problems.push('sitemap.xml 缺少法律中心 URL')
for (const needle of ['rel="canonical" href="https://diuci.com/search/"', '全站搜一搜', '/assets/search.js', 'data-site="all"', '积累馆']) if (!search.includes(needle)) problems.push(`搜索页缺少 ${needle}`)
if (!sitemap.includes('<loc>https://diuci.com/search/</loc>')) problems.push('sitemap.xml 缺少搜索页 URL')
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('[home] SEO 与四支柱导航契约通过')