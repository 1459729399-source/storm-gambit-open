import { knownBoard } from './boards'
import test from 'node:test'
import assert from 'node:assert/strict'
import { front, units, roster, rig, art, capacity } from '../src/engine/model'
import {
  newGame,
  advance,
  choose,
  reroll,
  cash,
  recruit,
  discover,
  combine,
  experience,
  levelCap,
  tiers,
  settle,
  equip,
} from '../src/engine/town'
import { start, Combat, cost } from '../src/engine/battle'
import { rehearsal, perform } from '../src/stage/rehearsal'
import { feedback } from '../src/stage/feedback'
import { encounter } from '../src/engine/encounter'
import { palette } from '../src/stage/timing'
import { gear } from '../src/data/rules'
import motion from '../src/data/motion'

function setup(ids: number[], support: number[] = [], stars = 2, seed = 9911) {
  const s = newGame(seed)
  s.slots.fill(null)
  s.wave = 22
  s.level = 10
  ids.forEach((id, i) => (s.slots[i] = { id, uid: s.next++, stars, equip: [] }))
  support.forEach((id, i) => (s.slots[i + 5] = { id, uid: s.next++, stars, equip: [] }))
  start(s)
  const b = s.b!,
    c = new Combat(s)
  for (const e of b.enemies) {
    e.hp = e.max = 5000000
    e.atk = 100
  }
  b.ap = 10
  return { s, b, c, u: front(s)[0] }
}
test('图鉴 · 60 名角色 × 2 套外观 × 4 种演出都可重复执行且不改变存档', () => {
  for (const h of roster)
    for (const stars of [1, 3]) {
      const stage = rehearsal(h.id, stars)
      const original = structuredClone(stage)
      const tracks = motion[rig(h.id, stars) as keyof typeof motion]
      assert.equal(tracks.length, 4)
      assert.ok(art[rig(h.id, stars)].skin.length <= 12)
      for (const i of [0, 1, 2, 3]) {
        const a = perform(stage, i, 1, false, true),
          small = perform(stage, i, 4, true)
        assert.equal(a.hero, h.id)
        assert.ok(a.clip.length && a.clip !== 'idle', h.name)
        assert.ok(a.span >= tracks[i].duration && a.hit < a.span && a.hit > a.launch)
        assert.equal(a.big, i > 1)
        assert.equal(a.over, i === 3)
        assert.ok(palette[a.motif])
        assert.equal(small.span, 0.24)
        assert.ok(a.fx.events.every((e) => !/NaN|Infinity/.test(e.value)))
      }
      assert.deepEqual(stage, original)
    }
})
test('星陨弹幕 · 分目标合计连击及伤害', () => {
  const stage = rehearsal(3048, 3)
  const signal = perform(stage, 3, 1, false)
  const all = signal.fx.events.filter((e) => e.target < 0)
  assert.equal(all.length, 9 + stage.b!.enemies.length)
  const floats = feedback(signal.fx)
  for (const target of [-1, -2]) {
    const ticks = all.filter((e) => e.target === target)
    const label = floats.find((e) => e.target === target)!
    assert.equal(label.total, ticks.length)
    assert.equal(
      Number(label.value.replace(/[^0-9]/g, '')),
      ticks.reduce((s, n) => s + Number(n.value.replace(/[^0-9]/g, '')), 0),
    )
  }
})
test('七种三星五费登场、免费技能与幕后效果', () => {
  for (const h of roster.filter((h) => h.cost === 5)) {
    const { s, b, c, u } = setup([h.id, 3023], [], 3)
    assert.deepEqual(b.arrivals, [u.uid])
    assert.equal(cost(s, c.card(u.uid, 0)), 0)
    assert.equal(
      b.hand.filter((k) => k.uid === u.uid && k.slot >= 0).every((k) => k.rank === 3),
      true,
    )
    if (h.id === 3156) {
      assert.equal(s.gold, 25)
      assert.deepEqual(
        s.bag.filter((g) => g.startsWith('+')),
        ['+AA'],
      )
      assert.equal(s.flags.empire, 1)
    }
    c.awaken()
    assert.equal(b.fx.actor, u.uid)
    assert.equal(b.arrivals?.length, 0)
    if (h.id === 3086) assert.equal(s.flags.lucy, 6)
    if (h.id === 3120) assert.equal(b.stats.immortal, 1)
    if (h.id === 3114) assert.equal(b.stats.rewritten, 1)
    if (h.id === 3146) assert.equal(tiers(s).仪式, 8)
    if (h.id === 3128) assert.equal(b.stats.execute, 0.35)
    assert.equal(s.phase, 'fight', h.name + ' 登场不应直接跳过高生命目标')
    assert.ok(
      b.enemies.some((e) => e.hp < e.max),
      h.name,
    )
    assert.ok(
      b.enemies.every((e) => e.hp > e.max / 2),
      h.name,
    )
  }
})
test('升至 11 人口、满席三合一和备战席装备回收', () => {
  const s = knownBoard(104)
  s.buffs.push(23)
  experience(s, 900)
  assert.equal(s.level, levelCap(s))
  assert.equal(capacity(s), 11)
  s.slots[11] = { uid: s.next++, id: 3023, stars: 1, equip: ['A', 'B', 'C'] }
  for (let i = 12; i < 20; i++) s.slots[i] = { uid: s.next++, id: 3006, stars: 1, equip: [] }
  s.slots[0]!.equip = ['D', 'E', 'F']
  assert.ok(recruit(s, 3023))
  assert.equal(s.slots.length, 20)
  assert.equal(s.slots[0]?.stars, 2)
  assert.deepEqual(s.slots[0]?.equip, ['D', 'E', 'F'])
  assert.deepEqual(s.bag, ['A', 'C', 'A', 'B', 'C'])
})
test('8 种散件任意顺序合成、皇冠增加人口、复制器限制', () => {
  const parts = 'ABCDEFGH'.split('')
  for (const x of parts)
    for (const y of parts) {
      const s = newGame()
      const before = capacity(s)
      s.bag = [x, y]
      combine(s, 1, 0)
      const code = [x, y].sort().join('')
      assert.ok(gear[code])
      if (code === 'HH') assert.equal(capacity(s), before + 1)
      else assert.deepEqual(s.bag, [code])
    }
  const s = knownBoard(42)
  s.bag = ['小', '大']
  s.slots[0]!.id = 3048
  equip(s, 0, s.slots[0]!.uid)
  assert.equal(s.bag.length, 2)
  equip(s, 1, s.slots[0]!.uid)
  assert.equal(s.slots[11]?.id, 3048)
})
test('秘藏不能在同一份结算重复加注或立即套现', () => {
  const { s } = setup([3026, 3037, 3088])
  s.vault = 200
  s.vaultAge = 2
  settle(s, true)
  const level = s.vault
  cash(s, true)
  assert.equal(s.vault, Math.ceil(level * 1.3))
  const once = structuredClone(s)
  cash(s, true)
  cash(s)
  assert.deepEqual(s, once)
  advance(s)
  start(s)
  settle(s, true)
  cash(s)
  assert.equal(s.vault, 0)
  assert.ok(s.gold > once.gold)
})
test('三次 档案 选秀可独立重随一次，确认后不重复弹出', () => {
  for (const wave of [4, 12, 17]) {
    const s = knownBoard(99)
    s.wave = wave
    start(s)
    assert.equal(s.phase, 'draft')
    for (const i of [0, 1, 2]) {
      const prev = s.choices[i]
      reroll(s, i)
      assert.notEqual(s.choices[i], prev)
      const n = s.choices[i]
      reroll(s, i)
      assert.equal(s.choices[i], n)
    }
    assert.equal(new Set(s.choices).size, 3)
    choose(s, 0)
    while (s.discoveries?.length) {
      start(s)
      assert.equal(s.phase, 'prep')
      assert.equal(discover(s, s.discoveries[0].serial, 0), true)
    }
    start(s)
    assert.equal(s.phase, 'fight')
  }
})
test('复读、剧毒咒钉、绿湖术阵、暴击追击和银钥', () => {
  const { s, b, c } = setup([3113, 3104, 3098, 3004])
  const [a, witch, lake, arrow] = c.f
  b.hand = [c.card(a.uid, 0), c.card(arrow.uid, 0)]
  c.play(0)
  c.play(0)
  assert.equal(b.stats.memoryUid, arrow.uid)
  c.cast(a, 2, 1, true)
  assert.ok(b.log.some((l) => l.text.includes('复读')))
  c.cast(witch, 2, 1, true)
  c.cast(lake, 2, 1, true)
  const stack = c.target.poison
  c.end()
  assert.ok(stack > 0 && c.target.poison >= stack)
  const nail = b.hand.findIndex((k) => k.slot === -7)
  assert.ok(nail >= 0)
  assert.equal(cost(s, b.hand[nail]), 0)
  c.play(nail)
  assert.equal(b.fx.name, '剧毒咒钉')
  const shots = b.stats['chase' + arrow.uid] || 0
  c.hit(arrow, c.target, 1, '术法', 1)
  assert.ok(b.stats['chase' + arrow.uid] > shots)
  b.silver = 100
  c.command()
  assert.equal(b.fx.clip, 'command')
})
test('所有 4 种律令仅在银钥满时生效', () => {
  for (const edict of [0, 1, 2, 3]) {
    const { s, b, c } = setup([3023, 3006, 3024, 3066])
    s.edict = edict
    b.silver = 99
    const before = structuredClone(s)
    c.command()
    assert.deepEqual(s, before)
    b.silver = 100
    c.command()
    assert.ok(b.silver < 100)
    if (edict === 0) {
      const copies = (hand: typeof b.hand) => hand.reduce((n, card) => n + card.base.length, 0)
      assert.equal(copies(b.hand), copies(before.b!.hand) + 2, '抽到的两张牌也可能立即合并')
      assert.equal(b.deck.length, before.b!.deck.length - 2)
    }
    if (edict === 1) assert.equal(b.ap, 12)
    if (edict === 2) assert.ok(b.shield >= b.max * 0.2)
    if (edict === 3) assert.ok(b.hand.every((card) => card.off >= 1))
  }
})
test('存档恢复后随机数、抽牌、伤害和结算一致', () => {
  const { s } = setup([3023, 3006, 3024, 3066], [3004, 3109, 3036, 3074])
  const copy = JSON.parse(JSON.stringify(s))
  for (let i = 0; i < 16; i++) {
    new Combat(s).auto()
    new Combat(copy).auto()
    assert.deepEqual(s, copy)
  }
})
test('战败后理智归零、最终首领重试和无尽模式', () => {
  const a = knownBoard(118)
  a.sanity = 1
  start(a)
  settle(a, false)
  advance(a)
  assert.equal(a.phase, 'lost')
  const s = knownBoard(102)
  s.wave = 25
  start(s)
  settle(s, false)
  advance(s)
  assert.equal(s.wave, 25)
  assert.equal(s.phase, 'prep')
  start(s)
  settle(s, true)
  advance(s)
  assert.equal(s.phase, 'won')
  advance(s)
  assert.equal(s.wave, 26)
  assert.equal(s.phase, 'prep')
  assert.ok(encounter(31)[0].max > encounter(6)[0].max)
})
test('每种阵容的守护、死抗和装备不会导致无限托管循环', () => {
  for (let i = 0; i < 96; i++) {
    const pool = Array.from({ length: 10 }, (_, j) => roster[(i * 3 + 7 * j) % roster.length].id)
    const { s, b } = setup(pool.slice(0, 4), pool.slice(4), 2, i * 25 + 33)
    s.buffs = [11 + (i % 12), 23 + (i % 10), 1 + (i % 10)]
    for (const u of units(s)) u.equip = ['CC', 'BB', 'DD']
    b.enemies.forEach((e) => {
      e.max = e.hp = 73000
      e.atk = 900
    })
    for (let j = 0; j < 1000 && s.phase === 'fight'; j++) new Combat(s).auto()
    assert.equal(s.phase, 'reward', '种子 ' + i)
    assert.ok(b.hp >= 0 && b.hp <= b.max && b.hand.length <= 8)
    assert.ok(b.enemies.every((e) => Number.isFinite(e.hp)))
    assert.ok(Object.values(b.meter).every((x) => x >= 0 && x <= 200))
  }
})
