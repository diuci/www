import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import { renderMeta, renderRobots, renderSitemap } from '../vendor/diuci-core/render/seo.mjs'
import { THEME_BOOTSTRAP } from '../vendor/diuci-core/runtime/theme.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ORIGIN = 'https://diuci.com'
const title = '丢词夺理 · 学古诗，找好句，玩中文'
const description = '313 篇小学到高中古诗文，7,910 条按场景、心情、地点和作者整理的好词好句，以及画甲骨、连词、猜谜、汉兜等中文学习与游戏站点。'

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
const appHtml = await render()
const template = fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8')
const jsonLd = [
  { '@context': 'https://schema.org', '@type': 'WebSite', name: '丢词夺理', url: ORIGIN + '/', inLanguage: 'zh-CN', description },
  { '@context': 'https://schema.org', '@type': 'ItemList', name: '丢词夺理站点', itemListElement: [
    { '@type': 'ListItem', position: 1, name: '学古诗', url: 'https://k12.diuci.com/' },
    { '@type': 'ListItem', position: 2, name: '好词好句', url: 'https://ciju.diuci.com/' },
    { '@type': 'ListItem', position: 3, name: '画甲骨', url: 'https://jiagu.diuci.com/' },
    { '@type': 'ListItem', position: 4, name: '连词成句', url: 'https://lian.diuci.com/' },
    { '@type': 'ListItem', position: 5, name: '猜谜', url: 'https://zimi.diuci.com/' },
    { '@type': 'ListItem', position: 6, name: '汉兜', url: 'https://handle.diuci.com/' },
    { '@type': 'ListItem', position: 7, name: '游戏乐园', url: 'https://play.diuci.com/' }
  ] }
]
const meta = renderMeta({ title, description, canonical: ORIGIN + '/', image: ORIGIN + '/assets/og-cover.png', imageAlt: '丢词夺理：学古诗，找好句，玩中文', jsonLd })
const html = template
  .replace('<!--DIUCI_META-->', meta)
  .replace('/*DIUCI_THEME_BOOTSTRAP*/', THEME_BOOTSTRAP)
  .replace('<!--DIUCI_SSR-->', appHtml)
  .replace('/*DIUCI_REVEAL*/', fs.readFileSync(path.join(ROOT, 'src', 'reveal.js'), 'utf8'))

fs.writeFileSync(path.join(ROOT, 'index.html'), html)
const legalHtml = await render(true)
const legalDescription = '丢词夺理全站统一的版权、内容来源、许可、隐私与免责说明。'
const legalMeta = renderMeta({ title: '版权、来源与免责', description: legalDescription, canonical: ORIGIN + '/legal/', image: ORIGIN + '/assets/og-cover.png', jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: '版权、来源与免责', url: ORIGIN + '/legal/', inLanguage: 'zh-CN', description: legalDescription }] })
const legalPage = template
  .replace('<!--DIUCI_META-->', legalMeta)
  .replace('/*DIUCI_THEME_BOOTSTRAP*/', THEME_BOOTSTRAP)
  .replace('<!--DIUCI_SSR-->', legalHtml)
  .replace('/*DIUCI_REVEAL*/', fs.readFileSync(path.join(ROOT, 'src', 'reveal.js'), 'utf8'))
fs.mkdirSync(path.join(ROOT, 'legal'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'legal', 'index.html'), legalPage)
const searchHtml = await render(false, true)
const searchDescription = '一次搜索丢词夺理主站和八个分站的古诗文、好词好句、字谜、课文、甲骨字形与游戏内容。'
const searchMeta = renderMeta({ title: '全站搜索', description: searchDescription, canonical: ORIGIN + '/search/', image: ORIGIN + '/assets/og-cover.png', jsonLd: [{ '@context': 'https://schema.org', '@type': 'SearchResultsPage', name: '全站搜索', url: ORIGIN + '/search/', inLanguage: 'zh-CN', description: searchDescription }] })
const searchPage = template
  .replace('<!--DIUCI_META-->', searchMeta)
  .replace('/*DIUCI_THEME_BOOTSTRAP*/', THEME_BOOTSTRAP)
  .replace('<!--DIUCI_SSR-->', searchHtml)
  .replace('/*DIUCI_REVEAL*/', fs.readFileSync(path.join(ROOT, 'src', 'reveal.js'), 'utf8'))
  .replace('</body>', '<script type="module" src="/assets/search.js"></script></body>')
fs.mkdirSync(path.join(ROOT, 'search'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'search', 'index.html'), searchPage)
fs.writeFileSync(path.join(ROOT, 'robots.txt'), renderRobots({ origin: ORIGIN }))
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), renderSitemap([{ loc: ORIGIN + '/' }, { loc: ORIGIN + '/legal/' }, { loc: ORIGIN + '/search/' }]))
console.log(`[home] SSR 完成：首页 ${Buffer.byteLength(html)} 字节，法律中心 ${Buffer.byteLength(legalPage)} 字节，搜索页 ${Buffer.byteLength(searchPage)} 字节`)
