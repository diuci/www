<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import topics from './topics.json'

type TopicStep = { title: string; text: string; href: string }
type TopicQuiz = { q: string; a?: string; explain?: string; options?: string[]; answer?: number }
type TopicImage = { src: string; alt: string; caption: string; credit: string; ratio: number }
type Topic = { slug: string; title: string; stage: string; subtitle: string; goal?: string; image?: TopicImage; steps: TopicStep[]; trails?: { id: string; title: string; reason: string }[]; quiz: TopicQuiz[] }
const props = defineProps<{ slug?: string }>()
const items = topics as unknown as Topic[]
const current = computed<Topic | null>(() => (props.slug ? items.find((t) => t.slug === props.slug) || null : null))
const others = computed(() => items.filter((t) => t.slug !== props.slug))

// 主题打卡只存本机：diuci.topics.v1 = { [slug]: { done:number[], startedAt, updatedAt, completedAt? } }
const TOPIC_KEY = 'diuci.topics.v1'
type TopicState = { done: number[]; startedAt?: number; updatedAt?: number; completedAt?: number }
const progress = ref<Record<string, TopicState>>({})
const ready = ref(false)
function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(TOPIC_KEY) || '{}')
    const out: Record<string, TopicState> = {}
    if (raw && typeof raw === 'object') {
      for (const t of items) {
        const v = raw[t.slug]
        if (!v || typeof v !== 'object') continue
        const done: number[] = Array.isArray(v.done) ? [...new Set<number>(v.done.map(Number).filter((n: number) => Number.isInteger(n) && n >= 0 && n < t.steps.length))].sort((a: number, b: number) => a - b) : []
        if (!done.length && !v.startedAt) continue
        out[t.slug] = { done, startedAt: Number(v.startedAt) || 0, updatedAt: Number(v.updatedAt) || 0, completedAt: Number(v.completedAt) || 0 }
      }
    }
    progress.value = out
  } catch { progress.value = {} }
  ready.value = true
}
function saveProgress() {
  try { localStorage.setItem(TOPIC_KEY, JSON.stringify(progress.value)) } catch {}
  try { window.dispatchEvent(new CustomEvent('dc:progress', { detail: { site: 'home', key: TOPIC_KEY } })) } catch {}
}
onMounted(loadProgress)

const startedCount = computed(() => Object.values(progress.value).filter((p) => p.startedAt || p.done.length).length)
const finishedCount = computed(() => items.filter((t) => (progress.value[t.slug]?.done.length || 0) === t.steps.length && t.steps.length > 0).length)
const inProgress = computed(() => items
  .map((t) => ({ t, p: progress.value[t.slug], done: progress.value[t.slug]?.done.length || 0 }))
  .filter((x) => x.done > 0 && x.done < x.t.steps.length)
  .sort((a, b) => (b.p?.updatedAt || 0) - (a.p?.updatedAt || 0))
  .slice(0, 3))
function topicDone(slug: string) { return progress.value[slug]?.done.length || 0 }
function clearAllTopics() {
  progress.value = {}
  try { localStorage.removeItem(TOPIC_KEY) } catch {}
  try { window.dispatchEvent(new CustomEvent('dc:progress', { detail: { site: 'home', key: TOPIC_KEY } })) } catch {}
}

const slugNow = computed(() => current.value?.slug || '')
const doneSteps = computed<number[]>(() => (slugNow.value ? progress.value[slugNow.value]?.done || [] : []))
const doneCount = computed(() => doneSteps.value.length)
const stepTotal = computed(() => current.value?.steps.length || 0)
const isComplete = computed(() => stepTotal.value > 0 && doneCount.value === stepTotal.value)
const isStarted = computed(() => Boolean(slugNow.value && (progress.value[slugNow.value]?.startedAt || doneCount.value > 0)))
function stepDone(i: number) { return doneSteps.value.includes(i) }
function updateCurrent(patch: Partial<TopicState>) {
  const slug = slugNow.value
  if (!slug) return
  const prev = progress.value[slug] || { done: [] }
  const next = { ...prev, ...patch, updatedAt: Date.now() }
  progress.value = { ...progress.value, [slug]: next }
  saveProgress()
}
function startTopic() {
  updateCurrent({ startedAt: progress.value[slugNow.value]?.startedAt || Date.now() })
  try { document.getElementById('steps')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) } catch {}
}
function toggleStep(i: number) {
  const cur = new Set(doneSteps.value)
  if (cur.has(i)) cur.delete(i); else cur.add(i)
  const done = [...cur].sort((a, b) => a - b)
  const complete = stepTotal.value > 0 && done.length === stepTotal.value
  updateCurrent({ done, startedAt: progress.value[slugNow.value]?.startedAt || Date.now(), completedAt: complete ? (progress.value[slugNow.value]?.completedAt || Date.now()) : 0 })
}

