#!/usr/bin/env node
// O-05 构建后增强：为八站补齐静态 OG 图、OG/Twitter/canonical/feed 链接、结构化数据、JSON Feed 与 sitemap lastmod。
// 幂等：可重复执行，只补缺失项，不改各站构建器已生成的字段。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const DEPLOY = path.resolve(here, '..')
// 本地仓库位于 diuci/_deploy，CI 检出目录本身即站点根；据此兼容两种布局。
const parent = path.dirname(DEPLOY)
const ROOT = fs.existsSync(path.join(parent, '_deploy')) && path.resolve(parent, '_deploy') === DEPLOY ? parent : DEPLOY
const TODAY = new Date().toISOString().slice(0, 10)
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const readJSON = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))

const SITES = [
  { id: 'home', dist: DEPLOY, origin: 'https://diuci.com', name: '丢词夺理', sub: '读诗词 · 写汉字 · 说好句 · 玩语文', mark: '丢', img: '/assets/og-cover.png' },
  { id: 'k12', dist: path.join(ROOT, 'k12-site/site/.vitepress/dist'), origin: 'https://k12.diuci.com', name: '学语文', sub: '800 篇古诗文 · 诗人小传 · 词牌格律 · 蒙学文化', mark: '学', img: '/og-cover.png' },
  { id: 'ciju', dist: path.join(ROOT, 'ciju-site/www'), origin: 'https://ciju.diuci.com', name: '积累馆', sub: '公版好词好句 · 歇后语 · 成语典故 · 名言 · 对联', mark: '攒', img: '/og-cover.png' },
  { id: 'jiagu', dist: path.join(ROOT, 'jiagu-site/app/dist'), origin: 'https://jiagu.diuci.com', name: '画甲骨', sub: '261 个甲骨字 · 150 篇字源故事', mark: '甲', img: '/og-cover.png' },
  { id: 'lian', dist: path.join(ROOT, 'lian-site/dist'), origin: 'https://lian.diuci.com', name: '连词成句', sub: '把打乱的汉字连回课文', mark: '连', img: '/og-cover.png' },
  { id: 'handle', dist: path.join(ROOT, 'handle-site/dist'), origin: 'https://handle.diuci.com', name: '汉兜', sub: '四字词 · 五言诗 · 七言诗猜字', mark: '兜', img: '/og.png' },
  { id: 'zimi', dist: path.join(ROOT, 'zimi-site/site/.vitepress/dist'), origin: 'https://zimi.diuci.com', name: '猜字谜', sub: '500 篇字谜 · 100 条灯谜 · 解字台 · 字谜工坊', mark: '谜', img: '/og-cover.png' },
  { id: 'play', dist: path.join(ROOT, 'play-site/dist'), origin: 'https://play.diuci.com', name: '玩语文 · 游戏乐园', sub: '月冕 · 飞花令 · 成语接龙 · 歇后语 · 对联 · 拆字', mark: '玩', img: '/og-cover.png' },
]

function walk(dir, out = [], depth = 0) {
  if (depth > 9 || !fs.existsSync(dir)) return out
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ['node_modules', 'assets', 'vendor', 'data', 'images', 'img', 'src'].includes(ent.name)) continue
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out, depth + 1)
    else out.push(p)
  }
  return out
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function pickMeta(html, regex, fallback = '') {
  const m = html.match(regex)
  return m ? m[1].replace(/&amp;/g, '&').trim() : fallback
}

