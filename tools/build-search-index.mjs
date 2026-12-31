import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WORKSPACE = path.resolve(ROOT, '..')
const readJson = rel => JSON.parse(fs.readFileSync(path.join(WORKSPACE, rel), 'utf8'))
const sites = readJson('diuci-core/src/config/sites.json').sites
const labels = Object.fromEntries(sites.map(site => [site.id, site.label]))
const items = []
// 常见作者 / 篇名 / 站点的拼音与别名（S-03：常见拼音查询可命中）
const ALIAS_MAP = {
  苏轼: 'sushi sudongpo 东坡', 李白: 'libai 青莲', 杜甫: 'dufu 少陵', 王维: 'wangwei 摩诘', 白居易: 'baijuyi 乐天',
  李清照: 'liqingzhao 易安', 辛弃疾: 'xinqiji 稼轩', 陆游: 'luyou 放翁', 陶渊明: 'taoyuanming 靖节', 孟浩然: 'menghaoran',
  王安石: 'wanganshi', 欧阳修: 'ouyangxiu', 范仲淹: 'fanzhongyan', 柳宗元: 'liuzongyuan', 韩愈: 'hanyu', 刘禹锡: 'liuyuxi',
  李商隐: 'lishangyin', 杜牧: 'dumu', 岑参: 'censhen', 高适: 'gaoshi', 王昌龄: 'wangchangling', 贺知章: 'hezhizhang',
  骆宾王: 'luobinwang', 曹操: 'caocao', 曹植: 'caozhi', 屈原: 'quyuan', 司马迁: 'simaqian', 鲁迅: 'luxun', 泰戈尔: 'taigeer tagore',
  明月: 'mingyue 月亮', 想家: 'xiangjia sixiang 思乡', 思乡: 'sixiang 想家', 送别: 'songbie', 春天: 'chuntian 春',
  一江春水: 'yijiangchunshui', 春晓: 'chunxiao', 静夜思: 'jingyesi', 登鹳雀楼: 'dengguanquelou', 水调歌头: 'shuidiaogetou',
  念奴娇: 'niannujiao', 满江红: 'manjianghong', 声声慢: 'shengshengman', 将进酒: 'jiangjinjiu', 琵琶行: 'pipaxing',
  甲骨: 'jiagu 甲骨文', 字谜: 'zimi 灯谜', 灯谜: 'dengmi 字谜', 节气: 'jieqi 二十四节气', 声律启蒙: 'shenglvqimeng',
  三字经: 'sanzijing', 千字文: 'qianziwen', 百家姓: 'baijiaxing', 论语: 'lunyu', 诗经: 'shijing', 唐诗: 'tangshi', 宋词: 'songci',
  飞花令: 'feihualing', 成语: 'chengyu 成语典故', 歇后语: 'xiehouyu', 对联: 'duilian 春联', 汉兜: 'handou wordle',
  知识擂台: 'zhishileitai leitai', 答题: 'dati quiz',
  好词好句: 'haocihaoju', 每日好句: 'meirihaoju', 古诗文: 'gushici 诗词', 文言: 'wenyan', 修辞: 'xiuci',
  故事馆: 'gushiguan gushi', 成语故事: 'chengyugushi', 历史故事: 'lishigushi', 寓言: 'yuyan fable', 神话: 'shenhua myth',
}
const SITE_ALIASES = { home: 'diuci zhu', k12: 'xueyuwen xue k12', ciju: 'jileiguan ciju', jiagu: 'huajiagu jiagu', lian: 'liancichengju lian', handle: 'handou handle', zimi: 'zimi caizimi', play: 'youxileyuan play' }
const aliasesFor = (site, text) => {
  // 先放具体作者/作品别名，再放站点别名：ciju 分片会截断别名，避免站点别名挤掉 sushi/libai 等检索词。
  const out = new Set()
  for (const [key, value] of Object.entries(ALIAS_MAP)) if (text.includes(key)) for (const a of value.split(/\s+/)) out.add(a)
  // ciju 分片条目多，不再塞通用站点别名，只保留作者/主题的精确拼音别名，避免挤占预算。
  if (site !== 'ciju') for (const a of String(SITE_ALIASES[site] || '').split(/\s+/).filter(Boolean)) out.add(a)
  return [...out].join(' ').slice(0, 160)
}
const add = (site, title, desc, url, tags = '', lookup = false) => {
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim()
  // ciju 分片条目最多（积累馆 + 故事馆），限制摘要、标签、别名长度，保证单站分片传输预算内仍保留核心检索词。
  const maxD = site === 'ciju' ? 8 : 260
  const maxK = site === 'ciju' ? 14 : 240
  const maxA = site === 'ciju' ? 14 : 160
  const row = { s: site, t: clean(title).slice(0, 160), d: clean(desc).slice(0, maxD), u: url, k: clean(tags).slice(0, maxK) }
  const alias = aliasesFor(site, `${row.t} ${row.d} ${row.k}`).slice(0, maxA)
  if (alias) row.a = alias
  if (lookup) row.lookup = 1
  items.push(row)
}
// 构建期护栏用：只取汉字，避免标点干扰连续字串比对
const HAN = /[\u3400-\u9fff]/g
const hanOnly = value => (String(value || '').match(HAN) || []).join('')
const poemLines = []
const notePoem = lines => { for (const line of lines || []) poemLines.push(hanOnly(line)) }

