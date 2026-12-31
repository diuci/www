#!/usr/bin/env node
// tools/gen-learn-pages.mjs —— 主站学习资源：文学史时间线 / 名著导读 / 12 套可打印学习单。
// 只读取内容真源仓（本地为同级目录，CI 中由工作流检出并软链到上一级），
// 生成纯静态 HTML 到站点根，不引入任何外部字体、脚本或第三方依赖。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderStandalonePage } from '../vendor/diuci-core/render/static.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PARENT = path.dirname(ROOT)
const ORIGIN = 'https://diuci.com'
const K12 = path.join(PARENT, 'chinese-language-k12')
const RIDDLE = path.join(PARENT, 'chinese-character-riddle')
const ORACLE = path.join(PARENT, 'chinese-oracle-bone-script')
const CHECK = process.argv.includes('--check')

const readJson = (base, rel) => JSON.parse(fs.readFileSync(path.join(base, rel), 'utf8'))
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const trim = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t }

const lit = readJson(K12, 'data/literature-history.json').items || []
const classics = readJson(K12, 'data/classics-guide.json').items || []
const poemsAll = (readJson(K12, 'data/poems.json').poems || [])
const jieqi = readJson(K12, 'data/jieqi.json').items || []
const chengyu = readJson(K12, 'data/chengyu.json').items || []
const mingyan = readJson(K12, 'data/mingyan.json').items || []
const xiehouyu = (readJson(K12, 'data/xiehouyu.json').items || []).filter((x) => !x.status || x.status === 'published')
const duilian = readJson(K12, 'data/duilian.json').items || []
const zibian = readJson(K12, 'data/zibian.json').items || []
const riddles = (readJson(RIDDLE, 'data/riddles.json').riddles || [])
const lamps = (readJson(RIDDLE, 'data/lamps.json').items || [])
const oracleChars = (readJson(ORACLE, 'data/characters.json').chars || [])
const gushi = readJson(K12, 'data/gushi.json')
const gushiWorks = new Map((gushi.works || []).map((w) => [w.id, w]))
const gushiByLit = new Map()
const gushiByClassic = new Map()
for (const st of gushi.stories || []) {
  for (const wid of st.workIds || []) {
    const w = gushiWorks.get(wid)
    if (!w) continue
    for (const nid of w.literatureNodeIds || []) { if (!gushiByLit.has(nid)) gushiByLit.set(nid, []); gushiByLit.get(nid).push(st) }
    if (w.classicsGuideId) { if (!gushiByClassic.has(w.classicsGuideId)) gushiByClassic.set(w.classicsGuideId, []); gushiByClassic.get(w.classicsGuideId).push(st) }
  }
}
const storyLinks = (list) => list && list.length
  ? `<p class="meta">故事馆 · 读故事版：${list.map((st) => `<a href="https://ciju.diuci.com/gushi/${esc(st.slug)}/">${esc(st.title)}</a>`).join('、')}</p>`
  : ''

