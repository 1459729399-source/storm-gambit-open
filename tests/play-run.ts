import assert from 'node:assert/strict'
import { front, heroes, units, type Game } from '../src/engine/model'
import { newGame, move, combine, buy, choose, equip, advance, experience, refresh } from '../src/engine/town'
import { start, Combat } from '../src/engine/battle'
export function playRun(seed: number, modify?: (s: Game) => void) {
  const s = newGame(seed)
  while (s.phase === 'prep' && s.wave <= 25 && s.history.length < 35) {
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
    while (
      s.bag.length >= 2 &&
      s.bag[0].length === 1 &&
      s.bag[1].length === 1 &&
      /^[A-H]{2}$/.test(s.bag[0] + s.bag[1])
    ) {
      combine(s, 0, 1)
      if (Number(s.bag[0]?.length) === 2) {
        const u = front(s).find((v) => v.equip.length < 3)
        if (u) equip(s, 0, u.uid)
      }
    }
    start(s)
    if ((s as Game).phase === 'draft') {
      choose(s, 0)
      start(s)
    }
    modify?.(s)
    let steps = 0
    while ((s as Game).phase === 'fight' && steps++ < 350) new Combat(s).auto()
    assert.equal((s as Game).phase, 'reward')
    advance(s)
  }
  return s
}
