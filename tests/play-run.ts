import assert from 'node:assert/strict'
import { front, heroes, units, type Game } from '../src/engine/model'
import { emblemBanned, traitBanned } from '../src/engine/bans'
import { defaultDifficulty, type Difficulty } from '../src/engine/difficulty'
import {
  newGame,
  deployBench,
  move,
  combine,
  buy,
  atk,
  choose,
  equip,
  advance,
  experience,
  refresh,
  sell,
  discover,
  canRecruit,
} from '../src/engine/town'
import { start, Combat } from '../src/engine/battle'
export function giftDecision(s: Game) {
  const d = s.discoveries![0]
  const lineup = units(s, 0, 20)
  const ranks = d.options
    .map((id, index) => ({
      index,
      id,
      score:
        lineup.filter((u) => u.id === id && u.stars === 1).length * 10 +
        heroes[id].traits.filter(
          (t) => !traitBanned(s, t) && units(s).some((u) => heroes[u.id].traits.includes(t)),
        ).length,
    }))
    .sort((a, b) => b.score - a.score)
  const best = ranks.find((r) => canRecruit(s, r.id))
  if (best) return { serial: d.serial, index: best.index, id: best.id, sale: -1 }
  const bench = s.slots
    .slice(11)
    .map((u, i) => ({ i: i + 11, value: u ? heroes[u.id].cost * 3 ** (u.stars - 1) : 0 }))
    .sort((a, b) => a.value - b.value)
  return { serial: d.serial, index: -1, id: 0, sale: bench[0].i }
}
function gifts(s: Game) {
  for (let guard = 0; s.discoveries?.length; guard++) {
    assert.ok(guard < 50)
    const action = giftDecision(s)
    if (action.sale >= 0) sell(s, action.sale)
    else {
      assert.ok(discover(s, action.serial, action.index))
      const idx = s.slots.findIndex((u, i) => i >= 11 && u?.id === action.id)
      if (idx >= 0 && units(s).length < s.level)
        move(
          s,
          idx,
          s.slots.findIndex((u, i) => i !== 4 && !u),
        )
    }
  }
}
export function canAutoCombine(s: Game) {
  return (
    s.bag.length >= 2 &&
    /^[A-H]{2}$/.test(s.bag[0] + s.bag[1]) &&
    !emblemBanned(s, s.bag.slice(0, 2).sort().join(''))
  )
}
export function basicPrep(s: Game) {
  if (s.phase === 'draft') choose(s, 0)
  gifts(s)
  const reserve = s.wave <= 4 ? 4 : 10
  for (let k = 0; k < 3 && s.gold >= reserve + 4 && s.level < 10; k++) experience(s)
  for (let r = 0; r < 3; r++) {
    for (let j = 0; j < 5; j++) {
      const id = s.shop[j]
      if (!id) continue
      const owned = units(s, 0, 20).filter((u) => u.id === id)
      if (
        (units(s).length < s.level || (owned.length && !owned.find((v) => v.stars === 3))) &&
        s.gold >= heroes[id].cost
      ) {
        buy(s, j)
        gifts(s)
        const idx = s.slots.findIndex((u, k) => k >= 11 && u?.id === id)
        if (idx >= 0 && units(s).length < s.level)
          move(
            s,
            idx,
            s.slots.findIndex((u, k) => k !== 4 && !u),
          )
      }
    }
    if (s.gold > reserve + 8 && r < 2) refresh(s)
  }
  while (canAutoCombine(s)) {
    combine(s, 0, 1)
    if (Number(s.bag[0]?.length) === 2) {
      const u = front(s).find((v) => v.equip.length < 3)
      if (u) equip(s, 0, u.uid)
    }
  }
}
// A single visible line-up change each wave, based only on current attack.
export function frontSwap(s: Game) {
  const order = (a: NonNullable<Game['slots'][number]>, b: NonNullable<Game['slots'][number]>) =>
    atk(s, a) - atk(s, b)
  const outgoing = front(s).sort(order)[0]
  const incoming = units(s, 5, 20).sort(order).at(-1)
  if (!outgoing || !incoming || atk(s, incoming) <= atk(s, outgoing)) return
  return [s.slots.indexOf(incoming), s.slots.indexOf(outgoing)] as const
}

export function casualPrep(s: Game) {
  basicPrep(s)
  const swap = frontSwap(s)
  if (swap) move(s, ...swap)
}

// The harder tiers use one front-line swap, mirrored by the browser test.
export const adjustsFront = (difficulty: Difficulty) => difficulty >= 5

export function playRun(
  seed: number,
  modify?: (s: Game) => void,
  difficulty: Difficulty = defaultDifficulty,
  edict = 0,
) {
  const s = newGame(seed, edict, difficulty)
  deployBench(s)
  while ((s.phase === 'prep' || s.phase === 'draft') && s.wave <= 25 && s.history.length < 60) {
    if (adjustsFront(difficulty)) casualPrep(s)
    else basicPrep(s)
    start(s)
    modify?.(s)
    let steps = 0
    while ((s as Game).phase === 'fight' && steps++ < 350) new Combat(s).auto()
    assert.equal((s as Game).phase, 'reward')
    advance(s)
  }
  return s
}
