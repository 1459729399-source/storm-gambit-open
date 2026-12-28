import { angle, clamp, noise, out, projectile, tau } from '../paint'
import { feather, featherLine, littleStar, lozenge, type Print } from './brush'

const letter = 'M-52 -33H52V33H-52Z'
const wax = 'M-52 -33L0 9L52 -33 M-52 33L-11 1 M52 33L11 1'
const paper: Print = (b) => {
  const { A, h, p, q, t, charge, burst, envelope: e } = b
  if (h === 3023) {
    const g = out(charge * 1.67)
    for (let j = 0; j < 14; j++) {
      const k = clamp(charge * 2.3 - j * 0.072)
      const at = { x: 326 + j * 72 + 31 * Math.sin(t + j), y: 137 + 89 * Math.cos(j * 0.54 + t) }
      const pos = projectile({ x: p.x, y: p.y - 22 }, at, k, 234 * (1 - k))
      const moving = projectile(pos, q, burst, 124)
      const a = -0.94 - 0.18 * Math.cos(j * t) + 1.21 * burst
      b.ink(feather, moving, g * 0.61, a, '#f8e2ba', 1 - burst * 0.82)
      b.ink(featherLine, moving, g * 0.61, a, '#633925', 0.85, 1)
      const nib = angle(moving, -57 * g, a)
      A.star(nib, 12, t + j, e)
      A.line([nib, angle(nib, -70, a)], A.light, 1.3, e * 0.81)
    }
  } else {
    for (let j = 0; j < 24; j++) {
      const u = (t * 0.48 + noise(j)) % 1
      const f = Math.sin(Math.PI * u)
      const pt = projectile(
        { x: 46, y: 519 + 98 * noise(j + 2) },
        { x: 1600, y: 152 + 131 * noise(j) },
        u,
        268 * Math.cos(j + t * 0.34),
      )
      const size = 0.37 + 0.51 * noise(j + 4),
        a = Math.cos(j + t * 3) * 0.48
      b.faceted(letter, pt, size, a, f, '#fbd393', '#e7ccab')
      b.ink(wax, pt, size, a, '#594131', f, 1.05)
      b.ink(littleStar, pt, size * 0.29, a, '#ad3639', f)
      A.line([angle(pt, -45, a), angle(pt, -148, a)], A.light, 1.2, e * f * 0.82)
    }
  }
}

const balloon = 'M0 58 Q-54 5 -39 -31 C-19 -80 46 -54 42 -5 Q44 21 0 58Z'
const umbrella =
  'M-95 6Q-74 -53 -6 -58L0 -70 L6 -58 Q77 -49 95 6 Q69 -13 51 5 Q29 -10 0 6 Q-27 -12 -51 5 Q-72 -11 -95 6Z'
const promenade: Print = (b) => {
  const { A, t, h, charge, burst, envelope: e } = b
  for (let i = 0; i < 14; i++) {
    const k = (noise(i) + t * (0.133 + noise(i + 41) * 0.14)) % 1
    const x = 93 + i * 111 + Math.sin(k * 5.6 + i) * 68
    const y = h === 3024 ? 636 - k * 635 : 81 + k * 462
    const size = (0.49 + noise(i * 8 + 4) * 0.71) * (1 + burst * 0.43)
    const pt = { x, y }
    const a = 0.44 * Math.sin(i * 1.57 + t * 2)
    const opacity = Math.sin(Math.PI * k)
    if (h === 3024) {
      const col = ['#ffbe96', '#76b9d5', '#f0d269', '#c373aa'][i % 4]
      b.faceted(balloon, pt, size, a, opacity, '#e2fff6', col)
      b.ink(
        'M0 58 Q-22 82 3 107 Q21 129 4 146 M-25 -17 Q-23 -35 -6 -35',
        pt,
        size,
        a,
        '#ecffe7',
        opacity,
        1.9,
      )
      A.halo(pt, 88 * size, opacity * e * 0.42, col)
    } else {
      b.faceted(umbrella, pt, size, a, opacity, '#d1ed91', '#122934')
      b.ink(
        'M0 -58V85 C0 119 28 111 28 91 M0 -58Q37 -53 51 5 M0 -58Q-37 -53 -51 5',
        pt,
        size,
        a,
        '#e3ffd2',
        opacity,
        1.6,
      )
    }
  }
  if (h === 3018)
    for (let i = 0; i < 93; i++) {
      const u = (noise(i * 14) + t * 1.45) % 1,
        x = noise(i) * 1550,
        y = u * 656
      A.line(
        [
          { x, y },
          { x: x - 12, y: y + 40 },
        ],
        A.light,
        1.6,
        e * charge * 0.42,
      )
    }
}

const arch = 'M-65 113 V-22 Q-65 -80 0 -120 Q65 -80 65 -22 V113Z'
const archLine =
  'M0 -120V113 M-65 -24Q0 -52 23 -102 M65 -24 Q0 -52 -23 -102 M-65 71L0 17L65 71 M-65 24L0 -33L65 24'
