const state = { data: null, site: 'all', query: '' }
let loadPromise
let timer

async function loadIndex() {
  if (state.data) return state.data
  if (!loadPromise) {
    loadPromise = (async () => {
      if ('DecompressionStream' in window) {
        const response = await fetch('/search-index.json.gz')
        if (!response.ok) throw new Error('搜索索引加载失败')
        const stream = new Blob([await response.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'))
        state.data = JSON.parse(await new Response(stream).text())
      } else {
        const response = await fetch('/search-index.json')
        if (!response.ok) throw new Error('搜索索引加载失败')
        state.data = await response.json()
      }
      return state.data
    })()
  }
  return loadPromise
}

const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase('zh-CN').trim()

function score(item, terms) {
  const title = normalize(item.t)
  const desc = normalize(item.d)
  const tags = normalize(item.k)
  const site = normalize(state.data.siteNames[item.s])
  let total = 0
  for (const term of terms) {
    if (!title.includes(term) && !desc.includes(term) && !tags.includes(term) && !site.includes(term)) return 0
    if (title === term) total += 120
    else if (title.startsWith(term)) total += 70
    else if (title.includes(term)) total += 45
    if (tags.includes(term)) total += 18
    if (desc.includes(term)) total += 10
    if (site.includes(term)) total += 8
  }
  return total
}

function resultNode(item) {
  const link = document.createElement('a')
  link.className = 'search-result'
  link.href = item.u
  const top = document.createElement('div')
  top.className = 'result-top'
  const badge = document.createElement('span')
  badge.className = 'result-site'
  badge.textContent = state.data.siteNames[item.s] || item.s
  const title = document.createElement('div')
  title.className = 'result-title'
  title.textContent = item.t
  top.append(badge, title)
  const desc = document.createElement('p')
  desc.className = 'result-desc'
  desc.textContent = item.d
  link.append(top, desc)
  return link
}

async function render() {
  const status = document.getElementById('search-status')
  const results = document.getElementById('search-results')
  const empty = document.getElementById('search-empty')
  const query = normalize(state.query)
  results.replaceChildren()
  empty.hidden = true
  if (!query) {
    status.textContent = '输入关键词开始搜索。'
    return
  }
  status.textContent = '正在搜索八个站点…'
  try {
    const data = await loadIndex()
    const terms = query.split(/\s+/).filter(Boolean)
    const ranked = data.items
      .filter(item => state.site === 'all' || item.s === state.site)
      .map(item => ({ item, score: score(item, terms) }))
      .filter(row => row.score > 0)
      .sort((a, b) => b.score - a.score || a.item.t.length - b.item.t.length)
    const groups = new Map()
    for (const row of ranked) {
      if (!groups.has(row.item.s)) groups.set(row.item.s, [])
      groups.get(row.item.s).push(row.item)
    }
    const matches = []
    while (matches.length < 60) {
      let added = false
      for (const site of data.sites) {
        const group = groups.get(site)
        if (group?.length) {
          matches.push(group.shift())
          added = true
          if (matches.length === 60) break
        }
      }
      if (!added) break
    }
    results.append(...matches.map(item => resultNode(item)))
    status.textContent = matches.length ? `找到 ${matches.length} 条结果${state.site === 'all' ? '，覆盖全站' : ''}。` : '没有找到匹配内容。'
    empty.hidden = matches.length > 0
  } catch (error) {
    status.textContent = error.message || '搜索暂时不可用，请稍后再试。'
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

const input = document.getElementById('global-q')
const form = document.getElementById('global-search-form')
state.query = new URLSearchParams(location.search).get('q') || ''
state.site = new URLSearchParams(location.search).get('site') || 'all'
input.value = state.query
for (const button of document.querySelectorAll('[data-site]')) {
  button.classList.toggle('on', button.dataset.site === state.site)
  button.addEventListener('click', () => {
    state.site = button.dataset.site
    for (const item of document.querySelectorAll('[data-site]')) item.classList.toggle('on', item === button)
    syncUrl()
    render()
  })
}
for (const button of document.querySelectorAll('[data-query]')) {
  button.addEventListener('click', () => {
    state.query = button.dataset.query
    input.value = state.query
    syncUrl()
    render()
    input.focus()
  })
}
input.addEventListener('input', () => {
  state.query = input.value
  syncUrl()
  clearTimeout(timer)
  timer = setTimeout(render, 140)
})
form.addEventListener('submit', event => {
  event.preventDefault()
  state.query = input.value
  syncUrl()
  render()
})
render()