add('home', '丢词夺理 · 大语文学习乐园', '读诗词，写汉字，说好句，玩语文。从古诗文、好词好句到画甲骨、连词、猜字谜、汉兜和游戏，一站找到适合今天的中文玩法。', 'https://diuci.com/', '主站 首页 大语文 中文 学习 游戏')
add('home', '学 · 读诗词', '第一支柱：小学到高中课标古诗文，按学段读原文、注释、译文与赏析。', 'https://diuci.com/xue/', '学 读诗词 学语文 古诗文')
add('home', '攒 · 说好句', '第二支柱：公版好词好句按场景、心情、地点、作者与节气查找，另有歇后语、成语典故、名言警句、对联、每日好句仿写与故事馆（成语故事、历史典故、神话寓言、阅读路线）。', 'https://diuci.com/zan/', '攒 说好句 积累馆 好词好句 歇后语 成语典故 故事馆 名言警句 对联')
add('home', '懂 · 写汉字', '第三支柱：画甲骨、猜字谜、汉兜，把汉字认清楚、写明白。', 'https://diuci.com/dong/', '懂 写汉字 甲骨 字谜 汉兜')
add('home', '玩 · 玩语文', '第四支柱：月冕、知识擂台两个独立游戏站，游戏乐园 8 款小游戏与连词成句。', 'https://diuci.com/wan/', '玩 玩语文 游戏 知识擂台 连词成句')
add('home', '版权、来源与免责', '全站统一法律中心：内容许可、来源台账、隐私、准确性和侵权通知。', 'https://diuci.com/legal/', '法律 版权 来源 隐私 免责')
add('home', '全站搜索', '一次搜索主站和七个分站的古诗文、词句、字谜、课文、甲骨与游戏内容，支持拼音、站点筛选与分组。', 'https://diuci.com/search/', '搜索 全站')

const poems = readJson('chinese-language-k12/data/poems.json').poems
const EXCLUDED_POEM_IDS = new Set() // 秋瑾《满江红》已进入公版（1957 年底保护期届满），全站收录
const seenPoemLines = new Set()
const poemTitleExcerpts = new Set()
for (const poem of poems) {
  if (EXCLUDED_POEM_IDS.has(poem.id)) continue
  const route = String(poem._path || '').replace(/\.md$/, '')
  const meta = [poem.author || '佚名', poem.dynasty, poem.stage, poem.volume, ...(poem.theme || []), ...(poem.tags || [])].filter(Boolean)
  const poemTitleHan = hanOnly(poem.title)
  for (let i = 0; i + 8 <= poemTitleHan.length; i++) poemTitleExcerpts.add(poemTitleHan.slice(i, i + 8))
  add('k12', poem.title, meta.join(' · '), `https://k12.diuci.com/${route}`, meta.join(' '))
  // 首联/名句直达：搜一句诗也能直接落到原篇。只收首句成联且去重，避免把整库切碎成重复结果。
  const firstCouplet = String((poem.linesPunct || [])[0] || '').trim()
  if (firstCouplet && firstCouplet.length >= 8 && !seenPoemLines.has(firstCouplet)) {
    seenPoemLines.add(firstCouplet)
    const lineMeta = [poem.title, poem.author || '佚名', poem.dynasty, ...(poem.theme || [])].filter(Boolean)
    add('k12', firstCouplet, `名句直达 · ${poem.author || '佚名'} · ${poem.dynasty || ''}`, `https://k12.diuci.com/${route}`, ['名句', '诗句', ...lineMeta].join(' '))
  }
  for (const field of ['lines', 'linesPunct', 'fullLines', 'fullLinesPunct']) notePoem(poem[field])
}
add('k12', '背诵清单', '313 篇课内古诗文按学段、册次排列，适合查范围和做计划。', 'https://k12.diuci.com/recite', '背诵 清单 课文 小学 初中 高中')
add('k12', 'A4 背诵打印版', '完整必背正文，按学段分页，可直接打印。', 'https://k12.diuci.com/print', '打印 A4 背诵')
add('k12', '家长指南', '如何陪孩子读古诗文、判断背诵范围和常见误区。', 'https://k12.diuci.com/guide', '家长 指南')
add('k12', '修辞卡片', '小学到高中 30 张修辞卡片：比喻、拟人、通感、互文等修辞格，配公版诗文例句。', 'https://k12.diuci.com/rhetoric/', '修辞 卡片 比喻 拟人 夸张 排比 对偶 互文 通感')
add('k12', '名句主题', '300 句名句按思乡、送别、山水、田园、家国、哲理等十二个主题归类，点一句回到原诗。', 'https://k12.diuci.com/mingju', '名句 主题 索引 作文 素材')
add('k12', '声律启蒙', '清·车万育《声律启蒙》三十韵原文注音与读一读，从一东到十五咸。', 'https://k12.diuci.com/shenglv/', '声律启蒙 对韵 声律 一东 十五咸')
add('k12', '田字格字帖', '从名句选字或自定义文字，生成 A4 田字格描红/空白字帖，可带拼音直接打印。', 'https://k12.diuci.com/zitie', '田字格 字帖 练字 打印 拼音 描红')

