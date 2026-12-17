<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  clearProgress, decodeExport, dueReviews, emptyArchive, encodeExport, loadArchive, loadProgress,
  mergeArchive, readLearnCookie, recordRecent, recordReview, saveArchive, toggleFavorite, allReviews,
} from '../vendor/diuci-core/runtime/progress.mjs'

type Item = { type: string, id: string, title: string, url: string, sub?: string }
type SiteState = { favorites?: Record<string, Item & { addedAt?: number }>, reviews?: Record<string, any>, recent?: (Item & { visitedAt?: number })[], games?: Record<string, any>, daily?: any, updatedAt?: number }

const archive = ref<any>(emptyArchive())
const siteId = ref('home')
const importText = ref('')
const message = ref('')
const cookieLast = ref<any>(null)
const loaded = ref(false)

const siteStates = computed(() => Object.entries(archive.value.sites || {}) as [string, SiteState][])
const totals = computed(() => {
  let favorites = 0, recent = 0, due = 0, games = 0
  const now = Date.now()
  for (const [, st] of siteStates.value) {
    favorites += Object.keys(st.favorites || {}).length
    recent += (st.recent || []).length
    games += Object.keys(st.games || {}).length
    for (const [key, review] of Object.entries(st.reviews || {})) {
      if (st.favorites?.[key] && Number((review as any).due) <= now) due++
    }
  }
  return { favorites, recent, due, games }
})
const dueList = computed(() => {
  const now = Date.now()
  const rows: any[] = []
  const order = ['1', '3', '7']
  for (const [site, st] of siteStates.value) {
    for (const [key, review] of Object.entries(st.reviews || {})) {
      const item = st.favorites?.[key]
      if (!item) continue
      if (Number((review as any).due) > now) continue
      rows.push({ site, key, item, review, label: `第 ${order[Number((review as any).box) || 0]} 轮` })
    }
  }
  return rows.sort((a, b) => (a.review.due || 0) - (b.review.due || 0))
})
const recentList = computed(() => {
  const rows: any[] = []
  for (const [site, st] of siteStates.value) for (const r of st.recent || []) rows.push({ site, ...r })
  return rows.sort((a, b) => (b.visitedAt || 0) - (a.visitedAt || 0)).slice(0, 20)
})
const favoriteList = computed(() => {
  const rows: any[] = []
  for (const [site, st] of siteStates.value) for (const [key, item] of Object.entries(st.favorites || {})) rows.push({ site, key, ...item })
  return rows.sort((a, b) => ((b as any).addedAt || 0) - ((a as any).addedAt || 0)).slice(0, 40)
})

