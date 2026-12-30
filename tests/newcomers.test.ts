import test from 'node:test'
import assert from 'node:assert/strict'
import { start, Combat } from '../src/engine/battle'
import { newGame, atk } from '../src/engine/town'
import { heroes, roster } from '../src/engine/model'
import { heroBanned } from '../src/engine/bans'
import { spells, type Spell } from '../src/data/spells'
import { turnAssists } from '../src/engine/assists'
import { prepareSpell } from '../src/engine/talents'
import { decodeSave } from '../src/engine/archive'

const newcomers = [
  [3035, 3013, 3033, 3045],
  [3041, 3043, 3071, 3010],
  [3051, 3003, 3073, 3082],
  [3053, 3065, 3079, 3081],
]
function begin(id: number, back?: number, wave = 24) {
  const s = newGame(7499)
  s.slots.fill(null)
  s.level = 6
  s.wave = wave
  const make = (id: number) => ({ id, uid: s.next++, stars: 2, equip: [] })
  s.slots[0] = make(id)
  if (back) s.slots[5] = make(back)
  start(s)
  const c = new Combat(s)
  for (const e of c.alive) e.hp = e.max = 250000
  return c
}
function skill(c: Combat, slot: number, over = false, rank = 1) {
  const p: Spell = { ...spells[c.lead.id][slot] }
  prepareSpell(c, c.lead, p, slot, rank, over)
  return p
}

test('新增阵容 · 一至四费各四位，八位单羁绊，禁位按各自印刷羁绊执行', () => {
  assert.equal(roster.length, 60)
  assert.equal(new Set(roster.map((h) => h.id)).size, roster.length)
  assert.equal(newcomers.flat().filter((id) => heroes[id].traits.length === 1).length, 8)
  newcomers.forEach((ids, tier) => {
    for (const id of ids) {
      const h = heroes[id]
      assert.equal(h.cost, tier + 1, h.name)
      assert.ok(h.traits.length === 1 || h.traits.length === 2)
      assert.ok(heroBanned({ bans: h.traits }, id))
      assert.equal(heroBanned({ bans: h.traits.slice(1) }, id), false)
      assert.ok(h.ultimate.includes('超限：') && h.skills.every((x) => x.text.length > 0))
    }
  })
})

test('一费前线 · 开场强化、打断蓄力、带电追伤、残血防护', () => {
  const l = begin(3035)
  const launch = skill(l, 0).power!
  l.b.turn++
  assert.equal(launch, skill(l, 0).power! + 0.4)
  skill(l, 2, true)
  assert.equal(l.b.turnBuff.ritual, 0.2)
  const d = begin(3013)
  d.alive[0].intent = 2
  d.alive[1].intent = 4
  assert.equal(skill(d, 2, true).frail, 2)
  assert.deepEqual(
    d.alive.slice(0, 2).map((e) => e.intent),
    [0, 0],
  )
  const t = begin(3033)
  t.b.stats.volt = 1
  assert.equal(skill(t, 1).power, spells[3033][1].power! + 0.45)
  skill(t, 2, true)
  assert.ok(t.alive.every((e) => e.voltage === 2))
  const b = begin(3045)
  assert.equal(skill(b, 1).defend, undefined)
  b.b.hp = Math.floor(b.b.max * 0.44)
  assert.equal(skill(b, 1).defend, 0.18)
  b.cast(b.lead, 2, 1, true)
  assert.ok(b.b.hp > b.b.max / 2 && b.b.shield > 0)
})

test('二费前线 · 易伤暴击、持盾追击、奇偶回合用毒、清除敌盾', () => {
  const m = begin(3041)
  assert.equal(skill(m, 0, false, 2).crit, 0.3)
  m.cast(m.lead, 0, 1)
  assert.equal(skill(m, 2).crit, 0.7)
  const d = begin(3043)
  assert.equal(skill(d, 2).follow, undefined)
  d.cast(d.lead, 1, 1)
  assert.equal(skill(d, 2).follow, 1)
  assert.equal(skill(d, 2, true).shield, 2.4)
  const k = begin(3071)
  assert.equal(skill(k, 0).poison, 3)
  k.b.turn = 2
  assert.equal(skill(k, 1).poison, 2)
  const power = skill(k, 2).power!
  k.b.turn = 3
  assert.equal(skill(k, 2, true).power, power + 0.8)
  assert.ok(skill(k, 2, true).melt)
  const x = begin(3010)
  for (const e of x.alive) {
    e.shield = 800
    e.intent = 2
  }
  skill(x, 0)
  assert.equal(x.target.shield, 0)
  assert.equal(x.alive[1].shield, 800)
  skill(x, 2, true)
  assert.ok(x.alive.every((e) => e.shield === 0 && e.intent === 0))
})

