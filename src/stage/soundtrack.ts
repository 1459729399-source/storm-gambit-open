import type { Signal } from './timing'

// The time in the source is the transient, not the file length. Keeping the
// native rate retains the tuned pitch even on a four-speed battle.
export const levels = {
  tick: 0.55,
  deal: 0.84,
  strike: 0.65,
  coin: 0.55,
  thunder: 0.62,
  merge: 0.78,
  heal: 0.75,
  paper: 0.85,
  spark: 0.72,
  bell: 0.43,
  win: 0.58,
  loss: 0.7,
  orbit: 0.78,
  parry: 0.64,
  toxin: 0.95,
  flame: 0.85,
  lyre: 0.83,
  rail: 0.93,
  breaker: 0.92,
  ferry: 0.94,
  folio: 0.96,
  comet: 0.9,
  bullion: 0.83,
  chimes: 0.84,
}
export type Cue = keyof typeof levels
export type Shot = { key: Cue; at: number; offset: number; gain: number; pan: number }
export const signatures: Partial<Record<number, [Cue, number]>> = {
  3086: ['rail', 0.29],
  3120: ['breaker', 0.57],
  3128: ['ferry', 0.12],
  3114: ['folio', 0.325],
  3048: ['comet', 1.06],
  3156: ['bullion', 0.26],
  3146: ['chimes', 0.69],
}
const attacks: Partial<Record<Signal['motif'], [Cue, number]>> = {
  volts: ['spark', 0.29],
  orbit: ['orbit', 0.79],
  eclipse: ['orbit', 0.79],
  prism: ['orbit', 0.79],
  harp: ['lyre', 0.31],
  shield: ['parry', 0.067],
  mirror: ['parry', 0.067],
  frost: ['parry', 0.067],
  fire: ['flame', 0.13],
  red: ['flame', 0.13],
  toxin: ['toxin', 0.265],
  gold: ['coin', 0.12],
}
export function soundtrack(signal: Signal, merged = false) {
  const { fx, motif, big, speed, party, hero } = signal
  const hits = fx.events.some((e) => e.target < 0 || e.value.startsWith('-'))
  const impact = signal.hit / speed
  const sounds: Shot[] = []
  const add = (key: Cue, time: number, gain: number, pan = 0) => {
    sounds.push({
      key,
      at: Math.max(0, time),
      offset: Math.max(0, -time),
      gain: gain * (speed >= 4 ? 0.78 : 1),
      pan,
    })
  }
  const target = party ? -0.12 : signal.enemy ? -0.19 : 0.21
  const accent = (key: Cue, attack: number, gain = 1, pan = target) => add(key, impact - attack, gain, pan)
  if (merged) add('merge', 0, 0.9)
  if (!fx.clip) {
    if (!merged) add('deal', 0, 1)
    return sounds
  }
  if (signal.span <= 0.25) {
    if (!merged) accent(hits ? 'strike' : 'parry', hits ? 0.09 : 0.055, 0.76)
    return sounds
  }
  const main = big ? signatures[hero] : undefined
  if (big && !main) add('bell', 0, 0.82, -0.15)
  if (motif === 'quill' || motif === 'ink') add('paper', 0, 0.95, -0.25)
  const fields = fx.fields || []
  if (fields.includes('电能') && motif !== 'volts') accent('spark', 0.29, 0.65)
  if (fields.includes('薪血') && motif !== 'red') accent('heal', 0.14, 0.52)
  if (fields.includes('中毒') && motif !== 'toxin') accent('toxin', 0.26, 0.64)
  if (fields.includes('启示') && motif !== 'orbit') accent('lyre', 0.31, 0.58)
  if (fields.includes('额外行动') && motif !== 'aim') accent('paper', 0.33, 0.65)
  if (fields.includes('仪式') && !big) accent('bell', 0.11, 0.53)
  if (main) {
    const [key, transient] = main
    accent(key, transient, 1)
    switch (key) {
      case 'rail':
        add('spark', Math.max(0, impact * 0.36 - 0.25), 0.69, -0.26)
        accent('thunder', 0.89, 0.84)
        break
      case 'breaker':
        add('heal', 0, 0.62, -0.18)
        accent('flame', 0.1, 0.62)
        break
      case 'ferry':
        add('ferry', 0, 0.69, -0.24)
        accent('orbit', 0.89, 0.73)
        break
      case 'folio':
        if (speed < 4) add('paper', impact * 0.33, 0.8)
        break
      case 'comet':
        add('lyre', 0, 0.72, -0.24)
        accent('orbit', 0.85, 0.85)
        break
      case 'bullion':
        add('coin', Math.max(0, impact * 0.34 - 0.105), 0.78, -0.22)
        accent('thunder', 0.86, 0.54)
        break
      case 'chimes':
        add('lyre', 0, 0.87, -0.24)
        accent('heal', 0.19, 0.75)
        break
    }
  } else {
    const pair = attacks[motif]
    if (big && motif === 'volts') accent('thunder', 0.87)
    else if (pair) accent(pair[0], pair[1], !big && pair[0] === 'orbit' ? 0.66 : 1)
    else if (party) accent('heal', 0.14)
    else if (big) accent('thunder', 0.87, 0.8)
  }
  if (fx.resisted) accent('bell', 0.08)
  if (!party && hits) accent('strike', 0.102, big ? 0.86 : 0.7)
  else if (fx.events.some((e) => e.value === '格挡')) accent('parry', 0.067)
  return sounds
}
