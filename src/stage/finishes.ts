import { Paint, type Point, mix, angle, projectile, clamp, noise, out, tau } from './paint'
import type { Signal } from './timing'

// Each finish follows the same contact timestamp used by the battle simulator,
// screen shake, damage text and Web Audio. The larger silhouettes live behind
// the targets. Only the cutting edge and a short bloom cross the front plane.
type Hit = {
  back: Paint
  front: Paint
  dt: number
  t: number
  target: Point
  origin: Point
  index: number
  level: number
  power: number
}

function ellipse(
  pen: Paint,
  center: Point,
  radius: number,
  ratio: number,
  rot: number,
  color: string,
  width: number,
  opacity: number,
  start = 0,
  arc = tau,
) {
  if (radius < 1 || opacity < 0.006 || width < 0.1) return
  const c = pen.c
  c.save()
  c.translate(center.x, center.y)
  c.rotate(rot)
  c.scale(1, ratio)
  pen.ring({ x: 0, y: 0 }, radius, opacity, width, start, arc, color)
  c.restore()
}
function cut(pen: Paint, p: Point, q: Point, width: number, alpha: number, color: string, core = pen.light) {
  if (width < 0.1 || alpha < 0.005) return
  pen.line([p, q], color, width * 3, alpha * 0.1)
  pen.line([p, q], color, width, alpha * 0.38)
  pen.line([p, q], core, Math.max(1.2, width * 0.19), alpha)
}
function pin(h: Hit, color: string, r = 1) {
  const { back: A, front: F, dt, target: q, t, index, level, power } = h
  if (dt < 0 || dt > 0.86) return
  const glow = Math.exp(-dt * 7.8) * level,
    spread = out(dt / 0.84)
  const ground = { x: q.x, y: q.y + 92 }
  A.halo(q, (241 + 138 * spread) * r, glow * 0.8, color)
  F.halo(q, (150 + 43 * spread) * r, glow * 0.85, color)
  F.halo(q, 411 * r, glow * 0.79, F.light, 0.04)
  F.star(q, 76 * glow * r, t * 0.81, glow)
  ellipse(A, ground, 229 * spread * r, 0.18, -0.018, color, 9 * (1 - spread), level * 0.81)
  ellipse(A, ground, 187 * spread * r, 0.16, 0.027, A.light, 6 * (1 - spread), level * 0.8)
  const fade = (1 - dt / 0.86) * level
  for (let i = 0; i < Math.round(21 * power); i++) {
    const seed = i + 91 * index
    const phi = noise(seed + 64) * tau
    const a = angle(q, (48 + noise(seed) * 171) * r * spread, phi)
    a.y += dt * dt * 191
    F.line(
      [a, angle(a, 6 + 28 * (1 - spread), phi)],
      i % 3 ? color : F.light,
      1.4 + noise(seed + 17) * 1.5,
      fade,
    )
    if (i % 4 === 0) F.star(a, 2 + noise(seed) * 7, t * 1.7, fade)
  }
}
function armature(h: Hit) {
  const { back: A, front: F, dt, t, target: q, index, level } = h
  const source = { x: q.x - 260 + 72 * index, y: 18 }
  const v = { x: q.x - source.x, y: q.y - source.y }
  const normal = -Math.atan2(v.x, v.y)
  const ready = out((dt + 0.95) / 0.59) * clamp((0.57 - dt) / 0.38) * level
  const live = out((dt + 0.31) / 0.31)
  for (let j = 0; j < 4; j++) {
    const k = 0.15 + j * 0.15
    const pt = projectile(source, q, k, 0)
    const r = (85 - j * 11) * (1 - 0.59 * live) * ready
    ellipse(A, pt, r, 0.356, normal, A.base, 11, ready * 0.68)
    ellipse(A, pt, r + 3, 0.36, normal, A.light, 2.5, ready * 0.94, t * 1.6 + j, 5.3)
    ellipse(A, pt, r * 0.78, 0.36, normal, A.light, 1.55, ready * 0.81)
    if (j < 3)
      for (const side of [-1, 1]) {
        const a = angle(pt, side * r, normal)
        A.line([a, angle(a, side * 14, normal)], A.light, 2, ready)
      }
  }
  const head = projectile(source, q, live, 0)
  cut(A, source, head, 5, ready * 0.72, A.base)
  if (dt > -0.31 && dt < 0.69) {
    const hit = out((dt + 0.078) / 0.081) * clamp((0.57 - dt) / 0.46) * level
    A.halo(head, 143, ready * 0.79)
    A.star(head, 33, t, ready)
    cut(F, source, head, 31 * hit, hit, '#399aff')
    for (let j = 0; j < 2; j++) {
      const path = Array.from({ length: 30 }, (_, i) => {
        const k = (i / 29) * live,
          phi = t * 23 + k * 19 + j * Math.PI
        const a = projectile(source, q, k, 0)
        return angle(a, (15 + 21 * (1 - k)) * Math.sin(phi) * Math.sin(k * Math.PI), normal)
      })
      F.line(path, j ? A.base : A.light, 1.8, ready * 0.8)
    }
    if (hit > 0.04) F.bolt({ x: source.x + 64, y: source.y }, q, t, hit * 0.69)
    for (let i = 0; i < 5; i++) {
      const pt = angle(q, 102 + noise(i) * 108, i * 2.53)
      if (hit > 0.04) F.bolt(q, pt, t + i, hit * 0.67)
    }
  }
  pin(h, '#3d9aff')
}

