// 生成主站统一核心壳 404 页。
// 与 diuci-core/tools/write-404.mjs 同一份渲染逻辑，但直接读取 vendor/diuci-core，
// 不依赖本地兄弟仓 ../diuci-core（CI 里不存在该路径，vendor 由 check-core 保证最新）。
// 用法：node tools/write-404.mjs --out=<dir> --site=home [--asset-path=/vendor/diuci-core] [--base=/] [--offline] [--canonical=...]
import fs from 'node:fs'
import path from 'node:path'
import { renderNotFoundPage, getSite } from '../vendor/diuci-core/render/static.mjs'

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const i = a.indexOf('=')
  return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]
}))
if (!args.out) {
  console.error('用法：node tools/write-404.mjs --out=<输出目录> --site=<站点 id> [--asset-path=/vendor/diuci-core] [--base=/] [--offline]')
  process.exit(1)
}
const siteId = args.site || 'home'
const outDir = path.resolve(args.out)
const base = (args.base || '/').replace(/\/?$/, '/')
const prefix = base === '/' ? '' : base.replace(/\/$/, '')
const assetPath = (args['asset-path'] || `${prefix}/vendor/diuci-core`).replace(/\/$/, '')
const offline = args.offline === '1'
const site = getSite(siteId)
const extraLinks = [
  { href: getSite('k12').href, label: '学语文 · 古诗文' },
  { href: getSite('ciju').href, label: '积累馆 · 好词好句' },
  { href: getSite('jiagu').href, label: '画甲骨 · 字源故事' },
  { href: getSite('play').href, label: '游戏乐园' }
]
const stylesheets = [`${assetPath}/styles/tokens.css`, `${assetPath}/styles/chrome.css`, `${assetPath}/styles/ui.css`]
const scripts = [`<script type="module">import { mountChrome } from "${assetPath}/runtime/navigation.mjs"; mountChrome()</script>`]
const html = renderNotFoundPage({
  currentSite: siteId,
  title: offline ? '网络暂时离线' : '这页还没收好',
  description: offline ? '网页没有连上网络。已缓存的页面仍可继续阅读，恢复连接后再试。' : '链接可能写错了，或者内容已经搬家。可以从下面几个入口继续逛，也可以直接搜索。',
  canonical: args.canonical || `${site.href}${base === '/' ? '' : base.slice(1)}404.html`,
  extraLinks,
  stylesheets,
  scripts,
  favicon: `${prefix}/favicon.svg`
})
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, '404.html'), html)
console.log(`[404] ${siteId} → ${path.join(outDir, '404.html')} (${html.length} 字节)`)