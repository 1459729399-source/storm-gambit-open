import { angle, clamp, noise, out, projectile, tau, type Point } from '../paint'
import { type Stroke, trace, type Curve } from './linework'
import { navigates } from './etchings'

function fly(b: Stroke, q: Point, i: number) {
  const { card, s, F, A, joint: p, dt, glow, scale, t, flight, fade } = b
  const lob = card.form === 'arc',
    spread = card.form === 'salvo'
  const count = spread ? (card.token === 'vial' ? 3 : 2 + s.accent) : 1
  const dart = navigates.has(card.token)
  const pass = clamp(1 - dt * 5)
  if (flight <= 0 || !pass) return
  for (let j = 0; j < count; j++) {
    const y = j - (count - 1) * 0.5
    const bow = lob
      ? Math.min(263, Math.max(117, (q.x - p.x) * 0.32))
      : spread
        ? y * 68 + (dart ? 0 : 99)
        : 14
    const u = clamp((flight - j * 0.045) / (1 - j * 0.045)) ** (lob ? 0.95 : 1.31)
    if (u <= 0) continue
    const curve: Curve = (f) => projectile(p, { x: q.x, y: q.y + y * 12 }, f, bow)
    const head = curve(u),
      tail = curve(Math.max(0, u - 0.021))
    const rot = dart ? Math.atan2(head.y - tail.y, head.x - tail.x) : t * 5 + i * 0.4 + j * 0.67
    const size = (spread ? 0.64 : 1.07) * (0.66 + 0.34 * out(u * 2))
    const alpha = pass * (spread ? 0.79 : 1)
    b.thread(A, curve, Math.max(0, u - 0.85), u, (spread ? 11 : 23) * scale, alpha * 0.83)
    b.thread(F, curve, Math.max(0, u - 0.32), u, (spread ? 5 : 11) * scale, alpha * 0.97)
    F.halo(head, 111 * size * scale, fade * alpha * 0.65, glow)
    b.mark(F, head, size, rot, alpha, card.token === 'coin' ? 0.85 + 0.15 * Math.cos(t * 19) : 1)
    if (!spread)
      for (let n = 0; n < 8; n++) {
        const f = clamp(u - n * 0.059)
        if (!f) continue
        const pos = curve(f)
        pos.y += Math.sin(t * 13 + n * 2) * n * 2.7
        F.star(pos, 1 + noise(n) * 7, -t + n, alpha * (1 - n / 10) * fade)
      }
  }
}

function lock(b: Stroke, q: Point, idx: number) {
  const { F, A, t, dt, pulse, flight, scale, launch, glow, light, fade, release, joint: p } = b
  const turn = idx * 0.5 + launch * 0.93 + t * 0.45
  const radius = (55 + 88 * (1 - out(launch)) + 58 * release) * scale
  const f = fade * (1 - release),
    low = { x: q.x, y: q.y + 92 }
  const units = b.card.token === 'bone' ? 8 : 4
  for (let j = 0; j < units; j++) {
    const theta = (j * tau) / units + turn
    F.ring(q, radius, f * 0.76, 2.1, theta + 0.08, tau / units - 0.16)
    F.ring(q, radius * 1.35, f * 0.58, 5, theta - 0.13, 0.26, glow)
    F.line([angle(q, radius * 0.74, theta), angle(q, radius * 1.57, theta)], light, 1.65, f)
    F.star(angle(q, radius, theta), 8, theta, f, light)
  }
  b.mark(A, { x: q.x, y: q.y - 153 - 17 * (1 - launch) }, 0.89, -0.1 + 0.14 * release, 1 - release)
  b.ring(A, low, radius * 1.43, radius * 0.29, 0, 0.85, 1.7, turn, tau, glow)
  const guide = (u: number) => projectile(p, q, u, -5)
  A.line([p, q], glow, 1.1, f * 0.62)
  if (flight > 0 && dt < 0.18) {
    const u = out(flight)
    b.thread(F, guide, Math.max(0, u - 0.55), u, 19 * scale, 0.87 * (1 - release))
    F.star(guide(u), 28, 0.14, fade)
  }
  if (pulse > 0) F.halo(q, 277, pulse * 0.74, glow, 0.044)
}

