// Software fallback for the character plane. The source is a read-only
// atlas. Interpolate premultiplied pixels to avoid fringes on transparent
// edges, then composite into straight RGBA for Canvas ImageData.
export type Surface = { width: number; height: number; pixels: Uint32Array }
export type Ink = { r: number; g: number; b: number; a: number; blend: number }

export function premultiply(bytes: Uint8ClampedArray) {
  for (let i = 0; i < bytes.length; i += 4) {
    const a = bytes[i + 3]
    if (a === 255) continue
    const f = a / 255
    bytes[i] *= f
    bytes[i + 1] *= f
    bytes[i + 2] *= f
  }
  return new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
}

// Two pairs of 8-bit channels, with a full byte between them for carries.
function lerp(p: number, q: number, f: number) {
  const g = 256 - f,
    mask = 0x00ff00ff
  const rb = (((p & mask) * g + (q & mask) * f + 0x800080) >>> 8) & mask
  const ga = (((p >>> 8) & mask) * g + ((q >>> 8) & mask) * f + 0x800080) & 0xff00ff00
  return rb | ga
}
function sample(map: Surface, u: number, v: number) {
  const stride = map.width,
    pixels = map.pixels
  // Clamp to the atlas, including textures with a single row or column.
  u = Math.min(stride - 1, Math.max(0, u))
  v = Math.min(map.height - 1, Math.max(0, v))
  const x = u | 0,
    y = v | 0,
    i = y * stride + x
  const j = i + (x < stride - 1 ? 1 : 0),
    step = y < map.height - 1 ? stride : 0
  const uf = ((u - x) * 256) | 0,
    vf = ((v - y) * 256) | 0
  const a = pixels[i],
    b = pixels[j],
    c = pixels[i + step],
    d = pixels[j + step]
  if (a === b && a === c && a === d) return a
  return lerp(lerp(a, b, uf), lerp(c, d, uf), vf)
}

function channel(s: number, d: number, a: number, da: number, alpha: number, mode: number) {
  // Multiply over a transparent part of the stage keeps the source.
  let value = s + d * (1 - a)
  if (mode === 1) value = s + d
  else if (mode === 2) value = (1 - a) * d + (1 - da) * s + (s * d) / 255
  else if (mode === 3) value = s + d - (s * d) / 255
  return Math.min(255, value / alpha + 0.5) | 0
}
function over(p: number, q: number, t: Ink) {
  const opacity = (p >>> 24) * t.a
  if (opacity < 0.5) return q
  if (opacity === 255 && t.blend === 0 && t.r === 1 && t.g === 1 && t.b === 1) return p
  const a = opacity / 255
  const da = (q >>> 24) / 255
  const r = (p & 255) * t.r * t.a,
    g = ((p >>> 8) & 255) * t.g * t.a,
    b = ((p >>> 16) & 255) * t.b * t.a
  const dr = (q & 255) * da,
    dg = ((q >>> 8) & 255) * da,
    db = ((q >>> 16) & 255) * da
  const alpha = t.blend === 1 ? Math.min(1, a + da) : a + da * (1 - a)
  return (
    ((alpha * 255 + 0.5) << 24) |
    (channel(b, db, a, da, alpha, t.blend) << 16) |
    (channel(g, dg, a, da, alpha, t.blend) << 8) |
    channel(r, dr, a, da, alpha, t.blend)
  )
}

// Each projected vertex is [x,y,u,v] in pixels, with u,v at texel centres.
// Half-open scanlines ensure two adjacent triangles never blend a shared
// edge twice, regardless of winding or a reflected skeleton.
export function triangle(
  target: Surface,
  map: Surface,
  v: Float32Array,
  i: number,
  j: number,
  k: number,
  tint: Ink,
) {
  let a = i * 4,
    b = j * 4,
    c = k * 4
  if (v[a + 1] > v[b + 1]) {
    const s = a
    a = b
    b = s
  }
  if (v[b + 1] > v[c + 1]) {
    const s = b
    b = c
    c = s
  }
  if (v[a + 1] > v[b + 1]) {
    const s = a
    a = b
    b = s
  }
  const x = v[a],
    y = v[a + 1],
    u = v[a + 2],
    w = v[a + 3]
  const yEnd = Math.min(target.height, Math.ceil(v[c + 1] - 0.5))
  const yStart = Math.max(0, Math.ceil(y - 0.5))
  if (yEnd <= yStart) return
  const bx = v[b] - x,
    by = v[b + 1] - y,
    cx = v[c] - x,
    cy = v[c + 1] - y
  const det = bx * cy - cx * by
  if (!Number.isFinite(det) || Math.abs(det) < 1e-7) return
  const bu = v[b + 2] - u,
    bv = v[b + 3] - w,
    cu = v[c + 2] - u,
    cv = v[c + 3] - w
  const du = (bu * cy - cu * by) / det,
    dv = (bv * cy - cv * by) / det
  const uy = (cu * bx - bu * cx) / det,
    vy = (cv * bx - bv * cx) / det
  const ac = cx / cy,
    ab = by === 0 ? 0 : bx / by,
    bc = cy === by ? 0 : (cx - bx) / (cy - by)
  const mid = v[b + 1],
    xm = v[b],
    width = target.width,
    out = target.pixels
  for (let row = yStart; row < yEnd; row++) {
    const yy = row + 0.5,
      dy = yy - y
    const p = x + dy * ac
    const q = yy < mid ? x + dy * ab : xm + (yy - mid) * bc
    const from = Math.max(0, Math.ceil(Math.min(p, q) - 0.5))
    const to = Math.min(width, Math.ceil(Math.max(p, q) - 0.5))
    if (to <= from) continue
    const dx = from + 0.5 - x
    let tu = u + du * dx + uy * dy,
      tv = w + dv * dx + vy * dy
    for (let pixel = row * width + from, limit = row * width + to; pixel < limit; pixel++) {
      const color = sample(map, tu, tv)
      if (color >>> 24) out[pixel] = over(color, out[pixel], tint)
      tu += du
      tv += dv
    }
  }
}
