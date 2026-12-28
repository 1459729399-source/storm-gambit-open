import fs from 'node:fs'
import { playRun } from '../tests/play-run'
import { stages } from '../src/engine/model'
const count = Number(process.argv[2] || 300)
if (!Number.isInteger(count) || count < 1 || count > 5000) throw new Error('Expected 1–5000 games')
const start = 7200
const avg = (xs: number[]) =>
  xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) * 100) / xs.length) / 100 : 0
const games = Array.from({ length: count }, (_, seed) => playRun(start + seed))
const victors = games.filter((s) => s.phase === 'won')
const battles = games.flatMap((g) => g.history)
const result = {
  firstSeed: start,
  lastSeed: start + count - 1,
  count,
  wins: victors.length,
  losses: games.filter((g) => g.phase === 'lost').length,
  unfinished: games.filter((g) => g.phase !== 'won' && g.phase !== 'lost').length,
  perfect: games.filter((g) => g.wins === 25 && g.history.length === 25).length,
  averageSanity: avg(victors.map((g) => g.sanity)),
  battles: battles.length,
  chapters: stages.map((stage, n) => {
    const waves = battles.filter((e) => e.stage.startsWith(n + 1 + '-'))
    return {
      stage,
      count: waves.length,
      avgTurns: avg(waves.map((e) => e.turn)),
      defeats: waves.filter((e) => !e.win).length,
      bossDefeats: waves.filter((e) => !e.win && e.stage.endsWith('-5')).length,
    }
  }),
}
fs.mkdirSync('artifacts', { recursive: true })
fs.writeFileSync('artifacts/balance.json', JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result))
if (result.unfinished) process.exitCode = 1