function cleave(b: Stroke, q: Point, index: number) {
  const { card, t, A, F, launch, flight, dt, scale, fade, tempo, light, glow, release } = b
  const count = ['fang', 'claw', 'prism'].includes(card.token) ? 3 : 2
  const ritual = card.token === 'balance'
  const wind = 1 - out(tempo * 2.4)
  b.mark(
    A,
    { x: q.x, y: q.y - 144 - 21 * (1 - launch) },
    (ritual ? 1.7 : 1.1) * out(launch),
    ritual ? Math.sin(t * 9) * 0.22 : (launch - 1) * 0.47,
    wind,
  )
  for (let j = 0; j < count; j++) {
    const offset = j - (count - 1) * 0.5
    const event = clamp((flight - 0.32) * 0.91 + Math.max(dt, 0) * 3.6 - j * 0.108)
    const rot =
      card.token === 'prism'
        ? (j * tau) / 3 - 0.48
        : card.token === 'claw'
          ? -0.83 + offset * 0.06
          : (j % 2 ? 0.66 : -0.63) + 0.13 * index
    const arc = card.token === 'prism' ? 0 : 70 * (j % 2 ? -1 : 1)
    const curve = (u: number) => {
      const a = angle(q, scale * 408 * (u - 0.49), rot)
      return angle(a, (offset * 31 + arc * (0.49 - u) ** 2 * 4) * scale, rot + 1.571)
    }
    if (!event) continue
    const start = clamp((tempo - 0.08 - j * 0.07) * 1.97),
      f = clamp(1.3 - 1.86 * tempo)
    b.thread(F, curve, start, event, scale * (30 - j * 4), f * 0.89)
    const tip = curve(event)
    const tracer = trace(curve, start, event, 16).map((p, k) =>
      angle(p, 3 + Math.sin((Math.PI * k) / 16) * 18, rot + 1.571),
    )
    F.line(tracer, light, 1.3, f * fade * 0.71)
    F.line(tracer, glow, 4.2, f * fade * 0.28)
    F.star(tip, 31, rot, fade * f)
    if (event < 1 && !ritual) b.mark(F, tip, 0.73, rot + t * 0.1, (1 - release) * 0.78)
  }
}

