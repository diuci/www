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
  mark: string
  name: string
  sub: string
  lead: string
  stats: { n: string; t: string }[]
  entries: PillarEntry[]
}

const props = defineProps<{ pillar: string }>()

const S: any = (todayData as any).stats || {}
const stage = S.stages || {}
const inClass = Number(stage['小学'] || 0) + Number(stage['初中'] || 0) + Number(stage['高中'] || 0)
const fmtN = (n: any) => Number(n || 0).toLocaleString('en-US')

const pillars: Record<PillarId, Pillar> = {
  xue: {
    id: 'xue',
    mark: '诗',
    name: '读诗',
    sub: '学语文 · 古诗文 · 注音译文 · 诗人与节气',
    lead: `课内 ${inClass} 篇古诗文按学段分册，另有 ${stage['课外'] || 0} 篇课外名篇；原文、注音、白话译文、赏析与小故事都在。`,
    stats: [
      { n: fmtN(S.poems), t: '篇古诗文' },
      { n: String(inClass), t: '篇课内' },
      { n: String(stage['课外'] || 0), t: '篇课外' },
      { n: '120', t: '条文言与知识卡' }
    ],
    entries: [
      { mark: '小', title: '小学古诗文', desc: '一年级到六年级，按册次排列，先读顺、再读懂。', meta: `${stage['小学'] || 0} 篇 · 12 册`, href: 'https://k12.diuci.com/vol/小学/一年级上册' },
      { mark: '初', title: '初中古诗文', desc: '七年级到九年级，课内与课外诵读分开收。', meta: `${stage['初中'] || 0} 篇 · 9 册`, href: 'https://k12.diuci.com/vol/初中/七年级上册' },
      { mark: '高', title: '高中古诗文', desc: '必修到选择性必修，逐篇注释、译文与赏析。', meta: `${stage['高中'] || 0} 篇 · 6 册`, href: 'https://k12.diuci.com/vol/高中/必修上册' },
      { mark: '外', title: '课外名篇', desc: '唐诗、宋词、诗经楚辞、汉魏六朝、元曲，逐篇注明来源。', meta: `${stage['课外'] || 0} 篇 · 5 类`, href: 'https://k12.diuci.com/vol/课外/唐诗' },
      { mark: '词', title: '文言词语', desc: '虚词、实词、古今异义 100 条，配释义、例句与辨析。', meta: '100 条', href: 'https://k12.diuci.com/wenyan/' },
      { mark: '知', title: '语言知识卡', desc: '语法 12 张、写作 8 张，要点、例句、小窍门。', meta: '20 张', href: 'https://k12.diuci.com/grammar/' },
      { mark: '卡', title: '口袋背诵卡与打印', desc: '按册次收好想背的篇目，A4 打印版随用随打。', meta: '卡片 · 打印', href: 'https://k12.diuci.com/recite' },
      { mark: '默', title: '默写自测', desc: '高中默写篇目集中看，原文与易错字对照。', meta: '默写专项', href: 'https://k12.diuci.com/gaokao' },
      { mark: '家', title: '家长与老师', desc: '怎么用、怎么陪、怎么逛，一页说明。', meta: '使用说明', href: 'https://k12.diuci.com/guide' }
    ]
  },
  zan: {
    id: 'zan',
    mark: '句',
    name: '好句',
    sub: '积累馆 · 好词好句 · 歇后语 · 成语典故 · 故事馆 · 名言 · 对联',
    lead: '按场景、心情、地点或作者找公版好词好句，也可翻歇后语、读成语典故与故事、抄名言、对对联。',
    stats: [
      { n: fmtN(S.ciju), t: '条公版好词好句' },
      { n: String(S.xiehouyu || 0), t: '条歇后语' },
      { n: String(S.chengyu || 0), t: '个成语典故' },
      { n: String(S.gushi || 0), t: '篇故事' },
      { n: String(S.mingyan || 0), t: '条名言警句' }
    ],
    entries: [
      { mark: '景', title: '按场景找', desc: '写春天、写月亮、写毕业、写送别，先把场合找准。', meta: '场景索引', href: 'https://ciju.diuci.com/scenes/' },
      { mark: '心', title: '按心情找', desc: '想家、开心、有点累、想朋友，跟着感觉走。', meta: '心情索引', href: 'https://ciju.diuci.com/moods/' },
      { mark: '地', title: '按地点找', desc: '山川、江河、边关、江南，句子也有来处。', meta: '地点索引', href: 'https://ciju.diuci.com/places/' },
      { mark: '人', title: '按作者找', desc: '李白、苏轼、王维、辛弃疾，跟着喜欢的人读。', meta: '作者索引', href: 'https://ciju.diuci.com/authors/' },
      { mark: '歇', title: '歇后语', desc: '谐音、人物、生活、寓意四类民间歇后语。', meta: `${S.xiehouyu || 0} 条`, href: 'https://ciju.diuci.com/xiehouyu/' },
      { mark: '成', title: '成语典故', desc: '出处原文、典故故事、现代用法与例句。', meta: `${S.chengyu || 0} 个`, href: 'https://ciju.diuci.com/chengyu/' },
      { mark: '故', title: '故事馆', desc: '成语故事、历史典故、神话寓言与古典小说片段。', meta: `${S.gushi || 0} 篇故事`, href: 'https://ciju.diuci.com/gushi/' },
      { mark: '言', title: '名言警句', desc: '十个主题公版名言，配白话释义，适合摘抄。', meta: `${S.mingyan || 0} 条`, href: 'https://ciju.diuci.com/mingyan/' },
      { mark: '联', title: '对联库', desc: '传统名联与练习联，按写景、读书、励志、哲理分类。', meta: `${S.duilian || 0} 副`, href: 'https://ciju.diuci.com/duilian/' },
      { mark: '每', title: '每日好句 · 接一句', desc: '每天一句公版好句，照着句式接一句，可本地保存。', meta: '今日一句', href: 'https://ciju.diuci.com/daily/' }
    ]
  },
  dong: {
    id: 'dong',
    mark: '字',
    name: '汉字',
    sub: '画甲骨 · 猜字谜 · 汉兜',
    lead: '看甲骨字形、拆字谜、玩汉兜，先看懂字的来处，再写字。',
    stats: [
      { n: String(S.jiaguChars || 0), t: '个甲骨字' },
      { n: String(S.stories || 0), t: '篇字源故事' },
      { n: String(S.riddles || 0), t: '篇字谜' },
      { n: String(S.lamps || 0), t: '条灯谜' },
      { n: '60', t: '组字词辨析' }
    ],
    entries: [
      { mark: '甲', title: '画甲骨', desc: `${S.jiaguChars || 0} 个甲骨字与 ${S.stories || 0} 篇字源故事：看字形演变，再临摹、描红、自由画。`, meta: 'jiagu.diuci.com', href: 'https://jiagu.diuci.com/' },
      { mark: '谜', title: '猜字谜', desc: `${S.riddles || 0} 篇字谜与 ${S.lamps || 0} 条灯谜：每日一谜、解字台、字谜工坊。`, meta: 'zimi.diuci.com', href: 'https://zimi.diuci.com/' },
      { mark: '兜', title: '汉兜', desc: '四字词、五言诗、七言诗，十次机会跟着拼音线索猜出来。', meta: 'handle.diuci.com', href: 'https://handle.diuci.com/' }
    ]
  },
  wan: {
    id: 'wan',
    mark: '游',
    name: '游戏',
    sub: '月冕 · 知识擂台 · 游戏乐园 · 连词成句',
    lead: '两个独立游戏站（moon.diuci.com、leitai.diuci.com）+ 游戏乐园 8 款小游戏 + 连词成句，点开就玩，不用注册。',
    stats: [
      { n: '2', t: '独立游戏站' },
      { n: '8', t: '款小游戏' },
      { n: '1,070', t: '知识擂台题' },
      { n: '0', t: '注册下载' }
    ],
    entries: [
      { mark: '月', title: '遗失月冕：甲骨突围', desc: '发射甲骨字弹，守住月冕庭院；字越复杂，火力越强。', meta: 'moon.diuci.com', href: 'https://moon.diuci.com/' },
      { mark: '擂', title: '知识擂台', desc: '故事馆 1,070 道历史与传统文化题：每日五题固定一组，十题挑战限时连对加分，答后读解析与原故事。', meta: 'leitai.diuci.com', href: 'https://leitai.diuci.com/' },
      { mark: '游', title: '游戏乐园', desc: '8 款小游戏：飞花令、成语接龙、歇后语配对、对联拼配、拆字合体、诗词接句、成语找错字、偏旁拼字。', meta: 'play.diuci.com', href: 'https://play.diuci.com/' },
      { mark: '连', title: '连词成句', desc: '把打乱的汉字排回课文原样，熟悉句子结构。', meta: 'lian.diuci.com', href: 'https://lian.diuci.com/' }
    ]
  }
}

