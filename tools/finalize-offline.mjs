#!/usr/bin/env node
// 离线壳：为各站 dist 生成版本化 Service Worker 与 offline.html，并在 HTML 中注入注册脚本。
// 用法：node tools/finalize-offline.mjs   （在八站构建完成后运行；可重复执行）
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const deployRoot = path.resolve(here, '..')
// 本地仓库位于 diuci/_deploy，CI 检出目录本身即站点根；据此兼容两种布局。
const parent = path.dirname(deployRoot)
const desk = fs.existsSync(path.join(parent, '_deploy')) && path.resolve(parent, '_deploy') === deployRoot ? parent : deployRoot
const sites = [
  ['home', deployRoot],
  ['k12', path.join(desk, 'k12-site/site/.vitepress/dist')],
  ['ciju', path.join(desk, 'ciju-site/www')],
  ['jiagu', path.join(desk, 'jiagu-site/app/dist')],
  ['lian', path.join(desk, 'lian-site/dist')],
  ['handle', path.join(desk, 'handle-site/dist')],
  ['zimi', path.join(desk, 'zimi-site/site/.vitepress/dist')],
  ['play', path.join(desk, 'play-site/dist')],
]

function walk(dir, out = [], depth = 0) {
  if (depth > 4) return out
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.') && ent.name !== '.vitepress') continue
    if (['node_modules', 'tools', 'src', 'tests', '_shots', '_reports'].includes(ent.name)) continue
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out, depth + 1)
    else out.push(p)
  }
  return out
}

const stamp = new Date().toISOString().slice(0, 10)
let total = 0
const SITE_NAMES = { home: '丢词夺理', k12: '学语文', ciju: '积累馆', jiagu: '画甲骨', lian: '连词成句', handle: '汉兜', zimi: '猜字谜', play: '游戏乐园' }
const activeSites = process.argv.includes('--home') ? sites.slice(0, 1) : sites
for (const [id, dist] of activeSites) {
  if (!fs.existsSync(dist)) { console.warn(`[offline] 跳过 ${id}：dist 不存在`); continue }
  // 积累馆自带带离线学习包能力的自定义 SW（保留离线路线包缓存），不被通用壳覆盖
  const existingSw = path.join(dist, 'sw.js')
  if (id === 'ciju' && fs.existsSync(existingSw) && fs.readFileSync(existingSw, 'utf8').includes('ciju-offline-pack-')) {
    console.log(`[offline] ciju: 保留站点自定义 SW 与离线提示页（离线学习包 2.0）`)
    continue
  }
  const topHtml = fs.readdirSync(dist).filter((f) => f.endsWith('.html'))
  const htmlPaths = walk(dist).filter((p) => p.endsWith('.html'))
  const manifest = []
  for (const f of topHtml) {
    const b = fs.readFileSync(path.join(dist, f))
    manifest.push(`${f}:${crypto.createHash('sha1').update(b).digest('hex').slice(0, 8)}`)
  }
  const version = `dc-${id}-${stamp}-${crypto.createHash('sha1').update(manifest.join('|')).digest('hex').slice(0, 8)}`

  const sw = `/* 丢词夺理 ${id} Service Worker（自动生成） */
const VERSION = '${version}';
const CORE = ['/', '/offline.html'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(CORE.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('dc-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 数据/索引类文件不走离线缓存，避免跨版本读到旧数据
  if (/\\/(search\\/|data\\/|assets\\/.*\\.json|.*\\.json(?:\\.gz)?$)/.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('/offline.html'))));
    return;
  }
  if (/\\.(?:js|css|svg|png|jpg|jpeg|webp|woff2?|ico)$/.test(url.pathname)) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })));
  }
});
`
  fs.writeFileSync(path.join(dist, 'sw.js'), sw)
  const siteName = SITE_NAMES[id] || '丢词夺理'
  // 统一离线提示页：已缓存可读；未缓存的页面恢复网络后再看（不依赖外部资源）
  fs.writeFileSync(path.join(dist, 'offline.html'), `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>当前离线 · ${siteName}</title><style>body{margin:0;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#f6f1e7;color:#2b2419;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;box-sizing:border-box}main{max-width:520px;background:#fffdf8;border:1px solid #e2d7c4;border-radius:18px;padding:28px 24px;text-align:center}h1{font-size:21px;line-height:1.45;margin:0 0 12px}p{line-height:1.8;color:#6d6253;margin:0 0 14px}a{display:inline-block;margin:4px 6px;padding:8px 18px;border-radius:999px;background:#9e3a2e;color:#fff;text-decoration:none;font-size:14px}</style></head><body><main><h1>当前离线，这个页面还没有保存到本机</h1><p>已缓存可读：之前打开过或主动保存的页面仍可继续阅读；未缓存的页面恢复网络后再看。</p><a href="/">返回${siteName}首页</a></main></body></html>`)

  // 注入注册脚本（仅顶层入口 HTML，幂等）
  let injected = 0
  for (const p of htmlPaths) {
    if (/[\\/](404|offline)\.html$/.test(p)) continue
    let html = fs.readFileSync(p, 'utf8')
    if (html.includes('dc-sw-reg.js') || html.includes('navigator.serviceWorker')) continue
    const tag = `<script src="/dc-sw-reg.js" defer></script>`
    if (html.includes('</body>')) html = html.replace('</body>', `${tag}</body>`)
    else continue
    fs.writeFileSync(p, html)
    injected++
  }
  fs.writeFileSync(path.join(dist, 'dc-sw-reg.js'), `if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }\n`)
  total += injected
  console.log(`[offline] ${id}: ${version} · 注入 ${injected} 页`)
}
console.log(`[offline] 完成，共注入 ${total} 页`)