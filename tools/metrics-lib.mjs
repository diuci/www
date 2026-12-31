import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const DEPLOY = path.resolve(HERE, '..')
export const ROOT = fs.existsSync(path.join(path.dirname(DEPLOY), '_deploy')) && path.resolve(path.dirname(DEPLOY), '_deploy') === DEPLOY
  ? path.dirname(DEPLOY)
  : DEPLOY

const readJson = (base, rel) => JSON.parse(fs.readFileSync(path.join(base, rel), 'utf8'))
const n = v => Number(v || 0)

export function collectMetrics(base = ROOT) {
  // 本地多仓并列（项目根/_deploy + 同级内容仓）与 CI 单仓检出（仓库根即主站、同级软链内容仓）都支持
  const hasSubDeploy = fs.existsSync(path.join(base, '_deploy'))
  const deployBase = hasSubDeploy ? path.join(base, '_deploy') : base
  const workBase = hasSubDeploy ? base : path.dirname(base)
  const today = readJson(deployBase, 'src/today.json').stats || {}
  const search = readJson(deployBase, 'search-index.meta.json')
  const cijuPublic = readJson(workBase, 'chinese-language-k12/data/ciju-public.json')
  const gushi = readJson(workBase, 'chinese-language-k12/data/gushi.json')
  const lian = readJson(workBase, 'lian-site/src/data/corpus.json')
  const handle = readJson(workBase, 'handle-site/public/hanzi-cards.json')
  const jiagu = readJson(workBase, 'chinese-oracle-bone-script/data/characters.json')
  const jiaguStories = readJson(workBase, 'chinese-oracle-bone-script/data/stories.json')
  const publicCount = rel => (readJson(workBase, `chinese-language-k12/data/${rel}`).items || [])
    .filter(it => !it.status || it.status === 'published').length
  const counts = {
    poems: n(today.poems),
    poemStages: {
      primary: n(today.stages?.['小学']),
      middle: n(today.stages?.['初中']),
      high: n(today.stages?.['高中']),
      extra: n(today.stages?.['课外'])
    },
    ciju: {
      public: n(cijuPublic.pieces?.length || today.ciju),
      verifiedPublic: n(today.cijuVerified),
      newQuotes: n(today.cijuNewQuotes),
      offArchive: n(today.cijuOffArchive)
    },
    xiehouyu: n(today.xiehouyu),
    chengyu: publicCount('chengyu.json'),
    mingyan: publicCount('mingyan.json'),
    yanyu: publicCount('yanyu.json'),
    duilian: n(today.duilian),
    gushi: {
      stories: n(gushi.stories?.length || today.gushi),
      trails: n(gushi.trails?.length || today.gushiTrails),
      figures: n(gushi.figures?.length),
      works: n(gushi.works?.length)
    },
    jiagu: {
      chars: n(jiagu.chars?.length || today.jiaguChars),
      stories: n(jiaguStories.items?.length || today.stories)
    },
    riddles: n(today.riddles),
    lamps: n(today.lamps),
    lian: { playable: n(lian.pieces?.length) },
    handle: {
      polyphoneCards: n(handle.polyphoneCards?.length),
      shapeCards: n(handle.shapeCards?.length)
    },
    games: n(today.games),
    search: {
      index: n(search.count),
      shards: Object.keys(search.shards || {}).length,
      bytes: n(search.bytes),
      gzip: n(search.gzip),
      bySite: Object.fromEntries(Object.entries(search.sites || {}).map(([k, v]) => [k, n(v)]))
    }
  }
  return { schemaVersion: 1, verifiedAt: '2026-12-18', counts }
}

export function renderMetricsBlock(metrics) {
  const c = metrics.counts
  const fmt = v => Number(v || 0).toLocaleString('en-US')
  const siteOrder = ['home', 'k12', 'ciju', 'jiagu', 'lian', 'zimi', 'handle', 'play']
  const siteNames = { home: '主站', k12: '学语文', ciju: '积累馆', jiagu: '画甲骨', lian: '连词成句', zimi: '猜字谜', handle: '汉兜', play: '游戏乐园' }
  const bySite = siteOrder.filter(k => c.search.bySite[k] != null).map(k => `${siteNames[k]} ${fmt(c.search.bySite[k])}`).join(' / ')
  return [
    '<!-- METRICS:START -->',
    `> **当前口径（由 \`metrics.json\` 自动生成，请勿手改）**：${fmt(c.poems)} 篇古诗文（小学 ${c.poemStages.primary} / 初中 ${c.poemStages.middle} / 高中 ${c.poemStages.high} / 课外 ${c.poemStages.extra}）；公开好词好句 ${fmt(c.ciju.public)} 条（\`verified_public\` ${fmt(c.ciju.verifiedPublic)} + 新产公版 ${fmt(c.ciju.newQuotes)}，下架留档 ${fmt(c.ciju.offArchive)}）；歇后语 ${fmt(c.xiehouyu)} / 成语典故 ${fmt(c.chengyu)} / 名言警句 ${fmt(c.mingyan)} / 谚语与惯用语 ${fmt(c.yanyu)} / 对联 ${fmt(c.duilian)}；故事馆 ${c.gushi.stories} 篇故事 / ${c.gushi.trails} 条路线 / ${c.gushi.figures} 位人物 / ${c.gushi.works} 部典籍；画甲骨 ${c.jiagu.chars} 字 / ${c.jiagu.stories} 篇字源故事；猜字谜 ${fmt(c.riddles)} 字谜 / ${fmt(c.lamps)} 灯谜；连词成句 ${fmt(c.lian.playable)} 篇可玩；汉兜多音字卡 ${c.handle.polyphoneCards} / 形近字卡 ${c.handle.shapeCards}；游戏 ${c.games} 款；全站搜索索引 **${fmt(c.search.index)} 条 / ${c.search.shards} 分片**（${bySite}）。`,
    '<!-- METRICS:END -->'
  ].join('\n')
}

export function upsertMetricsBlock(content, block) {
  const re = /<!-- METRICS:START -->[\s\S]*?<!-- METRICS:END -->/
  if (re.test(content)) return content.replace(re, block)
  const lines = content.split('\n')
  const h1 = lines.findIndex(line => line.startsWith('# '))
  if (h1 < 0) return block + '\n\n' + content
  lines.splice(h1 + 1, 0, '', block)
  return lines.join('\n')
}

export function docsUsingMetrics(base = ROOT) {
  return ['README.md', 'HANDOFF.md', 'PROJECT_SUMMARY.md']
    .map(name => ({ name, file: path.join(base, name) }))
    .filter(item => fs.existsSync(item.file))
}