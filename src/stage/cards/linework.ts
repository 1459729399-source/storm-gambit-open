import { angle, clamp, noise, out, tau, type Paint, type Point } from '../paint'
import type { Signal } from '../timing'
import type { Phrase } from './score'
import { stamp } from './etchings'

export type Curve = (u: number) => Point
export function trace(curve: Curve, from = 0, through = 1, steps = 20) {
  return Array.from({ length: steps + 1 }, (_, i) => curve(from + ((through - from) * i) / steps))
}

// One short-lived brush shared by every target of a single rendered frame.
// Do not advance state here. Replaying a frame at a slower speed yields the
// same trajectory and debris, without accumulating live emitters or timers.
export class Stroke {
  dt: number
  lift: number
  flight: number
  pulse: number
  release: number
  fade: number
  scale: number
  strength: number
  launch: number
  tempo: number
  glow: string
  light: string
  constructor(
    public s: Signal,
    public card: Phrase,
    public A: Paint,
    public F: Paint,
    public t: number,
    public p: Point,
    public joint: Point,
    public aims: Point[],
  ) {
    this.dt = t - s.hit
    this.lift = out(t / Math.min(0.38, s.launch + 0.05))
    this.launch = clamp(t / s.launch)
    this.flight = clamp((t - s.launch) / (s.hit - s.launch))
    this.tempo = clamp(this.dt / Math.min(0.66, s.span - s.hit))
    this.pulse = this.dt < 0 ? 0 : Math.exp(-this.dt * 11.5)
    this.release = out(this.tempo)
    this.fade = this.lift * clamp((s.span - t) / 0.24) * clamp(1 - this.tempo ** 1.5)
    this.scale = (0.91 + 0.14 * (s.accent - 1)) * (aims.length <= 1 ? 1 : aims.length === 2 ? 0.87 : 0.76)
    this.strength = (0.8 + 0.1 * (s.accent - 1)) * (aims.length > 2 ? 0.82 : 1)
    this.glow = card.color
    this.light = F.light
  }
  mark(pen: Paint, q: Point, size: number, rot = 0, alpha = 1, aspect = 1) {
    stamp(pen, this.card.token, q, size * this.scale, rot, this.glow, alpha * this.fade, aspect)
  }
  ring(
    pen: Paint,
    p: Point,
    rx: number,
    ry: number,
    rot: number,
    alpha: number,
    width = 1,
    start = 0,
    arc = tau,
    col = this.light,
  ) {
    if (rx < 0.5 || ry < 0.5 || alpha <= 0) return
    const ctx = pen.c
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, rx, ry, rot, start, start + arc)
    ctx.strokeStyle = col
    ctx.globalAlpha = clamp(alpha * this.fade)
    ctx.lineWidth = width
    ctx.stroke()
    ctx.restore()
  }
  // Follow the tangent of the curve. The taper is cut as a single ribbon
  // to keep bright seams out of the trail at very small camera scales.
  thread(pen: Paint, curve: Curve, from: number, to: number, width: number, alpha: number, col = this.glow) {
    const f = alpha * this.fade
    if (f < 0.01 || to - from < 0.001 || width <= 0.01) return
    const points = trace(curve, from, to, 24)
    const a: Point[] = [],
      b: Point[] = []
    for (const [i, p] of points.entries()) {
      const l = points[Math.max(0, i - 1)],
        r = points[Math.min(24, i + 1)]
      const theta = Math.atan2(r.y - l.y, r.x - l.x) + Math.PI / 2
      const v = Math.sin((i / 24) * Math.PI * 0.84) * width * 0.5
      a.push(angle(p, v, theta))
      b.push(angle(p, -v, theta))
    }
    pen.line(a.concat(b.reverse()), col, 1, f * 0.55, true, true)
    pen.line(points, col, width * 0.2, f * 0.51)
    pen.line(points, this.light, Math.max(1, width * 0.054), f * 0.91)
  }
  wake(q: Point, i: number) {
    const { A, F, dt, release: k, pulse, scale, fade, glow, light, card } = this
    if (dt < 0 || !fade) return
    const f = fade * this.strength,
      r = (39 + k * 83) * scale
    const soft = ['fog', 'vine', 'drain'].includes(card.form)
    A.halo(q, r * 2.45, f * (soft ? 0.48 : 0.66), glow)
    F.halo(q, (80 + pulse * 64) * scale, pulse * 0.62, glow)
    F.halo(q, (184 + pulse * 73) * scale, pulse * 0.58, light, 0.068)
    F.star(q, (28 + pulse * 43) * scale, 0.24, pulse * 0.98, light)
    if (!soft) {
      const theta = [-0.16, 0.34, -0.46][this.s.accent - 1] ?? 0
      this.ring(F, q, r * 1.01, r * 0.71, theta, (1 - k) * 0.9, 1 + 4 * pulse, theta * 0.5, 4.92)
      this.ring(F, q, r * 1.13, r * 0.8, theta, (1 - k) * 0.65, 1.7, 1.6, 2.33, glow)
    }
    const count = 11 + this.s.accent * 4
    for (let n = 0; n < count; n++) {
      const a = n * 2.4 + i * 0.3 + this.s.hero * 0.1,
        l = (31 + 119 * noise(n * 3 + 1)) * k * scale
      const point = angle(q, l, a)
      point.y += (soft ? -1 : 1) * dt * dt * 209
      if (soft && n % 3 === 1) {
        F.ring(point, 3 + 8 * noise(n), f * 0.73, 1.1)
      } else {
        const size = scale * (5 + 18 * noise(n + 4)) * (0.4 + pulse)
        const tip = angle(point, size, a)
        F.line(
          [tip, angle(point, 2.1, a + 1.57), angle(point, -size * 0.58, a), angle(point, 2.1, a - 1.57)],
          n % 3 ? light : glow,
          1,
          f * 0.95,
          true,
          true,
        )
      }
      if (n % 5 === 0) F.star(point, (4 + 9 * noise(n + 2)) * scale, a + k, f, light)
    }
  }
}
