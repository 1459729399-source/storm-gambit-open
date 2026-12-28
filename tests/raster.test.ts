import test from 'node:test'
import assert from 'node:assert/strict'
import { triangle, premultiply, type Surface, type Ink } from '../src/stage/raster'

const ink: Ink = { r: 1, g: 1, b: 1, a: 1, blend: 0 }
function surface(width: number, height: number, color = 0) {
  return { width, height, pixels: new Uint32Array(width * height).fill(color) }
}
function draw(out: Surface, page: Surface, positions: Float32Array, fill: Ink = ink, flip = false) {
  if (flip) {
    triangle(out, page, positions, 2, 1, 0, fill)
    triangle(out, page, positions, 0, 3, 2, fill)
  } else {
    triangle(out, page, positions, 0, 1, 2, fill)
    triangle(out, page, positions, 2, 3, 0, fill)
  }
}
const square = new Float32Array([0, 0, -0.5, -0.5, 2, 0, 1.5, -0.5, 2, 2, 1.5, 1.5, 0, 2, -0.5, 1.5])
test('软件骨骼 · 相邻三角形的共边只合成一次，镜像不丢像素', () => {
  const texture = surface(1, 1, 0xffff8040)
  for (const flip of [true, false]) {
    const out = surface(2, 2)
    draw(out, texture, square, { ...ink, a: 0.5 }, flip)
    assert.deepEqual([...out.pixels], Array(4).fill(0x80ff8040))
  }
})
test('软件骨骼 · 贴图角点、裁剪和翻转保持原颜色', () => {
  const src = surface(2, 2),
    dest = surface(2, 2)
  src.pixels.set([0xff0000ff, 0xff00ff00, 0xffff0000, 0xffffffff])
  draw(dest, src, square)
  assert.deepEqual(dest.pixels, src.pixels)
  const mirror = square.map((n, i) => (i % 4 === 0 ? 2 - n : n))
  draw(dest, src, mirror)
  assert.deepEqual([...dest.pixels], [0xff00ff00, 0xff0000ff, 0xffffffff, 0xffff0000])
  const viewport = surface(1, 1)
  const shifted = square.map((n, i) => (i % 4 < 2 ? n - 1 : n))
  draw(viewport, src, shifted)
  assert.equal(viewport.pixels[0], 0xffffffff)
})
test('软件骨骼 · 在透明与不透明色之间插值不产生黑边或杂色', () => {
  const page = {
    width: 2,
    height: 1,
    pixels: premultiply(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 0])),
  }
  const out = surface(2, 2)
  draw(
    out,
    page,
    square.map((n, i) => (i % 4 === 2 ? 0.5 : n)),
  )
  assert.deepEqual([...out.pixels], Array(4).fill(0x800000ff))
  const foreground = surface(1, 1, 0xffff0000)
  draw(out, foreground, square, { ...ink, a: 0.5 })
  for (const p of out.pixels) {
    assert.equal(p >>> 24, 192)
    assert.ok(Math.abs((p & 255) - 85) <= 1)
    assert.ok(Math.abs(((p >> 16) & 255) - 170) <= 1)
  }
})
test('软件骨骼 · 复色、透明、加亮及退化三角形', () => {
  const source = surface(1, 1, 0xffffffff)
  const target = surface(1, 1, 0xff502010)
  triangle(target, source, square, 0, 0, 1, ink)
  assert.equal(target.pixels[0], 0xff502010)
  draw(target, source, square, { ...ink, a: 0 })
  assert.equal(target.pixels[0], 0xff502010)
  draw(target, source, square, { ...ink, r: 1, g: 0.5, b: 0.25 })
  assert.equal(target.pixels[0], 0xff4080ff)
  draw(target, source, square, { ...ink, a: 0.25, blend: 1 })
  assert.equal(target.pixels[0], 0xff80c0ff)
  draw(target, source, square, { ...ink, blend: 2 })
  assert.equal(target.pixels[0], 0xff80c0ff)
  draw(target, source, square, { ...ink, blend: 3 })
  assert.equal(target.pixels[0], 0xffffffff)
})
