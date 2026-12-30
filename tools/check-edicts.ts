import fs from 'node:fs'
import assert from 'node:assert/strict'
import { playRun } from '../tests/play-run'
import { difficulties, type Difficulty } from '../src/engine/difficulty'
import { edicts } from '../src/engine/model'

const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version
const folder = process.env.STORM_EVIDENCE || 'artifacts/' + version
const firstSeed = 7200
const count = Number(process.argv[2] || 300)
if (!Number.isInteger(count) || count < 1 || count > 5000) throw Error('Expected 1–5000 seeds')
const profiles = []
for (const [index, [edict]] of edicts.entries()) {
  for (const [difficulty, { name }] of difficulties.entries()) {
    let wins = 0,
      perfect = 0,
      battles = 0,
      forcedRetries = 0,
      choices = 0
    for (let n = 0; n < count; n++) {
      const game = playRun(firstSeed + n, undefined, difficulty as Difficulty, index)
      assert.ok(game.phase === 'won' || game.phase === 'lost')
      if (game.phase === 'won') {
        wins++
        if (game.wins === 25 && game.history.length === 25) perfect++
      }
      battles += game.history.length
      choices += game.flags.discoveries || 0
      forcedRetries += game.history.filter((r, i, all) => i > 0 && r.stage === all[i - 1].stage).length
    }
    const row = { edict, index, name, difficulty, wins, perfect, battles, forcedRetries, choices }
    profiles.push(row)
    console.log(edict, name, wins, '/', count, perfect, 'perfect', forcedRetries, 'retries')
  }
}
fs.mkdirSync(folder, { recursive: true })
fs.writeFileSync(folder + '/edicts.json', JSON.stringify({ firstSeed, count, profiles }, null, 2) + '\n')