function jsonLdFor(site, rel, url, title) {
  const base = site.origin
  const segs = rel.replace(/index\.html$/, '').replace(/\.html$/, '').split('/').filter(Boolean)
  const crumbs = [{ '@type': 'ListItem', position: 1, name: '首页', item: base + '/' }]
  let acc = ''
  segs.slice(0, 3).forEach((s, i) => {
    acc += '/' + s
    crumbs.push({ '@type': 'ListItem', position: i + 2, name: decodeURIComponent(s), item: base + acc + '/' })
  })
  const blocks = []
  const isDetail = segs.length >= 1 && !['index', 'poems', 'vol', 'wenhua', 'mengxue', 'poets', 'cipai'].includes(segs[0])
  if (isDetail && crumbs.length > 1) blocks.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs })
  if (site.id === 'play' && segs.length && ['feihua', 'chengyu', 'xiehouyu', 'duilian', 'chaizi', 'lost-moon'].includes(segs[0])) {
    blocks.push({ '@context': 'https://schema.org', '@type': 'Game', name: title, url, inLanguage: 'zh-CN', playMode: 'SinglePlayer', isPartOf: { '@type': 'WebSite', name: '玩语文 · 游戏乐园', url: base + '/' } })
  }
  if (site.id === 'zimi' && segs[0] === 'book' && rel.includes('/riddles/') && segs.length >= 4) {
    blocks.push({ '@context': 'https://schema.org', '@type': 'Quiz', name: title, url, inLanguage: 'zh-CN', educationalLevel: '小学—高中', isPartOf: { '@type': 'WebSite', name: '猜字谜', url: base + '/' } })
  }
  if ((site.id === 'k12' && segs[0] === 'poems' && segs.length >= 3) || (site.id === 'jiagu' && segs[0] === 'stories' && segs.length >= 2)) {
    blocks.push({ '@context': 'https://schema.org', '@type': 'LearningResource', name: title, url, inLanguage: 'zh-CN', learningResourceType: site.id === 'k12' ? '古诗文篇目' : '字源故事', isPartOf: { '@type': 'WebSite', name: site.name, url: base + '/' } })
  }
  if (site.id === 'home' && segs[0] === 'topics' && segs.length >= 2) {
    blocks.push({ '@context': 'https://schema.org', '@type': 'LearningResource', name: title, url, inLanguage: 'zh-CN', learningResourceType: '主题学习包', timeRequired: 'PT15M' })
  }
  return blocks
}

