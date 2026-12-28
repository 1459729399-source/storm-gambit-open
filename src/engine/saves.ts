import { decodeSave } from './archive'
import type { Game } from './model'

export const manualSlots = [1, 2, 3] as const
type Shelf = Pick<Storage, 'getItem' | 'setItem'>
export type SavePoint =
  { status: 'ready'; game: Game; at: number } | { status: 'damaged' | 'empty' | 'unavailable' }
export function manualKey(slot: number) {
  if (!manualSlots.some((id) => id === slot)) throw new RangeError('无效的存档位')
  return 'storm-gambit-open.history.0.7.1.slot.v1.' + slot
}
const validStamp = (at: number) =>
  Number.isSafeInteger(at) && at > 0 && Number.isFinite(new Date(at).getTime())
export function readPoint(slot: number, storage?: Shelf): SavePoint {
  const key = manualKey(slot)
  let raw: string | null
  try {
    raw = (storage ?? localStorage).getItem(key)
  } catch {
    return { status: 'unavailable' }
  }
  if (raw === null) return { status: 'empty' }
  try {
    const point = JSON.parse(raw)
    if (point.schema === 1 && validStamp(point.at)) {
      const game = decodeSave(JSON.stringify(point.game))
      if (game) return { status: 'ready', game, at: point.at }
    }
  } catch {
    /* The auto-save and other points are independent. */
  }
  return { status: 'damaged' }
}
// Serialize and validate before the single replacement write. Never clear the old entry first.
export function savePoint(slot: number, s: Game, overwrite: boolean, storage?: Shelf, at = Date.now()) {
  const key = manualKey(slot),
    shelf = storage ?? localStorage
  if (!overwrite && shelf.getItem(key) !== null) throw Error('存档位已有进度')
  if (!validStamp(at)) throw new RangeError('存档时间无效')
  const snapshot = JSON.stringify(s)
  if (!decodeSave(snapshot)) throw Error('无法读取当前进度')
  shelf.setItem(key, JSON.stringify({ schema: 1, at, game: JSON.parse(snapshot) }))
}
