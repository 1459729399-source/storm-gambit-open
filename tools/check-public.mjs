import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, lstatSync } from 'node:fs'
import { posix } from 'node:path'
import assert from 'node:assert/strict'

// The staged form inspects exactly what a new commit would publish. In a source
// ZIP there is no Git metadata, so check the unarchived working tree instead.
const usingGit = existsSync('.git')
const staged = process.argv.includes('--staged')
const git = (...args) => execFileSync('git', args, { maxBuffer: 16 * 1024 * 1024 })
const ignored = /^(node_modules|\.cache|\.git|artifacts|release|dist|coverage)\//
const files = usingGit
  ? git('ls-files', '--cached', ...(staged ? [] : ['--others', '--exclude-standard']), '-z')
      .toString()
      .split('\0')
      .filter(Boolean)
  : readdirSync('.')
      .filter((f) => !ignored.test(f + '/'))
      .flatMap((f) =>
        lstatSync(f).isDirectory()
          ? readdirSync(f, { recursive: true })
              .map((name) => f + '/' + name.replaceAll('\\', '/'))
              .filter((p) => !lstatSync(p).isDirectory())
          : [f],
      )
const get = (f) => (staged ? git('show', ':' + f) : readFileSync(f))
const allowed =
  /^(?:\.gitignore|\.gitattributes|LICENSE|[A-Z-]+\.md|index\.html|package(?:-lock)?\.json|tsconfig\.json|vite\.config\.ts|public\/seal\.svg|docs\/[\w.-]+\.md|(?:src|tools|tests|desktop|installer)\/[\w./-]+\.(?:[cm]?js|tsx?|css|json|ps1|wxs|wxl))$/
const names = new Set(files)
for (const required of ['LICENSE', 'NOTICE.md', 'README.md', 'public/seal.svg', 'src/data/voices.json'])
  assert.ok(names.has(required), required)
if (usingGit) {
  const modes = git('ls-files', '--stage', '-z').toString().split('\0').filter(Boolean)
  assert.ok(
    modes.every((item) => /^100(644|755) /.test(item)),
    'Unexpected symlink or submodule',
  )
}
for (const file of names) {
  assert.match(file, allowed, 'Review unsupported path: ' + file)
  if (!staged) assert.ok(lstatSync(file).isFile(), 'Expected a regular file: ' + file)
  const raw = get(file)
  assert.ok(raw.length < 1024 * 1024 && !raw.includes(0), 'Unexpected large or binary file: ' + file)
  const source = new TextDecoder('utf-8', { fatal: true }).decode(raw)
  assert.doesNotMatch(
    source,
    /[A-Z]:[\\/]Users[\\/]|\/Users\/[^/\s]+\/|[A-Z]:[\\/]AI WORK[\\/]|-----BEGIN [\w ]*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{25,}|https?:\/\/[^/\s]+:[^/\s]+@|[a-z0-9+/]{700,}={0,2}/i,
    'Review private or embedded data: ' + file,
  )
  if (file.endsWith('.md'))
    for (const match of source.matchAll(/\]\(([^)\s]+)\)/g)) {
      const link = match[1].split('#')[0]
      if (link && !/^https:\/\//.test(link)) {
        const target = posix.join(posix.dirname(file), link)
        assert.ok(
          names.has(target) || files.some((f) => f.startsWith(target + '/')),
          file + ' links to missing ' + target,
        )
      }
    }
}
assert.deepEqual(
  JSON.parse(get('src/data/voices.json').toString()),
  {},
  'Local voice metadata should stay local',
)
assert.equal(JSON.parse(get('package.json').toString()).license, 'GPL-3.0-or-later')
assert.match(get('LICENSE').toString(), /END OF TERMS AND CONDITIONS/)
const dependencies = JSON.parse(get('package-lock.json').toString()).packages
for (const [name, pkg] of Object.entries(dependencies)) {
  if (pkg.resolved) assert.equal(new URL(pkg.resolved).origin, 'https://registry.npmjs.org', name)
}
console.log('Public source checks passed for', names.size, 'files.')
