import type { Actor } from './layout'
export type Point = { x: number; y: number }
export const tau = Math.PI * 2
export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const out = (v: number) => 1 - (1 - clamp(v)) ** 3
export const mix = (a: number, b: number, p: number) => a + (b - a) * p
// Packed RGB is three independent channels. Interpolating the packed
// integer directly makes the blue channel wrap several times per frame.
export function fadeTint(rgb: number, weight: number) {
  const saturate = clamp(weight)
  const mixByte = (value: number) => Math.round(255 - (255 - (value & 255)) * saturate)
  return (mixByte(rgb >>> 16) << 16) | (mixByte(rgb >>> 8) << 8) | mixByte(rgb)
}
// A stable sequence prevents individual sparks jumping between frames.
export const noise = (v: number) => {
  const n = Math.sin(v * 12.9898 + 3.14159) * 43758.5453
  return n - Math.floor(n)
}
export const angle = (p: Point, r: number, a: number) => ({
  x: p.x + Math.cos(a) * r,
  y: p.y + Math.sin(a) * r,
})
export const torso = (a: Actor) => ({ x: a.x, y: a.y - a.h * 0.54 })
export class Paint {
  constructor(
    public c: CanvasRenderingContext2D,
    public base: string,
    public light: string,
  ) {}
  line(points: Point[], color: string, width = 1, alpha = 1, closed = false, fill = false) {
    const c = this.c
    if (alpha < 0.008 || width < 0.01) return
    c.beginPath()
    c.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y)
    if (closed) c.closePath()
    c.globalAlpha = clamp(alpha)
    if (fill) {
      c.fillStyle = color
      c.fill()
    } else {
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
  }
  halo(p: Point, r: number, opacity: number, col = this.base, aspect = 1) {
    const c = this.c
    if (r < 0.5 || opacity < 0.005) return
    c.save()
    c.translate(p.x, p.y)
    c.scale(1, aspect)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, col)
    g.addColorStop(0.2, col + '96')
    g.addColorStop(0.57, col + '34')
    g.addColorStop(1, col + '00')
    c.fillStyle = g
    c.globalAlpha = clamp(opacity)
    c.fillRect(-r, -r, r * 2, r * 2)
    c.restore()
  }
  star(p: Point, r: number, a: number, alpha: number, col = this.light, n = 4) {
    this.line(
      Array.from({ length: n * 2 }, (_, i) => angle(p, i % 2 ? r * 0.16 : r, a + (i * Math.PI) / n)),
      col,
      0.8,
      alpha,
      true,
      true,
    )
  }
  ring(p: Point, r: number, alpha: number, w = 1, rot = 0, arc = tau, col = this.light) {
    if (alpha < 0.01 || r < 1) return
    const c = this.c
    c.beginPath()
    c.arc(p.x, p.y, r, rot, rot + arc)
    c.strokeStyle = col
    c.globalAlpha = clamp(alpha)
    c.lineWidth = w
    c.stroke()
  }
  glyph(p: Point, r: number, t: number, alpha: number, shape = 6, squash = 1) {
    if (alpha < 0.01 || r <= 0) return
    const c = this.c
    c.save()
    c.translate(p.x, p.y)
    c.scale(1, squash)
    c.rotate(t)
    const mid = { x: 0, y: 0 },
      P = (k: number, a: number) => angle(mid, r * k, a)
    this.ring(mid, r, alpha, 1.2)
    this.ring(mid, r * 0.955, alpha * 0.95, 0.7)
    this.ring(mid, r * 0.81, alpha * 0.78, 0.84)
    this.ring(mid, r * 0.5, alpha * 0.45, 1)
    for (let j = 0; j < 72; j++) {
      const a = (j * tau) / 72
      this.line([P(0.943, a), P(j % 6 ? 0.916 : 0.83, a)], this.light, j % 6 ? 0.62 : 2, alpha * 0.9)
    }
    for (let i = 0; i < shape; i++) {
      const a = (i * tau) / shape
      this.line([P(0.81, a), P(0.81, a + (4 * Math.PI) / shape)], this.light, 1, alpha * 0.8)
      this.line(
        [P(0.52, a), P(0.87, a + 0.055), P(1.085, a), P(0.87, a - 0.055)],
        this.light,
        1.25,
        alpha,
        true,
      )
      this.star(P(0.81, a), r * 0.063, a, alpha)
    }
    c.restore()
  }
  bolt(p: Point, q: Point, t: number, f: number) {
    const path = [p],
      turn = Math.floor(t * 22)
    for (let i = 1; i < 17; i++) {
      const e = Math.sin((i / 17) * Math.PI)
      const u = {
        x: mix(p.x, q.x, i / 17) + (noise(i + turn * 2) - 0.5) * e * 85,
        y: mix(p.y, q.y, i / 17) + (noise(i * 19 + turn) - 0.5) * e * 47,
      }
      path.push(u)
      if (i % 4 === 0)
        this.line([u, angle(u, 42, i + turn), angle(u, 105, i + 0.6 + turn)], this.light, 1, f * 0.75)
    }
    path.push(q)
    this.line(path, this.base, 18, f * 0.18)
    this.line(path, this.base, 7, f * 0.5)
    this.line(path, this.light, 2.6, f)
  }
  page(p: Point, a: number, w: number, f: number) {
    const c = this.c
    c.save()
    c.translate(p.x, p.y)
    c.rotate(a)
    c.scale(w, w)
    c.globalAlpha = clamp(f)
    c.fillStyle = '#ffe8bd'
    c.fillRect(-9, -13, 18, 26)
    c.fillStyle = '#775232'
    c.fillRect(-6, -9, 8, 2)
    for (let i = 0; i < 5; i++) c.fillRect(-6, -5 + i * 3, Math.sin(i) * 2 + 11, 0.8)
    c.restore()
  }
  shield(p: Point, r: number, f: number) {
    const { c } = this
    this.halo(p, r * 1.3, f * 0.33)
    this.ring(p, r, f * 0.9, 2.2)
    c.save()
    c.beginPath()
    c.arc(p.x, p.y, r, 0, tau)
    c.clip()
    const g = c.createRadialGradient(p.x, p.y, r * 0.25, p.x, p.y, r)
    g.addColorStop(0, this.base + '00')
    g.addColorStop(0.84, this.base + '3d')
    g.addColorStop(1, this.light + '87')
    c.globalAlpha = clamp(f)
    c.fillStyle = g
    c.fillRect(p.x - r, p.y - r, 2 * r, 2 * r)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const h = r / 4
        const pt = { x: p.x + i * h * 1.5, y: p.y + (j + (i % 2) * 0.5) * h * 1.732 }
        this.line(
          Array.from({ length: 6 }, (_, k) => angle(pt, h * 0.97, (k * tau) / 6)),
          this.light,
          0.78,
          f * 0.42,
          true,
        )
      }
    c.restore()
  }
}
export function projectile(p: Point, q: Point, t: number, arc: number) {
  return { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t) - Math.sin(Math.PI * t) * arc }
}