const rhetoricCards = readJson('chinese-language-k12/data/rhetoric.json').cards || []
for (const card of rhetoricCards) {
  add('k12', `${card.title} · 修辞卡片`, `${card.stage || ''} · ${card.category || '修辞'} · 讲清用法与易错点`, `https://k12.diuci.com/rhetoric/${card.id}`, ['修辞', card.category, card.stage, card.grade, card.title].filter(Boolean).join(' '))
}
const shenglvItems = readJson('chinese-language-k12/data/shenglv.json').items || []
for (const item of shenglvItems) {
  add('k12', `声律启蒙 · ${item.title}`, `${item.volume || ''} · ${item.rhyme || ''}韵 · 原文注音与读一读`, `https://k12.diuci.com/shenglv/${item.id}`, ['声律启蒙', '对韵', item.volume, item.rhyme, item.title].filter(Boolean).join(' '))
}
const mingju = readJson('chinese-language-k12/data/mingju.json')
for (const theme of mingju.themes || []) {
  add('k12', `名句主题 · ${theme.title}`, `${theme.count} 句名句 · 按主题归类，点一句回到原诗`, `https://k12.diuci.com/mingju#${theme.id}`, ['名句', '主题', theme.title].filter(Boolean).join(' '))
}
for (const entry of mingju.entries || []) {
  add('k12', entry.quote, `名句主题 · ${entry.theme} · ${entry.author || '佚名'}`, `https://k12.diuci.com${entry.url}`, ['名句', '名句主题', entry.theme, entry.author, entry.title].filter(Boolean).join(' '))
}
const wenyanItems = readJson('chinese-language-k12/data/wenyan.json').items || []
add('k12', '文言词语', '虚词、实词、古今异义共 100 条，释义、例句与辨析齐全，例句全部出自站内古诗文。', 'https://k12.diuci.com/wenyan/', '文言 词语 虚词 实词 古今异义 释义 例句')
for (const item of wenyanItems) {
  add('k12', `${item.word} · 文言词语`, `${item.category} · ${item.meaning || ''}`, `https://k12.diuci.com/wenyan/${item.id}`, ['文言', '文言词语', item.category, item.word, item.pinyin].filter(Boolean).join(' '))
}
const grammarItems = readJson('chinese-language-k12/data/grammar.json').items || []
add('k12', '语言知识卡', '语法与写作共 20 张卡片，讲清词类、句子成分、复句、病句、审题立意、细节描写等要点。', 'https://k12.diuci.com/grammar/', '语言 知识卡 语法 写作 病句 修辞 描写')
for (const item of grammarItems) {
  add('k12', `${item.title} · 语言知识卡`, `${item.category} · ${item.summary || ''}`, `https://k12.diuci.com/grammar/${item.id}`, ['语言', '知识卡', item.category, item.title, item.stage].filter(Boolean).join(' '))
}

const zibianItems = readJson('chinese-language-k12/data/zibian.json').items || []
add('k12', '字词辨析', '形近字、多音字、易错字共 60 组辨析，配读音、区别、例句与记忆口诀。', 'https://k12.diuci.com/zibian/', '字词辨析 形近字 多音字 易错字 小学 初中')
for (const item of zibianItems) {
  add('k12', `${item.title} · 字词辨析`, `${item.category} · ${item.pinyin || ''} · 形近多音易错字对比`, `https://k12.diuci.com/zibian/${item.id}`, ['字词辨析', item.category, item.title, item.forms, item.pinyin].filter(Boolean).join(' '))
}
const jieqiItems = readJson('chinese-language-k12/data/jieqi.json').items || []
add('k12', '二十四节气', '二十四节气 24 篇：按春夏秋冬排列，每个节气含三候、习俗、库内诗词与一句话记忆。', 'https://k12.diuci.com/jieqi/', '二十四节气 节气 三候 习俗 诗词 春 夏 秋 冬')
for (const item of jieqiItems) {
  const hou = (item.sanhou || []).map(h => h.name).filter(Boolean).join(' ')
  add('k12', `${item.name} · 二十四节气`, `${item.season} · ${item.date} · ${item.pinyin || ''} · 三候：${hou}`, `https://k12.diuci.com/jieqi/${item.id}`, ['二十四节气', '节气', item.name, item.season, item.date, item.pinyin, hou].filter(Boolean).join(' '))
}

