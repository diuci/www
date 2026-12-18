<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import topicsData from './topics.json'
import {
  decodeExport, emptyArchive, encodeExport, encodeExport2, loadArchive, loadProgress,
  mergeArchive, readLearnCookie, saveArchive,
} from '../vendor/diuci-core/runtime/progress.mjs'

type Item = { type: string, id: string, title: string, url: string, sub?: string }
type SiteState = { favorites?: Record<string, Item & { addedAt?: number }>, reviews?: Record<string, any>, recent?: (Item & { visitedAt?: number })[], games?: Record<string, any>, daily?: any, extra?: { stories?: string[], topics?: Record<string, any>, note?: string }, updatedAt?: number }

const topicMeta: Record<string, { title: string, steps: number }> = Object.fromEntries((topicsData as any[]).map((t: any) => [t.slug, { title: t.title, steps: Array.isArray(t.steps) ? t.steps.length : 6 }]))
const TOPICS_KEY = 'diuci.topics.v1'
const siteRoots: Record<string, string> = {
  k12: 'https://k12.diuci.com/', ciju: 'https://ciju.diuci.com/gushi/', jiagu: 'https://jiagu.diuci.com/',
  zimi: 'https://zimi.diuci.com/', lian: 'https://lian.diuci.com/', handle: 'https://handle.diuci.com/', play: 'https://play.diuci.com/', home: '/topics/'
}
const siteLabels: Record<string, string> = { home: '主站', k12: '学语文', ciju: '积累馆', jiagu: '画甲骨', zimi: '猜字谜', lian: '连词成句', handle: '汉兜', play: '玩语文' }

const archive = ref<any>(emptyArchive())
const siteId = ref('home')
const importText = ref('')
const message = ref('')
const cookieLast = ref<any>(null)
const loaded = ref(false)
const importedContinue = ref<any>(null)
const topicsLocal = ref<Record<string, any>>({})

const siteStates = computed(() => Object.entries(archive.value.sites || {}) as [string, SiteState][])
const topicEntries = computed(() => Object.entries(topicsLocal.value || {}).filter(([, v]) => v && typeof v === 'object' && Array.isArray((v as any).done)).map(([slug, v]: [string, any]) => ({
  slug, title: topicMeta[slug]?.title || slug, done: v.done.length, steps: topicMeta[slug]?.steps || 6,
  updatedAt: Number(v.updatedAt) || 0, completedAt: Number(v.completedAt) || 0
})).sort((a, b) => b.updatedAt - a.updatedAt))
const topicsStarted = computed(() => topicEntries.value.length)
const topicsCompleted = computed(() => topicEntries.value.filter(t => t.completedAt || t.done >= t.steps).length)
const storyReads = computed(() => {
  const set = new Set<string>()
  for (const [, st] of siteStates.value) for (const slug of st.extra?.stories || []) set.add(slug)
  return [...set]
})
const importedTopics = computed(() => siteStates.value.flatMap(([site, st]) => Object.entries(st.extra?.topics || {}).map(([slug, v]: [string, any]) => ({ site, slug, done: (v.done || []).length, updatedAt: Number(v.updatedAt) || 0 }))))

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
const lastContinue = computed(() => {
  if (importedContinue.value) return importedContinue.value
  if (cookieLast.value) {
    const c = cookieLast.value
    return { label: `上次停在「${c.title || c.i}」`, url: c.u || '', source: '全站学习足迹' }
  }
  const top = topicEntries.value[0]
  if (top) return { label: `主题学习包「${top.title}」学了 ${top.done}/${top.steps} 步`, url: `/topics/${top.slug}/`, source: '本机主题打卡' }
  const rec = recentList.value[0]
  if (rec) return { label: `最近浏览「${rec.title || rec.id}」`, url: rec.url || '', source: '档案' }
  return null
})
const archiveBytes = computed(() => {
  try { return new TextEncoder().encode(JSON.stringify(archive.value)).length } catch { return 0 }
})
const archiveSizeText = computed(() => {
  const kb = archiveBytes.value / 1024
  return kb < 1 ? `${archiveBytes.value} B` : `${kb.toFixed(1)} KB`
})
const capacityPct = computed(() => Math.min(100, Math.round(archiveBytes.value / (5 * 1024 * 1024) * 1000) / 10))

