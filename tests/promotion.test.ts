import assert from 'node:assert/strict'
import test from 'node:test'
import { buy, canRecruit, discover, newGame, recruit } from '../src/engine/town'
import { units } from '../src/engine/model'
import { promotionPlan } from '../src/engine/promotion'

function setup(one: number[], two: number[] = [], offers = 1) {
  const s = newGame(123)
  s.level = 11
  s.slots.fill(null)
  s.shop = Array.from({ length: 5 }, (_, i) => (i < offers ? 3023 : 3006))
  for (const [stars, positions] of [one, two].entries())
    for (const i of positions) s.slots[i] = { uid: s.next++, id: 3023, stars: stars + 1, equip: [] }
  return s
}

test('前线、幕后、备战全部 190 种两张分布都能识别，第三张到手时实际碰牌', () => {
  let checked = 0
  for (let a = 0; a < 19; a++)
    for (let b = a + 1; b < 20; b++) {
      const s = setup([a, b])
      const p = promotionPlan(s, 3023)
      assert.deepEqual(p.byStar, [[a, b], [], []])
      assert.equal(p.progress, 2)
      assert.equal(p.needed, 1)
      assert.equal(p.promotions, 1)
      assert.equal(p.possible, true)
      const old = s.slots[a]!.uid
      s.slots[a]!.equip = ['A', 'G']
      s.slots[b]!.equip = ['F', 'C']
      buy(s, 0)
      assert.equal(s.slots[a]!.stars, 2)
      assert.equal(s.slots[a]!.uid, old)
      assert.deepEqual(s.slots[a]!.equip, ['A', 'G', 'F'])
      assert.equal(s.bag.at(-1), 'C')
      assert.equal(s.slots[b], null)
      assert.equal(s.discoveries!.length, 1)
      checked++
    }
  assert.equal(checked, 190)
})
test('1 张已有加本店 2 张，或本店 3 张均可凑齐。已售商品、金币及空位分开判定', () => {
  for (const prior of [[], [0], [7], [19]]) {
    const s = setup(prior, [], 3 - prior.length)
    let p = promotionPlan(s, 3023)
    assert.equal(p.possible, true)
    assert.equal(p.needed, 3 - prior.length)
    assert.equal(p.inShop, p.needed)
    const old = s.gold
    s.gold = p.needed - 1
    p = promotionPlan(s, 3023)
    assert.equal(p.missingGold, 1)
    assert.equal(p.possible, false)
    s.gold = old
    for (let i = 0; i < 3 - prior.length; i++) {
      const step = promotionPlan(s, 3023)
      assert.equal(step.progress, prior.length + i)
      assert.equal(step.inShop, step.needed)
      buy(s, i)
    }
    assert.equal(s.discoveries!.length, 1)
    assert.equal(promotionPlan(s, 3023).inShop, 0)
  }
  const s = setup([0], [], 2)
  for (let i = 11; i < 20; i++) s.slots[i] = { uid: s.next++, id: 3006, stars: 1, equip: [] }
  const p = promotionPlan(s, 3023)
  assert.equal(p.missingSlots, 1)
  assert.equal(p.possible, false)
  assert.equal(canRecruit(s, 3023), false)
  s.slots[10] = { uid: s.next++, id: 3023, stars: 1, equip: [] }
  assert.equal(promotionPlan(s, 3023).possible, true)
  assert.equal(canRecruit(s, 3023), true)
  buy(s, 0)
  assert.equal(s.slots.length, 20)
  assert.equal(s.discoveries!.length, 1)
})
test('按星级分组，8/9 可以连碰两次。已三星不被拆成九张一星', () => {
  for (let n = 0; n <= 8; n++) {
    const s = setup([0, 19].slice(0, n % 3), [5, 11].slice(0, Math.floor(n / 3)), 3)
    const p = promotionPlan(s, 3023)
    assert.equal(p.progress, n)
    assert.equal(p.needed, 3 - (n % 3))
    assert.equal(p.promotions, n >= 6 ? 2 : 1)
    for (let i = 0; i < p.needed; i++) buy(s, i)
    assert.equal(s.discoveries!.length, p.promotions)
    assert.equal(units(s, 0, 20).filter((u) => u.stars === 3).length, Number(n >= 6))
    if (n >= 6) {
      const next = promotionPlan(s, 3023)
      assert.equal(next.progress, 0)
      assert.equal(next.needed, 3)
      assert.equal(next.byStar[2].length, 1)
    }
  }
})
test('奖励只算选中的一张，保留原店。领后可继续买到同名角色凑齐，免费牌不占用金币', () => {
  const s = setup([0, 5])
  buy(s, 0)
  const ticket = s.discoveries![0]
  const id = ticket.options[0]
  assert.ok(recruit(s, id))
  s.shop[1] = id
  s.gold = 0
  let p = promotionPlan(s, id, true)
  assert.equal(p.needed, 2)
  assert.equal(p.missingGold, ticket.cost)
  s.gold = ticket.cost
  p = promotionPlan(s, id, true)
  assert.equal(p.possible, true)
  assert.equal(discover(s, ticket.serial, 0), true)
  assert.equal(s.discoveries?.length ?? 0, 0)
  assert.equal(s.gold, ticket.cost)
  assert.equal(promotionPlan(s, id).needed, 1)
  buy(s, 1)
  assert.equal(s.gold, 0)
  assert.equal(s.discoveries?.[0]?.from, id)
})