function crescent(h: Hit) {
  const { back: A, front: F, target: q, dt, index, level, t } = h
  for (let j = 0; j < 3; j++) {
    const u = clamp((dt + 0.41 - j * 0.105) / 0.68)
    if (u <= 0 || u >= 1) continue
    const a = (index % 2 ? 1 : -1) * (j === 1 ? -1 : 1)
    const glow = level * Math.sin(u * Math.PI)
    const edge: Point[] = [],
      inside: Point[] = []
    for (let i = 0; i <= 31; i++) {
      const f = i / 31
      const x = q.x + a * (153 * Math.sin(f * Math.PI) + 130 * (u - 0.5) - 127 + 33 * j)
      const y = q.y + 194 - 337 * u + 157 - 358 * f
      edge.push({ x, y })
      inside.unshift({ x: x - a * (26 + 22 * j) * Math.sin(f * Math.PI), y: y + 18 * Math.sin(f * Math.PI) })
    }
    A.line([...edge, ...inside], j === 1 ? '#ef133f' : '#810f31', 1, glow * 0.72, true, true)
    F.line(edge, '#fb1a36', 11, glow * 0.46)
    F.line(edge, '#ffedce', 2.1, glow * 0.93)
    F.star(edge[28], 16, t + j, glow)
  }
  if (dt > -0.2 && dt < 0.89) {
    for (let i = 0; i < 28; i++) {
      const k = clamp((dt + 0.196 - noise(i * 3) * 0.27) / 0.79)
      const a = Math.sin(k * Math.PI) * level
      if (a < 0.005) continue
      const dx = noise(i * 7) - 0.5
      const pt = {
        x: q.x + dx * (48 + 299 * k),
        y: q.y + 122 - (165 + 343 * noise(i + 21)) * k + 188 * k * k,
      }
      const dir = Math.atan2(-280 + 349 * k, dx * 278)
      const l = 5 + noise(i + 112) * 15
      const tri = [
        angle(pt, -l, dir),
        angle(pt, l * 0.33, dir - 0.38),
        angle(pt, l, dir),
        angle(pt, l * 0.28, dir + 0.59),
      ]
      A.line(tri, i % 2 ? '#eb1534' : '#ff5039', 1, a, true, true)
      A.line(tri.slice(0, 3), '#ffab7e', 1.2, a)
    }
  }
  pin(h, '#f32844', 0.91)
}
function crossing(h: Hit) {
  const { dt, level, target: q, back: A, front: F, t, index } = h
  const slice = clamp((dt + 0.22) / 0.41)
  const edge = Math.sin(slice * Math.PI) * level
  const rot = -0.59 + index * 0.15
  const a = angle(q, -365, rot),
    b = angle(q, 353, rot)
  cut(F, a, projectile(a, b, slice, 31), 16, edge, '#ae77f5')
  cut(F, angle(a, 13, rot + 1.57), projectile(a, b, slice, 13), 2, edge, '#d9baff')
  if (dt > -0.12 && dt < 1.21) {
    for (let i = 0; i < 10; i++) {
      const k = clamp((dt + 0.12 - noise(i + 1) * 0.36) / 0.93)
      const f = Math.sin(k * Math.PI) * level
      if (f < 0.007) continue
      const swirl = (v: number) => ({
        x: q.x + (noise(i + 3) - 0.5) * 91 + 95 * Math.sin(4 * v + i) * v - 179 * v * v,
        y: q.y + 47 - (230 + noise(i) * 128) * v,
      })
      const point = swirl(k)
      const curve = Array.from({ length: 14 }, (_, j) => swirl(Math.max(0, k - 0.21 * (1 - j / 13))))
      A.line(curve, '#8460e0', 9, f * 0.39)
      A.line(curve, '#eee4ff', 1.76, f)
      A.halo(point, 67, f, '#bd83ff')
      A.star(point, 15, t * 0.68, f, '#cfecff')
    }
  }
  pin(h, '#ab80e9', 0.82)
}

