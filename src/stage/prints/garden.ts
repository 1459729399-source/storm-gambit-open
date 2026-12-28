import { angle, clamp, noise, out, projectile, tau } from '../paint'
import { droplet, feather, featherLine, petal, type Print } from './brush'

const phial = 'M-16 -65H16V-56H10 V-25 Q15 -14 32 9 Q51 45 30 50H-30 Q-51 45 -32 9 Q-15 -14 -10 -25V-56H-16Z'
const potion = 'M-29 13 Q-13 4 7 13 L28 9 Q49 43 29 45H-26 Q-47 44 -29 13Z'
const spore = 'M-63 4 Q-41 -53 0 -55 Q45 -47 63 4 Q17 18 8 15 L17 45 Q16 64 -19 49 L-8 14 Q-45 17 -63 4Z'
const crystals: Print = (b) => {
  const { A, t, h, p, burst, charge, envelope: e } = b
  if (h === 3074) {
    for (let j = 0; j < 17; j++) {
      const x = j * 98 + 34,
        y = 566 + 31 * Math.sin(j * 1.6)
      const k = out(charge * 2.25 - noise(j) * 1.23) * (0.54 + 1.28 * noise(j * 27))
      const at = { x, y: y - k * 53 }
      const a = 0.14 * Math.sin(2 * t + j)
      b.faceted(spore, at, k, a, 0.93, '#adecaf', j % 2 ? '#274977' : '#376e5e')
      for (let l = 0; l < 3; l++) {
        const pt = { x: x + (l - 1) * 19 * k, y: at.y - k * (12 + (l % 2) * 16) }
        A.star(pt, 9 * k, t + l, e)
        const u = (noise(11 * l + j) + t * 0.57) % 1
        const at2 = { x: x + 37 * Math.cos(u * 5 + j), y: at.y - 282 * u }
        A.halo(at2, 32, Math.sin(Math.PI * u) * e * 0.74)
        A.ring(at2, 6, Math.sin(Math.PI * u) * e, 0.78)
      }
    }
    return
  }
  for (let i = 0; i < 9; i++) {
    const phase = (i * tau) / 9 + t * 0.87
    const offset = { x: 847 + 612 * Math.cos(phase), y: 302 + 158 * Math.sin(phase) }
    const size = (0.92 + 0.39 * Math.sin(phase)) * b.lift
    const a = Math.cos(phase + t) * 0.33 + burst * 2
    const at = projectile(offset, b.q, burst, 163)
    const color = ['#a9fa97', '#ffd975', '#8bebf6'][i % 3]
    if (h === 3047) {
      const x = 120 + 171 * i
      const k = out(charge * 2 - i * 0.055)
      const base = { x, y: 521 }
      const target = { x: x + Math.sin(i * 2.7) * 66, y: 135 + noise(i) * 191 }
      const tip = projectile(base, target, k, 0)
      A.line([base, tip], color, 8, 0.21 * e)
      A.line([base, tip], A.light, 0.93, 0.66 * e)
      A.halo(tip, 79, e * 0.67, color)
      b.ink(droplet, tip, 0.76, 0.19, color, 0.81)
      for (let j = 0; j < 5; j++) {
        A.ring(angle(tip, 36 + k * 31, t + (j * tau) / 5), 9, e, 1.5)
      }
    } else {
      b.faceted(phial, at, size, a, 0.97, '#e1ffb6', '#133136')
      b.ink(potion, at, size, a, color, 0.79)
      A.halo(at, 87, e * 0.73, color)
      b.specks(at, 114, 9, color)
    }
  }
  if (h === 3009) A.line([p, { x: 1039, y: 148 }], A.light, 0.56, e * 0.34)
}

