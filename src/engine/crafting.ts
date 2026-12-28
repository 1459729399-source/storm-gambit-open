import { emblemBanned } from './bans'
import { byUid, units, type Game } from './model'
import { combine, fusion, parts, unequip } from './town'

export type Ingredient = { code: string; index: number; uid?: number }
export type Recipe = { code: string; count: number; worn: boolean; sources: [Ingredient, Ingredient] }

export const allRecipes = parts.flatMap((a, i) => parts.slice(i).map((b) => a + b))

export function availableRecipes(s: Game): Recipe[] {
  const stock = new Map<string, Ingredient[]>()
  function collect(items: string[], uid?: number) {
    items.forEach((code, index) => {
      if (!parts.includes(code)) return
      if (!stock.has(code)) stock.set(code, [])
      stock.get(code)!.push({ code, index, uid })
    })
  }
  collect(s.bag)
  // Use loose components first, then reserves, then deployed gear.
  for (const u of units(s, 11, 20).concat(units(s))) collect(u.equip, u.uid)
  const plans: Recipe[] = []
  for (const code of allRecipes) {
    if (emblemBanned(s, code)) continue
    const a = stock.get(code[0]),
      b = stock.get(code[1])
    if (!a || !b) continue
    const count = a === b ? Math.floor(a.length / 2) : Math.min(a.length, b.length)
    if (!count) continue
    const sources: [Ingredient, Ingredient] = [a[0], b[Number(a === b)]]
    plans.push({ code, count, worn: sources.some((x) => x.uid !== undefined), sources })
  }
  return plans.sort((a, b) => Number(a.worn) - Number(b.worn))
}

// Check both original locations before changing either one. For a shared
// wearer take the higher slot first so the other index cannot shift.
export function craftRecipe(s: Game, recipe: Recipe, allowWorn = false) {
  if (s.phase !== 'prep' || emblemBanned(s, recipe.code)) return false
  const [a, b] = recipe.sources
  if (a.uid === b.uid && a.index === b.index) return false
  if (fusion(a.code, b.code) !== recipe.code) return false
  for (const { uid, index, code } of recipe.sources) {
    if (uid !== undefined && !allowWorn) return false
    const source = uid === undefined ? s.bag : byUid(s, uid)?.equip
    if (!parts.includes(code) || !Number.isInteger(index) || source?.[index] !== code) return false
  }
  const indices = recipe.sources
    .slice()
    .sort((x, y) => y.index - x.index)
    .map((x) => {
      if (x.uid === undefined) return x.index
      unequip(s, byUid(s, x.uid)!, x.index)
      return s.bag.length - 1
    })
  combine(s, indices[0], indices[1])
  return true
}
