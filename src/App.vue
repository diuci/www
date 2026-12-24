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
import { composeDay, fallbackDay, beijingDateKey } from './daily.mjs'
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
const kicker = computed(() => {
  if (isFallback.value) return '丢词夺理 · 中文游乐园'
  const d = day.value
  return `今日主题 · ${d.theme?.label || '每日新鲜'}`
})
const termLine = computed(() => {
  if (isFallback.value) return '每天换一组好玩的中文内容，不用注册，点开就能玩。'
  const d = day.value
  return `节气近「${d.term?.name || ''}」 · ${d.term?.pheno || ''}`
})
const dateBadge = computed(() => (isFallback.value ? '每天更新' : `${day.value.dateLabel} ${day.value.weekLabel}`))

// 学段：只影响愿望墙的先后顺序，全部存在本机 diuci.stage.v1，不上传。
const STAGE_KEY = 'diuci.stage.v1'
type StageId = 'all' | 'low' | 'high' | 'junior' | 'senior'
const stageOptions: { id: StageId; label: string }[] = [
  { id: 'all', label: '都看看' },
  { id: 'low', label: '小学低年级' },
  { id: 'high', label: '小学高年级' },
  { id: 'junior', label: '初中' },
  { id: 'senior', label: '高中' }
]
const stagePick = ref<StageId>('all')
function readStage() {
  try {
    const raw = localStorage.getItem(STAGE_KEY) || ''
    if (stageOptions.some(o => o.id === raw)) stagePick.value = raw as StageId
  } catch {}
}
function setStage(id: StageId) {
  stagePick.value = id
  try { localStorage.setItem(STAGE_KEY, id) } catch {}
}

type WishTile = { id: string; mark: string; label: string; hint: string; href: string; tone: 'xue' | 'zan' | 'dong' | 'wan' }
const wishTiles: WishTile[] = [
  { id: 'poem', mark: '诗', label: '读首诗', hint: '一千多首，挑一首顺眼的', href: 'https://k12.diuci.com/#all', tone: 'xue' },
  { id: 'story', mark: '故', label: '听故事', hint: '成语、历史、神话都有', href: 'https://ciju.diuci.com/gushi/', tone: 'zan' },
  { id: 'riddle', mark: '谜', label: '猜字谜', hint: '先猜，再翻谜底', href: 'https://zimi.diuci.com/', tone: 'dong' },
  { id: 'jiagu', mark: '甲', label: '画甲骨', hint: '看看三千年前的字长啥样', href: 'https://jiagu.diuci.com/', tone: 'dong' },
  { id: 'play', mark: '游', label: '玩一局', hint: '九款游戏，点开就玩', href: 'https://play.diuci.com/', tone: 'wan' },
  { id: 'quote', mark: '句', label: '找好句', hint: '写春天、写月亮都在这儿', href: 'https://ciju.diuci.com/', tone: 'zan' },
  { id: 'glyph', mark: '字', label: '认汉字', hint: '一个字一个故事', href: 'https://jiagu.diuci.com/stories/', tone: 'dong' },
  { id: 'lian', mark: '连', label: '连句子', hint: '把打乱的诗句排回原样', href: 'https://lian.diuci.com/', tone: 'wan' },
  { id: 'duilian', mark: '联', label: '对对联', hint: '上联下联对对碰', href: 'https://ciju.diuci.com/duilian/', tone: 'zan' },
  { id: 'jieqi', mark: '节', label: '看节气', hint: '二十四个节气在等你', href: 'https://k12.diuci.com/jieqi/', tone: 'xue' }
]
const STAGE_ORDER: Record<StageId, string[]> = {
  all: wishTiles.map(t => t.id),
  low: ['riddle', 'jiagu', 'play', 'story', 'glyph', 'poem', 'quote', 'lian', 'jieqi', 'duilian'],
  high: ['riddle', 'jiagu', 'story', 'poem', 'play', 'quote', 'lian', 'glyph', 'duilian', 'jieqi'],
  junior: ['poem', 'duilian', 'story', 'quote', 'riddle', 'play', 'glyph', 'lian', 'jiagu', 'jieqi'],
  senior: ['poem', 'duilian', 'story', 'quote', 'jieqi', 'lian', 'riddle', 'glyph', 'play', 'jiagu']
}
const orderedWishes = computed(() => {
  const order = STAGE_ORDER[stagePick.value] || STAGE_ORDER.all
  return order.map(id => wishTiles.find(t => t.id === id)).filter(Boolean) as WishTile[]
})

