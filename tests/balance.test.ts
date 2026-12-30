import assert from 'node:assert/strict'
import test from 'node:test'
import { knownBoard } from './boards'
import { decodeSave } from '../src/engine/archive'
import { Combat, start, ritualReady } from '../src/engine/battle'
import { battleCoins, deposit, investment } from '../src/engine/economy'
import { frontAlternative } from '../src/engine/support'
import { attrition, intent, openingGuard } from '../src/engine/encounter'
import { newTraitDrill } from '../src/engine/drill'
import { insightLimit, poisonLimit, shieldLimit, startingLife, volleyLimit } from '../src/engine/limits'
import { type Game, front, units, heroes } from '../src/engine/model'
import { improvisation } from '../src/engine/talents'
import {
  advance,
  buy,
  canDeployBench,
  cash,
  deployBench,
  discover,
  needsStandIn,
  newGame,
  recruit,
  refresh,
  sale,
  sell,
  settle,
  tiers,
} from '../src/engine/town'

const reload = (s: Game) => {
  const copy = decodeSave(JSON.stringify(s))
  assert.ok(copy)
  return copy
}

function team(ids: number[], back: number[] = [], buffs: number[] = [], wave = 24) {
  const s = newGame(7441)
  s.slots.fill(null)
  s.level = 10
  s.wave = wave
  s.buffs = buffs
  s.flags['draft' + wave] = 1
  const unit = (id: number) => ({ uid: s.next++, id, stars: 2, equip: [] })
  ids.forEach((id, i) => (s.slots[i] = unit(id)))
  back.forEach((id, i) => (s.slots[5 + i] = unit(id)))
  start(s)
  return new Combat(s)
}

test('商店 · 碰牌赠卡不折现，连碰只返还付费部分，跨存档保留', () => {
  const s = knownBoard(182)
  s.shop = [3023, 3023, 0, 0, 0]
  buy(s, 0)
  buy(s, 1)
  const entry = s.discoveries![0]
  assert.equal(entry.cost, 2)
  const id = entry.options[0]
  const before = s.gold
  assert.ok(discover(s, entry.serial, 0))
  assert.equal(s.gold, before)
  const gift = units(s, 0, 20).find((u) => u.id === id)!
  assert.equal(gift.freeCopies, 1)
  assert.equal(sale(gift), 0)
  const sold = reload(s)
  sell(sold, s.slots.indexOf(gift))
  assert.equal(sold.gold, before)
  assert.equal(discover(s, entry.serial, 0), false)
  for (let i = 0; i < 8; i++) assert.ok(recruit(s, id, i < 3 ? 'discovery' : false))
  const merged = units(reload(s), 0, 20).find((u) => u.id === id)!
  assert.equal(merged.stars, 3)
  assert.equal(merged.freeCopies, 4)
  assert.equal(sale(merged), 5 * heroes[id].cost - 1)
  assert.equal(sale({ ...merged, freeCopies: 9 }), 0)
  assert.equal(sale({ ...merged, freeCopies: undefined }), 9 * heroes[id].cost - 1)
  for (const invalid of [-1, 0.5, 10]) {
    const u = units(s, 0, 20).find((x) => x.id === id)!
    u.freeCopies = invalid
    assert.equal(decodeSave(JSON.stringify(s)), undefined)
  }
})

test('商店 · 只在自然刷新时照顾同费对子，无角色无购买力时允许零售价应急上阵', () => {
  const plain = knownBoard(997)
  plain.wave = 6
  plain.shop.fill(0)
  const forced = structuredClone(plain)
  recruit(forced, 3023)
  refresh(plain, true)
  refresh(forced, true)
  assert.equal(forced.seed, plain.seed)
  assert.deepEqual(
    forced.shop.map((id) => heroes[id].cost),
    plain.shop.map((id) => heroes[id].cost),
  )
  assert.ok(forced.shop.includes(3023))
  const s = newGame(4827, 1, 19)
  s.slots.fill(null)
  s.gold = 0
  const seed = s.seed
  assert.ok(needsStandIn(s) && canDeployBench(s))
  for (let i = 0; i < 8; i++) {
    deployBench(s)
    const [unit] = front(s)
    assert.equal(heroes[unit.id].cost, 1)
    assert.ok(heroes[unit.id].traits.some((t) => !s.bans!.includes(t)))
    assert.equal(sale(unit), 0)
    assert.equal(front(reload(s)).length, 1)
    sell(s, 0)
    assert.equal(s.gold, 0)
    assert.equal(s.seed, seed)
  }
  s.gold = 10
  assert.equal(needsStandIn(s), false)
  deployBench(s)
  assert.equal(front(s).length, 0)
})

