import assert from 'node:assert/strict'
import { playRun } from './play-run.ts'
import { Combat } from '../src/engine/battle.ts'
// A real winning campaign directly before and after confirming the last prize.
export function finishFixture(seed, rank) {
  const id = rank - 1
  let reward
  const won = playRun(
    seed,
    (state) => {
      if (state.wave !== 25) return
      while (state.phase === 'fight') new Combat(state).auto()
      if (state.reward?.win) reward = structuredClone(state)
    },
    id,
  )
  assert.equal(won.phase, 'won', 'seed ' + seed + ' rank ' + rank)
  assert.ok(reward)

  return { reward, won }
}