// 八个乐园：七个分站 + 主题探索包（每张卡整块可点）。
const stats: any = dailyData.stats || {}
const fmtN = (n: any) => Number(n || 0).toLocaleString('en-US')
const parks = computed(() => [
  { id: 'k12', tone: 'xue', mark: '诗', name: '学语文', line: '一首诗，一个小世界', meta: `${fmtN(stats.poems)} 篇古诗文`, href: 'https://k12.diuci.com/' },
  { id: 'ciju', tone: 'zan', mark: '句', name: '积累馆', line: '今天想说什么，这儿有一句', meta: `${fmtN(stats.ciju)} 条好词好句`, href: 'https://ciju.diuci.com/' },
  { id: 'jiagu', tone: 'dong', mark: '甲', name: '画甲骨', line: '看古文字，再亲手画一个', meta: `${stats.jiaguChars || 0} 个甲骨字`, href: 'https://jiagu.diuci.com/' },
  { id: 'zimi', tone: 'dong', mark: '谜', name: '猜字谜', line: '每日一谜，想猜就猜', meta: `${stats.riddles || 0} 篇字谜`, href: 'https://zimi.diuci.com/' },
  { id: 'handle', tone: 'dong', mark: '兜', name: '汉兜', line: '四字词、五言诗、七言诗都能猜', meta: '三种玩法', href: 'https://handle.diuci.com/' },
  { id: 'lian', tone: 'wan', mark: '连', name: '连词成句', line: '把打乱的诗句排回原样', meta: '1,191 句课文', href: 'https://lian.diuci.com/' },
  { id: 'play', tone: 'wan', mark: '游', name: '游戏乐园', line: '九款文字游戏，玩着玩着就会了', meta: `${stats.games || 9} 款游戏`, href: 'https://play.diuci.com/' },
  { id: 'topics', tone: 'xue', mark: '题', name: '主题探索包', line: '一个主题，六小步玩透它', meta: '24 个主题', href: '/topics/' }
])
const directions = [
  { id: 'xue', label: '读诗', desc: '读诗词', href: '/xue/' },
  { id: 'zan', label: '好句', desc: '说好句', href: '/zan/' },
  { id: 'dong', label: '汉字', desc: '写汉字', href: '/dong/' },
  { id: 'wan', label: '游戏', desc: '玩语文', href: '/wan/' }
]

