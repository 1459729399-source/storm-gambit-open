import type { Actor } from './layout'
import type { Signal } from './timing'
import type { Volley } from '../engine/model'
import { angle, clamp, noise, out, Paint, type Point, projectile, tau, torso } from './paint'

const colors: Record<Volley['kind'], [string, string]> = {
  spark: ['#61b2fa', '#d5fdff'],
  spore: ['#76d375', '#dcf692'],
  ember: ['#cc505d', '#ffb58f'],
  pursuit: ['#e7a557', '#fff2ac'],
  starlight: ['#82aafa', '#f8fafa'],
  burn: ['#ff663d', '#ffdc80'],
}

// Secondary hits are routed to the same actor IDs as the combat log. A caster
// on the bench fires from above the team, clear of the frontline's silhouettes.
export class Resonance {
  locations = new Map<number, Point>()
  allies: Point[] = []
  targets: Point[] = []
  strikers: Point[] = []
  guards: Point[] = []
  volleys: { shot: Volley; from: Point; to: Point }[] = []
  constructor(
    private s: Signal,
    list: Actor[],
  ) {
    const { fx } = s
    for (const a of list) {
      if (a.dead) continue
      const point = torso(a)
      this.locations.set(a.uid, point)
      if (a.uid > 0) this.allies.push(point)
      else this.targets.push(point)
      if (fx.strikers?.includes(a.uid)) this.strikers.push(point)
      if (fx.guards?.includes(a.uid)) this.guards.push(point)
    }
    for (const shot of fx.volleys || []) {
      const from = this.locations.get(shot.from) ?? { x: 200 + noise(shot.from) * 430, y: 209 }
      const to = this.locations.get(shot.to)
      if (to) this.volleys.push({ shot, from, to })
    }
  }
  paint(A: Paint, F: Paint, t: number) {
    const { hit, span, fx, big } = this.s
    const dt = t - hit
    const fade = clamp((span - t) / 0.23)
    // A guard is rendered independently from an attack by a different enemy.
    if (this.guards.length) {
      const ward = new Paint(F.c, '#6facff', '#dffbff')
      for (const pt of this.guards) ward.shield(pt, out(t / Math.max(0.12, hit)) * 124, fade * 0.75)
    }
    if (dt < -0.64 || dt > 0.79) return
    const a = clamp((dt + 0.52) * 3) * clamp(1 - dt * 1.27) * fade
    if (fx.fields?.includes('薪血')) {
      const red = new Paint(A.c, '#c92536', '#ffbc84')
      for (const q of this.allies) {
        const root = { x: q.x, y: q.y + 109 }
        red.halo(root, 159, a * 0.65, red.base, 0.43)
        for (let i = 0; i < 13; i++) {
          const y = clamp(1.45 * (dt + 0.49) - noise(i) * 0.54)
          const p = { x: q.x + Math.cos(y * 3 + i * 2.39) * 76, y: root.y - 201 * y }
          red.line([p, angle(p, 36, Math.PI * 0.5)], red.base, 2, Math.sin(y * Math.PI) * a)
          red.star(p, 7 + 4 * noise(i), 1.59, a * Math.sin(y * Math.PI))
        }
      }
    }
    if (fx.fields?.includes('仪式')) {
      const ring = new Paint(A.c, '#cc99ff', '#f7eeff')
      const q = { x: 439, y: 357 }
      for (let j = 0; j < 3; j++) {
        const phase = out((dt + 0.42 - j * 0.09) * 1.75)
        ring.ring(q, 85 + phase * 275, a, 2.4 - j * 0.73, t * (j + 1) * 0.44, tau * 0.86)
        for (let k = 0; k < 7; k++) ring.star(angle(q, 85 + phase * 275, (k * tau) / 7 + 0.87 * t), 10, t, a)
      }
    }
    if (fx.fields?.includes('中毒')) {
      const cloud = new Paint(A.c, '#5db66c', '#e8ffb0')
      for (const q of this.targets) {
        cloud.halo(q, 161, a * 0.4)
        for (let i = 0; i < 16; i++) {
          const k = clamp(dt + 0.61 - noise(i) * 0.34)
          const u = { x: q.x + Math.sin(i * 2.4 + k) * 82, y: q.y + 116 - 301 * k }
          const v = Math.sin(Math.PI * k) * a
          cloud.ring(u, 7 + 9 * noise(i + 9), v, 1.3)
          cloud.halo(u, 33, v * 0.5)
        }
      }
    }
    for (const [i, { shot, from, to }] of this.volleys.entries()) {
      const [base, light] = colors[shot.kind]
      const pen = new Paint(F.c, base, light)
      const beats = Math.min(shot.count, shot.kind === 'starlight' ? 7 : 3)
      for (let index = 0; index < beats; index++) {
        const offset = (i % 4) * 0.026 + index * 0.046
        const u = dt - offset
        const alpha = fade * clamp(1 - u * 3.2) * clamp((u + 0.46) * 7) * (big ? 0.76 : 1)
        if (alpha < 0.01) continue
        if (shot.kind === 'spark') {
          if (this.s.motif === 'volts' && this.s.big) continue
          const origin = { x: to.x - 175 + noise(i) * 253, y: -25 }
          const end = projectile(origin, to, clamp((u + 0.17) * 5.9), 0)
          if (u > -0.17 && u < 0.3) {
            pen.bolt(origin, end, t + i, alpha)
            pen.halo(end, 104, alpha * 0.86)
          }
        } else if (shot.kind === 'spore' || shot.kind === 'burn') {
          if (u < 0) continue
          const k = out(u / 0.38)
          const c = A.c
          c.save()
          c.globalCompositeOperation = 'lighter'
          A.halo(to, 128, alpha * 0.72, base)
          for (let l = 0; l < 12; l++) {
            const pt = angle(to, k * (54 + noise(l) * 59), l * 2.4 + t)
            if (shot.kind === 'burn') pen.line([pt, { x: pt.x + 5, y: pt.y - 54 }], base, 2.5, alpha)
            else pen.ring(pt, (1 - k * 0.65) * (10 + noise(l) * 16), alpha, 1.3)
          }
          c.restore()
        } else {
          const star = shot.kind === 'starlight'
          const start = star ? { x: 358 + noise(i + index * 11) * 621, y: 119 + noise(index) * 53 } : from
          const bend = star ? 112 + 67 * noise(index + i) : (i % 2 === 0 ? 1 : -1) * (74 + noise(i) * 102)
          const k = clamp((u + 0.43) / 0.43)
          const pt = projectile(start, to, k ** 1.38, bend)
          const points = Array.from({ length: 13 }, (_, n) =>
            projectile(start, to, Math.max(0, k ** 1.38 - (12 - n) * 0.026), bend),
          )
          pen.line(points, base, 7, alpha * 0.31)
          pen.line(points, light, 1.75, alpha)
          pen.halo(pt, 47, alpha * 0.85)
          pen.star(pt, star ? 16 : 12, t + i, alpha)
          if (u >= 0) pen.ring(to, 7 + out(u / 0.35) * 56, alpha, 0.96)
        }
      }
    }
  }
}
