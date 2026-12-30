import type { Combat } from './battle'
import { byUid, heroes, type Enemy } from './model'
import { atk } from './town'

// Run each named passive only once even if the bench has two copies. Buffs use
// the same multiplier as other assists. Duration and number of cards stay fixed.
export function turnAssists(c: Combat) {
  const { b, s, amp } = c
  const back = (id: number) => c.back.find((u) => u.id === id)
  const strongest = (attribute: 'hp' | 'atk' | 'shield', canStun = false) =>
    c.alive.reduce<Enemy | undefined>((best, enemy) => {
      if (canStun && s.wave % 5 === 0 && enemy === b.enemies[0]) return best
      return !best || enemy[attribute] > best[attribute] ? enemy : best
    }, undefined)
  const even = !(b.turn % 2)
  if (b.turn === 1 && back(3035)) {
    c.allEnergy(12 * amp)
    c.assist(3035, '前线基础激情 +' + Math.round(12 * amp) + '%')
  }
  if (back(3013)) {
    const e = strongest('atk')
    if (e) {
      e.weak = Math.max(1, e.weak)
      c.assist(3013, e.name + ' · 虚弱')
    }
  }
  const signal = back(3033)
  if (signal) {
    if ('电能' in b.domains) {
      c.field('电能', 12 * amp)
      c.assist(3033, '电场基础充能 +' + Math.round(12 * amp))
    } else {
      const shield = c.protect(atk(s, signal) * 2.5 * amp)
      c.assist(3033, '信号屏障 +' + shield, { shield })
    }
  }
  if (back(3045) && !b.stats.stunt && b.hp < b.max * 0.6) {
    b.stats.stunt = 1
    const shield = c.protect(b.max * 0.15 * amp)
    c.assist(3045, '替身护盾 +' + shield, { shield })
  }
  if (back(3041)) {
    const card = b.hand.find((x) => {
      const u = byUid(s, x.uid)
      return x.slot >= 0 && x.rank < 3 && u && heroes[u.id].affinity === heroes[3041].affinity
    })
    if (card) {
      card.rank++
      c.promoted(card)
      c.assist(3041, '星灵感手牌升阶')
    }
  }
  const diamond = back(3043)
  if (diamond && even) {
    const shield = c.protect(atk(s, diamond) * 2.5 * amp)
    c.assist(3043, '护盾 +' + shield, { shield })
  }
  if (back(3071)) {
    const e = strongest('hp')
    if (e) {
      if (even) e.frail = Math.max(e.frail, 1)
      else c.poison(e, 3 * amp)
      c.assist(3071, e.name + (even ? ' · 易伤' : ' · 中毒'))
    }
  }
  if (back(3010)) {
    const e = strongest('shield')
    if (e?.shield) {
      const value = Math.min(e.shield, Math.round(300 * amp))
      e.shield -= value
      const before = b.silver
      c.key(12 * amp)
      c.assist(3010, e.name + ' · 护盾 −' + value + ' · 银钥 +' + (b.silver - before))
    }
  }
  if (back(3051) && b.turn > 1 && b.hp < b.max) {
    const healing = c.heal((b.max - b.hp) * 0.12 * amp)
    c.assist(3051, '已损生命回复 +' + healing, { healing })
  }
  if (even && back(3003)) {
    const e = strongest('atk', true)
    if (e) {
      e.stun = 1
      c.assist(3003, e.name + ' · 石化')
    }
  }
  const boxer = back(3073)
  if (boxer) {
    const e = strongest('hp')
    if (e) {
      const chase = !!e.burn
      c.assist(3073, e.name + (chase ? ' · 追击并续燃' : ' · 点燃'))
      if (chase) c.hit(boxer, e, 0.8 * amp, '追击')
      e.burn = Math.max(e.burn || 0, 2)
    }
  }
  const river = back(3082)
  if (river && b.hp < b.max / 2) {
    const healing = c.heal(0.08 * b.max * amp)
    const shield = c.protect(1.5 * atk(s, river) * amp)
    c.assist(3082, '治疗 +' + healing + ' · 护盾 +' + shield, { healing, shield })
  }
  if (back(3065)) {
    const e = strongest('hp')
    if (e) {
      e.mark = Math.max(e.mark || 0, 1)
      c.assist(3065, e.name + ' · 标记')
    }
  }
  if (back(3079)) {
    const i = b.hand.findIndex((card) => card.slot === -1)
    if (i >= 0) {
      b.hand.splice(i, 1)
      c.draw(1)
      c.assist(3079, '移除 1 张杂讯 · 补抽一张')
    } else {
      const before = b.silver
      c.key(10 * amp)
      c.assist(3079, '银钥 +' + (b.silver - before))
    }
  }
  if (back(3081)) {
    const e = strongest('hp')
    if (c.alive.some((enemy) => enemy.burn)) {
      b.turnBuff.crit = (b.turnBuff.crit || 0) + 0.25 * amp
      c.assist(3081, '本回合暴伤 +' + Math.round(25 * amp) + '%')
    } else if (e) {
      e.burn = 2
      c.assist(3081, e.name + ' · 点燃')
    }
  }
}