const ciju = readJson('chinese-language-k12/data/ciju-public.json')
const sceneNames = Object.fromEntries((ciju.scenes || []).map(x => [x.id, x.name]))
const moodNames = Object.fromEntries((ciju.moods || []).map(x => [x.id, x.name]))
const placeNames = Object.fromEntries((ciju.places || []).map(x => [x.id, x.name]))
for (const piece of ciju.pieces || []) {
  const tags = [...(piece.scenes || []).map(id => sceneNames[id]), ...(piece.moods || []).map(id => moodNames[id]), ...(piece.places || []).map(id => placeNames[id])].filter(Boolean).join(' ')
  notePoem([piece.text])
  const searchUrl = `https://ciju.diuci.com/search/?q=${encodeURIComponent(piece.text)}`
  add('ciju', piece.text, [piece.author || '佚名', piece.era].filter(Boolean).join(' · '), searchUrl, [piece.author, piece.work, piece.era, tags].join(' '), true)
}
for (const [title, desc, url] of [
  ['按场景找词句', '爬山、送别、想家、深夜、考试等具体处境。', 'https://ciju.diuci.com/scenes/'],
  ['按心情找词句', '开心、失落、温柔、坚定等心情。', 'https://ciju.diuci.com/moods/'],
  ['按地点找词句', '长安、西湖、金陵等古地名相关词句。', 'https://ciju.diuci.com/places/'],
  ['按作者找词句', '李白、杜甫、苏轼、泰戈尔等作者。', 'https://ciju.diuci.com/authors/']
]) add('ciju', title, desc, url)

const gushi = readJson('chinese-language-k12/data/gushi.json')
const gushiThemeName = new Map((gushi.themes || []).map(t => [t.id, t.name]))
for (const [title, desc, url, key] of [
  ['故事馆', `${gushi.counts.stories} 篇成语故事、历史典故、神话寓言与古典小说片段，用人物、典籍、时代与路线串成故事关系网。`, 'https://ciju.diuci.com/gushi/', '故事馆 故事 成语故事 历史典故 神话 寓言'],
  ['故事馆 · 全部故事', `按来源、时代、主题筛选全部 ${gushi.counts.stories} 篇故事。`, 'https://ciju.diuci.com/gushi/quanbu/', '故事馆 全部故事 筛选 主题 时代'],
  ['故事馆 · 阅读路线', `${gushi.counts.trails} 条主题阅读路线，按顺序读故事并记录本机进度。`, 'https://ciju.diuci.com/gushi/lu/', '故事馆 阅读路线 路线'],
  ['故事馆 · 人物档案', `${gushi.counts.figures} 位故事人物，按人物串起相关故事、事件与成语。`, 'https://ciju.diuci.com/gushi/renwu/', '故事馆 人物 人物档案'],
  ['故事馆 · 典籍书架', `${gushi.counts.works} 部典籍与诗文别集，查看出自哪部书的故事与成语。`, 'https://ciju.diuci.com/gushi/shu/', '故事馆 典籍 书架 史书 名著'],
  ['故事馆 · 历史事件', `${(gushi.events || []).length} 个历史事件与阅读专题，按时间线把故事、人物、典籍和成语串起来读。`, 'https://ciju.diuci.com/gushi/shijian/', '故事馆 事件 历史 时间线 专题'],
  ['故事馆 · 时代地图', '从上古、先秦、战国、秦末汉初、三国到唐、北宋，按时代浏览故事。', 'https://ciju.diuci.com/gushi/shidai/', '故事馆 时代地图 历史 朝代']
]) add('ciju', title, desc, url, key)
for (const ev of gushi.events || []) {
  const cyWords = (ev.idiomRefs || []).map(c => c.word)
  const figs = (ev.figureRefs || []).map(f => f.name)
  add('ciju', `事件：${ev.title}`, `${ev.era} · ${ev.summary}`, `https://ciju.diuci.com/gushi/shijian/${ev.id}/`, ['故事馆', '事件', ev.title, ev.era, ...cyWords, ...figs].join(' '))
}
for (const st of gushi.stories || []) {
  const cyWords = (st.chengyu || []).map(c => c.word)
  const figs = (st.figureRefs || []).map(f => f.name)
  const themes = (st.themes || []).map(id => gushiThemeName.get(id) || '')
  const tags = ['故事馆', '故事', st.kind, st.era, st.source?.workTitle, ...cyWords, ...figs, ...themes].filter(Boolean).join(' ')
  add('ciju', `${st.title} · 故事`, `${st.kind} · ${st.era} · ${st.hook}`, `https://ciju.diuci.com/gushi/${st.slug}/`, tags)
}
for (const tr of gushi.trails || []) {
  const stepTitles = (tr.stepsResolved || []).map(x => x.title)
  add('ciju', `阅读路线：${tr.title}`, `${tr.subtitle} · ${tr.intro}`, `https://ciju.diuci.com/gushi/lu/${tr.id}/`, ['故事馆', '阅读路线', tr.title, ...stepTitles].join(' '))
}
const eventFigIds = new Set((gushi.events || []).flatMap(e => e.figureIds || []))
const eventWorkIds = new Set((gushi.events || []).flatMap(e => e.workIds || []))
const publishedCy = (readJson('chinese-language-k12/data/chengyu.json').items || []).filter(it => !it.status || it.status === 'published')
const cyFigIds = new Set(publishedCy.flatMap(it => it.figureIds || []))
const cyWorkIds = new Set(publishedCy.map(it => it.workId).filter(Boolean))
const safeBrief = (s) => String(s || '').replace(/“[^”]{6,}”/g, '（名句）')
for (const fg of (gushi.figures || []).filter(f => (f.storyCount || 0) > 0 || eventFigIds.has(f.id) || cyFigIds.has(f.id))) {
  add('ciju', `${fg.name} · 人物档案`, `${fg.era} · ${safeBrief(fg.oneLine)}`, `https://ciju.diuci.com/gushi/renwu/${fg.id}/`, ['故事馆', '人物', fg.name, fg.era, ...(fg.aliases || [])].join(' '))
}
for (const wk of (gushi.works || []).filter(w => (w.storyCount || 0) > 0 || eventWorkIds.has(w.id) || cyWorkIds.has(w.id))) {
  add('ciju', `${wk.title} · 典籍档案`, `${wk.workType} · ${wk.author} · ${wk.era} · ${safeBrief(wk.oneLine)}`, `https://ciju.diuci.com/gushi/shu/${wk.id}/`, ['故事馆', '典籍', wk.title, wk.author, wk.era, wk.workType].join(' '))
}

