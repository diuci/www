#!/usr/bin/env node
// 全站终审（O-08 扩展版）：覆盖全部静态 HTML（含详情页），检查
// title / description / canonical / OG / Twitter / JSON-LD / 可见 h1 / img alt / 交互元素可访问名称
// + 离线壳 + feed.json + sitemap（非空、去重、含 lastmod、覆盖全部静态页）。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const desk = path.resolve(here, '../..')
const sites = [
  ['home', path.join(desk, '_deploy'), 'https://diuci.com', 'assets/og-cover.png'],
  ['k12', path.join(desk, 'k12-site/site/.vitepress/dist'), 'https://k12.diuci.com', 'og-cover.png'],
  ['ciju', path.join(desk, 'ciju-site/www'), 'https://ciju.diuci.com', 'og-cover.png'],
  ['jiagu', path.join(desk, 'jiagu-site/app/dist'), 'https://jiagu.diuci.com', 'og-cover.png'],
  ['lian', path.join(desk, 'lian-site/dist'), 'https://lian.diuci.com', 'og-cover.png'],
  ['handle', path.join(desk, 'handle-site/dist'), 'https://handle.diuci.com', 'og.png'],
  ['zimi', path.join(desk, 'zimi-site/site/.vitepress/dist'), 'https://zimi.diuci.com', 'og-cover.png'],
  ['play', path.join(desk, 'play-site/dist'), 'https://play.diuci.com', 'og-cover.png'],
]
const skipDirs = new Set(['assets', 'node_modules', 'tools', 'src', 'tests', '_shots', '_reports', 'search', 'data', 'games', '.vitepress'])
function walk(dir, out = [], depth = 0) {
  if (depth > 12) return out
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || skipDirs.has(ent.name)) continue
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out, depth + 1)
    else if (ent.name.endsWith('.html') && !['404.html', 'offline.html', 'gone.html', '410.html'].includes(ent.name)) out.push(p)
  }
  return out
}
const norm = s => s.replace(/\s+/g, ' ').trim()
const problems = []
const summary = []
let totalPages = 0
for (const [id, dist, origin, ogPath] of sites) {
  if (!fs.existsSync(dist)) { problems.push(`${id}: dist 不存在`); continue }
  const files = walk(dist)
  const missing = { title: 0, description: 0, canonical: 0, og: 0, twitter: 0, jsonld: 0, h1: 0, alt: 0, aria: 0, badJsonLd: 0 }
  let checked = 0
  for (const f of files) {
    const html = fs.readFileSync(f, 'utf8')
    const rel = path.relative(dist, f).split(path.sep).join('/')
    const add = (key, detail) => { missing[key]++; if (missing[key] <= 3) problems.push(`${id}/${rel}: ${detail}`) }
    if (!/<title>\s*\S[\s\S]*?<\/title>/i.test(html)) add('title', '缺 title')
    if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) add('description', '缺 description')
    if (!/<link\s+rel="canonical"\s+href="https?:\/\/[^"]+"/i.test(html)) add('canonical', '缺 canonical')
    for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
      if (!new RegExp(`property="${p}"\\s+content="[^"]+"`, 'i').test(html)) { add('og', `缺 ${p}`); break }
    }
    if (!/<meta\s+name="twitter:card"\s+content="[^"]+"/i.test(html) || !/<meta\s+name="twitter:image"\s+content="[^"]+"/i.test(html)) add('twitter', '缺 twitter:card/image')
    const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]
    if (!ldMatches.length) add('jsonld', '缺 JSON-LD')
    for (const m of ldMatches) { try { JSON.parse(m[1]) } catch { add('badJsonLd', 'JSON-LD 解析失败') ; break } }
    const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
    if (!/<h1[\s>]/i.test(body)) add('h1', '缺可见 h1')
    for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
      if (!/\balt\s*=\s*"/i.test(m[0])) { add('alt', 'img 缺 alt'); break }
    }
    // 交互元素可访问名称：空文本的 button/a 必须有 aria-label / aria-labelledby / title，或内部带 alt 的 img
    for (const m of body.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
      const [, tag, attrs, inner] = m
      if (/\b(aria-label|aria-labelledby|title)\s*=/i.test(attrs)) continue
      if (tag.toLowerCase() === 'a' && /\bhref\s*=\s*"#/i.test(attrs) && !norm(inner.replace(/<[^>]+>/g, ''))) continue
      const text = norm(inner.replace(/<[^>]+>/g, ''))
      const hasAlt = /<img\b[^>]*\balt\s*=\s*"[^"]+"/i.test(inner)
      const hiddenLabel = /class="[^"]*dc-sr-only[^"]*"/i.test(inner)
      if (!text && !hasAlt && !hiddenLabel) { add('aria', `${tag} 缺可访问名称`); break }
    }
    checked++; totalPages++
  }
  for (const asset of ['404.html', 'sw.js', 'dc-sw-reg.js', 'offline.html', 'feed.json', 'robots.txt']) {
    if (!fs.existsSync(path.join(dist, asset))) problems.push(`${id}: 缺 ${asset}`)
  }
  if (!fs.existsSync(path.join(dist, ogPath))) problems.push(`${id}: 缺 OG 图 ${ogPath}`)
  const smPath = path.join(dist, 'sitemap.xml')
  let sitemapLocs = 0, sitemapNoLastmod = 0, sitemapDup = 0, sitemapMissing = 0
  if (!fs.existsSync(smPath)) problems.push(`${id}: 缺 sitemap.xml`)
  else {
    const sm = fs.readFileSync(smPath, 'utf8')
    const locs = [...sm.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map(m => m[1].trim().replace(/&amp;/g, '&'))
    const seen = new Set()
    for (const l of locs) { if (seen.has(l)) sitemapDup++; seen.add(l) }
    sitemapLocs = locs.length
    sitemapNoLastmod = (sm.match(/<url>/g) || []).length - (sm.match(/<lastmod>/g) || []).length
    if (!locs.length) problems.push(`${id}: sitemap 为空`)
    if (sitemapNoLastmod > 0) problems.push(`${id}: sitemap 有 ${sitemapNoLastmod} 条缺 lastmod`)
    if (sitemapDup > 0) problems.push(`${id}: sitemap 有 ${sitemapDup} 条重复`)
    for (const l of locs) if (!l.startsWith(origin + '/')) { problems.push(`${id}: sitemap 域名不符 ${l.slice(0, 80)}`); break }
    for (const f of files) {
      const rel = path.relative(dist, f).split(path.sep).join('/')
      const urlPath = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '')
      const loc = encodeURI(origin + urlPath)
      if (!seen.has(loc) && !seen.has(loc.replace(/\/$/, ''))) { sitemapMissing++; if (sitemapMissing <= 2) problems.push(`${id}: sitemap 漏页 ${rel}`) }
    }
  }
  const missTotal = Object.values(missing).reduce((a, b) => a + b, 0)
  summary.push({ id, checked, missing, sitemapLocs, sitemapNoLastmod, sitemapDup, sitemapMissing })
  console.log(`[final-audit] ${id}: ${checked} 页 · 元信息缺项 ${missTotal} · sitemap ${sitemapLocs} 条（缺 lastmod ${sitemapNoLastmod} / 漏页 ${sitemapMissing}）`)
  if (missTotal) console.log(`  ${JSON.stringify(missing)}`)
}
const outDir = path.join(desk, '_deploy', '_reports')
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, 'final-audit.json'), JSON.stringify({ generatedAt: new Date().toISOString(), totalPages, summary, problems }, null, 2) + '\n')
if (problems.length) {
  console.error(`[final-audit] 失败 ${problems.length} 项（展示前 40 项）：\n` + problems.slice(0, 40).join('\n'))
  process.exit(1)
}
console.log(`[final-audit] 通过：八站 ${totalPages} 页元信息 / 可访问性基础 / 离线壳 / feed / sitemap 齐全`)