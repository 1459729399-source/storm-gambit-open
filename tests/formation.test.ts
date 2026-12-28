import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeSave } from '../src/engine/archive'
import { start } from '../src/engine/battle'
import { front, heroes, rear, units } from '../src/engine/model'
import { deployBench, move, newGame, recruit, transferGear, synergy, totalHp } from '../src/engine/town'

test('新弈局随机赠送三名不同一费角色，备战席以外为空，首店和存档可复现', () => {
  const trios = new Set<string>()
  const shops = new Set<string>()
  const starters = new Set<number>()
  for (let seed = 1; seed <= 300; seed++) {
    const s = newGame(seed)
    assert.equal(front(s).length, 0)
    assert.equal(rear(s).length, 0)
    const trio = units(s, 11, 20)
    assert.equal(trio.length, 3)
    assert.deepEqual(s.slots.slice(11, 14), trio)
    assert.equal(new Set(trio.map((u) => u.id)).size, 3)
    assert.ok(trio.every((u) => heroes[u.id].cost === 1 && u.stars === 1))
    assert.equal(s.gold, 10)
    assert.equal(s.shop.length, 5)
    assert.ok(s.shop.every((id) => [1, 2].includes(heroes[id].cost)))
    assert.deepEqual(s, newGame(seed))
    assert.deepEqual(decodeSave(JSON.stringify(s)), s)
    trios.add(
      trio
        .map((u) => u.id)
        .sort()
        .join(','),
    )
    shops.add(s.shop.join(','))
    trio.forEach((u) => starters.add(u.id))
    start(s)
    assert.equal(s.phase, 'prep')
    assert.equal(s.b, undefined)
  }
  assert.equal(starters.size, 10)
  assert.ok(trios.size > 70)
  assert.ok(shops.size > 250)
})

test('一键上阵按备战顺序填补前线，尊重已布置的幕后与人口上限，不直接开战', () => {
  const s = newGame(81)
  const ids = units(s, 11, 20).map((u) => u.uid)
  move(s, 12, 5)
  recruit(s, 3047)
  const fromBench = units(s, 11, 20).map((u) => u.uid)
  deployBench(s)
  assert.equal(s.phase, 'prep')
  assert.deepEqual(
    rear(s).map((u) => u.uid),
    [ids[1]],
  )
  assert.deepEqual(
    front(s).map((u) => u.uid),
    fromBench.slice(0, 2),
  )
  assert.deepEqual(
    units(s, 11, 20).map((u) => u.uid),
    fromBench.slice(2),
  )
  const layout = structuredClone(s.slots)
  deployBench(s)
  assert.deepEqual(s.slots, layout)
  start(s)
  assert.equal(s.phase, 'fight')
  deployBench(s)
  assert.deepEqual(s.slots, layout)
})

test('直接移交心相只改变装备，前线、幕后、备战席均可互转，生命与纹章跟随实际持有人', () => {
  const s = newGame(204)
  move(s, 11, 0)
  move(s, 12, 6)
  const [a, b, c] = units(s, 0, 20)
  const layout = s.slots.map((u) => u?.uid)
  const bag = s.bag.slice()
  const hp = totalHp(s)
  a.equip = ['A', '+GG', 'AH']
  const equipped = totalHp(s)
  assert.ok(equipped > hp)
  transferGear(s, a.uid, 1, b.uid)
  assert.deepEqual(a.equip, ['A', 'AH'])
  assert.deepEqual(b.equip, ['+GG'])
  assert.ok(totalHp(s) < equipped && totalHp(s) > hp)
  transferGear(s, b.uid, 0, c.uid)
  assert.equal(totalHp(s), hp)
  const before = synergy(s)
  transferGear(s, a.uid, 1, c.uid)
  assert.deepEqual(c.equip, ['+GG', 'AH'])
  transferGear(s, c.uid, 1, a.uid)
  assert.deepEqual(synergy(s), before)
  assert.deepEqual(
    s.slots.map((u) => u?.uid),
    layout,
  )
  assert.deepEqual(s.bag, bag)
  assert.deepEqual(decodeSave(JSON.stringify(s))?.slots, s.slots)
})

test('装备满时拖到角色会拒绝，明确选中对方某件才互换。无效目标、自己、战斗中都不改装备', () => {
  const s = newGame(888)
  deployBench(s)
  const [a, b] = front(s)
  a.equip = ['DD', 'CC', 'AA']
  b.equip = ['A', '+EE', 'FH']
  const before = structuredClone(s.slots)
  transferGear(s, a.uid, 1, b.uid)
  assert.match(s.message, /已满/)
  for (const args of [
    [a.uid, 1, a.uid, 2],
    [a.uid, 1, 900, 0],
    [a.uid, 3, b.uid, 0],
    [a.uid, 1, b.uid, 9],
    [a.uid, -1, b.uid, 1],
  ] as const) {
    transferGear(s, args[0], args[1], args[2], args[3])
  }
  assert.deepEqual(s.slots, before)
  transferGear(s, a.uid, 1, b.uid, 1)
  assert.deepEqual(a.equip, ['DD', '+EE', 'AA'])
  assert.deepEqual(b.equip, ['A', 'CC', 'FH'])
  const after = structuredClone(s.slots)
  start(s)
  transferGear(s, a.uid, 0, b.uid, 2)
  assert.deepEqual(s.slots, after)
})
