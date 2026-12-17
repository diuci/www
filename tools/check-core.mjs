import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'diuci-core.lock.json'), 'utf8'))
const vendor = path.join(ROOT, 'vendor', 'diuci-core')
const problems = []

function sha256(file) {
  let buf = fs.readFileSync(file)
  // 文本按 LF 规范化后哈希：Windows 工作区 CRLF 与 Linux CI / Git 远端 LF 必须得到同一摘要
  if (!buf.includes(0)) {
    const text = buf.toString('utf8')
    if (text.includes('\r\n')) buf = Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8')
  }
  return crypto.createHash('sha256').update(buf).digest('hex')
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

for (const [rel, hash] of Object.entries(lock.files)) {
  const file = path.join(vendor, rel)
  if (!fs.existsSync(file)) problems.push(`缺少 vendor/diuci-core/${rel}`)
  else if (sha256(file) !== hash) problems.push(`vendor/diuci-core/${rel} 哈希不一致`)
}
const expected = Object.keys(lock.files).sort()
const actual = walk(vendor).map(file => path.relative(vendor, file).split(path.sep).join('/')).sort()
for (const rel of actual) if (!expected.includes(rel)) problems.push(`vendor/diuci-core/${rel} 是多余文件`)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`[home] 核心版本 ${lock.version} 与 vendor 哈希一致`)
