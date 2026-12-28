import { type Paint, type Point, angle, clamp, noise, out, tau } from '../paint'
import { type Signal } from '../timing'
import { attack } from './attack'
import { support } from './aid'
import { Stroke } from './linework'
import { finales } from './score'

export function resolveRitual(
  s: Signal,
  A: Paint,
  F: Paint,
  origin: Point,
  hand: Point,
  aims: Point[],
  t: number,
) {
  const phrase = finales[s.hero]
  if (!phrase) return false
  if (t < s.launch - 0.48 || t > s.hit + 1.13) return true
  const b = new Stroke(s, phrase, A, F, t, origin, hand, aims)
  const { dt, pulse, glow, light } = b
  const strength = s.over ? 1 : 0.78
  const emphasis = out((t - s.launch + 0.48) / 0.49)
  b.scale = (s.over ? 1.32 : 1.13) * (aims.length > 2 ? 0.77 : aims.length > 1 ? 0.9 : 1)
  b.launch = emphasis
  b.strength = strength
  b.fade *= emphasis
  for (const [idx, q] of aims.entries()) {
    if (b.fade > 0) {
      if (s.party) support(b, q, idx)
      else attack(b, q, idx)
    }
    // A separate, slower release survives the first short hitstop. The
    // dark center keeps the face and the damage number legible at impact.
    if (dt < 0) continue
    const ratio = clamp(dt / Math.min(1.12, s.span - s.hit))
    const spread = out(ratio * 1.28)
    const gain = clamp((1 - ratio) * 1.74) * strength * (aims.length > 2 ? 0.73 : 1)
    const start = (s.hero % 32) * 0.53 + idx * 2.3
    const base = { x: q.x, y: q.y + 102 }
    const radius = (s.over ? 215 : 173) * (aims.length > 2 ? 0.72 : aims.length > 1 ? 0.83 : 1)
    const reach = radius * (0.31 + 0.69 * spread)
    const amount = s.over ? 7 : 4
    A.halo(base, reach * 1.83, gain * 0.8, glow, 0.17)
    A.halo(q, radius * 1.81, 0.53 * gain, glow)
    const normal = b.fade
    b.fade = gain
    for (let tier = 0; tier < 2; tier++) {
      const r = reach * (tier ? 1.09 : 1)
      b.ring(
        A,
        base,
        r,
        r * 0.23,
        -0.03,
        1,
        1.42 + tier * 1.54,
        start + t * (tier ? 2 : -2),
        tier ? 3.7 : tau,
        tier ? glow : light,
      )
    }
    if (!s.party) {
      const a = 0.18 * Math.cos(start)
      b.ring(A, q, reach * 0.96, reach * 0.8, a, 0.66 * (1 - ratio), 2.58, start + t * 1.31, 4.82, light)
      b.ring(A, q, reach * 1.04, reach * 0.86, a, 0.61 * (1 - ratio), 4.5, start - t * 0.8, 2.94, glow)
      F.halo(q, radius * 1.64, pulse * 0.61, light, 0.056)
    }
    for (let n = 0; n < amount; n++) {
      const a = (n * tau) / amount + start + spread * 0.42
      const pose = angle(q, reach * (1 + 0.16 * Math.sin(n * 12)), a)
      const fall = (s.party ? -1 : 1) * ratio * ratio * 81
      pose.y += fall
      const pen = n % 3 ? A : F
      const alpha = gain * Math.sin(Math.PI * ratio)
      if (spread > 0.26 && n % 2 === 0) {
        const f = clamp((spread - 0.26) * 1.65)
        b.mark(pen, pose, (0.41 + 0.18 * noise(n + s.hero)) * f, (a + 1.571) * 0.35 + ratio, 0.87 * f)
        A.halo(pose, 75, alpha * 0.46, glow)
      }
      const from = angle(q, reach * (0.64 + noise(n) * 0.22), a)
      A.line([from, pose], glow, 4, alpha * 0.57)
      A.line([from, pose], light, 1.2, alpha * 0.77)
      F.star(pose, 8 + 14 * noise(n + 8), a, alpha * 0.84, light)
      for (let j = 0; j < 3; j++) {
        const z = j + n * 41
        const point = angle(q, reach * (0.71 + noise(z + 4) * 0.9), a + noise(z) * 0.26)
        point.y += fall
        A.line(
          [point, angle(point, (-5 - noise(z + 26) * 42) * (1 - ratio), a + 0.08)],
          light,
          0.87 + 1.72 * noise(z),
          gain * 0.87,
        )
      }
    }
    b.fade = normal
  }
  return true
}
