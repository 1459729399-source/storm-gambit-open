import { foes } from '../data/foes'
import { defaultDifficulty, difficultyBoost, type Difficulty } from './difficulty'
import { type Battle, type Enemy, type Game } from './model'
import { bossAt, tactic } from './campaign'
const parties = [
  [
    [3046, 3055],
    [3012, 3046],
    [3055, 3034, 3046],
    [3042, 3012],
    [3007, 3046],
  ],
  [
    [3059, 3034],
    [3042, 3055],
    [3061, 3012],
    [3078, 3007],
    [3095, 3055, 3055],
  ],
  [
    [3012, 3106],
    [3046, 3042, 3012],
    [3112, 3061],
    [3159, 3106],
    [3132, 3034, 3042],
  ],
  [
    [3055, 3078, 3059],
    [3007, 3095],
    [3132, 3112, 3061],
    [3106, 3159],
    [3159, 3007, 3112],
  ],
  [
    [3034, 3132],
    [3106, 3007, 3095],
    [3042, 3159, 3078],
    [3132, 3095, 3112],
    [3147, 3132, 3007],
  ],
]
export { foes }
export function encounter(wave: number, difficulty: Difficulty = defaultDifficulty) {
  const boost = difficultyBoost(wave, difficulty)
  const index = (wave - 1) % 5,
    era = Math.floor((wave - 1) / 5)
  const ids = parties[era % 5][index]
  // Scale base encounters with the campaign before applying the selected difficulty.
  const pressure = Math.min(1, Math.max(0, (wave - 4) / 18)) ** 0.93
  const total =
    (1 + 0.7 * pressure) *
    (585 + wave * 140 + wave ** 2 * 23.8) *
    [0.85, 1, 1.06, 1.21, 1.48][index] *
    (wave > 25 ? 1.07 ** (wave - 25) : 1)
  const atk =
    (1 + 0.85 * pressure) * (200 + 22 * wave + wave * wave * 1.05) * [0.8, 1, 1.07, 1.2, 1.35][index]
  return ids.map((id, i): Enemy => {
    const share = index === 4 ? (i === 0 ? 0.68 : 0.32 / (ids.length - 1)) : 1 / ids.length
    const hp = Math.round(total * share * boost.hp)
    const boss = i === 0 ? bossAt(wave) : undefined
    const first = index === 3 && i === 0 ? [2, 4, 3, 1, 4][era % 5] : i === 1 && wave > 1 ? 1 : 0
    return {
      id,
      name: foes[id],
      affinity: '岩木星兽智灵'[(id + wave + i) % 6],
      max: hp,
      hp,
      shield: Math.round(hp * boost.ward),
      atk: Math.round(atk * share * boost.attack),
      def: Math.round(7 + wave * 1.8),
      poison: 0,
      weak: 0,
      frail: 0,
      expose: 0,
      stun: 0,
      reflect: 0,
      intent: boss ? boss.scoring[0][0] : first,
      ...(boss ? { cycle: 0 } : {}),
      phase: 0,
    }
  })
}
export const patterns = [
  [0, 1, 2, 0, 3],
  [1, 0, 4, 0, 2],
  [0, 0, 2, 3, 1],
  [0, 3, 0, 2, 4],
  [0, 2, 1, 3, 2],
]
export const actionLabels = ['攻击', '防御', '重击', '干扰', '连击', '眩晕']
export function intent(s: Game, e: Enemy) {
  return evaluateIntent(s.wave, s.b!, e)
}
export function openingIntent(wave: number, enemies: Enemy[], e: Enemy) {
  return evaluateIntent(wave, { turn: 1, enemies, hand: [], turnBuff: {}, stats: {} }, e)
}
function evaluateIntent(
  wave: number,
  b: Pick<Battle, 'turn' | 'enemies' | 'hand' | 'turnBuff' | 'stats'>,
  e: Enemy,
) {
  const script = e === b.enemies[0] && e.cycle !== undefined ? bossAt(wave) : undefined
  const act = script ? Math.floor((wave - 1) / 5) % 5 : -1
  const counter = script ? tactic(wave, b) : undefined
  const stopped = (act === 0 || act === 4) && counter?.countered
  const kind = e.stun || stopped ? 5 : e.intent
  const mult = 1 + (b.turn - 1) * 0.08 + e.phase * (act === 4 ? 0.14 : 0.4)
  const scale =
    (b.stats.rewritten ? 0 : 1) * (1 - (e.weak ? 0.15 : 0)) * (1 - Math.min(0.85, b.turnBuff.guard || 0))
  let factor = [1, 0.8, 1.8, 0.5, 0.68, 0][kind],
    count = kind === 4 ? 3 : 1
  let label = stopped ? '中断' : actionLabels[kind]
  if (act === 0 && e.phase && kind === 2) label = '冲锋'
  if (act === 1 && kind === 4) {
    count = 1 + e.phase + b.enemies.slice(1).filter((v) => v.hp > 0).length
    label = '联击'
  }
  if (act === 2 && kind === 2) {
    label = '回声'
    factor *= 1 + 0.3 * (b.turnBuff.leftNoise ?? b.hand.filter((c) => c.slot === -1).length)
  }
  if (act === 3 && kind === 2) {
    label = counter?.countered ? '偏转' : '摆锤'
    if (counter?.countered) factor *= 0.4
  }
  if (act === 4 && kind === 2) label = '暴雨'
  const value = Math.round(e.atk * mult * factor * (kind === 1 ? 1 : scale))
  const noise = act === 2 && kind === 3 ? 1 + e.phase : 0
  return {
    kind,
    value,
    count,
    label,
    noise,
    text: kind === 5 ? '停动' : value + (count > 1 ? '×' + count : ''),
  }
}
