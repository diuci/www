<script setup lang="ts">
import { SiteHeader, SiteFooter, MobileTabBar } from '../vendor/diuci-core/components/index.mjs'
import LegalView from './LegalView.vue'
import SearchView from './SearchView.vue'

withDefaults(defineProps<{ legal?: boolean; search?: boolean }>(), { legal: false, search: false })

const stages = [
  { name: '小学', count: 109, detail: '一年级到六年级', href: 'https://k12.diuci.com/poems/小学/一年级上册/咏鹅', bars: 6 },
  { name: '初中', count: 121, detail: '七年级到九年级', href: 'https://k12.diuci.com/poems/初中/七年级上册/观沧海', bars: 4 },
  { name: '高中', count: 83, detail: '必修到选择性必修', href: 'https://k12.diuci.com/poems/高中/必修上册/劝学', bars: 3 }
]

const paths = [
  { href: 'https://zimi.diuci.com/', icon: '谜', style: 'e-a i-a', title: '爱猜谜', desc: '每日一字谜，练会拆字；还能自己出谜，把挑战发给朋友。', tags: ['每日字谜', '解字台'], action: '去猜一个' },
  { href: 'https://jiagu.diuci.com/', icon: '甲', style: 'e-c i-c', title: '爱画字', desc: '看今天的汉字，动笔试着写它的甲骨形，像画画一样认识字源。', tags: ['画甲骨', '猜古字'], action: '去画一个' },
  { href: 'https://lian.diuci.com/', icon: '连', style: 'e-f i-f', title: '爱连诗', desc: '把打乱的汉字重新连成课本里的句子，边玩边复习。', tags: ['连字', '排序'], action: '去连一句' },
  { href: 'https://handle.diuci.com/', icon: '兜', style: 'e-e i-e', title: '爱挑战', desc: '根据拼音、声母和韵母猜成语、五言和七言，今天能破几关？', tags: ['汉兜', '拼音线索'], action: '去破一关' },
  { href: 'https://play.diuci.com/lost-moon/', icon: '游', style: 'e-g i-g', title: '爱闯关', desc: '发射甲骨字弹，守住月冕庭院；字越复杂，火力越强。', tags: ['甲骨突围', '生存射击'], action: '去守月冕' }
]

const moods = [
  { label: '想家、想朋友', href: 'https://ciju.diuci.com/scenes/', icon: '家', style: 'm-a', desc: '找一句替你说思念的话。' },
  { label: '开心、想庆祝', href: 'https://ciju.diuci.com/moods/', icon: '喜', style: 'm-b', desc: '把高兴写得更有意思。' },
  { label: '失落、需要鼓励', href: 'https://ciju.diuci.com/moods/', icon: '勇', style: 'm-c', desc: '读一句让自己重新振作的话。' },
  { label: '深夜还没睡', href: 'https://ciju.diuci.com/scenes/', icon: '夜', style: 'm-d', desc: '给睡不着的心一点陪伴。' },
  { label: '正在准备考试', href: '/search/?q=考试', icon: '学', style: 'm-e', desc: '搜古诗文，也搜一句加油。' },
  { label: '随便来一句', href: 'https://ciju.diuci.com/#random', icon: '句', style: 'm-f', desc: '让今天偶然遇见一句好话。' }
]