const BASE_CSS = ['/vendor/diuci-core/styles/tokens.css', '/vendor/diuci-core/styles/chrome.css', '/assets/style.css', '/vendor/diuci-core/styles/ui.css']
const CSS = `<style>
.learn-main{padding:28px 20px 48px;max-width:1120px;margin:0 auto}
.learn-main h1{font-family:var(--serif,"Noto Serif SC",serif);font-size:clamp(26px,4vw,38px);line-height:1.25;margin:0 0 10px}
.learn-main .sub{color:var(--ink-soft);font-size:15px;line-height:1.9;margin:0 0 18px;max-width:820px}
.crumb{font-size:13px;color:var(--ink-soft);margin-bottom:14px}
.crumb a{color:inherit}
.learn-tools{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 22px}
.learn-btn{display:inline-block;border:1px solid var(--line,#d8cbb4);background:var(--card-grad);color:var(--ink,#241f1a);border-radius:999px;padding:8px 16px;font-size:14px;text-decoration:none;cursor:pointer;font-family:inherit}
.learn-btn:hover{border-color:var(--cinnabar,#b23a25);color:var(--cinnabar,#b23a25)}
.learn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.learn-card{border:1px solid var(--line,#d8cbb4);border-radius:16px;padding:16px 18px;background:var(--card-grad)}
.learn-card h3{margin:0 0 6px;font-size:18px;font-family:var(--serif,"Noto Serif SC",serif);line-height:1.4}
.learn-card p{margin:6px 0;font-size:14px;line-height:1.8;color:var(--ink,#241f1a)}
.learn-card .meta{font-size:13px;color:var(--ink-soft)}
.learn-card ul{margin:6px 0 0;padding-left:18px;font-size:13.5px;line-height:1.8}
.tagline{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.tagline span{font-size:13px;border:1px solid var(--line,#d8cbb4);border-radius:999px;padding:2px 9px;color:var(--ink-soft)}
.era{font-size:13px;letter-spacing:.08em;color:var(--cinnabar,#b23a25);font-weight:700}
.timeline{position:relative;margin:10px 0 0;padding-left:22px;border-left:2px solid var(--line,#d8cbb4)}
.timeline .node{position:relative;margin:0 0 22px;padding:16px 18px;border:1px solid var(--line,#d8cbb4);border-radius:14px;background:var(--card-grad)}
.timeline .node::before{content:"";position:absolute;left:-30px;top:22px;width:12px;height:12px;border-radius:50%;background:var(--cinnabar,#b23a25);border:2px solid var(--paper,#f4ede0)}
.timeline .node h3{margin:4px 0 6px;font-size:19px;font-family:var(--serif,"Noto Serif SC",serif)}
.timeline .node p{margin:6px 0;font-size:14.5px;line-height:1.85}
.timeline .node ul{margin:6px 0;padding-left:18px;font-size:13.5px;line-height:1.8}
.learn-foot-note{font-size:13px;color:var(--ink-soft);line-height:1.8;margin-top:26px;border-top:1px dashed var(--line,#d8cbb4);padding-top:12px}
.sheet-controls{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0 20px}
.sheet-paper{background:#fff;color:#1b1b1b;border:1px solid var(--line,#d8cbb4);border-radius:10px;padding:26px 28px;max-width:920px;margin:0 auto}
.sheet-paper h2{font-size:22px;margin:0 0 4px;text-align:center;letter-spacing:.06em}
.sheet-paper .sheet-sub{text-align:center;font-size:13px;color:#555;margin:0 0 16px}
.sheet-meta{display:flex;justify-content:space-between;gap:12px;font-size:13px;border-bottom:2px solid #1b1b1b;padding-bottom:8px;margin-bottom:16px}
.q-item{padding:12px 0;border-bottom:1px dashed #bbb;break-inside:avoid}
.q-item:last-child{border-bottom:0}
.q-item .q-head{font-weight:700;font-size:16px;margin-bottom:6px}
.q-item .q-body{font-size:15px;line-height:2}
.blank{display:inline-block;min-width:74px;border-bottom:1.5px solid #333;height:1.1em;vertical-align:baseline;margin:0 3px}
.blank-row{display:block;height:2.1em;border-bottom:1px solid #ccc;margin:6px 0}
.answer-key{max-width:920px;margin:22px auto 0;padding:16px 20px;border:1px dashed var(--line,#d8cbb4);border-radius:12px;background:var(--card-grad);font-size:14px;line-height:1.9}
.answer-key h3{margin:0 0 8px;font-size:16px}
.answer-key ol{margin:0;padding-left:20px}
.card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.mini-card{border:1px solid #333;border-radius:8px;padding:10px;break-inside:avoid;min-height:96px}
.mini-card b{font-size:20px;letter-spacing:.08em}
.mini-card .py{font-size:13px;color:var(--ink-soft);margin-left:4px}
.mini-card p{margin:4px 0 0;font-size:13px;line-height:1.6;color:var(--ink-soft)}
.grid-table{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.7}
.grid-table th,.grid-table td{border:1px solid #999;padding:6px 8px;text-align:left;vertical-align:top}
.grid-table th{background:#f2f2f2}
.jiagu-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.jiagu-card{border:1px solid #555;border-radius:8px;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;break-inside:avoid}
.jiagu-card img{width:100%;max-width:118px;height:118px;object-fit:contain;display:block;margin:auto;border:1px solid #ddd;background:#fafafa}
.jiagu-write{display:grid;grid-template-columns:1fr 1fr;width:112px;height:112px;border:1px solid #333;margin:auto}
.jiagu-write span{border:1px dashed #bbb}
.jiagu-label{grid-column:1/-1;text-align:center;font-size:14px}
.jiagu-label small{color:var(--ink-soft);margin-left:4px;font-size:13px}
@media (max-width:640px){.learn-main{padding:20px 14px 36px}.sheet-paper{padding:16px}.jiagu-grid{grid-template-columns:repeat(2,1fr)}}
@media print{
  header.site-head,.dc-foot,.dc-tabbar,.sheet-controls,.no-print{display:none!important}
  body{background:#fff!important}
  .learn-main{padding:0!important;max-width:none!important}
  .sheet-paper{border:0!important;padding:8mm 6mm!important;max-width:none!important;border-radius:0!important}
  .answer-key{page-break-before:always;break-before:page;border:0!important;background:#fff!important;padding:0!important;max-width:none!important}
  a{color:inherit!important;text-decoration:none!important}
  @page{size:A4;margin:10mm}
}
</style>`

