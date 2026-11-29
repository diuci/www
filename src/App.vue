<script setup lang="ts">
import { SiteHeader, SiteFooter, MobileTabBar } from '../vendor/diuci-core/components/index.mjs'

const stages = [
  { name: '小学', count: 109, detail: '一年级到六年级', href: 'https://k12.diuci.com/poems/小学/一年级上册/咏鹅.html', bars: 6 },
  { name: '初中', count: 121, detail: '七年级到九年级', href: 'https://k12.diuci.com/poems/初中/七年级上册/观沧海.html', bars: 4 },
  { name: '高中', count: 83, detail: '必修到选择性必修', href: 'https://k12.diuci.com/poems/高中/必修上册/劝学.html', bars: 3 }
]

const parks = [
  { href: 'https://k12.diuci.com/', icon: '诗', style: 'e-a i-a', title: '学古诗', desc: '按课本整理原文、注释、译文、赏析和背诵范围，小学到高中都能直接查。', tags: ['313 篇', '按册次', '含译文'], action: '开始阅读' },
  { href: 'https://ciju.diuci.com/', icon: '句', style: 'e-b i-b', title: '好词好句', desc: '按场景、心情、地点和作者找一句此刻能用的话，带出处复制，也能朗读。', tags: ['11,340 条', '按处境找', '一键复制'], action: '找一句此刻' },
  { href: 'https://jiagu.diuci.com/', icon: '甲', style: 'e-c i-c', title: '画甲骨', desc: '看今天的汉字，再动笔试着写它的甲骨文字形，在游戏里认识字源。', tags: ['每日一字', '自由练习'], action: '开始画字' },
  { href: 'https://lian.diuci.com/', icon: '连', style: 'e-f i-f', title: '连词成句', desc: '把打乱的汉字重新连成课本里的句子，找回一首诗，也复习一遍背诵。', tags: ['每日课文', '连字 + 排序'], action: '开始连词' },
  { href: 'https://zimi.diuci.com/', icon: '谜', style: 'e-d i-d', title: '猜谜', desc: '每日字谜、自由练习和谜书阅读，从谜面猜到答案，也读懂答案背后的拆解。', tags: ['每日谜题', '谜书阅读'], action: '开始猜谜' },
  { href: 'https://handle.diuci.com/', icon: '兜', style: 'e-e i-e', title: '汉兜', desc: '每天一个成语，根据拼音、声母和韵母提示逐步猜出答案。', tags: ['每日成语', '拼音提示'], action: '开始猜字' },
  { href: 'https://play.diuci.com/', icon: '游', style: 'e-g i-g', title: '游戏乐园', desc: '从遗失月冕开始，用甲骨字弹、诗词和汉字玩法打开中文游戏乐园。', tags: ['首个游戏', '甲骨字弹'], action: '去玩乐园' }
]

const situations = [
  { label: '开心与成就', href: 'https://ciju.diuci.com/scenes/' },
  { label: '送别与重逢', href: 'https://ciju.diuci.com/scenes/' },
  { label: '思念与故乡', href: 'https://ciju.diuci.com/scenes/' },
  { label: '旅行与远方', href: 'https://ciju.diuci.com/places/' },
  { label: '失落与鼓励', href: 'https://ciju.diuci.com/moods/' },
  { label: '夜晚与安静', href: 'https://ciju.diuci.com/moods/' }
]
</script>

