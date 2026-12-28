import assert from 'node:assert/strict'
import test from 'node:test'
import { difficulties } from '../src/engine/difficulty'
import { heroes, roster, units } from '../src/engine/model'
import { traits } from '../src/data/rules'
import { decodeSave } from '../src/engine/archive'
import {
  newGame,
  canRecruit,
  recruit,
  refresh,
  synergy,
  tiers,
  draft,
  reroll,
  choose,
  combine,
  cash,
} from '../src/engine/town'
import { availableRecipes } from '../src/engine/crafting'
import { start, Combat } from '../src/engine/battle'

test('只有新局按难度抽取 0/1/2/3/4 条不同羁绊，同种子可复现，刷新与读档不改变禁位', () => {
  const choices = new Set<string>()
  for (const { id } of difficulties) {
    const n = id === 19 ? 4 : Math.floor(id / 5)
    const s = newGame(3193, 0, id)
    const bans = [...(s.bans || [])]
    assert.equal(bans.length, n)
    assert.equal(new Set(bans).size, n)
    assert.ok(bans.every((t) => Object.hasOwn(traits, t)))
    assert.deepEqual(newGame(3193, 0, id).bans, s.bans)
    for (let i = 0; i < 20; i++) refresh(s, true)
    assert.deepEqual(s.bans || [], bans)
    assert.deepEqual(decodeSave(JSON.stringify(s)), s)
    const old = structuredClone(s)
    delete old.bans
    assert.deepEqual(decodeSave(JSON.stringify(old)), old)
  }
  for (let seed = 0; seed < 300; seed++) for (const t of newGame(seed, 0, 19).bans!) choices.add(t)
  assert.equal(choices.size, Object.keys(traits).length)
})

test('按角色全部原生羁绊判定，双羁绊剩一条、三羁绊剩专属都可用，单羁绊禁用即出池', () => {
  const s = newGame(99, 0, 19)
  s.bans = ['仪式', '电能', '额外行动', '百灵百验']
  assert.equal(canRecruit(s, 3023), true)
  assert.equal(canRecruit(s, 3006), true)
  assert.equal(canRecruit(s, 3086), true)
  assert.equal(canRecruit(s, 3146), false)
  assert.equal(canRecruit(s, 3083), false)
  s.bans[0] = '机械升华'
  assert.equal(canRecruit(s, 3086), false)
  assert.equal(canRecruit(s, 3083), true)
  const before = s.gold
  assert.equal(recruit(s, 3086, true), false)
  assert.equal(s.gold, before)
})
test('开局、各等级商店、碰牌三选一、秘藏奖励只出现可用角色', () => {
  let partial = 0
  for (let seed = 0; seed < 240; seed++) {
    const s = newGame(seed, 0, 19)
    const legal = (id: number) => heroes[id].traits.some((t) => !s.bans!.includes(t))
    const team = units(s, 11, 20)
    assert.equal(team.length, 3)
    assert.equal(new Set(team.map((u) => u.id)).size, 3)
    assert.ok(team.every((u) => legal(u.id)) && s.shop.every(legal))
    for (let level = 3; level < 12; level++) {
      s.level = level
      refresh(s, true)
      assert.ok(s.shop.every(legal))
      partial += s.shop.filter((id) => heroes[id].traits.some((t) => s.bans!.includes(t))).length
    }
    s.level = 3 + (seed % 9)
    assert.ok(recruit(s, team[0].id))
    assert.ok(recruit(s, team[0].id))
    const offer = s.discoveries![0]
    assert.equal(new Set(offer.options).size, 3)
    assert.ok(offer.options.every(legal))
    if (seed < 30) assert.deepEqual(decodeSave(JSON.stringify(s)), s)
    s.phase = 'reward'
    s.reward = { win: true } as typeof s.reward
    s.vault = [400, 800, 1200][seed % 3]
    cash(s)
    assert.ok(units(s, 0, 20).every((u) => legal(u.id)))
  }
  assert.ok(partial > 0)
})

