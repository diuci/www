import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { renderMeta, renderRobots, renderSitemap } from '../vendor/diuci-core/render/seo.mjs'
import { THEME_BOOTSTRAP } from '../vendor/diuci-core/runtime/theme.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ORIGIN = 'https://diuci.com'
const BRAND = '丢词夺理 · 中文游乐园'
const OG_IMAGE = ORIGIN + '/assets/og-cover.png'
const title = BRAND + '｜读诗词，写汉字，说好句，玩语文'
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'today.json'), 'utf8')).stats || {}
const description = `丢词夺理 · 中文游乐园：读诗词、写汉字、说好句、玩语文。${S.poems} 篇课内与课外古诗文、${Number(S.ciju).toLocaleString('en-US')} 条公版好词好句、歇后语、成语典故、故事馆、名言警句、对联，还有画甲骨、猜字谜、汉兜、连词成句、游戏乐园——八个好玩的地方，点开就能玩。`

await build({
  root: ROOT,
  configFile: false,
  plugins: [vue()],
  build: {
    ssr: path.join(ROOT, 'src', 'entry-server.ts'),
    outDir: path.join(ROOT, '.build', 'server'),
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'entry-server.js' } }
  }
})

await build({
  root: ROOT,
  configFile: false,
  plugins: [vue()],
  build: {
    outDir: path.join(ROOT, 'assets'),
    emptyOutDir: true,
    rollupOptions: { input: path.join(ROOT, 'src', 'entry-client.ts'), output: { entryFileNames: 'main.js', assetFileNames: '[name][extname]' } }
  }
})

// 样式 = 主站基础样式 + 首页 3.0（愿望墙 / 八个乐园）增量；合成为一份 /assets/style.css。
const homeV3 = path.join(ROOT, 'src', 'home-v3.css')
fs.writeFileSync(
  path.join(ROOT, 'assets', 'style.css'),
  fs.readFileSync(path.join(ROOT, 'src', 'style.css'), 'utf8') + '\n\n' + (fs.existsSync(homeV3) ? fs.readFileSync(homeV3, 'utf8') : '')
)
fs.copyFileSync(path.join(ROOT, 'src', 'search.js'), path.join(ROOT, 'assets', 'search.js'))
fs.copyFileSync(path.join(ROOT, 'src', 'og-cover.svg'), path.join(ROOT, 'assets', 'og-cover.svg'))
fs.copyFileSync(path.join(ROOT, 'src', 'og-cover.png'), path.join(ROOT, 'assets', 'og-cover.png'))
// 主题学习包配图（CC0 馆藏作品，台账见项目根 image-ledger.json）
const imgSrc = path.join(ROOT, 'src', 'img')
if (fs.existsSync(imgSrc)) fs.cpSync(imgSrc, path.join(ROOT, 'assets', 'img'), { recursive: true })

const serverEntry = pathToFileURL(path.join(ROOT, '.build', 'server', 'entry-server.js')).href + `?t=${Date.now()}`
const { render } = await import(serverEntry)
const template = fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8')
const reveal = fs.readFileSync(path.join(ROOT, 'src', 'reveal.js'), 'utf8')

function pageHtml({ appHtml, title, description, canonical, jsonLd, searchScript = false }) {
  const meta = renderMeta({ title, description, canonical, image: OG_IMAGE, imageAlt: BRAND, jsonLd })
  let html = template
    .replace('<!--DIUCI_META-->', meta)
    .replace('/*DIUCI_THEME_BOOTSTRAP*/', THEME_BOOTSTRAP)
    .replace('<!--DIUCI_SSR-->', appHtml)
    .replace('/*DIUCI_REVEAL*/', reveal)
  if (searchScript) html = html.replace('</body>', '<script type="module" src="/assets/search.js"></script></body>')
  return html
}

function writePage(relDir, html) {
  if (relDir) fs.mkdirSync(path.join(ROOT, relDir), { recursive: true })
  fs.writeFileSync(path.join(ROOT, relDir, 'index.html'), html)
}