// 三问自测：带 options 的客观题做单选；其余为开放题，先想一想再揭示参考。
const reveal = ref<Record<number, boolean>>({})
const picked = ref<Record<number, number | null>>({})
function isChoice(q: TopicQuiz) { return Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 4 && Number.isInteger(q.answer) }
function toggleReveal(i: number) { reveal.value = { ...reveal.value, [i]: !reveal.value[i] } }
function pickOption(i: number, idx: number | null) { picked.value = { ...picked.value, [i]: idx } }
watch(slugNow, () => { reveal.value = {}; picked.value = {} })

const trailHref = (id: string) => `https://ciju.diuci.com/gushi/lu/${id}/`
const storyHref = computed(() => {
  const first = current.value?.trails?.[0]
  return first ? trailHref(first.id) : 'https://ciju.diuci.com/gushi/quanbu/'
})
const storyAction = computed(() => (current.value?.trails?.length ? '去故事馆走对应故事线 →' : '去故事馆全部故事里找 →'))
</script>

<template>
  <main id="main-content" tabindex="-1" class="dc-page-in topics-page">
    <div class="wrap">
      <template v-if="current">
        <nav class="topics-crumb" aria-label="面包屑">
          <a href="/">首页</a><span aria-hidden="true">/</span><a href="/topics/">主题探索包</a><span aria-hidden="true">/</span><span>{{ current.title }}</span>
        </nav>
        <header class="topics-head">
          <span class="dc-kicker">主题探索包 · {{ current.stage }}</span>
          <h1>{{ current.title }}</h1>
          <p class="topics-sub">{{ current.subtitle }}</p>
          <p class="topics-goal">{{ current.goal }}</p>
        </header>

        <figure v-if="current.image" class="topics-art" :class="{ 'is-contain': current.image.ratio < 1.05 || current.image.ratio > 2.6 }">
          <div class="topics-art-frame">
            <img :src="current.image.src" :alt="current.image.alt" width="1400" height="1000" decoding="async" fetchpriority="high">
          </div>
          <figcaption>
            <b>{{ current.image.caption }}</b>
            <span>{{ current.image.credit }}<template v-if="current.image.ratio < 1.05 || current.image.ratio > 2.6"> · 原作为立轴或长卷，按原比例完整呈现</template></span>
          </figcaption>
        </figure>

        <section class="topics-progress" aria-label="本主题学习进度">
          <div class="topics-progress-copy">
            <span class="sec-k">本 机 进 度</span>
            <b>{{ isComplete ? '这个主题已玩透' : isStarted ? '正在玩这个主题' : '还没有开始' }}</b>
            <p>已完成 {{ doneCount }} / {{ stepTotal }} 步 · 只记在这台设备上，换设备不会自动同步。</p>
          </div>
          <div class="topics-progress-side">
            <div class="topics-bar" role="progressbar" :aria-valuenow="doneCount" aria-valuemin="0" :aria-valuemax="stepTotal" :aria-label="`${current.title}游玩进度`"><i :style="{ width: `${stepTotal ? Math.round(doneCount / stepTotal * 100) : 0}%` }"></i></div>
            <a v-if="!isComplete" class="btn btn-p topics-start" href="#steps" @click.prevent="startTopic">{{ isStarted ? '继续玩' : '开始玩' }} <span aria-hidden="true">↓</span></a>
            <span v-else class="topics-done-tag">已玩透</span>
          </div>
        </section>

        <section aria-labelledby="steps-title" id="steps">
          <h2 id="steps-title">15 分钟游玩顺序</h2>
          <p class="topics-steps-tip">每逛完一站，就点一下「标记完成」；顺序可以自己调整，不用一次做完。</p>
          <ol class="topics-steps">
            <li v-for="(s, i) in current.steps" :key="i" :class="{ 'is-done': stepDone(i) }">
              <span class="topics-no">{{ String(Number(i) + 1).padStart(2, '0') }}</span>
              <div class="topics-step-body">
                <h3>{{ s.title }}</h3>
                <p>{{ s.text }}</p>
                <div class="topics-step-actions">
                  <a :href="s.href" class="topics-link">去这一站 <span aria-hidden="true">→</span></a>
                  <button type="button" class="topics-check" :class="{ 'is-on': stepDone(i) }" :aria-pressed="stepDone(i) ? 'true' : 'false'" :aria-label="`第 ${Number(i) + 1} 步「${s.title}」${stepDone(i) ? '已完成，点击取消' : '标记完成'}`" @click="toggleStep(i)">
                    <span aria-hidden="true">{{ stepDone(i) ? '✓' : '+' }}</span>{{ stepDone(i) ? '已完成' : '标记完成' }}
                  </button>
                </div>
              </div>
            </li>
          </ol>
        </section>

        <section class="topics-done-box" :class="{ 'is-complete': isComplete }" aria-live="polite">
          <template v-if="isComplete">
            <div>
              <span class="sec-k">六 步 全 玩 透</span>
              <b>太棒了，这个主题整圈玩完了！</b>
              <p>先回头挑战三问小挑战，再挑一条故事线去故事馆找同主题的故事读。</p>
            </div>
            <div class="topics-done-actions">
              <a class="btn btn-p" href="#quiz">去三问小挑战 <span aria-hidden="true">↓</span></a>
              <a class="btn btn-s" :href="storyHref">{{ storyAction }}</a>
            </div>
          </template>
          <template v-else>
            <div class="topics-done-copy">
              <b>还差 {{ stepTotal - doneCount }} 步</b>
              <p>六步都点完，这里会出现「三问小挑战」和故事馆同主题入口。</p>
            </div>
            <a class="btn btn-s" :href="storyHref">{{ storyAction }}</a>
          </template>
        </section>

        <section v-if="current.trails?.length" class="topics-trails" aria-labelledby="trails-title">
          <h2 id="trails-title">故事馆里的同主题故事线</h2>
          <p class="topics-steps-tip">只挂真正读得通的两三条，不为凑数乱推荐。</p>
          <ul>
            <li v-for="t in current.trails" :key="t.id">
              <a :href="trailHref(t.id)">
                <span class="topics-trail-tag">故事馆路线</span>
                <b>{{ t.title }}</b>
                <p>{{ t.reason }}</p>
                <em>打开这条故事线 <span aria-hidden="true">→</span></em>
              </a>
            </li>
          </ul>
        </section>
        <p v-else class="topics-no-trails">这个主题暂时没有直接对应的故事路线；想读故事，可以到 <a href="https://ciju.diuci.com/gushi/quanbu/" class="text-link">故事馆全部故事</a> 里按兴趣找。</p>

        <section aria-labelledby="quiz-title" class="topics-quiz" id="quiz">
          <h2 id="quiz-title">三问小挑战</h2>
          <p class="topics-steps-tip">不计分、不排名。先自己想一想，再点开参考或选一选。</p>
          <div v-for="(q, i) in current.quiz" :key="i" class="quiz-card" :class="{ 'is-choice': isChoice(q) }">
            <div class="quiz-q"><span>问 {{ Number(i) + 1 }}</span><b>{{ q.q }}</b></div>
            <template v-if="isChoice(q)">
              <div class="quiz-options" role="group" :aria-label="`第 ${Number(i) + 1} 题选项`">
                <button v-for="(opt, oi) in (q.options || [])" :key="oi" type="button" class="quiz-option" :class="{ 'is-picked': picked[i] === oi, 'is-right': picked[i] !== null && picked[i] !== undefined && oi === q.answer, 'is-wrong': picked[i] === oi && oi !== q.answer }" :aria-pressed="picked[i] === oi ? 'true' : 'false'" @click="pickOption(i, oi)">
                  <span aria-hidden="true">{{ String.fromCharCode(65 + Number(oi)) }}</span>{{ opt }}
                </button>
              </div>
              <p v-if="picked[i] !== null && picked[i] !== undefined" class="quiz-feedback" aria-live="polite">
                <b>{{ picked[i] === q.answer ? '选对了！' : '再想一想：正确答案是 ' + String.fromCharCode(65 + Number(q.answer)) + '。' }}</b>
                {{ q.explain || q.a }}
                <button type="button" class="quiz-retry" @click="pickOption(i, null)">再选一次</button>
              </p>
            </template>
            <template v-else>
              <button type="button" class="quiz-reveal" :aria-expanded="reveal[i] ? 'true' : 'false'" :aria-controls="`quiz-a-${i}`" @click="toggleReveal(i)">{{ reveal[i] ? '收起参考' : '先想一想，再看参考' }}</button>
              <p v-show="reveal[i]" :id="`quiz-a-${i}`" class="quiz-answer"><b>参考：</b>{{ q.a }}</p>
            </template>
          </div>
        </section>

        <nav class="topics-others" aria-label="其他主题">
          <h2>接着逛其他主题</h2>
          <ul>
            <li v-for="t in others" :key="t.slug"><a :href="`/topics/${t.slug}/`">{{ t.title }}<small v-if="topicDone(t.slug)"> · {{ topicDone(t.slug) === t.steps.length ? '已玩透' : `已玩 ${topicDone(t.slug)}/${t.steps.length}` }}</small></a></li>
          </ul>
        </nav>
      </template>

      <template v-else>
        <header class="topics-head">
          <span class="dc-kicker">主题探索包 · 24 个主题</span>
          <h1>十五分钟，玩透一个主题</h1>
          <p class="topics-sub">每个主题给一条六步逛法、六条站内链接和三个小挑战。挑一个感兴趣的就出发。</p>
        </header>
        <section class="topics-dash" aria-label="我的主题游玩进度">
          <div class="topics-dash-top">
            <div>
              <span class="sec-k">本 机 主 题 进 度</span>
              <b>已玩透 {{ finishedCount }} / {{ items.length }}</b>
              <p>{{ startedCount ? `正在玩 ${startedCount - finishedCount} 个主题，记录只存在这台设备上。` : '还没开始也没关系，挑一个感兴趣的主题，15 分钟逛一圈。' }}</p>
            </div>
            <button v-if="startedCount" type="button" class="topics-clear" @click="clearAllTopics">清空本机记录</button>
          </div>
          <div class="topics-bar" role="progressbar" :aria-valuenow="finishedCount" aria-valuemin="0" :aria-valuemax="items.length" aria-label="主题探索包完成进度"><i :style="{ width: `${Math.round(finishedCount / items.length * 100)}%` }"></i></div>
          <div v-if="inProgress.length" class="topics-recent">
            <span class="sec-k">继 续 玩</span>
            <a v-for="x in inProgress" :key="x.t.slug" :href="`/topics/${x.t.slug}/`">
              <b>{{ x.t.title }}</b><span>已玩 {{ x.done }} / {{ x.t.steps.length }} 步 · 继续 →</span>
            </a>
          </div>
        </section>
        <ul class="topics-grid">
          <li v-for="t in items" :key="t.slug">
            <a :href="`/topics/${t.slug}/`" :class="{ 'is-started': topicDone(t.slug) > 0, 'is-complete': topicDone(t.slug) === t.steps.length }">
              <span v-if="t.image" class="topics-thumb" :class="{ 'is-contain': t.image.ratio < 1.05 || t.image.ratio > 2.6 }">
                <img :src="t.image.src" :alt="t.image.alt" width="420" height="260" loading="lazy" decoding="async">
              </span>
              <span class="topics-card-body">
                <strong>{{ t.title }}</strong>
                <span>{{ t.subtitle }}</span>
                <em>{{ t.stage }}<i v-if="topicDone(t.slug)"> · {{ topicDone(t.slug) === t.steps.length ? '已玩透' : `已玩 ${topicDone(t.slug)}/${t.steps.length}` }}</i></em>
              </span>
            </a>
          </li>
        </ul>
      </template>
    </div>
  </main>