function descend(b: Stroke, q: Point, i: number) {
  const { s, A, F, card, flight, scale, light, glow, fade, release, launch, dt } = b
  const count = s.accent + 2,
    base = { x: q.x, y: q.y + 98 },
    r = scale * (81 + 35 * release)
  b.ring(A, base, r * 1.36, r * 0.38, 0, 0.79, 1.3)
  for (let j = 0; j < count; j++) {
    const tilt = j - (count - 1) * 0.5
    const target = { x: q.x + tilt * 26 * scale, y: q.y + tilt * 12 }
    const start = { x: q.x + tilt * 66 * scale + Math.cos(j * 3.3 + i) * 30, y: 108 + noise(j + 2) * 55 }
    const u = clamp((flight - j * 0.035) / (1 - j * 0.035)) ** 1.62
    const path: Curve = (x) => projectile(start, target, x, 0)
    const hit = path(u),
      strength = clamp(1 - dt * 6.3)
    F.halo(hit, 48 * scale, strength * fade * 0.67, glow)
    if (card.token === 'spark' && flight > 0.03) {
      F.bolt(start, hit, b.t + 0.6 * j, strength * fade * 0.67)
    } else {
      b.thread(A, path, 0, u, 24 * scale, strength * 0.77)
      b.thread(F, path, Math.max(0, u - 0.67), u, 9 * scale, strength * 0.93)
    }
    b.mark(
      F,
      hit,
      (1 - 0.12 * Math.abs(tilt)) * out(launch * 1.82 - j * 0.15),
      card.token === 'feather' ? 1.7 + tilt * 0.18 : tilt * 0.38 + u * 0.29,
      strength,
    )
    const g = angle(base, r * 0.91, (j * tau) / count)
    g.y = base.y + (g.y - base.y) * 0.31
    if (dt >= 0) {
      const point = { x: g.x + tilt * 11 * release, y: g.y - (117 + noise(i + j) * 70) * release }
      A.line([g, point], glow, 8, fade * 0.37)
      A.line([g, point], light, 2, fade * 0.84)
      F.star(point, 13 * scale, tilt, fade)
    }
  }
}
function ray(b: Stroke, q: Point) {
  const { F, A, card, flight, launch, joint: p, fade, scale, t, release, dt, glow } = b
  const valve = projectile(p, q, 0.39, 50)
  const coil = card.form === 'coil'
  const spin = card.token === 'gear' ? t * 2.6 : Math.sin(t * 2) * 0.22
  const strength = clamp(1 - dt * 4.7)
  b.mark(F, valve, 1.4 * out(launch), spin, strength)
  b.ring(A, valve, 74 * scale, 74 * scale, -0.19, 0.57 * strength, 1.4, -t * 2, 4.92)
  b.thread(A, (u) => projectile(p, valve, u, 15), 0, launch, 11, strength)
  const rays = coil ? 3 : 5,
    f = fade * strength
  if (!flight || !f) return
  for (let k = 0; k < rays; k++) {
    const j = k - (rays - 1) / 2
    const line = (u: number) => {
      const pos = projectile(valve, q, u, 0)
      pos.y += j * (coil ? Math.sin(u * 11 - t * 14) * 43 : 24) * Math.sin(u * Math.PI)
      return pos
    }
    const tip = line(out(flight))
    const col = coil ? glow : ['#ad85ff', '#7ddffe', '#ffffee', '#ffca75', '#ff7988'][k]
    if (coil) F.bolt(valve, tip, t + k * 0.33, f * 0.64)
    b.thread(A, line, 0, out(flight), 11 * scale, 0.76 * strength, col)
    F.line(trace(line, 0, out(flight)), col, 1.96 * scale, f * 0.84)
    F.star(tip, 27 * scale, t + k, f * 0.77)
  }
  F.halo(valve, 100 * scale, Math.min(0.7, f), glow)
  F.halo(q, 171, release * f, glow, 0.19)
}

