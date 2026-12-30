import type { Game } from './model'

export const difficultyGroups = ['微雨', '骤雨', '暴雨', '逆流'] as const
// One-based ranks in the interface, zero-based indices in the simulation.
// Legacy saves map to levels 1, 6, 11 and 16, including the new cooldown floor.
const settings = [
  // HP, attack, early pressure, sanity, boss recovery, interest, turn limit, edict wait, starting shield (%)
  [1.0, 1.0, 0.0, 100, 8, 5, 35, 1, 0],
  [1.1, 1.1, 0.16, 100, 8, 5, 33, 1, 0],
  [1.2, 1.2, 0.32, 100, 7, 5, 31, 1, 0],
  [1.3, 1.3, 0.48, 100, 6, 5, 29, 1, 0],
  [1.4, 1.4, 0.65, 100, 6, 5, 27, 2, 0],
  [1.49, 1.5, 0.82, 100, 5, 5, 25, 2, 0],
  [1.57, 1.57, 0.86, 97, 5, 5, 24, 2, 1],
  [1.65, 1.64, 0.9, 94, 4, 5, 23, 2, 2],
  [1.73, 1.71, 0.94, 91, 4, 4, 22, 2, 3],
  [1.81, 1.78, 0.98, 88, 4, 4, 21, 2, 4],
  [1.88, 1.85, 1.02, 85, 3, 4, 20, 3, 6],
  [1.93, 1.91, 1.06, 82, 3, 4, 19, 3, 7],
  [1.98, 1.97, 1.1, 79, 2, 4, 18, 3, 8],
  [2.03, 2.04, 1.15, 76, 2, 4, 16, 3, 9],
  [2.09, 2.11, 1.2, 73, 1, 3, 14, 4, 9],
  [2.14, 2.17, 1.24, 70, 0, 3, 12, 4, 10],
  [2.18, 2.21, 1.27, 67, 0, 3, 12, 4, 11],
  [2.22, 2.25, 1.3, 64, 0, 3, 11, 4, 12],
  [2.26, 2.29, 1.33, 61, 0, 3, 11, 5, 13],
  [2.3, 2.33, 1.36, 58, 0, 3, 10, 5, 14],
] as const
type NumericIndex<K> = K extends `${infer N extends number}` ? N : never
export type Difficulty = NumericIndex<keyof typeof settings>
export const difficulties = settings.map(
  ([health, attack, early, sanity, recovery, interest, turns, edictInterval, percent], i) => {
    const group = Math.floor(i / 5)
    const family = difficultyGroups[group]
    const number = String(i + 1).padStart(2, '0')
    return {
      id: i as Difficulty,
      group,
      family,
      number,
      name: family + ' ' + number,
      health,
      attack,
      early,
      sanity,
      recovery,
      interest,
      turns,
      edictInterval,
      ward: percent / 100,
      banCount: i === settings.length - 1 ? 4 : group,
      requireBoss: i >= 10,
      advancedDraft: i >= 4,
      reinforcements: i >= 8,
    }
  },
)
export const legacyRanks = [0, 5, 10, 15] as const
export const defaultDifficulty: Difficulty = 0
export const standardClears = 'storm-gambit-open.ladder.cleared.v1'
export const developerClears = standardClears + '.developer'
export function validDifficulty(n: unknown): n is Difficulty {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < difficulties.length
}
export type Ladder = { highest: Difficulty; won: number; eye: number }
export const initialLadder: Ladder = { highest: 0, won: 0, eye: 0 }
export type DeveloperRanks = { enabled: boolean; won: number; eye: number }
const lastRank = difficulties[difficulties.length - 1].id
function validMedals({ won, eye }: Pick<Ladder, 'won' | 'eye'>, highest: Difficulty) {
  return (
    [won, eye].every((n) => Number.isInteger(n) && n >= 0 && n < 2 ** (highest + 1)) &&
    (eye & won) === eye &&
    (eye & 15) === 0
  )
}
export function readDeveloperRanks(value: unknown): DeveloperRanks {
  const ranks = value as DeveloperRanks | undefined
  if (typeof ranks?.enabled === 'boolean' && validMedals(ranks, lastRank)) return ranks
  return { enabled: false, won: 0, eye: 0 }
}
// Extra access never makes an unreachable record valid on the regular ladder.
export function playableRanks(regular: Ladder, developer: DeveloperRanks): Ladder {
  return developer.enabled
    ? { highest: lastRank, won: regular.won | developer.won, eye: regular.eye | developer.eye }
    : regular
}
export function validClears(value: unknown): value is Ladder {
  if (!value || typeof value !== 'object') return false
  const { highest, won, eye } = value as Ladder
  if (
    !validDifficulty(highest) ||
    !validMedals({ won, eye }, highest) ||
    (highest < lastRank && (won & (1 << highest)) !== 0)
  )
    return false
  // Reconstruct the farthest reachable rank to reject an impossible record.
  let reach = 0
  for (let n = 0; n <= reach; n++) {
    if (won & (1 << n)) reach = Math.max(reach, unlockTarget(n as Difficulty, true, !!(eye & (1 << n))))
  }
  return highest <= reach
}
export const rulesFor = (s: { difficulty?: Difficulty }) => difficulties[s.difficulty ?? defaultDifficulty]
export const rankName = (s: { difficulty?: Difficulty; progression?: 'classic' | 'ladder' }) =>
  s.progression === 'classic' ? rulesFor(s).family : rulesFor(s).name
