import test from 'node:test'
import assert from 'node:assert/strict'
import { newGame } from '../src/engine/town'
import { Combat, start } from '../src/engine/battle'
import { rear, front, roster, heroes } from '../src/engine/model'
import { rearSkill } from '../src/engine/support'

test('60 名角色都有独立、可读的幕后技能，五费的技能与上阵羁绊分开', () => {
  const names = new Set<string>()
  for (const h of roster) {
    const skill = rearSkill(h.id)
    assert.ok(skill.name && skill.text && !skill.text.includes('五费专属羁绊'), h.name)
    assert.ok(!names.has(skill.name), skill.name)
    names.add(skill.name)
  }
  assert.equal(names.size, 60)
})

function team(ids: number[], attackers = [3023, 3006]) {
  const s = newGame(90)
  s.slots.fill(null)
  s.level = 10
  s.wave = 13
  const unit = (id: number) => ({ id, stars: 1, uid: s.next++, equip: [] })
  attackers.forEach((id, i) => (s.slots[i] = unit(id)))
  ids.forEach((id, i) => (s.slots[5 + i] = unit(id)))
  start(s)
  return { s, b: s.b!, c: new Combat(s), f: front(s), r: rear(s) }
}

test('幕后开场盾和回合治疗有来源、实数和触发时机，备战角色不参与', () => {
  const {
    s,
    b,
    c,
    r: [glass, balloon],
  } = team([3031, 3024])
  const shield = 269 // 1,870 生命 × 12% 开场盾 × 两人守护的 1.2 倍
  assert.equal(b.shield, shield)
  assert.equal(b.assists?.[glass.uid].shield, shield)
  assert.ok(!b.assists?.[balloon.uid])
  s.slots[11] = { id: 3047, stars: 1, uid: s.next++, equip: [] }
  b.hp -= 200
  b.enemies.forEach((e) => (e.intent = 1))
  c.end()
  assert.equal(b.assists?.[balloon.uid].healing, Math.round(b.max * 0.06))
  assert.ok(b.log.some((l) => l.text.includes(heroes[3024].name) && l.text.includes('幕后')))
  assert.ok(!b.assists?.[s.slots[11]!.uid])
  assert.deepEqual(b.fx.assists, [balloon.uid])
})

test('五费幕后 · 极昼在第二张牌放电，灯舟在首次仪式追伤，金衡只在首杀派奖', () => {
  const { s, b, c, f } = team([3086, 3128, 3156], [3023, 3024])
  const [lucy, ferry, coin] = rear(s)
  b.enemies.forEach((e) => {
    e.max = e.hp = 10000
    e.shield = 0
  })
  c.play(0)
  assert.equal(b.damage[lucy.uid] || 0, 0)
  c.play(0)
  assert.equal(b.damage[lucy.uid], 211)
  b.ap = 4
  c.play(0)
  assert.equal(b.damage[lucy.uid], 211)
  b.meter[f[0].uid] = 200
  c.ritual(f[0].uid)
  assert.equal(b.damage[ferry.uid], 261)
  b.meter[f[0].uid] = 200
  c.ritual(f[0].uid)
  assert.equal(b.damage[ferry.uid], 261)
  // Stay below the separate 享乐宝库 damage payout.
  b.stats.gilt = 0
  b.enemies.forEach((e) => {
    e.hp = 100
  })
  const gold = s.gold
  c.raw(f[0], b.enemies[0], 20000, '测试')
  assert.equal(s.gold, gold + 2)
  c.raw(f[0], b.enemies[1], 20000, '测试')
  assert.equal(s.gold, gold + 2)
  assert.ok(b.assists?.[coin.uid])
})

