import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WORK = path.resolve(ROOT, '..')
const topics = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'topics.json'), 'utf8'))
const gushi = JSON.parse(fs.readFileSync(path.join(WORK, 'chinese-language-k12', 'data', 'gushi.json'), 'utf8'))
const mapFile = path.join(WORK, 'chinese-language-k12', 'data', 'topic-trails.json')
const mapping = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : { edges: [] }
const BARE = /^https:\/\/(k12|ciju|zimi|jiagu|play|lian|handle)\.diuci\.com\/?$/
const problems = []
let steps = 0, choices = 0, quizzes = 0
const trailById = new Map((gushi.trails || []).map(t => [t.id, t]))
const topicBySlug = new Map(topics.map(t => [t.slug, t]))
for (const t of topics) {
  if (!Array.isArray(t.steps) || t.steps.length !== 6) problems.push(`${t.slug}: 步骤数不是 6`)
  for (const s of t.steps) {
    steps++
    if (!s.href || !/^https:\/\//.test(s.href)) problems.push(`${t.slug} / ${s.title}: 链接缺失或非绝对地址`)
    if (BARE.test(s.href)) problems.push(`${t.slug} / ${s.title}: 仍指向分站裸首页`)
  }
  if (!Array.isArray(t.quiz) || t.quiz.length < 3) problems.push(`${t.slug}: 自测题不足 3 道`)
  for (const [i, q] of (t.quiz || []).entries()) {
    quizzes++
    if (q.options) {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) problems.push(`${t.slug} 第 ${i + 1} 题: 选项数必须为 2–4`)
      else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) problems.push(`${t.slug} 第 ${i + 1} 题: answer 越界`)
      else if (new Set(q.options).size !== q.options.length) problems.push(`${t.slug} 第 ${i + 1} 题: 选项重复`)
      else choices++
    }
  }
  if (!Array.isArray(t.trails)) { problems.push(`${t.slug}: 缺少 trails 字段`); continue }
  if (t.trails.length > 2) problems.push(`${t.slug}: 互挂路线超过 2 条`)
  for (const tr of t.trails) {
    if (!trailById.has(tr.id)) problems.push(`${t.slug}: 互挂路线 ${tr.id} 不存在`)
    if (!tr.reason || tr.reason.length < 8) problems.push(`${t.slug} / ${tr.id}: 缺少具体互挂理由`)
    if (tr.title && trailById.get(tr.id) && tr.title !== trailById.get(tr.id).title) problems.push(`${t.slug} / ${tr.id}: 路线标题与 gushi.json 不一致`)
  }
}
// 与内容仓的 canonical 映射逐边一致（防止两边漂移）
const expect = new Map()
for (const e of mapping.edges || []) {
  if (!topicBySlug.has(e.topic)) problems.push(`topic-trails.json: 未知主题 ${e.topic}`)
  if (!trailById.has(e.trail)) problems.push(`topic-trails.json: 未知路线 ${e.trail}`)
  if (!e.reason || e.reason.length < 8) problems.push(`topic-trails.json: ${e.topic}→${e.trail} 缺少理由`)
  if (!expect.has(e.topic)) expect.set(e.topic, [])
  expect.get(e.topic).push(e.trail)
}
for (const [slug, ids] of expect) if (ids.length > 2) problems.push(`topic-trails.json: ${slug} 超过 2 条路线`)
for (const t of topics) {
  const got = (t.trails || []).map(x => x.id).sort().join(',')
  const want = (expect.get(t.slug) || []).sort().join(',')
  if (got !== want) problems.push(`${t.slug}: topics.json 互挂路线与 topic-trails.json 不一致（本地 ${got || '无'}，清单 ${want || '无'}）`)
}
// 图片资产：每主题一张本地 CC0 图片，必须同时有文件、图注与授权台账条目
// 台账随主站仓提交（本地项目根也保留同一份），保证 CI 检出单仓即可校验
const ledgerFile = [path.join(ROOT, 'image-ledger.json'), path.join(WORK, 'image-ledger.json')].find(f => fs.existsSync(f))
const ledger = ledgerFile ? JSON.parse(fs.readFileSync(ledgerFile, 'utf8')) : { items: [] }
const ledgerByFile = new Map((ledger.items || []).map(x => [x.file, x]))
for (const t of topics) {
  const im = t.image
  if (!im || !im.src || !im.alt || !im.caption || !im.credit) { problems.push(`${t.slug}: 缺少主题图片或图片说明`); continue }
  if (!/^\/assets\/img\/topics\/[a-z0-9-]+\.jpg$/.test(im.src)) { problems.push(`${t.slug}: 图片路径应为本站 /assets/img/topics/*.jpg`); continue }
  const local = path.join(ROOT, 'src', 'img', 'topics', path.basename(im.src))
  if (!fs.existsSync(local)) problems.push(`${t.slug}: 图片文件不存在 ${path.basename(im.src)}`)
  const rec = ledgerByFile.get(im.src)
  if (!rec) problems.push(`${t.slug}: 图片未登记在 image-ledger.json`)
  else if (!/CC0/i.test(rec.license || '') || rec.localPath !== `_deploy/src/img/topics/${path.basename(im.src)}`) problems.push(`${t.slug}: 授权台账条目需为 CC0 且 localPath 对应`)
}
if (problems.length) {
  console.error('[topics] 检查失败：\n' + problems.join('\n'))
  process.exit(1)
}
const linkedTopics = topics.filter(t => t.trails.length).length
const linkedTrails = new Set(topics.flatMap(t => t.trails.map(x => x.id))).size
console.log(`[topics] 检查通过：${topics.length} 个主题 / ${steps} 个步骤，裸首页链接 0；自测 ${quizzes} 题（选择题 ${choices} 题）；主题↔路线互挂 ${linkedTopics} 个主题 / ${linkedTrails} 条路线 / ${mapping.edges.length} 条边，每条带理由且 ≤2 条/主题`)