test('三费前线 · 成长封顶、石化不控首领、燃烧上限与护盾回能', () => {
  const e = begin(3051)
  const first = skill(e, 0).power!
  e.b.turn = 4
  const peak = skill(e, 0).power
  e.b.turn = 30
  assert.equal(skill(e, 0).power, peak)
  assert.equal(peak, first * 1.3)
  const d = begin(3003, undefined, 25)
  skill(d, 1, false, 2)
  assert.equal(d.target.stun, 0)
  d.b.target = 1
  skill(d, 1, false, 2)
  assert.equal(d.target.stun, 1)
  const b = begin(3073)
  for (let i = 0; i < 8; i++) skill(b, 0)
  assert.equal(b.target.burn, 4)
  const finale = skill(b, 2, true)
  assert.equal(finale.crit, 0.65)
  assert.equal(finale.follow, 2)
  const y = begin(3082)
  y.b.shield = 1
  y.b.meter[y.lead.uid] = 0
  skill(y, 0)
  assert.equal(y.b.meter[y.lead.uid], 18)
  y.b.hp = 1
  assert.equal(skill(y, 1).heal, 0.2)
})

test('四费前线 · 暴击治疗、标记、按负面状态增伤与点燃联动', () => {
  const t = begin(3053)
  skill(t, 0)
  assert.equal(t.b.turnBuff.precision, 0.15)
  assert.equal(skill(t, 2, true).heal, 0.075)
  assert.equal(t.b.turnBuff.crit, 0.25)
  const m = begin(3065)
  const base = skill(m, 2).power!
  assert.equal(skill(m, 0, false, 2).insight, 3)
  assert.equal(m.target.mark, 2)
  assert.equal(skill(m, 2, true).power, base + 0.6)
  const six = begin(3079)
  const power = skill(six, 2).power!
  Object.assign(six.target, { frail: 1, weak: 1, expose: 1, stun: 1, poison: 1, burn: 1 })
  assert.equal(skill(six, 2, true).power, power + 2.4)
  const i = begin(3081)
  skill(i, 0)
  assert.ok(i.alive.every((e) => e.burn === 2))
  assert.equal(skill(i, 2, true).frail, 2)
  assert.equal(i.b.turnBuff.ritual, 0.18)
})

test('新增幕后 · 开场、交替回合、急救、驱散、首次暴击、点燃与标记各自结算', () => {
  const rear = (id: number) => begin(3033, id)
  const l = rear(3035)
  assert.ok(l.b.meter[l.lead.uid] >= 12)
  const energy = l.b.meter[l.lead.uid]
  l.b.turn++
  turnAssists(l)
  assert.equal(l.b.meter[l.lead.uid], energy)
  assert.ok(rear(3013).alive.some((e) => e.weak))
  const t = begin(3143, 3033)
  assert.ok(t.b.domains.电能 >= 12)
  const b = rear(3045)
  b.b.hp = 10
  turnAssists(b)
  const shield = b.b.shield
  assert.ok(shield > 0)
  turnAssists(b)
  assert.equal(b.b.shield, shield)
  const star = begin(3028, 3041)
  star.b.hand = [star.card(star.lead.uid, 0)]
  turnAssists(star)
  assert.equal(star.b.hand[0].rank, 2)
  const d = rear(3043)
  assert.equal(d.b.shield, 0)
  d.b.turn = 2
  turnAssists(d)
  assert.equal(d.b.shield, Math.round(2.5 * atk(d.s, d.back[0])))
  const k = rear(3071)
  assert.ok(k.alive.some((e) => e.poison))
  k.b.turn = 2
  turnAssists(k)
  assert.ok(k.alive.some((e) => e.frail))
  const x = rear(3010)
  x.target.shield = 601
  const silver = x.b.silver
  turnAssists(x)
  assert.equal(x.target.shield, 301)
  assert.equal(x.b.silver, silver + 12)
  const e = rear(3051)
  e.b.hp = e.b.max - 200
  e.b.turn = 2
  turnAssists(e)
  assert.equal(e.b.max - e.b.hp, 176)
  const druid = begin(3033, 3003, 25)
  druid.b.turn = 2
  turnAssists(druid)
  assert.equal(druid.alive[0].stun, 0)
  assert.ok(druid.alive.slice(1).some((e) => e.stun))
  const boxer = rear(3073)
  for (const enemy of boxer.alive) enemy.burn = 1
  turnAssists(boxer)
  assert.ok(boxer.b.damage[boxer.back[0].uid] > 0)
  const y = rear(3082)
  y.b.hp = 1
  turnAssists(y)
  assert.ok(y.b.hp > 1 && y.b.shield > 0)
  const tooth = rear(3053)
  tooth.b.hp = 1
  tooth.hit(tooth.lead, tooth.target, 1, '术法', 1)
  tooth.hit(tooth.lead, tooth.target, 1, '术法', 1)
  assert.equal(tooth.b.hp, 1 + Math.round(0.06 * tooth.b.max))
  assert.ok(rear(3065).alive.some((e) => e.mark))
  const six = rear(3079)
  assert.ok(six.b.silver >= 10)
  six.b.hand = [six.card(six.lead.uid, -1)]
  turnAssists(six)
  assert.equal(six.b.hand.length, 1)
  assert.ok(six.b.hand[0].slot >= 0)
  const i = rear(3081)
  turnAssists(i)
  assert.equal(i.b.turnBuff.crit, 0.25)
})

