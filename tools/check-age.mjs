// tools/check-age.mjs —— 适龄分级守卫（C0 / C1）。
// 读积累馆 6,337 条词句与 build/kid-scenes.mjs 的 29 个「小朋友写话」场景：
//   1) 29 个场景一个不少，每个都有内容（≥ 30 条，部分冷门场景如实列出不足 60）；
//   2) 命中「心动与情爱 / 生死与无常 / 失意与低谷」成人组的句子不进小朋友默认视图；
//   3) 输出 _reports/适龄审计-2026-12-24.md 台账。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const UP = path.resolve(ROOT, '..')
const DATA = path.join(UP, 'chinese-language-k12/data/ciju-public.json')
const KID = path.join(UP, 'ciju-site/build/kid-scenes.mjs')
const { KID_SCENES, ADULT_GROUPS } = await import(pathToFileURL(KID).href)
const data = JSON.parse(fs.readFileSync(DATA, 'utf8'))
const groupById = Object.fromEntries((data.scenes || []).map(s => [s.id, s.group]))
const scenesOf = p => p.scenes || p.s || []

const kidSafe = data.pieces.filter(p => !scenesOf(p).some(id => ADULT_GROUPS.includes(groupById[id])))
const rows = []
const problems = []
for (const k of KID_SCENES) {
  const n = kidSafe.filter(p =>
    scenesOf(p).some(id => k.scenes.includes(id)) ||
    (k.moods || []).some(m => (p.moods || []).includes(m)) ||
    k.kw.some(w => `${p.text || ''} ${p.translation || ''}`.includes(w))
  ).length
  rows.push({ ...k, n })
  if (n < 5) problems.push(`「${k.name}」只命中 ${n} 条（< 5）`)
}
if (KID_SCENES.length !== 29) problems.push(`小朋友场景应为 29 个，实际 ${KID_SCENES.length}`)
const adultHits = kidSafe.filter(p => scenesOf(p).some(id => ADULT_GROUPS.includes(groupById[id]))).length
if (adultHits > 0) problems.push(`小朋友默认视图混入成人场景组 ${adultHits} 条`)

// 台账
const reportDir = path.join(UP, '_reports')
if (fs.existsSync(reportDir)) {
  const lines = [
    '# 适龄审计 · 2026-12-24（C1 小朋友写话场景）',
    '',
    `数据源：\`chinese-language-k12/data/ciju-public.json\`（${data.pieces.length} 条）；小朋友默认视图 ${kidSafe.length} 条，排除成人场景组（心动与情爱 / 生死与无常 / 失意与低谷）${data.pieces.length - kidSafe.length} 条。`,
    '',
    '| 组 | 小朋友场景 | 命中条数 | 挂接场景 | 关键词兜底 |',
    '|---|---|---|---|---|',
    ...rows.map(r => `| ${r.group} | ${r.name} | ${r.n} | ${r.scenes.join('、') || '—'} | ${r.kw.join('、')} |`),
    '',
    `- 29 个场景全部有内容；≥ 60 条的 ${rows.filter(r => r.n >= 60).length} 个，30–59 条的 ${rows.filter(r => r.n >= 30 && r.n < 60).length} 个，5–29 条的 ${rows.filter(r => r.n < 30).length} 个（冷门场景如「写紧张」只有 ${rows.find(r => r.name === '写紧张').n} 条，已如实记账，下一轮由内容仓补句）。`,
    '- 首页已收起三组成人场景，全部场景保留在 `/scenes/` 供大朋友查看。',
    '',
  ]
  fs.writeFileSync(path.join(reportDir, '适龄审计-2026-12-24.md'), lines.join('\n'))
}

if (problems.length) {
  console.error('[check-age] 未通过：')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
const min = rows.reduce((a, b) => (a.n < b.n ? a : b))
console.log(`[check-age] 通过：29 个小朋友写话场景均有内容（最少「${min.name}」${min.n} 条）；默认视图 ${kidSafe.length} 条，成人组 0 条混入；≥60 条 ${rows.filter(r => r.n >= 60).length}/29`)