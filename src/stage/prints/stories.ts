import { angle, clamp, noise, out, projectile, tau, type Point } from '../paint'
import { droplet, littleStar, lozenge, petal, type Print } from './brush'

// Each print is timed against the actual hit, so the same drawings also work
// with the alternate rigs, the shortened replay clock and the atlas previews.
const bow = 'M-80 18 Q-69 -21 0 -22 Q69 -21 80 18 Q61 -8 0 -10 Q-61 -8 -80 18Z'
const sunrise: Print = (b) => {
  const { A, p, q, charge, lift, burst, t, envelope: e } = b
  const sun = { x: p.x + 112, y: 315 - 179 * lift }
  A.halo(sun, 188, e * 0.45, '#ff963a')
  A.ring(sun, 64 * lift, e, 3.2, t, tau, '#ffdb72')
  b.fan(16, sun, 130 * lift, -t * 0.16, '#ffc060')
  b.faceted(bow, sun, 1.44 * lift, Math.PI / 2, 1, '#ffdc8b')
  for (let j = -2; j <= 2; j++) {
    const aim = { x: q.x + 54 * j, y: q.y + 19 * Math.abs(j) }
    const a = Math.atan2(aim.y - sun.y, aim.x - sun.x)
    const pt = projectile(sun, aim, charge ** 3, 63 - j * 28)
    A.line([angle(pt, -135, a), pt], '#ffc856', 3, e * (1 - burst))
    b.ink(lozenge, pt, 0.48, a + Math.PI / 2, '#ffdf82', 1 - burst)
    A.star(pt, 29 * burst, t, e, '#fff6c8')
  }
}
const bird =
  'M-47 9 Q-39 -7 -2 -3 Q-29 -30 -24 -43 L6 -17 L3 -31 L21 -11 L43 -16 L21 -3 L17 5 L-4 1 L-28 22 L-20 6 Z'
