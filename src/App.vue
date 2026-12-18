<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { SiteHeader, SiteFooter, MobileTabBar } from '../vendor/diuci-core/components/index.mjs'
import LegalView from './LegalView.vue'
import SearchView from './SearchView.vue'
import PillarView from './PillarView.vue'
import MeView from './MeView.vue'
import TopicsView from './TopicsView.vue'
import ExploreView from './ExploreView.vue'
import dailyRaw from './daily.json'
import { composeDay, fallbackDay, beijingDateKey, dayIndexFromKey, dateLabel } from './daily.mjs'
import { loadArchive, readLearnCookie } from '../vendor/diuci-core/runtime/progress.mjs'

withDefaults(defineProps<{ legal?: boolean; search?: boolean; pillar?: string; me?: boolean; topics?: boolean; topic?: string; explore?: boolean }>(), { legal: false, search: false, pillar: '', me: false, topics: false, topic: '', explore: false })

const dailyData: any = dailyRaw
const mounted = ref(false)
const todayKey = ref('')
let timer: number | undefined
function syncDate() {
  todayKey.value = beijingDateKey()
  mounted.value = true
}
const isFallback = computed(() => !mounted.value || !todayKey.value)
const day = computed<any>(() => (isFallback.value ? fallbackDay(dailyData) : composeDay(dailyData, todayKey.value)))

function posClass(kind: string) {
  return kind === 'poem' ? 'verse-card' : kind === 'riddle' ? 'riddle-card' : 'oracle-card'
}
function stepAction(step: any) {
  if (step.kind === 'story') return '去读故事 →'
  if (step.kind === 'idiom') return '看成语 →'
  if (step.kind === 'glyph') return '认这个字 →'
  return '去玩一局 →'
}
const kicker = computed(() => {
  if (isFallback.value) return '丢词夺理 · 大语文学习乐园 · 每日探索'
  const d = day.value
  return `${d.dateLabel} ${d.weekLabel} · 今日主题 · ${d.theme?.label || ''}`
})
const termLine = computed(() => {
  if (isFallback.value) return '每天换一组内容，不用注册，点开就能开始。'
  const d = day.value
  return `节气近${d.term?.name || ''} · ${d.term?.pheno || ''}`
})
const dateBadge = computed(() => (isFallback.value ? '每日更新' : `${day.value.dateLabel} ${day.value.weekLabel}`))

// 今日三步勾选与近 7 日足迹：只存本机 diuci.home.explore.v1，最多保留最近 14 天。
const EXPLORE_KEY = 'diuci.home.explore.v1'
type ExploreDay = { stepsDone?: number[]; trailSlug?: string }
const exploreState = ref<Record<string, ExploreDay>>({})
const exploreReady = ref(false)
function dayKeyOffset(key: string, offset: number) {
  const [y, m, d] = key.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + offset))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}
