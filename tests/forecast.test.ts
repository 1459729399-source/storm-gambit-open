import { deployedGame } from './boards'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { start, Combat } from '../src/engine/battle'
import { forecast, cardDrop, applyDrop } from '../src/engine/forecast'
import { roster } from '../src/engine/model'
import { rehearsal, perform } from '../src/stage/rehearsal'

test('A cancelled drag or drop on the controls cannot spend AP', () => {
  assert.equal(cardDrop(1, 'play', 610), undefined)
  assert.equal(cardDrop(1, 'card:1', 690), undefined)
  assert.equal(cardDrop(1, 'play', 12), undefined)
  assert.equal(cardDrop(1, 'enemy:-1', 444), undefined)
  assert.deepEqual(cardDrop(1, 'enemy:0', 390), { kind: 'play', target: 0 })
  assert.deepEqual(cardDrop(1, 'play', 487), { kind: 'play' })
  assert.deepEqual(cardDrop(1, 'card:0', 730), { kind: 'move', to: 0 })
  const s = deployedGame(30)
  start(s)
  s.b!.ap = 0
  assert.equal(forecast(s, 0, { kind: 'move', to: 1 })?.valid, false)
  assert.equal(forecast(s, 0, { kind: 'play', target: 0 })?.valid, false)
})
test('A merge preview reads the same chain as the committed move and preserves the PRNG', () => {
  const s = deployedGame(82)
  start(s)
  const c = new Combat(s)
  const uid = c.lead.uid
  c.b.hand = [c.card(uid, 0), c.card(uid, 1), c.card(uid, 0)]
  const before = structuredClone(s)
  const drop = cardDrop(0, 'card:1', 680)!
  const a = forecast(s, 0, drop)
  assert.ok(a?.text.includes('合卡'))
  assert.deepEqual(s, before)
  applyDrop(c, 0, drop)
  assert.equal(c.b.hand.length, 2)
  assert.equal(c.b.hand[1].rank, 2)
  assert.equal(c.b.ap, 2)
})
test('All 120 card previews match the HP change after impact, including target switches', () => {
  for (const h of roster) {
    for (const slot of [0, 1]) {
      const s = rehearsal(h.id, 2)
      const combat = new Combat(s)
      combat.b.hand = [combat.card(combat.lead.uid, slot, 3)]
      const before = structuredClone(s)
      const action = cardDrop(0, 'enemy:1', 450)!
      const view = forecast(s, 0, action)!
      assert.ok(view.valid)
      assert.deepEqual(s, before)
      applyDrop(combat, 0, action)
      for (const [i, e] of combat.b.enemies.entries()) {
        const value = before.b!.enemies[i].hp - e.hp
        if (value > 0)
          assert.ok(view.targets[i].includes('−' + value.toLocaleString('en-US')), h.name + ' ' + slot)
      }
    }
  }
})
test('The seven five-cost realms have distinct fallback colors and respect reduced motion', () => {
  const group = roster.filter((h) => h.cost === 5)
  assert.equal(group.length, 7)
  const realms = new Set<string>()
  for (const h of group) {
    const stage = rehearsal(h.id, 3)
    const realm = perform(stage, 3, 1, false).realm
    assert.ok(realm?.startsWith('radial-gradient('))
    realms.add(realm!)
    assert.equal(perform(stage, 3, 1, true).realm, undefined)
    assert.equal(perform(stage, 0, 1, false).realm, undefined)
  }
  assert.equal(realms.size, 7)
})
