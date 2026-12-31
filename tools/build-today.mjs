import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 主站「今日四件事」数据：构建时从内容真源抽取小样本，避免首页打包大索引。
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WORKSPACE = path.resolve(ROOT, '..')
const read = rel => JSON.parse(fs.readFileSync(path.join(WORKSPACE, rel), 'utf8'))
const mingju = read('chinese-language-k12/data/mingju.json')
const jieqi = read('chinese-language-k12/data/jieqi.json')
const poems = read('chinese-language-k12/data/poems.json').poems
const riddles = read('chinese-character-riddle/data/riddles.json').riddles
const lamps = read('chinese-character-riddle/data/lamps.json').items || []
const countOf = (rel, key) => { const d = read(rel); return Array.isArray(d) ? d.length : Array.isArray(d[key]) ? d[key].length : (d.count || 0) }
let quizCount = 0
try { quizCount = read('leitai-site/src/data/manifest.json').counts?.quiz || 0 } catch {}
const publishedCount = (rel, key) => (read(rel)[key] || []).filter(x => !x.status || x.status === 'published').length
const stats = {
  poems: poems.length,
  stages: { 小学: 0, 初中: 0, 高中: 0, 课外: 0 },
  ciju: countOf('chinese-language-k12/data/ciju-public.json', 'pieces'),
  xiehouyu: publishedCount('chinese-language-k12/data/xiehouyu.json', 'items'),
  chengyu: publishedCount('chinese-language-k12/data/chengyu.json', 'items'),
  mingyan: publishedCount('chinese-language-k12/data/mingyan.json', 'items'),
  duilian: publishedCount('chinese-language-k12/data/duilian.json', 'items'),
  gushi: countOf('chinese-language-k12/data/gushi.json', 'stories'),
  gushiTrails: countOf('chinese-language-k12/data/gushi.json', 'trails'),
  jiaguChars: countOf('chinese-oracle-bone-script/data/characters.json', 'chars'),
  stories: countOf('chinese-oracle-bone-script/data/stories.json', 'items'),
  riddles: riddles.length,
  lamps: lamps.length,
  games: 10,
  quiz: quizCount,
  cijuVerified: (() => { const d = read('chinese-language-k12/data/ciju-rights.json'); return (d.tiers && d.tiers.verified_public) || 0 })(),
  cijuNewQuotes: (() => { const d = read('chinese-language-k12/data/ciju-rights.json'); return d.newPublicQuotes || 0 })(),
  cijuOffArchive: (() => { const d = read('chinese-language-k12/data/ciju-rights.json'); return ((d.tiers && d.tiers.removed) || 0) + ((d.tiers && d.tiers.orphan) || 0) })(),
}
for (const p of poems) { const stage = String(p._path || '').split('/')[1]; if (stage in stats.stages) stats.stages[stage]++ }

const quotes = (mingju.entries || []).filter(e => e.quote && e.url).map(e => ({
  quote: e.quote, title: e.title, author: e.author, url: `https://k12.diuci.com${e.url}`,
}))
const terms = (jieqi.items || []).map(it => ({
  id: it.id, name: it.name, season: it.season, date: it.date, url: `https://k12.diuci.com/jieqi/${it.id}`,
}))
// 「今日诗」只轮诗词曲：散文/文言文篇目（form = 文言/文/小品）不放进来，避免《陈涉世家》这类段落被当成诗
const PROSE_FORMS = new Set(['文言', '文', '小品'])
const EXCLUDED = new Set()
const poemList = poems.filter(p => !EXCLUDED.has(p.id) && p.title && p._path && !PROSE_FORMS.has(p.form)).map(p => ({
  title: p.title, author: p.author || '佚名', dynasty: p.dynasty || '', url: `https://k12.diuci.com/${String(p._path).replace(/\.md$/, '')}`,
}))
const riddleList = riddles.map(r => {
  const route = String(r.path || '').replace(/^riddles\//, '').replace(/\.md$/, '')
  return { title: r.title, type: r.type, difficulty: r.difficulty, url: `https://zimi.diuci.com/book/riddles/${route}` }
})
const lingzi = ['月', '花', '春', '风', '山', '水', '云', '雨', '江', '日', '天', '人', '雪', '夜', '酒', '柳', '梅', '鸟', '草', '秋', '红', '青', '白', '心', '家', '海', '舟', '歌', '楼', '光']
const THIN = 40
const pick = (list, n) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[Math.floor(i * list.length / Math.min(n, list.length))])
const out = {
  quotes: pick(quotes, THIN), terms: terms.length ? terms : [], poems: pick(poemList, THIN),
  riddles: pick(riddleList, THIN), lingzi, stats,
}
fs.writeFileSync(path.join(ROOT, 'src', 'today.json'), JSON.stringify(out) + '\n')
console.log(`[today] 好句 ${out.quotes.length} / 节气 ${out.terms.length} / 诗文 ${out.poems.length} / 字谜 ${out.riddles.length} / 令字 ${lingzi.length} / stats ${JSON.stringify(stats)}`)