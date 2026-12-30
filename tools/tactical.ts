// A second player model for testing manual choices. It can only use the
// displayed hand, gauges, enemy health, afflatus and intent. No draw-pile
// order, random seed, damage rolls or future states are examined.
import { spells } from '../src/data/spells'
import {
  attackAffinity,
  canCommand,
  canMerge,
  cost,
  moveCost,
  playRank,
  ritualReady,
  spellScale,
  type Combat,
} from '../src/engine/battle'
import { intent } from '../src/engine/encounter'
import { has, type Unit } from '../src/engine/model'
import { atk } from '../src/engine/town'

export type InputStats = {
  plays: number
  aims: number
  slides: number
  commands: number
  interrupts: number
  rituals: number
  passes: number
}
export const counters = (): InputStats => ({
  plays: 0,
  aims: 0,
  slides: 0,
  commands: 0,
  interrupts: 0,
  rituals: 0,
  passes: 0,
})

export function tactical(c: Combat, stats: InputStats) {
  const { s, b, f, t } = c
  if (b.arrivals?.length) return c.awaken()
  const { hand, turnBuff } = b
  const finish = () => {
    stats.passes++
    c.end()
  }
  if (turnBuff.played >= 20 || turnBuff.moves >= 12) return finish()
  const foes = b.enemies.flatMap((e, i) => {
    if (e.hp <= 0) return []
    const m = intent(s, e)
    return [{ e, i, power: m.kind === 1 ? 0 : m.count * m.value, bulk: e.hp + e.shield }]
  })
  const risk = foes.reduce((n, a) => n + a.power, 0) > b.hp + b.shield
  const boss = b.enemies[0]
  const rain = s.wave % 25 === 0 && !!boss?.hp && boss.intent === 2 && intent(s, boss).kind !== 5
  const reserve = s.wave % 25 === 0 && !!boss?.hp && boss.phase < 2 && !rain
  const key = canCommand(b)
  const ready = f.filter((u) => ritualReady(b, u.uid, t.仪式 >= 8))
  const useKey = () => {
    stats.commands++
    if (rain) stats.interrupts++
    c.command()
  }
  if (rain && key && !ready.length) return useKey()

  // Focus an attacker we can eliminate, prioritising satellites on the second
  // boss. Use the caster's actual affinity. The estimate deliberately ignores
  // hidden random hits; it never simulates a candidate or rewinds the game.
  function bestTarget(u: Unit, slot: number, estimate: number) {
    let top = -Infinity,
      target = 0
    for (const { e, i, power, bulk } of foes) {
      const hit = estimate * attackAffinity(u.id, e)
      const score =
        (hit >= bulk && power ? 4 : 0) +
        (s.wave % 25 === 10 && i !== 0 ? 2 : 0) +
        Math.min(2, hit / Math.max(1, bulk)) +
        (power / b.max) * 3 +
        attackAffinity(u.id, e) +
        (slot >= 0 && spells[u.id][slot]?.stun && power ? 1 : 0)
      if (score > top) {
        top = score
        target = i
      }
    }
    return target
  }
  const cast = ready.sort((a, d) => atk(s, d) - atk(s, a))[0]
  const ritual = () => {
    const p = spells[cast.id][2]
    stats.rituals++
    if (rain) stats.interrupts++
    return c.ritual(cast.uid, bestTarget(cast, 2, atk(s, cast) * (p.power || 0) * (p.hits || 1)))
  }
  if (rain && cast) return ritual()
  if (cast && (!reserve || ready.length > 1 || key)) return ritual()

  // On a turn with free movement, use a real same-rank pair, not an
  // arbitrary drag. Pay for a merge only when it will unlock an action.
  const slide = moveCost(s)
  for (let i = 0; i < hand.length; i++) {
    const x = hand[i]
    if (x.slot < 0 || x.rank >= 3) continue
    const meter = b.meter[x.uid] || 0
    if (slide && (b.ap < 2 || (!(meter >= 80 && meter < 100) && b.silver < 70))) continue
    for (let j = i + 2; j < hand.length; j++)
      if (canMerge(s, x, hand[j])) {
        stats.slides++
        return c.move(j, i)
      }
  }
  const affordable = hand.filter((x) => x.slot !== -1 && cost(s, x) <= b.ap)
  if (key && (!reserve || cast || risk)) {
    if (s.edict === 0 && hand.length <= 6) return useKey()
    if (s.edict === 1 && (b.ap < 2 || f.some((u) => b.meter[u.uid] >= 75))) return useKey()
    if (s.edict === 2 && (risk || foes.some((a) => a.power > b.shield))) return useKey()
    if (s.edict === 3 && hand.length >= 3 && !affordable.some((x) => cost(s, x) === 0)) return useKey()
  }
  let best = -1,
    score = -1,
    target = b.target
  for (const [i, x] of hand.entries()) {
    const price = cost(s, x)
    if (price > b.ap) continue
    const u = f.find((v) => v.uid === x.uid)
    if (!u) continue
    const p = spells[u.id][x.slot]
    const rank = playRank(s, x)
    const raw = p ? atk(s, u) * (p.power || 0) * (p.hits || 1) * spellScale(s, x.slot, rank, false) : 0
    const aim = bestTarget(u, x.slot, raw)
    const connecting = i > 0 && i < hand.length - 1 && canMerge(s, hand[i - 1], hand[i + 1])
    const direct = p
      ? raw * attackAffinity(u.id, b.enemies[aim]) * (p.all ? 1 + 0.7 * (foes.length - 1) : 1)
      : 0
    const utility = p
      ? ((p.poison || 0) * 0.6 +
          (p.follow || 0) +
          (p.shield || 0) * (risk ? 1.7 : 0.22) +
          (p.heal || 0) * (b.hp < 0.55 * b.max ? 30 : 1) +
          (p.buff || 0) * b.ap * 4 +
          (p.mana || 0) * 2 +
          (p.draw || 0) * 0.55 +
          (p.frail || 0) * 6 +
          (p.expose || 0) * 6 +
          (p.stun || 0) * (risk ? 5 : 1)) *
        atk(s, u)
      : x.slot === -1
        ? s.wave % 25 === 15
          ? 120
          : 0
        : 700
    const priority =
      (direct + utility + 100 * Number(connecting) + 110 * Number((b.meter[x.uid] || 0) >= 80)) /
        (price || 0.72) +
      (has(s, 30) && [0, 3].includes(turnBuff.played) && p ? 250 : 0)
    if (priority > score) {
      best = i
      score = priority
      target = aim
    }
  }
  if (best >= 0 && score > 0) {
    if (b.target !== target) stats.aims++
    stats.plays++
    b.target = target
    return c.play(best)
  }
  if (cast) return ritual()
  if (key && !reserve && (s.edict === 0 || s.edict === 1 || (s.edict === 3 && hand.length))) return useKey()
  return finish()
}