</template>

<style scoped>
.topics-page{padding:28px 0 72px}
.topics-crumb{display:flex;flex-wrap:wrap;gap:8px;font-size:.86rem;opacity:.78;margin-bottom:18px}
.topics-crumb a{color:var(--cinnabar);text-decoration:underline}
.topics-head{max-width:760px;margin-bottom:24px}
.topics-head h1{font-size:clamp(1.9rem,4vw,2.8rem);margin:10px 0 6px}
.topics-sub{font-size:1.08rem;opacity:.86;margin:0 0 8px}
.topics-goal{opacity:.85;line-height:1.8}
.topics-art{margin:0 0 22px}
.topics-art-frame{position:relative;width:100%;aspect-ratio:16/7;max-height:440px;border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--gold) 12%,var(--card-hi)),var(--card-lo));box-shadow:0 10px 30px color-mix(in srgb,var(--ink) 8%,transparent)}
.topics-art-frame img{width:100%;height:100%;display:block;object-fit:cover;object-position:center 45%}
.topics-art.is-contain .topics-art-frame img{object-fit:contain;padding:10px 0}
.topics-art figcaption{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin-top:8px;padding:0 2px;font-size:.82rem;line-height:1.6;color:var(--ink-soft);opacity:.85}
.topics-art figcaption b{font-weight:600;color:var(--ink)}
.topics-art figcaption span{opacity:.8}
.topics-page h2{font-family:var(--round);font-weight:400;font-size:1.5rem;margin:28px 0 8px}
.topics-steps-tip{font-size:.9rem;opacity:.76;line-height:1.7;margin:0 0 12px}
.topics-progress,.topics-dash,.topics-done-box{display:flex;align-items:center;justify-content:space-between;gap:22px;padding:18px 20px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--card-grad);margin-bottom:18px}
.topics-progress-copy b,.topics-dash-top b,.topics-done-box b{display:block;font-family:var(--round);font-weight:400;font-size:1.22rem;margin:4px 0}
.topics-progress-copy p,.topics-dash p,.topics-done-box p{font-size:.9rem;line-height:1.7;opacity:.8;margin:0}
.topics-progress-side{display:flex;flex-direction:column;align-items:flex-end;gap:10px;min-width:190px}
.topics-bar{width:100%;height:10px;border-radius:999px;background:color-mix(in srgb,var(--ink) 12%,transparent);overflow:hidden}
.topics-bar i{display:block;height:100%;border-radius:inherit;background:var(--cinnabar);transition:width .25s}
.topics-progress-side .topics-bar{width:190px;max-width:100%}
.topics-start,.topics-check,.quiz-reveal,.quiz-option,.topics-clear,.quiz-retry{min-height:44px;cursor:pointer;font-family:inherit}
.topics-done-tag{display:inline-flex;align-items:center;min-height:36px;padding:4px 14px;border-radius:999px;background:var(--celadon);color:var(--on-accent);font-family:var(--round);font-size:.9rem}
.topics-steps{list-style:none;padding:0;margin:14px 0 20px;display:grid;gap:14px}
.topics-steps li{display:grid;grid-template-columns:44px 1fr;gap:14px;padding:16px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--card-grad);transition:border-color .2s}
.topics-steps li.is-done{border-color:color-mix(in srgb,var(--celadon) 60%,var(--line));box-shadow:inset 3px 0 0 var(--celadon)}
.topics-no{font-family:var(--round);font-weight:700;font-size:1.1rem;color:var(--cinnabar)}
.topics-steps li.is-done .topics-no{color:var(--celadon)}
.topics-steps h3{margin:0 0 4px;font-size:1.05rem}
.topics-steps p{margin:0 0 10px;opacity:.86;line-height:1.7}
.topics-step-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.topics-link{font-weight:600;color:var(--cinnabar)}
.topics-check{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);font-size:.9rem;transition:border-color .2s,background .2s,color .2s}
.topics-check:hover{border-color:var(--celadon);color:var(--ink)}
.topics-check.is-on{background:var(--celadon);border-color:var(--celadon);color:var(--on-accent)}
.topics-done-box.is-complete{border-color:var(--celadon);box-shadow:inset 0 3px 0 var(--celadon)}
.topics-done-actions{display:flex;flex-wrap:wrap;gap:10px;flex:none}
.topics-done-copy{flex:1}
.topics-trails ul{list-style:none;padding:0;margin:12px 0 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.topics-trails a{display:flex;flex-direction:column;gap:4px;height:100%;padding:16px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--card-grad);color:var(--ink);text-decoration:none;transition:border-color .2s}
.topics-trails a:hover{border-color:var(--cinnabar)}
.topics-trail-tag{font-family:var(--round);font-size:13px;letter-spacing:.08em;color:var(--cinnabar-deep)}
.topics-trails b{font-family:var(--round);font-weight:400;font-size:1.08rem}
.topics-trails p{font-size:.9rem;line-height:1.65;opacity:.82;margin:0}
.topics-trails em{font-style:normal;font-size:.86rem;color:var(--cinnabar);margin-top:6px}
.topics-no-trails{font-size:.92rem;line-height:1.8;opacity:.82;margin:0 0 20px}
.topics-quiz{display:grid;gap:10px}
.quiz-card{border:1px solid var(--line);border-radius:var(--radius-sm);padding:14px 16px;background:var(--card-grad)}
.quiz-q{display:flex;gap:10px;align-items:baseline}
.quiz-q span{font-family:var(--round);color:var(--cinnabar);flex:none}
.quiz-q b{font-weight:600;line-height:1.7}
.quiz-reveal{margin-top:10px;padding:6px 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-size:.9rem}
.quiz-reveal:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.quiz-reveal[aria-expanded="true"]{background:var(--cinnabar);border-color:var(--cinnabar);color:var(--on-accent)}
.quiz-answer{margin:10px 0 2px;line-height:1.75;padding-top:10px;border-top:1px dashed var(--line)}
.quiz-options{display:grid;gap:8px;margin-top:12px}
.quiz-option{display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--surface-hi);color:var(--ink);text-align:left;font-size:.96rem;transition:border-color .2s,background .2s}
.quiz-option span{flex:none;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;background:color-mix(in srgb,var(--ink) 10%,transparent);font-family:var(--round);font-size:.8rem}
.quiz-option:hover{border-color:var(--cinnabar)}
.quiz-option.is-picked{border-color:var(--ink-soft)}
.quiz-option.is-right{border-color:var(--celadon);background:color-mix(in srgb,var(--celadon) 18%,var(--surface-hi))}
.quiz-option.is-wrong{border-color:var(--cinnabar);background:color-mix(in srgb,var(--cinnabar) 12%,var(--surface-hi))}
.quiz-feedback{margin:10px 0 0;font-size:.92rem;line-height:1.75;opacity:.9}
.quiz-feedback b{display:block;font-weight:600;margin-bottom:2px}
.quiz-retry{min-height:36px;margin-left:8px;padding:2px 10px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-size:.82rem}
.topics-others{margin-top:36px}
.topics-others ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:10px}
.topics-others a{display:inline-flex;align-items:center;min-height:44px;padding:7px 12px;border:1px solid var(--line);border-radius:999px;color:inherit;text-decoration:none}
.topics-others a:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.topics-others small{font-size:13px;opacity:.7;margin-left:2px}
.topics-dash{display:block}
.topics-dash-top{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:12px}
.topics-clear{min-height:44px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-size:.84rem;flex:none}
.topics-clear:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.topics-recent{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-top:14px}
.topics-recent a{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--surface-hi);text-decoration:none;color:inherit;font-size:.88rem}
.topics-recent a:hover{border-color:var(--cinnabar)}
.topics-recent b{font-family:var(--round);font-weight:400}
.topics-recent span{opacity:.75;font-size:.8rem}
.topics-grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.topics-grid a{display:flex;flex-direction:column;gap:0;height:100%;padding:0;overflow:hidden;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--card-grad);text-decoration:none;color:inherit;transition:border-color .2s,transform .2s}
.topics-grid a:hover{border-color:var(--cinnabar);transform:translateY(-2px)}
.topics-grid a.is-started{border-color:color-mix(in srgb,var(--gold) 55%,var(--line))}
.topics-grid a.is-complete{border-color:var(--celadon);box-shadow:inset 0 2px 0 var(--celadon)}
.topics-grid strong{font-size:1.08rem}
.topics-thumb{display:block;width:100%;aspect-ratio:16/10;overflow:hidden;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--gold) 12%,var(--card-hi)),var(--card-lo));border-bottom:1px solid var(--line)}
.topics-thumb img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 45%;transition:transform .35s}
.topics-grid a:hover .topics-thumb img{transform:scale(1.03)}
.topics-thumb.is-contain img{object-fit:contain;padding:6px 0}
.topics-card-body{display:flex;flex-direction:column;gap:6px;flex:1;padding:14px 16px 16px}
.topics-card-body>span{font-size:.9rem;opacity:.82;line-height:1.6}
.topics-grid em{font-style:normal;font-size:13px;opacity:.68;margin-top:auto}
.topics-grid em i{font-style:normal;color:var(--cinnabar)}
@media (max-width:640px){
  .topics-progress,.topics-done-box{flex-direction:column;align-items:flex-start}
  .topics-progress-side{align-items:flex-start;width:100%}
  .topics-progress-side .topics-bar{width:100%}
  .topics-steps li{grid-template-columns:1fr}
  .topics-grid{grid-template-columns:1fr 1fr}
  .topics-dash-top{flex-direction:column}
  .topics-art-frame{aspect-ratio:4/3;max-height:300px}
}
@media print{
  .topics-check,.topics-start,.topics-clear,.quiz-reveal,.quiz-options,.topics-others,.topics-done-actions{display:none!important}
  .topics-progress,.topics-done-box,.quiz-answer{display:block!important}
}
</style>