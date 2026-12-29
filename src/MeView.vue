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
const siteLabels: Record<string, string> = { home: '主站', k12: '学语文', ciju: '积累馆', jiagu: '画甲骨', zimi: '猜字谜', lian: '连词成句', handle: '汉兜', play: '游戏乐园' }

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
  let favorites = 0, recent = 0, games = 0
  for (const [, st] of siteStates.value) {
    favorites += Object.keys(st.favorites || {}).length
    recent += (st.recent || []).length
    games += Object.keys(st.games || {}).length
  }
  return { favorites, recent, games }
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
    return { label: `上次停在「${c.title || c.i}」`, url: c.u || '', source: '全站足迹' }
  }
  const top = topicEntries.value[0]
  if (top) return { label: `主题探索包「${top.title}」玩了 ${top.done}/${top.steps} 步`, url: `/topics/${top.slug}/`, source: '本机主题打卡' }
  const rec = recentList.value[0]
  if (rec) return { label: `最近逛过「${rec.title || rec.id}」`, url: rec.url || '', source: '小书箱' }
  return null
})

// 贴纸墙：不联网、不排行，只按本机小书箱里的收获点亮。
const stickers = computed(() => [
  { id: 'open', mark: '箱', name: '小书箱开张', desc: '收下第一样东西', on: totals.value.favorites + totals.value.recent > 0 },
  { id: 'topic', mark: '探', name: '主题探险家', desc: '开始一个主题探索包', on: topicsStarted.value > 0 },
  { id: 'finish', mark: '通', name: '通关小达人', desc: '玩透一个主题探索包', on: topicsCompleted.value > 0 },
  { id: 'story', mark: '故', name: '故事迷', desc: '读完一篇故事并带进来', on: storyReads.value.length > 0 },
  { id: 'game', mark: '游', name: '游戏小能手', desc: '在一个游戏里留下成绩', on: totals.value.games > 0 },
  { id: 'walk', mark: '逛', name: '常来逛逛', desc: '最近逛过 5 个地方', on: totals.value.recent >= 5 }
])
const litCount = computed(() => stickers.value.filter(s => s.on).length)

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
    topicsLocal.value = parsed && typeof parsed === 'object' ? parsed : {}
  } catch { topicsLocal.value = {} }
}
function refresh() {
  archive.value = loadArchive()
  cookieLast.value = readLearnCookie().last || null
  readTopics()
  loaded.value = true
}
function inferContinue(decoded: any) {
  const site = decoded.site
  const latest = [...(decoded.data?.recent || [])].sort((a: any, b: any) => (b.visitedAt || 0) - (a.visitedAt || 0))[0]
  if (latest && latest.url) return { label: `已导入，继续「${latest.title || latest.id}」`, url: latest.url, source: siteLabels[site] || site }
  const stories = decoded.extra?.stories || []
  if (stories.length) { const slug = stories[stories.length - 1]; return { label: `已导入，继续读故事「${slug}」`, url: `https://ciju.diuci.com/gushi/${encodeURIComponent(slug)}/`, source: '积累馆' } }
  const topics = Object.entries(decoded.extra?.topics || {}).sort((a: any, b: any) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
  if (topics.length) { const slug = topics[0][0]; return { label: `已导入，继续玩主题「${slug}」`, url: `/topics/${encodeURIComponent(slug)}/`, source: '主题探索包' } }
  return { label: `已导入「${siteLabels[site] || site}」的档案`, url: siteRoots[site] || '', source: '小书箱' }
}
function importCode() {
  const decoded = decodeExport(importText.value)
  if (!decoded) { message.value = '导入码认不出来，请确认复制了完整的 DCP1-、DCP2- 导出码或站内完整 JSON 档案。'; return }
  const merged = mergeArchive(archive.value, decoded)
  archive.value = merged
  importText.value = ''
  importedContinue.value = inferContinue(decoded)
  message.value = `已把「${siteLabels[decoded.site] || decoded.site}」的档案放进小书箱，和本机的合在一起了。`
  refresh()
}
async function pasteImport() {
  try {
    const text = await navigator.clipboard.readText()
    if (!text || !text.trim()) { message.value = '剪贴板里没有可导入的文字。'; return }
    importText.value = text.trim()
    message.value = '已从剪贴板粘贴，确认后点“放进来”。'
  } catch { message.value = '浏览器没有允许读取剪贴板，请手动粘贴到输入框里。' }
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
    message.value = '已下载整只小书箱的 JSON，在别的设备用同一文件就能带过去。'
  } catch { message.value = '浏览器不支持下载，请直接复制完整档案 JSON。' }
}
async function copyAll() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(archive.value))
    message.value = '已复制整只小书箱的 JSON 到剪贴板。'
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
  message.value = `已从小书箱里取出「${siteLabels[site] || site}」的档案。`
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
    message.value = `已生成「${siteLabels[site] || site}」导出码（含本机主题打卡与已导入故事已读），点“放进来”就能并入小书箱。`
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
      <span class="search-kicker">主站 · 我的小书箱</span>
      <h1>我的小书箱</h1>
      <p>你收起来的好句子、读过的故事、玩过的高分和贴纸，都装在这只小书箱里。只放在这台设备上，不用登录，也不会上传。</p>
    </header>

    <section class="me-stats" aria-label="小书箱里有什么">
      <div><b>{{ totals.favorites }}</b><span>收着的好东西</span></div>
      <div><b>{{ totals.recent }}</b><span>最近逛过</span></div>
      <div><b>{{ topicsStarted }}<small>/24</small></b><span>在玩的主题</span></div>
      <div><b>{{ topicsCompleted }}</b><span>玩透的主题</span></div>
      <div><b>{{ storyReads.length }}</b><span>读过的故事</span></div>
      <div><b>{{ totals.games }}</b><span>玩过的游戏</span></div>
    </section>

    <section class="me-card me-stickers" aria-label="我的贴纸">
      <div class="me-card-head"><h2>我的贴纸</h2><span class="me-hint">已点亮 {{ litCount }} / {{ stickers.length }} 张 · 多逛逛就会亮</span></div>
      <ul class="sticker-wall">
        <li v-for="s in stickers" :key="s.id" class="sticker" :class="{ on: s.on }">
          <span class="sticker-mark" aria-hidden="true">{{ s.on ? s.mark : '?' }}</span>
          <b>{{ s.name }}</b>
          <small>{{ s.desc }}</small>
        </li>
      </ul>
    </section>

    <section class="me-card me-continue" aria-live="polite">
      <h2>接着上次</h2>
      <p v-if="lastContinue">{{ lastContinue.label }}<span v-if="lastContinue.url"> · <a :href="lastContinue.url">接着玩 →</a></span><em>{{ lastContinue.source }}</em></p>
      <p v-else class="me-empty">小书箱还是空的。可以去 <a href="/topics/">主题探索包</a> 挑一个主题玩起来，或者读一篇 <a href="https://ciju.diuci.com/gushi/">故事</a>；再回到这里，就会有“接着上次”啦。</p>
    </section>

    <section class="me-grid">
      <div class="me-card">
        <div class="me-card-head"><h2>在玩的主题</h2><span class="me-hint">本机 {{ topicsStarted }} 个在玩 · {{ topicsCompleted }} 个已玩透</span></div>
        <p v-if="!topicEntries.length" class="me-empty">还没有主题打卡记录。在 <a href="/topics/">24 个主题探索包</a> 里任选一个，点“开始玩”就会记在这里。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="t in topicEntries.slice(0, 8)" :key="t.slug">
            <a :href="`/topics/${t.slug}/`">{{ t.title }}</a>
            <span class="me-progress-pill">{{ t.done }}/{{ t.steps }} 步<template v-if="t.completedAt || t.done >= t.steps"> · 已玩透</template></span>
            <small>更新 {{ fmt(t.updatedAt) }}</small>
          </li>
        </ul>
        <p v-if="importedTopics.length" class="me-hint">另有 {{ importedTopics.length }} 个来自导入档案的主题记录（只读摘要）。</p>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>读过的故事</h2><span class="me-hint">来自导入的 DCP2 故事已读</span></div>
        <p v-if="!storyReads.length" class="me-empty">还没有导入故事已读。到积累馆故事馆读完一篇后，在 <a href="https://ciju.diuci.com/gushi/">故事馆首页</a> 导出已读码，再回这里粘贴进来。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="slug in storyReads.slice(-12).reverse()" :key="slug">
            <a :href="`https://ciju.diuci.com/gushi/${slug}/`">{{ slug }}</a>
            <small>故事馆已读</small>
          </li>
        </ul>
      </div>
    </section>

    <section class="me-grid">
      <div class="me-card">
        <div class="me-card-head"><h2>各个乐园的档案</h2><span class="me-hint">{{ siteStates.length ? siteStates.length + ' 个乐园' : '还没放进来' }}</span></div>
        <p v-if="!siteStates.length" class="me-empty">小书箱里还没有任何乐园的档案。可以在下方把本机主题打卡生成 DCP2 导出码放进来，或到各站导出 DCP1 档案码粘贴进来。</p>
        <ul v-else class="me-site-list">
          <li v-for="[site, st] in siteStates" :key="site">
            <b>{{ siteLabels[site] || site }}</b>
            <span>收着 {{ Object.keys(st.favorites || {}).length }} · 逛过 {{ (st.recent || []).length }} · 游戏 {{ Object.keys(st.games || {}).length }}<template v-if="(st.extra?.stories || []).length"> · 故事 {{ (st.extra?.stories || []).length }}</template></span>
            <small>更新于 {{ fmt(st.updatedAt) }}</small>
            <button type="button" class="me-btn me-btn-mini" @click="removeSite(site)">取出此站</button>
          </li>
        </ul>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>搬进搬出</h2><span class="me-hint">DCP1 / DCP2 / 完整 JSON 都认</span></div>
        <label class="me-label" for="me-import">粘贴分站导出码或完整 JSON</label>
        <textarea id="me-import" v-model="importText" class="me-textarea" rows="3" placeholder="DCP1-…… / DCP2-…… / 完整 JSON 档案"></textarea>
        <div class="me-actions">
          <button type="button" class="me-btn me-btn-ok" @click="importCode">放进来</button>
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
        <p class="me-capacity" :class="{ 'is-warn': capacityPct >= 80 }">小书箱本机占用约 <b>{{ archiveSizeText }}</b>（{{ capacityPct }}% / 常见浏览器约 5 MB 配额）。空间不够时，可先下载 JSON 备份，再按站取出。</p>
        <p v-if="message" class="me-message" role="status" aria-live="polite">{{ message }}</p>
      </div>
    </section>

    <section class="me-grid">
      <div class="me-card">
        <div class="me-card-head"><h2>最近逛过</h2><span class="me-hint">最多 20 条</span></div>
        <p v-if="!recentList.length" class="me-empty">暂无最近浏览。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="r in recentList" :key="r.site + r.type + r.id">
            <a v-if="r.url" :href="r.url">{{ r.title || r.id }}</a><b v-else>{{ r.title || r.id }}</b>
            <small>{{ siteLabels[r.site] || r.site }} · {{ fmt(r.visitedAt) }}</small>
          </li>
        </ul>
      </div>
      <div class="me-card">
        <div class="me-card-head"><h2>收着的好东西</h2><span class="me-hint">最多显示 40 条</span></div>
        <p v-if="!favoriteList.length" class="me-empty">暂无收藏。</p>
        <ul v-else class="me-list me-list-compact">
          <li v-for="f in favoriteList" :key="f.site + f.key">
            <a v-if="f.url" :href="f.url">{{ f.title || f.id }}</a><b v-else>{{ f.title || f.id }}</b>
            <small>{{ siteLabels[f.site] || f.site }} · {{ f.type }}</small>
          </li>
        </ul>
      </div>
    </section>
    <p class="me-foot">隐私说明：小书箱保存在本机浏览器里，主站不会收到你的收藏内容，跨子域自动同步也未启用。<a href="/legal/">查看隐私与免责</a></p>
  </main>
