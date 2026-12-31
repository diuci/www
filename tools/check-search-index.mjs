import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// S-05：主站构建前校验内容仓与搜索索引一致，防止内容更新后忘记 build:search。
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WORKSPACE = path.resolve(ROOT, '..')
const SOURCE_FILES = [
  'chinese-language-k12/data/poems.json', 'chinese-language-k12/data/rhetoric.json', 'chinese-language-k12/data/shenglv.json',
  'chinese-language-k12/data/mingju.json', 'chinese-language-k12/data/wenyan.json', 'chinese-language-k12/data/grammar.json',
  'chinese-language-k12/data/zibian.json', 'chinese-language-k12/data/jieqi.json', 'chinese-language-k12/data/ciju-public.json',
  'chinese-language-k12/data/gushi.json',
  'chinese-language-k12/data/xiehouyu.json', 'chinese-language-k12/data/chengyu.json', 'chinese-language-k12/data/mingyan.json',
  'chinese-language-k12/data/duilian.json', 'chinese-character-riddle/data/riddles.json', 'chinese-character-riddle/data/lamps.json',
  'chinese-oracle-bone-script/data/characters.json', 'chinese-oracle-bone-script/data/stories.json', 'lian-site/src/data/corpus.json',
  'handle-site/src/data/verse-pool.json',
  'play-site/src/data/games/chaizi.json', 'play-site/src/data/games/jieju.json', 'play-site/src/data/games/cuozi.json', 'play-site/src/data/games/pianpang.json',
  'leitai-site/src/data/quiz.json',
]
// 跨平台一致性：Git 检出在 Windows 为 CRLF、Linux 为 LF，文本 JSON 先统一行尾再算指纹。
const digest = crypto.createHash('sha256')
for (const rel of SOURCE_FILES) {
  const body = fs.readFileSync(path.join(WORKSPACE, rel)).toString('utf8').replace(/\r\n/g, '\n')
  digest.update(rel).update('\0').update(body).update('\0')
}
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'search-index.meta.json'), 'utf8'))
if (meta.sourcesHash !== digest.digest('hex')) {
  console.error('[search] 搜索索引已过期：内容仓有更新，请先运行 npm run build:search')
  process.exit(1)
}
const total = Object.values(meta.shards).reduce((n, s) => n + s.count, 0)
if (total !== meta.count) {
  console.error(`[search] 分片合计 ${total} 与总数 ${meta.count} 不一致`)
  process.exit(1)
}
// E-01 分片传输预算：单站分片 ≤ 960KB（gzip），全部分片合计 ≤ 1.5MB（gzip）
const SHARD_SINGLE_BUDGET = 960 * 1024
const SHARD_TOTAL_BUDGET = 1.5 * 1024 * 1024
const gzipTotal = Object.values(meta.shards).reduce((n, s) => n + (s.gzip || 0), 0)
const over = Object.entries(meta.shards).filter(([, s]) => (s.gzip || 0) > SHARD_SINGLE_BUDGET).map(([id, s]) => `${id} ${(s.gzip / 1024).toFixed(0)}KB`)
if (over.length || gzipTotal > SHARD_TOTAL_BUDGET) {
  console.error(`[search] 分片超出传输预算：${over.length ? '单片超限 ' + over.join('、') + '；' : ''}合计 ${(gzipTotal / 1024).toFixed(0)}KB gzip（预算 ${SHARD_TOTAL_BUDGET / 1024}KB）`)
  process.exit(1)
}
console.log(`[search] 索引一致：${meta.count} 条，内容指纹 ${meta.sourcesHash.slice(0, 12)}；分片 ${(gzipTotal / 1024).toFixed(0)}KB gzip（预算 1.5MB）`)