import test from 'node:test'
import assert from 'node:assert/strict'
import { knownBoard } from './boards'
import { availableRecipes, craftRecipe } from '../src/engine/crafting'
import { parts } from '../src/engine/town'
import { capacity, units } from '../src/engine/model'

test('自动列出 36 种去重配方，同名散件需两件，成品、光明心相、复制器不作原料', () => {
  const s = knownBoard(80)
  s.bag = ['A', 'A', 'B', 'A', 'CC', '+AA', '小', '大']
  const plans = availableRecipes(s)
  assert.deepEqual(
    plans.map((p) => [p.code, p.count]),
    [
      ['AA', 1],
      ['AB', 1],
    ],
  )
  s.bag = [...parts, ...parts, ...parts, ...parts]
  const all = availableRecipes(s)
  assert.equal(all.length, 36)
  assert.equal(new Set(all.map((p) => p.code)).size, 36)
  for (const recipe of all) assert.equal(recipe.count, recipe.code[0] === recipe.code[1] ? 2 : 4)
})
test('默认优先用包内材料，一键合成后立即重算并保留名人卡与皇冠效果', () => {
  const s = knownBoard(90)
  s.slots[1]!.equip = ['A']
  s.bag = ['A', 'C', 'H', 'H']
  s.buffs = [20]
  const gold = s.gold
  const population = capacity(s)
  const recipe = availableRecipes(s).find((x) => x.code === 'AC')!
  assert.equal(recipe.worn, false)
  assert.ok(craftRecipe(s, recipe))
  assert.deepEqual(s.bag, ['AC', 'H', 'H'])
  assert.deepEqual(s.slots[1]!.equip, ['A'])
  assert.equal(s.gold, gold + 4)
  assert.ok(!availableRecipes(s).some((p) => p.code === 'AC'))
  assert.ok(
    craftRecipe(
      s,
      availableRecipes(s).find((p) => p.code === 'HH')!,
    ),
  )
  assert.equal(capacity(s), population + 1)
  assert.deepEqual(s.bag, ['AC'])
  assert.equal(s.gold, gold + 8)
})
test('穿戴散件默认不动，确认后只卸下指定材料，保留装备次序、站位和其他角色', () => {
  const s = knownBoard(70)
  s.bag = ['小']
  s.slots[0]!.equip = ['G', 'AA', 'G']
  s.slots[2]!.equip = ['C', 'C']
  const pos = units(s).map((u) => u.uid)
  const recipe = availableRecipes(s).find((x) => x.code === 'GG')!
  assert.equal(recipe.worn, true)
  const before = structuredClone(s)
  assert.equal(craftRecipe(s, recipe), false)
  assert.deepEqual(s, before)
  assert.ok(craftRecipe(s, recipe, true))
  assert.deepEqual(s.bag, ['GG', '小'])
  assert.deepEqual(s.slots[0]!.equip, ['AA'])
  assert.deepEqual(s.slots[2]!.equip, ['C', 'C'])
  assert.deepEqual(
    units(s).map((u) => u.uid),
    pos,
  )
  const after = structuredClone(s)
  assert.equal(craftRecipe(s, recipe, true), false)
  assert.deepEqual(s, after)
})
test('包内、前线、幕后与备战席可互相搭配，材料过期或不在备战期不误拆', () => {
  const s = knownBoard(77)
  s.bag = ['F']
  s.slots[5] = s.slots[1]
  s.slots[1] = null
  s.slots[11] = s.slots[2]
  s.slots[2] = null
  s.slots[5]!.equip = ['E']
  s.slots[11]!.equip = ['A']
  const plans = availableRecipes(s)
  assert.equal(plans.length, 3)
  assert.ok(
    craftRecipe(
      s,
      plans.find((x) => x.code === 'EF')!,
      true,
    ),
  )
  assert.deepEqual(s.bag, ['EF'])
  assert.equal(
    craftRecipe(
      s,
      plans.find((x) => x.code === 'AE')!,
      true,
    ),
    false,
  )
  assert.deepEqual(s.slots[11]!.equip, ['A'])
  s.bag.push('B')
  const another = availableRecipes(s)[0]
  s.phase = 'fight'
  assert.equal(craftRecipe(s, another, true), false)
  assert.deepEqual(s.bag, ['EF', 'B'])
})
