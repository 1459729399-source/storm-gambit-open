import { angle, clamp, mix, noise, out, tau, type Paint, type Point } from './paint'

// These effects stay on the back layer so that a roaming actor never disappears
// behind a page, a wave or a branch. The alpha envelope follows the action clock.
export function poppyTide(A: Paint, t: number, dt: number, charge: number, energy: number) {
  const c = A.c
  c.save()
  c.globalCompositeOperation = 'source-over'
  for (let j = 0; j < 5; j++) {
    const wave = (x: number) => {
      const f = clamp((charge * 2 - x / 1280) * 2.8)
      return (
        566 +
        14 * j -
        f *
          (49 +
            26 * Math.sin(x * 0.014 + t * 5 + j) +
            12 * Math.sin(x * 0.025 - 6 * t) +
            8 * Math.cos(0.069 * x - 4 * t + j))
      )
    }
    const path = Array.from({ length: 155 }, (_, i) => ({ x: -30 + i * 11, y: wave(-30 + i * 11) }))
    const g = c.createLinearGradient(0, 468, 0, 752)
    g.addColorStop(0, j % 2 ? '#ca4252' : '#a32240')
    g.addColorStop(0.45, j % 2 ? '#760f25' : '#4c0a1d')
    g.addColorStop(1, '#0c061100')
    c.beginPath()
    c.moveTo(-30, 790)
    for (const { x, y } of path) c.lineTo(x, y)
    c.lineTo(1630, 790)
    c.closePath()
    c.fillStyle = g
    c.globalAlpha = energy * 0.79
    c.fill()
    A.line(path, '#ffaf93', 1.3, energy * 0.66)
    for (let i = 0; i < 26; i++) {
      const x = 1600 * ((noise(i + j * 77) + t * 0.22) % 1)
      const a = { x, y: wave(x) + 3 + noise(j + i) * 18 }
      const b = { x: x + 13 + noise(i + 2) * 18, y: a.y + 3 }
      A.line([a, b], j % 2 ? '#c55755' : '#ffc18a', 0.8, energy * 0.63)
    }
  }
  for (let i = 0; i < 48; i++) {
    const phase = (t * 0.35 + noise(i + 39)) % 1
    const radius = 4 + noise(i + 38) * 12
    const x = noise(i + 13) * 1660 - 30 + 74 * Math.sin(i * 1.87 + 4 * t),
      y = 545 - phase * 424
    c.save()
    c.translate(x, y)
    c.rotate(t * 2.6 + i)
    c.scale(0.25 + Math.abs(Math.cos(i + 4 * t)), 1)
    c.beginPath()
    c.moveTo(-radius, 0)
    c.bezierCurveTo(-radius, 1.24 * radius, radius * 0.4, 1.05 * radius, radius, 0)
    c.quadraticCurveTo(radius * 0.4, -0.4 * radius, -radius, 0)
    c.fillStyle = i % 2 ? '#c42844' : '#831531'
    c.globalAlpha = energy * Math.sin(phase * Math.PI)
    c.fill()
    c.lineWidth = 0.78
    c.strokeStyle = '#f78678'
    c.stroke()
    c.restore()
  }
  // The splintered red crystal front follows the pulse rather than appearing all at once.
  for (let i = 0; i < 17; i++) {
    const k = out((dt + 0.25 - i * 0.023) * 2.4)
    if (k <= 0) continue
    const x = 688 + i * 54,
      y = 546 + 26 * Math.sin(i * 1.5)
    const tip = { x: x + 80 * k, y: y - (170 + 285 * noise(i)) * k }
    A.line([{ x: x - 24, y }, tip, { x: x + 34, y: y - 29 }], '#720c29', 1, energy * 0.93, true, true)
    A.line([{ x: x + 8, y: y - 10 }, tip, { x: x + 34, y: y - 29 }], '#e6344e', 1, energy * 0.89, true, true)
    A.line([{ x: x - 22, y }, tip], A.light, 2, energy * 0.74)
    A.star(tip, 10 + 12 * noise(i), t, energy)
  }
  c.restore()
}