test('脉冲 · 只有未展开电场时才将充电转为屏障，前线和幕后互不重复', () => {
  const c = begin(3033)
  assert.equal(skill(c, 0).shield, 1.8)
  assert.equal(skill(c, 2).shield, 4.5)
  assert.equal(skill(c, 1).weak, 1)
  assert.equal(skill(c, 1).expose, 2)
  c.b.domains['电能'] = 0
  assert.equal(skill(c, 0).shield, undefined)
  c.cast(c.lead, 0, 1)
  assert.equal(c.b.domains['电能'], 18)
  assert.equal(c.b.shield, 0)
  const back = begin(3023, 3033)
  assert.equal(back.b.shield, Math.round(2.5 * atk(back.s, back.back[0])))
  const electric = begin(3143, 3033)
  assert.equal(electric.b.shield, 0)
  assert.equal(electric.b.domains['电能'], 12)
})

test('高压回合 · 奇偶运势、批注回能、平衡护盾、和弦减伤遵循各自条件', () => {
  const k = begin(3071)
  assert.equal(skill(k, 1).weak, 2)
  k.b.turn = 2
  assert.equal(skill(k, 1).weak, undefined)
  assert.equal(skill(k, 1).poison, 2)
  const m = begin(3065)
  assert.equal(skill(m, 1).energy, undefined)
  assert.equal(skill(m, 0).weak, 2)
  assert.equal(skill(m, 1).energy, 15)
  assert.equal(skill(begin(3079), 1).shield, 4.5)
  const i = begin(3081)
  assert.equal(skill(i, 1).defend, undefined)
  skill(i, 0)
  assert.equal(skill(i, 1).defend, 0.18)
})

test('新增 16 人 · 一至三星的两种手牌与两种仪式都能实际结算并重载', () => {
  let checked = 0
  for (const id of newcomers.flat())
    for (const stars of [1, 2, 3])
      for (const which of [0, 1, 2, 3]) {
        const s = newGame(451)
        s.slots.fill(null)
        s.wave = 24
        s.slots[0] = { id, uid: s.next++, stars, equip: [] }
        s.buffs = [12]
        start(s)
        const c = new Combat(s),
          { b } = c
        if (which < 2) {
          b.hand = [c.card(c.lead.uid, which, stars)]
          c.play(0)
          assert.ok(b.fx.spent !== undefined)
        } else {
          b.meter[c.lead.uid] = which === 2 ? 100 : 200
          c.ritual(c.lead.uid)
          assert.equal(b.fx.clip, 'unique')
        }
        const msg = heroes[id].name + '/' + stars + '/' + which
        const copy = decodeSave(JSON.stringify(s))
        assert.ok(copy, msg)
        assert.ok(Number.isFinite(b.hp) && b.hp > 0 && b.hp <= b.max, msg)
        assert.ok(
          b.enemies.every((e) => Number.isFinite(e.hp) && e.hp >= 0),
          msg,
        )
        checked++
      }
  assert.equal(checked, 192)
})
