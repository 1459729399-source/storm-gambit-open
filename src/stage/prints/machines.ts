import { angle, clamp, mix, noise, out, projectile, tau, type Point } from '../paint'
import { feather, featherLine, lozenge, type Print } from './brush'

const pinion =
  'M-8 -60 H8 L10 -49 L28 -41 L36 -48 L48 -36 L41 -28 L49 -10 L60 -8 V8 L49 10 L41 28 L48 36 L36 48 L28 41 L10 49 L8 60 H-8 L-10 49 L-28 41 L-36 48 L-48 36 L-41 28 L-49 10 L-60 8 V-8 L-49 -10 L-41 -28 L-48 -36 L-36 -48 L-28 -41 L-10 -49Z'
const gridArrow =
  'M-90 0 L-119 -21 L-71 -21 L-50 -3 L80 -3 L58 -20 L135 0 L58 20 L80 3 L-50 3 L-71 21 L-119 21Z'
const crosshair: Print = (b) => {
  const { A, F, t, h, p, q, charge, envelope: e, burst, dt } = b
  const count = h === 3006 ? 7 : h === 3026 ? 11 : h === 3097 ? 5 : 3
  const focus = { x: q.x, y: q.y - 23 }
  for (let i = 0; i < count; i++) {
    const k = clamp((dt + 0.59 - i * 0.021) / 0.49)
    const start = { x: p.x - 53 + i * 32, y: 187 + Math.sin(i * 2.5) * 122 }
    const pos = projectile(start, focus, k, 100 * Math.cos(i * 1.5))
    const theta = Math.atan2(focus.y - start.y, focus.x - start.x)
    if (h === 3006) {
      const a = theta + Math.cos(t * 3 + i) * 0.23
      b.ink(feather, pos, 0.68, a, '#f7dcac', 1 - k * 0.73)
      b.ink(featherLine, pos, 0.68, a, '#6c452e', 1 - k * 0.73, 1.12)
    } else if (h === 3004) {
      const u = out(charge + i * 0.09 - 0.26)
      const path = Array.from({ length: 42 }, (_, n) => {
        const f = (u * n) / 41
        return { x: 58 + f * 1521, y: 163 + i * 90 + 99 * Math.sin(f * 6 + i * 0.81 + t * 1.31) }
      })
      A.line(path, A.base, 11, e * 0.22)
      A.line(path, A.light, 2.1, e * 0.86)
      const a = path[41],
        c = path[40]
      b.faceted(gridArrow, a, 0.73, Math.atan2(a.y - c.y, a.x - c.x), 0.98, '#fff8e5', '#a3312f')
    } else if (h === 3026) {
      const at = angle(focus, (318 - 160 * charge) * (1 - burst * 0.89), (i * tau) / count + t * 0.44)
      const d = 'M-22 -46 L-18 13 L0 51 L18 13 L22 -46 Z'
      b.faceted(d, at, 1, (i * tau) / count + t * 0.44 + Math.PI / 2, 0.91, '#feb773', '#602029')
      A.line([at, focus], A.base, 0.69, e * 0.58)
    } else {
      const at = angle(focus, 255 + burst * 155, t * 0.27 + (tau * i) / count)
      const r = 26 + 18 * (1 - charge)
      A.ring(at, r, e, 0.94)
      for (let j = 0; j < 4; j++)
        A.line([angle(at, r * 0.56, (j * tau) / 4), angle(at, r * 1.31, (j * tau) / 4)], A.light, 1.4, e)
      A.line([at, focus], A.light, 1.2, e * 0.62)
      F.star(projectile(at, focus, k, 0.18), 13, t, e)
    }
  }
  if (h === 3097 || h === 3026) {
    for (let i = 0; i < 5; i++) {
      const radius = (137 + i * 15) * b.lift + 0.3
      A.ring(focus, radius, e * 0.86, i === 1 ? 4 : 1, i * 1.58 + t * (i % 2 === 0 ? 1 : -1), tau * 0.67)
    }
    b.fan(4, focus, 245, 0, A.light)
  }
}

const circuits: Print = (b) => {
  const { A, t, h, envelope: e, dt, charge } = b
  if (h === 3036) {
    const trace = 'M-13 -13H13V13H-13Z M-4 -4H4V4H-4Z'
    for (let j = 0; j < 19; j++) {
      const x = 195 + 65 * j,
        y = j % 2 ? 115 : 605
      const rise = out(charge * 1.93 - noise(j) * 0.48)
      const nodes = [
        { x, y },
        { x, y: mix(y, 353, rise * 0.36) },
        { x: x + 62, y: mix(y, 351, rise * 0.6) },
        { x: x + 62, y: mix(y, 363, rise) },
      ]
      A.line(nodes, A.base, 4.3, e * 0.35)
      A.line(nodes, A.light, 1.1, e * 0.96)
      b.ink(trace, nodes[3], 0.68, t * 0.44, A.light, 0.86, 1.55)
      A.star(nodes[2], 10 + Math.sin(t * 8 + j) * 6, t, e)
    }
  } else if (h === 3143) {
    for (let i = 0; i < 5; i++) {
      const pivot = { x: 120 + 330 * i, y: 306 + 94 * Math.sin(i + t * 2.2) }
      b.faceted(pinion, pivot, 0.93 + noise(i), t * (i % 2 ? -1 : 1), 0.93)
      b.orbit(pivot, 35 + noise(i) * 46, 0, 1, 0.86)
      A.star(pivot, 35, t * 0.7, e)
      if (i < 4) {
        const next = { x: pivot.x + 330, y: 306 + 94 * Math.sin(i + 1 + t * 2.2) }
        if (dt > -0.39) A.bolt(pivot, next, t, e * 0.91)
        else A.line([pivot, next], A.light, 1.4, e)
      }
    }
  } else {
    for (let i = 0; i < 83; i++) {
      const x = i * 19.9,
        y = 340 + Math.sin(i * 0.19 - t * 3) * 57
      const r = (33 + Math.abs(151 * Math.cos(i * 0.23 - 3 * t) * Math.sin(t * 4 + i * 0.42))) * e
      A.line(
        [
          { x, y: y - r },
          { x, y: y + r },
        ],
        A.base,
        i % 4 ? 3 : 8,
        e * 0.48,
      )
      if (!(i % 4)) {
        A.ring({ x, y: y + r }, 5, e, 2)
        A.star({ x, y: y - r }, 11, i + t, e)
      }
    }
  }
}

