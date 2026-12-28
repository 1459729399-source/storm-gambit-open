import { angle, clamp, noise, out, tau, type Point } from '../paint'
import { type Stroke, trace } from './linework'

function wall(b: Stroke, q: Point) {
  const { A, F, card, launch, flight, fade, release, light, pulse, glow, t } = b
  const k = out(0.41 * launch + 0.59 * flight)
  const size = (b.aims.length > 1 ? 0.73 : 1) * k
  const r = 127 * size
  const base = { x: q.x, y: q.y + 110 }
  if (card.form === 'dome') {
    F.shield(q, r * (1.14 + 0.13 * pulse), fade * 0.78)
    for (let j = 0; j < 3; j++) {
      b.ring(A, q, r * 1.3, r * 0.52, (j / 3) * Math.PI + 0.38 * t, 0.9, 1.42, t + j, 4.7)
      const pt = angle(q, r * 1.12, (j * tau) / 3 + t * 0.57)
      b.mark(F, pt, k * 0.72, -0.25 + 0.26 * Math.sin(t * 4 + j), 0.92)
    }
    F.halo({ x: q.x, y: q.y + 58 }, 144, pulse * 0.63, glow, 0.3)
    return
  }
  const max = b.aims.length > 1 ? 1 : 2
  for (let j = -max; j <= max; j++) {
    const x = q.x + j * 79 * size
    const top =
      base.y -
      (281 - 28 * Math.abs(j) + pulse * 21) * out((launch * 0.49 + flight * 0.79) * 1.22 - Math.abs(j) * 0.17)
    if (top > base.y - 48) continue
    const w = 38 * size
    const path = [
      { x: x - w, y: base.y },
      { x: x - w, y: top + 42 },
      { x, y: top },
      { x: x + w, y: top + 42 },
      { x: x + w, y: base.y },
    ]
    A.line(path, glow, 1, fade * 0.16, true, true)
    A.line(path, glow, 6 * size, fade * 0.59)
    A.line(path, light, 1.62, fade * 0.97)
    F.line(
      [
        { x: x - w, y: base.y },
        { x, y: base.y - 24 },
        { x: x + w, y: base.y },
      ],
      light,
      1.5,
      fade * 0.79,
    )
    A.star({ x, y: top }, 17 * size, t, fade)
    b.mark(A, { x, y: top + 53 }, 0.74 * k, card.token === 'gear' ? t * 3 : 0)
    if (release > 0) {
      const h = base.y + (top - base.y) * release
      F.halo({ x, y: h }, 86 * size, fade * 0.4, glow, 0.21)
    }
  }
}
function benediction(b: Stroke, q: Point, index: number) {
  const { A, F, flight, t, scale, fade, glow, light, card, release, launch, pulse } = b
  const base = { x: q.x, y: q.y + 98 }
  const fountain = card.form === 'spring'
  const points = fountain ? 5 : 4
  const rise = out(0.25 * launch + 0.75 * flight)
  for (let i = 0; i < points; i++) {
    const x = i - (points - 1) / 2
    const u = clamp(rise + release * 0.46 - 0.23 * noise(i + 1))
    const spread = scale * 64 * x
    const curve = (f: number) => ({
      x: base.x + spread * (fountain ? out(f) : 1) + Math.sin(t * 4.4 + f * 4 + index + i) * 16,
      y:
        base.y -
        (fountain ? (314 - 19 * Math.abs(x)) * (1 - (1 - f * 1.54) ** 2) : f * (271 + noise(i) * 82)),
    })
    const path = trace(curve, Math.max(0, u - 0.45), u)
    const tip = curve(u),
      pen = i % 2 === 0 ? A : F
    A.line(path, glow, 10, fade * 0.28)
    A.line(path, light, 1.6, fade * 0.79)
    A.halo(tip, 78 * scale, fade * 0.44, glow)
    const show = !fountain || x !== 0 || u < 0.78
    if (show)
      b.mark(x === 0 ? A : pen, tip, (0.89 - 0.098 * Math.abs(x)) * out(rise), 0.19 * Math.sin(i + t * 5))
    for (let n = 0; n < 5; n++) {
      const mid = curve((u * (n + 1)) / 6)
      const pt = angle(mid, 13 + n * 4, t + i + n)
      F.star(pt, 3 + noise(n) * 6, t, fade * 0.73)
    }
  }
  for (let j = 0; j < 3; j++) {
    const r = (26 + 83 * rise + release * 74 - j * 21) * scale
    b.ring(F, base, r, 0.24 * r, 0, 0.87, 1.32 + pulse, t + j, 4.9, j === 1 ? glow : light)
  }
}
function orbit(b: Stroke, q: Point, idx: number) {
  const { A, F, scale, fade, t, flight, launch, card, glow, light, pulse, release } = b
  const dancing = card.form === 'dance'
  const count = dancing ? 4 : 7
  const k = out(0.44 * launch + 0.56 * flight)
  const radius = (132 + 28 * pulse + release * 43) * k * scale
  const positions: Point[] = []
  for (let j = 0; j < count; j++) {
    const a = t * (dancing ? 3 : 0.69) + (j * tau) / count + idx * 0.32
    const path = (v: number) => {
      const u = a + v
      return {
        x: q.x + Math.cos(u) * radius,
        y: q.y + Math.sin(u) * radius * (dancing ? 0.54 : 1.06) + Math.cos(2 * u) * 12,
      }
    }
    const point = path(0)
    const pen = dancing && Math.sin(a) > 0.52 ? F : A
    const tail = trace((f) => path((f - 1) * 0.92))
    pen.line(tail, glow, 7, fade * 0.33)
    pen.line(tail, light, 1.5, fade * 0.77)
    pen.halo(point, 76 * scale, fade * 0.49, glow)
    b.mark(pen, point, (dancing ? 0.89 : 0.69) * k, 0.24 * Math.sin(t * 3 + j), 0.96)
    positions.push(point)
  }
  if (!dancing) A.line(positions, light, 1, fade * 0.51, true)
  if (dancing) {
    b.ring(A, q, radius * 1.35, radius * 0.65, 0.37, 0.87, 1.23, -t * 1.7, 4.19)
    b.ring(A, q, radius * 1.35, radius * 0.65, -0.37, 0.87, 1.23, t * 1.7, 4.19)
  }
}
function herald(b: Stroke, q: Point) {
  const { A, F, card, t, flight, launch, pulse, scale, fade, release, glow, light } = b
  const fan = card.form === 'fan',
    count = fan ? 5 : 3
  const k = out(launch * 0.48 + flight * 0.52)
  for (let i = 0; i < count; i++) {
    const y = i - (count - 1) * 0.5
    const theta = y * (fan ? 0.55 : 0.85) * k - Math.PI / 2
    const radius = (164 + release * 47 - (fan ? 17 : 28) * Math.abs(y)) * k
    const p = angle(q, radius, theta)
    p.x = q.x + (p.x - q.x) * scale
    const rot = card.token === 'gear' ? t * 2.8 : y * (fan ? 0.41 : 0.62)
    const width = scale * (fan ? 33 : 41)
    const home = angle(q, 32, theta)
    A.line(
      [angle(p, width, theta + Math.PI * 0.5), home, angle(p, width, theta - Math.PI * 0.5)],
      glow,
      1,
      fade * 0.22,
      true,
      true,
    )
    A.line([p, home], light, 1.28, fade * 0.63)
    A.halo(p, 73 * scale, fade * 0.57, glow)
    b.mark(A, p, k * (fan ? 0.97 : 1.16), rot)
    F.star(angle(p, 43 * scale, theta), 13 + 11 * pulse, t, fade)
  }
  if (fan) {
    b.ring(A, q, 189 * scale * k, 197 * k, 0, 0.76, 1.7, Math.PI * 1.14, Math.PI * 0.72)
  } else {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const p = { x: q.x + side * 118 * scale * k, y: q.y + 7 + 28 * j }
        const target = { x: p.x - side * (28 + j * 8) * scale, y: p.y + 27 }
        F.line([p, target], glow, 12, fade * 0.29)
        F.line([p, target], light, 2.4, fade * 0.86)
      }
    }
  }
}
export function support(b: Stroke, q: Point, i: number) {
  const { card, A, F, pulse, glow, scale, fade, light, t, release } = b
  const base = { x: q.x, y: q.y + 111 }
  const r = 117 * scale * (0.81 + b.lift * 0.23 + pulse * 0.13)
  A.halo(q, 212 * scale, fade * 0.54, glow)
  A.halo(base, r * 1.69, fade * 0.9, glow, 0.26)
  b.ring(F, base, r, r * 0.26, 0, 0.87, 1.85, t, tau, light)
  if (pulse) F.halo(base, r * 1.48, pulse * 0.87, light, 0.11)
  for (let n = 0; n < 12; n++) {
    const a = t * 0.85 + (n * tau) / 12
    const pt = {
      x: q.x + Math.cos(a) * r,
      y: base.y + Math.sin(a) * r * 0.25 - (17 + noise(n) * 177) * release,
    }
    F.star(pt, 4 + 4 * noise(n), a, fade * 0.85)
  }
  switch (card.form) {
    case 'wall':
    case 'dome':
      return wall(b, q)
    case 'spring':
    case 'rising':
      return benediction(b, q, i)
    case 'wreath':
    case 'dance':
      return orbit(b, q, i)
    case 'fan':
    case 'pledge':
      return herald(b, q)
  }
}