test('禁用羁绊不计数、不触发界域和专属效果，保留同一角色的其他羁绊与出牌', () => {
  const s = newGame(332, 0, 19)
  s.bans = ['电能', '冥河摆渡', '机械升华', '升阶']
  s.slots.fill(null)
  for (const [i, id] of [3086, 3143, 3006].entries()) s.slots[i] = { uid: s.next++, id, stars: 1, equip: [] }
  s.slots[5] = { uid: s.next++, id: 3128, stars: 1, equip: [] }
  assert.deepEqual(synergy(s), { 额外行动: 2, 缄默: 3 })
  assert.deepEqual(tiers(s), { 额外行动: 2, 缄默: 2 })
  start(s)
  const b = s.b!
  assert.equal(Object.hasOwn(b.domains, '电能'), false)
  const enemy = b.enemies[0]
  enemy.hp = 2
  new Combat(s).raw(s.slots[0]!, enemy, 1, '检查处决')
  assert.equal(enemy.hp, 1)
  assert.equal(b.hand.concat(b.deck).flatMap((c) => c.base).length, 24)
})
test('只禁机械升华时，极昼仍能参与电能并施放仪式，不能因仪式或三星登场获得升华', () => {
  for (const stars of [1, 3]) {
    for (const banned of [true, false]) {
      const s = newGame(1199, 0, 5)
      s.bans = [banned ? '机械升华' : '中毒']
      s.wave = 20 // Survive the first ritual so settlement cannot award a second stack.
      s.slots.fill(null)
      const uid = s.next++
      s.slots[0] = { uid, id: 3086, stars, equip: [] }
      s.slots[1] = { uid: s.next++, id: 3143, stars: 1, equip: [] }
      assert.equal(canRecruit(s, 3086), true)
      assert.equal(tiers(s).电能, 2)
      start(s)
      assert.equal(s.flags.lucy, !banned && stars === 3 ? 6 : undefined)
      s.b!.meter[uid] = 100
      new Combat(s).ritual(uid)
      assert.equal(s.b!.meter[uid], 0)
      assert.equal(s.flags.lucy, banned ? undefined : stars === 3 ? 6 : 1)
    }
  }
})
test('禁用纹章不能消耗材料，其他 36 配方照常检查，皇冠仍然生效', () => {
  const s = newGame(125, 0, 19)
  s.bans = ['额外行动', '重塑秘藏', '电能', '薪血']
  s.bag = ['A', 'B', 'C', 'F', 'G', 'H', 'H']
  assert.deepEqual(
    availableRecipes(s)
      .filter((p) => p.code.endsWith('H'))
      .map((p) => p.code),
    ['CH', 'HH'],
  )
  combine(s, 0, 5)
  assert.deepEqual(s.bag, ['A', 'B', 'C', 'F', 'G', 'H', 'H'])
  combine(s, 5, 6)
  assert.equal(s.flags.crowns, 1)
})
test('名人卡首抽、重随和赠品尊重禁位，未被全禁的角色仍有专属卡', () => {
  let seen = false
  for (let seed = 0; seed < 200; seed++) {
    const s = newGame(seed, 0, 19)
    s.bans = ['仪式', '升阶', '额外行动', '重塑秘藏']
    s.wave = seed % 2 ? 4 : 12
    draft(s)
    for (let i = 0; i < 3; i++) {
      assert.ok(!s.choices.includes(16) && !s.choices.includes(32))
      seen ||= s.choices.includes(17)
      reroll(s, i)
    }
    assert.ok(!s.choices.includes(16) && !s.choices.includes(32))
    s.choices = [13, 27, 15]
    choose(s, seed % 2)
    assert.ok(!s.bag.some((g) => ['AH', 'CH', 'FH'].includes(g)))
  }
  assert.ok(seen)
})

test('读档拒绝重复、未知或被篡改的禁位，不能从商店、碰牌奖励或存档带回已禁角色', () => {
  const s = newGame(739, 0, 19)
  const illegal = newGame(739, 0, 19)
  illegal.bans = ['仪式', '升阶', '缄默', '额外行动']
  illegal.shop[1] = 3023
  const read = (v: unknown) => decodeSave(JSON.stringify(v))
  assert.equal(read(illegal), undefined)
  for (const bans of [['不存在', ...s.bans!.slice(1)], s.bans!.slice(1), Array(4).fill('仪式'), '仪式'])
    assert.equal(read({ ...s, bans }), undefined)
  assert.deepEqual(read(s), s)
})
test('任意至多四条禁位都给开局与各费用档的三选一留足角色', () => {
  const names = Object.keys(traits)
  const s = newGame(31)
  let cases = 0
  const check = (offset: number, bans: string[]) => {
    cases++
    s.bans = bans
    const costs = [0, 0, 0, 0, 0, 0]
    for (const h of roster) {
      const allowed = h.traits.some((t) => !bans.includes(t))
      assert.equal(canRecruit(s, h.id), allowed)
      if (allowed) costs[h.cost]++
    }
    assert.ok(Math.min(...costs.slice(1)) >= 5)
    if (bans.length < 4) for (let i = offset; i < names.length; i++) check(i + 1, bans.concat(names[i]))
  }
  check(0, [])
  assert.equal(cases, 4048)
})