const websiteLd = { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, alternateName: '丢词夺理', url: ORIGIN + '/', inLanguage: 'zh-CN', description, slogan: '读诗词，写汉字，说好句，玩语文' }
const pillarsLd = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: '中文游乐园的四个方向', itemListElement: [
    { '@type': 'ListItem', position: 1, name: '读诗 · 读诗词', url: ORIGIN + '/xue/' },
    { '@type': 'ListItem', position: 2, name: '好句 · 说好句', url: ORIGIN + '/zan/' },
    { '@type': 'ListItem', position: 3, name: '汉字 · 写汉字', url: ORIGIN + '/dong/' },
    { '@type': 'ListItem', position: 4, name: '游戏 · 玩语文', url: ORIGIN + '/wan/' }
  ]
}
const sitesLd = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: '丢词夺理七个分站', itemListElement: [
    { '@type': 'ListItem', position: 1, name: '学语文', url: 'https://k12.diuci.com/' },
    { '@type': 'ListItem', position: 2, name: '积累馆', url: 'https://ciju.diuci.com/' },
    { '@type': 'ListItem', position: 3, name: '画甲骨', url: 'https://jiagu.diuci.com/' },
    { '@type': 'ListItem', position: 4, name: '连词成句', url: 'https://lian.diuci.com/' },
    { '@type': 'ListItem', position: 5, name: '猜字谜', url: 'https://zimi.diuci.com/' },
    { '@type': 'ListItem', position: 6, name: '汉兜', url: 'https://handle.diuci.com/' },
    { '@type': 'ListItem', position: 7, name: '游戏乐园', url: 'https://play.diuci.com/' }
  ]
}

const homeHtml = pageHtml({
  appHtml: await render(),
  title,
  description,
  canonical: ORIGIN + '/',
  jsonLd: [websiteLd, pillarsLd, sitesLd]
})
writePage('', homeHtml)

const legalHtml = pageHtml({
  appHtml: await render(true),
  title: '版权、来源与免责',
  description: '丢词夺理全站统一的版权、内容来源、许可、隐私与免责说明。',
  canonical: ORIGIN + '/legal/',
  jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: '版权、来源与免责', url: ORIGIN + '/legal/', inLanguage: 'zh-CN', description: '丢词夺理全站统一的版权、内容来源、许可、隐私与免责说明。' }]
})
writePage('legal', legalHtml)

const searchDescription = '一次搜索丢词夺理主站和七个分站的古诗文、好词好句、歇后语、成语典故、故事馆、名言警句、对联、字谜、课文、甲骨字形与游戏内容。'
const searchHtml = pageHtml({
  appHtml: await render(false, true),
  title: '全站搜索',
  description: searchDescription,
  canonical: ORIGIN + '/search/',
  jsonLd: [{ '@context': 'https://schema.org', '@type': 'SearchResultsPage', name: '全站搜索', url: ORIGIN + '/search/', inLanguage: 'zh-CN', description: searchDescription }],
  searchScript: true
})
writePage('search', searchHtml)

const meDescription = '我的小书箱：装着你收起来的好句子、读过的故事、玩过的高分和攒到的小贴纸。只保存在这台设备上，可以生成一枚小书箱码带到别的设备。'
const meHtml = pageHtml({
  appHtml: await render(false, false, '', true),
  title: '我的小书箱',
  description: meDescription,
  canonical: ORIGIN + '/me/',
  jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: '我的小书箱', url: ORIGIN + '/me/', inLanguage: 'zh-CN', description: meDescription }]
})
writePage('me', meHtml)

const exploreDescription = '丢词夺理探索中心：不知道读什么、玩什么的时候，按兴趣、时间、主题、节气、故事线和路线挑一个入口，也有主题探索包、玩学单和全站搜索。'
const exploreHtml = pageHtml({
  appHtml: await render(false, false, '', false, false, '', true),
  title: '随便逛逛 · 探索中心',
  description: exploreDescription,
  canonical: ORIGIN + '/explore/',
  jsonLd: [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: '探索中心', url: ORIGIN + '/explore/', inLanguage: 'zh-CN', description: exploreDescription, isPartOf: { '@type': 'WebSite', name: BRAND, url: ORIGIN + '/' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '首页', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: '探索中心', item: ORIGIN + '/explore/' }] }
  ]
})
writePage('explore', exploreHtml)

