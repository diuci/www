import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { renderMeta, renderRobots, renderSitemap } from '../vendor/diuci-core/render/seo.mjs'
import { THEME_BOOTSTRAP } from '../vendor/diuci-core/runtime/theme.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ORIGIN = 'https://diuci.com'
const BRAND = '丢词夺理 · 大语文学习乐园'
const OG_IMAGE = ORIGIN + '/assets/og-cover.png'
const title = BRAND + '｜读诗词，写汉字，说好句，玩语文'
const description = '丢词夺理 · 大语文学习乐园：读诗词、写汉字、说好句、玩语文。500 篇课内与课外古诗文、6,217 条公版好词好句、歇后语、成语典故、名言警句、对联，以及画甲骨、猜字谜、汉兜、连词成句、游戏乐园等中文学习站点。'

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

fs.copyFileSync(path.join(ROOT, 'src', 'style.css'), path.join(ROOT, 'assets', 'style.css'))
fs.copyFileSync(path.join(ROOT, 'src', 'search.js'), path.join(ROOT, 'assets', 'search.js'))
fs.copyFileSync(path.join(ROOT, 'src', 'og-cover.svg'), path.join(ROOT, 'assets', 'og-cover.svg'))
fs.copyFileSync(path.join(ROOT, 'src', 'og-cover.png'), path.join(ROOT, 'assets', 'og-cover.png'))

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
  '@context': 'https://schema.org', '@type': 'ItemList', name: '大语文学习乐园的四个支柱', itemListElement: [
    { '@type': 'ListItem', position: 1, name: '学 · 读诗词', url: ORIGIN + '/xue/' },
    { '@type': 'ListItem', position: 2, name: '攒 · 说好句', url: ORIGIN + '/zan/' },
    { '@type': 'ListItem', position: 3, name: '懂 · 写汉字', url: ORIGIN + '/dong/' },
    { '@type': 'ListItem', position: 4, name: '玩 · 玩语文', url: ORIGIN + '/wan/' }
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

const searchDescription = '一次搜索丢词夺理主站和七个分站的古诗文、好词好句、歇后语、成语典故、名言警句、对联、字谜、课文、甲骨字形与游戏内容。'
const searchHtml = pageHtml({
  appHtml: await render(false, true),
  title: '全站搜索',
  description: searchDescription,
  canonical: ORIGIN + '/search/',
  jsonLd: [{ '@context': 'https://schema.org', '@type': 'SearchResultsPage', name: '全站搜索', url: ORIGIN + '/search/', inLanguage: 'zh-CN', description: searchDescription }],
  searchScript: true
})
writePage('search', searchHtml)

const pillars = [
  { id: 'xue', name: '学语文 · 读诗词', title: '学语文 · 读诗词｜' + BRAND, description: '学语文：313 篇课内必背 + 187 篇课外名篇古诗文，按学段与册次整理原文、注释、译文、赏析、背诵清单与 A4 打印版；另有修辞卡片、声律启蒙、名句主题、文言词语、语言知识卡与田字格字帖。' },
  { id: 'zan', name: '积累馆 · 说好句', title: '积累馆 · 说好句｜' + BRAND, description: '积累馆：6,217 条公版好词好句，按场景、心情、地点、作者与二十四节气查找；另有歇后语 500 条、成语典故 150 个、名言警句 200 条、对联 120 副与每日好句仿写。每句标注作者、作品与年代，附使用建议与白话译文。' },
  { id: 'dong', name: '懂汉字 · 写汉字', title: '懂汉字 · 写汉字｜' + BRAND, description: '懂汉字：画甲骨 261 个甲骨字描红临摹、猜字谜每日字谜与字谜工坊、汉兜四字词与诗句猜字，三个站点把汉字认清楚、写明白。' },
  { id: 'wan', name: '玩语文 · 边玩边学', title: '玩语文 · 边玩边学｜' + BRAND, description: '玩语文：在游戏乐园挑战旗舰游戏月冕，在连词成句里把打乱的汉字连回课文；飞花令、成语接龙、歇后语配对、对联拼配陆续上新。' }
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

fs.writeFileSync(path.join(ROOT, 'robots.txt'), renderRobots({ origin: ORIGIN }))
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), renderSitemap([{ loc: ORIGIN + '/' }, ...pillarPages, { loc: ORIGIN + '/legal/' }, { loc: ORIGIN + '/search/' }]))
const legalBytes = Buffer.byteLength(legalHtml), searchBytes = Buffer.byteLength(searchHtml)
console.log(`[home] SSR 完成：首页 ${Buffer.byteLength(homeHtml)} 字节，四支柱页 ${pillarPages.length} 个，法律中心 ${legalBytes} 字节，搜索页 ${searchBytes} 字节`)