<script setup lang="ts">
import { computed } from 'vue'

type PillarId = 'xue' | 'zan' | 'dong' | 'wan'

interface PillarEntry {
  mark: string
  title: string
  desc: string
  meta: string
  href: string
}

interface Pillar {
  id: PillarId
  no: string
  mark: string
  kicker: string
  title: string
  sub: string
  lead: string
  primary: { label: string; href: string }
  secondary: { label: string; href: string }
  stats: { n: string; t: string }[]
  secK: string
  secTitle: string
  secNote: string
  entries: PillarEntry[]
  roadK: string
  roadTitle: string
  roadmap: string[]
}

const props = defineProps<{ pillar: string }>()

const pillars: Record<PillarId, Pillar> = {
  xue: {
    id: 'xue',
    no: '01',
    mark: '学',
    kicker: '第一支柱 · 学 · 读诗词',
    title: '读诗词，<br>先把课本读厚。',
    sub: '学语文 · 古诗文 · 背诵 · 打印',
    lead: '课内 313 篇必背古诗文按学段一册一册排好，另有 187 篇课外名篇扩展阅读；原文、注释、译文、赏析和背诵范围都在，还配修辞、声律、文言词语与语言知识卡。读进去，背下来，再慢慢长成自己的话。',
    primary: { label: '去学语文', href: 'https://k12.diuci.com/' },
    secondary: { label: '背诵清单', href: 'https://k12.diuci.com/recite' },
    stats: [
      { n: '500', t: '篇古诗文' },
      { n: '313', t: '篇课内必背' },
      { n: '187', t: '篇课外名篇' },
      { n: '120', t: '条文言与知识卡' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '按学段、按册次，一篇篇读进去',
    secNote: '每一篇都附原文、注释、译文与赏析；背诵范围与打印版按册次整理好。',
    entries: [
      { mark: '小', title: '小学古诗文', desc: '一年级到六年级，按册次排列，先读顺、再读懂。', meta: '109 篇 · 12 册', href: 'https://k12.diuci.com/vol/小学/一年级上册' },
      { mark: '初', title: '初中古诗文', desc: '七年级到九年级，课内与课外诵读分开收。', meta: '121 篇 · 9 册', href: 'https://k12.diuci.com/vol/初中/七年级上册' },
      { mark: '高', title: '高中古诗文', desc: '必修到选择性必修，逐篇注释译文赏析。', meta: '83 篇 · 6 册', href: 'https://k12.diuci.com/vol/高中/必修上册' },
      { mark: '外', title: '课外名篇', desc: '唐诗、宋词、诗经楚辞、汉魏六朝、元曲 187 篇扩展阅读，原文据公版合集，逐篇注明来源。', meta: '187 篇 · 5 类', href: 'https://k12.diuci.com/vol/课外/唐诗' },
      { mark: '词', title: '文言词语', desc: '虚词、实词、古今异义 100 条，每条配释义、例句与辨析，例句全出库内篇目。', meta: '100 条', href: 'https://k12.diuci.com/wenyan/' },
      { mark: '知', title: '语言知识卡', desc: '语法 12 张、写作 8 张，要点、例句、小窍门讲清楚。', meta: '20 张', href: 'https://k12.diuci.com/grammar/' },
      { mark: '背', title: '背诵清单与打印版', desc: '按册次勾选要背的篇目，A4 打印版随用随打。', meta: '清单 · 打印', href: 'https://k12.diuci.com/recite' },
      { mark: '考', title: '高考默写', desc: '默写篇目集中复习，原文与易错字对照看。', meta: '默写专项', href: 'https://k12.diuci.com/gaokao' },
      { mark: '家', title: '家长指南', desc: '怎么用、怎么陪、怎么复习，给家长和老师的一页说明。', meta: '使用说明', href: 'https://k12.diuci.com/guide' }
    ],
    roadK: '更 多 栏 目',
    roadTitle: '读诗词之外，学语文还有这些',
    roadmap: ['修辞卡片 30 张 · 声律启蒙 30 篇 · 名句主题 300 句', '田字格字帖（写）· 文言词语 100 条 · 语言知识卡 20 张', '课外名篇 187 篇：唐诗 · 宋词 · 诗经楚辞 · 汉魏六朝 · 元曲', '更多知识卡与练习陆续补齐']
  },
  zan: {
    id: 'zan',
    no: '02',
    mark: '攒',
    kicker: '第二支柱 · 攒 · 说好句',
    title: '说好句，<br>攒一句刚好懂你的话。',
    sub: '积累馆 · 好词好句 · 歇后语 · 成语典故 · 名言警句 · 对联',
    lead: '心里有句话还没说出口？按此刻的处境找公版好词好句，也可以翻歇后语、读成语典故、抄名言警句、对对联，每天再仿写一句。一句一句攒起来，开口和落笔就都有了底气。',
    primary: { label: '去积累馆', href: 'https://ciju.diuci.com/' },
    secondary: { label: '随机偶遇一句', href: 'https://ciju.diuci.com/#random' },
    stats: [
      { n: '6,217', t: '条公版好词好句' },
      { n: '500', t: '条歇后语' },
      { n: '150', t: '个成语典故' },
      { n: '200', t: '条名言警句' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '按此刻的处境，找到那一句',
    secNote: '公版好词好句标作者、作品与年代，并附使用建议与白话译文；其余五类积累素材也逐条标明来源与用法。',
    entries: [
      { mark: '景', title: '按场景找', desc: '表白、思念、毕业、送别——先把场合找准。', meta: '场景索引', href: 'https://ciju.diuci.com/scenes/' },
      { mark: '心', title: '按心情找', desc: '想家、开心、有点累、想朋友，跟着感觉走。', meta: '心情索引', href: 'https://ciju.diuci.com/moods/' },
      { mark: '地', title: '按地点找', desc: '山川、江河、边关、江南，句子也有它的来处。', meta: '地点索引', href: 'https://ciju.diuci.com/places/' },
      { mark: '人', title: '按作者找', desc: '李白、苏轼、王维、辛弃疾，跟着喜欢的人读。', meta: '作者索引', href: 'https://ciju.diuci.com/authors/' },
      { mark: '歇', title: '歇后语', desc: '谐音、人物、生活、寓意四类民间歇后语，前句设喻后句点题。', meta: '500 条', href: 'https://ciju.diuci.com/xiehouyu/' },
      { mark: '成', title: '成语典故', desc: '出处原文、自述典故故事、现代用法与自造例句。', meta: '150 个', href: 'https://ciju.diuci.com/chengyu/' },
      { mark: '言', title: '名言警句', desc: '十个主题二百条公版名言，配白话释义，适合摘抄仿写。', meta: '200 条', href: 'https://ciju.diuci.com/mingyan/' },
      { mark: '联', title: '对联库', desc: '传统名联与练习联，按写景、读书、励志、哲理等分类。', meta: '120 副', href: 'https://ciju.diuci.com/duilian/' },
      { mark: '每', title: '每日好句 · 仿写小练', desc: '每天一句公版好句，照着句式写一句，可本地保存与复制。', meta: '今日一句', href: 'https://ciju.diuci.com/daily/' }
    ],
    roadK: '持 续 打 磨',
    roadTitle: '积累馆还在继续',
    roadmap: ['每日好句 300 条轮换，仿写范例持续补充', '好词好句按出处公版逐条校验，白话译文继续补齐', '歇后语 / 成语典故 / 名言警句 / 对联持续校订与纠错', '歇后语配对与对联拼配接入游戏乐园']
  },
  dong: {
    id: 'dong',
    no: '03',
    mark: '懂',
    kicker: '第三支柱 · 懂 · 写汉字',
    title: '写汉字，<br>先弄懂它的来处。',
    sub: '懂汉字 · 画甲骨 · 猜字谜 · 汉兜',
    lead: '一个字为什么长这样？去画甲骨看它三千年前的样子，去猜字谜拆开它的部件，再用汉兜的四字词、五言诗、七言诗试自己的语感。先懂，再写。',
    primary: { label: '去画甲骨', href: 'https://jiagu.diuci.com/' },
    secondary: { label: '玩一局汉兜', href: 'https://handle.diuci.com/' },
    stats: [
      { n: '261', t: '个甲骨字' },
      { n: '100', t: '篇字源故事' },
      { n: '300', t: '篇字谜 · 50 条灯谜' },
      { n: '60', t: '组字词辨析' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '三个站点，把字看清楚',
    secNote: '从甲骨文到楷书，从部件拆解到语感训练——认字、写字、用字连成一条线。',
    entries: [
      { mark: '甲', title: '画甲骨', desc: '261 个甲骨字与 100 篇字源故事：看字形演变，再临摹、描红、自由画。', meta: 'jiagu.diuci.com', href: 'https://jiagu.diuci.com/' },
      { mark: '谜', title: '猜字谜', desc: '300 篇字谜与 50 条灯谜：每日字谜、解字台、字谜工坊，拆字、会意、谐音都会用上。', meta: 'zimi.diuci.com', href: 'https://zimi.diuci.com/' },
      { mark: '兜', title: '汉兜', desc: '四字词、五言诗、七言诗，十次机会跟着拼音线索猜出来。', meta: 'handle.diuci.com', href: 'https://handle.diuci.com/' }
    ],
    roadK: '已 经 上 线',
    roadTitle: '懂汉字的新内容',
    roadmap: ['字源故事 100 字：甲骨 → 金文 → 小篆 → 隶楷', '字谜 300 篇 · 灯谜 50 条', '字词辨析 60 组：形近字、多音字、易错字', '字源故事与古诗、字谜、汉兜互相串门']
  },
  wan: {
    id: 'wan',
    no: '04',
    mark: '玩',
    kicker: '第四支柱 · 玩 · 玩语文',
    title: '玩语文，<br>玩着玩着就记住了。',
    sub: '玩语文 · 游戏乐园 · 连词成句',
    lead: '把打乱的句子连回课文，再进游戏乐园守一次月冕。学过的诗词、成语、歇后语和对联，都会变成下一局游戏的线索。',
    primary: { label: '去游戏乐园', href: 'https://play.diuci.com/' },
    secondary: { label: '连一句诗', href: 'https://lian.diuci.com/' },
    stats: [
      { n: '1', t: '款旗舰月冕' },
      { n: '3', t: '种玩法连词' },
      { n: '4', t: '款新游戏在路上' },
      { n: '0', t: '注册 / 下载' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '打开就能玩的语文',
    secNote: '不用注册，点开就能玩；每一局都和课本、诗库、成语库连着。',
    entries: [
      { mark: '月', title: '月冕', desc: '发射甲骨字弹，在像素庭院里来一场文字闯关。', meta: '旗舰游戏 · 甲骨突围', href: 'https://play.diuci.com/lost-moon/' },
      { mark: '游', title: '游戏乐园', desc: '游戏卡片中心：月冕和后续新游戏都从这里进。', meta: 'play.diuci.com', href: 'https://play.diuci.com/' },
      { mark: '连', title: '连词成句', desc: '把打乱的汉字连成课本里的句子，边玩边复习。', meta: 'lian.diuci.com', href: 'https://lian.diuci.com/' }
    ],
    roadK: '陆 续 上 新',
    roadTitle: '玩语文的下一步',
    roadmap: ['飞花令：给定令字，限时说出含字诗句', '成语接龙：首尾相接，计时连击', '歇后语配对：前句配后句，四选一', '对联拼配：上联配下联，看对仗']
  }
}

const p = computed(() => pillars[props.pillar as PillarId] || pillars.xue)
const others = computed(() => (Object.values(pillars) as Pillar[]).filter(item => item.id !== p.value.id))
</script>

<template>
  <main class="pillar-page dc-page-in" :class="`pillar-${p.id}`">
    <header class="pillar-hero">
      <div class="wrap pillar-hero-grid">
        <div class="pillar-copy">
          <span class="eyebrow"><span class="dot"></span>{{ p.kicker }}</span>
          <h1 v-html="p.title" />
          <p class="pillar-sub">{{ p.sub }}</p>
          <p class="hero-p">{{ p.lead }}</p>
          <div class="hero-btns">
            <a class="btn btn-p" :href="p.primary.href">{{ p.primary.label }} <span>→</span></a>
            <a class="btn btn-s" :href="p.secondary.href">{{ p.secondary.label }}</a>
          </div>
        </div>
        <div class="pillar-emblem" aria-hidden="true">
          <span class="pillar-ring"></span>
          <span class="pillar-bigseal">{{ p.mark }}</span>
          <span class="pillar-emblem-no">支柱 {{ p.no }}</span>
        </div>
      </div>
    </header>

    <div class="pillar-stats">
      <div class="wrap pillar-stats-grid">
        <div v-for="stat in p.stats" :key="stat.t" class="pillar-stat">
          <b>{{ stat.n }}</b><span>{{ stat.t }}</span>
        </div>
      </div>
    </div>

    <section class="sec pillar-entries-sec">
      <div class="wrap">
        <div class="section-heading split-heading">
          <div><span class="sec-k">{{ p.secK }}</span><h2>{{ p.secTitle }}</h2></div>
          <p>{{ p.secNote }}</p>
        </div>
        <div class="pillar-entry-grid">
          <a v-for="entry in p.entries" :key="entry.href" class="pillar-entry" :href="entry.href">
            <span class="pillar-entry-mark">{{ entry.mark }}</span>
            <span class="pillar-entry-tx"><b>{{ entry.title }}</b><span>{{ entry.desc }}</span><small>{{ entry.meta }}</small></span>
            <span class="pillar-entry-go">→</span>
          </a>
        </div>
      </div>
    </section>

    <section class="sec pillar-next-sec">
      <div class="wrap pillar-next">
        <div class="pillar-road">
          <span class="sec-k">{{ p.roadK }}</span>
          <h2>{{ p.roadTitle }}</h2>
          <ul>
            <li v-for="item in p.roadmap" :key="item">{{ item }}</li>
          </ul>
        </div>
        <div class="pillar-other">
          <span class="sec-k">换 个 支 柱 逛 逛</span>
          <div class="pillar-other-links">
            <a v-for="item in others" :key="item.id" :href="`/${item.id}/`">
              <b>{{ item.mark }}</b><span>{{ item.kicker.split('·').pop()?.trim() }}</span><i>→</i>
            </a>
          </div>
          <p class="pillar-other-home"><a href="/">← 回首页，看四个支柱</a></p>
        </div>
      </div>
    </section>
  </main>
</template>