test('金币 · 按战斗合并灰帽和宝库支出，存取档和重复结算不能再次发钱', () => {
  const first = team([3026, 3156])
  const wallet = first.s.gold
  for (let i = 0; i < 12; i++) {
    first.cast(first.f[0], 2, 1, true)
    battleCoins(first.s, 'treasury')
  }
  assert.equal(first.s.gold, wallet + 8)
  const s = reload(first.s)
  assert.equal(battleCoins(s, 'treasury'), 0)
  assert.equal(battleCoins(s, 'hunt', 3), 0)
  settle(s, true)
  const a = structuredClone(s)
  assert.equal(a.reward!.battleGold, 8)
  assert.equal(a.gold, wallet + 8 + a.reward!.income)
  settle(s, true)
  assert.deepEqual(s, a)
  assert.equal(battleCoins(s, 'hunt'), 0)
  advance(s)
  start(s)
  assert.equal(battleCoins(s, 'hunt'), 1)
})

test('黄金帝国 · 三星金衡首次登场只发一次金币与光明装备', () => {
  const s = knownBoard(12)
  s.slots[0]!.id = 3156
  s.slots[0]!.stars = 3
  s.wave = 21
  const before = s.gold
  start(s)
  assert.equal(s.gold, before + 15)
  assert.equal(s.bag.filter((x) => x === '+AA').length, 1)
  settle(s, true)
  const next = reload(s)
  advance(next)
  const cash = next.gold
  start(next)
  assert.equal(next.gold, cash)
  assert.equal(next.bag.filter((x) => x === '+AA').length, 1)
})

test('秘藏 · 未满三战不复投，最多追加 70 点，到顶可兑现且不能连点', () => {
  const { s } = team([3026])
  s.vault = 560
  s.vaultAge = 2
  settle(s, true)
  cash(s, true)
  assert.equal(s.vault, 560)
  assert.ok(!s.reward!.vaultUsed)
  s.vaultAge = 3
  assert.equal(investment(s), 70)
  cash(s, true)
  cash(s, true)
  assert.equal(s.vault, 630)
  assert.equal(s.vaultAge, 0)
  const q = reload(s)
  cash(q)
  assert.equal(q.vault, 630)
  deposit(q, 1e6)
  assert.equal(q.vault, 1200)
  advance(q)
  start(q)
  settle(q, true)
  const amount = q.gold
  cash(q, true)
  assert.ok(!q.reward!.vaultUsed)
  cash(q)
  cash(q)
  assert.equal(q.gold, amount + 50)
  assert.equal(q.vault, 0)
})

test('生命与护盾 · 同时使用荆红和余烬，生命增量按初始值计算，溢出护盾不上账', () => {
  const c = team([3125, 3120], [3052])
  const { b } = c
  const base = b.max
  delete b.stats.initialLife
  for (let i = 0; i < 35; i++) {
    c.cast(c.f[0], 0, 1)
    c.cast(c.f[0], 2, 1)
    c.heal(1e5)
    c.protect(1e5)
  }
  assert.equal(startingLife(b), base)
  assert.equal(b.max, base + Math.round(base * 0.35) + Math.round(base * 0.25))
  assert.equal(b.shield, b.max)
  assert.equal(c.protect(1e5), 0)
  assert.ok(b.assists![c.back[0].uid].shield >= 0)
  const guard = newTraitDrill({ name: '守护', tier: 6 })
  start(guard)
  const g = new Combat(guard)
  g.protect(1e6)
  assert.equal(g.b.shield, shieldLimit(g.b, 6))
  assert.equal(g.b.shield, Math.round(g.b.max * 1.25))
})

test('毒性培养基 · 扩散不回灌来源，单体不会自我复制，堆叠与毒爆有界', () => {
  const c = team([3009, 3098, 3104, 3071])
  assert.equal(c.t.中毒, 4)
  const [a, b] = c.alive
  a.poison = 16
  b.poison = 0
  c.field('中毒', 100)
  assert.deepEqual([a.poison, b.poison], [16, 4])
  for (let i = 0; i < 60; i++) c.field('中毒', 100)
  assert.deepEqual([a.poison, b.poison], [16, 16])
  for (const other of c.alive.slice(1)) other.hp = 0
  c.field('中毒', 100)
  assert.equal(a.poison, 16)
  c.poison(a, 999)
  assert.equal(a.poison, poisonLimit)
  c.b.stats.virulent = 1
  c.b.stats.ancient = 1
  const max = c.toxin(a)
  assert.ok(max > 0)
  const q = structuredClone(c.s)
  const v = new Combat(q)
  const capped = v.toxin(v.target)
  v.target.poison = 5000
  v.s.seed = c.s.seed
  assert.equal(v.toxin(v.target), capped)
})