// ---- 主题探索包 /topics/（24 个；URL 保持不变，旧链接不失效）
const topicsData = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'topics.json'), 'utf8'))
const topicPages = []
{
  const topicsDesc = '丢词夺理主题探索包：24 个语文主题，每个主题给出一条 15 分钟六小步的逛法、六条站内链接和三个小挑战。'
  const listHtml = pageHtml({
    appHtml: await render(false, false, '', false, true, ''),
    title: '主题探索包 · 十五分钟玩透一个主题',
    description: topicsDesc,
    canonical: ORIGIN + '/topics/',
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '主题探索包', url: ORIGIN + '/topics/', inLanguage: 'zh-CN', description: topicsDesc },
      { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: topicsData.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title, url: `${ORIGIN}/topics/${t.slug}/` })) }
    ]
  })
  writePage('topics', listHtml)
  topicPages.push({ loc: ORIGIN + '/topics/' })
  for (const t of topicsData) {
    const desc = `${t.title}主题探索包：${t.goal}`
    const html = pageHtml({
      appHtml: await render(false, false, '', false, false, t.slug),
      title: `${t.title} · 主题探索包`,
      description: desc,
      canonical: `${ORIGIN}/topics/${t.slug}/`,
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'LearningResource', name: `${t.title}主题探索包`, description: desc, url: `${ORIGIN}/topics/${t.slug}/`, inLanguage: 'zh-CN', educationalLevel: t.stage, learningResourceType: '主题探索包', timeRequired: 'PT15M', isPartOf: { '@type': 'CollectionPage', name: '主题探索包', url: ORIGIN + '/topics/' } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '首页', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: '主题探索包', item: ORIGIN + '/topics/' }, { '@type': 'ListItem', position: 3, name: t.title, item: `${ORIGIN}/topics/${t.slug}/` }] }
      ]
    })
    writePage(`topics/${t.slug}`, html)
    topicPages.push({ loc: `${ORIGIN}/topics/${t.slug}/` })
  }
}

const pillars = [
  { id: 'xue', name: '读诗 · 学语文', title: '读诗 · 学语文｜' + BRAND, description: `读诗：${(S.stages?.小学||0)+(S.stages?.初中||0)+(S.stages?.高中||0)} 篇课内 + ${S.stages?.课外||0} 篇课外古诗文，按学段与册次排好原文、注音、译文与小故事；还有修辞卡片、声律启蒙、名句主题、田字格字帖、文言词语、语言知识卡、诗人小传、词牌格律、二十四节气与蒙学文化专题。` },
  { id: 'zan', name: '好句 · 积累馆', title: '好句 · 积累馆｜' + BRAND, description: `好句：${Number(S.ciju).toLocaleString('en-US')} 条公版好词好句，写春天、写月亮、写妈妈、写小狗都能找到；另有歇后语 ${S.xiehouyu} 条、成语典故 ${S.chengyu} 个、故事馆 ${S.gushi || 0} 篇故事、名言警句 ${S.mingyan} 条、对联 ${S.duilian} 副与每日好句接一句。每句标注作者、作品与年代，附白话译文。` },
  { id: 'dong', name: '汉字 · 懂汉字', title: '汉字 · 懂汉字｜' + BRAND, description: `汉字：画甲骨 ${S.jiaguChars} 个甲骨字与 ${S.stories} 篇字源故事、猜字谜 ${S.riddles} 篇字谜与 ${S.lamps} 条灯谜、汉兜四字词与诗句猜字，三个站点带你看清一个字从哪里来。` },
  { id: 'wan', name: '游戏 · 玩语文', title: '游戏 · 玩语文｜' + BRAND, description: '游戏：在游戏乐园里玩月冕、飞花令、成语接龙、歇后语配对、对联拼配、拆字合体、诗词接句、成语找错字与偏旁拼字，在连词成句里把打乱的汉字排回课文原样。' }
]
const pillarPages = []
for (const pillar of pillars) {
  const canonical = ORIGIN + `/${pillar.id}/`
  const html = pageHtml({
    appHtml: await render(false, false, pillar.id),
    title: pillar.title,
    description: pillar.description,
    canonical,
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: pillar.name, url: canonical, inLanguage: 'zh-CN', description: pillar.description, isPartOf: { '@type': 'WebSite', name: BRAND, url: ORIGIN + '/' } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '首页', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: pillar.name, item: canonical }] }
    ]
  })
  writePage(pillar.id, html)
  pillarPages.push({ loc: canonical })
}

const learnManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'learn-pages.json'), 'utf8'))
const learnPages = (learnManifest.urls || []).map((slug) => ({ loc: ORIGIN + slug }))
const extraPages = learnPages
fs.writeFileSync(path.join(ROOT, 'robots.txt'), renderRobots({ origin: ORIGIN }))
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), renderSitemap([{ loc: ORIGIN + '/' }, ...pillarPages, { loc: ORIGIN + '/legal/' }, { loc: ORIGIN + '/search/' }, { loc: ORIGIN + '/me/' }, { loc: ORIGIN + '/explore/' }, ...topicPages, ...extraPages]))
const legalBytes = Buffer.byteLength(legalHtml), searchBytes = Buffer.byteLength(searchHtml)
console.log(`[home] SSR 完成：首页 ${Buffer.byteLength(homeHtml)} 字节，四支柱页 ${pillarPages.length} 个，法律中心 ${legalBytes} 字节，搜索页 ${searchBytes} 字节`)