function readExplore(): Record<string, ExploreDay> {
  try {
    const raw = JSON.parse(localStorage.getItem(EXPLORE_KEY) || '{}')
    const out: Record<string, ExploreDay> = {}
    if (!raw || typeof raw !== 'object') return out
    const keys = Object.keys(raw).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-14)
    for (const k of keys) {
      const v = raw[k] || {}
      out[k] = { stepsDone: Array.isArray(v.stepsDone) ? v.stepsDone.filter((n: any) => [0, 1, 2].includes(Number(n))).map(Number) : [] }
    }
    return out
  } catch { return {} }
}
function syncExplore() { exploreState.value = readExplore(); exploreReady.value = true }
function saveExplore() {
  try { localStorage.setItem(EXPLORE_KEY, JSON.stringify(exploreState.value)) } catch {}
}
const doneSteps = computed<number[]>(() => (!isFallback.value && exploreState.value[day.value.dateKey]?.stepsDone) || [])
const doneCount = computed(() => doneSteps.value.length)
function stepDone(i: number) { return doneSteps.value.includes(i) }
function toggleStep(i: number) {
  if (isFallback.value) return
  const key = day.value.dateKey
  const cur = new Set(exploreState.value[key]?.stepsDone || [])
  if (cur.has(i)) cur.delete(i); else cur.add(i)
  const next: Record<string, ExploreDay> = { ...exploreState.value, [key]: { stepsDone: [...cur].sort() } }
  const kept: Record<string, ExploreDay> = {}
  for (const k of Object.keys(next).sort().slice(-14)) kept[k] = next[k]
  exploreState.value = kept
  saveExplore()
}
const hasExplore = computed(() => Object.values(exploreState.value).some(v => (v.stepsDone || []).length > 0))
function clearExplore() { exploreState.value = {}; try { localStorage.removeItem(EXPLORE_KEY) } catch {} }
const footprint = computed(() => {
  const baseKey = isFallback.value ? '' : day.value.dateKey
  const rows: any[] = []
  if (!baseKey) return rows
  for (let off = -6; off <= 0; off++) {
    const key = dayKeyOffset(baseKey, off)
    const n = (exploreState.value[key]?.stepsDone || []).length
    const label = `${dateLabel(key)}：完成 ${n}/3 步`
    rows.push({ key, n, label, short: key.slice(5).replace('-', '/'), today: off === 0 })
  }
  return rows
})
const tomorrowPreview = computed(() => {
  if (isFallback.value) return ''
  const next = composeDay(dailyData, dayKeyOffset(day.value.dateKey, 1))
  return `明天是「${next.theme.label}」：故事《${next.story.title}》、诗《${next.hero[0].title.replace(/[《》]/g, '')}》、甲骨「${next.hero[2].title}」`
})
const trailWeek = computed(() => {
  if (isFallback.value) return []
  const base = day.value.dateKey
  const pools = dailyData.pools
  return Array.from({ length: 7 }, (_, i) => {
    const key = dayKeyOffset(base, i)
    const idx = dayIndexFromKey(key)
    const t = pools.trails[idx % pools.trails.length]
    return { key, label: i === 0 ? '今天' : `${dateLabel(key)}`, title: t.title, sub: t.sub, url: t.url, isToday: i === 0 }
  })
})

// 继续上次：读取第一方 dc-learn 最近浏览或 /me/ 已导入档案（不跨子域读 ciju localStorage）。
const continueItem = ref<any>(null)
function syncContinue() {
  try {
    const cookie = readLearnCookie()
    const last = cookie && cookie.last
    if (last && last.u) {
      continueItem.value = { title: last.title || last.i || '上次的内容', url: last.u, site: last.s || '' }
      return
    }
    const archive = loadArchive() as any
    let best: any = null
    for (const [site, st] of Object.entries(archive.sites || {}) as any) {
      for (const r of (st.recent || [])) {
        if (r && r.url && (!best || (r.visitedAt || 0) > (best.visitedAt || 0))) best = { ...r, site }
      }
    }
    continueItem.value = best ? { title: best.title || best.id || '上次的内容', url: best.url, site: best.site || '' } : null
  } catch { continueItem.value = null }
}
function onStorage(e: StorageEvent) { if (e.key === EXPLORE_KEY) syncExplore() }

onMounted(() => {
  syncDate()
  timer = window.setInterval(syncDate, 60000)
  window.addEventListener('focus', syncDate)
  syncExplore()
  syncContinue()
  window.addEventListener('storage', onStorage)
  window.addEventListener('dc:progress', syncContinue)
})
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
  window.removeEventListener('focus', syncDate)
  window.removeEventListener('storage', onStorage)
  window.removeEventListener('dc:progress', syncContinue)
})

const stats: any = dailyData.stats || {}
const fmtN = (n: any) => Number(n || 0).toLocaleString('en-US')
const stage = stats.stages || {}