const horology: Print = (b) => {
  const { A, charge, t, burst, envelope: e, h } = b
  const mid = { x: 1010, y: 327 }
  if (h === 3062) {
    for (let i = 0; i < 7; i++) {
      const r = 107 + noise(i * 7) * 107
      const at = angle(mid, 312 + noise(i) * 150, i * 0.93 + 0.38)
      b.faceted(pinion, at, r / 58, (i % 2 ? 1 : -1) * t * 1.34, 0.76, '#d39154', '#402a21')
      for (let j = 0; j < 2; j++) b.orbit(at, r * (0.52 + j * 0.14), 0, 1, 0.61)
      b.fan(6, at, r * 0.47, t * 1.4, b.gold)
    }
    b.orbit(mid, 219, 0, 1, 1, 0, tau, A.light, 2)
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      const p = angle(mid, 189, a)
      b.ink(lozenge, p, 0.36, a + Math.PI * 0.5, b.gold, 0.89, 1.35)
    }
    for (let j = 0; j < 3; j++) {
      const spin = -Math.PI * 0.5 - (t * 0.44 + 3 * charge ** 3) * (j * 2 + 1)
      const end = angle(mid, 114 + j * 39, spin)
      A.line([angle(mid, 32, spin + Math.PI), end], A.light, 5 - j, e)
      A.star(end, 11, t, e)
    }
  } else {
    const door = 'M-57 108V-31 Q-57 -80 0 -117 Q57 -80 57 -31 V108Z'
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9 + t * 0.3
      const k = (0.68 + 0.4 * Math.sin(a)) * b.lift
      const pos = { x: 824 + Math.cos(a) * 637, y: 308 + 123 * Math.sin(a) }
      const width = 1.37 * k * (1 - burst * 0.72)
      b.faceted(door, pos, width, burst * 0.64, 0.82, '#fff3cb', '#2d3858')
      b.ink(door, pos, width * 0.88, burst * 0.64, '#ffd393', 0.74, 1.1)
      A.star(pos, 18 + 21 * k, t, e)
      A.halo(pos, 123 * k, e * 0.43, '#84b8ff')
    }
  }
}

const solid: Print = (b) => {
  // Rotating octahedra projected from 3D coordinates. The apparent size and
  // the elliptical track share depth so that the nearest vertex passes first.
  const { A, h, t, burst, envelope: e } = b
  for (let j = 0; j < (h === 3066 ? 5 : 3); j++) {
    const angle = j * 1.84 + t * 0.54
    const pivot = { x: 840 + Math.cos(angle) * 521, y: 343 + Math.sin(angle) * 123 }
    const size = (99 + 56 * Math.sin(angle)) * b.lift * (1 + 0.39 * burst)
    const a = t * (0.97 + j * 0.19) + j,
      ca = Math.cos(a),
      sa = Math.sin(a)
    const tilt = t * 0.83,
      ct = Math.cos(tilt),
      st = Math.sin(tilt)
    const project = (x: number, y: number, z: number) => {
      const u = x * ca + z * sa,
        v = z * ca - x * sa
      const depth = v * ct + y * st,
        k = (size * 4) / (4 - depth)
      return { x: pivot.x + k * u, y: pivot.y + k * (y * ct - v * st), depth }
    }
    const points = [
      project(0, -1.26, 0),
      project(0, 1.26, 0),
      project(1, 0, 0),
      project(0, 0, 1),
      project(-1, 0, 0),
      project(0, 0, -1),
    ]
    const triangles: { points: Point[]; z: number; color: string }[] = []
    for (let k = 0; k < 8; k++) {
      const ps = [points[Number(k > 3)], points[(k % 4) + 2], points[((k + 1) % 4) + 2]]
      triangles.push({
        points: ps,
        z: ps[0].depth + ps[1].depth + ps[2].depth,
        color: ['#5784ca', '#6f94ed', '#5be3d8', '#a0a7f4'][k % 4],
      })
    }
    for (const tri of triangles.sort((x, y) => x.z - y.z)) {
      A.line(tri.points, tri.color, 1, e * (0.09 + tri.z * 0.024), true, true)
      A.line(tri.points, A.light, 0.9 + Math.max(0, tri.z) * 0.6, e * 0.65, true)
    }
    for (const pt of points) A.star(pt, 7 + (t % 1), t, e)
    if (h === 3028)
      for (let k = 0; k < 6; k++) {
        const a = angle + k * 0.069
        A.line(
          [pivot, { x: pivot.x + 660 * Math.cos(a), y: pivot.y + 204 * Math.sin(a) }],
          ['#ff7773', '#ffb450', '#ffeca1', '#7aed9a', '#72bafa', '#d2a1ff'][k],
          4,
          e * 0.73,
        )
      }
  }
}

export const machines: Record<number, Print> = {
  3006: crosshair,
  3026: crosshair,
  3004: crosshair,
  3097: crosshair,
  3036: circuits,
  3143: circuits,
  3107: circuits,
  3062: horology,
  3113: horology,
  3066: solid,
  3028: solid,
}