test('启示 · 双界域和齐射不能突破两道上限，琴舟消耗启示后再回充', () => {
  const c = team([3108, 3048, 3143, 3033], [], [22])
  const { b } = c
  b.domains.启示 = 0
  c.field('电能', 100)
  assert.equal(b.domains.启示, insightLimit / 2)
  c.field('启示', 1200)
  assert.equal(b.domains.启示, insightLimit)
  c.cast(c.f[0], 2, 1)
  assert.equal(b.domains.启示, insightLimit - 32 + 15)
  b.fx.events = []
  c.target.hp = c.target.max = 1e7
  improvisation(c, 10000)
  assert.equal(b.fx.events.length, volleyLimit)
})

test('首回合 · 八仪式可超限，第二回合才获得第二次机会，加演不能再次登记复读', () => {
  const s = newTraitDrill({ name: '仪式', tier: 8 })
  start(s)
  const c = new Combat(s)
  const { b } = c
  assert.equal(tiers(s).仪式, 8)
  const u = c.f[0]
  b.meter[u.uid] = 100
  c.ritual(u.uid)
  assert.equal(b.fx.name, '超限狂想')
  b.meter[u.uid] = 100
  assert.equal(ritualReady(b, u.uid, true), false)
  b.turn = 2
  b.turnBuff = {}
  c.ritual(u.uid)
  assert.ok(ritualReady(b, u.uid, true))
  c.ritual(u.uid)
  assert.equal(ritualReady(b, u.uid, true), false)
  const author = team([3114])
  author.cast(author.f[0], 1, 1)
  assert.equal(author.b.turnBuff.repeat, 1)
  author.b.meter[author.lead.uid] = 200
  author.ritual(author.lead.uid)
  assert.equal(author.b.turnBuff.repeat, 0)
})

test('持久战 · 第七回合才开始加速，第十一回合到顶，无视盾的伤害只乘一次', () => {
  const c = team([3023])
  const e = c.target
  e.max = e.hp = 100000
  for (const [turn, amount] of [
    [2, 100],
    [6, 100],
    [7, 120],
    [10, 180],
    [11, 200],
    [35, 200],
  ]) {
    c.b.turn = turn
    assert.equal(attrition(turn), amount - 100)
    e.shield = 33
    assert.equal(c.raw(c.f[0], e, 100, '术法'), amount - 33)
    e.shield = 33
    assert.equal(c.raw(c.f[0], e, 100, '中毒', '', false, true), amount)
    assert.equal(e.shield, 33)
  }
})

test('灯舟 · 只有量衡按目标已损生命比例增伤', () => {
  const damage = (slot: number, hp: number) => {
    const c = team([3128])
    const e = c.target
    c.b.turn = 2
    e.max = 100000
    e.hp = hp
    c.cast(c.f[0], slot, 1)
    return hp - e.hp
  }
  for (const slot of [0, 2]) assert.equal(damage(slot, 50000), damage(slot, 100000))
  assert.ok(Math.abs(damage(1, 50000) - 1.5 * damage(1, 100000)) <= 1)
})

test('前线备选 · 仅比较可用攻击技能和面板攻击，不调位、不消耗随机数', () => {
  const s = knownBoard(214)
  s.slots[11] = { id: 3081, uid: s.next++, stars: 2, equip: ['AA'] }
  assert.equal(frontAlternative(s), undefined)
  s.history = [{ stage: '1-1', turn: 8, win: true, total: 1000 }]
  assert.equal(frontAlternative(s), undefined)
  s.history[0].turn = 9
  const before = structuredClone(s)
  assert.equal(frontAlternative(s)?.index, 11)
  assert.deepEqual(s, before)
  s.seals = ['3081-0']
  assert.equal(frontAlternative(s), undefined)
  s.seals = []
  s.history[0].turn = 4
  s.history[0].win = false
  assert.equal(frontAlternative(s)?.unit.id, 3081)
})

