// Two deliberate policies for the balance lab, both use the normal UI commands.
// "carry" pursues three-stars and equipment. "rush" spends on levels and high
// cost pairs. Neither reads the RNG or the player's eventual combat result.
import { capacity, frontMax, heroes, units, type Unit, type Game } from '../src/engine/model'
import { traitBanned } from '../src/engine/bans'
import { pickPrize } from '../src/engine/campaign'
import { spells } from '../src/data/spells'
import { traits } from '../src/data/rules'
import { availableRecipes, craftRecipe } from '../src/engine/crafting'
import {
  buy,
  canRecruit,
  cash,
  choose,
  discover,
  equip,
  experience,
  levelCap,
  move,
  refresh,
  refreshCost,
  reroll,
  sell,
  unequip,
} from '../src/engine/town'

export const plans = ['basic', 'casual', 'carry', 'rush'] as const
export type Strategy = (typeof plans)[number]
const cost = (id: number) => heroes[id].cost
const count = (u: Unit) => 3 ** (u.stars - 1)
const all = (s: Game) => units(s, 0, 20)
const copies = (s: Game, id: number) => all(s).reduce((n, u) => n + (u.id === id ? count(u) : 0), 0)
const items = [
  'CC',
  'BB',
  'DD',
  'EE',
  'AC',
  'AE',
  'BE',
  'CD',
  'DE',
  'AB',
  'AA',
  'CE',
  'BC',
  'BD',
  'GG',
  'AD',
  'AG',
  'BF',
  'BG',
  'CG',
  'CF',
  'EG',
  'AF',
  'FF',
  'FG',
]
const carryPriority = [
  17, 11, 24, 30, 25, 14, 23, 4, 29, 28, 12, 7, 16, 18, 26, 20, 9, 10, 22, 27, 19, 13, 3, 21, 8, 1, 6, 31,
]
const rushPriority = [
  23, 29, 25, 24, 30, 14, 4, 28, 11, 7, 12, 20, 26, 27, 10, 22, 16, 17, 13, 19, 18, 9, 21, 1, 3, 8, 31,
]
const index = (priority: (string | number)[], id: string | number) => {
  const i = priority.indexOf(id)
  return i === -1 ? priority.length : i
}
function draftPick(s: Game, style: Strategy) {
  const prefs = style === 'rush' ? rushPriority : carryPriority
  for (let i = 0; i < 3; i++) if (index(prefs, s.choices[i]) > 9) reroll(s, i)
  const pick = s.choices.map((v, i) => ({ i, score: index(prefs, v) })).sort((a, b) => a.score - b.score)[0]
  choose(s, pick.i, 1)
}

function synergyFit(s: Game, id: number, line: Unit[]) {
  if (line.some((u) => u.id === id)) return -2
  let value = 0
  const distinct = [...new Set(line.map((u) => u.id))]
  for (const t of heroes[id].traits) {
    if (traitBanned(s, t)) continue
    const n = distinct.filter((k) => heroes[k].traits.includes(t)).length
    if (traits[t][0].includes(n + 1)) value += 1.4
    else if (n) value += 0.32
  }
  return value
}
function gradeFront(u: Unit) {
  const h = heroes[u.id]
  // Prefer attacks that reach multiple opponents, with a small bonus for utility.
  const strength = spells[u.id].reduce(
    (n, p, i) =>
      n +
      ((p.power || 0) * (p.hits || 1) * (p.all ? 1.7 : 1) +
        (p.poison || 0) * 0.8 +
        (p.heal || 0) * 5 +
        (p.shield || 0) * 0.2 +
        (p.buff || 0) * 1.5) *
        (i === 2 ? 0.4 : 1),
    0,
  )
  return (
    h.atk * (u.stars === 3 ? 3.1 : u.stars === 2 ? 1.77 : 1) * (1.5 + strength / 6) + (h.cost === 5 ? 50 : 0)
  )
}
function sortedBoard(s: Game) {
  const pool = all(s)
  const front = frontMax(s)
  const max = Math.min(capacity(s), pool.length)
  const result: Unit[] = []
  while (result.length < max) {
    const scores = pool.map((u, i) => ({
      i,
      value:
        (result.length < front
          ? gradeFront(u) / 65
          : heroes[u.id].hp / 850 +
            cost(u.id) / 2 +
            u.stars * 0.7 +
            ([3024, 3047, 3052, 3074, 3087, 3113, 3114, 3146, 3156].includes(u.id) ? 1.4 : 0)) +
        synergyFit(s, u.id, result) * (result.length < front ? 0.5 : 1.2),
    }))
    scores.sort((a, b) => b.value - a.value)
    result.push(pool.splice(scores[0].i, 1)[0])
  }
  return result
}
function discard(s: Game) {
  const bench = units(s, 11, 20)
  if (!bench.length) return
  const field = units(s)
  const protect = (u: Unit) =>
    (field.some((x) => x.id === u.id) ? 9 : 0) + copies(s, u.id) + cost(u.id) + synergyFit(s, u.id, field)
  const worst = bench.sort((a, b) => protect(a) - protect(b))[0]
  sell(s, s.slots.indexOf(worst))
}
function collect(s: Game) {
  while (s.discoveries?.length) {
    const d = s.discoveries[0]
    const choices = d.options
      .map((id, i) => {
        const n = copies(s, id)
        return { id, i, score: (n >= 9 ? -10 : n % 3 === 2 ? 9 : n ? 4 : 0) + synergyFit(s, id, units(s)) }
      })
      .sort((a, b) => b.score - a.score)
    const best = choices.find((x) => canRecruit(s, x.id)) ?? choices[0]
    if (!canRecruit(s, best.id)) discard(s)
    if (!discover(s, d.serial, best.i)) throw Error('Failed to recruit')
  }
}