const surprises = [
  { href: 'https://zimi.diuci.com/', icon: '谜', title: '今日字谜', note: '每天一个新谜面' },
  { href: 'https://jiagu.diuci.com/', icon: '甲', title: '今日甲骨', note: '画一个古文字' },
  { href: 'https://lian.diuci.com/', icon: '连', title: '今日连词', note: '连一篇课本句子' },
  { href: 'https://handle.diuci.com/', icon: '兜', title: '今日汉兜', note: '猜一个成语或诗句' },
  { href: 'https://ciju.diuci.com/#random', icon: '句', title: '随机好句', note: '看看会遇见谁' },
  { href: 'https://play.diuci.com/lost-moon/', icon: '游', title: '遗失月冕', note: '来一场甲骨突围' }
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
        <div>
          <span class="eyebrow"><span class="dot"></span>313 篇古诗文 · 11,340 条好词好句 · 八站联动</span>
          <h1>今天，想怎么<br><span class="accent">玩中文？</span></h1>
          <p class="hero-sub">猜一个字，画一个甲骨，连一句诗。</p>
          <p class="hero-p">也可以什么也不玩，只找一句刚好懂你的话。跟着心情走，今天的中文乐园由你挑。</p>
          <div class="hero-btns">
            <a class="btn btn-p" href="#paths">按玩法逛逛 <span>→</span></a>
            <a class="btn btn-s" href="/search/">全站搜一搜</a>
          </div>
          <div class="hero-stats">
            <div class="stat"><b>313</b><span>篇古诗文</span></div>
            <div class="stat"><b>11,340</b><span>条好词好句</span></div>
            <div class="stat"><b>8</b><span>个乐园入口</span></div>
          </div>
        </div>
        <div class="hero-art" aria-label="猜谜、好词好句和游戏卡片">
          <span class="ink-splat sp-1"></span><span class="ink-splat sp-2"></span>
          <article class="card card-1"><div class="card-t">猜一个字</div><div class="card-a">字谜 · 解字台</div><div class="card-l">三过其门<br>打一个字</div><div class="card-g">点开就有答案</div></article>
          <article class="card card-2"><div class="card-t">找一句此刻</div><div class="card-a">好词好句</div><div class="card-l">想家的时候<br>读哪一句？</div><div class="card-g">按心情慢慢找</div></article>
          <article class="card card-3"><div class="card-t">画一个甲骨</div><div class="card-a">画甲骨</div><div class="card-l">今天的汉字<br>古时候怎么写？</div><div class="card-g">动笔就会画</div></article>
        </div>
      </div>
    </header>

    <main class="dc-page-in" id="main">
      <section class="sec" id="paths">
        <div class="wrap">
          <div class="sec-head rv"><span class="sec-k">按 玩 法 逛</span><h2>你今天想动哪一根脑筋？</h2><p class="sec-p">爱猜、爱画、爱连、爱挑战，都可以直接开始，不用先注册。</p></div>
          <div class="cards">
            <a v-for="park in paths" :key="park.href" class="entry rv" :class="park.style" :href="park.href">
              <div class="entry-ico" :class="park.style.split(' ')[1]">{{ park.icon }}</div>
              <h3>{{ park.title }}</h3><p>{{ park.desc }}</p>
              <div><span v-for="tag in park.tags" :key="tag" class="tag">{{ tag }}</span></div>
              <span class="entry-go">{{ park.action }} →</span>
            </a>
          </div>
        </div>
      </section>

      <section class="sec" id="moods">
        <div class="wrap">
          <div class="sec-head rv"><span class="sec-k">按 心 情 找</span><h2>心里有句话，但还没说出来？</h2><p class="sec-p">先从此刻的感觉出发，再去好词好句里挑一句适合自己的。</p></div>
          <div class="duo mood-grid">
            <a v-for="mood in moods" :key="mood.label" class="mini rv" :href="mood.href">
              <div class="mini-i" :class="mood.style">{{ mood.icon }}</div>
              <div><h4>{{ mood.label }}</h4><p>{{ mood.desc }}</p></div>
            </a>
          </div>
        </div>
      </section>

      <section class="sec" id="stages">
        <div class="wrap">
          <div class="sec-head rv"><span class="sec-k">按 课 本 学</span><h2>今天的课文，从这里开始</h2><p class="sec-p">小学到高中，原文、注释、译文、赏析和背诵范围都按册次排好。</p></div>
          <div class="stages">
            <a v-for="stage in stages" :key="stage.name" class="stage rv" :href="stage.href">
              <div class="stage-n">{{ stage.count }}</div><div class="stage-l">{{ stage.name }}</div><div class="stage-c">{{ stage.detail }}</div>
              <div class="stage-bars"><i v-for="n in stage.bars" :key="n" class="f"></i></div><span class="stage-go">去看{{ stage.name }}篇目 →</span>
            </a>
          </div>
          <div class="study-links rv"><a href="https://k12.diuci.com/recite">背诵清单</a><a href="https://k12.diuci.com/print">A4 打印版</a><a href="https://k12.diuci.com/guide">家长指南</a></div>
        </div>
      </section>

      <section class="sec" id="surprise">
        <div class="wrap">
          <div class="sec-head rv"><span class="sec-k">今 天 随 便 逛</span><h2>不想选？让乐园替你挑一个</h2><p class="sec-p">每天都有新题，也有随时能玩的小关卡。</p></div>
          <div class="surprise-grid">
            <a v-for="item in surprises" :key="item.href" class="surprise rv" :href="item.href"><span>{{ item.icon }}</span><div><b>{{ item.title }}</b><small>{{ item.note }}</small></div><i>→</i></a>
          </div>
        </div>
      </section>

      <section class="sec" id="map">
        <div class="wrap">
          <div class="sec-head rv"><span class="sec-k">全 站 地 图</span><h2>想直接找哪个站，也从这里走</h2></div>
          <nav class="site-map rv" aria-label="全站地图"><a v-for="site in siteMap" :key="site.href" :href="site.href">{{ site.label }}<span>→</span></a></nav>
        </div>
      </section>

      <section class="sec" id="about">
        <div class="wrap"><div class="legal rv"><div class="legal-t">给家长和老师</div><p class="legal-lead">本站由个人维护，不是出版社或学校。内容来源、许可、隐私和免责统一放在主站法律中心。</p><div class="legal-foot"><a href="/legal/">查看法律中心</a><a href="https://github.com/diuci/k12-chinese-poetry/issues">纠错与建议</a></div></div></div>
      </section>
    </main>
  </template>

  <SiteFooter />
  <MobileTabBar current-site="home" />
</template>