const snow: Print = (b) => {
  const { A, p, q, t, charge, burst, envelope: e } = b
  for (let j = 0; j < 9; j++) {
    const u = clamp(charge * 1.32 - 0.04 * j)
    const pt = projectile(
      { x: p.x - 120, y: p.y + 60 * noise(j + 1) },
      angle(q, 74 + 187 * burst, j * 2.4),
      u,
      195 + 118 * noise(5 * j),
    )
    b.faceted(bird, pt, 0.55 + 0.6 * noise(8 * j), 0.2 * Math.sin(t * 6.8 + j), 1, '#d4e8ff', '#263551')
  }
  for (let j = 0; j < 28; j++) {
    const pt = { x: 98 + 1400 * noise(5 + j), y: 38 + 510 * ((noise(6 * j) + 0.35 * t) % 1) }
    A.star(pt, 2 + noise(j) * 6, j + t, e * 0.79, '#effaff', 6)
  }
}
const screen = 'M-83 -57Q0 -66 83 -57Q90 0 83 57Q0 67 -83 57Q-90 0 -83 -57Z'
const broadcast: Print = (b) => {
  const { A, q, t, lift, burst, envelope: e } = b
  for (let j = -1; j <= 1; j++) {
    const pt = { x: q.x + 199 * j, y: q.y - 148 * lift + Math.abs(j) * 49 }
    const scale = (1.24 - Math.abs(j) * 0.32) * lift
    b.faceted(screen, pt, scale, j * 0.08, 1, '#8ef6ee', '#103340')
    const signal = Array.from({ length: 25 }, (_, i) => ({
      x: pt.x + (i - 12) * scale * 6,
      y: pt.y + Math.sin(i * 2 + t * 14 + j) * scale * (i % 4 === 0 ? 37 : 9),
    }))
    A.line(signal, '#56f9e7', 2.6, e)
    if (burst > 0) A.bolt(pt, angle(q, 60, j + 1), t + j, e * (1 - burst))
  }
  b.specks(q, 242, 27, '#78ffff')
}
const reel: Print = (b) => {
  const { p, A, t, charge, lift, burst, envelope: e } = b
  const center = { x: p.x, y: p.y - 105 }
  for (let j = 0; j < 2; j++) {
    const x = center.x + 254 * (j ? 1 : -1)
    A.line(
      [
        { x: x - 42, y: 0 },
        { x: x + 46, y: 0 },
        { x: center.x + 120, y: 500 },
        { x: center.x - 120, y: 500 },
      ],
      '#ffa57b',
      0,
      e * 0.12,
      true,
      true,
    )
  }
  for (let k = 0; k < 3; k++) {
    const radius = lift * (116 + 27 * k + 50 * burst)
    A.ring(center, radius, e, 1.8, t, tau, '#ffcf89')
    if (k === 1)
      for (let j = 0; j < 18; j++) {
        const rot = (j * tau) / 18 + charge * 0.86
        b.ink('M-17 -9H17V9H-17Z', angle(center, radius, rot), 1, rot + Math.PI / 2, '#f39671', 0.75)
      }
  }
  A.shield(center, 112 * lift, e)
}
const crystalBall: Print = (b) => {
  const { q, A, t, charge, lift, burst, envelope: e } = b
  const orb = { x: q.x, y: q.y - 196 + 86 * charge ** 3 }
  A.halo(orb, 153, e * 0.6, '#c697f2')
  A.ring(orb, 91 * lift, e, 2.5, t, tau, '#d8c8fe')
  for (let j = 0; j < 3; j++) b.orbit(orb, 124 + 38 * burst, (j * Math.PI) / 3 + t * 0.23, 0.39, 0.85)
  const stars = Array.from({ length: 7 }, (_, j) => angle(orb, 42 + 28 * noise(j), j * 2.39 + 0.31 * t))
  A.line(stars, '#fff2b6', 1, e)
  for (const a of stars) A.star(a, 11, t, e, '#fffbe1')
  b.ink(littleStar, orb, 1.8 * burst, t, '#fff9f5')
}
const diamond = 'M-52 -12L-28 -37H28L52 -12 0 46Z'
const facets = 'M-52 -12H52 M-28 -37L-22 -12 0 46 22 -12 28 -37 M-22 -12L0 -37 22 -12'
const appraisal: Print = (b) => {
  const { A, q, charge, t, burst, envelope: e } = b
  for (let j = 0; j < 7; j++) {
    const rot = (j * tau) / 7 + t * 0.4
    const pt = angle(q, 99 + 205 * (1 - charge) + burst * 129, rot)
    const k = 0.54 + 0.33 * noise(j + 1)
    b.faceted(diamond, pt, k, rot, 1, '#ffcbdd', '#58395f')
    b.ink(facets, pt, k, rot, '#efa1ef', 0.82, 1.1)
    A.star(angle(pt, -24, rot), 12, t, e, '#fbd6ff')
    if (!j) A.halo(q, 160, e * 0.48, '#ec88d4')
  }
}
const cup = 'M-78 -17 H56 Q49 31 7 41 H-34 Q-73 29 -78 -17Z M56 -10 C104 -27 91 18 51 19'
const fortune: Print = (b) => {
  const { A, p, q, charge, lift, t, burst, envelope: e } = b
  const origin = { x: p.x + 128, y: p.y - 31 }
  b.faceted(cup, origin, 1.12 * lift, 0.12 * Math.sin(3 * t), 1, '#f4bea6', '#302546')
  for (let j = 0; j < 15; j++) {
    const phase = clamp(charge * 1.42 - j * 0.03)
    const pt = projectile(origin, angle(q, 175 * burst, (tau * j) / 15), phase, 180 + 202 * noise(j))
    A.star(pt, 10 + 10 * noise(j + 7), t + j, e, j % 2 ? '#fbda8f' : '#c4a7fa')
    if (j % 3 === 0) b.orbit(pt, 26, 0.4 + t, 0.26, 0.75)
  }
}
const pendulum: Print = (b) => {
  const { A, q, charge, burst, envelope: e } = b
  for (let i = -2; i <= 2; i++) {
    const pivot = { x: q.x + 75 * i, y: 27 }
    const swing = i === -2 ? -0.94 * (1 - charge) : i === 2 ? 0.92 * burst : 0
    const pt = angle(pivot, 267, Math.PI / 2 - swing)
    A.line([pivot, pt], '#b1d9e7', 2, e)
    A.ring(pt, 37, e, 2, 0, tau, '#95d9e6')
    b.fan(12, pt, 33, swing, '#f7c976')
  }
  A.halo({ x: q.x, y: 294 }, 136, e * burst, '#ffeaa1')
}
const bat =
  'M-53 -16Q-19 -43 -4 -8L0 -18 6 -8Q23 -43 53 -16Q35 -11 34 7Q10 2 0 27Q-9 2 -34 7Q-36 -11 -53 -16Z'
