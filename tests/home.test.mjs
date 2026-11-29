import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('主站静态 HTML 包含完整 SEO 和核心内容', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.match(html, /<title>丢词夺理 · 学古诗，找好句，玩中文<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/diuci.com\/"/)
  assert.match(html, /application\/ld\+json/)
  assert.match(html, /313 篇古诗文/)
  assert.match(html, /11,340 条好词好句/)
})

test('主站不包含旧游戏站入口', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  assert.doesNotMatch(html, /https:\/\/(moon|ink)\.diuci\.com\//)
  assert.match(html, /https:\/\/play\.diuci\.com\//)
})

test('移动底栏为八项且词句使用短标签', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  const tabCount = [...html.matchAll(/class="([^"]*)"/g)].filter(match => match[1].split(/\s+/).includes('dc-tab')).length
  assert.equal(tabCount, 8)
  assert.match(html, />词句<\/span>/)
  assert.match(html, />游戏<\/span>/)
  assert.match(html, />好词好句<\/a>/)
})
