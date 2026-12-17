import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const payload = JSON.parse(fs.readFileSync(path.join(ROOT, 'search-index.json'), 'utf8'))
const items = payload.items
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'search-index.meta.json'), 'utf8'))
const normalize = v => String(v || '').normalize('NFKC').toLocaleLowerCase('zh-CN').trim()

// 与 src/search.js 的得分规则保持一致（基准只验证排序，不加载分片）
function score(item, terms) {
  const title = normalize(item.t), desc = normalize(item.d), tags = normalize(item.k), alias = normalize(item.a), site = normalize(payload.siteNames[item.s])
  let total = 0
  for (const term of terms) {
    if (!title.includes(term) && !desc.includes(term) && !tags.includes(term) && !alias.includes(term) && !site.includes(term)) return 0
    if (title === term) total += 160
    else if (title.startsWith(term)) total += 105
    else if (title.includes(term)) total += 70
    if (alias.includes(term)) total += 32
    if (tags.includes(term)) total += 22
    if (desc.includes(term)) total += 14
    if (site.includes(term)) total += 10
  }
  return total
}
function search(query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const order = Object.keys(meta.shards)
  return items
    .map(item => ({ item, score: score(item, terms) }))
    .filter(row => row.score > 0)
    .sort((a, b) => b.score - a.score || order.indexOf(a.item.s) - order.indexOf(b.item.s) || a.item.t.length - b.item.t.length || a.item.t.localeCompare(b.item.t, 'zh-CN'))
    .slice(0, 5)
    .map(row => row.item)
}

// 50 个固定查询：expect 是命中任一即可的关键词（对应用户最可能想找的答案）
const BENCH = [
  ['明月', ['明月', '月']], ['想家', ['思乡', '乡', '家']], ['苏轼', ['苏轼']], ['一江春水', ['一江春水', '虞美人']],
  ['甲骨', ['甲骨']], ['字谜', ['字谜', '灯谜']], ['节气', ['节气']], ['李白', ['李白']], ['杜甫', ['杜甫']], ['王维', ['王维']],
  ['春晓', ['春晓']], ['静夜思', ['静夜思']], ['登鹳雀楼', ['登鹳雀楼']], ['水调歌头', ['水调歌头']], ['念奴娇', ['念奴娇']],
  ['满江红', ['满江红']], ['送别', ['送别', '送']], ['春天', ['春']], ['思乡', ['思乡', '乡']], ['梅花', ['梅']],
  ['长江', ['长江', '江']], ['黄河', ['黄河', '河']], ['母爱', ['母', '慈']], ['读书', ['读书', '书']], ['少年', ['少年', '少']],
  ['歇后语', ['歇后语']], ['成语', ['成语']], ['对联', ['对联']], ['名言', ['名言']], ['声律启蒙', ['声律启蒙']],
  ['三字经', ['三字经']], ['千字文', ['千字文']], ['百家姓', ['百家姓']], ['论语', ['论语']], ['诗经', ['诗经']],
  ['文言', ['文言']], ['修辞', ['修辞']], ['字词辨析', ['字词辨析']], ['飞花令', ['飞花令']], ['汉兜', ['汉兜']],
  ['画甲骨', ['甲骨']], ['遗失月冕', ['月冕']], ['连词成句', ['连词成句', '连词']], ['每日好句', ['每日好句']], ['田字格', ['田字格']],
  ['sushi', ['苏轼']], ['libai', ['李白']], ['mingyue', ['明月', '月']], ['jiagu', ['甲骨']], ['xiehouyu', ['歇后语']],
]
const rows = []
let hits = 0
for (const [query, expect] of BENCH) {
  const top = search(query)
  const hit = top.some(item => expect.some(k => `${item.t} ${item.d} ${item.k}`.includes(k)))
  if (hit) hits++
  rows.push({ query, hit, top: top.map(item => ({ site: item.s, title: item.t, url: item.u })) })
}
const zero = []
for (const item of items) void item
const report = {
  generatedAt: new Date().toISOString(),
  indexCount: items.length,
  queries: BENCH.length,
  hits,
  hitRate: +(hits / BENCH.length).toFixed(3),
  pass: hits / BENCH.length >= 0.9,
  rows,
}
fs.mkdirSync(path.join(ROOT, '_shots'), { recursive: true })
fs.writeFileSync(path.join(ROOT, '_shots', 'search-bench.json'), JSON.stringify(report, null, 2) + '\n')
console.log(`[search-bench] ${hits}/${BENCH.length} 命中 top-5（${(report.hitRate * 100).toFixed(0)}%）`)
for (const row of rows.filter(r => !r.hit)) console.log(' MISS', row.query, '→', row.top.map(x => x.title).join(' | ') || '(空)')
if (!report.pass) process.exit(1)