function shell({ slug, title, desc, body, jsonLd }) {
  return renderStandalonePage({
    title,
    description: desc,
    canonical: `${ORIGIN}${slug}`,
    image: `${ORIGIN}/assets/og-cover.png`,
    type: 'website',
    jsonLd: jsonLd || [],
    currentSite: 'home',
    mainClass: 'learn-main',
    mainHtml: body,
    stylesheets: BASE_CSS,
    headHtml: CSS
  })
}

const pages = [] // { dir, html }
function add(slug, title, desc, body, jsonLd) {
  pages.push({ slug, html: shell({ slug, title, desc, body, jsonLd }) })
}

// ---------- 文学史时间线 /literature/ ----------
{
  const cards = lit.map((x, i) => `<article class="node" id="${esc(x.id)}">
    <span class="era">${esc(x.period)} · ${esc(x.years)}</span>
    <h3>${String(i + 1).padStart(2, '0')} · ${esc(x.title)}</h3>
    <p>${esc(x.summary)}</p>
    <div class="tagline">${(x.figures || []).map((f) => `<span>${esc(f)}</span>`).join('')}</div>
    <ul>${(x.highlights || []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
    <p class="meta">要点：${esc((x.keyPoints || []).join('；'))} · <a href="https://k12.diuci.com/literature/${esc(x.id)}.html">在学语文读这一节点 →</a></p>
    ${storyLinks(gushiByLit.get(x.id))}
  </article>`).join('\n')
  const body = `<nav class="crumb" aria-label="面包屑"><a href="/">丢词夺理</a> / <span>文学史时间线</span></nav>
<h1>中国文学史时间线 · 24 个节点</h1>
<p class="sub">从先秦神话与《诗经》一路走到明清小说，用 24 个节点把朝代、文体、代表作家与必读作品串成一条线。每个节点给出时代、文学主潮、代表作家与作品，以及可以继续深读的站内链接。资料与学语文「文学史」专题同源，全部由本站整理（CC BY 4.0）。</p>
<div class="learn-tools"><a class="learn-btn" href="/classics/">去读 12 部名著导读</a><a class="learn-btn" href="/sheets/">下载打印学习单</a><a class="learn-btn" href="/topics/">24 个主题学习包</a></div>
<div class="timeline">${cards}</div>
<p class="learn-foot-note">来源：本站原创文学史脉络整理（chinese-language-k12/data/literature-history.json，CC BY 4.0）；每节点对应学语文 <a href="https://k12.diuci.com/literature/">文学史专题</a> 的详细页。</p>`
  add('/literature/', '中国文学史时间线 · 24 个节点 | 丢词夺理', '中国文学史时间线：从先秦到明清，24 个节点串起时代、文体、代表作家与必读作品，附学语文深读入口。', body, [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '中国文学史时间线', url: ORIGIN + '/literature/', inLanguage: 'zh-CN' },
    { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: lit.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: `https://k12.diuci.com/literature/${x.id}.html` })) }
  ])
}

