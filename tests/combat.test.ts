import { knownBoard } from './boards'
import test from 'node:test'
import assert from 'node:assert/strict'
import { front, roster } from '../src/engine/model'
import { newGame, move, combine, buy, choose, equip, sell, synergy } from '../src/engine/town'
import { start, Combat } from '../src/engine/battle'
import { gear, augments } from '../src/data/rules'
import { spells } from '../src/data/spells'
import { playRun } from './play-run'
test('全量棋子与配方', () => {
  assert.equal(roster.length, 60)
  assert.equal(Object.keys(gear).filter((k) => /^[A-H]{2}$/.test(k)).length, 36)
  assert.equal(augments.length - 1, 32)
  for (const h of roster) assert.equal(spells[h.id].length, 3)
})
test('拖拽交换、三合一保留装备、出售回收', () => {
  const s = knownBoard(42)
  const id = s.slots[0]!.uid
  equip(s, 0, id)
  buy(s, 0)
  s.shop[0] = 3023
  buy(s, 0)
  assert.equal(s.slots[0]?.stars, 2)
  assert.equal(s.slots[0]?.equip[0], 'A')
  move(s, 0, 5)
  assert.equal(s.slots[5]?.uid, id)
  sell(s, 5)
  assert.deepEqual(s.bag, ['C', 'A'])
  assert.equal(s.gold, 11)
  combine(s, 0, 1)
  assert.deepEqual(s.bag, ['AC'])
})
test('手牌相邻合成返还银钥，合成的牌打出后还原两张基础牌', () => {
  const s = knownBoard(42)
  start(s)
  const b = s.b!,
    c = new Combat(s),
    u = front(s)[0]
  b.deck = []
  b.silver = 0
  b.meter[u.uid] = 0
  b.hand = [c.card(u.uid, 0), c.card(u.uid, 1), c.card(u.uid, 0)]
  c.move(2, 1)
  assert.equal(b.ap, 2)
  assert.equal(b.hand[0].rank, 2)
  assert.equal(b.silver, 30)
  c.play(0)
  assert.equal(b.discard.length, 2)
  assert.equal(b.meter[u.uid], 50)
})
test('后排提供生命与羁绊但不入牌库，限制界域数', () => {
  const s = knownBoard(42)
  move(s, 2, 5)
  start(s)
  const b = s.b!
  assert.equal(b.max, 1510)
  assert.ok([...b.hand, ...b.deck].every((c) => c.uid !== s.slots[5]?.uid))
  assert.equal(synergy(s).守护, 1)
})
test('全部角色、超限、装备和后台在战斗中可结算', () => {
  for (const [i, h] of roster.entries()) {
    const s = newGame(i + 1)
    s.wave = 24
    s.level = 10
    s.buffs = [11, 12, 22, 25]
    for (let j = 0; j < 10; j++)
      s.slots[j] = {
        uid: s.next++,
        id: roster[(i + j) % roster.length].id,
        stars: j === 0 ? 3 : 2,
        equip: j === 0 ? [Object.keys(gear)[i]] : [],
      }
    start(s)
    const b = s.b!,
      c = new Combat(s)
    for (const u of front(s)) {
      for (const slot of [0, 1]) c.cast(u, slot, 3)
      c.energy(u, 200)
      c.ritual(u.uid)
    }
    for (let k = 0; k < 400 && s.phase === 'fight'; k++) c.auto()
    assert.equal(s.phase, 'reward', h.name)
    assert.ok(Number.isFinite(b.hp) && b.enemies.every((e) => Number.isFinite(e.hp)))
    assert.ok(Object.keys(b.domains).length <= 2)
  }
})
test('所有名人卡三选一', () => {
  for (let i = 1; i <= 32; i++) {
    const s = newGame(i)
    s.phase = 'draft'
    s.choices = [i]
    choose(s, 0)
    assert.equal(s.phase, 'prep')
    assert.ok(s.buffs.includes(i))
  }
})
test('跨 25 波模拟、托管、结算、回到备战与终局', () => {
  const runs = Array.from({ length: 10 }, (_, i) => playRun(80 + i))
  console.log(runs.map((s) => [s.phase, s.wins, s.sanity, s.wave, s.history.reduce((n, x) => n + x.turn, 0)]))
  assert.ok(runs.every((s) => ['lost', 'won'].includes(s.phase)))
  assert.ok(runs.some((s) => s.phase === 'won'))
})
