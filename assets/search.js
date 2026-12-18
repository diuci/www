const HISTORY_KEY = 'diuci.search.history.v1'
const MAX_HISTORY = 8
const MAX_RESULTS = 60
const state = { meta: null, shards: new Map(), query: '', site: 'all', results: [], active: -1, history: readHistory() }
let loadMetaPromise
let timer
let renderSeq = 0
const input = document.getElementById('global-q')
const form = document.getElementById('global-search-form')
const statusEl = document.getElementById('search-status')
const resultsEl = document.getElementById('search-results')
const emptyEl = document.getElementById('search-empty')
const summaryEl = document.getElementById('search-site-summary')
const historyEl = document.getElementById('search-history')
const clearHistoryBtn = document.getElementById('search-clear-history')
const shareBtn = document.getElementById('search-share')
const emptyActionsEl = document.getElementById('search-empty-actions')

const SITE_NAMES = { home: '主站', k12: '学语文', ciju: '积累馆', jiagu: '画甲骨', lian: '连词成句', zimi: '猜字谜', handle: '汉兜', play: '游戏乐园' }
const SITE_HOMES = { home: 'https://diuci.com/', k12: 'https://k12.diuci.com/', ciju: 'https://ciju.diuci.com/', jiagu: 'https://jiagu.diuci.com/', lian: 'https://lian.diuci.com/', zimi: 'https://zimi.diuci.com/', handle: 'https://handle.diuci.com/', play: 'https://play.diuci.com/' }
// 本地同义词（不调外部服务）：无结果或想换词时给可点的短建议
const SYNONYMS = {
  '想家': ['思乡', '故乡', '乡愁'], '思乡': ['乡愁', '想家', '故乡'], '思念': ['想家', '相思'],
  '送别': ['离别', '友情', '朋友'], '友情': ['朋友', '知己', '送别'], '朋友': ['友情', '知己'],
  '春天': ['春', '花', '东风'], '夏天': ['荷', '蝉'], '秋天': ['秋', '落叶', '重阳'], '冬天': ['雪', '梅'],
  '月亮': ['明月', '中秋', '月'], '中秋': ['明月', '团圆'], '读书': ['学习', '劝学', '读书'],
  '勇敢': ['勇气', '英雄', '壮志'], '爱国': ['家国', '丹心'], '母亲': ['母爱', '慈母'],
  '老师': ['师', '劝学'], '成语': ['典故', '寓言'], '甲骨': ['字源', '汉字', '字形'],
  '字谜': ['谜语', '猜字'], '节气': ['立春', '冬至'], '古诗': ['诗', '诗词'],
  '努力': ['坚持', '劝学'], '开心': ['快乐', '欢喜'], '离别': ['送别', '朋友'],
}

// 常见繁体字 → 简体（繁简别名归一；长词优先）
const TRAD = {
  滅: '灭', 燈: '灯', 詩: '诗', 詞: '词', 書: '书', 學: '学', 國: '国', 風: '风', 雲: '云', 夢: '梦', 鄉: '乡',
  陽: '阳', 陰: '阴', 節: '节', 謎: '谜', 漢: '汉', 語: '语', 戲: '戏', 遊: '游', 對: '对', 樂: '乐', 經: '经',
  時: '时', 間: '间', 長: '长', 門: '门', 見: '见', 車: '车', 馬: '马', 鳥: '鸟', 魚: '鱼', 龍: '龙', 鳳: '凤',
  東: '东', 南: '南', 萬: '万', 與: '与', 為: '为', 無: '无', 飛: '飞', 飄: '飘', 華: '华', 畫: '画', 筆: '笔',
  寫: '写', 讀: '读', 聲: '声', 韻: '韵', 聯: '联', 後: '后', 發: '发', 髮: '发', 處: '处', 遠: '远', 歸: '归',
  來: '来', 過: '过', 這: '这', 裡: '里', 裏: '里', 麼: '么', 問: '问', 題: '题', 開: '开', 關: '关', 會: '会',
  說: '说', 話: '话', 誰: '谁', 謝: '谢', 識: '识', 記: '记', 錄: '录', 檢: '检', 尋: '寻', 結: '结', 構: '构',
  圖: '图', 傳: '传', 統: '统', 歷: '历', 史: '史', 歲: '岁', 齡: '龄', 親: '亲', 愛: '爱', 戀: '恋', 離: '离',
  別: '别', 傷: '伤', 歡: '欢', 樂: '乐', 憂: '忧', 愁: '愁', 淚: '泪', 煙: '烟', 霧: '雾', 處: '处', 樓: '楼',
  臺: '台', 灣: '湾', 橋: '桥', 園: '园', 莊: '庄', 葉: '叶', 樹: '树', 蓮: '莲', 蘭: '兰', 菊: '菊', 竹: '竹',
  蟬: '蝉', 鶴: '鹤', 雁: '雁', 鶯: '莺', 燕: '燕', 龍: '龙', 虎: '虎', 獸: '兽', 蟲: '虫', 語: '语', 讀: '读',
  誦: '诵', 講: '讲', 評: '评', 賞: '赏', 析: '析', 註: '注', 釋: '释', 義: '义', 典: '典', 故: '故', 成: '成',
  歇: '歇', 後: '后', 語: '语', 對: '对', 聯: '联', 謎: '谜', 底: '底', 漢: '汉', 兜: '兜', 拆: '拆', 字: '字',
}

