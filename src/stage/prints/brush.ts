import { angle, clamp, noise, out, tau, type Paint, type Point } from '../paint'
import type { Signal } from '../timing'

export type Print = (b: Brush) => void
const ink = new Map<string, Path2D>()

// Reusable silhouettes are drawn in their own local coordinate systems.
// Cache the outlines, not the frames. All movement is driven by the impact time.
export class Brush {
  h: number
  charge: number
  dt: number
  lift: number
  fade: number
  envelope: number
  burst: number
  cold = '#101827'
  gold = '#ffe2a9'
  constructor(
    public action: Signal,
    public A: Paint,
    public F: Paint,
    public p: Point,
    public q: Point,
    public t: number,
  ) {
    this.h = action.hero
    this.charge = clamp(t / action.hit)
    this.dt = t - action.hit
    this.lift = out(this.charge * 1.6)
    this.fade = clamp((action.span - t) / Math.min(0.68, (action.span - action.hit) * 0.94))
    this.envelope = this.lift * this.fade
    this.burst = out(this.dt / 0.62)
  }
  ink(
    d: string,
    p: Point,
    size: number,
    rot: number,
    color: string,
    strength = 1,
    stroke = 0,
    aspect = 1,
    front = false,
  ) {
    if (Math.abs(size) < 0.001 || strength * this.envelope <= 0.002) return
    if (!ink.has(d)) ink.set(d, new Path2D(d))
    const path = ink.get(d)!,
      c = (front ? this.F : this.A).c
    c.save()
    c.translate(p.x, p.y)
    c.rotate(rot)
    c.scale(size * aspect, size)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = clamp(this.envelope * strength)
    if (stroke) {
      c.lineWidth = stroke / Math.abs(size)
      c.strokeStyle = color
      c.stroke(path)
    } else {
      c.fillStyle = color
      c.fill(path)
    }
    c.restore()
  }
  faceted(
    path: string,
    p: Point,
    size: number,
    rot: number,
    alpha = 1,
    col = this.A.light,
    shade = this.cold,
  ) {
    this.ink(path, p, size, rot, shade, 0.86 * alpha)
    this.ink(path, p, size, rot, col, alpha, 1.38)
  }
  specks(p: Point, r: number, count: number, col = this.gold, spin = 0.34) {
    const { A, t, envelope } = this
    for (let i = 0; i < count; i++) {
      const u = (noise(i * 71 + 1) + t * 0.42) % 1
      const a = angle(p, r * u, (i * tau) / count + t * spin)
      A.star(a, 1 + noise(i + 3) * 5, i + t, Math.sin(Math.PI * u) * envelope * 0.85, col)
    }
  }
  orbit(
    center: Point,
    r: number,
    rot: number,
    ratio: number,
    alpha: number,
    from = 0,
    length = tau,
    color = this.A.light,
    width = 1,
  ) {
    if (r < 0.1) return
    const c = this.A.c
    c.save()
    c.translate(center.x, center.y)
    c.rotate(rot)
    c.scale(1, ratio)
    this.A.ring({ x: 0, y: 0 }, r, alpha * this.envelope, width, from, length, color)
    c.restore()
  }
  fan(n: number, p: Point, r: number, rotate: number, color: string) {
    for (let i = 0; i < n; i++) {
      const a = rotate + (tau * i) / n
      const t = angle(p, r, a)
      const base = angle(p, r * 0.51, a)
      this.A.line([base, t], color, 1.5, this.envelope * 0.84)
      this.A.star(t, r * 0.036, a, this.envelope, color)
    }
  }
}
export const feather =
  'M-82 16 Q-43 -29 -9 -23 L-15 -16 L-2 -24 Q38 -28 81 -3 Q61 1 50 9 L32 9 L40 13 Q-5 27 -47 14 L-57 10 L-62 13 Z'
export const featherLine =
  'M-99 20 Q-20 -4 79 -3 M-37 6 L-19 -13 M-18 2 L-3 -13 M5 -1 L18 -13 M-33 6 L-14 13 M-7 1 L13 10 M18 -1 L34 4'
export const petal = 'M0 35 Q-41 2 -23 -23 Q-12 -35 0 -19 Q15 -37 25 -19 Q37 4 0 35Z'
export const droplet = 'M0 -42 Q28 3 22 20 Q13 42 -9 36 Q-34 29 -22 5Z'
export const lozenge = 'M0 -47 L26 -4 L0 47 L-26 -4 Z'
export const littleStar = 'M0 -39 Q4 -6 27 0 Q4 6 0 39 Q-4 6 -27 0 Q-4 -6 0 -39Z'