</template>

<style scoped>
.me-page{max-width:1040px;padding-block:36px 56px}
.me-hero{text-align:center;margin-bottom:22px}
.search-kicker{display:inline-block;color:var(--cinnabar);font-family:var(--round);font-size:14px;letter-spacing:.1em;margin-bottom:8px;background:var(--dc-g-xue-wash);padding:5px 14px;border-radius:999px}
.me-hero h1{margin:10px 0 10px}
.me-hero p{color:var(--ink-soft);max-width:56ch;margin:0 auto;line-height:1.8}
.me-stats{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin:18px 0}
.me-stats div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:16px 6px;border:1.5px solid var(--line);border-radius:var(--radius);background:var(--card-grad);box-shadow:0 3px 0 rgb(var(--dc-shadow-rgb) / .05)}
.me-stats b{font-family:var(--round);font-size:26px;color:var(--cinnabar);line-height:1.2}
.me-stats b small{font-size:13px;color:var(--ink-faint)}
.me-stats span{font-size:13px;color:var(--ink-soft)}
.me-card{padding:20px 22px;border:1.5px solid var(--line);border-radius:var(--dc-card-radius);background:var(--card-grad);box-shadow:0 3px 0 rgb(var(--dc-shadow-rgb) / .05);margin-bottom:14px}
.me-card h2{font-family:var(--round);font-size:20px;margin:0}
.me-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.me-hint{font-size:13px;color:var(--ink-faint)}
.me-empty{color:var(--ink-soft);font-size:15px;line-height:1.8;margin:4px 0}
.me-empty a{color:var(--cinnabar)}
.me-continue p{margin:8px 0 0;color:var(--ink-soft);line-height:1.8}
.me-continue p em{font-style:normal;color:var(--ink-faint);font-size:13px;margin-left:8px}
.me-continue a{color:var(--cinnabar);font-weight:600}
.sticker-wall{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
.sticker{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:14px 8px 12px;border:1.5px dashed var(--line);border-radius:var(--radius);background:var(--surface-2);opacity:.62;transition:transform .18s ease}
.sticker-mark{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--tag-bg);color:var(--ink-faint);font-family:var(--round);font-size:22px;border:2px dotted var(--line)}
.sticker b{font-family:var(--round);font-size:15px;font-weight:700;line-height:1.3}
.sticker small{font-size:13px;color:var(--ink-faint);line-height:1.4}
.sticker.on{opacity:1;border-style:solid;border-color:var(--gold);background:linear-gradient(160deg,var(--wash-1),var(--surface-hi));box-shadow:0 4px 0 var(--wash-1);transform:rotate(-1deg)}
.sticker.on:nth-child(even){transform:rotate(1.2deg)}
.sticker.on .sticker-mark{background:var(--cinnabar);color:var(--on-accent);border:2px solid var(--cinnabar-deep);box-shadow:0 3px 0 var(--cinnabar-deep);transform:rotate(-5deg)}
.sticker.on small{color:var(--ink-soft)}
.me-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.me-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--surface)}
.me-list-compact li{padding:9px 12px;flex-wrap:wrap}
.me-item-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.me-item-main a,.me-list-compact a{color:var(--ink);font-family:var(--round);text-decoration:none;font-size:16px}
.me-item-main a:hover,.me-list-compact a:hover{color:var(--cinnabar)}
.me-item-main small,.me-list-compact small{color:var(--ink-faint);font-size:13px}
.me-progress-pill{font-size:13px;color:var(--cinnabar);border:1px solid var(--line);border-radius:999px;padding:3px 10px;background:var(--wash-2)}
.me-btn{min-height:48px;padding:0 18px;border:1.5px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink-soft);font-family:var(--round);font-size:14px;cursor:pointer;transition:transform .14s ease,border-color .18s ease,color .18s ease}
.me-btn:hover{border-color:var(--cinnabar);color:var(--cinnabar)}
.me-btn:active{transform:scale(.96)}
.me-btn:focus-visible{outline:3px solid var(--dc-focus);outline-offset:2px}
.me-btn-ok{background:var(--cinnabar);border-color:var(--cinnabar-deep);color:var(--on-accent);box-shadow:0 3px 0 var(--cinnabar-deep)}
.me-btn-ok:hover{color:var(--on-accent);filter:brightness(1.06)}
.me-btn-danger{color:var(--cinnabar)}
.me-btn-mini{min-height:44px;padding:0 14px;font-size:14px}
.me-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.me-site-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.me-site-list li{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:9px 12px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--surface);font-size:13.5px}
.me-site-list b{font-family:var(--round);font-size:16px}
.me-site-list span{color:var(--ink-soft);flex:1;min-width:140px}
.me-site-list small{color:var(--ink-faint)}
.me-label{display:block;font-size:13.5px;color:var(--ink-soft);margin:12px 0 6px;font-family:var(--round)}
.me-textarea{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink);padding:10px 12px;font:inherit;font-size:16px;resize:vertical}
.me-actions,.me-inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
.me-select{min-height:44px;border:1.5px solid var(--line);border-radius:999px;background:var(--surface-hi);color:var(--ink);padding:4px 14px;font:inherit;font-size:16px}
.me-capacity{margin:10px 0 0;font-size:13px;line-height:1.7;color:var(--ink-faint)}
.me-capacity.is-warn{color:var(--cinnabar)}
.me-message{margin:10px 0 0;color:var(--cinnabar);font-size:14px;line-height:1.7}
.me-foot{text-align:center;color:var(--ink-faint);font-size:13px;margin:18px 0 0;line-height:1.8}
.me-foot a{color:var(--ink-soft)}
@media(max-width:860px){.me-stats{grid-template-columns:repeat(3,1fr)}.sticker-wall{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:720px){.me-grid{grid-template-columns:1fr}.me-stats{grid-template-columns:repeat(2,1fr)}.me-page{padding-top:22px}.me-card{padding:16px 14px}.sticker-wall{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>