// ---------- 名著导读 /classics/ ----------
{
  const cards = classics.map((x) => `<article class="learn-card" id="${esc(x.id)}">
    <span class="era">${esc(x.era)} · ${esc(x.genre)}</span>
    <h3>${esc(x.title)}</h3>
    <p class="meta">${esc(x.author)}</p>
    <p>${esc(x.summary)}</p>
    <p><b>怎么读：</b>${esc(x.readingTips)}</p>
    <p class="meta">名句：${esc(x.quote)}</p>
    <div class="tagline">${(x.chapters || []).map((c) => `<span>${esc(c)}</span>`).join('')}</div>
    <p class="meta"><a href="https://k12.diuci.com/classics/${esc(x.id)}.html">读完整导读 →</a></p>
    ${storyLinks(gushiByClassic.get(x.id))}
  </article>`).join('\n')
  const body = `<nav class="crumb" aria-label="面包屑"><a href="/">丢词夺理</a> / <span>名著导读</span></nav>
<h1>名著导读 · 12 部中国古典名著</h1>
<p class="sub">读名著最怕「不知道从哪读起」。这里给 12 部公版中国古典名著各配一张导读卡：作者与年代、体裁、内容梗概、推荐章节、阅读方法和一句必读名句。数据与学语文「名著导读」同源（CC BY 4.0），原著均已进入公有领域。</p>
<div class="learn-tools"><a class="learn-btn" href="/literature/">文学史时间线</a><a class="learn-btn" href="/sheets/">打印学习单</a></div>
<div class="learn-grid">${cards}</div>
<p class="learn-foot-note">来源：chinese-language-k12/data/classics-guide.json（本站原创导读，CC BY 4.0）；12 部名著本身为公有领域作品。</p>`
  add('/classics/', '名著导读 · 12 部中国古典名著 | 丢词夺理', '12 部公版中国古典名著导读：作者、年代、内容梗概、推荐章节、阅读方法与必读名句，附学语文完整导读入口。', body, [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '名著导读', url: ORIGIN + '/classics/', inLanguage: 'zh-CN' },
    { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: classics.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: `https://k12.diuci.com/classics/${x.id}.html` })) }
  ])
}

// ---------- 12 套可打印学习单 /sheets/ ----------
const sheets = []

function poemSheet(id, title, stage, count = 6) {
  const list = poemsAll.filter((p) => p.stage === stage && Array.isArray(p.fullLinesPunct) && p.fullLinesPunct.length >= 2)
    .sort((a, b) => (a.grade || 99) - (b.grade || 99))
    .slice(0, count)
  const picked = []
  const seen = new Set()
  for (const p of list) { if (!seen.has(p.title)) { seen.add(p.title); picked.push(p) } }
  const items = picked.map((p, i) => {
    const lines = p.fullLinesPunct.slice(0, 8)
    const shown = lines[0]
    const blanks = lines.slice(1).map((ln) => `<span class="blank-row" style="width:${Math.min(100, Math.max(55, ln.length * 6.4))}%"></span>`).join('')
    return `<div class="q-item"><div class="q-head">${i + 1}. 《${esc(p.title)}》 <span style="font-weight:400;font-size:13px">${esc(p.dynasty)} · ${esc(p.author)}</span></div><div class="q-body">${esc(shown)}${blanks ? '<br>' + blanks : ''}</div></div>`
  }).join('\n')
  const answers = picked.map((p, i) => `<li>《${esc(p.title)}》：${esc(p.fullLinesPunct.slice(0, 8).join(' / '))}</li>`).join('\n')
  return {
    id, title: `${stage}古诗文默写纸`, sub: `据学语文 ${stage}卷选 ${picked.length} 篇 · 先默写，再对照参考答案`, count: picked.length,
    intro: `从学语文 ${stage}古诗文里精选 ${picked.length} 篇，第一句给出，其余留空默写。建议每天一页，写完翻到答案页逐句对照。`,
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>${esc(title)}</b><span>姓名：__________　日期：__________</span></div>
      <h2>${esc(title)}</h2><p class="sheet-sub">${esc(stage)}必背篇目 · 共 ${picked.length} 篇</p>${items}</div>
      <div class="answer-key"><h3>参考答案</h3><ol>${answers}</ol></div>`,
    source: '诗篇原文来自学语文公版古诗文库（chinese-language-k12/data/poems.json）；默写版式为本站自产（CC BY 4.0）。',
    keyPoints: `覆盖 ${stage}学段 · 6 篇`
  }
}

function chengyuSheet() {
  const picked = chengyu.filter((c) => c.word && c.pinyin && c.sourceQuote).slice(0, 12)
  const cards = picked.map((c) => `<div class="mini-card"><b>${esc(c.word)}</b><span class="py">${esc(c.pinyin)}</span><p>${esc(trim(c.story || c.usage || '', 90))}</p></div>`).join('')
  const items = picked.map((c, i) => `<div class="q-item"><div class="q-head">${i + 1}. ${esc(c.word)} <span style="font-weight:400;font-size:13px">${esc(c.pinyin)}</span></div><div class="q-body">释义/用法：<span class="blank" style="min-width:300px"></span> 出处：${esc(c.source || '')}</div></div>`).join('')
  return {
    id: 'chengyu', title: '成语典故学习卡', sub: '12 个成语 · 正面速记 + 背面自测', count: picked.length,
    intro: '第一页是 12 张成语速记卡（拼音、故事摘要），第二页挖空自测释义与出处。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>成语典故学习卡</b><span>姓名：__________　日期：__________</span></div>
      <h2>成语典故学习卡</h2><p class="sheet-sub">先读 12 张卡，再用下一页自测</p><div class="card-grid">${cards}</div></div>
      <div class="sheet-paper" style="margin-top:18px"><h2>成语自测 · 补释义与出处</h2><div class="sheet-meta"><span>第 2 页</span><span>写出释义或典故出处</span><span>得分：____ / 12</span></div>${items}
      <div class="answer-key" style="margin-top:14px"><h3>参考答案</h3><ol>${picked.map((c) => `<li><b>${esc(c.word)}</b>：${esc(trim(c.story || c.usage || '', 80))}（出处：${esc(c.source || '')}）</li>`).join('')}</ol></div></div>`,
    source: '成语与典故来自积累馆公版成语库（chinese-language-k12/data/chengyu.json）；卡片与自测版式为本站自产。', keyPoints: '12 个成语'
  }
}

