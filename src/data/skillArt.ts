import { badge, media } from './labels'
import roster from './roster.json'
// Ritual and overdrive share one optional artwork slot.
export type ArtSlot = 0 | 1 | 2
export const artSlots = [0, 1, 2] as const
export function skillFile(hero: number, slot: ArtSlot) {
  const suffix =
    slot === 0 ? '0111' : slot === 1 ? '0121' : hero === 3120 ? '0231' : hero === 3146 ? '0141' : '0131'
  return 'Skill-' + hero + suffix + '.png'
}
export const skillArt = (hero: number, slot: ArtSlot) =>
  media('skills/' + skillFile(hero, slot), () =>
    badge(
      slot === 2
        ? (roster.find((h) => h.id === hero)?.name ?? '仪式')
        : (roster.find((h) => h.id === hero)?.skills[slot]?.name ?? '战术'),
      hero + slot,
      'skill',
    ),
  )
const actions = ['杂讯', '结晶', '续写', '术具', '支援', '改写', '咒钉', '热情']
export function cardArt(hero: number, slot: number) {
  // The custom action and pollution cards have no hero skill slots.
  if (slot < 0)
    return media('props/choice' + (4 - slot) + '.png', () =>
      badge(actions[-1 - slot] ?? '指令', -slot, 'skill'),
    )
  return skillArt(hero, slot === 0 ? 0 : 1)
}