<template>
  <SiteHeader current-site="home" />
  <header class="hero">
    <div class="wrap hero-grid">
      <div>
        <span class="eyebrow"><span class="dot"></span>313 篇古诗文 · 11,340 条好词好句 · 八站联动</span>
        <h1>学古诗<br>也<span class="accent">找好句</span></h1>
        <p class="hero-sub">读一读，找一找，<b>再用一用</b>。</p>
        <p class="hero-p">对着课本学原文，也对着此刻找一句能真正用的话。学习、表达和文字游戏，在同一个中文乐园里。</p>
        <div class="hero-btns">
          <a class="btn btn-p" href="https://k12.diuci.com/">去学古诗 <span>→</span></a>
          <a class="btn btn-s" href="https://ciju.diuci.com/">找一句此刻</a>
          <a class="btn btn-s" href="#parks">去玩乐园</a>
        </div>
        <div class="hero-stats">
          <div class="stat"><b>313</b><span>课文篇目</span></div>
          <div class="stat"><b>11,340</b><span>好词好句</span></div>
          <div class="stat"><b>8</b><span>统一站点</span></div>
          <div class="stat"><b>24</b><span>二十四节气</span></div>
        </div>
      </div>
      <div class="hero-art" aria-label="古诗文与好词好句卡片">
        <span class="ink-splat sp-1"></span><span class="ink-splat sp-2"></span>
        <article class="card card-1"><div class="card-t">静夜思</div><div class="card-a">唐 · 李白</div><div class="card-l">床前明月光<br>疑是地上霜</div><div class="card-g">小学 一年级下册</div></article>
        <article class="card card-2"><div class="card-t">登鹳雀楼</div><div class="card-a">唐 · 王之涣</div><div class="card-l">白日依山尽<br>黄河入海流</div><div class="card-g">小学 二年级上册</div></article>
        <article class="card card-3"><div class="card-t">此刻，说句好的</div><div class="card-a">好词好句</div><div class="card-l">按处境找一句<br>带出处复制</div><div class="card-g">11,340 条可选</div></article>
      </div>
    </div>
  </header>

  <main class="dc-page-in" id="main">
    <section class="sec" id="parks">
      <div class="wrap">
        <div class="sec-head rv"><span class="sec-k">七 个 分 站</span><h2>学内容，也玩中文</h2><p class="sec-p">两个内容工具负责读与表达，五个游戏站负责练与玩。每个域名独立运行，核心与视觉保持一致。</p></div>
        <div class="cards">
          <a v-for="park in parks" :key="park.href" class="entry rv" :class="park.style" :href="park.href">
            <div class="entry-ico" :class="park.style.split(' ')[1]">{{ park.icon }}</div>
            <h3>{{ park.title }}</h3><p>{{ park.desc }}</p>
            <div><span v-for="tag in park.tags" :key="tag" class="tag">{{ tag }}</span></div>
            <span class="entry-go">{{ park.action }} →</span>
          </a>
        </div>
      </div>
    </section>

    <section class="sec" id="situations" style="padding-top:0">
      <div class="wrap">
        <div class="sec-head rv"><span class="sec-k">按 此 刻 找</span><h2>不是背一句，是用一句</h2><p class="sec-p">开心、送别、思念、旅行、失落、夜晚——先从处境出发，再去好词好句站找适合表达的那一句。</p></div>
        <div class="duo">
          <a v-for="item in situations" :key="item.label" class="mini rv" :href="item.href"><div class="mini-i m-a">句</div><div><h4>{{ item.label }}</h4><p>进入好词好句站，按具体场景、心情或地点继续筛选。</p></div></a>
        </div>
      </div>
    </section>

    <section class="sec" id="stages" style="padding-top:0">
      <div class="wrap">
        <div class="sec-head rv"><span class="sec-k">按 课 本 排</span><h2>三个学段，都对得上</h2><p class="sec-p">313 篇古诗文按小学、初中、高中整理，每篇标清年级、册次和背诵范围。</p></div>
        <div class="stages">
          <a v-for="stage in stages" :key="stage.name" class="stage rv" :href="stage.href"><div class="stage-n">{{ stage.count }}</div><div class="stage-l">{{ stage.name }}</div><div class="stage-c">{{ stage.detail }}</div><div class="stage-bars"><i v-for="n in stage.bars" :key="n" class="f"></i></div><span class="stage-go">去看{{ stage.name }}篇目 →</span></a>
        </div>
      </div>
    </section>

    <section class="sec" id="parents" style="padding-top:0">
      <div class="wrap">
        <div class="sec-head rv"><span class="sec-k">给 大 人</span><h2>家长和老师</h2></div>
        <div class="duo">
          <a class="mini rv" href="https://k12.diuci.com/guide.html"><div class="mini-i m-a">家</div><div><h4>家长指南</h4><p>怎么用这些内容陪孩子读、怎么判断背诵范围、常见误区。</p></div></a>
          <a class="mini rv" href="https://k12.diuci.com/print.html"><div class="mini-i m-b">印</div><div><h4>打印版全部篇目</h4><p>313 篇按学段册次排好，打印出来就能用。</p></div></a>
        </div>
      </div>
    </section>

    <section class="sec" id="about" style="padding-top:0">
      <div class="wrap">
        <div class="legal rv">
          <div class="legal-t">关于内容和版权</div>
          <p class="legal-lead">古诗文与好词好句分别记录来源和授权边界。能公开追溯的内容，都会把出处、许可和纠错入口摆出来。</p>
          <div class="legal-grid">
            <div class="lic"><h5><span class="sw sw-pub"></span>古诗文原文 · 公有领域</h5><p>313 篇古诗文原文逐篇记录来源与公版依据，注释、译文和赏析另行标注许可。</p></div>
            <div class="lic"><h5><span class="sw sw-cc"></span>好词好句 · 逐条标注</h5><p>古典、近现代和外国引文分别记录作者、作品与来源；代码采用 MIT，原创编排与注释按页面说明授权。</p></div>
          </div>
          <div class="legal-foot"><a href="https://github.com/diuci/k12-chinese-poetry/blob/main/PROVENANCE.md">古诗文来源台账</a><a href="https://k12.diuci.com/sources.html">站点来源页</a><a href="https://github.com/diuci/k12-chinese-poetry/issues">纠错与贡献</a></div>
        </div>
      </div>
    </section>
  </main>

  <SiteFooter current-site="home" left-html='<a href="/">丢词夺理 diuci.com</a> · 313 篇古诗文 · 11,340 条好词好句 · 代码 MIT ·' />
  <MobileTabBar current-site="home" />
</template>
