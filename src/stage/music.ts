import score from '../data/score.json'
export { score }
export type Theme = keyof typeof score

export function themeFor(playing: boolean, battle: boolean, wave: number): Theme {
  if (!playing) return 'tide'
  if (!battle) return 'salon'
  if (wave % 25 === 0) return 'terminus'
  return wave % 5 === 0 ? 'finale' : 'pursuit'
}

// An overlapping intro is embedded at the tail. Only the first pass plays the opening.
export function positionAt(start: number, elapsed: number, duration: number, intro: number) {
  const t = start + Math.max(0, elapsed)
  if (t < duration) return t
  return intro + ((t - intro) % (duration - intro))
}
