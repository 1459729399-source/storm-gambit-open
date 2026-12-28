import path from 'node:path'
import { createRequire } from 'node:module'
export const meta = createRequire(import.meta.url)('../package.json')
export const destination = path.resolve(
  process.env.LOCALAPPDATA || '.cache',
  'StormGambitOpen',
  meta.version,
  'StormGambitOpen-win32-x64',
)
export const executable = path.join(destination, '暴雨弈局开源版.exe')
