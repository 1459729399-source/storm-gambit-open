import type { Battle } from './model'

// Keep a fixed base when multiple effects raise maximum health, including in old saves.
export const startingLife = (b: Battle) =>
  (b.stats.initialLife ??= Math.max(1, b.max - (b.stats.overheal || 0) - (b.stats.growth || 0)))

export const shieldLimit = (b: Battle, guard: number) => Math.round(b.max * (guard >= 6 ? 1.25 : 1))
export const poisonLimit = 24
export const insightLimit = 40
export const volleyLimit = 24
