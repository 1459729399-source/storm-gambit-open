import { Matrix, UPDATE_PRIORITY, type Application, type Container } from 'pixi.js'
import {
  Spine,
  MeshAttachment,
  RegionAttachment,
  ClippingAttachment,
  SkeletonClipping,
  type NumberArrayLike,
} from '@esotericsoftware/spine-pixi-v8'
import { type Surface, type Ink, triangle, premultiply } from './raster'

// A scene has one transparent plane containing just Spine actors. Their
// public world vertices already carry the complete skeleton deformation.
// Software rendering uses the same poses and a single pixel upload per frame.
const quad = [0, 1, 2, 2, 3, 0]
type Page = ImageBitmap | HTMLImageElement | HTMLCanvasElement
class Pages {
  private recent = new Map<Page, Surface>()
  private size = 0
  get(image: Page) {
    const hit = this.recent.get(image)
    if (hit) {
      this.recent.delete(image)
      this.recent.set(image, hit)
      return hit
    }
    const scratch = document.createElement('canvas')
    const width = (scratch.width = image.width)
    const height = (scratch.height = image.height)
    const ctx = scratch.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(image, 0, 0)
    const pixels = premultiply(ctx.getImageData(0, 0, width, height).data)
    scratch.width = scratch.height = 1
    this.size += pixels.byteLength
    const map = { width, height, pixels }
    this.recent.set(image, map)
    // In rehearsals many outfits are visited once and never needed again.
    while (this.size > 64 * 1024 * 1024 && this.recent.size > 9) {
      const key = this.recent.keys().next().value!
      this.size -= this.recent.get(key)!.pixels.byteLength
      this.recent.delete(key)
    }
    return map
  }
}

class Plane {
  private pages = new Pages()
  private matrix = new Matrix()
  private xy = new Float32Array(4096)
  private points = new Float32Array(8192)
  private clip = new SkeletonClipping()
  private ink: Ink = { r: 1, g: 1, b: 1, a: 1, blend: 0 }
  private frame: ImageData
  private target: Surface
  private scale: number
  private top = 0
  private bottom = 0
  private minY = Infinity
  private maxY = -Infinity
  constructor(private context: CanvasRenderingContext2D) {
    const { width, height } = context.canvas
    this.frame = context.createImageData(width, height)
    this.target = { width, height, pixels: new Uint32Array(this.frame.data.buffer) }
    this.scale = width / 1600
  }
  draw(stage: Container) {
    const { width, height, pixels } = this.target
    // Most idle frames occupy only the strip around the stage floor. Also
    // upload the previous strip so that flying or defeated actors leave no trail.
    pixels.fill(0, this.top * width, this.bottom * width)
    this.minY = height
    this.maxY = 0
    stage.sortChildren()
    this.visit(stage)
    const top = Math.max(0, Math.min(height, Math.floor(this.minY)))
    const bottom = Math.max(0, Math.min(height, Math.ceil(this.maxY)))
    const from = Math.min(this.top, top)
    const to = Math.max(this.bottom, bottom)
    if (to > from) this.context.putImageData(this.frame, 0, 0, 0, from, width, to - from)
    this.top = top
    this.bottom = bottom
  }
  private visit(node: Container) {
    if (!node.visible || !node.renderable || node.alpha <= 0) return
    if (node instanceof Spine) this.actor(node)
    else for (const child of node.children) this.visit(child)
  }
  private actor(model: Spine) {
    const sk = model.skeleton,
      tint = model.getGlobalTint(),
      opacity = model.getGlobalAlpha() * sk.color.a
    if (opacity < 0.002) return
    const matrix = model.getGlobalTransform(this.matrix)
    const r = (sk.color.r * ((tint >> 16) & 255)) / 255,
      g = (sk.color.g * ((tint >> 8) & 255)) / 255,
      b = (sk.color.b * (tint & 255)) / 255
    const clip = this.clip
    clip.clipEnd()
    for (const slot of sk.drawOrder) {
      const item = slot.getAttachment()
      if (!slot.bone.active || !item) {
        clip.clipEndWithSlot(slot)
        continue
      }
      if (item instanceof ClippingAttachment) {
        clip.clipStart(slot, item)
        continue
      }
      if (!(item instanceof RegionAttachment || item instanceof MeshAttachment)) {
        clip.clipEndWithSlot(slot)
        continue
      }
      const alpha = opacity * slot.color.a * item.color.a
      if (alpha < 0.002) {
        clip.clipEndWithSlot(slot)
        continue
      }
      let indices: number[]
      if (item instanceof MeshAttachment) {
        if (item.worldVerticesLength > this.xy.length)
          this.xy = new Float32Array(item.worldVerticesLength * 2)
        item.computeWorldVertices(slot, 0, item.worldVerticesLength, this.xy, 0, 2)
        indices = item.triangles
      } else {
        item.computeWorldVertices(slot, this.xy, 0, 2)
        indices = quad
      }
      const image = item.region?.texture.getImage() as Page | undefined
      if (!image) {
        clip.clipEndWithSlot(slot)
        continue
      }
      const map = this.pages.get(image)
      const ink = this.ink
      ink.r = r * slot.color.r * item.color.r
      ink.g = g * slot.color.g * item.color.g
      ink.b = b * slot.color.b * item.color.b
      ink.a = alpha
      ink.blend = slot.data.blendMode
      if (clip.isClipping()) {
        clip.clipTrianglesUnpacked(this.xy, indices, indices.length, item.uvs)
        this.mesh(map, matrix, clip.clippedVertices, clip.clippedUVs, clip.clippedTriangles)
      } else this.mesh(map, matrix, this.xy, item.uvs, indices)
      clip.clipEndWithSlot(slot)
    }
    clip.clipEnd()
  }
  private mesh(page: Surface, matrix: Matrix, xy: NumberArrayLike, uv: NumberArrayLike, indices: number[]) {
    if (uv.length * 2 > this.points.length) this.points = new Float32Array(uv.length * 4)
    const v = this.points,
      s = this.scale
    for (let i = 0; i < uv.length; i += 2) {
      const x = xy[i],
        y = xy[i + 1],
        k = i * 2
      v[k] = (matrix.a * x + matrix.c * y + matrix.tx) * s
      v[k + 1] = (matrix.b * x + matrix.d * y + matrix.ty) * s
      if (v[k + 1] < this.minY) this.minY = v[k + 1]
      if (v[k + 1] > this.maxY) this.maxY = v[k + 1]
      v[k + 2] = uv[i] * page.width - 0.5
      v[k + 3] = uv[i + 1] * page.height - 0.5
    }
    for (let i = 0; i < indices.length; i += 3)
      triangle(this.target, page, v, indices[i], indices[i + 1], indices[i + 2], this.ink)
  }
}

export function installPlane(app: Application, root: HTMLElement) {
  const context = app.canvas.getContext('2d')
  if (!context || new Uint8Array(new Uint32Array([1]).buffer)[0] !== 1) return
  const plane = new Plane(context)
  const draw = () => {
    try {
      plane.draw(app.stage)
    } catch (error) {
      app.ticker.remove(draw)
      app.ticker.add(app.render, app, UPDATE_PRIORITY.LOW)
      delete root.dataset.plane
      console.warn('恢复使用 Pixi Canvas 绘制', error)
    }
  }
  root.dataset.plane = 'mesh'
  app.ticker.remove(app.render, app)
  app.ticker.add(draw, undefined, UPDATE_PRIORITY.LOW)
}