export function manuscript(A: Paint, t: number, dt: number, charge: number, energy: number) {
  const c = A.c,
    r = out(charge * 1.75)
  c.save()
  c.translate(1116, 347)
  c.rotate(-0.091)
  c.globalCompositeOperation = 'source-over'
  c.beginPath()
  c.rect(-299, -189, 602 * r, 378)
  c.clip()
  for (const side of [-1, 1]) {
    c.save()
    const fold = clamp((dt - 0.4) / 0.83)
    const turn = fold * fold * (3 - 2 * fold)
    c.transform(side * (1 - 0.89 * turn), -0.32 * turn, 0, 1, 0, 0)
    const gradient = c.createLinearGradient(0, 0, 291, 0)
    gradient.addColorStop(0, '#544331')
    gradient.addColorStop(0.12, '#ba9d72')
    gradient.addColorStop(0.42, '#f0d5a5')
    gradient.addColorStop(1, '#be9765')
    for (let i = 3; i >= 0; i--) {
      c.save()
      c.translate(i * 2.1, 5 * i)
      c.beginPath()
      c.moveTo(0, -131)
      c.quadraticCurveTo(99, -191, 289, -149)
      c.lineTo(289, 146)
      c.quadraticCurveTo(108, 111, 0, 163)
      c.closePath()
      c.fillStyle = gradient
      c.globalAlpha = energy * 0.89
      c.fill()
      c.lineWidth = 1
      c.strokeStyle = '#493128'
      c.stroke()
      c.restore()
    }
    for (let k = 0; k < 2; k++) {
      c.strokeStyle = '#765231'
      c.globalAlpha = energy * 0.86
      c.lineWidth = k ? 0.65 : 1.8
      c.beginPath()
      c.moveTo(20 + 4 * k, -122 + 5 * k)
      c.quadraticCurveTo(120, -164 + 5 * k, 270 - 4 * k, -134 + 5 * k)
      c.lineTo(270 - 4 * k, 126 - 4 * k)
      c.quadraticCurveTo(107, 98 - 4 * k, 20 + 4 * k, 138 - 4 * k)
      c.closePath()
      c.stroke()
    }
    c.save()
    c.translate(146, -12)
    c.scale(1, 0.96)
    const origin = { x: 0, y: 0 }
    const color = '#543c31'
    for (let i = 0; i < 5; i++) A.ring(origin, 44 + i * 9, energy * 0.62, i % 2 ? 0.65 : 1.2, t, tau, color)
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24 + side * t * 0.24
      A.line([angle(origin, 82, a), angle(origin, i % 3 ? 76 : 45, a)], color, 0.86, energy * 0.8)
      if (i % 3 === 0) {
        A.line(
          [angle(origin, 44, a - 0.32), angle(origin, 93, a), angle(origin, 44, a + 0.32)],
          color,
          1.1,
          energy * 0.79,
          true,
        )
        A.star(angle(origin, 70, a + 0.39), 6, a, energy * 0.91, color)
      }
    }
    A.star(origin, 38, t * 0.31, energy * 0.76, color, side < 0 ? 8 : 6)
    A.ring(origin, 12, energy * 0.9, 2, 0, tau, '#f4d99c')
    c.restore()
    for (let i = 0; i < 2; i++) {
      const x = i === 0 ? 42 : 249
      for (let n = 0; n < 9; n++) {
        A.star({ x, y: n * 26 - 112 }, n % 2 ? 3 : 6, t, energy * 0.8, '#685235')
      }
    }
    c.restore()
  }
  const tip = { x: mix(-290, 272, r), y: -157 }
  A.halo(tip, 62, energy)
  c.restore()
  if (dt <= -0.15 || dt > 0.85) return
  c.save()
  c.globalCompositeOperation = 'source-over'
  const fade = energy * clamp((0.85 - dt) / 0.44)
  for (let i = 0; i < 8; i++) {
    const k = out((dt + 0.15) * 2.3 - i * 0.05)
    if (k === 0) continue
    const x = 826 + i * 58,
      y = 512 + noise(i) * 59
    const point = (u: number) => ({
      x: x + 186 * u + 58 * Math.sin((u - 0.26) * 4.3 + i * 0.52),
      y: y - (339 + 149 * noise(i + 40)) * u,
    })
    const edge = [],
      stroke = []
    for (let j = 0; j <= 22; j++) {
      const v = j / 22
      const p = point(v * k)
      const w = Math.sin(Math.PI * v) * (11 + noise(i) * 18 + noise(j) * 4)
      edge.push(p)
      stroke.unshift({ x: p.x + w, y: p.y + 5 })
    }
    A.line([...edge, ...stroke], '#17191d', 1, fade * 0.86, true, true)
    A.line(edge, '#f5d39e', 0.85, fade * 0.67)
    for (let j = 0; j < 6; j++) {
      const m = angle(edge[22], noise(i * 12 + j) * 58, j * 1.33)
      A.star(m, 1 + noise(j + 6 * i) * 7, t, fade, '#0e1119', 5)
    }
  }
  c.restore()
}

