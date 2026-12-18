#!/usr/bin/env node
// C-05 指标单源：从真源/构建快照生成 metrics.json，并同步 README/HANDOFF/PROJECT_SUMMARY 的当前口径区块。
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, DEPLOY, collectMetrics, renderMetricsBlock, upsertMetricsBlock, docsUsingMetrics } from './metrics-lib.mjs'

const metrics = collectMetrics(ROOT)
const file = path.join(ROOT, 'metrics.json')
const body = JSON.stringify(metrics, null, 2) + '\n'
fs.writeFileSync(file, body)
// CI 单仓检出时只校验部署仓内的快照；本地更新指标时同步一份，避免新口径与 CI 校验脱节。
if (path.resolve(ROOT) !== path.resolve(DEPLOY)) {
  const deployFile = path.join(DEPLOY, 'metrics.json')
  if (!fs.existsSync(deployFile) || fs.readFileSync(deployFile, 'utf8') !== body) fs.writeFileSync(deployFile, body)
}
const block = renderMetricsBlock(metrics)
let synced = 0
for (const doc of docsUsingMetrics(ROOT)) {
  const before = fs.readFileSync(doc.file, 'utf8')
  const after = upsertMetricsBlock(before, block)
  if (after !== before) { fs.writeFileSync(doc.file, after); synced++ }
}
const c = metrics.counts
console.log(`[metrics] 写入 metrics.json：诗文 ${c.poems} / 公开好词好句 ${c.ciju.public} / 故事 ${c.gushi.stories} / 甲骨字 ${c.jiagu.chars} / 连词成句 ${c.lian.playable} / 汉兜 ${c.handle.polyphoneCards}+${c.handle.shapeCards} / 搜索 ${c.search.index} 条 ${c.search.shards} 片；同步文档 ${synced} 个`)