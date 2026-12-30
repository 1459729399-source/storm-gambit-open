import type { Signal } from '../timing'
import type { Paint, Point } from '../paint'
import { Brush, type Print } from './brush'
import { stories } from './stories'
import { city } from './city'
import { garden } from './garden'
import { machines } from './machines'

export const prints: Record<number, Print> = { ...machines, ...garden, ...city, ...stories }
export function vignette(s: Signal, A: Paint, F: Paint, p: Point, q: Point, t: number) {
  const draw = prints[s.hero]
  if (!draw) return false
  draw(new Brush(s, A, F, p, q, t))
  return true
}
