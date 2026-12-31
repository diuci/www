import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 首页 2.0 每日内容池：构建期从真源抽成轻量池；客户端按北京时间日期确定性组合成当天一套。
// 366 天模拟、7 天去重与链接校验在 tests/daily.test.mjs 中守门。
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WORKSPACE = path.resolve(ROOT, '..')
const read = rel => JSON.parse(fs.readFileSync(path.join(WORKSPACE, rel), 'utf8'))
const C = 'https://ciju.diuci.com'
const K = 'https://k12.diuci.com'
const J = 'https://jiagu.diuci.com'
const Z = 'https://zimi.diuci.com'
const PL = 'https://play.diuci.com'
const pickEven = (list, n) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[Math.floor(i * list.length / Math.min(n, list.length))])
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t }

const gushi = read('chinese-language-k12/data/gushi.json')
const mingju = read('chinese-language-k12/data/mingju.json')
const jieqi = read('chinese-language-k12/data/jieqi.json')
const poemsRaw = read('chinese-language-k12/data/poems.json').poems
const riddlesRaw = read('chinese-character-riddle/data/riddles.json').riddles
const chengyuRaw = read('chinese-language-k12/data/chengyu.json').items
const oracleRaw = read('chinese-oracle-bone-script/data/stories.json').items
const today = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/today.json'), 'utf8'))

const gushiBySlug = new Map(gushi.stories.map(s => [s.slug, s]))
const figuresById = new Map(gushi.figures.map(f => [f.id, f]))
const worksById = new Map(gushi.works.map(w => [w.id, w]))

const stories = gushi.stories.map(s => ({
  slug: s.slug, title: s.title, hook: clip(s.hook, 36), kind: s.kind, era: s.era, min: s.readingMinutes,
  age: s.ageRange, url: `${C}/gushi/${s.slug}/`,
  cy: (s.chengyu || []).filter(c => c.wordId).map(c => ({ w: c.word, id: c.wordId, py: c.pinyin || '', note: clip(c.note, 26), role: c.role, url: `${C}/chengyu/${c.wordId}/` })),
  jiagu: (s.jiaguCharIds || []).map(id => oracleRaw.find(o => o.charId === id)).filter(Boolean).map(o => ({ c: o.char, id: o.charId, o: clip(o.oracle, 48), title: o.title, url: `${J}/stories/${o.charId}/` })),
  figures: (s.figureIds || []).map(id => figuresById.get(id)).filter(f => f && f.storyCount >= gushi.pageThreshold).map(f => ({ id: f.id, name: f.name, url: `${C}/gushi/renwu/${f.id}/` })),
  works: (s.workIds || []).map(id => worksById.get(id)).filter(w => w && w.storyCount >= gushi.pageThreshold).map(w => ({ id: w.id, title: w.title, url: `${C}/gushi/shu/${w.id}/` })),
}))

// 「今日诗」只轮诗词曲：散文/文言文篇目（form = 文言/文/小品）不放进来，避免《陈涉世家》这类段落被当成诗
const PROSE_FORMS = new Set(['文言', '文', '小品'])
const poemList = poemsRaw.filter(p => p.title && p._path && p.linesPunct && p.linesPunct.length && !PROSE_FORMS.has(p.form)).map(p => ({
  t: p.title, a: p.author || '佚名', d: p.dynasty || '', line: clip(String(p.linesPunct[0] || '').replace(/\s+/g, ' ').trim(), 36),
  stage: p.stage || '', url: `${K}/${String(p._path).replace(/\.md$/, '')}`,
}))

