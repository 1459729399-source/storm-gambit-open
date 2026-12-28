import { support } from './aid'
import { attack } from './attack'
import { Stroke } from './linework'
import { clamp, noise, angle, tau, type Paint, type Point } from '../paint'
import type { Signal } from '../timing'
import type { Phrase } from './score'

export function incantation(
  s: Signal,
  card: Phrase,
  A: Paint,
  F: Paint,
  p: Point,
  hand: Point,
  head: Point,
  aims: Point[],
  t: number,
) {
  const b = new Stroke(s, card, A, F, t, p, hand, aims)
  if (!b.fade) return
  const power = clamp((Math.hypot(hand.x - head.x, hand.y - head.y) - 28) / 75)
  const light = (0.09 + 0.91 * power) * (1 - b.flight) * b.lift
  F.halo(hand, 78 * b.scale, light * 0.62, b.glow)
  F.star(hand, (12 + 5 * s.accent) * b.scale, t * 2.5, light)
  for (let j = 0; j < 5 + s.accent * 3; j++) {
    const u = (noise(j + s.hero) + t * 1.45) % 1
    const pos = angle(hand, 16 + 116 * (1 - u), j * 2.4 + t * 0.78)
    F.star(pos, 2 + 5 * u, t + j, light * Math.sin(u * Math.PI) * 0.74)
  }
  // A separate small facet for every rank, kept below the character's face.
  for (let j = 0; j < s.accent; j++) {
    const a = (j / s.accent) * tau + t
    const q = { x: p.x + Math.cos(a) * 121, y: p.y + 100 + Math.sin(a) * 28 }
    F.star(q, 8 + 4 * s.accent, t * 0.47, b.fade * 0.89, b.light)
    b.ring(A, q, 8, 8, 0, 0.66, 1.04, t, tau, b.glow)
  }
  for (const [i, q] of aims.entries()) {
    if (s.party) support(b, q, i)
    else attack(b, q, i)
  }
}
