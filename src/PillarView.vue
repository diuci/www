<script setup lang="ts">
import { computed } from 'vue'
import todayData from './today.json'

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

const S: any = (todayData as any).stats || {}
const stage = S.stages || {}
const inClass = Number(stage['小学'] || 0) + Number(stage['初中'] || 0) + Number(stage['高中'] || 0)
const fmtN = (n: any) => Number(n || 0).toLocaleString('en-US')

const pillars: Record<PillarId, Pillar> = {
  xue: {
    id: 'xue',
    no: '01',
    mark: '诗',
    kicker: '方向一 · 读诗 · 学语文',
    title: '读诗，<br>先把课本读厚。',
    sub: '古诗文 · 注音译文 · 诗人与节气',
    lead: `课内 ${inClass} 篇古诗文按学段一册一册排好，另有 ${stage['课外'] || 0} 篇课外名篇。原文、注音、白话译文和小故事都在；还配修辞卡片、声律启蒙、文言词语、诗人小传、词牌格律与二十四节气。读进去，再慢慢长成自己的话。`,
    primary: { label: '去读诗', href: 'https://k12.diuci.com/' },
    secondary: { label: '看二十四节气', href: 'https://k12.diuci.com/jieqi/' },
    stats: [
      { n: String(S.poems || 0), t: '篇古诗文' },
      { n: String(inClass), t: '篇课内' },
      { n: String(stage['课外'] || 0), t: '篇课外名篇' },
      { n: '120', t: '条文言与知识卡' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '按学段、按册次，一篇篇读进去',
    secNote: '每一篇都附原文、注音、译文与赏析；口袋背诵卡与打印版按册次整理好。',
    entries: [
      { mark: '小', title: '小学古诗文', desc: '一年级到六年级，按册次排列，先读顺、再读懂。', meta: `${stage['小学'] || 0} 篇 · 12 册`, href: 'https://k12.diuci.com/vol/小学/一年级上册' },
      { mark: '初', title: '初中古诗文', desc: '七年级到九年级，课内与课外诵读分开收。', meta: `${stage['初中'] || 0} 篇 · 9 册`, href: 'https://k12.diuci.com/vol/初中/七年级上册' },
      { mark: '高', title: '高中古诗文', desc: '必修到选择性必修，逐篇注释译文赏析。', meta: `${stage['高中'] || 0} 篇 · 6 册`, href: 'https://k12.diuci.com/vol/高中/必修上册' },
      { mark: '外', title: '课外名篇', desc: `唐诗、宋词、诗经楚辞、汉魏六朝、元曲 ${stage['课外'] || 0} 篇扩展阅读，原文据公版合集，逐篇注明来源。`, meta: `${stage['课外'] || 0} 篇 · 5 类`, href: 'https://k12.diuci.com/vol/课外/唐诗' },
      { mark: '词', title: '文言词语', desc: '虚词、实词、古今异义 100 条，每条配释义、例句与辨析，例句全出库内篇目。', meta: '100 条', href: 'https://k12.diuci.com/wenyan/' },
      { mark: '知', title: '语言知识卡', desc: '语法 12 张、写作 8 张，要点、例句、小窍门讲清楚。', meta: '20 张', href: 'https://k12.diuci.com/grammar/' },
      { mark: '卡', title: '口袋背诵卡与打印', desc: '按册次收好想背的篇目，A4 打印版随用随打。', meta: '卡片 · 打印', href: 'https://k12.diuci.com/recite' },
      { mark: '默', title: '默写自测', desc: '高中默写篇目集中看，原文与易错字对照。', meta: '默写专项', href: 'https://k12.diuci.com/gaokao' },
      { mark: '家', title: '家长与老师', desc: '怎么用、怎么陪、怎么逛，给家长和老师的一页说明。', meta: '使用说明', href: 'https://k12.diuci.com/guide' }
    ],
    roadK: '更 多 栏 目',
    roadTitle: '读诗之外，还有这些好玩的',
    roadmap: ['修辞卡片 30 张 · 声律启蒙 30 篇 · 名句主题 300 句', '田字格字帖 · 文言词语 100 条 · 语言知识卡 20 张', `课外名篇 ${stage['课外'] || 0} 篇：唐诗 · 宋词 · 诗经楚辞 · 汉魏六朝 · 元曲`, '诗人小传 · 词牌格律 · 蒙学经典 · 二十四节气']
  },
  zan: {
    id: 'zan',
    no: '02',
    mark: '句',
    kicker: '方向二 · 好句 · 积累馆',
    title: '说好句，<br>攒一句刚好懂你的话。',
    sub: '好词好句 · 歇后语 · 成语典故 · 故事馆 · 名言 · 对联',
    lead: '心里有句话还没说出口？按此刻的处境找公版好词好句，也可以翻歇后语、读成语典故、进故事馆读成语故事与历史典故、抄名言警句、对对联。一句一句攒起来，开口和落笔就都有了底气。',
    primary: { label: '去积累馆', href: 'https://ciju.diuci.com/' },
    secondary: { label: '随机偶遇一句', href: 'https://ciju.diuci.com/#random' },
    stats: [
      { n: fmtN(S.ciju), t: '条公版好词好句' },
      { n: String(S.xiehouyu || 0), t: '条歇后语' },
      { n: String(S.chengyu || 0), t: '个成语典故' },
      { n: String(S.gushi || 0), t: '篇故事' },
      { n: String(S.mingyan || 0), t: '条名言警句' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '按此刻的处境，找到那一句',
    secNote: '公版好词好句标作者、作品与年代，并附白话译文与使用建议；其余各类也逐条标明来源与用法。',
    entries: [
      { mark: '景', title: '按场景找', desc: '写春天、写月亮、写毕业、写送别——先把场合找准。', meta: '场景索引', href: 'https://ciju.diuci.com/scenes/' },
      { mark: '心', title: '按心情找', desc: '想家、开心、有点累、想朋友，跟着感觉走。', meta: '心情索引', href: 'https://ciju.diuci.com/moods/' },
      { mark: '地', title: '按地点找', desc: '山川、江河、边关、江南，句子也有它的来处。', meta: '地点索引', href: 'https://ciju.diuci.com/places/' },
      { mark: '人', title: '按作者找', desc: '李白、苏轼、王维、辛弃疾，跟着喜欢的人读。', meta: '作者索引', href: 'https://ciju.diuci.com/authors/' },
      { mark: '歇', title: '歇后语', desc: '谐音、人物、生活、寓意四类民间歇后语，前句设喻后句点题。', meta: `${S.xiehouyu || 0} 条`, href: 'https://ciju.diuci.com/xiehouyu/' },
      { mark: '成', title: '成语典故', desc: '出处原文、典故故事、现代用法与自造例句。', meta: `${S.chengyu || 0} 个`, href: 'https://ciju.diuci.com/chengyu/' },
      { mark: '故', title: '故事馆', desc: '成语故事、历史典故、神话寓言与古典小说片段，用人物、典籍、时代和阅读路线串起来读。', meta: `${S.gushi || 0} 篇故事`, href: 'https://ciju.diuci.com/gushi/' },
      { mark: '言', title: '名言警句', desc: `十个主题 ${S.mingyan || 0} 条公版名言，配白话释义，适合摘抄。`, meta: `${S.mingyan || 0} 条`, href: 'https://ciju.diuci.com/mingyan/' },
      { mark: '联', title: '对联库', desc: '传统名联与练习联，按写景、读书、励志、哲理等分类。', meta: `${S.duilian || 0} 副`, href: 'https://ciju.diuci.com/duilian/' },
      { mark: '每', title: '每日好句 · 接一句', desc: '每天一句公版好句，照着句式接一句，可本地保存与复制。', meta: '今日一句', href: 'https://ciju.diuci.com/daily/' }
    ],
    roadK: '持 续 打 磨',
    roadTitle: '积累馆还在继续',
    roadmap: ['故事馆按关系网持续增补，读故事版、人物档案与阅读路线同步校订', '好词好句按出处公版逐条校验，白话译文继续补齐', '歇后语 / 成语典故 / 名言警句 / 对联持续校订与纠错', '歇后语配对与对联拼配接入游戏乐园']
  },
  dong: {
    id: 'dong',
    no: '03',
    mark: '字',
    kicker: '方向三 · 汉字 · 懂汉字',
    title: '写汉字，<br>先弄懂它的来处。',
    sub: '画甲骨 · 猜字谜 · 汉兜',
    lead: '一个字为什么长这样？去画甲骨看它三千年前的样子，去猜字谜拆开它的部件，再用汉兜的四字词、五言诗、七言诗试自己的语感。先看懂，再写。',
    primary: { label: '去画甲骨', href: 'https://jiagu.diuci.com/' },
    secondary: { label: '玩一局汉兜', href: 'https://handle.diuci.com/' },
    stats: [
      { n: String(S.jiaguChars || 0), t: '个甲骨字' },
      { n: String(S.stories || 0), t: '篇字源故事' },
      { n: `${S.riddles || 0} 篇字谜 · ${S.lamps || 0} 条灯谜`, t: '灯谜与字谜' },
      { n: '60', t: '组字词辨析' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '三个站点，把字看清楚',
    secNote: '从甲骨文到楷书，从部件拆解到语感训练——认字、写字、用字连成一条线。',
    entries: [
      { mark: '甲', title: '画甲骨', desc: `${S.jiaguChars || 0} 个甲骨字与 ${S.stories || 0} 篇字源故事：看字形演变，再临摹、描红、自由画。`, meta: 'jiagu.diuci.com', href: 'https://jiagu.diuci.com/' },
      { mark: '谜', title: '猜字谜', desc: `${S.riddles || 0} 篇字谜与 ${S.lamps || 0} 条灯谜：每日一谜、解字台、字谜工坊，拆字、会意、谐音都会用上。`, meta: 'zimi.diuci.com', href: 'https://zimi.diuci.com/' },
      { mark: '兜', title: '汉兜', desc: '四字词、五言诗、七言诗，十次机会跟着拼音线索猜出来。', meta: 'handle.diuci.com', href: 'https://handle.diuci.com/' }
    ],
    roadK: '已 经 上 线',
    roadTitle: '汉字的新内容',
    roadmap: [`字源故事 ${S.stories || 0} 篇：甲骨 → 金文 → 小篆 → 隶楷`, `字谜 ${S.riddles || 0} 篇 · 灯谜 ${S.lamps || 0} 条`, '字词辨析与语言知识卡持续补齐', '字源故事与古诗、字谜、汉兜互相串门']
  },
  wan: {
    id: 'wan',
    no: '04',
    mark: '游',
    kicker: '方向四 · 游戏 · 玩语文',
    title: '玩语文，<br>玩着玩着就记住了。',
    sub: '游戏乐园 · 连词成句',
    lead: '把打乱的句子排回课文原样，再进游戏乐园守一次月冕。学过的诗词、成语、歇后语和对联，都会变成下一局游戏的线索。',
    primary: { label: '去游戏乐园', href: 'https://play.diuci.com/' },
    secondary: { label: '连一句诗', href: 'https://lian.diuci.com/' },
    stats: [
      { n: '1', t: '款旗舰月冕' },
      { n: '5', t: '款文字游戏' },
      { n: String(S.games || 0), t: '款游戏合计' },
      { n: '0', t: '注册 / 下载' }
    ],
    secK: '从 这 里 开 始',
    secTitle: '打开就能玩的语文',
    secNote: '不用注册，点开就能玩；每一局都和课本、诗库、成语库连着。',
    entries: [
      { mark: '月', title: '月冕', desc: '发射甲骨字弹，在像素庭院里来一场文字闯关。', meta: '旗舰游戏 · 甲骨突围', href: 'https://play.diuci.com/lost-moon/' },
      { mark: '游', title: '游戏乐园', desc: '游戏卡片中心：月冕、飞花令、成语接龙、歇后语配对、对联拼配与拆字合体都从这里进。', meta: 'play.diuci.com', href: 'https://play.diuci.com/' },
      { mark: '连', title: '连词成句', desc: '把打乱的汉字排回课文原样，玩着玩着就熟悉了句子。', meta: 'lian.diuci.com', href: 'https://lian.diuci.com/' }
    ],
    roadK: '陆 续 上 新',
    roadTitle: '游戏乐园的下一步',
    roadmap: ['飞花令：给定令字，限时说出含字诗句', '成语接龙：首尾相接，计时连击', '歇后语配对与对联拼配：四选一，看对仗', '拆字合体：字谜真源四选一，支持每日挑战与练习模式']
  }
}

const p = computed(() => pillars[props.pillar as PillarId] || pillars.xue)
const others = computed(() => (Object.values(pillars) as Pillar[]).filter(item => item.id !== p.value.id))
</script>

<template>
  <main class="pillar-page dc-page-in" id="main-content" tabindex="-1" :class="`pillar-${p.id}`">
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
          <span class="sec-k">换 个 方 向 逛 逛</span>
          <div class="pillar-other-links">
            <a v-for="item in others" :key="item.id" :href="`/${item.id}/`">
              <b>{{ item.mark }}</b><span>{{ item.kicker.split('·')[1]?.trim() }}</span><i>→</i>
            </a>
          </div>
          <p class="pillar-other-home"><a href="/">← 回首页，看八个乐园</a></p>
        </div>
      </div>
    </section>

    <section class="wrap" aria-label="换个花样玩">
      <div class="dc-fun-box">
        <h2>换个花样玩</h2>
        <div class="dc-fun-grid">
          <a href="/#today">今天玩什么<small>六张小纸条，挑一张看看</small></a>
          <a href="/explore/">随便逛逛<small>不知道读什么、玩什么？从这里进</small></a>
          <a href="/topics/">玩透一个小主题<small>十五分钟，六步玩透</small></a>
        </div>
      </div>
    </section>
  </main>
</template>