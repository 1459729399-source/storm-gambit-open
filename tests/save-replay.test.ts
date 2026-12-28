import { test } from 'node:test'
import assert from 'node:assert/strict'
import { playRun } from './play-run'
import { type Game } from '../src/engine/model'
import { Combat } from '../src/engine/battle'
import { advance } from '../src/engine/town'
import { savePoint, readPoint } from '../src/engine/saves'

// Save after every cast and every turn. Execute the rest of each battle from
// the decoded point to catch missing RNG state, cooldowns and duplicate rewards.
for (const { seed, difficulty } of [
  { seed: 1, difficulty: 0 },
  { seed: 80, difficulty: 5 },
  { seed: 5, difficulty: 19 },
  { seed: 7236, difficulty: 10 },
  { seed: 7288, difficulty: 15 },
] as const) {
  test('Read every action from rotating slots · tier ' + (difficulty + 1) + ' · seed ' + seed, (t) => {
    const data = new Map<string, string>()
    const shelf = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, raw: string) => {
        data.set(key, raw)
      },
    }
    let saves = 0
    const checkpoint = (g: Game): Game => {
      const slot = 1 + (saves++ % 3)
      savePoint(slot, g, true, shelf)
      const point = readPoint(slot, shelf)
      assert.equal(point.status, 'ready', 'stage ' + g.wave + ' / ' + g.phase + ' / turn ' + g.b?.turn)
      assert.equal(JSON.stringify(point.game), JSON.stringify(g))
      return point.game
    }
    const trace: Game['history'] = []
    const baseline = playRun(
      seed,
      (g) => {
        let replay = checkpoint(g)
        let actions = 0
        while (replay.phase === 'fight' && ++actions <= 350) {
          new Combat(replay).auto()
          replay = checkpoint(replay)
        }
        assert.equal(replay.phase, 'reward')
        trace.push(replay.history.at(-1)!)
        const unlocked = checkpoint(replay)
        advance(replay)
        advance(unlocked)
        assert.equal(JSON.stringify(replay), JSON.stringify(unlocked))
        checkpoint(unlocked)
      },
      difficulty,
    )
    assert.equal(JSON.stringify(trace), JSON.stringify(baseline.history))
    checkpoint(baseline)
    if (baseline.phase === 'won') {
      const continued = checkpoint(baseline)
      advance(continued)
      assert.equal(checkpoint(continued).wave, 26)
    }
    t.diagnostic(saves + ' checkpoints / ' + trace.length + ' battles / ' + baseline.phase)
  })
}
