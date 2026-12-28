import { heroes, type Game } from './model'
import { newGame } from './town'

export const presets = [
  {
    name: '幕后共鸣',
    trait: '幕后策应',
    tier: 6,
    role: 3108,
    line: [3108, 3066, 3052, 3120, 3113],
    back: [3024, 3028, 3109, 3087, 3047, 3086],
    edict: 0,
  },
  {
    name: '追击协奏',
    trait: '额外行动',
    tier: 8,
    role: 3006,
    line: [3006, 3105, 3083, 3066, 3023],
    back: [3004, 3109, 3087, 3114, 3086, 3052],
    edict: 1,
  },
  {
    name: '绝境薪火',
    trait: '薪血',
    tier: 6,
    role: 3088,
    line: [3088, 3125, 3080, 3030, 3094],
    back: [3037, 3047, 3120, 3048, 3052, 3024],
    edict: 2,
  },
  {
    name: '涌动电场',
    trait: '电能',
    tier: 8,
    role: 3086,
    line: [3086, 3143, 3074, 3128, 3113],
    back: [3107, 3036, 3031, 3052, 3087, 3146],
    edict: 3,
  },
]
export function newDrill(index = 0, count: 10 | 11 = 10) {
  const p = presets[index]
  const s = newGame(19990800 + index, p.edict)
  s.wave = 20
  s.level = count
  s.slots.fill(null)
  s.shop = []
  s.buffs = index === 2 ? [23, 5, 21] : [23]
  s.flags.drillPreset = index
  s.bag = [
    'AA',
    'AC',
    'EG',
    'CC',
    'BC',
    'CD',
    'GG',
    'FF',
    'AE',
    'DD',
    'BE',
    'BD',
    'G',
    'A',
    'B',
    'C',
    'D',
    'E',
    'F',
    'H',
  ]
  const unit = (id: number) => ({ uid: s.next++, id, stars: 2, equip: [] })
  p.line.forEach((id, i) => {
    s.slots[i === 4 && count === 10 ? 11 : i] = unit(id)
  })
  p.back.forEach((id, i) => {
    s.slots[5 + i] = unit(id)
  })
  return s
}

// Training runs use the very same slots, equipment and combat code as the campaign.
export function resizeDrill(s: Game, count: 10 | 11) {
  if (s.phase !== 'prep' || s.level === count || s.flags.drillPreset === undefined) return
  if (count === 10 && s.slots[4]) {
    const seat = s.slots.findIndex((u, i) => i >= 11 && !u)
    if (seat < 0) return
    s.slots[seat] = s.slots[4]
    s.slots[4] = null
  } else if (count === 11) {
    const seat = s.slots.findIndex((u, i) => i >= 11 && u !== null)
    if (seat >= 0) {
      s.slots[4] = s.slots[seat]
      s.slots[seat] = null
    }
  }
  s.level = count
}
export function setDrillHero(s: Game, index: number, id: number, stars: number) {
  const u = s.slots[index]
  if (
    s.phase !== 'prep' ||
    s.flags.drillPreset === undefined ||
    !u ||
    !heroes[id] ||
    ![1, 2, 3].includes(stars)
  )
    return
  u.id = id
  u.stars = stars
}