const antlers: Print = (b) => {
  const { A, t, h, p, envelope: e, charge, burst } = b
  if (h === 3056) {
    const branch =
      'M-12 4 Q-84 -33 -158 -88 Q-227 -144 -250 -270 M-120 -65 Q-180 -129 -158 -222 M-164 -107 Q-262 -112 -308 -210 M-117 -70 Q-142 -52 -197 -55 M-150 -130 Q-137 -179 -110 -194 M-216 -156 Q-275 -199 -319 -277'
    for (const side of [-1, 1]) {
      const origin = { x: p.x + side * 26, y: 412 }
      const k = (1 + burst * 0.3) * b.lift
      b.ink(branch, origin, k, side * 0.1, '#305542', 0.88, 12, side)
      b.ink(branch, origin, k, side * 0.1, '#e6ffae', 0.84, 2.6, side)
      b.specks({ x: p.x + side * 216, y: 261 }, 203, 46, '#ceff9a')
    }
  }
  for (let j = 0; j < 8; j++) {
    const x = 106 + j * 202
    const points = []
    const k = out(charge * 2 - j * 0.097)
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * k
      const pos = { x: x + 76 * Math.sin(7 * a + t * 0.88 + j), y: 641 - a * (290 + 220 * noise(j)) }
      if (i % 5 === 0 && i > 0) {
        const dir = i % 2 ? -1 : 1
        if (h === 3125) {
          const berry = angle(pos, 23, Math.PI * 0.5)
          for (let n = 0; n < 5; n++) {
            const v = angle(berry, 11, n * 1.26)
            A.halo(v, 34, e * 0.4, '#ff395c')
            A.c.save()
            A.c.globalCompositeOperation = 'source-over'
            A.ring(v, 5, e * 0.94, 10, 0, tau, n % 2 ? '#b4234e' : '#8a1c41')
            A.ring(v, 9, e * 0.87, 1.4, 0, tau, '#ff91a7')
            A.c.restore()
            A.star(angle(v, 5, -2.3), 4.6, n, e)
          }
        } else {
          const tip = angle(pos, 44, dir === 1 ? 0.5 : 2.64)
          A.line([pos, tip, angle(pos, 25, 1.58)], '#a4c684', 1, e * 0.85, true, true)
        }
      }
      points.push(pos)
    }
    A.line(points, '#2f6653', 5, e * 0.82)
    A.line(points, '#f7fdcb', 1.3, e * 0.88)
  }
}

const flowers: Print = (b) => {
  const { t, h, A, envelope: e, burst, charge } = b
  if (h === 3088) {
    const moon = { x: 957, y: 285 }
    const r = 201 * b.lift
    A.halo(moon, 353, e * 0.65, '#ff5761')
    const c = A.c
    c.save()
    c.globalCompositeOperation = 'source-over'
    A.ring(moon, r * 0.5, e, r, 0, tau, '#6b102d')
    A.ring(angle(moon, 44 + 48 * charge, t * 0.35), r * 0.46, e, r * 0.9, 0, tau, '#11111e')
    c.restore()
    for (let i = 0; i < 4; i++) A.ring(moon, r + 12 * i, e, 1.25, t * 0.44 + i * 2.4, tau * 0.42)
  }
  for (let i = 0; i < 42; i++) {
    const phase = (noise(i * 5) + t * (0.16 + noise(i) * 0.19)) % 1
    const y = 606 - phase * 603
    const x = 80 + noise(i + 1) * 1477 + 119 * Math.sin(i + phase * 4.74)
    const pos = { x, y }
    const size = (0.22 + noise(i * 7 + 8) * 0.64) * (0.33 + Math.abs(Math.cos(i * 0.95 + t)))
    const alpha = Math.sin(Math.PI * phase)
    if (h === 3083) {
      const ray = angle(pos, burst * 183, i)
      b.ink(petal, ray, size, t * 3.1 + i, i % 2 ? '#ff8084' : '#ffccab', alpha * 0.85)
      if (i % 4 === 0) A.halo(ray, 90, e * alpha * 0.51, '#ff6a58')
    } else if (h === 3088) {
      b.ink(droplet, pos, size, t * 0.32 - 0.46, '#bf243f', alpha * 0.91)
      b.ink(droplet, pos, size, t * 0.32 - 0.46, '#ffbbaa', alpha * 0.67, 1.1)
    } else {
      const a = phase * 3 + i
      A.line([pos, angle(pos, 85 * phase, a)], '#77f4db', 1.8, e * alpha * 0.79)
      A.halo(pos, 56, e * alpha * 0.77, '#83ddb2')
      A.star(pos, 12, a, e * alpha)
    }
  }
  if (h === 3030)
    for (let i = 0; i < 7; i++) {
      const f = clamp(charge * 2 - i * 0.1)
      const pts = Array.from({ length: 51 }, (_, n) =>
        projectile(
          { x: 140 + i * 209, y: 550 },
          { x: 360 + i * 199, y: 550 },
          (f * n) / 50,
          239 + 96 * Math.sin(t + i),
        ),
      )
      A.line(pts, A.base, 9, e * 0.34)
      A.line(pts, A.light, 2, e * 0.87)
      A.star(pts[50], 25, t, e)
    }
}