const quotes = (mingju.entries || []).filter(e => e.quote && e.url).map(e => ({ q: e.quote, t: e.title || '', a: e.author || '', d: e.dynasty || '', url: K + e.url }))
const riddleList = riddlesRaw.map(r => {
  const route = String(r.path || '').replace(/^riddles\//, '').replace(/\.md$/, '')
  return { t: r.title, ty: r.type || '字谜', df: r.difficulty || 1, url: `${Z}/book/riddles/${route}` }
})
const glyphList = oracleRaw.map(s => ({ c: s.char, id: s.charId, o: clip(s.oracle, 48), title: s.title, url: `${J}/stories/${s.charId}/` }))
const idioms = chengyuRaw.filter(x => x.id && x.word).map(x => ({ w: x.word, py: x.pinyin || '', s: clip(x.story, 36), url: `${C}/chengyu/${x.id}/` }))

const games = [
  { id: 'feihua', label: '飞花令', text: '60 秒内接出含令字的诗句', url: `${PL}/feihua/` },
  { id: 'leitai', label: '知识擂台', text: '故事馆题库：每日五题或十题挑战', url: 'https://leitai.diuci.com/' },
  { id: 'chengyu', label: '成语接龙', text: '首尾相接，把成语串成一条龙', url: `${PL}/chengyu/` },
  { id: 'xiehouyu', label: '歇后语配对', text: '前半句配后半句，看看谁更懂俏皮话', url: `${PL}/xiehouyu/` },
  { id: 'duilian', label: '对联拼配', text: '把上下联拼回工整的一副', url: `${PL}/duilian/` },
  { id: 'chaizi', label: '拆字合体', text: '拆开偏旁，再合回一个汉字', url: `${PL}/chaizi/` },
  { id: 'jieju', label: '诗词接句', text: '接住下一句，看看记住了多少诗', url: `${PL}/jieju/` },
  { id: 'cuozi', label: '成语找错字', text: '火眼金睛，找出成语里的错别字', url: `${PL}/cuozi/` },
  { id: 'pianpang', label: '偏旁拼字', text: '偏旁部件碰一碰，拼出正确的字', url: `${PL}/pianpang/` },
  { id: 'lian', label: '连词成句', text: '把打乱的词句连回一首诗', url: 'https://lian.diuci.com/' },
  { id: 'zimi', label: '猜字谜', text: '每日一谜，先猜再看答案', url: `${Z}/` },
]

// 路线步骤只存故事 slug，标题/链接由客户端按 slug 还原；首页路线条只需要 title/sub/mins，避免每日包随路线库增长而膨胀。
// 路线库超过一年天数后，每日包均匀抽取 366 条覆盖全年，避免随路线库增长无限膨胀；探索中心另用完整路线清单，站内不丢任何路线。
const trailBase = gushi.trails.map(t => ({
  id: t.id, title: t.title, sub: clip(t.subtitle, 6),
  mins: t.stepsResolved.reduce((n, st) => n + (gushiBySlug.get(st.slug)?.readingMinutes || 0), 0),
  steps: t.stepsResolved.map(st => st.slug),
  url: `${C}/gushi/lu/${t.id}/`,
}))
const trails = pickEven(trailBase, 366)
const exploreTrails = gushi.trails.map(t => ({
  id: t.id, title: t.title, sub: clip(t.subtitle, 6),
  mins: t.stepsResolved.reduce((n, st) => n + (gushiBySlug.get(st.slug)?.readingMinutes || 0), 0),
  url: `${C}/gushi/lu/${t.id}/`,
  steps: t.stepsResolved.map(st => {
    const s = gushiBySlug.get(st.slug)
    return { slug: st.slug, title: s?.title || st.title || st.slug, kind: s?.kind || st.kind || '', min: s?.readingMinutes || 0 }
  }),
}))

const TERM_DATES = [
  ['小寒', '01-06', '雁北乡 · 鹊始巢'], ['大寒', '01-20', '鸡始乳 · 征鸟厉疾'], ['立春', '02-04', '东风解冻 · 蛰虫始振'],
  ['雨水', '02-19', '獭祭鱼 · 鸿雁来'], ['惊蛰', '03-05', '桃始华 · 仓庚鸣'], ['春分', '03-20', '玄鸟至 · 雷乃发声'],
  ['清明', '04-05', '桐始华 · 田鼠化为鴽'], ['谷雨', '04-20', '萍始生 · 鸣鸠拂其羽'], ['立夏', '05-05', '蝼蝈鸣 · 蚯蚓出'],
  ['小满', '05-21', '苦菜秀 · 靡草死'], ['芒种', '06-06', '螳螂生 · 鵙始鸣'], ['夏至', '06-21', '鹿角解 · 蜩始鸣'],
  ['小暑', '07-07', '温风至 · 蟋蟀居壁'], ['大暑', '07-23', '腐草为萤 · 土润溽暑'], ['立秋', '08-07', '凉风至 · 白露降'],
  ['处暑', '08-23', '鹰乃祭鸟 · 天地始肃'], ['白露', '09-07', '鸿雁来 · 玄鸟归'], ['秋分', '09-23', '雷始收声 · 蛰虫坯户'],
  ['寒露', '10-08', '鸿雁来宾 · 雀入大水为蛤'], ['霜降', '10-23', '豺乃祭兽 · 草木黄落'], ['立冬', '11-07', '水始冰 · 地始冻'],
  ['小雪', '11-22', '虹藏不见 · 天气上升'], ['大雪', '12-07', '鹖鴠不鸣 · 虎始交'], ['冬至', '12-22', '蚯蚓结 · 麋角解'],
]
const terms = TERM_DATES.map(([name, start, pheno]) => {
  const raw = (jieqi.items || []).find(x => x.name === name) || {}
  return { name, start, pheno: raw.memory ? clip(raw.memory, 34) : pheno, url: `${K}/jieqi/${raw.id || ''}` }
})

const themes = [
  { dow: 1, id: 'ziyuan', label: '字源日', accent: 'var(--dc-day-1)', tagline: '字从哪里来？先看一笔一画的老样子。', kinds: ['glyph', 'story', 'idiom'] },
  { dow: 2, id: 'shiwen', label: '诗文日', accent: 'var(--dc-day-2)', tagline: '每天读一首，让诗句在心里住一晚。', kinds: ['poem', 'quote', 'game'] },
  { dow: 3, id: 'gushi', label: '故事日', accent: 'var(--dc-day-3)', tagline: '读一个故事，认识一个成语、几个人。', kinds: ['story', 'idiom', 'glyph'] },
  { dow: 4, id: 'renwu', label: '人物日', accent: 'var(--dc-day-4)', tagline: '同一个人，在不同故事里是什么样子？', kinds: ['story', 'figure', 'work'] },
  { dow: 5, id: 'youxi', label: '游戏日', accent: 'var(--dc-day-5)', tagline: '先玩一局，再顺着线索读回原文。', kinds: ['game', 'story', 'poem'] },
  { dow: 6, id: 'qinzi', label: '亲子共读日', accent: 'var(--dc-day-6)', tagline: '挑一篇短故事，读完聊一句，再画一画。', kinds: ['story', 'glyph', 'quote'] },
  { dow: 7, id: 'huikan', label: '一周回看', accent: 'var(--dc-day-7)', tagline: '把这一周读过的故事和诗，再串一串。', kinds: ['story', 'poem', 'game'] },
]

const lines = [
  { id: 'shiwen', title: '诗文线', blurb: '从一首小诗出发，走过节气、诗人与诗会。', stops: [
    { title: '静夜思', text: '先读最短的思乡诗', url: `${K}/poems/小学/一年级下册/静夜思` },
    { title: '春晓', text: '听一听春天早晨的声音', url: `${K}/poems/小学/一年级下册/春晓` },
    { title: '水调歌头', text: '看月亮怎样进入一首词', url: `${K}/poems/初中/九年级上册/水调歌头` },
    { title: '飞花令', text: '用“月”字接一轮诗', url: `${PL}/feihua/?zi=${encodeURIComponent('月')}` },
  ] },
  { id: 'renwu', title: '人物线', blurb: '顺着一个人的选择，读懂一段历史。', stops: [
    { title: '蔺相如', text: '完璧归赵、渑池之会、负荆请罪', url: `${C}/gushi/renwu/figure-lin-xiangru/` },
    { title: '项羽', text: '破釜沉舟、鸿门宴、四面楚歌', url: `${C}/gushi/renwu/figure-xiang-yu/` },
    { title: '刘邦', text: '约法三章到四面楚歌', url: `${C}/gushi/renwu/figure-liu-bang/` },
    { title: '刘备', text: '三顾茅庐与三国风云', url: `${C}/gushi/renwu/figure-liu-bei/` },
    { title: '诸葛亮', text: '史书与演义里的两种读法', url: `${C}/gushi/renwu/figure-zhuge-liang/` },
  ] },
  { id: 'ziyuan', title: '字源线', blurb: '把故事里的字放回甲骨文，看它最初的样子。', stops: [
    { title: '日', text: '太阳的圆与一点光', url: `${J}/stories/ri/` },
    { title: '山', text: '三座山峰并在一起', url: `${J}/stories/shan/` },
    { title: '水', text: '一条河分出几股水流', url: `${J}/stories/shui/` },
    { title: '木', text: '一棵树的样子', url: `${J}/stories/mu4/` },
    { title: '井', text: '井田与水井', url: `${J}/stories/jing/` },
  ] },
  { id: 'chengyu', title: '成语线', blurb: '一个成语一篇故事，串起战国与三国。', stops: [
    { title: '毛遂自荐', text: '站出来，让本领被看见', url: `${C}/gushi/mao-sui-zi-jian/` },
    { title: '完璧归赵', text: '一块玉璧与一场外交', url: `${C}/gushi/wan-bi-gui-zhao/` },
    { title: '负荆请罪', text: '认错也需要勇气', url: `${C}/gushi/fu-jing-qing-zui/` },
    { title: '三顾茅庐', text: '三次上门请来的贤才', url: `${C}/gushi/san-gu-mao-lu/` },
    { title: '成语接龙', text: '用这些成语玩一局接龙', url: `${PL}/chengyu/` },
  ] },
  { id: 'wanfa', title: '玩法线', blurb: '玩一局，再顺着线索读回原文。', stops: [
    { title: '猜字谜', text: '拆一拆字形，猜一个字', url: `${Z}/` },
    { title: '拆字合体', text: '部件拼一拼', url: `${PL}/chaizi/` },
    { title: '偏旁拼字', text: '偏旁碰一碰', url: `${PL}/pianpang/` },
    { title: '连词成句', text: '把古诗连完整', url: 'https://lian.diuci.com/' },
    { title: '故事馆', text: '读完故事，再找相关的字和成语', url: `${C}/gushi/` },
  ] },
]

// 无 JS / 首帧默认精选（不冒充今日；挂载后立即切到北京时间当日套）。
const fallbackStory = stories.find(s => s.slug === 'mao-sui-zi-jian') || stories[0]
const fallbackGlyph = glyphList.find(g => g.id === 'ri') || glyphList[0]
const out = {
  version: '1.0.0',
  pointers: { poems: { n: 100, a: 37, b: 3 }, quotes: { n: 100, a: 31, b: 7 }, riddles: { n: 120, a: 17, b: 11 }, glyphs: { n: 60, a: 13, b: 5 }, idioms: { n: 80, a: 29, b: 13 }, stories: { n: 36, a: 7, b: 2 } },
  pools: {
    stories: pickEven(stories, 36),
    poems: pickEven(poemList, 100),
    quotes: pickEven(quotes, 100),
    riddles: pickEven(riddleList, 120),
    glyphs: pickEven(glyphList, 60),
    idioms: pickEven(idioms, 80),
    games, trails, terms, themes, lines,
  },
  fallback: {
    story: fallbackStory,
    poem: poemList.find(p => p.t === '静夜思') || poemList[0],
    quote: quotes.find(q => q.q.includes('举头望明月')) || quotes[0],
    riddle: riddleList.find(r => r.t === '三过其门') || riddleList[0],
    glyph: fallbackGlyph,
    idiom: idioms.find(i => i.w === '毛遂自荐') || idioms[0],
    game: games[0],
    trail: trails[0],
    lineIds: ['shiwen', 'chengyu', 'ziyuan'],
  },
  stats: today.stats || {},
}
fs.writeFileSync(path.join(ROOT, 'src', 'daily.json'), JSON.stringify(out) + '\n')
fs.writeFileSync(path.join(ROOT, 'src', 'explore-trails.json'), JSON.stringify(exploreTrails) + '\n')
const bytes = fs.statSync(path.join(ROOT, 'src', 'daily.json')).size
console.log(`[daily] pools: 故事 ${out.pools.stories.length} / 诗 ${out.pools.poems.length} / 句 ${out.pools.quotes.length} / 谜 ${out.pools.riddles.length} / 字 ${out.pools.glyphs.length} / 成语 ${out.pools.idioms.length} / 路线 ${trails.length} / 主题线 ${lines.length} / 原始 ${(bytes / 1024).toFixed(1)}KB`)

