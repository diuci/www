<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import dailyRaw from './daily.json'
import exploreTrailsRaw from './explore-trails.json'
import { composeDay, beijingDateKey, dowFromKey, themeByDow } from './daily.mjs'

const dailyData: any = dailyRaw
const todayKey = ref('')
onMounted(() => { todayKey.value = beijingDateKey() })
const todayDow = computed(() => (todayKey.value ? dowFromKey(todayKey.value) : 0))
const todayDay = computed<any>(() => (todayKey.value ? composeDay(dailyData, todayKey.value) : null))
const todayTerm = computed(() => {
  const d = todayDay.value
  if (!d) return ''
  return dailyData.pools.terms.find((t: any) => t.name === d.term?.name)?.name || d.term?.name || ''
})

// 每天主题各取一个固定样例日期（2026-01-05 是周一），展示这一类日子怎么读。
const sampleDays = computed(() => dailyData.pools.themes.map((t: any) => {
  const base = Date.UTC(2026, 0, 5 + (t.dow - 1))
  const dt = new Date(base)
  const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
  return { theme: t, sample: composeDay(dailyData, key) }
}))
const lines = computed(() => dailyData.pools.lines)
const trails = computed(() => exploreTrailsRaw)
const stepUrl = (slug: string) => `https://ciju.diuci.com/gushi/${slug}/`
const terms = computed(() => dailyData.pools.terms)
const weekdayText = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

// 按兴趣找、按时间找：全部是静态深链，无 JS 也能直接点。
const interests = [
  { id: 'story', icon: '故', title: '想读故事', tone: 'story',
    links: [
      { label: '今日故事', hint: '每天轮换一个短故事', href: 'https://ciju.diuci.com/gushi/' },
      { label: '全部故事', hint: '按时代、主题、人物挑', href: 'https://ciju.diuci.com/gushi/quanbu/' },
      { label: '毛遂自荐', hint: '战国 · 约 3 分钟', href: 'https://ciju.diuci.com/gushi/mao-sui-zi-jian/' },
      { label: '完璧归赵', hint: '蔺相如与和氏璧', href: 'https://ciju.diuci.com/gushi/wan-bi-gui-zhao/' }
    ] },
  { id: 'poem', icon: '诗', title: '想读诗', tone: 'poem',
    links: [
      { label: '静夜思', hint: '小学 · 最熟悉的思乡诗', href: 'https://k12.diuci.com/poems/小学/一年级下册/静夜思' },
      { label: '春晓', hint: '小学 · 春天早晨的声音', href: 'https://k12.diuci.com/poems/小学/一年级下册/春晓' },
      { label: '水调歌头', hint: '初中 · 月亮与人间', href: 'https://k12.diuci.com/poems/初中/九年级上册/水调歌头' },
      { label: '二十四节气', hint: '跟着节气读诗', href: 'https://k12.diuci.com/jieqi/' }
    ] },
  { id: 'glyph', icon: '字', title: '想认字', tone: 'glyph',
    links: [
      { label: '日', hint: '太阳的圆与一点光', href: 'https://jiagu.diuci.com/stories/ri/' },
      { label: '山', hint: '三座山峰并在一起', href: 'https://jiagu.diuci.com/stories/shan/' },
      { label: '水', hint: '一条河分出几股水流', href: 'https://jiagu.diuci.com/stories/shui/' },
      { label: '画甲骨字库', hint: '261 个字与 150 篇字源故事', href: 'https://jiagu.diuci.com/' }
    ] },
  { id: 'play', icon: '玩', title: '想玩游戏', tone: 'play',
    links: [
      { label: '猜字谜', hint: '每日一谜', href: 'https://zimi.diuci.com/' },
      { label: '飞花令', hint: '用“月”字接一轮诗', href: 'https://play.diuci.com/feihua/?zi=%E6%9C%88' },
      { label: '成语接龙', hint: '首尾相接', href: 'https://play.diuci.com/chengyu/' },
      { label: '连词成句', hint: '把古诗连完整', href: 'https://lian.diuci.com/' }
    ] },
  { id: 'write', icon: '写', title: '想动笔写', tone: 'write',
    links: [
      { label: '可打印玩学单', hint: '12 套字帖与阅读单', href: '/sheets/' },
      { label: '故事阅读单', hint: '读完画一画、写一写', href: '/sheets/' },
      { label: '主题探索包', hint: '24 个主题 · 六个小任务', href: '/topics/' },
      { label: '文学史时间线', hint: '把读过的放回时间里', href: '/literature/' }
    ] }
]
const timeRoutes = [
  { min: '5', unit: '分钟', title: '课间喘口气', desc: '读一个故事，或猜一则谜、认一个字，随手就能完成。', tone: 'green',
    steps: [
      { label: '读《毛遂自荐》', href: 'https://ciju.diuci.com/gushi/mao-sui-zi-jian/' },
      { label: '猜今日字谜', href: 'https://zimi.diuci.com/' },
      { label: '认甲骨字「日」', href: 'https://jiagu.diuci.com/stories/ri/' }
    ] },
  { min: '15', unit: '分钟', title: '玩透一个小主题', desc: '跟着一个主题探索包走完六小步，或读完一条四站路线。', tone: 'gold',
    steps: [
      { label: '挑一个主题探索包', href: '/topics/' },
      { label: '走「战国风云」路线', href: 'https://ciju.diuci.com/gushi/lu/trail-zhanguo-fengyun/' },
      { label: '来一局飞花令', href: 'https://play.diuci.com/feihua/' }
    ] },
  { min: '30', unit: '分钟', title: '沉下来读一整条线', desc: '走完一条五站故事线，再用玩学单或描红把收获写下来。', tone: 'blue',
    steps: [
      { label: '读「楚汉风云」五站', href: 'https://ciju.diuci.com/gushi/lu/trail-chuhan-fengyun/' },
      { label: '打印故事阅读单', href: '/sheets/' },
      { label: '画一组甲骨文描红', href: 'https://jiagu.diuci.com/' }
    ] }
]
</script>