function deploy(s: Game) {
  const team = sortedBoard(s)
  const free = Array.from({ length: 20 }, (_, i) => i).filter((i) => i !== 4 || frontMax(s) === 5)
  for (let k = 0; k < team.length; k++) {
    const slot = free[k],
      from = s.slots.indexOf(team[k])
    if (from === slot) continue
    if (from >= 11 && !s.slots[slot] && units(s).length >= capacity(s)) {
      const j = s.slots.findIndex((u, i) => i < 11 && !!u && !team.includes(u))
      if (j >= 0) move(s, from, j)
    }
    move(s, s.slots.indexOf(team[k]), slot)
  }
}
function arm(s: Game) {
  for (const u of all(s)) while (u.equip.length) unequip(s, u, u.equip.length - 1)
  for (;;) {
    const plan = availableRecipes(s).sort((a, b) => index(items, a.code) - index(items, b.code))[0]
    if (!plan) break
    if (!craftRecipe(s, plan)) throw Error('Invalid recipe')
  }
  deploy(s)
  const team = units(s)
  const gifts = s.bag.filter((g) => g === '大' || g === '小')
  for (const item of gifts) {
    const options = team.filter(
      (u) => u.stars < 3 && (item === '大' || cost(u.id) <= 3) && canRecruit(s, u.id),
    )
    const u = options.find((u) => copies(s, u.id) % 3 === 2) ?? (s.wave >= 23 ? options[0] : undefined)
    const idx = s.bag.indexOf(item)
    if (!u || idx < 0 || !s.slots.includes(u)) continue
    equip(s, idx, u.uid)
    collect(s)
  }
  deploy(s)
  const priority = (code: string) => (code.startsWith('+') ? -1 : index(items, code))
  const targets = units(s)
  const kit = s.bag.filter((g) => g !== '小' && g !== '大').sort((a, b) => priority(a) - priority(b))
  for (const item of kit) {
    const u = targets.find((x) => x.equip.length < 3)
    if (!u) break
    equip(s, s.bag.indexOf(item), u.uid)
  }
}

export function manage(s: Game, style: Strategy, saveGold = false) {
  if (s.phase === 'draft') draftPick(s, style)
  collect(s)
  // Keep drafting, combining and equipping prizes, but stop shopping entirely.
  if (saveGold) return arm(s)
  const rush = style === 'rush'
  const late = s.wave >= 22
  const reserve = late ? Math.max(0, (24 - s.wave) * 10) : s.wave <= 4 ? 3 : s.wave <= 8 ? 14 : 32
  const target = rush
    ? s.wave <= 3
      ? 4
      : s.wave <= 6
        ? 6
        : levelCap(s)
    : s.wave <= 4
      ? 4
      : s.wave <= 9
        ? 5
        : s.wave <= 13
          ? 6
          : s.wave <= 18
            ? 7
            : 9
  const money = () => s.gold - reserve
  while (money() >= 4 && s.level < Math.min(target, levelCap(s))) experience(s)
  deploy(s)
  for (let pass = 0; pass < 40; pass++) {
    const snapshot = units(s)
    const ideas = s.shop
      .map((id, i) => {
        if (!id) return { id, i, score: -100 }
        const n = copies(s, id)
        const pair = n % 3 === 2
        const high = cost(id) >= 4
        const active = snapshot.find((u) => u.id === id)
        const score =
          (n >= 9 ? -100 : pair ? 15 : active ? 9 : n ? 6 : 0) +
          cost(id) * (rush ? 1.35 : 1) +
          synergyFit(s, id, snapshot) +
          Number(high)
        return { id, i, score }
      })
      .sort((a, b) => b.score - a.score)
    for (const { id, i, score } of ideas) {
      if (!id || s.gold < cost(id)) continue
      const vacancies = units(s).length < capacity(s)
      const n = copies(s, id)
      if (n >= 9) continue
      const pair = n % 3 === 2
      const teammate = units(s).some((u) => u.id === id)
      if (!vacancies && !pair && !teammate && score < (rush ? 6.5 : 6)) continue
      if (!vacancies && !pair && money() < cost(id) - 6) continue
      if (!canRecruit(s, id)) {
        if (!vacancies && !pair && score < 9) continue
        discard(s)
      }
      buy(s, i)
      collect(s)
      if (vacancies || pair) deploy(s)
    }
    if (!s.free && (money() < refreshCost(s) + 3 || s.wave <= 3 || pass >= (late ? 24 : rush ? 3 : 7))) break
    refresh(s)
  }
  arm(s)
}

export function takeLoot(s: Game, style: Strategy, saveGold = false) {
  const r = s.reward!
  if (r.choices) {
    const gold = r.choices.findIndex((p) => 'gold' in p)
    if (saveGold && gold >= 0) pickPrize(s, gold)
    else if (s.wave % 5 === 1 && s.wave >= 11) pickPrize(s, 2)
    else if (s.wave % 5 === 0 && style === 'rush' && s.wave <= 15) pickPrize(s, 1)
    else if (s.wave % 5 === 0 && s.wave === 20) pickPrize(s, 2)
    else {
      const i = r.choices.findIndex((p) => 'item' in p && 'CABE'.includes(p.item))
      if (i >= 0) pickPrize(s, i)
    }
  }
  if (s.vault > 0) cash(s, s.vault < 400 && s.wave < 21)
}
