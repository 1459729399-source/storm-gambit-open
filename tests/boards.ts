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
export const clearSeeds = [3, 1, 1, 1, 1, 6, 6, 48, 2, 31, 25, 62, 31, 8, 44, 55, 146, 175, 36, 1043]
export const retrySeed = 72
export const eyeLossSeed = 6
