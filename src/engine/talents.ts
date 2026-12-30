import { startingLife, volleyLimit } from './limits'
import type { Combat } from './battle'
import { battleCoins } from './economy'
import type { Card, Enemy, Unit } from './model'
import { byUid, heroes, pick } from './model'
import type { Spell } from '../data/spells'
import { atk } from './town'
import { turnAssists } from './assists'

function grow(record: Record<string, number>, key: string, amount: number) {
  return (record[key] = (record[key] || 0) + amount)
}
export function improvisation(c: Combat, count: number, crit = false) {
  const { t, b, s } = c
  if (count > 0 && c.alive.length && c.support(3108))
    c.assist(3108, '即兴咒语 · 增伤 ' + Math.round(30 * c.amp) + '%')
  count = Math.min(count, volleyLimit)
  const multiplier =
    ((t.启示 >= 6 ? 0.35 : 0.52) + (b.stats.improv || 0)) * (1 + 0.3 * c.support(3108)) * (crit ? 1.5 : 1)
  for (let i = 0; i < count && c.alive.length; i++) {
    const targets = t.启示 >= 6 ? c.alive : [pick(s, c.alive)]
    for (const enemy of targets) c.raw(c.lead, enemy, atk(s, c.lead) * multiplier, '即兴咒语', '', crit, true)
  }
  if (count > 0) {
    const names = (b.fx.fields ??= [])
    if (!names.includes('启示')) names.push('启示')
  }
}
function interrupt(e?: Enemy) {
  if (e && e.hp && (e.intent === 2 || e.intent === 4)) e.intent = 0
}
export const negative = (e: Enemy) =>
  [e.frail, e.weak, e.expose, e.poison, e.stun, e.burn].filter(Boolean).length

// 燃烧计剩余回合，和薪血技能支付的生命分开。点燃只延长持续时间。
export function ignite(e: Enemy, turns: number) {
  e.burn = Math.min(4, (e.burn || 0) + turns)
}
function widenHealth(c: Combat, amount: number) {
  const { b } = c
  const base = startingLife(b)
  const n = Math.min(Math.round(base * amount), Math.round(base * 0.35) - (b.stats.growth || 0))
  if (n <= 0) return
  grow(b.stats, 'growth', n)
  b.max += n
  c.heal(n)
}

