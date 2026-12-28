import { vignette } from './prints'
import { manuscript, poppyTide, ferry } from './illusions'
import { Paint, type Point, angle, tau, clamp, out, noise, projectile } from './paint'
import type { Signal } from './timing'

// Special choreography runs on the same clock as the shared charge and impact passes.
export function signature(s: Signal, A: Paint, F: Paint, p: Point, aims: Point[], t: number) {
  const { hero, hit, span, legend, over, giant } = s
  const q = aims[0],
    charge = clamp(t / hit),
    dt = t - hit
  const drop = clamp(dt / (span - hit)),
    fade = clamp((1 - drop) * 1.85)
  const energy = out(t * 2.4) * fade
  const release = out(dt / 0.72)
  if (vignette(s, A, F, p, q, t)) return
  if (hero === 3048) {
    // A turning arm of stars behind the live violinist and a shower that follows her bow.
    const center = { x: p.x + 38, y: giant ? 264 : p.y }
    const r = (giant ? 360 : 180) * energy
    A.halo(center, 1.45 * r, 0.37 * energy, '#dabcf9')
    for (let j = 0; j < 4; j++) {
      const path = []
      for (let i = 0; i < 91; i++) {
        const k = i / 90
        const theta = t * 0.86 + Math.PI * 0.5 * j + k * 3.7
        const point = angle(center, r * (0.26 + k * 0.92), theta)
        path.push(point)
        if (i % 5 === 0) A.star(point, 2 + noise(i) * 10, t * 2 + j, energy * 0.8)
      }
      A.line(path, A.light, 0.94, energy * 0.63)
    }
    for (let k = 0; k < (legend ? 99 : over ? 56 : 26); k++) {
      const f = clamp((dt + 0.61 - noise(k) * 0.93) / 0.66)
      if (f <= 0 || f >= 1) continue
      const target = { x: 745 + noise(k + 317) * 765, y: 320 + noise(k * 3) * 305 }
      const initial = { x: target.x + 470, y: -220 }
      const pt = projectile(initial, target, f, 0)
      const tail = projectile(initial, target, Math.max(0, f - 0.24), 0)
      F.line([tail, pt], F.base, 7, Math.sin(f * Math.PI) * 0.55)
      F.line([tail, pt], F.light, 1.25, Math.sin(f * Math.PI))
      F.star(pt, 10 + 8 * noise(k + 2), -0.81, Math.sin(f * Math.PI))
    }
  } else if (hero === 3086) {
    // Six reticules track the rail discharge and converge ahead of the thunder.
    const core = { x: 1140, y: 326 }
    for (let j = 0; j < 6; j++) {
      const focus = angle(core, 410 * (1 - charge * 0.77) + release * 256, t * 0.87 + (tau * j) / 6)
      const r = 31 + 14 * Math.cos(j + t * 4) ** 2
      A.ring(focus, r, energy, 2, t * 1.7, Math.PI * 1.35)
      A.ring(focus, r * 0.72, energy, 0.9)
      A.line([angle(focus, -r * 1.24, 0), angle(focus, r * 1.24, 0)], A.light, 1, energy * 0.77)
      A.line(
        [angle(focus, -r * 1.24, Math.PI / 2), angle(focus, r * 1.24, Math.PI / 2)],
        A.light,
        1,
        energy * 0.77,
      )
      if (dt < 0) A.line([focus, core], A.base, 1, charge * 0.8)
    }
    if (dt > -0.37 && dt < 0.68) {
      const k = clamp((dt + 0.37) * 3)
      for (let j = 0; j < 8; j++) {
        const a = { x: 610 + 158 * j, y: -20 },
          b = { x: 1360 - j * 69, y: 655 }
        const alpha = clamp(1 - dt * 1.5) * (0.55 + 0.32 * Math.sin(t * 50 + j))
        A.line([a, projectile(a, b, k, 0)], A.light, 1.3, alpha)
      }
    }
  } else if (hero === 3120) {
    poppyTide(A, t, dt, charge, energy)
  } else if (hero === 3128) {
    ferry(A, t, charge, release, energy)
    for (let i = 0; i < 19; i++) {
      const f = (t * 0.25 + noise(i * 13)) % 1
      const a = { x: 50 + i * 85 + 42 * Math.sin(i + t), y: 629 - 630 * f }
      const v = energy * Math.sin(f * Math.PI)
      A.halo(a, 69, v, '#ae84ff')
      A.line(
        [angle(a, 27, 0), angle(a, 42, 1.57), angle(a, 27, Math.PI), angle(a, 45, -Math.PI / 2)],
        '#2a1e38',
        1,
        v * 0.66,
        true,
        true,
      )
      A.line(
        [angle(a, 23, 0), angle(a, 36, 1.57), angle(a, 23, Math.PI), angle(a, 36, -Math.PI / 2)],
        A.light,
        0.9,
        v,
        true,
      )
      A.star(a, 22, t * 0.14, v)
    }
    if (dt > -0.2 && dt < 0.88) {
      const k = out((dt + 0.2) * 1.6)
      const mid = { x: 1160, y: -114 }
      for (let j = 0; j < 4; j++)
        F.ring(mid, 550 + j * 12, energy * (1 - k), 18 - j * 4, 2.7 - 2.42 * k, 0.18 + 1.87 * k)
    }
  } else if (hero === 3114) {
    manuscript(A, t, dt, charge, energy)
  } else if (hero === 3156) {
    for (let i = 0; i < 11; i++) {
      const k = out(charge * 2.8 - i * 0.1)
      const x = 330 + i * 110,
        y = 566
      const top = y - (265 + 142 * Math.sin((i * Math.PI) / 10)) * k
      A.line(
        [
          { x: x - 41, y },
          { x: x - 41, y: top + 33 },
          { x: x, y: top },
          { x: x + 41, y: top + 33 },
          { x: x + 41, y },
        ],
        A.base,
        3,
        energy * 0.86,
      )
      for (let j = -1; j <= 1; j++)
        A.line(
          [
            { x: x + j * 24, y },
            { x: x + j * 24, y: top + 49 },
          ],
          A.light,
          2,
          energy * 0.44,
        )
      A.star({ x, y: top }, 21, t * 0.5, energy)
    }
  } else if (hero === 3146) {
    const colors = ['#718fff', '#ff5778', '#ffc366', '#96e5ff', '#e7c1ff', '#a3fa7a']
    for (let i = 0; i < 6; i++) {
      const k = clamp(charge * 3 - i * 0.22)
      const mid = { x: 237 + i * 212, y: 247 + Math.cos(t * 3 + i) * 84 }
      const a = projectile(mid, q, release, 127)
      A.halo(a, 178, energy * 0.7, colors[i])
      A.ring(a, k * 85, energy * 0.88, 2, t, tau, colors[i])
      A.star(a, 49 * k, t * 0.77, energy, A.light, 6)
      A.line([a, p], colors[i], 2.3, energy * 0.58)
    }
  }
}
