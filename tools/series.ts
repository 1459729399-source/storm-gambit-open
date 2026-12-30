// Campaign clears have the same ten-wave observation window. Even a loss
// followed by a successful boss retry must break a run of unopposed wins.
type Step = { wave: number; actions: number; win: boolean }
type GameResult = { win: boolean; battles: Step[] }

export function longestUnopposed(battles: Step[]) {
  let previous = 0,
    streak = 0,
    longest = 0
  for (const b of battles) {
    if (b.wave < 16 || b.wave > 25) continue
    if (!b.win || b.actions !== 0) streak = 0
    else streak = previous + 1 === b.wave ? streak + 1 : 1
    longest = Math.max(streak, longest)
    previous = b.wave
  }
  return longest
}

export function campaignSeries(games: GameResult[]) {
  const histogram = Array<number>(11).fill(0)
  let clears = 0
  for (const g of games)
    if (g.win) {
      histogram[longestUnopposed(g.battles)]++
      clears++
    }
  const three = histogram.slice(3).reduce((n, v) => n + v, 0)
  return {
    clears,
    histogram,
    three,
    ten: histogram[10],
    threePct: clears ? (100 * three) / clears : null,
    tenPct: clears ? (100 * histogram[10]) / clears : null,
  }
}
