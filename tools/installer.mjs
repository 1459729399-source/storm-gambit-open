// Build a single offline installer using the same Electron payload as the ZIP.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { extractFile, listPackage } from '@electron/asar'
import { meta } from './client.mjs'
import { branding } from '../installer/branding.mjs'

if (process.platform !== 'win32') throw Error('Build the Windows installer on Windows.')
const previous = process.argv[2] === '--upgrade-fixture' ? process.argv[3] : undefined
if (process.argv[2] && !previous) throw Error('Unknown installer build option')
const version = previous || meta.version
assert.match(version, /^\d+\.\d+\.\d+$/)
if (previous) assert.notEqual(previous, meta.version)

const input = path.resolve(
  previous ? path.join(process.env.LOCALAPPDATA, 'StormGambitOpen', version) : '.cache/build',
  'StormGambitOpen-win32-x64',
)
const app = path.join(input, '暴雨弈局开源版.exe')
const asar = path.join(input, 'resources', 'app.asar')
const info = JSON.parse(extractFile(asar, 'package.json').toString())
assert.equal(info.name, meta.name)
assert.equal(info.version, version)
assert.equal(info.main, 'desktop/main.cjs')
assert.ok(
  listPackage(asar).every((entry) =>
    /^\\(?:dist(?:\\|$)|desktop(?:\\main\.cjs)?$|THIRD-PARTY\.txt$|package\.json$)/.test(entry),
  ),
)
if (!previous)
  execFileSync(process.execPath, ['tools/verify-bundle.mjs'], {
    env: { ...process.env, STORM_EXE: app },
    stdio: 'inherit',
  })

const payload = fs
  .readdirSync(input, { recursive: true })
  .filter((p) => {
    const file = fs.lstatSync(path.join(input, p))
    if (file.isSymbolicLink() || (!file.isDirectory() && !file.isFile()))
      throw Error('Unexpected entry: ' + p)
    return file.isFile()
  })
  .sort()
// Only release files are allowed, even if the staging folder was used by other tools.
const required = [
  '暴雨弈局开源版.exe',
  'COPYING',
  'CONTROLS.md',
  'LICENSE',
  'LICENSES.chromium.html',
  'README.md',
  'THIRD-PARTY.txt',
  'chrome_100_percent.pak',
  'chrome_200_percent.pak',
  'd3dcompiler_47.dll',
  'dxcompiler.dll',
  'electron_wer.dll',
  'ffmpeg.dll',
  'icudtl.dat',
  'resources.pak',
  'resources\\app.asar',
  'snapshot_blob.bin',
  'v8_context_snapshot.bin',
  'version',
  'vk_swiftshader_icd.json',
  'vk_swiftshader.dll',
  'vulkan-1.dll',
]
required.push('NOTICE.md')
assert.deepEqual(
  payload.filter((p) => !/^locales\\[a-zA-Z0-9_-]+\.pak$/.test(p)),
  required.sort(),
)
assert.ok(payload.includes('locales\\zh-CN.pak') && payload.includes('locales\\en-US.pak'))
const size = payload.reduce((sum, f) => sum + fs.statSync(path.join(input, f)).size, 0)
const output = path.resolve(previous ? '.cache/installer-qa' : 'release')
fs.mkdirSync(output, { recursive: true })
const name = 'StormGambitOpen-' + version + '-x64.msi'
const destination = path.join(output, name)
const workspace = path.resolve('.cache', 'installer-' + version)
fs.mkdirSync(workspace, { recursive: true })
const tmp = path.join(workspace, name)
const tools = path.join(workspace, 'tools')
const wix = path.join(tools, 'wix-5.0.2/tools/net6.0/any/wix.dll')
const ui = path.join(tools, 'wixtoolset.ui.wixext-5.0.2/wixext5/WixToolset.UI.wixext.dll')
const options = { stdio: 'inherit', windowsHide: true }
execFileSync(
  'pwsh',
  ['-NoProfile', '-NonInteractive', '-File', 'installer/get-wix.ps1', '-BuildVersion', version],
  options,
)
branding(workspace)

// Product codes must be stable for maintenance and change on major upgrades.
// File identifiers and component GUIDs stay stable across versions and machines.
function guid(key) {
  const bytes = createHash('sha256')
    .update('StormGambitOpenArchive071:msi:x64:' + key)
    .digest()
    .subarray(0, 16)
  bytes[6] = (bytes[6] & 15) | 0x80
  bytes[8] = (bytes[8] & 63) | 0x80
  const v = bytes.toString('hex').toUpperCase()
  return [v.slice(0, 8), v.slice(8, 12), v.slice(12, 16), v.slice(16, 20), v.slice(20)].join('-')
}
const lines = ['<Wix xmlns="http://wixtoolset.org/schemas/v4/wxs"><Fragment><ComponentGroup Id="Payload">']
for (const [folder, id] of [
  ['.', 'GAME'],
  ['locales', 'LOCALES'],
  ['resources', 'RESOURCES'],
]) {
  lines.push('<Component Id="Client' + id + '" Directory="' + id + '" Guid="' + guid('dir:' + id) + '">')
  for (const file of payload.filter((f) => path.dirname(f) === folder)) {
    assert.match(file, /^(?:暴雨弈局开源版\.exe|[A-Za-z0-9_.\\-]+)$/)
    const key = file === '暴雨弈局开源版.exe' ? 'GameExe' : 'F' + file.replace(/[^a-zA-Z0-9]/g, '_')
    lines.push('<File Id="' + key + '" Source="$(var.Input)\\' + file + '" />')
  }
  lines.push(
    '<RegistryValue Root="HKCU" Key="Software\\StormGambitOpenArchive071\\Setup" Name="' +
      id +
      '" Type="integer" Value="1" KeyPath="yes" />',
    '<RemoveFolder Id="Empty' + id + '" On="uninstall" />',
    '</Component>',
  )
}
lines.push('</ComponentGroup></Fragment></Wix>')
const files = path.join(workspace, 'payload.wxs')
fs.writeFileSync(files, lines.join('\n'))
console.log('Packing', payload.length, 'files,', size, 'bytes into', name)
execFileSync(
  'dotnet',
  [
    wix,
    'build',
    '-arch',
    'x64',
    '-ext',
    ui,
    '-culture',
    'zh-CN',
    '-loc',
    'installer/setup.zh-CN.wxl',
    '-d',
    'Version=' + version,
    '-d',
    'ProductCode=' + guid('product:' + version),
    '-d',
    'Work=' + workspace,
    '-d',
    'Input=' + input,
    '-o',
    tmp,
    '-intermediateFolder',
    path.join(workspace, 'obj'),
    'installer/setup.wxs',
    files,
  ],
  {
    ...options,
    env: { ...process.env, TEMP: workspace, TMP: workspace, DOTNET_CLI_TELEMETRY_OPTOUT: '1' },
  },
)
const digest = async (file) => {
  const hash = createHash('sha256')
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}
const expected = await digest(tmp)
fs.copyFileSync(tmp, destination)
assert.equal(await digest(destination), expected)
fs.writeFileSync(destination + '.sha256', expected + '  ' + name + '\r\n')
console.log('Built', destination, fs.statSync(destination).size, 'bytes')
console.log('SHA-256', expected)
