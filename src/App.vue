<script setup lang="ts">
import { SiteHeader, SiteFooter, MobileTabBar } from '../vendor/diuci-core/components/index.mjs'
import LegalView from './LegalView.vue'
import SearchView from './SearchView.vue'
import PillarView from './PillarView.vue'

withDefaults(defineProps<{ legal?: boolean; search?: boolean; pillar?: string }>(), { legal: false, search: false, pillar: '' })

const pillars = [
  { id: 'xue', no: '01', mark: '学', name: '学语文', blurb: '读诗词', desc: '500 篇课内与课外古诗文，原文、注释、译文、赏析和背诵范围按学段排好，还配修辞、声律、文言词语与语言知识卡。', meta: '学语文 · k12.diuci.com', href: '/xue/' },
  { id: 'zan', no: '02', mark: '攒', name: '积累馆', blurb: '说好句', desc: '6,217 条公版好词好句，加歇后语 500 条、成语典故 150 个、名言警句 200 条、对联 120 副；按场景、心情、地点、作者与节气收拾停当。', meta: '积累馆 · ciju.diuci.com', href: '/zan/' },
  { id: 'dong', no: '03', mark: '懂', name: '懂汉字', blurb: '写汉字', desc: '画甲骨看字形来处，猜字谜拆开部件，再用汉兜练语感。', meta: '画甲骨 · 猜字谜 · 汉兜', href: '/dong/' },
  { id: 'wan', no: '04', mark: '玩', name: '玩语文', blurb: '玩语文', desc: '连词成句把课文连起来，游戏乐园里月冕和更多文字游戏等着。', meta: '游戏乐园 · 连词成句', href: '/wan/' }
]

const notes = [
  { type: '今日一句', text: '行到水穷处，坐看云起时。', meta: '王维 ·《终南别业》', href: '/search/?q=行到水穷处' },
  { type: '字里小知识', text: '“休”字，像一个人靠在树旁歇一会儿。', meta: '去画甲骨，看看古文字', href: 'https://jiagu.diuci.com/' },
  { type: '今日小挑战', text: '三过其门，打一个字。', meta: '先想一想，再去看谜底', href: 'https://zimi.diuci.com/' }
]

const entries = [
  {
    id: 'xue', mark: '学', blurb: '读诗词', href: '/xue/',
    links: [
      { label: '小学古诗文', note: '109 篇', href: 'https://k12.diuci.com/vol/小学/一年级上册' },
      { label: '初中古诗文', note: '121 篇', href: 'https://k12.diuci.com/vol/初中/七年级上册' },
      { label: '高中古诗文', note: '83 篇', href: 'https://k12.diuci.com/vol/高中/必修上册' },
      { label: '课外名篇', note: '187 篇', href: 'https://k12.diuci.com/vol/课外/唐诗' },
      { label: '文言词语与知识卡', note: '120 条', href: 'https://k12.diuci.com/wenyan/' }
    ]
  },
  {
    id: 'zan', mark: '攒', blurb: '说好句', href: '/zan/',
    links: [
      { label: '歇后语', note: '500 条', href: 'https://ciju.diuci.com/xiehouyu/' },
      { label: '成语典故', note: '150 个', href: 'https://ciju.diuci.com/chengyu/' },
      { label: '名言警句', note: '200 条', href: 'https://ciju.diuci.com/mingyan/' },
      { label: '对联库', note: '120 副', href: 'https://ciju.diuci.com/duilian/' },
      { label: '每日好句 · 仿写', note: '今日一句', href: 'https://ciju.diuci.com/daily/' }
    ]
  },
  {
    id: 'dong', mark: '懂', blurb: '写汉字', href: '/dong/',
    links: [
      { label: '画甲骨', note: '261 个甲骨字', href: 'https://jiagu.diuci.com/' },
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
]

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
  <PillarView v-else-if="pillar" :pillar="pillar" />
  <template v-else>
    <header class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <span class="eyebrow"><span class="dot"></span>丢词夺理 · 大语文学习乐园</span>
          <h1>读诗词，写汉字，<br>说好句，<span class="accent">玩语文。</span></h1>
          <p class="hero-sub">四个支柱，八个站点，一个中文乐园。</p>
          <p class="hero-p">从课本里的古诗文出发：把字写明白，把句子攒起来，把语文玩进去。不用注册，点开就能开始。</p>
          <div class="hero-btns">
            <a class="btn btn-p" href="#pillars">看看四个支柱 <span>→</span></a>
            <a class="btn btn-s" href="/search/">全站搜一搜</a>
          </div>
          <div class="hero-quick">
            <span>想直接开始？</span>
            <a href="https://k12.diuci.com/">学古诗文</a>
            <a href="https://ciju.diuci.com/#random">找一句</a>
            <a href="https://zimi.diuci.com/">猜字谜</a>
            <a href="https://jiagu.diuci.com/">画甲骨</a>
          </div>
        </div>

        <div class="hero-collage" aria-label="字谜、诗句和甲骨卡片">
          <span class="doodle doodle-ring"></span>
          <span class="doodle doodle-cross"></span>
          <article class="paper-card riddle-card">
            <span class="tape"></span>
            <small>字谜卡 · 01</small>
            <h2>三过其门</h2>
            <p>打一个字</p>
            <a href="https://zimi.diuci.com/">去看看谜底 <span>↗</span></a>
          </article>
          <article class="paper-card verse-card">
            <span class="tape"></span>
            <small>诗句卡 · 02</small>
            <blockquote>明月出天山，<br>苍茫云海间。</blockquote>
            <footer>李白 ·《关山月》</footer>
          </article>
          <article class="paper-card oracle-card">
            <span class="tape"></span>
            <small>甲骨卡 · 03</small>
            <div class="oracle-mark">休</div>
            <p>一个人，在树旁休息。</p>
            <a href="https://jiagu.diuci.com/">动笔画一画 <span>↗</span></a>
          </article>
          <span class="collage-caption">今天的中文乐园，营业中</span>
        </div>
      </div>
    </header>

    <main class="dc-page-in" id="main">
      <section class="sec pillars-section" id="pillars">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">四 个 支 柱</span><h2>读、攒、懂、玩，<br>总有一条路适合今天</h2></div>
            <p>四个支柱、八个站点，一个中文乐园。先选一个方向走进去，或者往下翻翻今天的小纸条。</p>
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

      <section class="sec notes-section" id="today">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">今 天 的 小 纸 条</span><h2>随便抽一张，看看写着什么</h2></div>
            <p>一句诗、一个古文字、一个小谜题，都能让今天不太一样。</p>
          </div>
          <div class="note-grid">
            <a v-for="note in notes" :key="note.type" :href="note.href" class="note-card">
              <span class="note-pin"></span>
              <small>{{ note.type }}</small>
              <p>{{ note.text }}</p>
              <footer><span>{{ note.meta }}</span><b>打开看看 →</b></footer>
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
          <p>本站由个人维护，不是出版社或学校。来源、许可、隐私和免责统一放在法律中心。</p>
          <a class="text-link" href="/legal/">查看法律中心 <span>→</span></a>
        </div>
      </section>
    </main>
  </template>

  <SiteFooter />
  <MobileTabBar current-site="home" :active-tab="pillar || undefined" />
</template>