// 接着上次：读取第一方 dc-learn 最近浏览或 /me/ 已导入档案（不跨子域读 ciju localStorage）。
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
onMounted(() => {
  syncDate()
  timer = window.setInterval(syncDate, 60000)
  window.addEventListener('focus', syncDate)
  readStage()
  syncContinue()
  window.addEventListener('dc:progress', syncContinue)
  window.addEventListener('storage', syncContinue)
})
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
  window.removeEventListener('focus', syncDate)
  window.removeEventListener('dc:progress', syncContinue)
  window.removeEventListener('storage', syncContinue)
})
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
          <span class="eyebrow"><span class="dot"></span>丢词夺理 · 中文游乐园</span>
          <p class="daily-kicker"><time class="daily-badge" :datetime="day.dateKey || undefined">{{ dateBadge }}</time><span>{{ kicker }}</span></p>
          <h1>{{ day.headline[0] }}</h1>
          <p class="hero-sub">{{ day.headline[1] }}</p>
          <p class="hero-p">{{ termLine }}</p>
          <div class="hero-btns">
            <a class="btn btn-p btn-lg" href="#today">今天玩什么 <span>→</span></a>
            <a class="btn btn-s" href="https://ciju.diuci.com/#random">手气不错 🎲</a>
          </div>
        </div>

        <div class="hero-collage daily-collage" aria-label="今日诗、字谜和甲骨卡片">
          <span class="doodle doodle-ring"></span>
          <span class="doodle doodle-cross"></span>
          <article v-for="(card, i) in day.hero" :key="card.kind" class="paper-card hero-card" :class="[posClass(card.kind), `hero-card-${card.kind}`]" :data-hero-kind="card.kind">
            <span class="tape"></span>
            <small>{{ card.label }} · 0{{ (Number(i) + 1) }}</small>
            <template v-if="card.kind === 'poem'">
              <b class="hero-card-t">{{ card.title }}</b>
              <blockquote>{{ card.text }}</blockquote>
              <footer class="paper-meta">{{ card.meta }}</footer>
            </template>
            <template v-else-if="card.kind === 'riddle'">
              <b class="hero-card-t">{{ card.title }}</b>
              <p>{{ card.text }}</p>
              <p class="card-hint">{{ card.meta }}</p>
            </template>
            <template v-else>
              <div class="oracle-mark">{{ card.title }}</div>
              <p>{{ card.text }}</p>
            </template>
            <a :href="card.url">{{ card.action }} <span>↗</span></a>
          </article>
          <span class="collage-caption">{{ isFallback ? '今日精选 · 每天换新' : '今天的中文乐园，营业中' }}</span>
        </div>
      </div>
    </header>

    <main class="dc-page-in" id="main-content" tabindex="-1">
      <section class="sec notes-section" id="today" aria-labelledby="notes-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">今 日 小 纸 条</span><h2 id="notes-title">今天的六张小纸条，<br>每一张都好玩</h2></div>
            <p>每天自动换一组：一首诗、一句好句、一个成语故事、一则字谜、一个甲骨字和一局游戏。点哪张都行。</p>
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
          <div class="today-strips">
            <div class="continue-strip" id="continue-reading">
              <span class="continue-icon" aria-hidden="true">续</span>
              <div class="continue-copy">
                <span class="sec-k">接 着 上 次</span>
                <template v-if="continueItem">
                  <b>{{ continueItem.title }}</b>
                  <p>{{ continueItem.site ? `来自「${continueItem.site}」` : '来自上次的浏览' }} · 只记在这台设备上</p>
                </template>
                <template v-else>
                  <b>你还没留下小脚印</b>
                  <p>随便点开一张小纸条，下次回来这里就会接着上次。</p>
                </template>
              </div>
              <div class="continue-actions">
                <a v-if="continueItem" class="btn btn-p" :href="continueItem.url">接着玩 <span>→</span></a>
                <a class="btn btn-s" href="/me/">我的小书箱</a>
              </div>
            </div>
            <a class="trail-strip" :href="day.trail?.url || '/explore/'">
              <span class="trail-strip-k">今日故事线</span>
              <b>{{ day.trail?.title }}</b>
              <span class="trail-strip-sub">{{ day.trail?.sub }} · 约 {{ day.trail?.mins }} 分钟</span>
              <i>走这条线 →</i>
            </a>
          </div>
        </div>
      </section>

      <section class="sec wish-section" id="wish" aria-labelledby="wish-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">我 想 找 …</span><h2 id="wish-title">你今天想玩点什么？</h2></div>
            <p>十扇小门，想去哪扇点哪扇。</p>
          </div>
          <div class="stage-bar" role="group" aria-label="我上几年级">
            <span class="stage-bar-k">我上：</span>
            <button v-for="opt in stageOptions" :key="opt.id" type="button" class="stage-chip" :class="{ on: stagePick === opt.id }" :aria-pressed="stagePick === opt.id ? 'true' : 'false'" @click="setStage(opt.id)">{{ opt.label }}</button>
          </div>
          <div class="wish-grid">
            <a v-for="w in orderedWishes" :key="w.id" class="wish-tile" :class="`wish-${w.tone}`" :href="w.href" :data-wish="w.id">
              <span class="wish-seal">{{ w.mark }}</span>
              <span class="wish-tx"><b>{{ w.label }}</b><small>{{ w.hint }}</small></span>
              <span class="wish-go" aria-hidden="true">→</span>
            </a>
          </div>
          <p class="wish-more">还没想好？<a class="text-link" href="/explore/">去探索中心随便逛逛 →</a> <a class="text-link" href="/topics/">24 个主题探索包 →</a> <a class="text-link" href="/search/">全站搜一搜 →</a></p>
        </div>
      </section>

      <section class="sec parks-section" id="parks" aria-labelledby="parks-title">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">八 个 乐 园</span><h2 id="parks-title">八个好玩的地方，<br>一扇门一个</h2></div>
            <p>不想挑也没关系，每一扇门后面都是点开就能玩的中文。</p>
          </div>
          <div class="park-grid">
            <a v-for="p in parks" :key="p.id" class="park-card" :class="`park-${p.tone}`" :href="p.href">
              <span class="park-seal">{{ p.mark }}</span>
              <span class="park-body">
                <b>{{ p.name }}</b>
                <span class="park-line">{{ p.line }}</span>
                <small>{{ p.meta }}</small>
              </span>
              <span class="park-go" aria-hidden="true">→</span>
            </a>
          </div>
          <nav class="dir-row" aria-label="四个方向总览">
            <span class="dir-row-k">按方向逛：</span>
            <a v-for="d in directions" :key="d.id" class="dir-link" :class="`dir-${d.id}`" :href="d.href"><i>{{ d.label }}</i><span>{{ d.desc }}</span><b>→</b></a>
          </nav>
        </div>
      </section>

      <section class="sec about-section" id="about">
        <div class="wrap about-line">
          <div><span class="sec-k">给 家 长 和 老 师</span><p>内容全部公版或自撰，来源、许可与免责都写在法律中心；想打印的玩学单也在这里。</p></div>
          <div class="about-links">
            <a class="text-link" href="/legal/">法律中心 →</a>
            <a class="text-link" href="/sheets/">玩学单 →</a>
            <a class="text-link" href="https://k12.diuci.com/guide">家长与老师 →</a>
          </div>
        </div>
      </section>
    </main>
  </template>

  <SiteFooter />
  <MobileTabBar current-site="home" :active-tab="pillar || undefined" />
</template>