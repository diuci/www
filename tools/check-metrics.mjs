#!/usr/bin/env node
// C-05 指标守卫：metrics.json 必须与真源一致；README/HANDOFF/PROJECT_SUMMARY 的当前口径区块必须与 metrics.json 生成结果逐字一致。
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, DEPLOY, collectMetrics, renderMetricsBlock, docsUsingMetrics } from './metrics-lib.mjs'

const errors = []
const metricsFile = [path.join(ROOT, 'metrics.json'), path.join(DEPLOY, 'metrics.json')].find(f => fs.existsSync(f))
let stored = null
if (!metricsFile) {
  errors.push('metrics.json: 文件不存在，请先运行 npm run metrics')
} else {
  try { stored = JSON.parse(fs.readFileSync(metricsFile, 'utf8')) } catch (e) { errors.push(`metrics.json: JSON 无法解析（${e.message}）`) }
}
const live = collectMetrics(ROOT)
if (stored) {
  const walk = (a, b, prefix) => {
    if (a && typeof a === 'object' && !Array.isArray(a)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b || {})])
      for (const k of keys) walk(a[k], b ? b[k] : undefined, prefix ? `${prefix}.${k}` : k)
      return
    }
    if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`metrics.json: 字段 ${prefix} 与真源不一致（文件中 ${JSON.stringify(a)}，实际 ${JSON.stringify(b)}）`)
  }
  walk(stored.counts, live.counts, 'counts')
  if (stored.schemaVersion !== live.schemaVersion) errors.push(`metrics.json: 字段 schemaVersion 不一致（${stored.schemaVersion} ≠ ${live.schemaVersion}）`)
}
const expected = renderMetricsBlock(live)
for (const doc of docsUsingMetrics(ROOT)) {
  const text = fs.readFileSync(doc.file, 'utf8')
  const m = text.match(/<!-- METRICS:START -->[\s\S]*?<!-- METRICS:END -->/)
  if (!m) { errors.push(`${doc.name}: 缺少 METRICS 区块（应包含 metrics.json 生成的当前口径）`); continue }
  if (m[0] !== expected) errors.push(`${doc.name}: METRICS 区块与 metrics.json 不一致（字段 counts.*，请运行 npm run metrics）`)
}
if (errors.length) {
  console.error('[metrics] 校验失败：')
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}
const c = live.counts
console.log(`[metrics] 校验通过：metrics.json 与 3 份文档一致；核心口径 诗文 ${c.poems} / 好句 ${c.ciju.public} / 故事 ${c.gushi.stories} / 字 ${c.jiagu.chars} / 搜索 ${c.search.index}`)