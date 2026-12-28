import { art, battleUnit, heroes, type Game, type Unit } from './model'
import { gear, augments } from '../data/rules'

export const saveKey = 'storm-gambit-open.history.0.4.3.run.v1'
export const recoveryKey = saveKey + '.previous'

type Shelf = Pick<Storage, 'getItem' | 'setItem'>
type RunStatus = { game?: Game; notice?: string }
const validGear = (code: string) => typeof code === 'string' && Object.hasOwn(gear, code.replace(/^\+/, ''))
const validUnit = (u: Unit) =>
  !!u &&
  !!heroes[u.id] &&
  Number.isInteger(u.uid) &&
  u.uid > 0 &&
  [1, 2, 3].includes(u.stars) &&
  Array.isArray(u.equip) &&
  u.equip.every(validGear)
const allowed = (id: number) => Number.isInteger(id) && id > 0 && id < augments.length
const numberList = (xs: number[]) => xs.every(Number.isFinite)

export function decodeSave(raw: string | null): Game | undefined {
  if (!raw) return
  try {
    const s: Game = JSON.parse(raw)
    if (s.version !== 1 || !['prep', 'draft', 'fight', 'reward', 'won', 'lost'].includes(s.phase)) return
    if (
      !Number.isInteger(s.wave) ||
      s.wave < 1 ||
      !Number.isInteger(s.level) ||
      s.level < 3 ||
      s.level > 11 ||
      ![0, 1, 2, 3].includes(s.edict)
    )
      return
    if (
      !numberList([
        s.seed,
        s.gold,
        s.sanity,
        s.xp,
        s.wins,
        s.streak,
        s.next,
        s.vault,
        s.vaultAge,
        s.free,
        s.notice,
      ])
    )
      return
    if (!Array.isArray(s.slots) || s.slots.length !== 20 || !s.slots.every((u) => u === null || validUnit(u)))
      return
    const ids = s.slots.flatMap((u) => (u ? [u.uid] : []))
    if (new Set(ids).size !== ids.length || ids.some((id) => id >= s.next)) return
    if (!Array.isArray(s.shop) || s.shop.length !== 5 || !s.shop.every((id) => id === 0 || !!heroes[id]))
      return
    if (
      !Array.isArray(s.bag) ||
      !s.bag.every(validGear) ||
      !Array.isArray(s.buffs) ||
      !s.buffs.every(allowed)
    )
      return
    if (
      !Array.isArray(s.history) ||
      !Array.isArray(s.choices) ||
      !Array.isArray(s.rerolled) ||
      !Array.isArray(s.seals) ||
      !s.flags
    )
      return
    if (s.phase === 'draft' && (s.choices.length !== 3 || !s.choices.every(allowed))) return
    if (s.phase === 'prep' || s.phase === 'draft') return s.b ? undefined : s
    const b = s.b
    if (
      !b ||
      !b.fx ||
      !b.meter ||
      !b.stats ||
      !b.turnBuff ||
      !b.domains ||
      !b.damage ||
      !Array.isArray(b.log) ||
      !Array.isArray(b.enemies)
    )
      return
    if (
      !numberList([b.turn, b.ap, b.hp, b.max, b.shield, b.silver, b.resist, b.target]) ||
      b.max < 1 ||
      !b.enemies[b.target]
    )
      return
    if (
      !b.enemies.every(
        (e) => !!art[e.id] && numberList([e.hp, e.max, e.atk, e.shield, e.def, e.intent]) && e.max > 0,
      )
    )
      return
    if (!s.slots.slice(0, 5).some(Boolean)) return
    for (const pile of [b.hand, b.deck, b.discard]) {
      if (!Array.isArray(pile)) return
      for (const c of pile) {
        const u = battleUnit(s, c.uid)
        if (
          !u ||
          !validUnit(u) ||
          !Array.isArray(c.base) ||
          ![1, 2, 3].includes(c.rank) ||
          !Number.isInteger(c.slot) ||
          c.slot < -8 ||
          c.slot > 1
        )
          return
      }
    }
    if (s.phase === 'fight' && (!b.hp || !b.enemies.some((e) => e.hp > 0))) return
    if (
      s.phase !== 'fight' &&
      (!s.reward || !Array.isArray(s.reward.drop) || !s.reward.drop.every(validGear))
    )
      return
    return s
  } catch {
    return
  }
}

export function loadRun(store: () => Shelf = () => localStorage): RunStatus {
  try {
    const shelf = store()
    const raw = shelf.getItem(saveKey)
    const game = decodeSave(raw)
    if (game) return { game }
    const fallback = shelf.getItem(recoveryKey)
    const previous = decodeSave(fallback)
    if (previous) return { game: previous, notice: '最近一次存档无法读取，已恢复上一份进度' }
    if (raw || fallback) return { notice: '未找到可用进度，可以开始新弈局' }
    return {}
  } catch {
    return { notice: '本机存储不可用，本次进度可能无法保存' }
  }
}

// Preserve the last known good action, without ever copying a corrupt save
// over its recovery point. A full backup must not block a smaller main write.
export function writeRun(s: Game, shelf: Shelf = localStorage) {
  const previous = shelf.getItem(saveKey)
  const next = JSON.stringify(s)
  if (previous === next) return
  if (previous && decodeSave(previous)) {
    try {
      shelf.setItem(recoveryKey, previous)
    } catch {
      /* The primary slot still has priority. */
    }
  }
  shelf.setItem(saveKey, next)
}
