import test from 'node:test'
import assert from 'node:assert/strict'
import { newGame, deployBench, advance, choose, reroll, draft, settle, discover } from '../src/engine/town'
import { start } from '../src/engine/battle'
import { decodeSave } from '../src/engine/archive'
import { draftWaves } from '../src/engine/campaign'

test('1-4、3-2、4-2 进入备战时先发三选一，重随读档不变，选定后可先布阵再开战', () => {
  for (const wave of draftWaves) {
    const s = newGame(350 + wave)
    deployBench(s)
    s.wave = wave - 1
    start(s)
    settle(s, true)
    advance(s)
    assert.equal(s.phase, 'draft')
    assert.equal(s.wave, wave)
    assert.equal(s.b, undefined)
    assert.equal(s.choices.length, 3)
    const first = s.choices[0]
    reroll(s, 0)
    assert.notEqual(s.choices[0], first)
    const restored = decodeSave(JSON.stringify(s))!
    assert.deepEqual(restored.choices, s.choices)
    const card = restored.choices[0]
    reroll(restored, 0)
    assert.equal(restored.choices[0], card)
    choose(restored, 0)
    assert.equal(restored.phase, 'prep')
    assert.deepEqual(restored.buffs, [card])
    assert.equal(draft(restored), false)
    while (restored.discoveries?.length) discover(restored, restored.discoveries[0].serial, 0)
    start(restored)
    assert.equal(restored.phase, 'fight')
  }
})