const night: Print = (b) => {
  const { q, p, A, t, charge, burst, envelope: e } = b
  const moon = { x: q.x + 44, y: 137 }
  A.ring(moon, 91, e, 3, -1.7, 4.95, '#bacdff')
  A.halo(moon, 131, e * 0.3, '#a18edd')
  for (let i = 0; i < 18; i++) {
    const pt = projectile(angle(moon, 110, 2.4 * i), angle(q, 36, 2.4 * i), charge, 104 * noise(i))
    const dest = projectile(pt, p, burst, 156)
    b.ink(
      bat,
      dest,
      0.28 + 0.64 * noise(i * 9),
      Math.sin(6 * t + i) * 0.65,
      '#29213d',
      0.96,
      0,
      0.86 + 0.2 * Math.sin(t * 13 + i),
    )
    A.star(dest, 7, t, e, '#d2d2fb')
  }
}
const thorn = 'M-12 2 Q-55 -67 3 -141 L-3 -86 L19 -102 L5 -65 Q3 -37 17 -4Z'
const thicket: Print = (b) => {
  const { q, t, lift, burst, envelope: e, A } = b
  for (let i = -4; i <= 4; i++) {
    const pt = { x: q.x + i * 67, y: q.y + 55 + Math.abs(i) * 9 }
    const rot = -i * 0.15 + Math.sin(t + i) * 0.08
    const s = (0.74 + noise(3 * i)) * lift
    b.faceted(thorn, pt, s, rot, 1, '#94e2a3', '#143733')
    b.ink(petal, angle(pt, 94 * s, rot - 1.57), 0.45 + burst * 0.48, rot, '#c1e8c6', 0.93)
    A.star(angle(pt, 133 * s, rot - 1.57), 13, t, e, '#ebf4a8')
  }
}
const count: Print = (b) => {
  const { A, q, t, charge, burst, lift, envelope: e } = b
  for (let i = 0; i < 4; i++) {
    const y = q.y - 145 + 58 * i
    const left = { x: q.x - 326, y },
      right = { x: q.x + 326, y }
    A.line([left, { x: q.x, y: y - 29 * burst }, right], i % 2 ? '#ffe4a6' : '#ec6144', 3, e * 0.73)
  }
  for (let i = -1; i <= 1; i++) {
    const radius = lift * (91 + 44 * i + burst * 157)
    A.ring(q, radius, e, 6 + i * 3, t * (i || 1) + charge * 4, 4.1, i ? '#fa8541' : '#ffbe5e')
  }
  b.fan(10, q, 228 * burst, t, '#ffb447')
}
const river: Print = (b) => {
  const { A, p, t, burst, lift, envelope: e } = b
  for (let j = 0; j <= 3; j++) {
    const y = p.y + 51 - j * 21
    const line = Array.from({ length: 40 }, (_, i) => ({
      x: p.x + (i - 20) * 24,
      y: y + 14 * Math.sin(i * 0.54 - t * 3 + j) + 31 * burst,
    }))
    A.line(line, j % 2 ? '#82d9df' : '#abe6ff', 2, e * 0.74)
  }
  for (let j = 0; j < 9; j++) {
    const pt = { x: p.x + 234 * Math.cos(j * 0.69 + t * 0.53), y: p.y - (119 + 93 * noise(j)) * lift }
    b.faceted(droplet, pt, 0.39 + noise(j) * 0.4, 0, 0.85, '#cef2ff', '#244153')
    A.star(pt, 11, j, e)
  }
  b.orbit(p, 225 * lift, 0, 0.38, 0.84)
}
const wing = 'M0 0Q-52 -4 -48 -42 Q-13 -55 0 0Z M0 0Q-19 42 -36 26 Q-47 5 0 0Z'
const fairies: Print = (b) => {
  const { A, p, q, t, charge, burst, envelope: e } = b
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4
    const pt = projectile(
      angle(p, 98, a),
      angle(q, 98 + 136 * burst, a),
      out(charge - j * 0.015),
      212 * noise(j),
    )
    const k = 0.41 + 0.34 * noise(j + 10)
    for (const side of [-1, 1])
      b.ink(
        wing,
        pt,
        k,
        Math.sin(t + j) * 0.44,
        '#ffde97',
        0.86,
        0,
        side * (0.6 + 0.38 * Math.cos(13 * t + j)),
      )
    A.star(pt, 12, t, e, '#fff0d8')
  }
}
const binding: Print = (b) => {
  const { A, p, q, lift, charge, burst, t, envelope: e } = b
  const book = { x: p.x + 80, y: p.y - 127 * lift }
  b.faceted(
    'M0 0Q-41 -16 -87 -9V-91Q-40 -102 0 -82Q41 -102 87 -91V-9Q41 -16 0 0Z',
    book,
    lift,
    -0.09,
    1,
    '#f9d38b',
    '#273650',
  )
  for (let i = 0; i < 12; i++) {
    const pt = projectile(
      book,
      angle(q, 87 + burst * 151, i * 2.4),
      clamp(charge * 1.4 - 0.032 * i),
      148 + 117 * noise(i),
    )
    A.page(pt, i * 0.87 + t * 0.6, 21 + noise(i + 3) * 13, e)
  }
}
const scales: Print = (b) => {
  const { A, q, t, charge, burst, lift, envelope: e } = b
  const fulcrum: Point = { x: q.x, y: 188 }
  A.glyph(fulcrum, 134 * lift, t * 0.22, e, 6)
  const lean = (1 - charge) * 0.71 - 0.32 * burst
  const ends = [-1, 1].map((sign) => angle(fulcrum, 209 * lift * sign, lean))
  A.line(ends, '#ffe193', 4, e)
  for (const pivot of ends) {
    const dish = { x: pivot.x, y: pivot.y + 152 }
    A.line([angle(dish, -69, 0), pivot, angle(dish, 69, 0)], '#add8ff', 1.5, e)
    b.faceted(bow, dish, 0.87, Math.PI, 1, '#f1da97')
    b.ink(littleStar, angle(dish, -45, Math.PI / 2), 1.18, t * 0.32, '#e0efff')
  }
}
const curtain: Print = (b) => {
  const { q, t, charge, burst, A, envelope: e } = b
  for (const side of [-1, 1]) {
    const center = { x: q.x + side * (94 + 184 * charge), y: 10 }
    for (let i = 0; i < 6; i++) {
      const x = center.x + i * 36 * side
      b.ink(
        'M-41 0 H42 Q22 141 14 221 Q20 330 69 448 Q19 452 -12 421 Q-34 310 -20 209Z',
        { x, y: center.y },
        1,
        -0.03 * side * (i + 1),
        i % 2 ? '#632c57' : '#873b64',
        0.71,
        0,
        side,
      )
    }
  }
  for (let j = 0; j < 15; j++) {
    const pt = { x: q.x + 495 * (noise(j + 1) - 0.5), y: 481 - ((t * 0.32 + noise(j * 8)) % 1) * 402 }
    b.ink(petal, pt, 0.21 + 0.55 * noise(j), j + t, '#ffb1ab', 0.9, 0, Math.sin(t * 3 + j))
    A.star(pt, 8 * burst, t, e, '#fde4bb')
  }
}
export const stories: Record<number, Print> = {
  3035: sunrise,
  3013: snow,
  3033: broadcast,
  3045: reel,
  3041: crystalBall,
  3043: appraisal,
  3071: fortune,
  3010: pendulum,
  3051: night,
  3003: thicket,
  3073: count,
  3082: river,
  3053: fairies,
  3065: binding,
  3079: scales,
  3081: curtain,
}
