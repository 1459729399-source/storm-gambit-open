import { listPackage, extractFile } from '@electron/asar'
import { executable, meta } from './client.mjs'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const file = process.env.STORM_EXE || executable
const archive = path.join(path.dirname(file), 'resources', 'app.asar')
const dir = process.argv[2] || process.env.STORM_DIST || 'dist'
let count = 0,
  size = 0
for (const name of readdirSync(dir, { recursive: true })) {
  const file = path.join(dir, name)
  if (statSync(file).isDirectory()) continue
  const bytes = readFileSync(file)
  const packaged = extractFile(archive, path.join('dist', name))
  assert.ok(bytes.equals(packaged), name)
  size += bytes.byteLength
  count++
}
assert.ok(count > 0)
assert.ok(readFileSync('desktop/main.cjs').equals(extractFile(archive, path.join('desktop', 'main.cjs'))))
assert.equal(JSON.parse(extractFile(archive, 'package.json').toString()).version, meta.version)
console.log(
  'Exact bundle match',
  count,
  'files',
  size,
  'bytes.',
  listPackage(archive).length,
  'entries with folders and metadata.',
)