function inkstroke(h: Hit) {
  const { back: A, front: F, target: q, dt, t, level, index } = h
  const arrive = clamp((dt + 0.56) / 0.72)
  const pressure = Math.sin(arrive * Math.PI)
  const pos = (u: number) => ({
    x: q.x - 283 + 425 * u + 87 * Math.sin(8.64 * u),
    y: q.y + 127 - 209 * u - 101 * Math.sin(5.4 * u),
  })
  if (dt > -0.56 && dt < 0.48) {
    const k = clamp(1 - dt / 0.48) * level
    const body = Array.from({ length: 46 }, (_, i) => pos((arrive * i) / 45))
    const c = F.c
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.lineCap = 'round'
    for (let i = 1; i < body.length; i++) {
      const strength = (Math.sin((i * Math.PI) / 45) * 0.74 + 0.26) * (1 + 0.3 * Math.sin(i * 0.52))
      F.line([body[i - 1], body[i]], '#241c21', 22 * strength, k * 0.86)
    }
    c.restore()
    F.line(body, '#f9d9a1', 1.4, k)
    const tip = pos(arrive)
    F.star(tip, 39, t, pressure * k)
    const feather = Array.from({ length: 23 }, (_, i) => ({
      x: tip.x + 90 * (i / 22) + 25 * Math.sin(i / 8),
      y: tip.y - (157 * i) / 22,
    }))
    for (let i = 7; i < 22; i++) {
      const b = feather[i],
        w = 22 * Math.sin(((i - 6) / 16) * Math.PI)
      for (const side of [-1, 1])
        F.line(
          [b, { x: b.x + side * w + 11, y: b.y + w * 0.35 * side - 12 }],
          F.light,
          4.5,
          pressure * 0.76 * k,
        )
    }
    F.line(feather, F.light, 2.2, pressure * k)
  }
  if (dt > 0 && dt < 0.85) {
    const stamp = clamp(1 - dt / 0.85) * level
    const radius = 54 + 57 * out(dt / 0.09)
    const c = F.c
    c.save()
    c.globalCompositeOperation = 'source-over'
    F.ring(q, radius, stamp * 0.96, 10, -0.15, 6.24, '#841411')
    F.ring(q, radius - 11, stamp * 0.94, 2, 0, tau, '#cb4538')
    for (let j = 0; j < 5; j++) {
      const theta = -1.14 + j * 2.399
      const pt = angle(q, radius * 0.71, theta)
      F.line([pt, angle(q, radius * 0.71, theta + 2.399)], '#c5462e', 6, stamp * 0.97)
    }
    c.restore()
    for (let i = 0; i < 8; i++) {
      const fly = out(dt / (0.48 + noise(i) * 0.46))
      const pt = angle(q, fly * (129 + noise(i + index) * 167), 2.4 * i)
      pt.y += dt * dt * 145
      A.page(pt, t * 3 + i, 1.26 + noise(i + 1) * 0.66, stamp)
    }
  }
  pin(h, '#f6d594', 0.75)
}
function parabola(h: Hit) {
  const { back: A, front: F, target: q, dt, t, level, index } = h
  for (let j = 0; j < 3; j++) {
    const v = clamp((dt + 0.54 - j * 0.13) / 0.59)
    const energy = Math.sin(v * Math.PI) * level
    if (energy <= 0.006) continue
    const start = { x: q.x + 299 - 138 * j, y: -73 }
    const path = Array.from({ length: 47 }, (_, i) => {
      const f = v * (i / 46),
        bend = Math.sin(f * Math.PI)
      return { x: mix(start.x, q.x, f) + bend * (126 - 116 * j), y: mix(start.y, q.y, f * f) }
    })
    const tip = path[46]
    A.line(path, '#778aff', 19, energy * 0.29)
    F.line(path, '#f0eaff', 2.2, energy * 0.77)
    A.halo(tip, 77, energy, '#b4a4ff')
    F.star(tip, 27, t * 0.92, energy)
  }
  if (dt >= -0.08 && dt < 1.1) {
    const u = clamp((dt + 0.08) / 1.18)
    const strength = Math.sin(Math.PI * Math.pow(u, 0.68)) * level
    const r = 61 + out(u) * 163
    for (let j = 0; j < 4; j++) {
      const spin = 0.64 * j + dt * 1.1 + index * 0.45
      ellipse(A, q, r + 13 * j, 0.24, spin, j % 2 ? '#9e99ff' : '#7ed3ff', 4.4, strength)
      ellipse(F, q, r + 13 * j, 0.24, spin, F.light, 2.1, strength, 0, Math.PI)
      const b = angle(q, r + 13 * j, spin)
      A.halo(b, 49, strength)
      F.star(b, 11 + (t % 1), spin, strength)
    }
    F.star(q, 148 * (1 - u), 0.19 + t * 0.26, strength * 0.89, '#efe5ff', 8)
  }
  pin(h, '#98a3ff', 0.85)
}
function medallion(pen: Paint, p: Point, r: number, rotation: number, alpha: number) {
  if (r < 2 || alpha < 0.02) return
  const c = pen.c
  const flat = 0.09 + 0.91 * Math.abs(Math.cos(rotation))
  c.save()
  c.translate(p.x, p.y)
  c.rotate(-0.29)
  c.scale(flat, 1)
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = alpha
  const g = c.createLinearGradient(-r, -r, r, r)
  ;['#ffd781', '#ad6226', '#fad37d', '#fff2b6', '#ba6821', '#fbdb7a'].forEach((color, i) =>
    g.addColorStop(i / 5, color),
  )
  const mid = { x: 0, y: 0 }
  c.beginPath()
  c.arc((-0.1 * r) / flat, 0, r, 0, tau)
  c.fillStyle = '#703918'
  c.fill()
  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.fillStyle = g
  c.fill()
  pen.ring(mid, r * 0.89, alpha, r * 0.052, 0, tau, '#9a5421')
  pen.ring(mid, r * 0.83, alpha, r * 0.023, 0, tau, '#fff0aa')
  for (let i = 0; i < 22; i++) {
    const a = (tau * i) / 22
    pen.line([angle(mid, r * 0.694, a), angle(mid, r * 0.77, a)], '#9b541d', r * 0.034, alpha)
  }
  const corners = Array.from({ length: 4 }, (_, i) => angle(mid, r * 0.63, (i * Math.PI) / 2))
  pen.line(corners, '#874014', r * 0.047, alpha, true)
  pen.star(mid, r * 0.54, Math.PI / 4, alpha, '#aa6225')
  pen.star(mid, r * 0.42, 0, alpha, '#fff2b1')
  c.restore()
}
function treasure(h: Hit) {
  const { dt, t, back: A, front: F, level, target: q, index, power } = h
  const k = clamp((dt + 0.67) / 0.67)
  const center = { x: q.x + 92 * (1 - k), y: mix(-124, q.y, k * k) }
  const stamp = level * clamp((0.21 - dt) / 0.18)
  if (stamp > 0.02) {
    const size = (47 + 63 * k) * Math.min(1, power)
    A.halo(center, 256, stamp * 0.85, '#fac048')
    for (let i = -1; i <= 1; i++)
      A.line(
        [
          { x: center.x + i * size * 0.55, y: center.y - 344 },
          { x: center.x + i * size * 0.55, y: center.y },
        ],
        '#ffb849',
        15,
        stamp * k * 0.43,
      )
    medallion(A, center, size, 6.28 * k + index * Math.PI, stamp)
    F.star(angle(center, size, -1.16), 27, t, stamp)
  }
  if (dt > 0 && dt < 1.19) {
    const life = Math.min(1, (1.19 - dt) * 3) * level
    for (let i = 0; i < 13; i++) {
      const a = noise(i * 7 + index)
      const p = { x: q.x + (a - 0.5) * 582 * dt, y: q.y - (192 + noise(i + 39) * 573) * dt + 714 * dt * dt }
      if (p.y > 605) continue
      const r = 6 + noise(i + index + 34) * 13
      const bright = life * clamp((604 - p.y) / 62)
      medallion(i % 4 ? A : F, p, r, dt * 13 + i, bright)
      if (i % 3 === 0) F.star(angle(p, r, 0.65), 10, i + t, bright)
    }
  }
  pin(h, '#ffbd52', 0.79)
}

