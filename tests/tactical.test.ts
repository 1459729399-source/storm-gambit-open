import assert from 'node:assert/strict'
import test from 'node:test'
import { Combat, start } from '../src/engine/battle'
import { intent } from '../src/engine/encounter'
import { newGame } from '../src/engine/town'
import { counters, tactical } from '../tools/tactical'

function setup(wave: number) {
  const game = newGame(7441)
  game.slots.fill(null)
  game.level = 10
  game.wave = wave
  game.flags['draft' + wave] = 1
  ;[3023, 3006].forEach((id, i) => (game.slots[i] = { uid: game.next++, id, stars: 2, equip: [] }))
  start(game)
  const combat = new Combat(game)
  combat.b.silver = 0
  for (const u of combat.f) combat.b.meter[u.uid] = 0
  return combat
}

test('手动模拟 · 只用可见的对子和激情判断是否花算力移牌', () => {
  const c = setup(24)
  const {
    b,
    f: [a, d],
  } = c
  const record = counters()
  b.hand = [c.card(a.uid, 1), c.card(d.uid, 0), c.card(a.uid, 1)]
  b.ap = 2
  b.meter[a.uid] = 80
  tactical(c, record)
  assert.equal(record.slides, 1)
  assert.equal(b.hand.length, 2)
  assert.equal(b.hand[0].rank, 2)
  assert.equal(b.ap, 1)
  assert.ok(b.meter[a.uid] >= 100)
})

test('手动模拟 · 选择可击倒的护卫，不预读随机数、抽牌堆或试放技能', () => {
  const c = setup(10)
  const {
    s,
    b,
    f: [a],
  } = c
  const record = counters()
  b.hand = [c.card(a.uid, 0)]
  b.enemies[1].hp = 1
  b.enemies[1].shield = 0
  b.enemies[1].intent = 0
  b.target = 0
  const hidden = () => {
    throw Error('试图预读隐藏信息')
  }
  Object.defineProperty(s, 'seed', { get: hidden })
  Object.defineProperty(b, 'deck', { get: hidden })
  let played = 0
  c.play = (index: number) => {
    played++
    assert.equal(index, 0)
  }
  tactical(c, record)
  assert.equal(b.target, 1)
  assert.equal(record.aims, 1)
  assert.equal(played, 1)
})

test('手动模拟 · 终章先留银钥，阶段切换后才用于中断暴雨', () => {
  const c = setup(25)
  const {
    s,
    b,
    f: [a],
  } = c
  const record = counters()
  const boss = b.enemies[0]
  b.hand = [c.card(a.uid, 0)]
  b.silver = 100
  b.hp = b.max
  b.shield = b.max
  b.ap = 3
  tactical(c, record)
  assert.equal(record.commands, 0)
  assert.equal(record.plays, 1)
  boss.hp = Math.round(0.68 * boss.max)
  c.check()
  assert.equal(intent(s, boss).label, '暴雨')
  b.meter[a.uid] = 0
  tactical(c, record)
  assert.equal(record.commands, 1)
  assert.equal(record.interrupts, 1)
  assert.equal(b.silver, 0)
  assert.equal(intent(s, boss).label, '中断')
})
