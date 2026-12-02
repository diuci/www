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
const required = [
  '<title>丢词夺理 · 学古诗，找好句，玩中文</title>',
  'rel="canonical" href="https://diuci.com/"',
  'property="og:title"',
  'name="twitter:card"',
  'application/ld+json',
  '313 篇古诗文',
  '7,910 条好词好句',
  'https://ciju.diuci.com/',
  'https://play.diuci.com/',
  'class="dc-tabbar"',
  '>词句</span>'
]
for (const needle of required) if (!html.includes(needle)) problems.push(`index.html 缺少 ${needle}`)
for (const forbidden of ['https://moon.diuci.com/', 'https://ink.diuci.com/', '253 篇', '110</span>', '71</span>', '72</span>']) if (html.includes(forbidden)) problems.push(`index.html 仍包含旧内容 ${forbidden}`)
const tabCount = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
if (tabCount !== 8) problems.push('移动底栏不是八项')
if (!robots.includes('Sitemap: https://diuci.com/sitemap.xml')) problems.push('robots.txt 缺少 sitemap')
if (!sitemap.includes('<loc>https://diuci.com/</loc>')) problems.push('sitemap.xml 缺少主站 URL')
for (const needle of ['rel="canonical" href="https://diuci.com/legal/"', '版权、来源与免责', '隐私与本地数据', 'rights:unverified', 'https://diuci.com/legal/']) if (!legal.includes(needle)) problems.push(`法律中心缺少 ${needle}`)
if (!sitemap.includes('<loc>https://diuci.com/legal/</loc>')) problems.push('sitemap.xml 缺少法律中心 URL')
for (const needle of ['rel="canonical" href="https://diuci.com/search/"', '全站搜一搜', '/assets/search.js', 'data-site="all"']) if (!search.includes(needle)) problems.push(`搜索页缺少 ${needle}`)
if (!sitemap.includes('<loc>https://diuci.com/search/</loc>')) problems.push('sitemap.xml 缺少搜索页 URL')
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('[home] SEO 与八站导航契约通过')
