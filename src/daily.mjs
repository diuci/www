// 首页每日包组合逻辑：只依赖构建期生成的 daily.json，无网络请求、无追踪。
// 同一天所有访客看到同一套（北京时间）；366 天不整日重复，7 天窗口内主内容不重复。

export const BJ_OFFSET_MS = 8 * 3600 * 1000
const DOW = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const HEADLINES = [
  ['今天，先从一个小故事开始', '读一篇短短的故事，再认一个字、记一个成语。'],
  ['今天的语文乐园开门了', '不用一次读完，挑最想看的那一扇门就好。'],
  ['每天一点，中文会越长越有趣', '一首诗、一个字、一个故事，今天的内容已经摆好。'],
  ['来，看看今天藏着什么', '先猜一猜、读一读，再顺着故事线多走一步。'],
  ['今天也有新的小发现', '把今天的一页读完，就已经很了不起。'],
  ['慢慢读，读进去', '今天的字、诗和故事，可以读给家人听。'],
  ['今天想先去哪一页？', '三条纸卡是入口，下面还有一条可以走的故事线。'],
]

export function beijingParts(now = new Date()) {
  const t = new Date(now.getTime() + BJ_OFFSET_MS)
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() }
}
export function beijingDateKey(now = new Date()) {
  const { y, m, d } = beijingParts(now)
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}
export function isBeijingDateKey(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) }
export function dayIndexFromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000)
}
export function dowFromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return w === 0 ? 7 : w // 周一=1 … 周日=7
}
function nearestTerm(terms, key) {
  const mmdd = key.slice(5)
  let cur = null
  for (const t of terms) { if (t.start <= mmdd) cur = t; }
  if (!cur) cur = terms[terms.length - 1]
  const idx = terms.indexOf(cur)
  const next = terms[(idx + 1) % terms.length]
  return { name: cur.name, pheno: cur.pheno, url: cur.url, next: next.name }
}

export function dateLabel(key) {
  const [, m, d] = key.split('-').map(Number)
  return `${m}月${d}日`
}

