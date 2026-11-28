import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'diuci-core.lock.json'), 'utf8'))
const vendor = path.join(ROOT, 'vendor', 'diuci-core')
const problems = []

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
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