const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase('zh-CN').trim()
const normalizeQuery = value => normalize(value).replace(/./g, ch => TRAD[ch] || ch)

function readHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(list) ? list.filter(x => typeof x === 'string' && x.trim()).slice(0, MAX_HISTORY) : []
  } catch { return [] }
}
function saveHistory(query) {
  const clean = String(query || '').trim().slice(0, 60)
  if (!clean) return
  state.history = [clean, ...state.history.filter(x => x !== clean)].slice(0, MAX_HISTORY)
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history)) } catch {}
  renderHistory()
}
function renderHistory() {
  if (!historyEl) return
  historyEl.replaceChildren()
  const show = state.history.length > 0
  historyEl.hidden = !show
  if (clearHistoryBtn) clearHistoryBtn.hidden = !show
  if (!show) return
  const label = document.createElement('span')
  label.className = 'search-history-label'
  label.textContent = '最近搜索'
  historyEl.append(label)
  for (const q of state.history) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.dataset.historyQuery = q
    btn.textContent = q
    historyEl.append(btn)
  }
}

// IndexedDB 分片缓存：按 meta.hash 失效，失败时静默退回内存缓存
let dbPromise
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open('diuci-search', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('shards')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch { resolve(null) }
    })
  }
  return dbPromise
}
async function idbGet(key) {
  const db = await openDb()
  if (!db) return null
  return new Promise(resolve => {
    try {
      const req = db.transaction('shards', 'readonly').objectStore('shards').get(key)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => resolve(null)
    } catch { resolve(null) }
  })
}
async function idbPut(key, value) {
  const db = await openDb()
  if (!db) return
  try {
    db.transaction('shards', 'readwrite').objectStore('shards').put(value, key)
  } catch {}
}

async function loadMeta() {
  if (state.meta) return state.meta
  if (!loadMetaPromise) {
    loadMetaPromise = fetch('/search-index.meta.json', { cache: 'no-cache' })
      .then(res => {
        if (!res.ok) throw new Error('搜索索引加载失败')
        return res.json()
      })
      .then(meta => {
        if (!meta || meta.version < 2 || !meta.shards) throw new Error('搜索索引版本过旧，请刷新重试')
        state.meta = meta
        return meta
      })
  }
  return loadMetaPromise
}