<template>
  <header class="explore-hero">
    <div class="wrap">
      <span class="dc-kicker">探索中心</span>
      <h1>按日、按周、按线找内容</h1>
      <p class="hero-sub">每天六张小纸条，一周七个主题日，加五条故事线和七条故事馆路线。</p>
      <div class="hero-btns">
        <a class="btn btn-p" href="/#today">回首页看今天的六张小纸条 <span>→</span></a>
        <a class="btn btn-s" href="/topics/">24 个主题探索包</a>
        <a class="btn btn-s" href="/search/">全站搜一搜</a>
      </div>
      <div class="explore-today-card" aria-live="polite">
        <template v-if="todayDay">
          <div class="explore-today-main">
            <span class="sec-k">今 天 · {{ todayDay.dateLabel }} {{ todayDay.weekLabel }}</span>
            <h2>{{ todayDay.theme.label }}<em v-if="todayTerm"> · 近{{ todayTerm }}</em></h2>
            <p>{{ todayDay.theme.tagline }}</p>
          </div>
          <div class="explore-today-links">
            <div>
              <span class="sec-k">今 日 故 事 线</span>
              <b>{{ todayDay.trail.title }}</b>
              <a class="text-link" :href="todayDay.trail.url">打开今天的故事线 →</a>
            </div>
            <a class="btn btn-p" href="/#today">去看今天的小纸条 <span>→</span></a>
          </div>
        </template>
        <template v-else>
          <div class="explore-today-main">
            <span class="sec-k">今 天</span>
            <h2>每天都有一个新的主题日</h2>
            <p>回到首页，就能看到今天的三张纸卡、六张小纸条和轮换故事线。</p>
          </div>
          <a class="btn btn-p" href="/#today">去首页看今天 <span>→</span></a>
        </template>
      </div>
    </div>
  </header>

  <main class="dc-page-in explore-main" id="main-content" tabindex="-1">
    <section class="sec" id="how">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">三 种 逛 法</span><h2>按日、按周、按线，<br>哪种顺手用哪种</h2></div>
          <p>每天的内容按北京时间自动更换，不用注册，也不记录你是谁；觉得哪条线有意思，就顺着往下点。</p>
        </div>
        <div class="explore-methods">
          <article class="method-card">
            <span class="method-no">01</span>
            <h3>按日 · 今天的六张小纸条</h3>
            <p>首页每天摆好一首诗、一则字谜、一个甲骨字，加六张小纸条和一条轮换故事线：读一个、猜一个、画一个，点哪张都能直接玩起来。</p>
            <a class="text-link" href="/#today">回首页看今天 →</a>
          </article>
          <article class="method-card">
            <span class="method-no">02</span>
            <h3>按周 · 七日主题</h3>
            <p>周一字源日、周二诗文日、周三故事日、周四人物日、周五游戏日、周六亲子共读日、周日一周回看。每天换一种读法。</p>
            <a class="text-link" href="#themes">看七日主题 →</a>
          </article>
          <article class="method-card">
            <span class="method-no">03</span>
            <h3>按线 · 故事线与路线</h3>
            <p>五条跨站主题线（诗文、人物、字源、成语、玩法），加故事馆七条完整路线；一站读完，点下一站继续。</p>
            <a class="text-link" href="#lines">看故事线 →</a>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="interest">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">按 兴 趣 找</span><h2>今天想读什么，<br>按心情挑一个</h2></div>
          <p>不想按日子走，就从兴趣出发。每一类都给 4 个具体页面，点开就能读、能玩、能写。</p>
        </div>
        <div class="explore-interests">
          <article v-for="it in interests" :key="it.id" class="interest-card" :class="`tone-${it.tone}`">
            <header><span class="interest-icon" aria-hidden="true">{{ it.icon }}</span><h3>{{ it.title }}</h3></header>
            <ul>
              <li v-for="l in it.links" :key="l.href"><a :href="l.href"><b>{{ l.label }}</b><span>{{ l.hint }}</span></a></li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="time">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">按 时 间 找</span><h2>有 5 分钟，<br>还是有半小时？</h2></div>
          <p>时间多就多读一点，时间少就读一个故事。不用攒进度，随时停下都算数。</p>
        </div>
        <div class="explore-times">
          <article v-for="t in timeRoutes" :key="t.min" class="time-card" :class="`time-${t.tone}`">
            <div class="time-badge"><b>{{ t.min }}</b><span>{{ t.unit }}</span></div>
            <h3>{{ t.title }}</h3>
            <p>{{ t.desc }}</p>
            <ul>
              <li v-for="(s, i) in t.steps" :key="s.href"><a :href="s.href"><span>0{{ i + 1 }}</span><b>{{ s.label }}</b><i aria-hidden="true">→</i></a></li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="themes">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">七 日 主 题</span><h2>一周七天，<br>每天换一种读法</h2></div>
          <p>下面是每一类主题日的样例内容，点进去就能直接读；首页当天会换成当天的组合，并标出「今天」。</p>
        </div>
        <div class="explore-themes">
          <article v-for="item in sampleDays" :key="item.theme.id" :id="`theme-${item.theme.id}`" class="explore-theme-card" :class="{ 'is-today': todayDow === item.theme.dow }" :style="{ '--th': item.theme.accent }">
            <header>
              <span class="week-dow">{{ weekdayText[item.theme.dow - 1] }}<em v-if="todayDow === item.theme.dow">今天</em></span>
              <h3>{{ item.theme.label }}</h3>
              <p>{{ item.theme.tagline }}</p>
            </header>
            <ol class="theme-steps">
              <li v-for="(step, i) in item.sample.quest.steps" :key="step.kind + step.title">
                <a :href="step.url"><span>{{ (Number(i) + 1) }}</span><b>{{ step.label }}：{{ step.title }}</b></a>
              </li>
            </ol>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="lines">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">五 条 主 题 线</span><h2>顺着兴趣，<br>跨站读下去</h2></div>
          <p>每条线都把几站内容串成一串，按顺序读或挑一站进都可以。</p>
        </div>
        <div class="line-grid">
          <article v-for="line in lines" :key="line.id" class="line-card" :id="`line-${line.id}`">
            <h3>{{ line.title }}</h3>
            <p>{{ line.blurb }}</p>
            <ul>
              <li v-for="(s, i) in line.stops" :key="s.url"><a :href="s.url"><span class="line-no">0{{ (Number(i) + 1) }}</span><b>{{ s.title }}</b><span>{{ s.text }}</span></a></li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="jieqi">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">节 气 时 令 线</span><h2>跟着二十四节气，<br>读诗、认字、过日子</h2></div>
          <p>每个节气一页：它是什么意思、有哪些物候、适合读哪首诗。今天近哪个节气，页面会标出来。</p>
        </div>
        <div class="explore-terms">
          <a v-for="t in terms" :key="t.name" class="term-chip" :class="{ 'is-now': todayTerm === t.name }" :href="t.url">
            <b>{{ t.name }}</b><span>{{ t.start }} 前后</span><em v-if="todayTerm === t.name">当前</em>
          </a>
        </div>
        <p class="explore-terms-note"><a class="text-link" href="https://k12.diuci.com/jieqi/">进入二十四节气专题 →</a></p>
      </div>
    </section>

    <section class="sec" id="routes">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">故 事 馆 阅 读 路 线</span><h2>一站一站，<br>把故事读成串</h2></div>
          <p>共 {{ trails.length }} 条路线：首页每天轮换一条，其余也都可以随时从头走，或从上次读过的地方接着来。</p>
        </div>
        <div class="explore-routes">
          <article v-for="t in trails" :key="t.id" class="explore-route-card">
            <header>
              <span class="route-tag">故事线</span>
              <h3>{{ t.title }}</h3>
              <p>{{ t.sub }}</p>
              <small>共 {{ t.steps.length }} 站 · 约 {{ t.mins }} 分钟</small>
            </header>
            <ol class="route-steps">
              <li v-for="(st, i) in t.steps" :key="st.slug"><a :href="stepUrl(st.slug)"><span>{{ (Number(i) + 1) }}</span><b>{{ st.title }}</b><small>{{ st.kind }} · 约 {{ st.min }} 分钟</small></a></li>
            </ol>
            <a class="text-link" :href="t.url">打开这条路线 →</a>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="tools">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">更 多 入 口</span><h2>想按主题逛、打印，<br>还是看看小书箱？</h2></div>
          <p>所有入口都不用注册，足迹只存在本机浏览器里。</p>
        </div>
        <nav class="explore-links" aria-label="更多探索入口">
          <a href="/#today">今日六张小纸条</a>
          <a href="#interest">按兴趣找</a>
          <a href="#time">按时间找</a>
          <a href="#jieqi">节气时令线</a>
          <a href="/topics/">24 个主题探索包</a>
          <a href="/literature/">文学史时间线</a>
          <a href="/classics/">名著导读</a>
          <a href="/sheets/">打印玩学单</a>
          <a href="/me/">我的小书箱</a>
          <a href="/search/">全站搜一搜</a>
          <a href="https://ciju.diuci.com/gushi/">故事馆</a>
          <a href="https://jiagu.diuci.com/">画甲骨</a>
          <a href="https://play.diuci.com/">游戏乐园</a>
        </nav>
      </div>
    </section>
  </main>
</template>