const spectral = ['#829aff', '#fa6b83', '#ffd67d', '#77e6ed', '#daa0ff', '#abed76']
function harmony(h: Hit) {
  const { back: A, front: F, dt, level, t, target: q, index, origin } = h
  for (let j = 0; j < 6; j++) {
    const f = clamp((dt + 0.72 - j * 0.04) / 0.64)
    const glow = Math.sin(f * Math.PI) * level
    const color = spectral[(j + index) % 6]
    if (glow > 0.004) {
      const start = { x: origin.x + 40, y: origin.y + j * 6 }
      const tones = Array.from({ length: 40 }, (_, i) => {
        const k = (f * i) / 39
        const p = projectile(start, q, k, (j - 2) * 78)
        p.y += Math.sin(k * 17 + j + t * 4.9) * 23 * Math.sin(k * Math.PI)
        return p
      })
      A.line(tones, color, 7, glow * 0.28)
      A.line(tones, color, 1.8, glow)
      F.star(tones[39], 9, t + j, glow, '#fffcec')
    }
    const k = clamp((dt + 0.041 - j * 0.031) / 0.82)
    if (k <= 0 || k >= 1) continue
    const r = 37 + out(k) * 181
    const a = (j * tau) / 6 + t * 0.72
    const l = angle(q, r, a)
    const energy = Math.sin(k * Math.PI) * level
    const path = Array.from({ length: 35 }, (_, i) => {
      const u = i / 34
      const w = Math.sin(u * Math.PI) * 29 * Math.sin(u * tau)
      return angle(angle(q, r * Math.sin(u * Math.PI), a), w, a + Math.PI / 2)
    })
    A.line(path, color, 6, energy * 0.69)
    F.line(path, color, 1.4, energy * 0.81)
    A.halo(l, 96, energy, color)
    F.star(l, 24, t * 0.61, energy, color, 6)
  }
  pin(h, '#86e3cc', 0.68)
}
const cast: Partial<Record<number, (h: Hit) => void>> = {
  3086: armature,
  3120: crescent,
  3128: crossing,
  3114: inkstroke,
  3048: parabola,
  3156: treasure,
  3146: harmony,
}
export function finish(s: Signal, back: Paint, front: Paint, origin: Point, points: Point[], t: number) {
  const render = cast[s.hero]
  if (!render || !s.big || s.party) return false
  const dt = t - s.hit
  if (dt < -1 || dt > 1.32) return true
  const power = s.legend ? 1.17 : s.over ? 1.04 : 0.86
  const level =
    clamp((s.span - t) / 0.4) * (s.legend ? 1 : s.over ? 0.94 : 0.84) * (points.length > 2 ? 0.85 : 1)
  for (const [index, target] of points.entries())
    render({ dt, t, origin, level, target, index, power, back, front })
  return true
}