test('五费幕后 · 回合充能与合卡返算力，首击挡伤，濒危只救一次', () => {
  const { b, c, f, r } = team([3114, 3146, 3048, 3120], [3006, 3018])
  assert.ok(b.meter[f[0].uid] >= 20)
  assert.ok(b.assists?.[r[1].uid])
  b.hand = [c.card(f[0].uid, 0), c.card(f[0].uid, 0), c.card(f[1].uid, 0), c.card(f[1].uid, 0)]
  b.turnBuff.margin = 0 // Exercise the first merge independently of natural opening pairs.
  const ap = b.ap
  c.merge()
  assert.equal(b.ap, ap + 1)
  b.shield = 0
  c.hurt(10, b.enemies[0])
  const after = b.shield
  assert.ok(after > 0)
  c.hurt(10, b.enemies[0])
  assert.equal(b.shield, after - 10)
  b.shield = 0
  b.hp = 100
  c.hurt(10, b.enemies[0])
  assert.equal(b.hp, 90 + Math.round(b.max * 0.18))
  b.hp = 100
  c.hurt(10, b.enemies[0])
  assert.equal(b.hp, 90)
  for (const u of r) assert.ok(b.assists?.[u.uid], heroes[u.id].name)
})

test('幕后技只在条件成立时登记，启示未激活的透镜不能虚报充能', () => {
  const off = team([3028], [3023, 3006])
  assert.equal(off.b.assists?.[off.r[0].uid], undefined)
  const crowded = team([3028, 3113, 3018, 3083], [3006, 3023])
  assert.equal(crowded.b.domains.启示, undefined)
  assert.equal(crowded.b.assists?.[crowded.r[0].uid], undefined)
  const on = team([3028, 3113, 3018, 3083], [3066, 3023])
  for (const u of on.r) assert.ok(on.b.assists?.[u.uid], heroes[u.id].name)
  assert.ok(on.b.domains.启示 >= 3)
  const hit = team([3006, 3097], [3018, 3030])
  hit.b.enemies[0].hp = hit.b.enemies[0].max = 40000
  // At wave 13 the damage below 60% health is reduced on the opening turn.
  hit.c.raw(hit.f[0], hit.b.enemies[0], 20500, '测试')
  assert.equal(hit.b.assists?.[hit.r[0].uid], undefined)
  hit.c.raw(hit.f[0], hit.b.enemies[0], 2500, '跨过半血')
  assert.ok(hit.b.damage[hit.r[0].uid] > 0)
  assert.ok(hit.b.assists?.[hit.r[0].uid])
  const before = hit.b.damage[hit.r[1].uid] || 0
  hit.b.hand = [hit.c.card(hit.f[0].uid, 1), hit.c.card(hit.f[0].uid, 1)]
  hit.c.merge()
  assert.ok(hit.b.damage[hit.r[1].uid] > before)
  assert.ok(hit.b.assists?.[hit.r[1].uid])
})

test('联动支援有实际来源，治疗、护盾和分摊计入各自幕后记录', () => {
  const { b, c, r, f } = team([3109, 3105, 3052, 3080, 3030, 3023], [3006, 3143])
  b.hp = b.max - 600
  c.followed(f[0])
  assert.ok(b.assists?.[r[0].uid]?.healing)
  assert.ok(b.assists?.[r[1].uid])
  c.burn(0.01)
  assert.ok(b.assists?.[r[4].uid]?.shield)
  assert.ok(b.assists?.[r[2].uid]?.shield)
  b.shield = 0
  c.hurt(120, b.enemies[0])
  assert.ok(b.assists?.[r[3].uid]?.prevented)
  b.hand = [c.card(f[0].uid, 0)]
  c.play(0)
  assert.ok(b.assists?.[r[5].uid])
})

test('中毒与电场两组幕后技按实战时机发声', () => {
  const poison = team([3009, 3098, 3104], [3018, 3023])
  poison.b.enemies[0].poison = 12
  poison.c.end()
  for (const u of poison.r) assert.ok(poison.b.assists?.[u.uid], heroes[u.id].name)
  const electric = team([3107, 3074, 3036], [3143, 3086])
  electric.b.hand = [electric.c.card(electric.f[0].uid, -1)]
  electric.c.play(0)
  electric.c.field('电能', 100)
  for (const u of electric.r) assert.ok(electric.b.assists?.[u.uid], heroes[u.id].name)
})
