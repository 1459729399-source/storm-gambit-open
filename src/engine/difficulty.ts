export type Difficulty = 0 | 1 | 2 | 3

export const difficulties = [
  {
    name: '微雨',
    label: '轻松',
    health: 1,
    attack: 1,
    early: 0,
    sanity: 100,
    recovery: 8,
    interest: 5,
    turns: 35,
    edictInterval: 0,
    ward: 0,
  },
  {
    name: '骤雨',
    label: '标准',
    health: 1.49,
    attack: 1.5,
    early: 0.82,
    sanity: 100,
    recovery: 5,
    interest: 5,
    turns: 25,
    edictInterval: 2,
    ward: 0,
  },
  {
    name: '暴雨',
    label: '困难',
    health: 1.88,
    attack: 1.85,
    early: 1.02,
    sanity: 85,
    recovery: 3,
    interest: 4,
    turns: 20,
    edictInterval: 3,
    ward: 0.06,
  },
  {
    name: '逆流',
    label: '极限',
    health: 2.14,
    attack: 2.17,
    early: 1.24,
    sanity: 70,
    recovery: 0,
    interest: 3,
    turns: 12,
    edictInterval: 4,
    ward: 0.1,
  },
] as const

export function validDifficulty(n: unknown): n is Difficulty {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < difficulties.length
}

// Old battles and old campaign saves keep their original balance.
export const rulesFor = (s: { difficulty?: Difficulty }) => difficulties[s.difficulty ?? 0]
export function bossGate(wave: number, level: Difficulty = 0) {
  return wave === 25 || (level >= 2 && wave <= 25 && wave % 5 === 0)
}
export const defaultDifficulty: Difficulty = 1
export const available = (n: Difficulty, cleared: number) => n < 3 || !!(cleared & (1 << 2))
export const earned = (n: Difficulty, cleared: number) => cleared | (1 << n)
export const standardClears = 'storm-gambit-open.history.0.6.1.clears.v1'

export function difficultyBoost(wave: number, d: Difficulty) {
  const rules = difficulties[d]
  // Put the first big test at the bridge, before most rosters are fully upgraded.
  const early = Math.min(1, 0.44 + wave * 0.14) * Math.max(0, Math.min(1, (18 - wave) / 10)) * rules.early
  return {
    hp: rules.health + early,
    attack: rules.attack + early,
    ward: wave % 5 === 0 || wave % 5 === 4 ? rules.ward : 0,
  }
}
export const shopTier = (level: number) => (level >= 10 ? 5 : Math.max(1, Math.floor((level - 1) / 2)))
export const discoveryCost = (level: number) => Math.min(5, shopTier(level) + 1)
