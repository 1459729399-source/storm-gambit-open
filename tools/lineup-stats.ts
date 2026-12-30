// Restrict the sample using only the board that entered each battle.
// Counts overlap. A five-cost three-star also qualifies as a three-star.
type Board = {
  wave: number
  win: boolean
  actions: number
  attacks: number
  two: number
  three: number
  legend: number
  party: number[]
}
type Totals = {
  games: number
  fights: number
  wins: number
  idle: number
  noAttack: number
  streak: number
  first: number | null
}
const criteria: Record<string, (b: Board) => boolean> = {
  eight: (b) => b.two + b.three >= 8,
  complete: (b) => b.party.length > 0 && b.two + b.three === b.party.length,
  three: (b) => b.three > 0,
  legend: (b) => b.legend > 0,
}
export function lineupStats(games: { battles: Board[] }[]) {
  const results: Record<string, Totals> = {}
  for (const [key, accepts] of Object.entries(criteria)) {
    const row: Totals = { games: 0, fights: 0, wins: 0, idle: 0, noAttack: 0, streak: 0, first: null }
    for (const g of games) {
      let qualified = false,
        streak = 0,
        previous = 0
      for (const b of g.battles) {
        if (b.wave < 16 || b.wave > 25 || !accepts(b)) {
          streak = 0
          continue
        }
        qualified = true
        row.first = Math.min(row.first ?? 25, b.wave)
        row.fights++
        if (b.win) {
          row.wins++
          if (!b.attacks) row.noAttack++
          if (!b.actions) row.idle++
        }
        if (!b.win || b.actions) streak = 0
        else streak = previous === b.wave - 1 ? streak + 1 : 1
        row.streak = Math.max(row.streak, streak)
        previous = b.wave
      }
      if (qualified) row.games++
    }
    results[key] = row
  }
  return results
}