export function eventHorizon(A: Paint, center: Point, r: number, t: number, opacity: number) {
  const c = A.c
  if (!r) return
  c.save()
  c.globalCompositeOperation = 'source-over'
  const sky = c.createRadialGradient(center.x, center.y, 0, center.x, center.y, r)
  sky.addColorStop(0, '#040714')
  sky.addColorStop(0.72, '#131332')
  sky.addColorStop(0.92, '#28205a')
  sky.addColorStop(1, '#56559d')
  c.globalAlpha = opacity * 0.98
  c.fillStyle = sky
  c.beginPath()
  c.arc(center.x, center.y, r, 0, tau)
  c.fill()
  c.clip()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 160; i++) {
    const fraction = (noise(6 + i) + 0.13 * t) % 1
    const a = t * (2 - fraction * 1.55) + fraction * 1.83 + i * 2.399
    const p = angle(center, r * fraction, a)
    if (i % 7)
      A.line(
        [p, angle(center, r * fraction, a + 0.058)],
        '#b7bcff',
        0.5 + noise(i) * 0.65,
        opacity * (0.2 + fraction * 0.5),
      )
    else A.star(p, 1 + noise(i + 129) * 5, t + i, opacity * 0.96)
  }
  c.restore()
}

// A ferry crossing the rear plane. Its lanterns have separate pendulums and
// cast narrow, broken reflections instead of a mirror image of the hull.
export function ferry(A: Paint, t: number, charge: number, release: number, energy: number) {
  const mist = energy * clamp(charge * 3.4) * clamp(1.44 - 1.55 * release)
  if (mist < 0.012) return
  const c = A.c,
    x = 1190 - out(charge * 0.8) * 350 - 280 * release
  const y = 446 + 5 * Math.sin(t * 2.6)
  c.save()
  c.translate(x, y)
  c.globalCompositeOperation = 'source-over'
  c.save()
  c.rotate(0.018 * Math.sin(t * 2))
  const hull = c.createLinearGradient(0, -110, 0, 6)
  hull.addColorStop(0, '#574368')
  hull.addColorStop(0.5, '#201938')
  hull.addColorStop(1, '#100f23')
  c.globalAlpha = mist
  c.fillStyle = hull
  c.strokeStyle = '#d4b9f1'
  c.lineWidth = 1.7
  c.beginPath()
  c.moveTo(-254, -111)
  c.bezierCurveTo(-226, -27, -98, -56, 78, -43)
  c.quadraticCurveTo(211, -40, 278, -80)
  c.quadraticCurveTo(248, -32, 163, -4)
  c.quadraticCurveTo(20, 8, -142, -7)
  c.quadraticCurveTo(-243, -31, -254, -111)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  c.moveTo(-245, -72)
  c.bezierCurveTo(-211, 3, 200, -27, 255, -54)
  c.strokeStyle = '#d8ab76'
  c.stroke()
  A.line(
    [
      { x: -47, y: -46 },
      { x: -47, y: -158 },
      { x: 131, y: -158 },
      { x: 131, y: -43 },
    ],
    '#161422',
    5,
    mist,
  )
  for (let i = 0; i < 4; i++) {
    const ax = -43 + 56 * i
    A.line(
      [
        { x: ax, y: -44 },
        { x: ax, y: -157 },
      ],
      '#dac1f7',
      1.4,
      mist * 0.8,
    )
  }
  c.fillStyle = '#171529'
  c.strokeStyle = '#c7a5ef'
  c.beginPath()
  c.moveTo(-88, -145)
  c.quadraticCurveTo(-23, -154, 33, -207)
  c.quadraticCurveTo(81, -161, 179, -135)
  c.quadraticCurveTo(41, -163, -88, -145)
  c.closePath()
  c.fill()
  c.stroke()
  for (let i = 0; i < 7; i++) {
    const ax = -64 + i * 37
    c.beginPath()
    c.moveTo(ax, -148)
    c.quadraticCurveTo((ax + 35) * 0.5, -165, 34, -202)
    c.stroke()
  }
  A.line(
    [
      { x: -167, y: -52 },
      { x: -166, y: -234 },
      { x: -228, y: -213 },
    ],
    '#241932',
    7,
    mist,
  )
  A.line(
    [
      { x: -169, y: -52 },
      { x: -168, y: -236 },
      { x: -230, y: -214 },
    ],
    '#f3d6b0',
    1.25,
    mist,
  )
  for (let i = 0; i < 4; i++) {
    const ax = i === 0 ? -224 : i * 52 - 67
    const top = i === 0 ? -212 : -148
    const a = 0.24 * Math.sin(2.81 * t + i * 0.61)
    const lantern = angle({ x: ax, y: top }, i === 0 ? 51 : 41, a + Math.PI / 2)
    const r = i === 0 ? 19 : 13
    A.line([{ x: ax, y: top }, lantern], '#deb5e5', 1.55, mist)
    A.line(
      [
        angle(lantern, r * 1.32, a - 1.57),
        angle(lantern, r * 0.71, a),
        angle(lantern, r * 1.37, a + 1.57),
        angle(lantern, r * 0.71, a + Math.PI),
      ],
      '#e9d6be',
      0.6,
      mist,
      true,
      true,
    )
    c.globalCompositeOperation = 'lighter'
    A.halo(lantern, 90, mist * 0.81, i === 0 ? '#ffd59d' : '#d9a2ff')
    A.star(lantern, 1.73 * r, t * 0.12, mist, '#fff6d6')
    for (let j = 0; j < 17; j++) {
      const px = lantern.x + (noise(j + 17 * i) - 0.5) * 29 + 8 * Math.sin(t * 4 + j)
      const py = 7 + j * 6
      A.line(
        [
          { x: px - 10, y: py },
          { x: px + 14, y: py },
        ],
        '#e6bdff',
        0.8 + noise(14 + j) * 2,
        mist * (1 - j / 17) * 0.61,
      )
    }
    c.globalCompositeOperation = 'source-over'
  }
  c.restore()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 26; i++) {
    const px = -283 + noise(i) * 584
    const py = 5 + 2 * i + 4 * Math.sin(i + t * 2)
    const w = 11 + noise(i + 25) * 93
    A.line(
      [
        { x: px - w, y: py },
        { x: px + w, y: py - 3 },
      ],
      '#d5c4ff',
      1.35,
      mist * (1 - i / 28) * 0.71,
    )
  }
  c.restore()
}