async function fetchShard(site) {
  const meta = await loadMeta()
  const info = meta.shards[site]
  if (!info) return []
  const key = `${meta.hash}:${site}:${info.hash}`
  const cached = await idbGet(key)
  if (cached && Array.isArray(cached.items)) return cached.items
  const url = `${meta.shardBase}${site}.json.gz?v=${info.hash}`
  let payload
  if ('DecompressionStream' in window) {
    const response = await fetch(url)
    if (!response.ok) throw new Error('搜索索引加载失败')
    const stream = new Blob([await response.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'))
    payload = JSON.parse(await new Response(stream).text())
  } else {
    const response = await fetch(url.replace(/\.json\.gz/, '.json'))
    if (!response.ok) throw new Error('搜索索引加载失败')
    payload = await response.json()
  }
  const items = payload.items || []
  idbPut(key, { items })
  return items
}

function loadShard(site) {
  if (!state.shards.has(site)) {
    const promise = fetchShard(site).catch(err => {
      state.shards.delete(site)
      throw err
    })
    state.shards.set(site, promise)
  }
  return state.shards.get(site)
}

async function loadItems(site) {
  const meta = await loadMeta()
  const ids = site === 'all' ? Object.keys(meta.shards) : [site]
  const lists = await Promise.all(ids.map(id => loadShard(id)))
  return lists.flat()
}

function score(item, terms) {
  const title = normalize(item.t)
  const desc = normalize(item.d)
  const tags = normalize(item.k)
  const alias = normalize(item.a)
  const site = normalize(state.meta?.shards ? Object.keys(state.meta.shards).includes(item.s) ? siteName(item.s) : '' : '')
  let total = 0
  for (const term of terms) {
    if (!title.includes(term) && !desc.includes(term) && !tags.includes(term) && !alias.includes(term) && !site.includes(term)) return 0
    if (title === term) total += 160
    else if (title.startsWith(term)) total += 105
    else if (title.includes(term)) total += 70
    if (alias.includes(term)) total += 32
    if (tags.includes(term)) total += 22
    if (desc.includes(term)) total += 14
    if (site.includes(term)) total += 10
  }
  return total
}

function siteName(id) {
  return state.meta?.siteNames?.[id] || SITE_NAMES[id] || id
}

function splitSuggestions(raw) {
  const q = String(raw || '').trim()
  const out = []
  if (/\s/.test(q)) out.push(...q.split(/\s+/).filter(x => x.length >= 2))
  else if (q.length >= 3) {
    out.push(q.slice(0, -1), q.slice(1), q.slice(0, 2), q.slice(-2))
    for (let i = 1; i < q.length - 1; i++) out.push(q.slice(i, i + 2))
  }
  return [...new Set(out)].filter(x => x.length >= 2 && x !== q).slice(0, 4)
}
function synonymSuggestions(raw) {
  const q = normalizeQuery(raw)
  const out = []
  for (const [key, list] of Object.entries(SYNONYMS)) {
    if (q === key || key.includes(q) || q.includes(key)) out.push(...list)
  }
  for (const list of Object.values(SYNONYMS)) if (list.includes(q)) out.push(...list)
  return [...new Set(out)].filter(x => x && x !== q && x !== String(raw || '').trim()).slice(0, 5)
}
function emptyButton(text, query) {
  const b = document.createElement('button')
  b.type = 'button'
  b.dataset.emptyQuery = query
  b.textContent = text
  return b
}
function renderEmptyActions(raw, query) {
  if (!emptyActionsEl) return
  emptyActionsEl.replaceChildren()
  const addRow = (label, nodes) => {
    if (!nodes.length) return
    const row = document.createElement('div')
    row.className = 'search-empty-row'
    const b = document.createElement('b')
    b.textContent = label
    const wrap = document.createElement('div')
    wrap.className = 'search-empty-btns'
    wrap.append(...nodes)
    row.append(b, wrap)
    emptyActionsEl.append(row)
  }
  addRow('拆关键词', splitSuggestions(raw).map(w => emptyButton(w, w)))
  addRow('换个说法', synonymSuggestions(raw).map(w => emptyButton(w, w)))
  const meta = state.meta
  if (meta?.shards) {
    const siteBtns = Object.keys(meta.shards).filter(id => id !== 'home').map(id => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.emptySite = id
      b.textContent = '只搜' + siteName(id)
      return b
    })
    if (state.site !== 'all') {
      const all = document.createElement('button')
      all.type = 'button'
      all.dataset.emptyAll = '1'
      all.textContent = '在全部八站再搜一次'
      siteBtns.unshift(all)
    }
    addRow('去分站找', siteBtns)
  }
}

function appendHighlighted(el, text, terms) {
  const raw = String(text || '')
  const lower = raw.toLowerCase()
  const marks = []
  for (const term of terms) {
    if (!term) continue
    let from = 0
    while (from < lower.length) {
      const idx = lower.indexOf(term, from)
      if (idx < 0) break
      marks.push([idx, idx + term.length])
      from = idx + term.length
    }
  }
  marks.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  let cursor = 0
  let lastEnd = 0
  for (const [start, end] of marks) {
    if (start < lastEnd) continue
    if (start > cursor) el.append(document.createTextNode(raw.slice(cursor, start)))
    const mark = document.createElement('mark')
    mark.textContent = raw.slice(start, end)
    el.append(mark)
    cursor = end
    lastEnd = end
  }
  if (cursor < raw.length) el.append(document.createTextNode(raw.slice(cursor)))
}

function resultNode(item, index, terms) {
  const link = document.createElement('a')
  link.className = 'search-result'
  link.href = item.u
  link.id = `search-result-${index}`
  link.dataset.index = String(index)
  link.setAttribute('role', 'option')
  link.setAttribute('aria-selected', 'false')
  const top = document.createElement('div')
  top.className = 'result-top'
  const badge = document.createElement('span')
  badge.className = 'result-site'
  badge.textContent = siteName(item.s)
  top.append(badge)
  if (item.lookup) {
    const lookup = document.createElement('span')
    lookup.className = 'result-lookup'
    lookup.textContent = '站内查找'
    top.append(lookup)
  }
  const title = document.createElement('div')
  title.className = 'result-title'
  appendHighlighted(title, item.t, terms)
  top.append(title)
  const desc = document.createElement('p')
  desc.className = 'result-desc'
  appendHighlighted(desc, item.d, terms)
  link.append(top, desc)
  link.addEventListener('click', () => saveHistory(state.query))
  return link
}

function setActive(index) {
  const links = [...resultsEl.querySelectorAll('.search-result')]
  if (!links.length) { state.active = -1; return }
  state.active = (index + links.length) % links.length
  links.forEach((link, i) => {
    const on = i === state.active
    link.classList.toggle('is-active', on)
    link.setAttribute('aria-selected', on ? 'true' : 'false')
  })
  const active = links[state.active]
  active?.scrollIntoView({ block: 'nearest' })
  input?.setAttribute('aria-activedescendant', active?.id || '')
}

async function runSearch() {
  const seq = ++renderSeq
  const query = normalizeQuery(state.query)
  resultsEl.replaceChildren()
  emptyEl.hidden = true
  state.results = []
  state.active = -1
  if (summaryEl) summaryEl.textContent = ''
  if (input) input.removeAttribute('aria-activedescendant')
  if (!query) {
    statusEl.textContent = '输入关键词开始搜索，支持拼音、别名与繁简通搜。'
    return
  }
  statusEl.textContent = state.site === 'all' ? '正在搜索八个站点…' : `正在搜索${siteName(state.site)}…`
  try {
    const items = await loadItems(state.site)
    if (seq !== renderSeq) return
    const terms = query.split(/\s+/).filter(Boolean)
    const siteOrder = Object.keys(state.meta.shards)
    const ranked = items
      .map(item => ({ item, score: score(item, terms) }))
      .filter(row => row.score > 0)
      .sort((a, b) => b.score - a.score
        || siteOrder.indexOf(a.item.s) - siteOrder.indexOf(b.item.s)
        || a.item.t.length - b.item.t.length
        || a.item.t.localeCompare(b.item.t, 'zh-CN'))
    const total = ranked.length
    const siteCounts = new Map()
    for (const row of ranked) siteCounts.set(row.item.s, (siteCounts.get(row.item.s) || 0) + 1)
    const matches = ranked.slice(0, MAX_RESULTS).map(row => row.item)
    state.results = matches
    if (!matches.length) {
      statusEl.textContent = state.site === 'all' ? '没有找到匹配内容。' : `在${siteName(state.site)}没有找到匹配内容。`
      renderEmptyActions(state.query, query)
      emptyEl.hidden = false
      return
    }
    // 按站点分组，并在组内保留得分顺序
    const groups = new Map()
    for (const item of matches) {
      if (!groups.has(item.s)) groups.set(item.s, [])
      groups.get(item.s).push(item)
    }
    let flatIndex = 0
    for (const [site, list] of groups) {
      const section = document.createElement('section')
      section.className = 'search-group'
      section.setAttribute('aria-label', `${siteName(site)}结果`)
      const heading = document.createElement('h2')
      heading.className = 'search-group-title'
      heading.textContent = `${siteName(site)} · ${list.length} 条`
      const wrap = document.createElement('div')
      wrap.className = 'search-group-list'
      wrap.setAttribute('role', 'listbox')
      wrap.setAttribute('aria-label', `${siteName(site)}搜索结果`)
      for (const item of list) wrap.append(resultNode(item, flatIndex++, terms))
      section.append(heading, wrap)
      resultsEl.append(section)
    }
    statusEl.textContent = `共 ${total} 条，显示前 ${matches.length} 条。用 ↑ ↓ 选择，Enter 打开。`
    if (summaryEl) summaryEl.textContent = `共 ${total} 条 · ` + [...siteCounts.entries()].map(([id, n]) => `${siteName(id)} ${n}`).join(' · ')
  } catch (error) {
    if (seq !== renderSeq) return
    statusEl.textContent = error.message || '搜索暂时不可用，请稍后再试。'
    renderEmptyActions(state.query, query)
    emptyEl.hidden = false
  }
}

function syncUrl() {
  const url = new URL(location.href)
  if (state.query) url.searchParams.set('q', state.query)
  else url.searchParams.delete('q')
  if (state.site !== 'all') url.searchParams.set('site', state.site)
  else url.searchParams.delete('site')
  history.replaceState(null, '', url)
}

function setSite(site) {
  state.site = site
  for (const button of document.querySelectorAll('[data-site]')) button.classList.toggle('on', button.dataset.site === site)
  syncUrl()
  runSearch()
}
function setQuery(value, { submit = false } = {}) {
  state.query = value
  if (input) input.value = value
  if (submit) saveHistory(value)
  syncUrl()
  clearTimeout(timer)
  timer = setTimeout(runSearch, submit ? 0 : 140)
}

if (input && form) {
  const params = new URLSearchParams(location.search)
  state.query = params.get('q') || ''
  const wanted = params.get('site') || 'all'
  state.site = wanted
  input.value = state.query
  for (const button of document.querySelectorAll('[data-site]')) {
    button.classList.toggle('on', button.dataset.site === state.site)
    button.addEventListener('click', () => setSite(button.dataset.site))
  }
  for (const button of document.querySelectorAll('[data-query]')) {
    button.addEventListener('click', () => {
      setQuery(button.dataset.query, { submit: true })
      input.focus()
    })
  }
  if (historyEl) {
    historyEl.addEventListener('click', event => {
      const btn = event.target.closest?.('[data-history-query]')
      if (!btn) return
      setQuery(btn.dataset.historyQuery, { submit: true })
      input.focus()
    })
  }
  emptyActionsEl?.addEventListener('click', event => {
    const btn = event.target.closest?.('button')
    if (!btn) return
    if (btn.dataset.emptyQuery) { setQuery(btn.dataset.emptyQuery, { submit: true }); input.focus(); return }
    if (btn.dataset.emptySite) { setSite(btn.dataset.emptySite); return }
    if (btn.dataset.emptyAll) { setSite('all'); return }
  })
  clearHistoryBtn?.addEventListener('click', () => {
    state.history = []
    try { localStorage.removeItem(HISTORY_KEY) } catch {}
    renderHistory()
  })
  shareBtn?.addEventListener('click', async () => {
    syncUrl()
    try {
      await navigator.clipboard.writeText(location.href)
      statusEl.textContent = '已复制当前搜索链接。'
    } catch {
      statusEl.textContent = '复制失败，请直接复制地址栏链接。'
    }
  })
  input.addEventListener('input', () => setQuery(input.value))
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); if (state.results.length) setActive(state.active + 1) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); if (state.results.length) setActive(state.active <= 0 ? state.results.length - 1 : state.active - 1) }
    else if (event.key === 'Home' && event.ctrlKey) { event.preventDefault(); setActive(0) }
    else if (event.key === 'End' && event.ctrlKey) { event.preventDefault(); setActive(state.results.length - 1) }
    else if (event.key === 'Enter') {
      if (state.active >= 0) {
        event.preventDefault()
        resultsEl.querySelectorAll('.search-result')[state.active]?.click()
      } else {
        saveHistory(input.value)
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setQuery('')
      input.blur()
    }
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    setQuery(input.value, { submit: true })
  })
  document.addEventListener('keydown', event => {
    const target = event.target
    const typing = target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      input.focus()
      input.select()
    } else if (event.key === '/' && !typing) {
      event.preventDefault()
      input.focus()
    }
  })
  renderHistory()
  if (wanted && wanted !== 'all' && state.meta?.shards && !state.meta.shards[wanted]) {
    // 未知站点回退全部
    state.site = 'all'
    for (const button of document.querySelectorAll('[data-site]')) button.classList.toggle('on', button.dataset.site === 'all')
  }
  loadMeta().then(meta => {
    if (state.site !== 'all' && !meta.shards[state.site]) setSite('all')
    else runSearch()
  }).catch(() => runSearch())
}