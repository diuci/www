<script setup lang="ts">
import { computed } from 'vue'
import topics from './topics.json'

const props = defineProps<{ slug?: string }>()
const items = topics as any[]
const current = computed(() => (props.slug ? items.find((t) => t.slug === props.slug) : null))
const others = computed(() => items.filter((t) => t.slug !== props.slug))
</script>

<template>
  <main id="main-content" tabindex="-1" class="dc-page-in topics-page">
    <div class="wrap">
      <template v-if="current">
        <nav class="topics-crumb" aria-label="面包屑">
          <a href="/">首页</a><span aria-hidden="true">/</span><a href="/topics/">主题学习包</a><span aria-hidden="true">/</span><span>{{ current.title }}</span>
        </nav>
        <header class="topics-head">
          <span class="eyebrow"><span class="dot"></span>主题学习包 · {{ current.stage }}</span>
          <h1>{{ current.title }}</h1>
          <p class="topics-sub">{{ current.subtitle }}</p>
          <p class="topics-goal">{{ current.goal }}</p>
        </header>
        <section aria-labelledby="steps-title">
          <h2 id="steps-title">15 分钟学习顺序</h2>
          <ol class="topics-steps">
            <li v-for="(s, i) in current.steps" :key="i">
              <span class="topics-no">{{ String(Number(i) + 1).padStart(2, '0') }}</span>
              <div>
                <h3>{{ s.title }}</h3>
                <p>{{ s.text }}</p>
                <a :href="s.href" class="topics-link">去这一站 <span aria-hidden="true">→</span></a>
              </div>
            </li>
          </ol>
        </section>
        <section aria-labelledby="quiz-title" class="topics-quiz">
          <h2 id="quiz-title">三问自测</h2>
          <details v-for="(q, i) in current.quiz" :key="i">
            <summary><span>问 {{ Number(i) + 1 }}</span>{{ q.q }}</summary>
            <p>{{ q.a }}</p>
          </details>
        </section>
        <nav class="topics-others" aria-label="其他主题">
          <h2>接着学其他主题</h2>
          <ul>
            <li v-for="t in others" :key="t.slug"><a :href="`/topics/${t.slug}/`">{{ t.title }}</a></li>
          </ul>
        </nav>
      </template>
      <template v-else>
        <header class="topics-head">
          <span class="eyebrow"><span class="dot"></span>主题学习包 · 24 个主题</span>
          <h1>十五分钟，学会一个主题</h1>
          <p class="topics-sub">每个主题包给出一条跨站学习顺序、六条站内链接和三道自测题。</p>
        </header>
        <ul class="topics-grid">
          <li v-for="t in items" :key="t.slug">
            <a :href="`/topics/${t.slug}/`">
              <strong>{{ t.title }}</strong>
              <span>{{ t.subtitle }}</span>
              <em>{{ t.stage }}</em>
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
.topics-crumb a{color:var(--accent,#9b2c1e);text-decoration:underline}
.topics-head{max-width:760px;margin-bottom:28px}
.topics-head h1{font-size:clamp(1.9rem,4vw,2.8rem);margin:10px 0 6px}
.topics-sub{font-size:1.08rem;opacity:.86;margin:0 0 8px}
.topics-goal{opacity:.85;line-height:1.8}
.topics-steps{list-style:none;padding:0;margin:18px 0 30px;display:grid;gap:14px}
.topics-steps li{display:grid;grid-template-columns:44px 1fr;gap:14px;padding:16px;border:1px solid var(--line,#e3d9c8);border-radius:14px;background:var(--card,#fffaf0)}
.topics-no{font-weight:700;font-size:1.1rem;color:var(--accent,#9b2c1e)}
.topics-steps h3{margin:0 0 4px;font-size:1.05rem}
.topics-steps p{margin:0 0 8px;opacity:.86;line-height:1.7}
.topics-link{font-weight:600;color:var(--accent,#9b2c1e)}
.topics-quiz details{border:1px solid var(--line,#e3d9c8);border-radius:12px;padding:12px 16px;margin-bottom:10px;background:var(--card,#fffaf0)}
.topics-quiz summary{cursor:pointer;font-weight:600}
.topics-quiz summary span{margin-right:10px;color:var(--accent,#9b2c1e)}
.topics-quiz p{margin:10px 0 2px;line-height:1.75}
.topics-others{margin-top:36px}
.topics-others ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:10px}
.topics-others a{display:inline-block;padding:7px 12px;border:1px solid var(--line,#e3d9c8);border-radius:999px;color:inherit}
.topics-grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.topics-grid a{display:flex;flex-direction:column;gap:6px;height:100%;padding:18px;border:1px solid var(--line,#e3d9c8);border-radius:14px;background:var(--card,#fffaf0);text-decoration:none;color:inherit}
.topics-grid strong{font-size:1.08rem}
.topics-grid span{font-size:.9rem;opacity:.82;line-height:1.6}
.topics-grid em{font-style:normal;font-size:.8rem;opacity:.68;margin-top:auto}
@media (max-width:640px){.topics-steps li{grid-template-columns:1fr}.topics-grid{grid-template-columns:1fr 1fr}}
</style>