const xiehouyu = readJson('chinese-language-k12/data/xiehouyu.json')
const publishedXh = (xiehouyu.items || []).filter(it => !it.status || it.status === 'published')
for (const it of publishedXh) {
  add('ciju', `${it.riddle}——${it.answer}`, `${it.category} · ${it.note || '民间歇后语'}`, `https://ciju.diuci.com/xiehouyu/${it.id}/`, ['歇后语', it.category, it.pun, it.stage, it.riddle, it.answer].filter(Boolean).join(' '))
}
const chengyu = readJson('chinese-language-k12/data/chengyu.json')
for (const it of (chengyu.items || []).filter(it => !it.status || it.status === 'published')) {
  add('ciju', `${it.word} · 成语典故`, `${it.pinyin} · ${it.usage || ''}`, `https://ciju.diuci.com/chengyu/${it.id}/`, ['成语', '典故', it.word, it.pinyin, it.source, it.stage].filter(Boolean).join(' '))
}
const mingyan = readJson('chinese-language-k12/data/mingyan.json')
const publishedMy = (mingyan.items || []).filter(it => !it.status || it.status === 'published')
for (const it of publishedMy) {
  add('ciju', it.quote, `${it.theme} · ${it.paraphrase || ''}`, `https://ciju.diuci.com/mingyan/${it.id}/`, ['名言', '警句', it.theme, it.source, it.stage, it.quote].filter(Boolean).join(' '))
}
const yanyu = readJson('chinese-language-k12/data/yanyu.json')
const publishedYy = (yanyu.items || []).filter(it => !it.status || it.status === 'published')
for (const it of publishedYy) {
  add('ciju', it.text, `${it.kind} · ${it.theme} · ${it.meaning || ''}`, `https://ciju.diuci.com/yanyu/${it.id}/`, ['谚语', '惯用语', it.kind, it.theme, it.text].filter(Boolean).join(' '))
}
const duilian = readJson('chinese-language-k12/data/duilian.json')
for (const it of duilian.items || []) {
  add('ciju', `${it.upper}，${it.lower}`, `${it.category} · 难度${it.difficulty} · ${it.note || ''}`, `https://ciju.diuci.com/duilian/${it.id}/`, ['对联', it.category, it.source, it.difficulty, it.stage].filter(Boolean).join(' '))
}
for (const [title, desc, url, key] of [
  ['歇后语大全', `${publishedXh.length} 条适合中小学读者的民间歇后语，按谐音、人物、生活、寓意分类，附简注。`, 'https://ciju.diuci.com/xiehouyu/', '歇后语 民间 俗语'],
  ['成语典故', `${publishedCy.length} 个审校合格的常用成语：出处原文、典故故事、现代用法与例句，串起人物、事件与典籍。`, 'https://ciju.diuci.com/chengyu/', '成语 典故 出处 故事'],
  ['名言警句', `${publishedMy.length} 条公版名句，按主题分类，逐条配白话释义。`, 'https://ciju.diuci.com/mingyan/', '名言 警句 摘抄 写作'],
  ['谚语与惯用语', `${publishedYy.length} 条经审校的公版谚语和常用惯用语，逐条附白话释义。`, 'https://ciju.diuci.com/yanyu/', '谚语 惯用语 俗语 歇后语'],
  ['对联库', `${(duilian.items || []).length} 副传统名联与练习联，按类别与难度整理。`, 'https://ciju.diuci.com/duilian/', '对联 春联 名联'],
  ['每日好句 · 仿写小练', '每天一句公版好句，照着句式写一句，可本地保存与复制。', 'https://ciju.diuci.com/daily/', '每日好句 仿写 积累 写作']
]) add('ciju', title, desc, url, key)

