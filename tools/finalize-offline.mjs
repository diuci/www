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
const activeSites = process.argv.includes('--home') ? sites.slice(0, 1) : sites
for (const [id, dist] of activeSites) {
  if (!fs.existsSync(dist)) { console.warn(`[offline] 跳过 ${id}：dist 不存在`); continue }
  const topHtml = fs.readdirSync(dist).filter((f) => f.endsWith('.html'))
  const htmlPaths = walk(dist).filter((p) => p.endsWith('.html'))
  const manifest = []
  for (const f of topHtml) {
    const b = fs.readFileSync(path.join(dist, f))
    manifest.push(`${f}:${crypto.createHash('sha1').update(b).digest('hex').slice(0, 8)}`)
  }
  const version = `dc-${id}-${stamp}-${crypto.createHash('sha1').update(manifest.join('|')).digest('hex').slice(0, 8)}`
  const offlineSrc = path.join(dist, '404.html')
  if (fs.existsSync(offlineSrc)) fs.copyFileSync(offlineSrc, path.join(dist, 'offline.html'))
  else if (fs.existsSync(path.join(dist, '404/index.html'))) fs.copyFileSync(path.join(dist, '404/index.html'), path.join(dist, 'offline.html'))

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
  fs.writeFileSync(path.join(dist, 'offline.html'), fs.existsSync(path.join(dist, 'offline.html'))
    ? fs.readFileSync(path.join(dist, 'offline.html'), 'utf8')
    : '<!doctype html><meta charset="utf-8"><title>离线了</title><p>当前网络不可用，请恢复后再试。</p>')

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