const pillars = computed(() => [
  { id: 'xue', no: '01', mark: '学', name: '学语文', blurb: '读诗词', desc: `${stats.poems || 0} 篇课内与课外古诗文，原文、注释、译文、赏析和背诵范围按学段排好，还配修辞、声律、文言词语、诗人小传、词牌格律与蒙学文化专题。`, meta: '学语文 · k12.diuci.com', href: '/xue/' },
  { id: 'zan', no: '02', mark: '攒', name: '积累馆', blurb: '说好句', desc: `${fmtN(stats.ciju)} 条公版好词好句，加歇后语 ${stats.xiehouyu} 条、成语典故 ${stats.chengyu} 个、故事馆 ${stats.gushi || 0} 篇故事、名言警句 ${stats.mingyan} 条、对联 ${stats.duilian} 副；按场景、心情、地点、作者与节气收拾停当。`, meta: '积累馆 · ciju.diuci.com', href: '/zan/' },
  { id: 'dong', no: '03', mark: '懂', name: '懂汉字', blurb: '写汉字', desc: '画甲骨看字形来处，猜字谜拆开部件，再用汉兜练语感。', meta: '画甲骨 · 猜字谜 · 汉兜', href: '/dong/' },
  { id: 'wan', no: '04', mark: '玩', name: '玩语文', blurb: '玩语文', desc: '连词成句把课文连起来，游戏乐园里有月冕、飞花令、成语接龙、歇后语配对、对联拼配与拆字合体。', meta: '游戏乐园 · 连词成句', href: '/wan/' }
])

const entries = computed(() => [
  {
    id: 'xue', mark: '学', blurb: '读诗词', href: '/xue/',
    links: [
      { label: '小学古诗文', note: `${stage['小学'] || 0} 篇`, href: 'https://k12.diuci.com/vol/小学/一年级上册' },
      { label: '初中古诗文', note: `${stage['初中'] || 0} 篇`, href: 'https://k12.diuci.com/vol/初中/七年级上册' },
      { label: '高中古诗文', note: `${stage['高中'] || 0} 篇`, href: 'https://k12.diuci.com/vol/高中/必修上册' },
      { label: '课外名篇', note: `${stage['课外'] || 0} 篇`, href: 'https://k12.diuci.com/vol/课外/唐诗' },
      { label: '文言词语与知识卡', note: '120 条', href: 'https://k12.diuci.com/wenyan/' }
    ]
  },
  {
    id: 'zan', mark: '攒', blurb: '说好句', href: '/zan/',
    links: [
      { label: '歇后语', note: `${stats.xiehouyu || 0} 条`, href: 'https://ciju.diuci.com/xiehouyu/' },
      { label: '成语典故', note: `${stats.chengyu || 0} 个`, href: 'https://ciju.diuci.com/chengyu/' },
      { label: '名言警句', note: `${stats.mingyan || 0} 条`, href: 'https://ciju.diuci.com/mingyan/' },
      { label: '对联库', note: `${stats.duilian || 0} 副`, href: 'https://ciju.diuci.com/duilian/' },
      { label: '故事馆', note: `${stats.gushi || 0} 篇故事`, href: 'https://ciju.diuci.com/gushi/' },
      { label: '每日好句 · 仿写', note: '今日一句', href: 'https://ciju.diuci.com/daily/' }
    ]
  },
  {
    id: 'dong', mark: '懂', blurb: '写汉字', href: '/dong/',
    links: [
      { label: '画甲骨', note: `${stats.jiaguChars || 0} 个甲骨字`, href: 'https://jiagu.diuci.com/' },
      { label: '猜字谜', note: '每日一谜', href: 'https://zimi.diuci.com/' },
      { label: '汉兜', note: '三种玩法', href: 'https://handle.diuci.com/' },
      { label: '字里小知识：休', note: '看古文字', href: 'https://jiagu.diuci.com/' },
      { label: '今日小挑战：三过其门', note: '猜一个字', href: 'https://zimi.diuci.com/' }
    ]
  },
  {
    id: 'wan', mark: '玩', blurb: '玩语文', href: '/wan/',
    links: [
      { label: '月冕', note: '旗舰游戏', href: 'https://play.diuci.com/lost-moon/' },
      { label: '连词成句', note: '连一句诗', href: 'https://lian.diuci.com/' },
      { label: '游戏乐园', note: '游戏卡片中心', href: 'https://play.diuci.com/' }
    ]
  }
])

const statPills = computed(() => [
  { n: fmtN(stats.poems), t: '篇古诗文' },
  { n: fmtN(stats.ciju), t: '条公版好句' },
  { n: fmtN(stats.jiaguChars), t: '个甲骨字' },
  { n: fmtN(stats.stories), t: '篇字源故事' },
])

