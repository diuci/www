// tools/check-copy.mjs —— 全站门面「去学习助手化」话语守卫（A3 / C4）。
// 扫描八站首页与主站四个一级入口的构建产物：禁用教辅 / 学习助手口吻的词，并确认都挂上了「中文游乐园」。
// 不扫正文内容页（诗文原文与考点数据不改）；兄弟站产物不存在时跳过并注明，本地全量构建后必须全部命中。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const UP = path.resolve(ROOT, '..')

const PAGES = [
  { site: '主站', rel: '_deploy/index.html' },
  { site: '主站', rel: '_deploy/me/index.html' },
  { site: '主站', rel: '_deploy/explore/index.html' },
  { site: '主站', rel: '_deploy/topics/index.html' },
  { site: '主站', rel: '_deploy/xue/index.html' },
  { site: '学语文', rel: 'k12-site/site/.vitepress/dist/index.html' },
  { site: '积累馆', rel: 'ciju-site/www/index.html' },
  { site: '画甲骨', rel: 'jiagu-site/app/dist/index.html' },
  { site: '连词成句', rel: 'lian-site/dist/index.html' },
  { site: '汉兜', rel: 'handle-site/dist/index.html' },
  { site: '游戏乐园', rel: 'play-site/dist/index.html' },
  { site: '猜字谜', rel: 'zimi-site/index.html' },
  { site: '猜字谜', rel: 'zimi-site/game/index.html' },
]

const FORBIDDEN = [
  '大语文学习乐园', '我的学习档案', '今日三步', '开始今天的三步',
  '自由练习', '每日题', '每日一题', '反复练习', '浏览与练习', '必背课文',
  '学习任务', '复习队列', '学习单',
]

const SCAN_RAW = ['.zs']
function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const problems = []
let scanned = 0
const skipped = []
for (const { site, rel } of PAGES) {
  const file = path.join(UP, rel)
  if (!fs.existsSync(file)) { skipped.push(rel); continue }
  scanned++
  const html = fs.readFileSync(file, 'utf8')
  const text = visibleText(html)
  for (const word of FORBIDDEN) {
    if (text.includes(word)) {
      const at = text.indexOf(word)
      problems.push(`${site} ${rel} 出现禁用词「${word}」：…${text.slice(Math.max(0, at - 22), at + word.length + 22)}…`)
    }
  }
  if (!text.includes('中文游乐园')) problems.push(`${site} ${rel} 没有「中文游乐园」副品牌`)
}
if (scanned < 10) problems.push(`只扫到 ${scanned} 个页面，少于 10 个：请先构建八站再跑 check-copy`)

if (problems.length) {
  console.error('[check-copy] 未通过：')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
console.log(`[check-copy] 通过：${scanned} 个门面页 0 禁用词，全部带「中文游乐园」` + (skipped.length ? `（跳过未构建：${skipped.length}）` : ''))