const hall: Print = (b) => {
  const { t, A, charge, envelope: e, burst, h } = b
  for (let i = 0; i < 11; i++) {
    const k = out(charge * 2.74 - i * 0.116)
    const x = 48 + i * 151,
      y = 553 - (114 + 124 * Math.sin((i * Math.PI) / 10)) * k
    const pt = { x, y }
    if (h === 3052 || h === 3020) {
      const roof = y - 143 * k
      const width = 62
      const heightOffset = h === 3020 ? 95 * Math.sin(i * 1.56) : 12 * Math.cos(i + t)
      const c = { x, y: roof + heightOffset }
      const pts = [
        { x: x - width, y: 566 },
        { x: x - width, y: c.y + 36 },
        c,
        { x: x + width, y: c.y + 36 },
        { x: x + width, y: 566 },
      ]
      A.line(pts, i % 2 ? '#345183' : '#634a39', 0.9, e * 0.36, true, true)
      A.line(pts, A.light, 1.1, e * 0.63)
      for (let l = 0; l < 7; l++) {
        const ny = c.y + 56 + l * 37
        if (ny > 538) break
        for (let j = -1; j <= 1; j++)
          if (noise(i * 27 + 3 * l + j) < 0.77)
            A.line(
              [
                { x: x + 28 * j, y: ny },
                { x: x + 28 * j, y: ny + 17 },
              ],
              b.gold,
              8,
              e * (0.39 + noise(j + 4 * l) * 0.39),
            )
      }
      if (h === 3052) {
        A.star(c, 16, t, e)
        A.line([c, { x, y: c.y - 68 * k }], A.light, 1.3, e * 0.66)
      }
    } else {
      const a = h === 3037 ? 0 : 0.12 * Math.sin(t + i)
      const s = 0.91 + 0.27 * Math.sin(i * 0.33)
      b.faceted(arch, pt, s * k, a, 0.91, '#ffe2af', h === 3037 ? '#282139' : '#222c47')
      b.ink(archLine, pt, s * k, a, h === 3037 ? '#ebc9fc' : '#baf9fe', 0.94, 1.8)
      const glass = ['#f3978a', '#97c4e3', '#f5cf94', '#90deb2'][i % 4]
      b.ink(lozenge, pt, s * 0.66, a, glass, 0.77)
      A.halo(pt, s * 97, e * 0.53, glass)
      if (h === 3037) b.ink('M0 -33V43M-23 -10H23', pt, s, 0, '#fbeef9', e, 3.8)
    }
  }
  if (h === 3020)
    for (let j = 0; j < 3; j++) {
      const pts = Array.from({ length: 77 }, (_, l) => ({
        x: 34 + l * 20,
        y: 344 + Math.sin(0.28 * l + 3 * t) * 67 + Math.sin(l * 1.8) * 43 + j * 5,
      }))
      A.line(pts, j === 0 ? '#ff6538' : A.light, j ? 1.2 : 5, e * 0.84)
    }
  if (h === 3052) {
    const plate = { x: 473 + burst * 478, y: 325 }
    A.shield(plate, 204 * b.lift, e * 0.78)
  }
}

const mirror: Print = (b) => {
  const { h, A, t, charge, envelope: e, burst } = b
  if (h === 3063) {
    const mark = 'M-34 13Q-27 1 0 -24 Q36 4 35 16 Q34 32 16 29Q0 24 -15 29Q-32 31 -34 13Z'
    const pts = []
    for (let i = 0; i < 12; i++) {
      const k = out(charge * 2.24 - i * 0.096)
      const pt = { x: 142 + i * 121, y: 308 + 121 * Math.sin(i * 0.43 + t) + 43 * (i % 2) }
      const size = (0.46 + noise(i) * 0.51) * k
      b.ink(mark, pt, size, 0.79, '#a7dbfb', 0.86)
      for (let l = 0; l < 4; l++) {
        const a = angle(pt, 54 * size, -1.74 + l * 0.46)
        A.ring(a, 6 * size, e, 11 * size)
      }
      pts.push(pt)
    }
    A.line(pts, A.light, 1.3, e * 0.79)
    return
  }
  for (let i = 0; i < 7; i++) {
    const x = 144 + 219 * i,
      y = 342 + 96 * Math.cos(t + i)
    const pt = { x, y },
      a = 0.22 * Math.cos(t + i)
    const k = out(charge * 2 - i * 0.093) * (1 - burst)
    b.faceted(
      'M0 -128 C124 -128 124 128 0 128 C-124 128 -124 -128 0 -128Z',
      pt,
      k,
      a,
      0.78,
      '#f5d68d',
      '#164759',
    )
    b.orbit(pt, 128 * k, a + Math.PI / 2, 0.77, 0.8)
    b.orbit(pt, 117 * k, a + Math.PI / 2, 0.71, 0.8)
    b.ink('M-57 43 L34 -71 M-47 59 L45 -53 M-33 63 L35 -20', pt, k, a, A.light, 0.69, 2.8)
    for (let j = 0; j < 8; j++) A.star(angle(pt, 93 * k, t + (j * tau) / 8), 9, t, e * (1 - burst))
  }
}

