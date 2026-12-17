import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const desk = path.resolve(here, '../..')
const k12 = path.join(desk, 'chinese-language-k12')
const riddle = path.join(desk, 'chinese-character-riddle')
const oracle = path.join(desk, 'chinese-oracle-bone-script')
const outDir = path.resolve(here, '../_reports')
fs.mkdirSync(outDir, { recursive: true })

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const arr = (v) => {
  if (Array.isArray(v)) return v
  for (const k of ['items', 'pieces', 'entries', 'poems', 'riddles', 'lamps', 'stories', 'characters']) {
    if (Array.isArray(v[k])) return v[k]
  }
  return []
}
const stat = (name, file, opts = {}) => {
  try {
    const raw = read(file)
    const list = arr(raw)
    const missing = { source: 0, license: 0, note: 0 }
    for (const x of list) {
      if (opts.source && opts.source(x)) missing.source++
      if (opts.license && opts.license(x)) missing.license++
      if (opts.note && opts.note(x)) missing.note++
    }
    return { name, file: path.relative(desk, file), count: list.length, missing }
  } catch (e) {
    return { name, file: path.relative(desk, file), count: 0, missing: { source: 0, license: 0, note: 0 }, error: e.message }
  }
}

const ciju = read(path.join(k12, 'data/ciju-public.json'))
const pieces = ciju.pieces || []
const sceneCount = new Map()
for (const p of pieces) for (const s of p.scenes || []) sceneCount.set(s, (sceneCount.get(s) || 0) + 1)
const scenes = ciju.scenes || read(path.join(k12, 'data/ciju.json')).scenes || []
const sceneIds = scenes.map((s) => s.id).filter(Boolean)
const emptyScenes = sceneIds.filter((id) => !sceneCount.get(id))
const thinScenes = sceneIds.filter((id) => sceneCount.get(id) && sceneCount.get(id) < 8)
const missingCiju = {
  translation: pieces.filter((p) => !p.translation).length,
  scene: pieces.filter((p) => !(p.scenes || []).length).length,
  rights: pieces.filter((p) => !p.rights).length,
}

const datasets = [
  stat('积累馆·好词好句', path.join(k12, 'data/ciju-public.json'), {
    source: (x) => !x.source || !x.source.work_id,
    license: (x) => !x.rights,
    note: (x) => !x.translation,
  }),
  stat('古诗文', path.join(k12, 'data/poems.json'), {
    source: (x) => !(x.source || x.sources || x.textSource),
    license: (x) => !(x.license || x.copyright),
    note: (x) => !(x.note || x.notes || x.annotation),
  }),
  stat('成语典故', path.join(k12, 'data/chengyu.json'), { source: (x) => !x.source, license: (x) => !x.license, note: (x) => !(x.meaning || x.usage) }),
  stat('名言警句', path.join(k12, 'data/mingyan.json'), { source: (x) => !x.source, license: (x) => !x.license }),
  stat('歇后语', path.join(k12, 'data/xiehouyu.json'), { source: (x) => !x.source, license: (x) => !x.license, note: (x) => !x.note }),
  stat('对联', path.join(k12, 'data/duilian.json'), { source: (x) => !x.source, license: (x) => !x.license }),
  stat('节气', path.join(k12, 'data/jieqi.json')),
  stat('声律启蒙', path.join(k12, 'data/shenglv.json')),
  stat('文言词语', path.join(k12, 'data/wenyan.json')),
  stat('语言知识卡', path.join(k12, 'data/grammar.json')),
  stat('字词辨析', path.join(k12, 'data/zibian.json')),
  stat('字谜', path.join(riddle, 'data/riddles.json'), { source: (x) => !x.source, license: (x) => !x.license, note: (x) => !x.analysis }),
  stat('灯谜', path.join(riddle, 'data/lamps.json'), { source: (x) => !x.source, license: (x) => !x.license }),
  stat('汉字故事', path.join(riddle, 'data/stories.json'), { source: (x) => !x.source, license: (x) => !x.license }),
  stat('汉字字表', path.join(riddle, 'data/characters.json')),
  stat('甲骨文·字', path.join(oracle, 'data/characters.json')),
  stat('甲骨文·故事', path.join(oracle, 'data/stories.json')),
]
const report = {
  generatedAt: new Date().toISOString(),
  datasets,
  ciju: {
    pieces: pieces.length,
    scenes: sceneIds.length,
    emptyScenes,
    thinScenes,
    missing: missingCiju,
  },
}
const md = [
  '# 内容覆盖看板（coverage）',
  '',
  `生成时间：${report.generatedAt}`,
  '',
  '| 数据集 | 条数 | 缺来源 | 缺许可 | 缺注释 |',
  '| --- | ---: | ---: | ---: | ---: |',
  ...datasets.map((d) => `| ${d.name} | ${d.count} | ${d.missing.source} | ${d.missing.license} | ${d.missing.note} |`),
  '',
  `## 积累馆场景`,
  '',
  `- 好句：${pieces.length} 条；场景：${sceneIds.length} 个`,
  `- 空场景（${emptyScenes.length}）：${emptyScenes.join('、') || '无'}`,
  `- 偏少场景（<8 句，${thinScenes.length}）：${thinScenes.join('、') || '无'}`,
  `- 缺译文：${missingCiju.translation}；缺场景：${missingCiju.scene}；缺版权字段：${missingCiju.rights}`,
  '',
].join('\n')
fs.writeFileSync(path.join(outDir, 'coverage.json'), JSON.stringify(report, null, 2) + '\n')
fs.writeFileSync(path.join(outDir, 'coverage.md'), md)
console.log(`[coverage] ${datasets.length} 个数据集 → _deploy/_reports/coverage.md`)
console.log(`[coverage] 好句 ${pieces.length} · 空场景 ${emptyScenes.length} · 偏少场景 ${thinScenes.length}`)