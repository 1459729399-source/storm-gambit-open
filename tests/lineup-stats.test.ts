import assert from 'node:assert/strict'
import test from 'node:test'
import { lineupStats } from '../tools/lineup-stats'
function fight(wave: number, overrides: Record<string, unknown> = {}) {
  return {
    wave,
    win: true,
    actions: 0,
    attacks: 0,
    two: 7,
    three: 1,
    legend: 0,
    party: Array(8),
    ...overrides,
  }
}
test('阵容统计 · 只看满足条件的后十波，一局只计一次，防御中断连续压制', () => {
  const result = lineupStats([
    {
      battles: [
        fight(15),
        fight(16),
        fight(17),
        fight(18, { actions: 1 }),
        fight(19),
        fight(20, { two: 6 }),
        fight(21),
        fight(26),
      ],
    },
  ])
  assert.deepEqual(result.eight, { games: 1, fights: 5, wins: 5, idle: 4, noAttack: 5, streak: 2, first: 16 })
  assert.deepEqual(result.complete, result.eight)
  assert.equal(result.three.fights, 6)
  assert.equal(result.three.streak, 3)
  assert.equal(result.legend.games, 0)
  assert.equal(result.legend.first, null)
})
test('阵容统计 · 首领重试和不同开局都要断开，落败的队伍保留达成记录', () => {
  const result = lineupStats([
    {
      battles: [
        fight(19, { legend: 1 }),
        fight(20, { legend: 1, win: false }),
        fight(20, { legend: 1 }),
        fight(21, { legend: 1 }),
      ],
    },
    { battles: [fight(22, { legend: 1 }), fight(23, { legend: 1, attacks: 2, actions: 2 })] },
    { battles: [fight(25, { legend: 1, win: false })] },
  ])
  assert.deepEqual(result.legend, {
    games: 3,
    fights: 7,
    wins: 5,
    idle: 4,
    noAttack: 4,
    streak: 2,
    first: 19,
  })
})
