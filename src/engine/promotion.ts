import { heroes, type Game } from './model'

// Include every position, even the temporary incoming copy at index 20
// when a full bench can merge immediately.
export const matchingSeats = (s: Game, id: number, stars: number) =>
  s.slots.flatMap((u, i) => (u?.id === id && u.stars === stars ? [i] : []))

export function promotionPlan(s: Game, id: number, gift = false) {
  const byStar = [1, 2, 3].map((stars) => matchingSeats(s, id, stars))
  const [one, two] = byStar
  const progress = one.length + two.length * 3
  const needed = Math.max(1, 3 - one.length)
  const promotions = two.length >= 2 ? 2 : 1
  const inShop = s.shop.filter((h) => h === id).length
  const purchases = needed - Number(gift)
  const cost = purchases * heroes[id].cost
  // The final copy goes straight into the merge. A free choice is not a
  // purchase, but it still needs a seat if two more copies are required.
  const space = s.slots.slice(11, 20).filter((u) => !u).length
  const missingSlots = Math.max(0, needed - 1 - space)
  const missingGold = Math.max(0, cost - s.gold)
  const enough = inShop >= purchases
  return {
    byStar,
    progress,
    inShop,
    needed,
    promotions,
    purchases,
    cost,
    enough,
    missingSlots,
    missingGold,
    possible: enough && !missingGold && !missingSlots,
  }
}

export type PromotionPlan = ReturnType<typeof promotionPlan>
