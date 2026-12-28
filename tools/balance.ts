import fs from 'node:fs'
import { playRun } from '../tests/play-run'
import { activeRoster } from '../src/engine/bans'
import { stages, roster } from '../src/engine/model'
import { difficulties, defaultDifficulty, type Difficulty } from '../src/engine/difficulty'
const count = Number(process.argv[2] || 300)
if (!Number.isInteger(count) || count < 1 || count > 5000) throw new Error('Expected 1–5000 games')
const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version
const folder = 'artifacts/' + version
fs.mkdirSync(folder, { recursive: true })
const start = 7200
const round = (n: number) => Math.round(n * 100) / 100
function simulate(difficulty: Difficulty) {
  const profile = difficulties[difficulty]
  const data = {
    firstSeed: start,
    lastSeed: start + count - 1,
    count,
    difficulty,
    profile,
    wins: 0,
    losses: 0,
    unfinished: 0,
    perfect: 0,
    averageSanity: 0,
    averageDiscoveries: 0,
    averageExcluded: 0,
    maxExcluded: 0,
    clearWithBans: 0,
    battles: 0,
    chapters: stages.map((stage) => ({ stage, count: 0, avgTurns: 0, defeats: 0, bossDefeats: 0 })),
  }
  for (let n = 0; n < count; n++) {
    const game = playRun(start + n, undefined, difficulty)
    const excluded = roster.length - activeRoster(game).length
    data.averageExcluded += excluded
    data.maxExcluded = Math.max(data.maxExcluded, excluded)
    if (game.phase === 'won') {
      if (excluded) data.clearWithBans++
      data.wins++
      data.averageSanity += game.sanity
      if (game.wins === 25 && game.history.length === 25) data.perfect++
    } else if (game.phase === 'lost') data.losses++
    else data.unfinished++
    data.averageDiscoveries += game.flags.discoveries || 0
    data.battles += game.history.length
    for (const b of game.history) {
      const ch = data.chapters[Number(b.stage.split('-')[0]) - 1]
      ch.count++
      ch.avgTurns += b.turn
      if (!b.win) {
        ch.defeats++
        if (b.stage.endsWith('-5')) ch.bossDefeats++
      }
    }
  }
  data.averageExcluded = round(data.averageExcluded / count)
  data.averageSanity = round(data.averageSanity / (data.wins || 1))
  data.averageDiscoveries = round(data.averageDiscoveries / count)
  for (const ch of data.chapters) ch.avgTurns = round(ch.avgTurns / (ch.count || 1))
  if (data.unfinished) process.exitCode = 1
  console.log(
    profile.name,
    data.wins,
    'wins',
    data.losses,
    'losses',
    data.unfinished,
    'unfinished',
    data.perfect,
    'perfect',
    data.battles,
    'battles',
    data.averageDiscoveries,
    'free choices per game',
  )
  return data
}
const table = difficulties.map((_, i) => simulate(i as Difficulty))
const format = (x: unknown) => JSON.stringify(x, null, 2) + '\n'
fs.writeFileSync(folder + '/difficulties.json', format(table))
fs.writeFileSync(folder + '/balance.json', format(table[defaultDifficulty]))
fs.writeFileSync('artifacts/balance.json', format(table[defaultDifficulty]))
