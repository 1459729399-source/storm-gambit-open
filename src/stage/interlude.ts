import { clamp, mix, out, type Point } from './paint'
import type { Signal } from './timing'

// Some supplied takes animate only the camera prop or turn off the body for an
// insert. Companion takes belong to the same rig and never affect battle state.
export type Insert = {
  clip: string
  start: number
  end: number
  from: number
  to: number
  kind: 'rider' | 'proof' | 'abyss' | 'leap' | 'cape' | 'ignition' | 'dive' | 'coach' | 'shadow'
}
function take(kind: Insert['kind'], clip: string, start: number, end: number, from = 0, to = 1): Insert {
  return { kind, clip, start, end, from, to }
}
export function insertFor({ big, hero, clip }: Pick<Signal, 'big' | 'hero' | 'clip'>): Insert | undefined {
  if (hero === 3004) {
    if (clip === 'skill1') return take('rider', 'unique_1', 0.308, 0.799, 0.14, 0.91)
    if (clip === 'skill2_1') return take('rider', 'unique_1', 0.376, 0.701, 0.12, 0.84)
    if (big) return take('rider', 'unique_1', 0.497, 0.786, 0.12, 0.81)
  }
  if (!big) return
  switch (hero) {
    case 3066:
      if (clip === 'unique_1') return take('proof', 'unique', 0, 0.318, 0, 0.947)
      break
    case 3098:
      return take('abyss', 'unique_1', 0.142, 0.499, 0.082, 0.92)
    case 3083:
      return take('leap', 'skill2', 0.475, 0.873, 0.012, 0.98)
    case 3062:
      return take('cape', 'unique_1', 0.768, 0.998, 0.19, 0.92)
    case 3094:
      return take('ignition', 'skill1_trans', 0, 0.224, 0.01, 0.79)
    case 3087:
      if (clip === 'unique_1') return take('dive', 'unique', 0, 0.219, 0.013, 0.84)
      break
    case 3009:
      return take('coach', 'unique_1', 0.762, 0.997, 0.02, 0.494)
    case 3104:
      if (clip === 'unique_4') return take('shadow', 'unique_5', 0.643, 1.001, 0.026, 0.979)
      break
  }
}
export function interludePose(insert: Insert, phase: number, foot: Point) {
  if (phase < insert.start || phase >= insert.end) return
  const u = clamp((phase - insert.start) / (insert.end - insert.start))
  const f = (insert.start === 0 ? 1 : out(u / 0.157)) * out((1 - u) / 0.18)
  const crest = Math.sin(Math.PI * u)
  const pose = {
    u,
    ratio: mix(insert.from, insert.to, u),
    x: foot.x,
    y: foot.y,
    scale: 1,
    alpha: f,
    mirror: false,
    anchor: false,
  }
  switch (insert.kind) {
    case 'rider': {
      const plane = sortie(u, foot)
      pose.x = plane.x
      pose.y = plane.y
      pose.anchor = true
      pose.mirror = true
      pose.scale = 0.7 + 0.39 * crest
      break
    }
    case 'proof':
      pose.x += 64 * out(u)
      break
    case 'abyss':
      pose.x += 49 + Math.min(471, 880 - foot.x) * crest
      pose.y -= 178 * crest
      pose.scale = 0.92 + 0.17 * crest
      pose.alpha *= 0.83
      break
    case 'leap':
      pose.x += 61 + Math.min(355, 859 - foot.x) * crest
      pose.y -= 49 + 107 * crest
      pose.scale = 1 + 0.16 * crest
      break
    case 'cape':
      pose.x += 113 + 253 * u
      pose.y -= 81
      pose.scale = 0.56
      break
    case 'ignition':
      pose.x += 128 * u
      break
    case 'dive':
      pose.y += 44 * u
      break
    case 'coach':
      pose.x = 1598
      pose.mirror = true
      pose.scale = 0.92
      break
    case 'shadow':
      pose.x += 151 * (1 - u)
      pose.y -= 37 * crest
      pose.alpha = out(u / 0.36)
      break
  }
  return pose
}
export function sortie(u: number, foot: Point): Point {
  return { x: mix(1577, foot.x + 64, u), y: 238 - 71 * Math.sin(Math.PI * u) + 107 * u }
}