// State belonging to the whole fight lives in stats. Short buffs expire at nextTurn.
export function prepareSpell(c: Combat, u: Unit, p: Spell, slot: number, rank: number, over: boolean) {
  const { b, s } = c,
    { stats: a, turnBuff: f } = b
  const id = u.id,
    ult = slot === 2,
    target = c.target
  switch (id) {
    case 3023:
      if (ult && f.buff) for (const e of c.alive) e.expose = Math.max(e.expose, 2)
      break
    case 3024:
      if (over) p.counter = 1
      break
    case 3030:
      if (slot === 1) interrupt(target)
      if (ult) for (const e of c.alive) interrupt(e)
      if (over) c.field('薪血', 40)
      break
    case 3028:
      if (over) grow(f, 'extraNotes', 3)
      break
    case 3031:
      if (over) f.bulwark = 1
      break
    case 3020:
      if (over) for (const e of c.alive) if (s.wave % 5 || e !== b.enemies[0]) e.stun = 1
      break
    case 3036:
      if (over) p.charge = 50
      break
    case 3018:
      if (over) p.melt = true
      break
    case 3035:
      if (slot === 0 && b.turn === 1) p.power! += 0.4
      if (over) grow(f, 'ritual', 0.2)
      break
    case 3013:
      if (slot === 1) grow(f, 'precision', 0.12)
      if (ult) for (const e of c.alive) interrupt(e)
      if (over) p.frail = 2
      break
    case 3033:
      if (p.charge && !('电能' in b.domains)) p.shield = p.charge / 10
      if (slot === 1 && a.volt) p.power! += 0.45
      if (over) for (const e of c.alive) e.voltage = Math.max(e.voltage || 0, 2)
      break
    case 3045:
      if (slot === 1 && b.hp < b.max / 2) p.defend = 0.18
      if (over) p.heal = 0.05
      break
    case 3143:
      if (over) {
        b.ap++
        for (const e of c.alive) e.voltage = 3
      } else if (slot === 0 && target) target.voltage = 1
      break
    case 3047:
      if (slot === 0) c.field('薪血', 15)
      if (over) grow(f, 'resist', 20)
      break
    case 3052:
      if (over) f.riposteAll = 1
      break
    case 3025:
      if (slot === 1) for (const e of c.alive) interrupt(e)
      if (ult) f.dodge = over ? c.alive.length : 1
      break
    case 3063:
      if (slot === 0 && target) target.shield = 0
      if (ult) {
        grow(f, 'ritual', 0.35)
        if (over) f.upgrade = 2
      }
      break
    case 3037:
      if (slot === 0 && target) target.shield = 0
      if (over) {
        grow(f, 'buff', 0.5)
        a.prayer = 2
      }
      break
    case 3074:
      if (ult) grow(f, 'precision', 0.25)
      break
    case 3004:
      if (slot === 1) p.all = true
      break
    case 3041:
      if (slot === 0 && rank > 1) p.crit = 0.3
      if (ult && target?.frail) p.crit = 0.7
      if (over) p.insight = 3
      break
    case 3043:
      if (ult && b.shield) p.follow = 1
      if (over) p.shield = 2.4
      break
    case 3071:
      if (slot === 0 && b.turn % 2) p.poison = 3
      if (slot === 1) {
        if (b.turn % 2) p.weak = 2
        else p.poison = 2
      }
      if (ult && b.turn >= 3) p.power! += 0.8
      if (over) p.melt = true
      break
    case 3010:
      if (slot === 0 && target) target.shield = 0
      if (ult)
        for (const e of c.alive) {
          interrupt(e)
          if (over) e.shield = 0
        }
      break
    case 3066:
      if (slot === 0) {
        grow(a, 'eureka', 2)
        c.raw(u, target, atk(s, u) * 0.45, '灵光', '', false, true)
      }
      if (slot === 1) f.formula = 1
      if (ult) {
        a.enlightened = u.uid
        for (let j = 0; j < (over ? 2 : 1); j++)
          for (const e of c.alive) c.raw(u, e, atk(s, u) * 1.35, '补充公式', '', false, true)
      }
      break
    case 3083:
      if (slot !== 0 && a.wine) {
        grow(f, 'precision', 0.08 * Math.min(3, a.wine))
        grow(f, 'crit', 0.1 * Math.min(3, a.wine))
      }
      break
    case 3097:
      if (slot === 0 && target) target.mark = 2
      if (ult) a.sharpshooter = u.uid
      break
    case 3107:
      if (slot === 0) f.chant = u.uid
      if (slot === 1) f.conductive = 0.3
      if (ult && '电能' in b.domains) a.volt = c.t.电能 >= 6 ? 3 : 2
      if (over) f.discount = 2
      break
    case 3088:
      if (ult) {
        a.blood = u.uid
        a.bloodPower = over ? 2 : 1
      }
      break
    case 3098:
      if (slot === 1 && target)
        p.poison = 2 + [target.frail, target.weak, target.expose, target.stun].filter(Boolean).length * 2
      if (ult) a.lake = over ? 3 : 2
      break
    case 3062:
      if (slot === 0) {
        c.energy(u, 30)
        interrupt(target)
      }
      break
    case 3080:
      if (slot === 0) f.empathy = 0.4
      if (slot === 1) grow(f, 'buff', Math.min(1, (a.empathy || 0) / b.max))
      break
    case 3051:
      p.power! *= 1 + 0.1 * Math.min(3, b.turn - 1)
      if (over) p.clean = true
      break
    case 3003:
      if (slot === 0 && target?.weak) p.power! += 0.62
      if ((ult || (slot === 1 && rank > 1)) && target && (s.wave % 5 || target !== b.enemies[0]))
        target.stun = 1
      if (over) p.expose = 2
      break
    case 3073:
      if (slot === 0 && target) ignite(target, 2)
      if (slot === 1) for (const e of c.alive) ignite(e, 1)
      if (ult && target?.burn) {
        p.power! += 0.48 * target.burn
        p.crit! += 0.1 * target.burn
      }
      if (over) p.follow = 2
      break
    case 3082:
      if (slot === 0 && b.shield) c.energy(u, 18)
      if (slot === 1 && b.hp < b.max / 2) p.heal = 0.2
      if (over) p.heal = 0.06
      break
    case 3105:
      if (slot === 0 && grow(a, 'windStacks', 1) <= 4) grow(a, 'follow', 0.12)
      if (ult) a.wind = u.uid
      if (over) {
        f.doubleFollow = 1
        p.draw = 2
      }
      if (!ult && a.wind === u.uid) p.all = true
      break
    case 3109:
      if (slot === 0 && target) target.shell = u.uid
      if (over) {
        p.follow = 4
        c.protect(b.max * 0.38)
      }
      break
    case 3104:
      if (slot === 0) a.ancient = 1
      if (slot === 1 && rank < 2) p.melt = false
      if (ult) {
        a.witch = u.uid
        if (over) a.virulent = 1
      }
      break
    case 3056:
      if (over) p.melt = true
      break
    case 3108:
      if (slot === 0 && grow(a, 'preludes', 1) <= 3) grow(a, 'improv', 0.1)
      if (slot === 1) f.quartet = 1
      if (ult) {
        const spent = Math.min(over ? 24 : 32, 2 * Math.floor((b.domains.启示 || 0) / 2))
        if (spent) b.domains.启示 -= spent
        improvisation(c, Math.max(4, spent / 2) * (over ? 2 : 1), over)
      }
      break
    case 3113:
      if (slot === 0) f.record = 1
      if (ult && a.memoryUid) {
        const actor = byUid(s, a.memoryUid)
        if (actor) {
          c.log('重现 · 复读 ' + heroes[actor.id].skills[a.memorySlot].name)
          for (let i = 0; i < 2 && c.alive.length; i++) c.cast(actor, a.memorySlot, a.memoryRank)
        }
      }
      break
    case 3125:
      if (slot === 0) widenHealth(c, 0.045)
      if (ult) widenHealth(c, 0.12)
      if (over) {
        c.token(-2)
        c.token(-2)
      }
      break
    case 3084:
      if (slot === 0 && target) target.bone = u.uid
      if (slot === 1) p.expose = 2
      if (ult) {
        a.boneZone = u.uid
        a.boneFury = Number(over)
      }
      break
    case 3094:
      if (slot === 0 && target) target.burn = 2
      if (slot === 1) f.riposteAll = 1
      if (ult && p.power) p.power *= 2 - b.hp / b.max
      break
    case 3087:
      if (slot === 0) {
        const main = c.lead.uid
        f['rate' + main] = 0.4
        f['focus' + main] = 0.5
        const card = b.hand.find((x) => x.uid === main && x.slot >= 0 && x.rank < 3)
        if (card) {
          card.rank++
          c.promoted(card)
        }
      }
      if (ult) a.rusalka = u.uid
      break
    case 3053:
      if (slot === 0) grow(f, 'precision', 0.15)
      if (ult) grow(f, 'crit', 0.25)
      if (over) p.heal = 0.075
      break
    case 3065:
      if (slot === 0 && target) {
        target.mark = 2
        if (rank >= 2) p.insight = 3
      }
      if (slot === 1 && rank >= 2) p.power! += 0.38
      if (slot === 1 && target?.mark) p.energy = 15
      if (ult && target?.mark) p.power! += 0.6
      if (over) p.cards = 3
      break
    case 3079:
      if (ult && target) p.power! += Math.min(4, negative(target)) * 0.6
      if (over) p.cards = 2
      break
    case 3081:
      if (slot === 1 && c.alive.some((e) => e.burn)) p.defend = 0.18
      if (ult && target?.burn) grow(f, 'ritual', 0.18)
      if (slot === 0 || ult) for (const e of c.alive) ignite(e, 2)
      if (over) p.frail = 2
      break
    case 3128:
      if (slot === 0) a.execute = Math.max(0.2, a.execute || 0)
      break
    case 3156:
      if (slot === 0) {
        const card = b.hand.filter((x) => x.slot >= 0).sort((x, y) => x.rank - y.rank)[0]
        if (card) {
          c.recycle(card)
          b.hand.splice(b.hand.indexOf(card), 1)
          c.token(-4)
          battleCoins(s, 'treasury')
        }
      }
      if (slot === 1 && target) target.gilded = 1
      break
    case 3146:
      if (slot === 1) p.field = 100
      break
  }
}