function readTopics() {
  try {
    const raw = localStorage.getItem(TOPICS_KEY)
    if (!raw) { topicsLocal.value = {}; return }
    const parsed = JSON.parse(raw)
    // topics.json 里只有进度对象，过滤掉非对象字段
    topicsLocal.value = parsed && typeof parsed === 'object' ? parsed : {}
  } catch { topicsLocal.value = {} }
}
function refresh() {
  archive.value = loadArchive()
  cookieLast.value = readLearnCookie().last || null
  readTopics()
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
function inferContinue(decoded: any) {
  const site = decoded.site
  const latest = [...(decoded.data?.recent || [])].sort((a: any, b: any) => (b.visitedAt || 0) - (a.visitedAt || 0))[0]
  if (latest && latest.url) return { label: `已导入，继续「${latest.title || latest.id}」`, url: latest.url, source: siteLabels[site] || site }
  const stories = decoded.extra?.stories || []
  if (stories.length) { const slug = stories[stories.length - 1]; return { label: `已导入，继续读故事「${slug}」`, url: `https://ciju.diuci.com/gushi/${encodeURIComponent(slug)}/`, source: '积累馆' } }
  const topics = Object.entries(decoded.extra?.topics || {}).sort((a: any, b: any) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
  if (topics.length) { const slug = topics[0][0]; return { label: `已导入，继续学主题「${slug}」`, url: `/topics/${encodeURIComponent(slug)}/`, source: '主题学习包' } }
  return { label: `已导入「${siteLabels[site] || site}」档案`, url: siteRoots[site] || '', source: '学习档案' }
}
function importCode() {
  const decoded = decodeExport(importText.value)
  if (!decoded) { message.value = '导入码无法识别，请确认复制了完整的 DCP1-、DCP2- 导出码或站内完整 JSON 档案。'; return }
  const merged = mergeArchive(archive.value, decoded)
  archive.value = merged
  importText.value = ''
  importedContinue.value = inferContinue(decoded)
  message.value = `已导入「${siteLabels[decoded.site] || decoded.site}」档案，本机合并保存。`
  refresh()
}
async function pasteImport() {
  try {
    const text = await navigator.clipboard.readText()
    if (!text || !text.trim()) { message.value = '剪贴板里没有可导入的文字。'; return }
    importText.value = text.trim()
    message.value = '已从剪贴板粘贴，确认后点“导入档案”。'
  } catch { message.value = '浏览器没有允许读取剪贴板，请手动粘贴到输入框。' }
}
function exportAll() {
  const code = JSON.stringify({ app: 'diuci.archive', v: 1, exportedAt: new Date().toISOString(), archive: archive.value })
  try {
    const blob = new Blob([code], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `diuci-archive-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    message.value = '已导出完整档案 JSON，可在其他设备用同一文件导入。'
  } catch { message.value = '浏览器不支持下载，请直接复制完整档案 JSON。' }
}
async function copyAll() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(archive.value))
    message.value = '已复制完整档案 JSON 到剪贴板。'
  } catch { message.value = '复制失败，请手动全选复制。' }
}
async function copyImport() {
  const text = importText.value.trim()
  if (!text) { message.value = '先点“生成导出码”或粘贴一段导出码。'; return }
  try { await navigator.clipboard.writeText(text); message.value = '已复制导出码到剪贴板。' } catch { message.value = '复制失败，请手动全选复制。' }
}
function clearAll() {
  if (!window.confirm('确定清空主站收录的所有站点档案吗？各站点自己的收藏与本机主题打卡不受影响。')) return
  archive.value = emptyArchive()
  saveArchive(archive.value)
  importedContinue.value = null
  refresh()
  message.value = '已清空主站档案。'
}
function removeSite(site: string) {
  if (!window.confirm(`只清空主站档案里的「${siteLabels[site] || site}」记录？该站自己的收藏不会受影响。`)) return
  const next = { ...archive.value, sites: { ...(archive.value.sites || {}) } }
  delete next.sites[site]
  archive.value = saveArchive(next)
  if (importedContinue.value?.source === (siteLabels[site] || site)) importedContinue.value = null
  refresh()
  message.value = `已从档案中移除「${siteLabels[site] || site}」。`
}
function exportSite() {
  try {
    const site = siteId.value
    if (site === 'home' || site === 'topics') {
      const extraTopics: Record<string, any> = {}
      for (const t of topicEntries.value) extraTopics[t.slug] = { done: Array.from({ length: t.done }, (_, i) => String(i)), updatedAt: t.updatedAt, completedAt: t.completedAt }
      importText.value = encodeExport2('home', loadProgress('home'), { topics: extraTopics, stories: storyReads.value })
    } else {
      importText.value = encodeExport(site, loadProgress(site))
    }
    message.value = `已生成「${siteLabels[site] || site}」导出码（含本机主题打卡与已导入故事已读），点“导入档案”即可并入主站档案。`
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
      <span class="search-kicker">主站 · 本地学习档案 2.0</span>
      <h1>我的学习档案</h1>
      <p>收藏、主题打卡、故事已读和复习队列都只保存在你自己的浏览器里，不上传服务器、不需要账号。各站点的进度可用 DCP1 / DCP2 导出码汇总到这里。</p>
    </header>

    <section class="me-stats" aria-label="档案总览">
      <div><b>{{ totals.favorites }}</b><span>收藏</span></div>
      <div><b>{{ totals.recent }}</b><span>最近浏览</span></div>
      <div><b>{{ totals.due }}</b><span>今日待复习</span></div>
      <div><b>{{ topicsStarted }}<small>/24</small></b><span>主题在学</span></div>
      <div><b>{{ topicsCompleted }}</b><span>主题学完</span></div>
      <div><b>{{ storyReads.length }}</b><span>导入故事已读</span></div>
    </section>

    <section class="me-card me-continue" aria-live="polite">
      <h2>继续上次</h2>
      <p v-if="lastContinue">{{ lastContinue.label }}<span v-if="lastContinue.url"> · <a :href="lastContinue.url">接着看 →</a></span><em>{{ lastContinue.source }}</em></p>
      <p v-else class="me-empty">还没有学习足迹。可以去 <a href="/topics/">主题学习包</a> 开始第一个 15 分钟学习，或读一篇 <a href="https://ciju.diuci.com/gushi/">故事</a>；回到这里就能看到继续入口。</p>
    </section>

    <section class="me-grid">
      <div class="me-card">
        <div class="me-card-head"><h2>主题学习包进度</h2><span class="me-hint">本机 {{ topicsStarted }} 个在学 · {{ topicsCompleted }} 个已学完</span></div>
        <p v-if="!topicEntries.length" class="me-empty">还没有主题打卡记录。在 <a href="/topics/">24 个主题学习包</a> 里任选一个，点“开始学习”就会记在这里。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="t in topicEntries.slice(0, 8)" :key="t.slug">
            <a :href="`/topics/${t.slug}/`">{{ t.title }}</a>
            <span class="me-progress-pill">{{ t.done }}/{{ t.steps }} 步<template v-if="t.completedAt || t.done >= t.steps"> · 已学完</template></span>
            <small>更新 {{ fmt(t.updatedAt) }}</small>
          </li>
        </ul>
        <p v-if="importedTopics.length" class="me-hint">另有 {{ importedTopics.length }} 个来自导入档案的主题记录（只读摘要）。</p>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>最近读完的故事</h2><span class="me-hint">来自导入的 DCP2 故事已读</span></div>
        <p v-if="!storyReads.length" class="me-empty">还没有导入故事已读。到积累馆故事馆读完一篇后，在 <a href="https://ciju.diuci.com/gushi/">故事馆首页</a> 导出已读码，再回这里粘贴导入。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="slug in storyReads.slice(-12).reverse()" :key="slug">
            <a :href="`https://ciju.diuci.com/gushi/${slug}/`">{{ slug }}</a>
            <small>故事馆已读</small>
          </li>
        </ul>
      </div>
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
        <p v-if="!siteStates.length" class="me-empty">还没有导入任何站点档案。可以在下方把本机主题打卡生成 DCP2 导出码并入，或到各站导出 DCP1 档案码粘贴进来。</p>
        <ul v-else class="me-site-list">
          <li v-for="[site, st] in siteStates" :key="site">
            <b>{{ siteLabels[site] || site }}</b>
            <span>收藏 {{ Object.keys(st.favorites || {}).length }} · 最近 {{ (st.recent || []).length }} · 复习 {{ Object.keys(st.reviews || {}).length }}<template v-if="(st.extra?.stories || []).length"> · 故事 {{ (st.extra?.stories || []).length }}</template></span>
            <small>更新于 {{ fmt(st.updatedAt) }}</small>
            <button type="button" class="me-btn me-btn-mini" @click="removeSite(site)">清空此站</button>
          </li>
        </ul>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>导入 / 导出</h2><span class="me-hint">DCP1 / DCP2 / 完整 JSON 均可</span></div>
        <label class="me-label" for="me-import">粘贴分站导出码或完整 JSON</label>
        <textarea id="me-import" v-model="importText" class="me-textarea" rows="3" placeholder="DCP1-…… / DCP2-…… / 完整 JSON 档案"></textarea>
        <div class="me-actions">
          <button type="button" class="me-btn me-btn-ok" @click="importCode">导入档案</button>
          <button type="button" class="me-btn" @click="pasteImport">从剪贴板粘贴</button>
          <button type="button" class="me-btn" @click="exportAll">下载全部 JSON</button>
          <button type="button" class="me-btn" @click="copyAll">复制全部 JSON</button>
        </div>
        <label class="me-label" for="me-site">生成导出码（含本机主题打卡与故事已读）</label>
        <div class="me-inline">
          <select id="me-site" v-model="siteId" class="me-select" aria-label="选择要导出的站点">
            <option value="home">主站本机档案（DCP2）</option>
            <option value="k12">学语文 k12</option>
            <option value="ciju">积累馆 ciju</option>
            <option value="jiagu">画甲骨 jiagu</option>
            <option value="zimi">猜字谜 zimi</option>
            <option value="play">游戏乐园 play</option>
          </select>
          <button type="button" class="me-btn" @click="exportSite">生成导出码</button>
          <button type="button" class="me-btn" @click="copyImport">复制导出码</button>
          <button type="button" class="me-btn me-btn-danger" @click="clearAll">清空主站档案</button>
        </div>
        <p class="me-capacity" :class="{ 'is-warn': capacityPct >= 80 }">主站档案本机占用约 <b>{{ archiveSizeText }}</b>（{{ capacityPct }}% / 常见浏览器约 5 MB 配额）。空间不足时，可先下载 JSON 备份，再按站清空。</p>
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
    <p class="me-foot">隐私说明：档案保存在本机浏览器 localStorage；主站不会收到你的收藏内容。跨子域自动同步未启用。<a href="/legal/">查看隐私与免责</a></p>
  </main>
</template>

<style scoped>
.me-page{max-width:1040px;padding-block:36px 56px}
.me-hero{text-align:center;margin-bottom:22px}
.search-kicker{display:inline-block;color:var(--cinnabar);font-family:var(--round);font-size:14px;letter-spacing:.1em;margin-bottom:8px}
.me-hero h1{margin:0 0 10px}
.me-hero p{color:var(--ink-soft);max-width:68ch;margin:0 auto;line-height:1.8}
.me-stats{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin:18px 0}
.me-stats div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px 6px;border:1px solid var(--line);border-radius:14px;background:var(--surface-hi)}
.me-stats b{font-family:var(--round);font-size:24px;color:var(--cinnabar)}
.me-stats b small{font-size:12px;color:var(--ink-faint)}
.me-stats span{font-size:12.5px;color:var(--ink-soft)}
.me-card{padding:18px 20px;border:1px solid var(--line);border-radius:16px;background:var(--surface-hi);margin-bottom:14px}
.me-card h2{font-family:var(--round);font-size:18px;margin:0}
.me-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.me-hint{font-size:12px;color:var(--ink-faint)}
.me-empty{color:var(--ink-soft);font-size:14px;line-height:1.8;margin:4px 0}
.me-empty a{color:var(--cinnabar)}
.me-continue p{margin:8px 0 0;color:var(--ink-soft);line-height:1.8}
.me-continue p em{font-style:normal;color:var(--ink-faint);font-size:12px;margin-left:8px}
.me-continue a{color:var(--cinnabar);font-weight:600}
.me-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.me-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.me-list-compact li{padding:8px 10px;flex-wrap:wrap}
.me-item-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.me-item-main a,.me-list-compact a{color:var(--ink);font-family:var(--round);text-decoration:none}
.me-item-main a:hover,.me-list-compact a:hover{color:var(--cinnabar)}
.me-item-main small,.me-list-compact small{color:var(--ink-faint);font-size:12px}
.me-progress-pill{font-size:12px;color:var(--cinnabar);border:1px solid var(--line);border-radius:999px;padding:2px 10px}
.me-item-actions{display:flex;gap:6px;flex:none}
.me-btn{min-height:44px;padding:8px 16px;border:1px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);font-size:13px;cursor:pointer}
.me-btn:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.me-btn:focus-visible{outline:2px solid var(--cinnabar);outline-offset:2px}
.me-btn-ok{background:var(--cinnabar);border-color:var(--cinnabar);color:var(--on-accent)}
.me-btn-ok:hover{color:var(--on-accent);filter:brightness(1.06)}
.me-btn-danger{color:var(--cinnabar)}
.me-btn-mini{min-height:36px;padding:4px 10px;font-size:12px}
.me-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.me-site-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.me-site-list li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-size:13px}
.me-site-list b{font-family:var(--round)}
.me-site-list span{color:var(--ink-soft);flex:1;min-width:140px}
.me-site-list small{color:var(--ink-faint)}
.me-label{display:block;font-size:13px;color:var(--ink-soft);margin:10px 0 6px}
.me-textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);padding:8px 10px;font:inherit;font-size:13px;resize:vertical}
.me-actions,.me-inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.me-select{min-height:44px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);padding:4px 12px;font:inherit;font-size:13px}
.me-capacity{margin:10px 0 0;font-size:12.5px;line-height:1.7;color:var(--ink-faint)}
.me-capacity.is-warn{color:var(--cinnabar)}
.me-message{margin:10px 0 0;color:var(--cinnabar);font-size:13px;line-height:1.7}
.me-foot{text-align:center;color:var(--ink-faint);font-size:13px;margin:18px 0 0;line-height:1.8}
.me-foot a{color:var(--ink-soft)}
@media(max-width:860px){.me-stats{grid-template-columns:repeat(3,1fr)}}
@media(max-width:720px){.me-grid{grid-template-columns:1fr}.me-stats{grid-template-columns:repeat(2,1fr)}.me-page{padding-top:22px}.me-card{padding:16px 14px}}
</style>