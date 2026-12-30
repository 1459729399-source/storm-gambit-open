import test from 'node:test'
import assert from 'node:assert/strict'
import { Combat, start } from '../src/engine/battle'
import { newGame } from '../src/engine/town'
import { decodeSave } from '../src/engine/archive'

function setup(rear = false) {
  const s = newGame(24393)
  s.wave = 24
  s.level = 6
  s.slots.fill(null)
  const unit = (id: number) => ({ uid: s.next++, id, stars: 2, equip: [] })
  s.slots[0] = unit(rear ? 3023 : 3080)
  if (rear) s.slots[5] = unit(3080)
  start(s)
  return new Combat(s)
}

test('前线共情 · 只计共鸣实际吸收的伤害，满池留到仪式释放', () => {
  const c = setup()
  const { b, s } = c
  b.shield = 0
  c.hurt(100, b.enemies[0])
  assert.equal(b.stats.empathy || 0, 0)
  c.cast(c.f[0], 0, 1)
  b.shield = 30
  c.hurt(130, b.enemies[0])
  assert.equal(b.stats.empathy, 40)
  const pool = Math.round(b.max * 0.25)
  const untouched = b.enemies.map((e) => e.hp)
  c.hurt(Math.ceil(0.7 * b.max), b.enemies[0])
  assert.equal(b.stats.empathy, pool)
  assert.deepEqual(
    b.enemies.map((e) => e.hp),
    untouched,
  )
  const replay = decodeSave(JSON.stringify(s))
  assert.ok(replay)
  const resumed = new Combat(replay)
  assert.equal(resumed.b.stats.empathy, pool)
  resumed.cast(resumed.f[0], 2, 1)
  assert.equal(resumed.b.stats.empathy, 0)
  assert.ok(resumed.b.enemies[0].hp < untouched[0])
})

test('共情仪式 · 普通与超限治疗各结算一次，复唱按实际倍率折算', () => {
  for (const over of [false, true])
    for (const factor of [1, 0.65]) {
      const c = setup()
      c.b.hp = 1
      c.cast(c.f[0], 2, 1, over, factor)
      assert.equal(c.b.hp, 1 + Math.round(c.b.max * (over ? 0.4 : 0.2) * factor))
    }
})

test('幕后共情 · 自动分摊，满池只反击伤害来源且不放大溢出部分', () => {
  const c = setup(true)
  const { b, back } = c
  assert.ok(b.enemies.length > 1)
  b.shield = 0
  const target = b.enemies[1]
  const initial = b.enemies.map((e) => e.hp)
  c.hurt(100, target)
  assert.equal(b.stats.empathy, 20)
  assert.equal(b.assists?.[back[0].uid]?.prevented, 20)
  const cap = Math.round(0.25 * b.max)
  b.stats.empathy = cap - 1
  c.hurt(100, target)
  assert.equal(b.stats.empathy, 0)
  assert.equal(target.hp, Math.max(0, initial[1] - cap))
  assert.equal(b.enemies[0].hp, initial[0])
})