function mingyanSheet() {
  const picked = mingyan.filter((m) => m.quote && m.source).slice(0, 12)
  const items = picked.map((m, i) => `<div class="q-item"><div class="q-head">${i + 1}. ${esc(m.quote)}</div><div class="q-body">出处与作者：<span class="blank" style="min-width:240px"></span>　白话大意：<span class="blank" style="min-width:260px"></span></div></div>`).join('')
  return {
    id: 'mingyan', title: '名言警句卡 · 出处填空', sub: '12 条经典名言 · 写出作者与出处', count: picked.length,
    intro: '给出名句，写出作者/出处与大意；适合晨读或写作素材积累。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>名言警句卡</b><span>姓名：__________　日期：__________</span></div>
      <h2>名言警句卡 · 出处填空</h2><p class="sheet-sub">共 12 条 · 先背再填</p>${items}</div>
      <div class="answer-key"><h3>参考答案</h3><ol>${picked.map((m) => `<li>${esc(m.quote)} —— ${esc(m.source)}（${esc(m.theme || '')}）</li>`).join('')}</ol></div>`,
    source: '名句来自积累馆公版名言库（chinese-language-k12/data/mingyan.json）；所有条目已做来源核对。', keyPoints: '12 条名言'
  }
}

function xiehouyuSheet() {
  const picked = xiehouyu.filter((x) => x.riddle && x.answer).slice(0, 12)
  const items = picked.map((x, i) => `<div class="q-item"><div class="q-head">${i + 1}. ${esc(x.riddle)}—— <span style="font-weight:400">（　　　　　）</span></div></div>`).join('')
  return {
    id: 'xiehouyu', title: '歇后语配对练习', sub: '12 条歇后语 · 补出后半句', count: picked.length,
    intro: '看前半句，补后半句；答案页附分类与谐音提示。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>歇后语配对练习</b><span>姓名：__________　日期：__________</span></div><h2>歇后语配对练习</h2><p class="sheet-sub">共 12 条</p>${items}</div>
      <div class="answer-key"><h3>参考答案</h3><ol>${picked.map((x) => `<li>${esc(x.riddle)}——<b>${esc(x.answer)}</b>（${esc(x.category || '')}${x.pun ? '：' + esc(trim(x.pun, 40)) : ''}）</li>`).join('')}</ol></div>`,
    source: '歇后语来自积累馆歇后语库（chinese-language-k12/data/xiehouyu.json）；版式本站自产。', keyPoints: '12 条歇后语'
  }
}

