import { newGame, deployBench } from '../src/engine/town'

export function deployedGame(...args: Parameters<typeof newGame>) {
  const s = newGame(...args)
  deployBench(s)
  return s
}

// Position- and skill-specific regression scenarios use the former trio and
// first shop. Campaign simulations and opening tests use the random roster.
export function knownBoard(...args: Parameters<typeof newGame>) {
  const s = deployedGame(...args)
  s.slots[0]!.id = 3023
  s.slots[1]!.id = 3006
  s.slots[2]!.id = 3024
  s.shop = [3023, 3025, 3006, 3009, 3020]
  return s
}

// Reproducible runs with the shuffled opening and four copies of each skill.
export const clearSeeds = [1, 1, 1, 8, 8, 4, 8, 11, 18, 1, 47, 26, 102, 60, 614, 280, 602, 355, 207, 10826]
export const retrySeed = 108
export const eyeLossSeed = 40
