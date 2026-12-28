import test from 'node:test'
import assert from 'node:assert/strict'
import { newDrill, presets, resizeDrill, setDrillHero } from '../src/engine/drill'
import { front, rear, units, capacity, frontMax, roster, heroes } from '../src/engine/model'
import { tiers } from '../src/engine/town'
import { start } from '../src/engine/battle'
test('四套满编阵容可切换 4＋6 或 5＋6，真实前线各带两种技能各四张', () => {
  assert.equal(presets.length, 4)
  for (const [i, preset] of presets.entries()) {
    for (const count of [10, 11] as const) {
      const s = newDrill(i, count)
      assert.equal(capacity(s), count)
      assert.equal(frontMax(s), count - 6)
      assert.equal(front(s).length, count - 6)
      assert.equal(rear(s).length, 6)
      assert.equal(new Set(units(s).map((u) => u.id)).size, count)
      assert.ok(units(s).every((u) => heroes[u.id]))
      assert.equal(tiers(s)[preset.trait], preset.tier)
      start(s)
      assert.equal(s.phase, 'fight')
      const cards = s.b!.deck.concat(s.b!.hand, s.b!.discard)
      assert.equal(
        cards.reduce((n, c) => n + c.base.length, 0),
        8 * (count - 6),
      )
    }
  }
})
test('换人、改星、收放第五人保留站位和装备', () => {
  const s = newDrill(1, 11)
  const u = s.slots[4]!
  u.equip = ['AC', 'G']
  const others = s.slots.slice(0, 4)
  for (const h of roster) {
    setDrillHero(s, 4, h.id, 3)
    assert.equal(s.slots[4]?.id, h.id)
    assert.equal(s.slots[4]?.stars, 3)
    assert.deepEqual(s.slots[4]?.equip, ['AC', 'G'])
  }
  resizeDrill(s, 10)
  assert.equal(s.slots[4], null)
  assert.equal(s.slots[11], u)
  assert.deepEqual(s.slots.slice(0, 4), others)
  resizeDrill(s, 11)
  assert.equal(s.slots[4], u)
  const copy = structuredClone(s)
  start(s)
  const combat = structuredClone(s)
  resizeDrill(s, 10)
  setDrillHero(s, 4, 3023, 1)
  assert.deepEqual(s, combat)
  assert.equal(copy.level, 11)
})