function duilianSheet() {
  const picked = duilian.filter((d) => d.upper && d.lower).slice(0, 12)
  const items = picked.map((d, i) => `<div class="q-item"><div class="q-head">${i + 1}. 上联：${esc(d.upper)}</div><div class="q-body">下联：<span class="blank" style="min-width:280px"></span></div></div>`).join('')
  return {
    id: 'duilian', title: '对联配对练习', sub: '12 副对联 · 上联配下联', count: picked.length,
    intro: '每副给出上联，补出下联；注意平仄相对与词性相对。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>对联配对练习</b><span>姓名：__________　日期：__________</span></div><h2>对联配对练习</h2><p class="sheet-sub">共 12 副</p>${items}</div>
      <div class="answer-key"><h3>参考答案</h3><ol>${picked.map((d) => `<li>${esc(d.upper)} —— ${esc(d.lower)}（${esc(d.source || '')}）</li>`).join('')}</ol></div>`,
    source: '对联来自积累馆对联库（chinese-language-k12/data/duilian.json）；版式本站自产。', keyPoints: '12 副对联'
  }
}

function riddleSheet() {
  const picked = riddles.filter((r) => r.title && r.answer).slice(0, 12)
  const items = picked.map((r, i) => `<div class="q-item"><div class="q-head">${i + 1}. ${esc(r.title)} <span style="font-weight:400;font-size:13px">（${esc(r.type || '')}）</span></div><div class="q-body">谜底：<span class="blank"></span></div></div>`).join('')
  return {
    id: 'zimi', title: '字谜卡 · 猜字练习', sub: '12 则字谜 · 按谜目猜字', count: picked.length,
    intro: '把字谜做成可打印卡片，适合课堂热身或亲子共猜；答案与谜格见第二页。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>字谜卡</b><span>姓名：__________　日期：__________</span></div><h2>字谜卡 · 猜字练习</h2><p class="sheet-sub">共 12 则</p>${items}</div>
      <div class="answer-key"><h3>参考答案</h3><ol>${picked.map((r) => `<li>${esc(r.title)}——<b>${esc(r.answer)}</b>（${esc(r.type || '')}）</li>`).join('')}</ol></div>`,
    source: '字谜来自猜字谜公开题库（chinese-character-riddle/data/riddles.json，CC BY 4.0 / 公版来源已逐条登记）。', keyPoints: '12 则字谜'
  }
}

function lampSheet() {
  const picked = lamps.filter((l) => l.title && l.answer).slice(0, 12)
  const items = picked.map((l, i) => `<div class="q-item"><div class="q-head">${i + 1}. ${esc(l.title)} <span style="font-weight:400;font-size:13px">（${esc(l.category || '灯谜')}）</span></div><div class="q-body">谜底：<span class="blank"></span></div></div>`).join('')
  return {
    id: 'lamp', title: '灯谜卡 · 灯会练习', sub: '12 条灯谜 · 附解析', count: picked.length,
    intro: '12 条灯谜配谜底与解析，可直接打印用于元宵、中秋等灯谜活动。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>灯谜卡</b><span>姓名：__________　日期：__________</span></div><h2>灯谜卡 · 灯会练习</h2><p class="sheet-sub">共 12 条</p>${items}</div>
      <div class="answer-key"><h3>参考答案与解析</h3><ol>${picked.map((l) => `<li>${esc(l.title)}——<b>${esc(l.answer)}</b>。${esc(trim(l.explanation || '', 80))}</li>`).join('')}</ol></div>`,
    source: '灯谜来自猜字谜灯谜库（chinese-character-riddle/data/lamps.json）；解析为本站自产。', keyPoints: '12 条灯谜'
  }
}

function jiaguSheet() {
  const picks = oracleChars.filter((c) => c.glyph && c.char_len === 1).filter((_, i) => i % 20 === 0).slice(0, 12)
  const used = picks.length >= 12 ? picks : oracleChars.slice(0, 12)
  const cells = used.map((c) => `<div class="jiagu-card"><img src="https://jiagu.diuci.com/glyphs/${encodeURI(c.glyph)}" alt="${esc(c.char)} 甲骨字形" width="118" height="118" loading="lazy"><div class="jiagu-write" aria-hidden="true"><span></span><span></span><span></span><span></span></div><div class="jiagu-label">今字：${esc(c.char)} <small>${esc(c.type || '')}</small></div></div>`).join('')
  return {
    id: 'jiagu', title: '甲骨描红字帖 · 主题页', sub: '12 个甲骨字 · 描摹 + 田字格', count: used.length,
    intro: '取 12 个甲骨字，左边是甲骨字形可描摹，右边是田字格练写今字。想练更多可去画甲骨「描红字帖」100 页。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>甲骨描红字帖</b><span>姓名：__________　日期：__________</span></div><h2>甲骨描红字帖</h2><p class="sheet-sub">先把甲骨形描一遍，再在右边田字格写今字</p><div class="jiagu-grid">${cells}</div></div>
      <div class="answer-key no-print"><h3>更多</h3><p>完整 100 页（每页 6 字）在 <a href="https://jiagu.diuci.com/zitie/">画甲骨 · 描红字帖</a>；本页字源来自 <a href="https://jiagu.diuci.com/families/">六书字族</a>。</p></div>`,
    source: '甲骨字形来自画甲骨字库（chinese-oracle-bone-script/data/characters.json，逐字许可已在该仓登记）；字帖版式本站自产。', keyPoints: '12 个甲骨字'
  }
}