const p = computed(() => pillars[props.pillar as PillarId] || pillars.xue)
const others = computed(() => (Object.values(pillars) as Pillar[]).filter(item => item.id !== p.value.id))
</script>

<template>
  <main class="pillar-page dc-page-in pillar-v4" id="main-content" tabindex="-1" :class="`pillar-${p.id}`">
    <header class="pillar-head">
      <div class="wrap pillar-head-in">
        <div class="pillar-head-main">
          <span class="pillar-mark" aria-hidden="true">{{ p.mark }}</span>
          <div>
            <h1>{{ p.name }}</h1>
            <p class="pillar-sub">{{ p.sub }}</p>
            <p class="pillar-lead">{{ p.lead }}</p>
          </div>
        </div>
        <div class="pillar-stats-inline" aria-label="内容统计">
          <div v-for="stat in p.stats" :key="stat.t"><b>{{ stat.n }}</b><span>{{ stat.t }}</span></div>
        </div>
      </div>
    </header>

    <section class="sec pillar-entries-sec" aria-label="入口">
      <div class="wrap">
        <div class="pillar-entry-grid">
          <a v-for="entry in p.entries" :key="entry.href" class="pillar-entry" :href="entry.href">
            <span class="pillar-entry-mark">{{ entry.mark }}</span>
            <span class="pillar-entry-tx"><b>{{ entry.title }}</b><span>{{ entry.desc }}</span><small>{{ entry.meta }}</small></span>
            <span class="pillar-entry-go">→</span>
          </a>
        </div>
      </div>
    </section>

    <nav class="pillar-other wrap" aria-label="其他方向">
      <span class="pillar-other-k">其他方向：</span>
      <a v-for="item in others" :key="item.id" :href="`/${item.id}/`"><b>{{ item.mark }}</b>{{ item.name }}</a>
      <a href="/">回首页</a>
    </nav>
  </main>
</template>
