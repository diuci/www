import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('主站静态 HTML 包含完整 SEO 和核心内容', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.match(html, /<title>丢词夺理 · 学古诗，找好句，玩中文<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/diuci.com\/"/)
  assert.match(html, /application\/ld\+json/)
  assert.match(html, /313 篇古诗文/)
  assert.match(html, /7,910 条好词好句/)
})

test('主站不包含旧游戏站入口', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.doesNotMatch(html, /https:\/\/(moon|ink)\.diuci\.com\//)
  assert.match(html, /https:\/\/play\.diuci\.com\//)
})

test('主站法律中心是独立静态页并进入 sitemap', () => {
  const legal = fs.readFileSync(path.join(ROOT, 'legal/index.html'), 'utf8')
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8')
  assert.match(legal, /rel="canonical" href="https:\/\/diuci\.com\/legal\/"/)
  assert.match(legal, /版权、来源与免责/)
  assert.match(legal, /隐私与本地数据/)
  assert.match(legal, /rights:unverified/)
  assert.match(sitemap, /<loc>https:\/\/diuci\.com\/legal\/<\/loc>/)
})

test('全站搜索页与八站索引完整', () => {
  const search = fs.readFileSync(path.join(ROOT, 'search/index.html'), 'utf8')
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'search-index.meta.json'), 'utf8'))
  const gz = fs.readFileSync(path.join(ROOT, 'search-index.json.gz'))
  const json = zlib.gunzipSync(gz).toString('utf8')
  const index = JSON.parse(json)
  assert.match(search, /rel="canonical" href="https:\/\/diuci\.com\/search\/"/)
  assert.match(search, /\/assets\/search\.js/)
  assert.ok(meta.count > 9000)
  assert.equal(meta.count, index.count)
  assert.deepEqual(index.sites, ['home', 'k12', 'ciju', 'jiagu', 'lian', 'zimi', 'handle', 'play'])
  assert.equal(crypto.createHash('sha256').update(json).digest('hex'), meta.hash)
  for (const site of index.sites) assert.ok(meta.sites[site] > 0)
})

test('移动底栏为八项且词句使用短标签', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  const tabCount = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  assert.equal(tabCount, 8)
  assert.match(html, />词句<\/span>/)
  assert.match(html, />游戏<\/span>/)
  assert.match(html, />好词好句<\/a>/)
})