export function bossGate(wave: number, level: Difficulty = defaultDifficulty) {
  return wave === 25 || (difficulties[level].requireBoss && wave <= 25 && wave % 5 === 0)
}
export const available = (n: Difficulty, record: Ladder) => validDifficulty(n) && n <= record.highest
export const passedRank = (n: Difficulty, record: Ladder) => !!(record.won & (1 << n))
export const clearedTotal = (record: Ladder) =>
  difficulties.filter((rule) => passedRank(rule.id, record)).length
export const highestAvailable = (record: Ladder): Difficulty => record.highest
export const sanityTarget = (id: Difficulty) => Math.ceil((difficulties[id].sanity * 4) / 5)
export const highSanity = (s: Game) => (s.flags.finishSanity ?? s.sanity) >= sanityTarget(rulesFor(s).id)
export const canEnterEye = (s: Game) =>
  s.phase === 'won' &&
  s.wave === 25 &&
  s.progression === 'ladder' &&
  s.reward?.win === true &&
  rulesFor(s).advancedDraft &&
  !s.eyeOrigin &&
  !s.flags.eye
export function unlockTarget(id: Difficulty, healthy = false, eye = false): Difficulty {
  const bonus = Number(healthy) + Number(eye && difficulties[id].advancedDraft)
  // Bonuses cap at rank 15. Ordinary clears can still reach 16 through 20.
  const limit = difficulties.length - 1
  return Math.min(limit, Math.max(id + 1, Math.min(14, id + 1 + bonus))) as Difficulty
}
export function nextChallenge(record: Ladder) {
  if (!passedRank(record.highest, record)) return difficulties[record.highest]
  return difficulties.find((rule) => available(rule.id, record) && !passedRank(rule.id, record))
}
export function earned(id: Difficulty, record: Ladder, healthy = false, eye = false): Ladder {
  if (!available(id, record)) return record
  const highest = Math.max(record.highest, unlockTarget(id, healthy, eye)) as Difficulty
  const won = record.won | (1 << id)
  const medals = eye && difficulties[id].advancedDraft ? record.eye | (1 << id) : record.eye
  if (won === record.won && highest === record.highest && medals === record.eye) return record
  return { highest, won, eye: medals }
}
export function creditRun(s: Game, record: Ladder): Ladder {
  // A hidden fight is already a cleared campaign, even before returning to its summary.
  if (s.eyeOrigin) {
    const origin = s.eyeOrigin
    if (!canEnterEye(origin) || !validDifficulty(origin.difficulty)) return record
    return earned(origin.difficulty, record, highSanity(origin), s.phase === 'reward' && !!s.reward?.win)
  }
  if (s.progression !== 'ladder' || !validDifficulty(s.difficulty) || (s.phase !== 'won' && s.wave <= 25))
    return record
  return earned(s.difficulty, record, highSanity(s), s.flags.eye === 1)
}

export function difficultyBoost(wave: number, d: Difficulty) {
  const rules = difficulties[d]
  // Early pressure recedes after the bridge. Restore it gradually as late shops
  // open up, without increasing the introductory difficulty or scaling to player DPS.
  const pressure = rules.early * (0.2 + 0.8 * Math.min(1, d / 15))
  const early = Math.min(1, 0.44 + wave * 0.14) * Math.max(0, Math.min(1, (18 - wave) / 10)) * pressure
  const late = Math.max(0, Math.min(1, (wave - 12) / 12)) * pressure
  return {
    hp: rules.health + early + 1.15 * late,
    attack: rules.attack + early + 1.25 * late,
    ward: wave % 5 === 0 || wave % 5 === 4 ? rules.ward : 0,
  }
}
export const shopTier = (level: number) => (level >= 10 ? 5 : Math.max(1, Math.floor((level - 1) / 2)))
export const discoveryCost = (level: number) => Math.min(5, shopTier(level) + 1)