function makeOg(site) {
  const dst = path.join(site.dist, site.img.replace(/^\//, ''))
  const src = path.join(DEPLOY, '_og', site.id + '.png')
  if (site.id === 'home' || site.id === 'handle') return fs.existsSync(dst) ? 'existing' : 'missing'
  if (fs.existsSync(src)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
    return 'branded'
  }
  return fs.existsSync(dst) ? 'existing' : 'missing'
}

function buildFeed(site) {
  const now = new Date().toISOString()
  const items = []
  const add = (id, url, title, content, date = now, tags = []) => items.push({ id, url, title, content_text: content || title, date_published: date, tags })
  try {
    if (site.id === 'k12') {
      const ps = readJSON('chinese-language-k12/data/poems.json').poems.slice(-30).reverse()
      for (const p of ps) add('k12:' + p.id, site.origin + '/poems/' + String(p._path || '').replace(/^poems\//, '').replace(/\.md$/, ''), `${p.title} · ${p.author || '佚名'}`, `${p.dynasty || ''} ${p.author || ''}《${p.title}》`, now, ['古诗文'])
    } else if (site.id === 'ciju') {
      const d = readJSON('chinese-language-k12/data/ciju-public.json')
      for (const p of (d.pieces || []).slice(0, 30)) add('ciju:' + p.id, site.origin + '/', String(p.text || '').slice(0, 80), `${p.text || ''} —— ${p.author || p.work || '佚名'}`, now, p.scenes?.slice(0, 2) || [])
    } else if (site.id === 'jiagu') {
      const d = readJSON('chinese-oracle-bone-script/data/stories.json')
      for (const s of (d.items || []).slice(0, 30)) add('jiagu:' + s.charId, `${site.origin}/stories/${s.charId}/`, s.title, s.story || s.lead || s.title, now, ['字源故事'])
    } else if (site.id === 'zimi') {
      const rs = readJSON('chinese-character-riddle/data/riddles.json').riddles.slice(0, 30)
      for (const r of rs) add('zimi:' + r.id, `${site.origin}/book/riddles/` + String(r.path || '').replace(/^riddles\//, '').replace(/\.md$/, ''), r.title, `${r.title}（${r.type || '字谜'} · 难度 ${r.difficulty || 1}）`, now, ['字谜'])
    } else if (site.id === 'play') {
      const games = [['feihua', '飞花令'], ['chengyu', '成语接龙'], ['xiehouyu', '歇后语配对'], ['duilian', '对联拼配'], ['chaizi', '拆字合体'], ['jieju', '诗词接句'], ['cuozi', '成语找错字'], ['pianpang', '偏旁拼字'], ['lost-moon', '遗失月冕']]
      for (const [id, name] of games) add('play:' + id, `${site.origin}/${id}/`, name, `${name} · 打开就能玩的语文游戏`, now, ['游戏'])
    } else if (site.id === 'home') {
      const topics = JSON.parse(fs.readFileSync(path.join(DEPLOY, 'src/topics.json'), 'utf8'))
      const list = Array.isArray(topics) ? topics : (topics.topics || topics.items || [])
      for (const t of list.slice(0, 30)) add('home:' + t.slug, `${site.origin}/topics/${t.slug}/`, `${t.title}主题学习包`, t.desc || t.title, now, ['主题学习包'])
      if (!list.length) add('home:root', site.origin + '/', '丢词夺理 · 大语文学习乐园', site.sub, now, ['首页'])
    } else {
      add(site.id + ':root', site.origin + '/', site.name, site.sub, now, [])
    }
  } catch (e) {
    add(site.id + ':root', site.origin + '/', site.name, site.sub, now, [])
  }
  return { version: 'https://jsonfeed.org/version/1.1', title: `${site.name} · 丢词夺理`, home_page_url: site.origin + '/', feed_url: `${site.origin}/feed.json`, description: site.sub, language: 'zh-CN', items: items.slice(0, 30) }
}

const ONLY = (() => { const i = process.argv.indexOf('--only'); return i > 0 ? process.argv[i + 1] : '' })()

const report = []
for (const site of SITES) {
  if (ONLY && site.id !== ONLY) continue
  if (!fs.existsSync(site.dist)) { report.push({ id: site.id, skipped: 'dist 不存在' }); continue }
  let ogMode = 'existing'
  try { ogMode = makeOg(site) } catch (e) { ogMode = 'failed: ' + e.message }
  const feed = buildFeed(site)
  fs.writeFileSync(path.join(site.dist, 'feed.json'), JSON.stringify(feed, null, 2) + '\n')
  let pages = 0, patched = 0, ldAdded = 0
  for (const file of walk(site.dist)) {
    if (!file.endsWith('.html')) continue
    const base = path.basename(file)
    if (['404.html', 'offline.html', 'gone.html', '410.html'].includes(base)) continue
    const html = fs.readFileSync(file, 'utf8')
    if (!/<html[\s>]/i.test(html) || !/<head[\s>]/i.test(html)) continue
    pages++
    const rel = path.relative(site.dist, file).split(path.sep).join('/')
    const urlPath = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '')
    const url = site.origin + urlPath
    const title = pickMeta(html, /<title>([\s\S]*?)<\/title>/i, site.name)
    const desc = pickMeta(html, /<meta\s+name="description"\s+content="([^"]*)"/i, site.sub)
    const canonical = pickMeta(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i, url)
    const additions = []
    if (!/<link\s+rel="canonical"/i.test(html)) additions.push(`<link rel="canonical" href="${esc(canonical)}">`)
    if (!/property="og:type"/i.test(html)) additions.push('<meta property="og:type" content="website">')
    if (!/property="og:site_name"/i.test(html)) additions.push(`<meta property="og:site_name" content="${esc(site.name)}">`)
    if (!/property="og:title"/i.test(html)) additions.push(`<meta property="og:title" content="${esc(title)}">`)
    if (!/property="og:description"/i.test(html)) additions.push(`<meta property="og:description" content="${esc(desc)}">`)
    if (!/property="og:url"/i.test(html)) additions.push(`<meta property="og:url" content="${esc(canonical)}">`)
    if (!/property="og:image"/i.test(html)) additions.push(`<meta property="og:image" content="${site.origin}${site.img}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">')
    if (!/name="twitter:card"/i.test(html)) additions.push('<meta name="twitter:card" content="summary_large_image">')
    if (!/name="twitter:title"/i.test(html)) additions.push(`<meta name="twitter:title" content="${esc(title)}">`)
    if (!/name="twitter:description"/i.test(html)) additions.push(`<meta name="twitter:description" content="${esc(desc)}">`)
    if (!/name="twitter:image"/i.test(html)) additions.push(`<meta name="twitter:image" content="${site.origin}${site.img}">`)
    if (!/application\/feed\+json/i.test(html)) additions.push(`<link rel="alternate" type="application/feed+json" title="${esc(site.name)} Feed" href="${site.origin}/feed.json">`)
    const blocks = jsonLdFor(site, rel, url, title)
    const lds = blocks.map(b => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, '\\u003c')}</script>`)
    if (!/application\/ld\+json/i.test(html) && lds.length) {
      additions.push(...lds); ldAdded += lds.length
    } else if (lds.length && !/@type"\s*:\s*"(BreadcrumbList|Game|Quiz|LearningResource)"/.test(html)) {
      additions.push(...lds.filter(x => !html.includes(JSON.parse(x.match(/>([\s\S]*?)<\/script>/)[1])['@type'])))
      ldAdded += lds.length
    }
    if (additions.length) {
      if (!/charset=/i.test(html)) additions.unshift('<meta charset="utf-8">')
      if (!/name="viewport"/i.test(html)) additions.unshift('<meta name="viewport" content="width=device-width, initial-scale=1">')
      let next = html.replace(/<\/head>/i, additions.join('\n') + '\n</head>')
      if (!/<html[^>]*\blang=/i.test(next)) next = next.replace(/<html\b/i, '<html lang="zh-CN"')
      fs.writeFileSync(file, next)
      patched++
    }
  }
  // sitemap：补齐遗漏的静态页（含详情页），再为每条 URL 补 lastmod
  let lastmodAdded = 0, locAdded = 0
  const smPath = path.join(site.dist, 'sitemap.xml')
  if (fs.existsSync(smPath)) {
    let sm = fs.readFileSync(smPath, 'utf8')
    const existing = new Set([...sm.matchAll(/<loc>([\s\S]*?)<\/loc>/g)].map(m => m[1].trim().replace(/&amp;/g, '&')))
    const extra = []
    // 合并子目录 sitemap（如 zimi 的 /book/sitemap.xml），让根 sitemap 覆盖全站
    for (const f of walk(site.dist)) {
      if (path.basename(f) !== 'sitemap.xml' || f === smPath) continue
      const sub = fs.readFileSync(f, 'utf8')
      for (const m of sub.matchAll(/<loc>([\s\S]*?)<\/loc>/g)) {
        const loc = m[1].trim().replace(/&amp;/g, '&')
        if (!existing.has(loc)) {
          existing.add(loc)
          extra.push(`  <url>\n    <loc>${loc.replace(/&/g, '&amp;')}</loc>\n    <lastmod>${TODAY}</lastmod>\n  </url>`)
          locAdded++
        }
      }
    }
    for (const file of walk(site.dist)) {
      if (!file.endsWith('.html')) continue
      const base = path.basename(file)
      if (['404.html', 'offline.html', 'gone.html', '410.html'].includes(base)) continue
      const rel = path.relative(site.dist, file).split(path.sep).join('/')
      if (!(rel === 'index.html' || rel.endsWith('/index.html'))) continue
      const urlPath = '/' + rel.replace(/index\.html$/, '')
      const loc = (site.origin + urlPath).replace(/\/+$/, '/').replace('https://', 'https://')
      const encoded = encodeURI(loc)
      if (!existing.has(encoded) && !existing.has(loc)) {
        existing.add(encoded)
        extra.push(`  <url>\n    <loc>${encoded.replace(/&/g, '&amp;')}</loc>\n    <lastmod>${TODAY}</lastmod>\n  </url>`)
        locAdded++
      }
    }
    if (extra.length) sm = sm.replace(/<\/urlset>/, extra.join('\n') + '\n</urlset>')
    sm = sm.replace(/<url>([\s\S]*?)<\/url>/g, (m, inner) => {
      if (/<lastmod>/.test(inner)) return m
      lastmodAdded++
      return `<url>${inner.replace(/<\/loc>/, `</loc>\n    <lastmod>${TODAY}</lastmod>`)}</url>`
    })
    fs.writeFileSync(smPath, sm)
  }
  report.push({ id: site.id, pages, patched, ldAdded, locAdded, lastmodAdded, ogMode, feedItems: feed.items.length })
  console.log(`[postbuild-seo] ${site.id}: ${pages} 页，补 ${patched} 页；JSON-LD +${ldAdded}；sitemap +${locAdded} loc / +${lastmodAdded} lastmod；OG ${ogMode}；feed ${feed.items.length}`)
}
fs.mkdirSync(path.join(DEPLOY, '_reports'), { recursive: true })
fs.writeFileSync(path.join(DEPLOY, '_reports/seo-enrich.json'), JSON.stringify({ generatedAt: new Date().toISOString(), report }, null, 2) + '\n')