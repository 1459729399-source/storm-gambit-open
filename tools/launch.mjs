import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { executable } from './client.mjs'
if (!existsSync(executable)) throw new Error('请先运行 npm run package')
spawn(executable, [], { stdio: 'ignore', detached: true }).unref()