const music: Print = (b) => {
  const { h, A, t, p, q, charge, burst, envelope: e } = b
  if (h === 3025) {
    const c = { x: 1038, y: 331 }
    const r = 214 * b.lift
    A.c.save()
    A.c.globalCompositeOperation = 'source-over'
    A.ring(c, r * 0.5, e, r, 0, tau, '#0e151e')
    A.ring(c, r * 0.19, e, r * 0.32, 0, tau, '#bc3962')
    A.c.restore()
    for (let i = 0; i < 27; i++) {
      const a = (0.31 + 0.024 * i) * r
      A.ring(c, a, e * 0.52, i % 6 ? 1 : 2.2, t * 2.74 + i * 0.09, Math.PI * 0.81)
      A.ring(c, a, e * 0.48, 1, t * 2.74 + i * 0.09 + Math.PI, Math.PI * 0.78)
    }
    A.ring(c, 13, e, 5)
    const needle = { x: 1364, y: 117 }
    A.line([needle, angle(needle, 257, 2.28 - 0.44 * charge)], b.gold, 9, e)
  } else if (h === 3109) {
    for (let j = 0; j < 8; j++) {
      const pt = { x: 144 + j * 191, y: 472 + 77 * Math.sin(t + j) }
      const r = (83 + 24 * Math.sin(t * 2 + j)) * b.lift
      for (let l = 0; l < 11; l++) {
        const edge = angle(pt, r, -2.64 + l * 0.217)
        A.line([pt, edge], A.light, 1.7, e * 0.72)
        A.ring(edge, r * 0.127, e, 0.95, 3.1415, Math.PI)
      }
      A.c.save()
      A.c.globalCompositeOperation = 'source-over'
      A.ring(pt, 8, e * 0.95, 16, 0, tau, '#66889e')
      A.ring(pt, 14, e, 1.8, 0, tau, '#f0fff7')
      A.c.restore()
      A.star(angle(pt, 8, -2.21), 9, t * 0.35, e)
      A.halo(pt, r * 0.93, e * 0.52)
      b.orbit(pt, r * 1.6, 0, 0.21, 0.89)
    }
  } else {
    const cols = ['#92e1f4', '#f8c6c2', '#ffd698', '#ad99ff']
    for (let i = 0; i < 4; i++) {
      const x = 192 + i * 396,
        y = 268 + 78 * Math.cos(t + i)
      const origin = { x, y }
      const hue = cols[i]
      const r = 120 * b.lift
      for (let n = 0; n < 14; n++) {
        const a = (n * tau) / 14 + t * 0.45
        A.line([angle(origin, r, a), angle(origin, r, a + 2.8)], hue, 1, e * 0.56)
      }
      b.orbit(origin, r, t, 0.96, 0.98)
      A.halo(origin, r * 1.2, e * 0.47, hue)
      const tip = projectile(origin, q, burst, 130)
      A.line([p, tip], hue, 1.6, e * 0.86)
      A.star(tip, 36, i + t, e)
    }
  }
}

const forge: Print = (b) => {
  const { A, t, charge, dt, envelope: e, burst } = b
  const mallet = 'M-83 -28L-65 -44H53L102 -3L93 6L48 2L35 29H15V172L-14 188V31H-68L-83 21Z'
  for (let j = 0; j < 6; j++) {
    const a = { x: 198 + j * 234, y: 184 + 84 * Math.sin(t * 0.79 + j) + 254 * burst }
    const k = out(charge * 1.72 - j * 0.082)
    b.faceted(mallet, a, k * 0.83, -0.6 + 0.23 * Math.cos(j + t) + 1.1 * burst, 0.89, '#ffbd66', '#421e26')
    A.halo(a, 120 * k, e * 0.66, '#fd5521')
    if (dt > -0.05) b.specks(a, 153, 42, '#ffac65')
  }
  for (let i = 0; i < 11; i++) {
    const k = clamp((dt + 0.22) * 2.1 - i * 0.01)
    const x = 80 + i * 147,
      y = 543 + Math.sin(i * 4) * 24
    A.line(
      [
        { x: x - 41, y },
        { x: x + 12, y: y - 31 * k },
        { x: x + 53, y: y - 8 * k },
      ],
      A.light,
      3,
      e * k,
    )
  }
}
export const city: Record<number, Print> = {
  3023: paper,
  3105: paper,
  3024: promenade,
  3018: promenade,
  3020: hall,
  3031: hall,
  3052: hall,
  3037: hall,
  3063: mirror,
  3080: mirror,
  3025: music,
  3109: music,
  3108: music,
  3094: forge,
}
