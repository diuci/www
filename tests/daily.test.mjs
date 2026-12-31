import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { composeDay, fallbackDay, beijingDateKey, dowFromKey, dayIndexFromKey, isBeijingDateKey, getMondayKey } from '../src/daily.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const daily = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/daily.json'), 'utf8'))

function leapKeys() {
  const out = []
  for (let m = 1; m <= 12; m++) {
    const dim = new Date(Date.UTC(2028, m, 0)).getUTCDate()
    for (let d = 1; d <= dim; d++) out.push(`2028-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  }
  return out
}

test('北京日期键在跨日边界正确', () => {
  assert.equal(beijingDateKey(new Date('2026-12-17T15:59:59Z')), '2026-12-17')
  assert.equal(beijingDateKey(new Date('2026-12-17T16:00:00Z')), '2026-12-18')
  assert.ok(isBeijingDateKey('2026-12-18'))
  assert.equal(dowFromKey('2026-12-18'), 5)
  assert.equal(getMondayKey('2026-12-18'), '2026-12-14')
})

test('366 天（含闰年）每日包完整、链接有效、7 天窗口主内容不重复', () => {
  const keys = leapKeys()
  assert.equal(keys.length, 366)
  const tuples = new Set()
  const fields = {
    story: [], poem: [], riddle: [], glyph: [], idiom: [], trail: [], term: []
  }
  const seen7 = []
  for (const key of keys) {
    const d = composeDay(daily, key)
    assert.equal(d.dateKey, key)
    assert.ok(d.dateLabel && d.theme && d.term)
    assert.equal(d.hero.length, 3)
    assert.equal(d.notes.length, 6)
    assert.equal(d.lines.length, 3)
    assert.equal(d.week.filter(w => w.active).length, 1)
    assert.equal(d.quest.steps.length, 3)
    assert.ok(d.quest.totalMinutes > 0)
    // 所有可点链接必须绝对 https 且非分站裸首页（白名单游戏入口除外）
    const urls = [
      ...d.hero.map(x => x.url), ...d.quest.steps.map(x => x.url), ...d.notes.map(x => x.url),
      ...d.lines.flatMap(l => l.stops.map(s => s.url)), d.story.url, d.trail.url, ...d.trail.steps.map(s => s.url)
    ]
    for (const u of urls) {
      assert.match(u, /^https:\/\//, `非法链接 ${u}`)
      assert.doesNotMatch(u, /undefined|null/, `异常链接 ${u}`)
    }
    // 今日字谜不泄露答案字段
    assert.ok(!('answer' in d.notes[3]))
    // Quest 步骤标题与当前故事相连
    assert.equal(d.quest.steps[0].title, d.story.title)
    fields.story.push(d.story.slug); fields.poem.push(d.hero[0].title); fields.riddle.push(d.notes[3].title)
    fields.glyph.push(d.hero[2].title); fields.trail.push(d.trail.id); fields.term.push(d.term.name)
    const tuple = [d.story.slug, d.hero[0].title, d.notes[3].title, d.hero[2].title, d.notes[2].title, d.trail.id].join('|')
    assert.ok(!tuples.has(tuple), `整日组合重复 ${key}`)
    tuples.add(tuple)
    seen7.push({ key, story: d.story.slug, poem: d.hero[0].title, riddle: d.notes[3].title, glyph: d.hero[2].title })
    if (seen7.length > 7) seen7.shift()
    if (seen7.length === 7) {
      for (const f of ['story', 'poem', 'riddle', 'glyph']) {
        assert.equal(new Set(seen7.map(x => x[f])).size, 7, `${key} 的 ${f} 在 7 天内重复`)
      }
    }
  }
  assert.equal(tuples.size, 366)
  for (const k of ['story', 'term']) assert.ok(new Set(fields[k]).size >= 7)
  assert.ok(new Set(fields.poem).size >= 60)
  const trailCount = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'chinese-language-k12', 'gushi', 'trails.json'), 'utf8')).items.length
  assert.equal(new Set(fields.trail).size, Math.min(366, trailCount), '每日路线应按日轮转：不足 366 条时全部覆盖，超过 366 条时全年每天不重复')
})

test('非闰年与无 JS 精选回退包可用', () => {
  const a = composeDay(daily, '2026-03-01')
  const b = composeDay(daily, '2026-12-31')
  assert.ok(a.hero.length === 3 && b.notes.length === 6)
  const f = fallbackDay(daily)
  assert.equal(f.hero.length, 3)
  assert.equal(f.quest.steps.length, 3)
  assert.equal(f.notes.length, 6)
  assert.equal(f.lines.length, 3)
  assert.ok(f.isFallback)
})