<script setup lang="ts">
import { SiteHeader, SiteFooter, MobileTabBar } from '../vendor/diuci-core/components/index.mjs'
import LegalView from './LegalView.vue'
import SearchView from './SearchView.vue'

withDefaults(defineProps<{ legal?: boolean; search?: boolean }>(), { legal: false, search: false })

const paths = [
  { no: '01', mark: '谜', title: '猜一个字', desc: '从谜面里找线索，练会拆字、联想和表达。', meta: '每日字谜 · 解字台 · 字谜工坊', href: 'https://zimi.diuci.com/' },
  { no: '02', mark: '甲', title: '画一个甲骨', desc: '看今天的汉字，动笔试着写它古老的样子。', meta: '临摹 · 描红 · 自由画', href: 'https://jiagu.diuci.com/' },
  { no: '03', mark: '连', title: '连一句诗', desc: '把打乱的汉字连成课本里的句子，边玩边复习。', meta: '连字 · 排序 · 每日课文', href: 'https://lian.diuci.com/' },
  { no: '04', mark: '兜', title: '破一关汉兜', desc: '四字词、五言诗、七言诗，跟着拼音线索猜答案。', meta: '三种玩法 · 十次机会', href: 'https://handle.diuci.com/' },
  { no: '05', mark: '游', title: '守一次月冕', desc: '发射甲骨字弹，在像素庭院里来一场文字闯关。', meta: '甲骨突围 · 生存射击', href: 'https://play.diuci.com/lost-moon/' }
]

const moods = [
  { label: '想家', href: 'https://ciju.diuci.com/scenes/', note: '找一句思念' },
  { label: '开心', href: 'https://ciju.diuci.com/moods/', note: '把高兴写下来' },
  { label: '有点累', href: 'https://ciju.diuci.com/moods/', note: '读一句温柔的话' },
  { label: '想朋友', href: 'https://ciju.diuci.com/scenes/', note: '让句子替你说' },
  { label: '准备考试', href: '/search/?q=考试', note: '搜古诗文和加油句' },
  { label: '随便逛逛', href: 'https://ciju.diuci.com/#random', note: '让今天偶遇一句' }
]

const stages = [
  { name: '小学', count: 109, detail: '一年级到六年级', href: 'https://k12.diuci.com/poems/小学/一年级上册/咏鹅' },
  { name: '初中', count: 121, detail: '七年级到九年级', href: 'https://k12.diuci.com/poems/初中/七年级上册/观沧海' },
  { name: '高中', count: 83, detail: '必修到选择性必修', href: 'https://k12.diuci.com/poems/高中/必修上册/劝学' }
]

const notes = [
  { type: '今日一句', text: '行到水穷处，坐看云起时。', meta: '王维 ·《终南别业》', href: '/search/?q=行到水穷处' },
  { type: '字里小知识', text: '“休”字，像一个人靠在树旁歇一会儿。', meta: '去画甲骨，看看古文字', href: 'https://jiagu.diuci.com/' },
  { type: '今日小挑战', text: '三过其门，打一个字。', meta: '先想一想，再去看谜底', href: 'https://zimi.diuci.com/' }
]

const siteMap = [
  { href: 'https://k12.diuci.com/', label: '学古诗' },
  { href: 'https://ciju.diuci.com/', label: '好词好句' },
  { href: 'https://jiagu.diuci.com/', label: '画甲骨' },
  { href: 'https://lian.diuci.com/', label: '连词成句' },
  { href: 'https://zimi.diuci.com/', label: '猜谜' },
  { href: 'https://handle.diuci.com/', label: '汉兜' },
  { href: 'https://play.diuci.com/', label: '游戏乐园' },
  { href: '/legal/', label: '法律与版权' }
]
</script>

<template>
  <SiteHeader current-site="home" />
  <LegalView v-if="legal" />
  <SearchView v-else-if="search" />
  <template v-else>
    <header class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <span class="eyebrow"><span class="dot"></span>313 篇古诗文 · 7,910 条好词好句 · 八站联动</span>
          <h1>把中文，玩成<br>今天的<span class="accent">小惊喜。</span></h1>
          <p class="hero-sub">猜一个字，画一个甲骨，连一句诗。</p>
          <p class="hero-p">也可以什么都不玩，只找一句刚好懂你的话。这里没有标准路线，跟着好奇心走就好。</p>
          <div class="hero-btns">
            <a class="btn btn-p" href="#paths">今天玩什么 <span>→</span></a>
            <a class="btn btn-s" href="/search/">全站搜一搜</a>
          </div>
          <div class="hero-quick">
            <span>想直接开始？</span>
            <a href="https://zimi.diuci.com/">猜字谜</a>
            <a href="https://jiagu.diuci.com/">画甲骨</a>
            <a href="https://ciju.diuci.com/#random">找一句</a>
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
      <section class="sec mood-section" id="moods">
        <div class="wrap mood-layout">
          <div class="mood-intro">
            <span class="sec-k">按 心 情 找</span>
            <h2>心里有句话，<br>还没说出来？</h2>
            <p>从此刻的感觉出发，去好词好句里挑一句适合自己的。</p>
            <a class="text-link" href="https://ciju.diuci.com/">去词句站逛逛 <span>→</span></a>
          </div>
          <div class="mood-cloud">
            <a v-for="mood in moods" :key="mood.label" :href="mood.href">
              <b>{{ mood.label }}</b><span>{{ mood.note }}</span><i>↗</i>
            </a>
          </div>
        </div>
      </section>

      <section class="sec path-section" id="paths">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">按 玩 法 逛</span><h2>五种玩法，五种脑洞</h2></div>
            <p>不用注册，点开就能玩。今天想动哪一根脑筋，自己选。</p>
          </div>
          <div class="path-list">
            <a v-for="park in paths" :key="park.href" :href="park.href" class="path-row">
              <span class="path-no">{{ park.no }}</span>
              <span class="path-mark">{{ park.mark }}</span>
              <span class="path-copy"><b>{{ park.title }}</b><span>{{ park.desc }}</span><small>{{ park.meta }}</small></span>
              <span class="path-arrow">→</span>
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

      <section class="sec study-section" id="study">
        <div class="wrap study-layout">
          <div class="study-intro">
            <span class="sec-k">按 课 本 学</span>
            <h2>课本里的朋友，<br>都在这里。</h2>
            <p>小学到高中，原文、注释、译文、赏析和背诵范围按册次排好。</p>
            <div class="study-links">
              <a href="https://k12.diuci.com/recite">背诵清单</a>
              <a href="https://k12.diuci.com/print">A4 打印版</a>
              <a href="https://k12.diuci.com/guide">家长指南</a>
            </div>
          </div>
          <div class="stage-track">
            <a v-for="stage in stages" :key="stage.name" :href="stage.href">
              <span class="stage-count">{{ stage.count }}</span>
              <span class="stage-name">{{ stage.name }}<small>{{ stage.detail }}</small></span>
              <span class="stage-line"><i></i></span>
              <span class="stage-arrow">→</span>
            </a>
          </div>
        </div>
      </section>

      <section class="sec map-section" id="map">
        <div class="wrap">
          <div class="section-heading split-heading">
            <div><span class="sec-k">全 站 地 图</span><h2>想去哪个角落，都顺路</h2></div>
            <p>八个站点，一个中文乐园。顶部和底部随时可以换乘。</p>
          </div>
          <nav class="site-map" aria-label="全站地图">
            <a v-for="site in siteMap" :key="site.href" :href="site.href">{{ site.label }}<span>↗</span></a>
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
  <MobileTabBar current-site="home" />
</template>