const wing: Print = (b) => {
  const { h, A, p, t, charge, envelope: e, burst } = b
  const a = h === 3084 ? -0.35 : 0.27
  for (const side of [-1, 1]) {
    for (let j = 0; j < 15; j++) {
      const rot = side > 0 ? a + j * 0.069 : Math.PI - a - j * 0.069
      const f = out(charge * 2 - j * 0.049)
      const y = p.y - (h === 3084 ? 133 : 10)
      const pos = angle(
        { x: p.x, y },
        f * (175 + 122 * noise(j) * 0.13 + j * 9),
        rot + (h === 3084 ? -1 : 0) * side,
      )
      pos.y += Math.cos(t * 3 + j * 0.22) * 26
      const k = (0.72 + j * 0.052) * (1 + burst * 0.3)
      if (h === 3084) {
        const z = rot - side * 0.99
        b.faceted(feather, pos, k, z, 0.91, '#e4cfa9', '#242938')
        b.ink(featherLine, pos, k, z, b.gold, 0.68, 1.24)
      } else {
        b.ink(petal, pos, k, rot - 1.57, '#9489d4', 0.42)
        b.ink(petal, pos, k, rot - 1.57, '#c3efe8', 0.62, 1.1)
        A.ring(pos, 12, e, 1.3)
      }
    }
  }
}

const marshes: Print = (b) => {
  const { A, h, t, charge, envelope: e, burst } = b
  const moon = { x: 897, y: 276 }
  if (h === 3104) {
    const carved =
      'M-12 -37Q-10 -59 -29 -66Q-48 -71 -41 -85Q-35 -101 -18 -89Q-3 -115 11 -96Q48 -112 46 -82Q42 -69 23 -65Q3 -56 8 -37L11 41Q12 59 34 63Q49 67 44 87Q38 102 15 96Q-5 108 -19 92Q-32 99 -44 87Q-53 68 -30 63Q-14 59 -10 41Z'
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13 + 0.51 * t
      const pt = { x: 878 + Math.cos(a) * 478, y: 317 + Math.sin(a) * 178 }
      b.faceted(carved, pt, 0.57 + 0.25 * Math.sin(a), a + 0.34 + burst * 0.68, 0.95, '#def1b2', '#494635')
      A.line([pt, moon], A.base, 1.2, e * 0.74)
    }
  } else {
    A.halo(moon, 241, e * 0.69, '#65fbd9')
    for (let i = 0; i < 5; i++) {
      const r = 125 + 17 * i
      A.ring(moon, r * b.lift, e * 0.72, 1, 1.79, tau * 0.71)
    }
    for (let i = 0; i < 25; i++) {
      const x = 120 + i * 54,
        y = 473 + Math.sin(i) * 48
      const z = (charge * 1.48 + noise(i)) % 1
      b.orbit({ x, y }, 104 * z, 0, 0.18, e * (1 - z))
    }
    const snake = Array.from({ length: 88 }, (_, i) => {
      const f = (i / 87) * charge
      return { x: 310 + 1122 * f, y: 446 - Math.abs(Math.sin(f * 9.424 + t * 0.86)) * (104 + 174 * f) }
    })
    A.line(snake, '#093e35', 19, e * 0.9)
    A.line(snake, '#b0ef82', 1.38, e * 0.96)
    A.star(snake[87], 24, t, e)
  }
}

export const garden: Record<number, Print> = {
  3074: crystals,
  3047: crystals,
  3009: crystals,
  3056: antlers,
  3125: antlers,
  3030: flowers,
  3083: flowers,
  3088: flowers,
  3084: wing,
  3087: wing,
  3098: marshes,
  3104: marshes,
}
