import { knownBoard } from './boards'
import { deployedGame } from './boards'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { front, type Game } from '../src/engine/model'
import { newGame, buy, defeatLoss, settle, advance, recruit, draft } from '../src/engine/town'
import { Combat, start, meterMax, ritualNeedsTarget } from '../src/engine/battle'
import { loadRun, saveKey, writeRun } from '../src/engine/archive'
import { manualKey, manualSlots, savePoint, readPoint } from '../src/engine/saves'

function fixture() {
  const s = knownBoard(4471)
  s.wave = 2
  s.slots[1]!.stars = 2
  start(s)
  for (const e of s.b!.enemies) e.max = e.hp = 8000
  s.b!.meter[2] = 135
  return s
}
function shelf() {
  const records = new Map<string, string>()
  return {
    records,
    getItem: (k: string) => records.get(k) ?? null,
    setItem: (k: string, v: string) => {
      records.set(k, v)
    },
  }
}
const snap = (g: Game) => JSON.parse(JSON.stringify(g))

test('Manual selection is required for directed attacks and control, never for team-only support', () => {
  const u = fixture().slots[1]!
  for (const id of [3006, 3004, 3020, 3026, 3047, 3062, 3097, 3109, 3113])
    assert.ok(ritualNeedsTarget({ ...u, id }), String(id))
  for (const id of [3023, 3024, 3037, 3052, 3063, 3087, 3125])
    assert.ok(!ritualNeedsTarget({ ...u, id }), String(id))
})
test('The scout can shoot the second enemy, even after her normal attacks gain piercing', () => {
  for (const upgraded of [false, true]) {
    const g = fixture(),
      b = g.b!
    if (upgraded) {
      g.buffs.push(17)
      g.slots[1]!.stars = 3
    }
    const before = b.enemies.map((e) => e.hp)
    const ap = b.ap
    new Combat(g).ritual(2, 1)
    assert.equal(b.target, 1)
    assert.equal(b.enemies[0].hp, before[0])
    assert.ok(b.enemies[1].hp < before[1])
    assert.equal(b.meter[2], 35)
    assert.equal(b.ap, ap)
    assert.equal(b.fx.clip, 'unique')
  }
})
test('An invalid, defeated or unaffordable target consumes no passion, action, or RNG', () => {
  const g = fixture(),
    b = g.b!,
    c = new Combat(g)
  b.enemies[1].hp = 0
  const before = structuredClone(g)
  for (const invalid of [-1, 1, 0.1, 5, NaN, Infinity]) c.ritual(2, invalid)
  c.ritual(0, 0)
  c.ritual(1, 0)
  assert.deepEqual(g, before)
  delete b.meter[2]
  const empty = structuredClone(g)
  c.ritual(2, 0)
  assert.deepEqual(g, empty)
})
test('One gauge caps at 100, additional passion requires an unlock, a full second gauge fuels overdrive', () => {
  const g = fixture(),
    b = g.b!,
    c = new Combat(g)
  const [a, eagle] = front(g)
  assert.equal(meterMax(g, a), 100)
  assert.equal(meterMax(g, eagle), 200)
  c.energy(a, 900)
  c.energy(eagle, 900)
  assert.equal(b.meter[a.uid], 100)
  assert.equal(b.meter[eagle.uid], 200)
  c.ritual(eagle.uid, 0)
  assert.equal(b.fx.name, '超限狂想')
  assert.equal(b.meter[eagle.uid], 0)
  a.equip.push('CD')
  assert.equal(meterMax(g, a), 200)
  a.equip = []
  g.buffs.push(12)
  assert.equal(meterMax(g, a), 200)
})
test('Displayed sanity forecast agrees with settlement, across every chapter and loss reduction', () => {
  for (const [i, loss] of [6, 9, 12, 16, 20].entries())
    for (const discount of [false, true]) {
      const s = deployedGame(47)
      s.wave = i * 5 + 3
      if (discount) s.buffs.push(15)
      start(s)
      for (const e of s.b!.enemies.slice(1)) e.hp = 0
      const hp = s.sanity
      const expected = defeatLoss(s, 1)
      assert.equal(expected, Math.ceil((loss + 3) / (discount ? 2 : 1)))
      settle(s, false)
      assert.equal(s.sanity, hp - expected)
    }
})
test('A lock carries the last visible offers including sold slots for one wave only', () => {
  const s = knownBoard(78)
  s.locked = true
  buy(s, 0)
  const shown = s.shop.slice()
  start(s)
  settle(s, true)
  advance(s)
  assert.deepEqual(s.shop, shown)
  assert.equal(s.shop[0], 0)
  assert.equal(s.locked, false)
  start(s)
  settle(s, true)
  advance(s)
  assert.ok(s.shop.every(Boolean))
})
test('Three manual slots retain an exact snapshot independent of future play and automatic recovery', () => {
  const store = shelf(),
    first = knownBoard(784),
    battle = fixture(),
    draftGame = newGame(92)
  draftGame.wave = 4
  assert.ok(draft(draftGame))
  first.locked = true
  recruit(first, 3006)
  recruit(first, 3006)
  assert.equal(first.discoveries!.length, 1)
  writeRun(first, store)
  const games = [first, battle, draftGame]
  for (const i of manualSlots) {
    const game = games[i - 1]
    assert.equal(readPoint(i, store).status, 'empty')
    savePoint(i, game, false, store, 1000 + i)
  }
  const saved = games.map(snap)
  new Combat(battle).ritual(2, 1)
  writeRun(battle, store)
  for (const i of manualSlots) {
    const point = readPoint(i, store)
    assert.equal(point.status, 'ready')
    assert.equal(point.at, 1000 + i)
    assert.deepEqual(point.game, saved[i - 1])
    point.game.gold = 9999
    assert.notDeepEqual(point, readPoint(i, store))
  }
  assert.equal(loadRun(() => store).game?.b?.meter[2], 35)
  assert.throws(() => savePoint(1, battle, false, store))
  settle(battle, true)
  savePoint(1, battle, true, store, 5000)
  assert.deepEqual(readPoint(1, store), { status: 'ready', game: snap(battle), at: 5000 })
  assert.notEqual(store.getItem(saveKey), store.getItem(manualKey(1)))
})
test('Corrupt or unavailable storage is isolated. A failed overwrite cannot erase a prior save', () => {
  const store = shelf(),
    g = fixture()
  delete g.difficulty
  savePoint(1, g, false, store, 1234)
  const point = readPoint(1, store)
  assert.equal(point.status, 'ready')
  store.setItem(manualKey(2), 'not-json')
  assert.equal(readPoint(2, store).status, 'damaged')
  store.setItem(manualKey(2), JSON.stringify({ schema: 1, at: 42, game: {} }))
  assert.equal(readPoint(2, store).status, 'damaged')
  assert.equal(readPoint(3, store).status, 'empty')
  const failed = () => {
    throw Error('quota')
  }
  assert.equal(readPoint(1, { ...store, getItem: failed }).status, 'unavailable')
  assert.throws(() => savePoint(1, g, true, { ...store, setItem: failed }))
  assert.throws(() => savePoint(1, { ...g, slots: [] }, true, store))
  assert.throws(() => savePoint(1, g, true, store, 0))
  g.b!.meter[2] = 201
  assert.throws(() => savePoint(1, g, true, store))
  for (const bad of [-1, 0, 1.2, 4, NaN]) assert.throws(() => manualKey(bad))
  assert.deepEqual(readPoint(1, store), point)
})
