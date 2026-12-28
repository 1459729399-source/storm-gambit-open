import { newGame } from '../engine/town'
import { Combat, start } from '../engine/battle'
import { type Game } from '../engine/model'
import { plan } from './timing'

// Rehearsals only mutate a throwaway copy. They use the same spell, actor and
// timing code as a campaign, with target dummies that can survive a finisher.
export function rehearsal(id: number, stars: number) {
  const s = newGame(8765)
  s.wave = 14
  s.slots.fill(null)
  s.slots[0] = { uid: id * 10 + stars, id, stars, equip: [] }
  start(s)
  const b = s.b!
  b.hp = Math.floor(b.max * 0.42)
  b.ap = 8
  for (const enemy of b.enemies) enemy.max = enemy.hp = 1000000
  return s
}
export function perform(stage: Game, index: number, speed: number, reduced: boolean, natural = false) {
  const s = structuredClone(stage)
  const c = new Combat(s)
  const uid = c.lead.uid
  if (index < 2) {
    c.b.hand = [c.card(uid, index, 3), ...c.b.hand]
    c.play(0)
  } else {
    c.b.meter[uid] = index === 3 ? 200 : 100
    c.ritual(uid)
  }
  return plan(s, c.b.fx, speed, reduced, natural)
}