function bind(b: Stroke, q: Point, i: number) {
  const { card, F, A, flight, fade, release, t, scale, glow, light, launch } = b
  const mist = card.form === 'fog'
  for (let j = 0; j < (mist ? 3 : 2); j++) {
    const d = j % 2 ? -1 : 1
    const line: Curve = (u) => {
      const theta = u * (mist ? 9 : 6) + j * 0.55 + i + t * 0.9
      return {
        x: q.x + d * Math.cos(theta) * scale * (mist ? 136 : 103 + 19 * Math.sin(u * 3)),
        y: q.y + 105 - u * (246 + 37 * j) + Math.sin(theta) * 31,
      }
    }
    const rise = out((launch * 0.31 + flight * 0.69) * 1.03)
    const tip = line(rise)
    b.thread(j % 2 ? F : A, line, Math.max(0, release - 0.66), rise, mist ? 38 : 14, mist ? 0.32 : 0.85)
    if (!mist) {
      for (let k = 0; k < 12 * rise; k++) {
        const a = line(k / 12),
          orientation = 1.09 * k + d - 1 + t
        const length = 15 + noise(k) * 18
        const points = [
          angle(a, 6, orientation - 1.5),
          angle(a, length, orientation),
          angle(a, 6, orientation + 1.5),
        ]
        F.line(points, glow, 1, fade * 0.84, true, true)
        F.line(points, light, 0.95, fade * 0.79, true)
      }
    } else {
      for (let k = 0; k < 12; k++) {
        const pos = line((k / 12) * rise)
        const glowPt = angle(pos, release * 62, k * 2.4)
        A.halo(glowPt, 78, fade * 0.124, glow)
        F.ring(glowPt, 3 + 8 * noise(7 * k + j), 0.43 * fade, 1.25)
      }
    }
    const rate = card.token === 'moth' ? 0.32 + 0.68 * Math.abs(Math.cos(t * 15 + j)) : 1
    b.mark(A, tip, launch * (0.86 + 0.11 * j), Math.sin(t * 3 + j) * 0.31, 0.94, rate)
  }
}
function drain(b: Stroke, q: Point) {
  const { A, F, flight, dt, scale, fade, glow, light, t, joint, release, tempo } = b
  const outward: Curve = (u) => projectile(joint, q, u, -69)
  b.thread(F, outward, Math.max(0, flight - 0.77 + release * 0.55), flight, 14 * scale, 1)
  const at = outward(flight)
  if (flight > 0) b.mark(F, at, 0.95, -0.8 + t * 2.1, 1 - release)
  if (dt < 0) return
  for (let j = 0; j < 5; j++) {
    const u = clamp(tempo * 1.48 - j * 0.079)
    const path: Curve = (a) => projectile(q, joint, a, 87 + j * 33)
    b.thread(A, path, Math.max(0, u - 0.32), u, 12 * scale, 1)
    const strong = Math.sin(u * Math.PI) * fade
    const pos = path(u)
    F.halo(pos, 64, strong * 0.77, glow)
    F.star(pos, 12, t + j, strong, light)
    if (j % 2 === 0) b.mark(F, pos, 0.51, -t * 2 + j, strong)
    F.halo(joint, 116, clamp(u - 0.7) * fade, glow)
  }
}
function music(b: Stroke, q: Point, i: number) {
  const { card, flight, release, t, scale, fade, joint: p, F, A, glow } = b
  const rainbow = card.token === 'chime'
  const n = rainbow ? 6 : 5
  const colors = ['#ff8e9e', '#ffbf69', '#ffec88', '#7fe5b8', '#97cff5', '#d9a3ec']
  for (let j = 0; j < n; j++) {
    const wave: Curve = (u) => {
      const a = projectile(p, q, u, 27 + 13 * j)
      a.y +=
        (Math.sin(u * 10 - t * 7 + j * 0.29) * (65 + 19 * release) + 19 * (j - n * 0.5)) *
        Math.sin(Math.PI * u)
      return a
    }
    const f = out(flight)
    if (!f) continue
    const shade = rainbow ? colors[j] : glow
    const line = trace(wave, Math.min(f, 0.86 * release), f, 52)
    F.line(line, shade, 5 * scale, fade * 0.16)
    F.line(line, shade, 1.55 * scale, fade * 0.86)
    const u = Math.max(0, f - (j % 3) * 0.12)
    const x = wave(u)
    F.star(x, 15 * scale, -0.16 + t, fade, shade)
    if (j % 2 === 0) b.mark(F, x, 0.72, 0.21 * Math.sin(t * 9 + i + j), 1 - release)
    if (!i && j % 2 === 1) b.mark(A, wave(f * 0.58), 0.71, 0.32 * Math.sin(t * 7 + j), 1 - release)
  }
  if (release > 0)
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + 0.8 * release
      const pt = angle(q, 135 * scale * release, a)
      b.mark(F, pt, 0.74, Math.sin(a) * 0.4)
      b.ring(F, q, 168 * release * scale, 72 * release * scale, a, 0.6, 1.4, 0, 1.5)
    }
}

export function attack(b: Stroke, q: Point, i: number) {
  switch (b.card.form) {
    case 'reticle':
      lock(b, q, i)
      break
    case 'cut':
      cleave(b, q, i)
      break
    case 'plunge':
      descend(b, q, i)
      break
    case 'ray':
    case 'coil':
      ray(b, q)
      break
    case 'fog':
    case 'vine':
      bind(b, q, i)
      break
    case 'drain':
      drain(b, q)
      break
    case 'staff':
      music(b, q, i)
      break
    default:
      fly(b, q, i)
  }
  b.wake(q, i)
}