test('开场减伤按生命分段，无尽只影响第 1 回合，先扣护盾，再抵减生命伤害', () => {
  const strike = (wave: number, n: number, ignore = false, shield = 0, turn = 1) => {
    const c = team([3023], [], [], wave)
    const e = c.target
    c.b.turn = turn
    e.hp = e.max = 1000
    e.shield = shield
    const lost = c.raw(c.f[0], e, n, '测试', '', false, ignore)
    assert.equal(e.hp, 1000 - lost)
    assert.equal(e.shield, ignore ? shield : Math.max(0, shield - n))
    return lost
  }
  for (const [wave, loss] of [
    [10, 600],
    [11, 540],
    [15, 540],
    [16, 480],
    [25, 480],
  ]) {
    assert.equal(strike(wave, 600), loss)
    assert.equal(strike(wave, 600, true, 100), 600)
    assert.equal(strike(wave, 600, false, 0, 2), 600)
  }
  for (const [wave, pct] of [
    [26, 50],
    [27, 60],
    [28, 70],
    [29, 80],
    [30, 85],
    [100, 85],
  ]) {
    assert.equal(openingGuard(wave, 1), pct / 100)
    assert.equal(strike(wave, 700, false, 100), 600 - 6 * pct)
    assert.equal(strike(wave, 600, true, 100), 600 - 6 * pct)
    assert.equal(strike(wave, 600, false, 700), 0)
    assert.equal(strike(wave, 1), 1)
    assert.equal(strike(wave, 600, true, 0, 2), 600)
  }
})

function legendBoard(wave: number) {
  const s = newGame(4096)
  s.level = 10
  s.wave = wave
  s.slots.fill(null)
  for (const [index, id] of [
    [0, 3086],
    [2, 3128],
    [3, 3006],
    [5, 3156],
    [6, 3114],
    [12, 3120],
  ])
    s.slots[index] = { uid: s.next++, id, stars: index === 6 ? 2 : 3, equip: [] }
  start(s)
  return s
}

test('无尽按前线到幕后逐人登场，开场被动不延后，读档保留顺序且每人仅一次', () => {
  const main = legendBoard(25)
  const ids = [0, 2, 5].map((i) => main.slots[i]!.uid)
  assert.deepEqual(main.b!.arrivals, ids)
  assert.equal(main.b!.waiting, undefined)
  let s = legendBoard(56)
  assert.equal(s.flags.empire, 1)
  assert.equal(s.b!.stats.execute, 0.35)
  assert.equal(s.b!.stats.immortal, undefined)
  for (const [i, id] of ids.entries()) {
    assert.deepEqual(s.b!.arrivals, [id])
    assert.deepEqual(s.b!.waiting, ids.slice(i + 1))
    s = reload(s)
    new Combat(s).awaken()
    assert.equal(s.b!.fx.actor, id)
    assert.deepEqual(s.b!.arrivals, [])
    s = reload(s)
    const once = structuredClone(s)
    new Combat(s).awaken()
    assert.deepEqual(s, once)
    new Combat(s).nextTurn()
  }
  assert.deepEqual(s.b!.arrivals, [])
  assert.deepEqual(s.b!.waiting, [])
  assert.equal(s.bag.filter((x) => x === '+AA').length, 1)
})

test('旧无尽战斗存档不会重复登场，错误队列不能让出牌卡住', () => {
  const s = legendBoard(36)
  const b = s.b!
  const valid = b.arrivals!
  for (const invalid of [
    [...valid, ...valid],
    [999],
    [s.slots[12]!.uid],
    [s.slots[3]!.uid],
    b.waiting!.slice(0, 1),
  ]) {
    b.arrivals = invalid
    assert.equal(decodeSave(JSON.stringify(s)), undefined)
  }
  delete b.waiting
  b.arrivals = []
  const old = reload(s)
  new Combat(old).nextTurn()
  assert.deepEqual(old.b!.arrivals, [])
})

test('终章 · 阶段切换后才响应预告，之前的银钥不能自动中断下一次暴雨', () => {
  const c = team([3023, 3006], [], [], 25)
  const { s, b } = c
  const e = b.enemies[0]
  b.silver = 100
  c.command()
  e.hp = Math.round(0.68 * e.max)
  c.check()
  assert.equal(intent(s, e).label, '暴雨')
  b.meter[c.f[0].uid] = 100
  c.ritual(c.f[0].uid)
  assert.equal(intent(s, e).label, '中断')
  e.hp = Math.round(0.33 * e.max)
  c.check()
  assert.equal(intent(s, e).label, '暴雨')
  b.meter[c.f[1].uid] = 100
  c.ritual(c.f[1].uid)
  assert.equal(intent(s, e).label, '中断')
})