export function finishCard(c: Combat, card: Card, rank: number) {
  const { b, s } = c,
    { turnBuff: f, stats: a } = b
  if (card.slot >= 0) {
    if (f.record) {
      a.memoryUid = card.uid
      a.memorySlot = card.slot
      a.memoryRank = rank
    }
    a['played' + card.uid] = b.turn
  }
  if (f.quartet) c.field('启示', 2)
  const shooter = byUid(s, a.sharpshooter)
  if (shooter && rank > 1) c.hit(shooter, c.target, 1.1, '追击')
  const blood = byUid(s, a.blood)
  if (blood && c.alive.length) {
    c.burn(0.05)
    for (const e of c.alive) {
      const value = c.hit(blood, e, 0.66 * a.bloodPower, '追击')
      if (a.bloodPower === 2) c.heal(value * 0.2)
    }
  }
  const zone = byUid(s, a.boneZone)
  if (zone && a.boneFury) c.raw(zone, c.target, atk(s, zone) * 1.05, '骨相术阵', '', false, true)
}
export function onTurn(c: Combat) {
  const { b } = c,
    { stats: a } = b
  turnAssists(c)
  if (a.boneZone) c.allEnergy(20)
  if (a.witch) c.token(-7)
  if (a.rusalka) c.token(-8)
  for (const card of b.hand) {
    const u = byUid(c.s, card.uid)
    if (card.slot < 0 || !u) continue
    if (a.wind === card.uid) card.off = 2
    if (u.id === 3063 && b.turn > 1 && (a['played' + card.uid] || 0) < b.turn - 1 && card.rank < 3) {
      card.rank++
      c.promoted(card)
    }
  }
}
export function onHit(c: Combat, u: Unit, e: Enemy, crit: boolean, kind: string) {
  const { s, b } = c
  if (crit && !b.turnBuff.tooth && c.support(3053) && c.f.includes(u)) {
    b.turnBuff.tooth = 1
    const healing = c.heal(b.max * 0.06 * c.amp)
    c.assist(3053, healing ? '首次暴击 · 回复 ' + healing : '首次暴击 · 生命已满', { healing })
  }
  if (!e.hp) return
  const caster = byUid(s, e.bone || 0)
  if (caster && heroes[u.id].damage === '现实')
    c.raw(caster, e, atk(s, caster) * 0.44, '骨相', '', false, true)
  const shell = byUid(s, e.shell || 0)
  if (shell && shell.uid !== u.uid) {
    c.heal(b.max * 0.02)
    c.raw(shell, e, atk(s, shell) * 0.5, '贝壳', '', false, true)
  }
  if (b.turnBuff.formula) c.raw(u, e, atk(s, u) * 0.36, '递推', '', false, true)
  if (b.stats.lake) c.poison(e, 2)
  if (e.gilded) grow(b.stats, 'melt', atk(s, u) * 0.5)
  if (e.voltage && heroes[u.id].traits.includes('电能') && !s.bans?.includes('电能'))
    c.raw(u, e, atk(s, u) * 0.18 * e.voltage, '感电', '', false, true)
  if (crit && u.id === 3004 && kind === '术法') c.hit(u, e, 0.95, '追击')
}
