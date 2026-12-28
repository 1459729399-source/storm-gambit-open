import { packager } from '@electron/packager'
import { Resvg } from '@resvg/resvg-js'
import fs from 'node:fs'
import path from 'node:path'
import { meta, destination as local } from './client.mjs'
const app = path.resolve('.cache', 'desktop-stage')
const icon = path.resolve('.cache', 'storm.ico')
const out = path.resolve('.cache', 'build')
fs.mkdirSync(app, { recursive: true })
const png = new Resvg(fs.readFileSync('public/seal.svg'), { fitTo: { mode: 'width', value: 256 } })
  .render()
  .asPng()
const ico = Buffer.alloc(22)
ico.writeUInt16LE(1, 2)
ico.writeUInt16LE(1, 4)
ico.writeUInt16LE(1, 10)
ico.writeUInt16LE(32, 12)
ico.writeUInt32LE(png.length, 14)
ico.writeUInt32LE(22, 18)
fs.writeFileSync(icon, Buffer.concat([ico, png]))
const destination = path.join(app, 'dist')
if (path.relative(app, destination) !== 'dist') throw new Error('Unexpected export path')
fs.rmSync(destination, { force: true, recursive: true })
const input = path.resolve(process.env.STORM_DIST || 'dist')
if (!fs.existsSync(path.join(input, 'index.html'))) throw Error('Missing production assets')
fs.cpSync(input, destination, { recursive: true })
fs.cpSync('desktop', path.join(app, 'desktop'), { recursive: true })
fs.writeFileSync(
  path.join(app, 'package.json'),
  JSON.stringify({
    name: meta.name,
    productName: '暴雨弈局开源版',
    version: meta.version,
    main: 'desktop/main.cjs',
    private: true,
  }),
)
const notices = [
  'Storm Gambit Open ' +
    meta.version +
    ' • JavaScript dependencies\nSee the included Electron and Chromium licenses for the desktop runtime.',
]
const { packages } = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
for (const [dir, info] of Object.entries(packages)) {
  if (!dir || info.dev || !dir.startsWith('node_modules/')) continue
  const mod = dir.slice(13)
  const file = fs.readdirSync(dir).find((n) => /^licen[cs]e(\.|$)/i.test(n))
  const heading = mod + ' ' + info.version
  let terms = file ? fs.readFileSync(path.join(dir, file), 'utf8') : info.license
  if (!terms) throw new Error('No license information for ' + mod)
  notices.push(heading + '\n\n' + terms)
}
fs.writeFileSync(path.join(app, 'THIRD-PARTY.txt'), notices.join('\n\n'))
const [dest] = await packager({
  dir: app,
  out,
  name: 'StormGambitOpen',
  executableName: '暴雨弈局开源版',
  appVersion: meta.version,
  overwrite: true,
  platform: 'win32',
  arch: 'x64',
  electronVersion: meta.devDependencies.electron,
  icon,
  asar: true,
  prune: false,
  win32metadata: {
    ProductName: '暴雨弈局开源版',
    FileDescription: '暴雨弈局开源版 · Storm Gambit Open',
    CompanyName: 'Storm Gambit Open',
  },
})
fs.copyFileSync(path.join(app, 'THIRD-PARTY.txt'), path.join(dest, 'THIRD-PARTY.txt'))
fs.copyFileSync('NOTICE.md', path.join(dest, 'NOTICE.md'))
fs.copyFileSync('LICENSE', path.join(dest, 'COPYING'))
for (const f of ['README.md', 'docs/CONTROLS.md']) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(dest, path.basename(f)))
}
if (process.argv.includes('--stage-only')) {
  console.log('Installer payload:', path.join(dest, '暴雨弈局开源版.exe'))
} else {
  fs.mkdirSync(local, { recursive: true })
  fs.cpSync(dest, local, { recursive: true })
  console.log('Desktop build:', path.join(local, '暴雨弈局开源版.exe'))
}