const siteMap = [
  { href: 'https://k12.diuci.com/', label: '学语文', note: '读诗词' },
  { href: 'https://ciju.diuci.com/', label: '积累馆', note: '说好句' },
  { href: 'https://jiagu.diuci.com/', label: '画甲骨', note: '写汉字' },
  { href: 'https://zimi.diuci.com/', label: '猜字谜', note: '写汉字' },
  { href: 'https://handle.diuci.com/', label: '汉兜', note: '写汉字' },
  { href: 'https://lian.diuci.com/', label: '连词成句', note: '玩语文' },
  { href: 'https://play.diuci.com/', label: '游戏乐园', note: '玩语文' },
  { href: '/legal/', label: '法律与版权', note: '来源 · 许可 · 隐私' }
]
</script>

<template>
  <SiteHeader current-site="home" />
  <LegalView v-if="legal" />
  <SearchView v-else-if="search" />
  <MeView v-else-if="me" />
  <TopicsView v-else-if="topics || topic" :slug="topic" />
  <ExploreView v-else-if="explore" />
  <PillarView v-else-if="pillar" :pillar="pillar" />
  <template v-else>
    <header class="hero daily-hero" :style="{ '--day-accent': day.theme?.accent || 'var(--cinnabar)' }" :data-date="day.dateKey || ''">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <span class="eyebrow"><span class="dot"></span>丢词夺理 · 大语文学习乐园</span>
          <p class="daily-kicker"><time class="daily-badge" :datetime="day.dateKey || undefined">{{ dateBadge }}</time><span>{{ kicker }}</span></p>
          <h1>{{ day.headline[0] }}</h1>
          <p class="hero-sub">{{ day.headline[1] }}</p>
          <p class="hero-p">{{ termLine }}</p>
          <div class="hero-btns">
            <a class="btn btn-p" href="#today-quest">开始今天的三步 <span>→</span></a>
            <a class="btn btn-s" href="/explore/">探索中心</a>
          </div>
          <div class="hero-quick">
            <span>想直接开始？</span>
            <a href="https://k12.diuci.com/">学古诗文</a>
            <a href="https://ciju.diuci.com/#random">找一句</a>
            <a href="https://zimi.diuci.com/">猜字谜</a>
            <a href="https://jiagu.diuci.com/">画甲骨</a>
            <a href="/search/">全站搜一搜</a>
          </div>
        </div>

        <div class="hero-collage daily-collage" aria-label="今日诗、字谜和甲骨卡片">
          <span class="doodle doodle-ring"></span>
          <span class="doodle doodle-cross"></span>
          <article v-for="(card, i) in day.hero" :key="card.kind" class="paper-card hero-card" :class="[posClass(card.kind), `hero-card-${card.kind}`]" :data-hero-kind="card.kind">
            <span class="tape"></span>
            <small>{{ card.label }} · 0{{ (Number(i) + 1) }}</small>
            <template v-if="card.kind === 'poem'">
              <h2>{{ card.title }}</h2>
              <blockquote>{{ card.text }}</blockquote>
              <footer class="paper-meta">{{ card.meta }}</footer>
            </template>
            <template v-else-if="card.kind === 'riddle'">
              <h2>{{ card.title }}</h2>
              <p>{{ card.text }}</p>
              <p class="card-hint">{{ card.meta }}</p>
            </template>
            <template v-else>
              <div class="oracle-mark">{{ card.title }}</div>
              <p>{{ card.text }}</p>
            </template>
            <a :href="card.url">{{ card.action }} <span>↗</span></a>
          </article>
          <span class="collage-caption">{{ isFallback ? '每日探索 · 编辑精选' : '今天的中文乐园，营业中' }}</span>
        </div>
      </div>
    </header>

    <main class="dc-page-in" id="main-content" tabindex="-1">
      <section class="sec quest-section" id="today-quest" aria-labelledby="quest-title" :style="{ '--day-accent': day.theme?.accent || 'var(--cinnabar)' }">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">今 日 探 索</span><h2 id="quest-title">今天的语文，<br>分三步走完</h2></div>
            <p>{{ isFallback ? '页面准备好后，这里会换成今天的三步：读一个故事、记一个成语或认一个字，再玩一局。' : `今天主题是「${day.theme?.label}」：${day.theme?.tagline} ${day.quest.title}，全程约 ${day.quest.totalMinutes} 分钟。` }}</p>
          </div>
          <div class="quest-meter">
            <span class="quest-count">今日已完成 <b>{{ doneCount }}</b> / 3 步</span>
            <div class="footprints" role="group" aria-label="近 7 日探索足迹">
              <span v-for="f in footprint" :key="f.key" class="footprint" :class="{ 'has': f.n > 0, 'full': f.n >= 3, 'is-today': f.today }" :title="f.label" :aria-label="f.label" tabindex="0"><i>{{ f.short }}</i></span>
            </div>
            <button v-if="hasExplore" type="button" class="link-btn" data-clear-explore @click="clearExplore">清空本机足迹</button>
          </div>
          <div class="quest-grid">
            <article v-for="(step, i) in day.quest.steps" :key="step.kind + step.title" class="quest-card" :class="[`step-${step.kind}`, { 'is-done': stepDone(Number(i)) }]" :data-step-kind="step.kind">
              <div class="quest-card-head">
                <span class="quest-no">0{{ Number(i) + 1 }}</span>
                <button type="button" class="quest-check" :class="{ 'is-on': stepDone(Number(i)) }" :aria-pressed="stepDone(Number(i))" :aria-label="`${stepDone(Number(i)) ? '已完成' : '标记完成'}：${step.label} ${step.title}`" @click="toggleStep(Number(i))">{{ stepDone(Number(i)) ? '✓ 已完成' : '标记完成' }}</button>
              </div>
              <a class="quest-link" :href="step.url">
                <span class="quest-label">{{ step.label }} · {{ step.meta }}</span>
                <h3>{{ step.title }}</h3>
                <p class="quest-text">{{ step.text }}</p>
                <p class="quest-reason">{{ step.reason }}</p>
                <span class="quest-go">{{ stepAction(step) }}</span>
              </a>
            </article>
          </div>
          <div v-if="doneCount === 3" class="quest-complete" role="status">
            <div><b>今天的三步走完了！</b><p>明天会换成新的一组内容：{{ tomorrowPreview }}。</p></div>
            <div class="quest-complete-actions"><a class="btn btn-p" href="https://ciju.diuci.com/gushi/">去故事馆继续读 <span>→</span></a><a class="btn btn-s" href="/me/">打开学习档案</a></div>
          </div>
          <p v-else-if="doneCount > 0" class="quest-tip">已完成 {{ doneCount }} / 3 步，剩下的可以接着来；勾选只记在这台设备上。</p>
          <p v-else class="quest-tip">做完一步就点一下「标记完成」，刷新也不会丢；勾选只记在这台设备上。</p>
        </div>
      </section>

      <section class="sec trail-section" id="today-trail" aria-labelledby="trail-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">今 日 故 事 线</span><h2 id="trail-title">从一篇故事出发，<br>走一条完整的路</h2></div>
            <p>七条故事线每天轮换，同一条路可以分几天慢慢走；读过的故事，故事馆会帮你记着。<a class="text-link" href="/explore/#routes">看全部 7 条路线 →</a></p>
          </div>
          <div class="trail-panel">
            <div class="trail-head">
              <span class="trail-tag">今日故事线 · 第 {{ day.trail.no }} / {{ dailyData.pools.trails.length }} 条</span>
              <h3>{{ day.trail.title }}</h3>
              <p class="trail-sub">{{ day.trail.sub }}</p>
              <p class="trail-intro">{{ day.trail.intro }}</p>
              <div class="trail-meta"><span>共 {{ day.trail.steps.length }} 站</span><span>约 {{ day.trail.mins }} 分钟</span></div>
              <a class="btn btn-p" :href="day.trail.url">走完整条路线 <span>→</span></a>
            </div>
            <ol class="trail-steps">
              <li v-for="(st, i) in day.trail.steps" :key="st.slug">
                <a :href="st.url">
                  <span class="trail-step-no">{{ Number(i) + 1 }}</span>
                  <span class="trail-step-body"><b>{{ st.title }}</b><span>{{ st.hook }}</span><small>{{ st.kind }} · {{ st.era }} · 约 {{ st.min }} 分钟</small></span>
                  <span class="trail-step-go">→</span>
                </a>
              </li>
            </ol>
          </div>
          <div v-if="trailWeek.length" class="trail-week" aria-label="未来七天故事线日历">
            <span class="trail-week-label">未来七天故事线</span>
            <div class="trail-week-list">
              <a v-for="w in trailWeek" :key="w.key" class="trail-week-day" :class="{ 'is-today': w.isToday }" :href="w.url" :title="w.sub">
                <span>{{ w.label }}</span><b>{{ w.title }}</b>
              </a>
            </div>
          </div>
          <p v-else class="trail-week-fallback">七条路线每天轮换，页面准备好后会显示今天和未来六天的路线；也可以直接去 <a class="text-link" href="/explore/#routes">探索中心看全部路线 →</a></p>
        </div>
      </section>

      <section class="sec notes-section" id="today" aria-labelledby="notes-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">今 日 小 纸 条</span><h2 id="notes-title">六格小纸条，<br>今天的内容都在这儿</h2></div>
            <p>按北京时间每天自动换一组：一首诗、一句好句、一个成语故事、一则字谜、一个甲骨字和一局游戏。<a class="text-link" href="/topics/">24 个主题学习包 →</a> <a class="text-link" href="/me/">我的学习档案 →</a> <a class="text-link" href="/explore/">探索中心 →</a></p>
          </div>
          <div class="daily-notes-grid">
            <a v-for="n in day.notes" :key="n.kind" class="daily-note" :class="`note-${n.kind}`" :href="n.url" :data-note-kind="n.kind">
              <span class="note-tag">{{ n.label }}</span>
              <b class="note-title">{{ n.title }}</b>
              <p>{{ n.text }}</p>
              <span class="note-meta">{{ n.meta }}</span>
              <span class="note-go">{{ n.action }} →</span>
            </a>
          </div>
        </div>
      </section>

      <section class="sec week-section" id="theme-week" aria-labelledby="week-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">七 日 主 题</span><h2 id="week-title">一周七天，<br>每天换一种读法</h2></div>
            <p>从周一到周日，字源、诗文、故事、人物、游戏、亲子共读和一周回看轮着来。今天是「{{ day.theme?.label || '每日探索' }}」。<a class="text-link" href="/explore/#themes">看七日怎么玩 →</a></p>
          </div>
          <div class="week-grid">
            <a v-for="t in day.week" :key="t.id" class="week-card" :class="{ 'is-today': t.active }" :style="{ '--th': t.accent }" :href="`/explore/#theme-${t.id}`">
              <span class="week-dow">周{{ '一二三四五六日'[t.dow - 1] }}</span>
              <b>{{ t.label }}</b>
              <span class="week-tag">{{ t.tagline }}</span>
              <em v-if="t.active">今天</em>
            </a>
          </div>
        </div>
      </section>

      <section class="sec lines-section" id="story-lines" aria-labelledby="lines-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">更 多 故 事 线</span><h2 id="lines-title">五条主题路线，<br>顺着兴趣慢慢走</h2></div>
            <p>每条路线把 4–5 个页面串成一条线，点进去就能一站一站读下去。<a class="text-link" href="/explore/#lines">去探索中心看全部 →</a></p>
          </div>
          <div class="continue-strip" id="continue-reading">
            <span class="continue-icon" aria-hidden="true">续</span>
            <div class="continue-copy">
              <span class="sec-k">接 着 上 次</span>
              <template v-if="continueItem">
                <b>继续上次：{{ continueItem.title }}</b>
                <p>{{ continueItem.site ? `来自「${continueItem.site}」的最近浏览` : '来自本机最近浏览' }} · 记录只存在这台设备上</p>
              </template>
              <template v-else>
                <b>还没有最近浏览记录</b>
                <p>在任一站点读一篇、玩一局，这里会接着上次；也可以到学习档案汇总各站进度。</p>
              </template>
            </div>
            <div class="continue-actions">
              <a v-if="continueItem" class="btn btn-p" :href="continueItem.url">继续上次 <span>→</span></a>
              <a class="btn btn-s" href="/me/">我的学习档案</a>
              <a v-if="!continueItem" class="btn btn-s" href="https://ciju.diuci.com/gushi/">去故事馆</a>
            </div>
          </div>
          <div class="line-grid">
            <article v-for="line in day.lines" :key="line.id" class="line-card">
              <h3>{{ line.title }}</h3>
              <p>{{ line.blurb }}</p>
              <ul>
                <li v-for="s in line.stops" :key="s.url"><a :href="s.url"><b>{{ s.title }}</b><span>{{ s.text }}</span></a></li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section class="sec explore-cta-section" id="explore-cta">
        <div class="wrap explore-cta-box">
          <div>
            <span class="sec-k">探 索 中 心</span>
            <h2>不知道读什么？从主题、故事线或七日主题挑一个入口。</h2>
          </div>
          <div class="explore-cta-links">
            <a class="btn btn-p" href="/explore/">进探索中心 <span>→</span></a>
            <a class="btn btn-s" href="/topics/">24 个主题学习包</a>
            <a class="btn btn-s" href="/sheets/">打印学习单</a>
          </div>
        </div>
      </section>

      <section class="sec pillars-section" id="pillars">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">四 个 支 柱</span><h2>读、攒、懂、玩，<br>总有一条路适合今天</h2></div>
            <p>四个支柱、八个站点，一个中文乐园。先选一个方向走进去，或者直接挑上面的今日内容开始。</p>
          </div>
          <div class="pillar-grid">
            <a v-for="pillar in pillars" :key="pillar.id" class="pillar-card" :class="`pillar-card-${pillar.id}`" :href="pillar.href">
              <span class="pillar-card-top"><span class="pillar-card-no">{{ pillar.no }}</span><span class="pillar-card-seal">{{ pillar.mark }}</span></span>
              <span class="pillar-card-title"><b>{{ pillar.name }}</b><small>{{ pillar.blurb }}</small></span>
              <span class="pillar-card-desc">{{ pillar.desc }}</span>
              <span class="pillar-card-foot"><small>{{ pillar.meta }}</small><span class="pillar-card-go">走进去 →</span></span>
            </a>
          </div>
        </div>
      </section>

      <section class="sec entries-section" id="contents">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">按 内 容 直 入</span><h2>想读诗、找句、猜字，<br>还是直接开玩？</h2></div>
            <p>不想先选站点？直接告诉语文，今天想做什么。</p>
          </div>
          <div class="entry-grid">
            <div v-for="col in entries" :key="col.id" class="entry-col" :class="`entry-col-${col.id}`">
              <a class="entry-head" :href="col.href"><span class="entry-mark">{{ col.mark }}</span><b>{{ col.blurb }}</b><i>→</i></a>
              <ul class="entry-list">
                <li v-for="link in col.links" :key="link.href + link.label"><a :href="link.href"><span>{{ link.label }}</span><em>{{ link.note }}</em></a></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section class="sec map-section" id="map">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">全 站 地 图</span><h2>八个站点，一个中文乐园</h2></div>
            <p>顶部和底部随时可以换乘；每个站点负责一件小而确定的事。</p>
          </div>
          <nav class="site-map" aria-label="全站地图">
            <a v-for="site in siteMap" :key="site.href" :href="site.href">
              <span class="site-map-name">{{ site.label }}<small>{{ site.note }}</small></span>
              <span class="site-map-go">↗</span>
            </a>
          </nav>
        </div>
      </section>

      <section class="sec about-section" id="about">
        <div class="wrap about-line">
          <div><span class="sec-k">给 家 长 和 老 师</span><h2>内容有出处，使用有边界。</h2></div>
          <p>本站不是出版社、学校或教育机构。内容来源、许可、隐私与免责统一放在法律中心。</p>
          <a class="text-link" href="/legal/">查看法律中心 <span>→</span></a>
        </div>
      </section>
    </main>
  </template>

  <SiteFooter />
  <MobileTabBar current-site="home" :active-tab="pillar || undefined" />
</template>