function refresh() {
  archive.value = loadArchive()
  cookieLast.value = readLearnCookie().last || null
  loaded.value = true
}
const DAY = 86400000
const REVIEW_DAYS = [1, 3, 7]
function markReview(row: any, remembered: boolean) {
  const st = archive.value.sites[row.site]
  if (!st) return
  const now = Date.now()
  const cur = st.reviews[row.key] || { box: 0, due: now, last: 0, lapses: 0 }
  if (remembered) {
    const box = Math.min((cur.box || 0) + 1, REVIEW_DAYS.length - 1)
    st.reviews[row.key] = { box, due: now + REVIEW_DAYS[box] * DAY, last: now, lapses: cur.lapses || 0 }
  } else {
    st.reviews[row.key] = { box: 0, due: now + REVIEW_DAYS[0] * DAY, last: now, lapses: (cur.lapses || 0) + 1 }
  }
  saveArchive(archive.value)
  refresh()
  message.value = remembered ? '已推进到下一轮复习。' : '已放回第一轮，明天再见。'
}
function importCode() {
  const decoded = decodeExport(importText.value)
  if (!decoded) { message.value = '导入码无法识别，请确认复制了完整的 DCP1- 开头导出码。'; return }
  archive.value = mergeArchive(archive.value, decoded)
  importText.value = ''
  message.value = `已导入「${decoded.site}」档案。`
  refresh()
}
function exportAll() {
  const code = JSON.stringify(archive.value)
  try {
    const blob = new Blob([code], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `diuci-archive-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    message.value = '已导出完整档案 JSON。'
  } catch { message.value = '浏览器不支持下载，请直接复制下方内容。' }
}
async function copyAll() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(archive.value))
    message.value = '已复制完整档案 JSON到剪贴板。'
  } catch { message.value = '复制失败，请手动保存。' }
}
function clearAll() {
  if (!window.confirm('确定清空主站收录的所有站点档案吗？各站点自己的收藏不受影响。')) return
  archive.value = emptyArchive()
  saveArchive(archive.value)
  refresh()
  message.value = '已清空主站档案。'
}
function exportSite() {
  try {
    const code = encodeExport(siteId.value, loadProgress(siteId.value))
    importText.value = code
    message.value = `已生成「${siteId.value}」当前站点的导出码（需在对应站点导出最新数据）。`
  } catch { message.value = '导出失败。' }
}
function fmt(ts?: number) {
  if (!ts) return '—'
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
onMounted(refresh)
</script>

<template>
  <main class="me-page dc-container" id="main-content" tabindex="-1">
    <header class="me-hero">
      <span class="search-kicker">主站 · 本地学习档案</span>
      <h1>我的学习档案</h1>
      <p>收藏、最近浏览和复习队列都只保存在你自己的浏览器里，不上传服务器、不需要账号。各站点的进度可用导出码汇总到这里。</p>
    </header>

    <section class="me-stats" aria-label="档案总览">
      <div><b>{{ totals.favorites }}</b><span>收藏</span></div>
      <div><b>{{ totals.recent }}</b><span>最近浏览</span></div>
      <div><b>{{ totals.due }}</b><span>今日待复习</span></div>
      <div><b>{{ totals.games }}</b><span>游戏记录</span></div>
    </section>

    <section v-if="cookieLast" class="me-card me-continue">
      <h2>继续上次</h2>
      <p>上次停在「{{ cookieLast.title || cookieLast.i }}」<span v-if="cookieLast.u"> · <a :href="cookieLast.u">接着看 →</a></span></p>
    </section>

    <section class="me-card">
      <div class="me-card-head">
        <h2>今日复习</h2>
        <span class="me-hint">按 1 / 3 / 7 天间隔安排；记住了推进，忘了回到第一轮</span>
      </div>
      <p v-if="!loaded" class="me-empty">正在读取本地档案…</p>
      <p v-else-if="!dueList.length" class="me-empty">今天没有到期的复习项。先去各站收藏几条，明天就会出现在这里。</p>
      <ul v-else class="me-list">
        <li v-for="row in dueList" :key="row.site + row.key">
          <div class="me-item-main">
            <a v-if="row.item.url" :href="row.item.url">{{ row.item.title || row.item.id }}</a>
            <b v-else>{{ row.item.title || row.item.id }}</b>
            <small>{{ row.site }} · {{ row.item.type }} · {{ row.label }}</small>
          </div>
          <div class="me-item-actions">
            <button type="button" class="me-btn me-btn-ok" @click="markReview(row, true)">记住了</button>
            <button type="button" class="me-btn" @click="markReview(row, false)">再复习</button>
          </div>
        </li>
      </ul>
    </section>

    <section class="me-grid">
      <div class="me-card">
        <div class="me-card-head"><h2>各站档案</h2><span class="me-hint">{{ siteStates.length ? siteStates.length + ' 个站点' : '尚未导入' }}</span></div>
        <p v-if="!siteStates.length" class="me-empty">还没有导入任何站点档案。在分站点的收藏/学习按钮旁可以导出 DCP1- 开头导出码，粘贴到下方即可汇总。</p>
        <ul v-else class="me-site-list">
          <li v-for="[site, st] in siteStates" :key="site">
            <b>{{ site }}</b>
            <span>收藏 {{ Object.keys(st.favorites || {}).length }} · 最近 {{ (st.recent || []).length }} · 复习 {{ Object.keys(st.reviews || {}).length }}</span>
            <small>更新于 {{ fmt(st.updatedAt) }}</small>
          </li>
        </ul>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>导入 / 导出</h2><span class="me-hint">DCP1 导出码或 JSON 档案</span></div>
        <label class="me-label" for="me-import">粘贴分站导出码</label>
        <textarea id="me-import" v-model="importText" class="me-textarea" rows="3" placeholder="DCP1-……"></textarea>
        <div class="me-actions">
          <button type="button" class="me-btn me-btn-ok" @click="importCode">导入</button>
          <button type="button" class="me-btn" @click="exportAll">下载全部 JSON</button>
          <button type="button" class="me-btn" @click="copyAll">复制全部 JSON</button>
        </div>
        <label class="me-label" for="me-site">从当前站点生成导出码（主站数据）</label>
        <div class="me-inline">
          <select id="me-site" v-model="siteId" class="me-select">
            <option value="home">主站 home</option>
            <option value="k12">学语文 k12</option>
            <option value="ciju">积累馆 ciju</option>
            <option value="jiagu">画甲骨 jiagu</option>
            <option value="zimi">猜字谜 zimi</option>
            <option value="play">游戏乐园 play</option>
          </select>
          <button type="button" class="me-btn" @click="exportSite">生成</button>
          <button type="button" class="me-btn me-btn-danger" @click="clearAll">清空主站档案</button>
        </div>
        <p v-if="message" class="me-message" role="status" aria-live="polite">{{ message }}</p>
      </div>
    </section>

    <section class="me-grid">
      <div class="me-card">
        <div class="me-card-head"><h2>最近浏览</h2><span class="me-hint">最多 20 条</span></div>
        <p v-if="!recentList.length" class="me-empty">暂无最近浏览。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="r in recentList" :key="r.site + r.type + r.id">
            <a v-if="r.url" :href="r.url">{{ r.title || r.id }}</a><b v-else>{{ r.title || r.id }}</b>
            <small>{{ r.site }} · {{ fmt(r.visitedAt) }}</small>
          </li>
        </ul>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>全部收藏</h2><span class="me-hint">最多显示 40 条</span></div>
        <p v-if="!favoriteList.length" class="me-empty">暂无收藏。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="f in favoriteList" :key="f.site + f.key">
            <a v-if="f.url" :href="f.url">{{ f.title || f.id }}</a><b v-else>{{ f.title || f.id }}</b>
            <small>{{ f.site }} · {{ f.type }}</small>
          </li>
        </ul>
      </div>
    </section>
    <p class="me-foot">隐私说明：档案保存在本机浏览器 localStorage；主站不会收到你的收藏内容。<a href="/legal/">查看隐私与免责</a></p>
  </main>
</template>

<style scoped>
.me-page{max-width:1040px;padding-block:36px 56px}
.me-hero{text-align:center;margin-bottom:22px}
.search-kicker{display:inline-block;color:var(--cinnabar);font-family:var(--round);font-size:14px;letter-spacing:.1em;margin-bottom:8px}
.me-hero h1{margin:0 0 10px}
.me-hero p{color:var(--ink-soft);max-width:64ch;margin:0 auto}
.me-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}
.me-stats div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px 8px;border:1px solid var(--line);border-radius:14px;background:var(--surface-hi)}
.me-stats b{font-family:var(--round);font-size:24px;color:var(--cinnabar)}
.me-stats span{font-size:13px;color:var(--ink-soft)}
.me-card{padding:18px 20px;border:1px solid var(--line);border-radius:16px;background:var(--surface-hi);margin-bottom:14px}
.me-card h2{font-family:var(--round);font-size:18px;margin:0}
.me-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.me-hint{font-size:12px;color:var(--ink-faint)}
.me-empty{color:var(--ink-soft);font-size:14px;line-height:1.8;margin:4px 0}
.me-continue p{margin:8px 0 0;color:var(--ink-soft)}
.me-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.me-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.me-list-compact li{padding:8px 10px;flex-wrap:wrap}
.me-item-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.me-item-main a{color:var(--ink);font-family:var(--round);text-decoration:none}
.me-item-main a:hover{color:var(--cinnabar)}
.me-item-main small,.me-list-compact small{color:var(--ink-faint);font-size:12px}
.me-item-actions{display:flex;gap:6px;flex:none}
.me-btn{min-height:36px;padding:6px 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);font-size:13px;cursor:pointer}
.me-btn:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.me-btn-ok{background:var(--cinnabar);border-color:var(--cinnabar);color:var(--on-accent)}
.me-btn-ok:hover{color:var(--on-accent);filter:brightness(1.06)}
.me-btn-danger{color:var(--cinnabar)}
.me-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.me-site-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.me-site-list li{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-size:13px}
.me-site-list b{font-family:var(--round)}
.me-site-list span{color:var(--ink-soft);flex:1}
.me-site-list small{color:var(--ink-faint)}
.me-label{display:block;font-size:13px;color:var(--ink-soft);margin:8px 0 6px}
.me-textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);padding:8px 10px;font:inherit;font-size:13px;resize:vertical}
.me-actions,.me-inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.me-select{min-height:36px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);padding:4px 10px;font:inherit;font-size:13px}
.me-message{margin:10px 0 0;color:var(--cinnabar);font-size:13px}
.me-foot{text-align:center;color:var(--ink-faint);font-size:13px;margin:18px 0 0}
.me-foot a{color:var(--ink-soft)}
@media(max-width:720px){.me-grid{grid-template-columns:1fr}.me-stats{grid-template-columns:repeat(2,1fr)}.me-page{padding-top:22px}}
</style>