const riddles = readJson('chinese-character-riddle/data/riddles.json').riddles
for (const riddle of riddles) {
  const route = String(riddle.path || '').replace(/^riddles\//, '').replace(/\.md$/, '')
  add('zimi', riddle.title, `${riddle.type} · 难度 ${riddle.difficulty}`, `https://zimi.diuci.com/book/riddles/${route}`, [riddle.type, riddle.subtype, riddle.author, riddle.era, ...(riddle.tags || [])].join(' '))
}
add('zimi', '字谜清单', `${riddles.length} 篇字谜按谜种和难度排列。`, 'https://zimi.diuci.com/book/list', '字谜 清单')
const lamps = readJson('chinese-character-riddle/data/lamps.json').items || []
add('zimi', '灯谜专题', `字谜、成语、地名、物品、诗词、节令六类灯谜 ${lamps.length} 条，附解析。`, 'https://zimi.diuci.com/book/lamp/', '灯谜 专题 字谜 成语 地名 节令 诗词')
for (const lamp of lamps) {
  add('zimi', `${lamp.title} · 灯谜`, `${lamp.category} · 灯谜 · 难度 ${lamp.difficulty}`, `https://zimi.diuci.com/book/lamp/${lamp.id}`, ['灯谜', lamp.category, lamp.author].filter(Boolean).join(' '))
}
add('zimi', '字谜 A4 打印版', '谜面卡片与独立答案解析，可直接打印。', 'https://zimi.diuci.com/book/print', '字谜 打印 A4')
add('zimi', '字谜工坊', '拆字、拼装并写自己的谜面。', 'https://zimi.diuci.com/', '字谜 工坊 挑战')

const oracle = readJson('chinese-oracle-bone-script/data/characters.json').chars
const jiaguLookup = word => `https://diuci.com/search/?site=jiagu&q=${encodeURIComponent(word)}`
for (const char of oracle) add('jiagu', `${char.char} · 甲骨字形`, `${char.type} · ${char.subtype} · ${char.stroke_count} 画`, jiaguLookup(char.char), [char.char, char.type, char.subtype, char.author, char.era, ...(char.tags || [])].join(' '), true)
add('jiagu', '画甲骨', '看今字，画甲骨形；也可以看甲骨形猜字。', jiaguLookup('画甲骨'), '甲骨 画字 猜字', true)
const stories = readJson('chinese-oracle-bone-script/data/stories.json').items || []
add('jiagu', '字源故事', `${stories.length} 个汉字的字源故事：甲骨构形、形体演变、本义引申、成语与诗句。`, 'https://jiagu.diuci.com/stories/', '字源故事 甲骨 汉字 本义 引申 成语')
for (const s of stories) {
  add('jiagu', `${s.title} · 字源故事`, `${s.char} · ${s.type} · 本义：${s.origin}`, `https://jiagu.diuci.com/stories/${s.charId}/`, ['字源故事', '甲骨', s.char, s.type, ...(s.idioms || [])].join(' '))
}

const lian = readJson('lian-site/src/data/corpus.json').pieces
for (const piece of lian) {
  const meta = [piece.author, piece.dynasty, piece.stage, piece.volume, ...(piece.tags || [])].filter(Boolean)
  for (const part of piece.parts || []) notePoem(part.units)
  add('lian', piece.title, meta.join(' · '), `https://lian.diuci.com/?view=daily&p=${encodeURIComponent(piece.id)}&part=0`, meta.join(' '))
}
add('lian', '连词成句', '把打乱的汉字连成课本里的句子。', 'https://lian.diuci.com/', '连词 成句 课文')

const verse = readJson('handle-site/src/data/verse-pool.json')
const handleLookup = word => `https://diuci.com/search/?site=handle&q=${encodeURIComponent(word)}`
for (const [kind, list] of [['wuyan', verse.wuyan], ['qiyan', verse.qiyan]]) for (const line of list) {
  notePoem([line.word])
  add('handle', line.word, line.source, handleLookup(line.word), kind === 'wuyan' ? '汉兜 五言 诗句' : '汉兜 七言 诗句', true)
}
add('handle', '汉兜', '根据拼音、声母和韵母猜成语、五言和七言诗句。', handleLookup('汉兜'), '汉兜 成语 猜字', true)
const playXiehouyuCount = publishedXh.length
const playDuilianCount = (duilian.items || []).length
const playChengyuCount = publishedCy.length
add('play', '遗失月冕：甲骨突围', '发射甲骨字弹，守住月冕庭院。', 'https://moon.diuci.com/', '游戏 月冕 甲骨 字弹')
add('play', '游戏乐园', '玩语文的游戏卡片中心：飞花令、成语接龙、歇后语配对、对联拼配、拆字合体、诗词接句、成语找错字、偏旁拼字 8 款小游戏。', 'https://play.diuci.com/', '游戏 乐园 卡片')
  try {
    const quiz = readJson('leitai-site/src/data/quiz.json')
    add('play', '知识擂台', `故事馆 ${quiz.length} 道中国历史与传统文化题：每日五题固定一组，十题挑战限时连对加分，答后看解析与原故事。`, 'https://leitai.diuci.com/', '游戏 知识 擂台 答题 竞赛 故事馆 历史 传统文化 每日 五题 十题')
  } catch {}
add('play', '飞花令', '每日令字限时默写：60 秒内写出含令字的诗句，须出自站内诗文库，同一句不能重复。', 'https://play.diuci.com/feihua/', '游戏 飞花令 古诗词 默写 令字 每日')
add('play', '成语接龙', `从 ${playChengyuCount}+ 条成语库里首尾相接，计时与连击挑战，答后看释义。`, 'https://play.diuci.com/chengyu/', '游戏 成语接龙 成语 连击 计时')
add('play', '歇后语配对', `${playXiehouyuCount} 条歇后语四选一，前句配后句，答后显示简注。`, 'https://play.diuci.com/xiehouyu/', '游戏 歇后语 配对 四选一')
add('play', '对联拼配', `${playDuilianCount} 副对联四选一，上联配下联，答后显示对仗简析。`, 'https://play.diuci.com/duilian/', '游戏 对联 拼配 对仗 四选一')
  try {
    const chaizi = readJson('play-site/src/data/games/chaizi.json')
    add('play', '拆字合体', `${chaizi.length} 条拆字、增损、会意字谜四选一，看谜面猜字，支持每日挑战与练习模式。`, 'https://play.diuci.com/chaizi/', '游戏 拆字 合体 字谜 四选一 每日')
  } catch {}
  try {
    const jieju = readJson('play-site/src/data/games/jieju.json')
    add('play', '诗词接句', `${jieju.length} 对诗句上句接下句，四选一补出原配下句，答后显示作者、朝代与原诗篇名。`, 'https://play.diuci.com/jieju/', '游戏 诗词 接句 补句 古诗 四选一')
  } catch {}
  try {
    const cuozi = readJson('play-site/src/data/games/cuozi.json')
    add('play', '成语找错字', `${cuozi.length} 组易错成语，四选一挑出没有错别字的正确写法，答后看辨析口诀。`, 'https://play.diuci.com/cuozi/', '游戏 成语 错别字 找错字 辨析 四选一')
  } catch {}
  try {
    const pianpang = readJson('play-site/src/data/games/pianpang.json')
    add('play', '偏旁拼字', `${pianpang.length} 组常用字部件，看两到三个偏旁合体，四选一选出正确整字，答后看结构与记忆提示。`, 'https://play.diuci.com/pianpang/', '游戏 偏旁 拼字 部件 合体 汉字 四选一')
  } catch {}
  try {
    const topics = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/topics.json'), 'utf8'))
    for (const t of topics) add('home', `${t.title}主题学习包`, `${t.stage}主题学习包：${t.goal}`, `https://diuci.com/topics/${t.slug}/`, `主题 学习包 ${t.title} ${t.stage}`)
  } catch {}

// 构建期断言：描述不得含任一诗文的连续 8 个汉字，索引不得剧透谜底或落到裸分站首页
const excerpts = new Set()
for (const line of poemLines) for (let i = 0; i + 8 <= line.length; i++) excerpts.add(line.slice(i, i + 8))
const leakedExcerpt = items.find(item => {
  const text = hanOnly(item.d)
  const title = hanOnly(item.t)
  for (let i = 0; i + 8 <= text.length; i++) {
    const seg = text.slice(i, i + 8)
    if (excerpts.has(seg) && !title.includes(seg) && !poemTitleExcerpts.has(seg)) return true
  }
  return false
})
if (leakedExcerpt) throw new Error(`[search] 描述含诗文连续 8 字：${leakedExcerpt.s} / ${leakedExcerpt.t}`)
const leakedAnswer = items.find(item => ['t', 'd', 'k', 'u'].some(key => String(item[key] || '').includes('谜底')))
if (leakedAnswer) throw new Error(`[search] 索引含谜底字样：${leakedAnswer.s} / ${leakedAnswer.t}`)
const bareRoot = items.find(item => /^https:\/\/(ciju|jiagu|handle)\.diuci\.com\/?$/.test(item.u))
if (bareRoot) throw new Error(`[search] 裸分站首页落点：${bareRoot.s} / ${bareRoot.t}`)

const payload = { version: 2, count: items.length, sites: Object.keys(labels), siteNames: labels, items }
const json = JSON.stringify(payload)
const gz = zlib.gzipSync(Buffer.from(json), { level: 9 })
const hash = crypto.createHash('sha256').update(json).digest('hex')
fs.writeFileSync(path.join(ROOT, 'search-index.json'), json)
fs.writeFileSync(path.join(ROOT, 'search-index.json.gz'), gz)

// S-01：按站点分片 + 预压缩；查询某站只拉对应分片，“全部”并行拉取。
const shardDir = path.join(ROOT, 'search', 'shards')
fs.mkdirSync(shardDir, { recursive: true })
const shards = {}
for (const site of Object.keys(labels)) {
  const list = items.filter(item => item.s === site)
  const body = JSON.stringify({ version: 2, site, items: list })
  const bodyGz = zlib.gzipSync(Buffer.from(body), { level: 9 })
  fs.writeFileSync(path.join(shardDir, `${site}.json`), body)
  fs.writeFileSync(path.join(shardDir, `${site}.json.gz`), bodyGz)
  shards[site] = { count: list.length, bytes: Buffer.byteLength(body), gzip: bodyGz.length, hash: crypto.createHash('sha256').update(body).digest('hex').slice(0, 16) }
}
const SOURCE_FILES = [
  'chinese-language-k12/data/poems.json', 'chinese-language-k12/data/rhetoric.json', 'chinese-language-k12/data/shenglv.json',
  'chinese-language-k12/data/mingju.json', 'chinese-language-k12/data/wenyan.json', 'chinese-language-k12/data/grammar.json',
  'chinese-language-k12/data/zibian.json', 'chinese-language-k12/data/jieqi.json', 'chinese-language-k12/data/ciju-public.json',
  'chinese-language-k12/data/gushi.json',
  'chinese-language-k12/data/xiehouyu.json', 'chinese-language-k12/data/chengyu.json', 'chinese-language-k12/data/mingyan.json',
  'chinese-language-k12/data/duilian.json', 'chinese-character-riddle/data/riddles.json', 'chinese-character-riddle/data/lamps.json',
  'chinese-oracle-bone-script/data/characters.json', 'chinese-oracle-bone-script/data/stories.json', 'lian-site/src/data/corpus.json',
  'handle-site/src/data/verse-pool.json',
  'play-site/src/data/games/chaizi.json', 'play-site/src/data/games/jieju.json', 'play-site/src/data/games/cuozi.json', 'play-site/src/data/games/pianpang.json', 'leitai-site/src/data/quiz.json',
]
const sourceDigest = crypto.createHash('sha256')
for (const rel of SOURCE_FILES) {
  const full = path.join(WORKSPACE, rel)
  // 跨平台一致性：文本 JSON 统一 CRLF → LF 再算指纹。
  const body = fs.readFileSync(full).toString('utf8').replace(/\r\n/g, '\n')
  sourceDigest.update(rel).update('\0').update(body).update('\0')
}
const sourcesHash = sourceDigest.digest('hex')
const meta = { version: 2, count: items.length, hash, bytes: Buffer.byteLength(json), gzip: gz.length, shardBase: '/search/shards/', siteNames: labels, sourcesHash, sites: Object.fromEntries(Object.keys(labels).map(id => [id, shards[id].count])), shards }
fs.writeFileSync(path.join(ROOT, 'search-index.meta.json'), JSON.stringify(meta, null, 2) + '\n')
console.log(`[search] ${items.length} 条，${Buffer.byteLength(json)} 字节，gzip ${gz.length} 字节；${Object.keys(shards).length} 个站点分片`)