function jieqiSheet() {
  const rows = jieqi.map((j) => `<tr><td>${esc(j.name)}</td><td>${esc(j.date || '')}</td><td>${esc((j.sanhou || []).map((h) => (typeof h === 'string' ? h : h.name)).join('；'))}</td><td>${esc(trim((j.customs || []).map((h) => (typeof h === 'string' ? h : h.name)).join('；'), 44))}</td></tr>`).join('')
  const writeRows = jieqi.slice(0, 8).map((j) => `<div class="q-item"><div class="q-head">${esc(j.name)}</div><div class="q-body">三候：<span class="blank" style="min-width:360px"></span></div><div class="q-body">习俗：<span class="blank" style="min-width:360px"></span></div></div>`).join('')
  return {
    id: 'jieqi', title: '二十四节气学习单', sub: '24 节气总表 + 8 个重点节气填空', count: jieqi.length,
    intro: '第一页是 24 节气速查表（日期、三候、习俗），第二页抽 8 个重点节气默写三候与习俗。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>二十四节气学习单</b><span>姓名：__________　日期：__________</span></div><h2>二十四节气总表</h2><p class="sheet-sub">春雨惊春清谷天，夏满芒夏暑相连；秋处露秋寒霜降，冬雪雪冬小大寒。</p>
      <table class="grid-table"><thead><tr><th>节气</th><th>公历约</th><th>三候</th><th>主要习俗</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="sheet-paper" style="margin-top:18px"><h2>节气填空 · 三候与习俗</h2><div class="sheet-meta"><span>第 2 页</span><span>任选 8 个节气默写</span><span>得分：____ / 16</span></div>${writeRows}</div>`,
    source: '节气资料来自学语文节气库（chinese-language-k12/data/jieqi.json）；学习单版式本站自产。', keyPoints: '24 节气总表'
  }
}

function zibianSheet() {
  const picked = zibian.slice(0, 12)
  const cards = picked.map((z) => `<div class="mini-card"><b>${esc(z.title)}</b><span class="py">${esc(z.pinyin || '')}</span><p>${esc(trim(z.distinction || '', 70))}</p></div>`).join('')
  const items = picked.map((z, i) => `<div class="q-item"><div class="q-head">${i + 1}. ${esc(z.title)}　${esc(z.pinyin || '')}</div><div class="q-body">组词辨析：<span class="blank" style="min-width:320px"></span></div></div>`).join('')
  return {
    id: 'zibian', title: '形近字辨析卡', sub: '12 组形近易错字 · 口诀 + 组词', count: picked.length,
    intro: '12 组形近字，先看口诀与组词，再做辨析自测。',
    body: `<div class="sheet-paper"><div class="sheet-meta"><span>丢词夺理 · 可打印学习单</span><b>形近字辨析卡</b><span>姓名：__________　日期：__________</span></div><h2>形近字辨析卡</h2><p class="sheet-sub">先辨字形，再组词</p><div class="card-grid">${cards}</div></div>
      <div class="sheet-paper" style="margin-top:18px"><h2>形近字自测</h2><div class="sheet-meta"><span>第 2 页</span><span>每组各写一个词语</span><span>得分：____ / 12</span></div>${items}
      <div class="answer-key" style="margin-top:12px"><h3>参考</h3><ol>${picked.map((z) => `<li><b>${esc(z.title)}</b>：${esc(trim(z.distinction || '', 70))}；例：${esc(trim((z.examples || []).join('、'), 60))}</li>`).join('')}</ol></div></div>`,
    source: '字辨资料来自学语文字辨库（chinese-language-k12/data/zibian.json，本站自产）；版式本站自产。', keyPoints: '12 组形近字'
  }
}

const sheetDefs = [
  poemSheet('poem-primary', '小学古诗文默写纸', '小学'),
  poemSheet('poem-middle', '初中古诗文默写纸', '初中'),
  poemSheet('poem-high', '高中古诗文默写纸', '高中'),
  chengyuSheet(), mingyanSheet(), xiehouyuSheet(), duilianSheet(),
  riddleSheet(), lampSheet(), jiaguSheet(), jieqiSheet(), zibianSheet()
]

const sheetCards = sheetDefs.map((s, i) => `<article class="learn-card">
  <span class="era">学习单 ${String(i + 1).padStart(2, '0')}</span>
  <h3><a href="/sheets/${s.id}/" style="color:inherit;text-decoration:none">${esc(s.title)}</a></h3>
  <p class="meta">${esc(s.sub)}</p><p>${esc(s.intro)}</p>
  <p class="meta">${esc(s.keyPoints)} · <a href="/sheets/${s.id}/">打开可打印页 →</a></p>
</article>`).join('\n')

add('/sheets/', '可打印学习单 · 12 套 A4 语文练习 | 丢词夺理', '12 套 A4 可打印语文学习单：古诗文默写、成语典故、名言、歇后语、对联、字谜、灯谜、甲骨描红、二十四节气、形近字。浏览器直接打印。',
  `<nav class="crumb" aria-label="面包屑"><a href="/">丢词夺理</a> / <span>可打印学习单</span></nav>
  <h1>可打印学习单 · 12 套</h1>
  <p class="sub">12 套 A4 学习单，内容全部取自学语文、积累馆、画甲骨与猜字谜的站内内容库。每套都做了打印样式：正文黑白清晰、去掉导航与按钮、答案独立一页；打开后直接点「打印本页」即可，不需要下载 PDF 或安装任何插件。</p>
  <div class="learn-grid">${sheetCards}</div>
  <p class="learn-foot-note">读完学习单，再去 <a href="https://ciju.diuci.com/gushi/">积累馆 · 故事馆</a> 读故事版：${(gushi.stories || []).length} 篇成语故事、历史典故、神话寓言与古典小说片段，可配合「成语典故学习卡」一起用。</p>
  <p class="learn-foot-note">打印建议：A4 纵向、边距默认、关闭页眉页脚；每个专题页内也提供「打印本页」按钮。</p>`, [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '可打印学习单', url: ORIGIN + '/sheets/', inLanguage: 'zh-CN' },
    { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: sheetDefs.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: `${ORIGIN}/sheets/${s.id}/` })) }
  ])

for (const s of sheetDefs) {
  add(`/sheets/${s.id}/`, `${s.title} · 可打印学习单 | 丢词夺理`, `${s.title}：${s.intro} A4 打印样式，含参考答案。`,
    `<nav class="crumb" aria-label="面包屑"><a href="/">丢词夺理</a> / <a href="/sheets/">可打印学习单</a> / <span>${esc(s.title)}</span></nav>
    <h1 class="no-print">${esc(s.title)}</h1>
    <p class="sub no-print">${esc(s.intro)}</p>
    <div class="sheet-controls no-print"><button type="button" class="learn-btn" onclick="window.print()">打印本页</button><a class="learn-btn" href="/sheets/">返回 12 套学习单</a><a class="learn-btn" href="/literature/">文学史时间线</a></div>
    ${s.body}
    <p class="learn-foot-note no-print">${esc(s.source)}</p>`, [
      { '@context': 'https://schema.org', '@type': 'LearningResource', name: s.title, description: s.intro, url: `${ORIGIN}/sheets/${s.id}/`, inLanguage: 'zh-CN', learningResourceType: '可打印学习单', educationalLevel: '语文', isPartOf: { '@type': 'CollectionPage', name: '可打印学习单', url: ORIGIN + '/sheets/' } }
    ])
}

// ---------- 写入或校验 ----------
let stale = 0
for (const p of pages) {
  const dir = path.join(ROOT, p.slug)
  const file = path.join(dir, 'index.html')
  if (CHECK) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== p.html) { stale++; console.error(`[stale] ${p.slug} 与生成器不一致`) }
    continue
  }
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(file, p.html)
}
const manifest = pages.map((p) => p.slug)
if (!CHECK) {
  fs.writeFileSync(path.join(ROOT, 'src', 'learn-pages.json'), JSON.stringify({ generatedBy: 'tools/gen-learn-pages.mjs', urls: manifest }, null, 2) + '\n')
  console.log(`[learn] 生成 ${pages.length} 页：文学史 ${lit.length} 节点 / 名著 ${classics.length} 部 / 学习单 ${sheetDefs.length} 套`)
} else {
  if (stale) process.exit(1)
  console.log(`[ok] check:learn：文学史 / 名著导读 / 学习单 共 ${pages.length} 页与生成器一致`)
}