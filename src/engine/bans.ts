import { emblems } from '../data/rules'
import { heroes, roster, type Game } from './model'

type Run = Pick<Game, 'bans'>
export const traitBanned = (s: Run, trait: string) => s.bans?.includes(trait) ?? false
// Check only the printed traits. Equipping an emblem never changes eligibility.
export function heroBanned(s: Run, id: number) {
  return !!s.bans?.length && heroes[id].traits.every((t) => traitBanned(s, t))
}
export const activeRoster = (s: Run) => (s.bans?.length ? roster.filter((h) => !heroBanned(s, h.id)) : roster)
export const emblemBanned = (s: Run, code: string) => traitBanned(s, emblems[code.replace(/^\+/, '')])
export const availableEmblems = (s: Run) => Object.keys(emblems).filter((code) => !emblemBanned(s, code))
export const giftHeroes: Record<number, number> = { 16: 3023, 17: 3006, 18: 3143, 19: 3052, 32: 3088 }
export const augmentBanned = (s: Run, id: number) =>
  (!!giftHeroes[id] && heroBanned(s, giftHeroes[id])) || (id === 32 && emblemBanned(s, 'FH'))