export function getMondayKey(key) {
  const { y, m, d } = { y: Number(key.slice(0, 4)), m: Number(key.slice(5, 7)), d: Number(key.slice(8, 10)) }
  const dow = dowFromKey(key)
  const dt = new Date(Date.UTC(y, m - 1, d - (dow - 1)))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

function pointer(pool, ptr, idx) {
  const n = pool.length
  if (!n) return null
  return pool[(((idx * ptr.a + ptr.b) % ptr.n) % n + n) % n]
}

function storyAt(daily, idx) {
  const ptr = daily.pointers.stories
  const list = daily.pools.stories
  return list[(((idx * ptr.a + ptr.b) % ptr.n) % list.length + list.length) % list.length]
}

function makeQuest(daily, story, idx) {
  const steps = []
  steps.push({
    kind: 'story', label: '读故事', title: story.title, text: story.hook,
    meta: `${story.kind} · 约 ${story.min} 分钟`, minutes: story.min, url: story.url,
    reason: '先读完整故事，看看事情是怎么开始的、后来怎样了。',
  })
  const cy = story.cy.find(c => c.role === 'primary') || story.cy[0]
  const gl = story.jiagu[0]
  const game = pointer(daily.pools.games, { n: daily.pools.games.length, a: 2, b: 1 }, idx)
  const idiom = pointer(daily.pools.idioms, daily.pointers.idioms, idx)
  if (cy) {
    steps.push({
      kind: 'idiom', label: '记成语', title: cy.w, text: cy.note, meta: cy.py,
      minutes: 1, url: cy.url, reason: '这个成语就藏在你刚读的故事里，回故事里找一找它的原句。',
    })
  } else if (gl) {
    steps.push({
      kind: 'glyph', label: '认一个字', title: gl.c, text: gl.o, meta: '画甲骨 · 字源故事',
      minutes: 1, url: gl.url, reason: '故事里的关键字，回到甲骨文里看它的样子。',
    })
  } else {
    steps.push({
      kind: 'idiom', label: '记成语', title: idiom.w, text: idiom.s, meta: idiom.py,
      minutes: 1, url: idiom.url, reason: '读完故事，顺手认识一个成语，看看它的来处。',
    })
  }
  if (cy && gl) {
    steps.push({
      kind: 'glyph', label: '认一个字', title: gl.c, text: gl.o, meta: '画甲骨 · 字源故事',
      minutes: 1, url: gl.url, reason: `故事里的「${gl.c}」字，去甲骨文里认认它的老样子。`,
    })
  } else {
    steps.push({
      kind: 'game', label: '玩一局', title: game.label, text: game.text, meta: '约 2–5 分钟',
      minutes: 3, url: game.url, reason: '读完、认完，动动手玩一局，把今天的内容记牢。',
    })
  }
  return { title: `今天的三步小路线：${story.title}`, totalMinutes: steps.reduce((n, s) => n + s.minutes, 0), steps }
}

const withStepUrls = (trail) => ({
  ...trail,
  url: trail.url || `https://ciju.diuci.com/gushi/lu/${trail.id}/`,
  steps: (trail.steps || []).map(s => {
    const slug = typeof s === 'string' ? s : s.slug
    return { ...(typeof s === 'string' ? { slug } : s), url: (typeof s === 'object' && s.url) || `https://ciju.diuci.com/gushi/${slug}/` }
  }),
})

export function composeDay(daily, key) {
  const idx = dayIndexFromKey(key)
  const dow = dowFromKey(key)
  const pools = daily.pools
  const theme = pools.themes.find(t => t.dow === dow) || pools.themes[0]
  const term = nearestTerm(pools.terms, key)
  const poem = pointer(pools.poems, daily.pointers.poems, idx)
  const quote = pointer(pools.quotes, daily.pointers.quotes, idx)
  const riddle = pointer(pools.riddles, daily.pointers.riddles, idx)
  const glyph = pointer(pools.glyphs, daily.pointers.glyphs, idx)
  const idiom = pointer(pools.idioms, daily.pointers.idioms, idx)
  const story = storyAt(daily, idx)
  const game = pointer(pools.games, { n: pools.games.length, a: 2, b: 1 }, idx)
  const trail = pools.trails[idx % pools.trails.length]
  const head = HEADLINES[idx % HEADLINES.length]
  const lines = [0, 2, 4].map(off => pools.lines[(idx + off) % pools.lines.length])
  return {
    dateKey: key, dateLabel: dateLabel(key), weekLabel: DOW[dow % 7], dow,
    isWeekend: dow >= 6, theme, term, headline: head,
    hero: [
      { kind: 'poem', label: '今日诗', title: `《${poem.t}》`, text: poem.line, meta: `${poem.d} · ${poem.a}`, url: poem.url, action: '读全诗' },
      { kind: 'riddle', label: '今日字谜', title: riddle.t, text: `${riddle.ty} · 难度 ${riddle.df}`, meta: '先猜一猜，再点开看谜底', url: riddle.url, action: '去猜一猜' },
      { kind: 'glyph', label: '今日甲骨', title: glyph.c, text: glyph.o, meta: '画甲骨 · 字源故事', url: glyph.url, action: '看字源故事' },
    ],
    quest: makeQuest(daily, story, idx),
    story, trail: withStepUrls({ ...trail, no: (idx % pools.trails.length) + 1 }),
    notes: [
      { kind: 'poem', label: '今日诗', title: `《${poem.t}》`, text: poem.line, meta: `${poem.a} · ${poem.d}`, url: poem.url, action: '读全诗' },
      { kind: 'quote', label: '今日句', title: quote.q, text: quote.t ? `出自《${quote.t}》` : quote.d, meta: `${quote.a}${quote.d ? ' · ' + quote.d : ''}`, url: quote.url, action: '看原篇' },
      { kind: 'idiom', label: '今日成语故事', title: idiom.w, text: idiom.s, meta: idiom.py, url: idiom.url, action: '读故事' },
      { kind: 'riddle', label: '今日字谜', title: riddle.t, text: `${riddle.ty} · 难度 ${riddle.df}`, meta: '谜底先不说', url: riddle.url, action: '去猜' },
      { kind: 'glyph', label: '今日甲骨', title: glyph.c, text: glyph.o, meta: '画甲骨', url: glyph.url, action: '认字' },
      { kind: 'game', label: '今日游戏', title: game.label, text: game.text, meta: '玩完顺着线索读', url: game.url, action: '去玩' },
    ],
    lines,
    week: pools.themes.map(t => ({ ...t, active: t.dow === dow })),
  }
}

export function fallbackDay(daily) {
  const f = daily.fallback
  const trail = f.trail
  return composeDay(daily, '2026-01-01') && {
    dateKey: '', dateLabel: '', weekLabel: '', dow: 0, theme: null, term: null,
    headline: ['读诗词，写汉字，说好句，玩语文。', '等页面准备好，会换成今天的日期、今日主题和今日内容。'],
    hero: [
      { kind: 'poem', label: '精选诗', title: `《${f.poem.t}》`, text: f.poem.line, meta: `${f.poem.d} · ${f.poem.a}`, url: f.poem.url, action: '读全诗' },
      { kind: 'riddle', label: '精选字谜', title: f.riddle.t, text: `${f.riddle.ty} · 难度 ${f.riddle.df}`, meta: '先猜一猜，再点开看谜底', url: f.riddle.url, action: '去猜一猜' },
      { kind: 'glyph', label: '精选甲骨', title: f.glyph.c, text: f.glyph.o, meta: '画甲骨 · 字源故事', url: f.glyph.url, action: '看字源故事' },
    ],
    quest: makeQuest(daily, f.story, 0),
    story: f.story,
    trail: withStepUrls({ ...trail, no: 1 }),
    notes: [
      { kind: 'poem', label: '今日诗', title: `《${f.poem.t}》`, text: f.poem.line, meta: `${f.poem.a} · ${f.poem.d}`, url: f.poem.url, action: '读全诗' },
      { kind: 'quote', label: '今日句', title: f.quote.q, text: f.quote.t ? `出自《${f.quote.t}》` : f.quote.d, meta: `${f.quote.a}${f.quote.d ? ' · ' + f.quote.d : ''}`, url: f.quote.url, action: '看原篇' },
      { kind: 'idiom', label: '今日成语故事', title: f.idiom.w, text: f.idiom.s, meta: f.idiom.py, url: f.idiom.url, action: '读故事' },
      { kind: 'riddle', label: '今日字谜', title: f.riddle.t, text: `${f.riddle.ty} · 难度 ${f.riddle.df}`, meta: '谜底先不说', url: f.riddle.url, action: '去猜' },
      { kind: 'glyph', label: '今日甲骨', title: f.glyph.c, text: f.glyph.o, meta: '画甲骨', url: f.glyph.url, action: '认字' },
      { kind: 'game', label: '今日游戏', title: f.game.label, text: f.game.text, meta: '玩完顺着线索读', url: f.game.url, action: '去玩' },
    ],
    lines: f.lineIds.map(id => daily.pools.lines.find(l => l.id === id)).filter(Boolean),
    week: daily.pools.themes.map(t => ({ ...t, active: false })),
    isFallback: true,
  }
}

export function getExploreLine(daily, id) { return daily.pools.lines.find(l => l.id === id) }
export function themeByDow(daily, dow) { return daily.pools.themes.find(t => t.dow === dow) }