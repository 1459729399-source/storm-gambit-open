import { Application, RendererType, Sprite, Texture } from 'pixi.js'
import { preview } from '../engine/model'
import type { Actor } from './layout'
import type { Signal } from './timing'

// This renderer consumes the same actor and cue stream as the optional rig adapter.
type Entry = { actor: Actor; piece: Sprite }
export class Scene {
  private app = new Application()
  private active = false
  private stopped = false
  private textures = new Map<string, Texture>()
  private loading = new Set<string>()
  private failed = new Set<string>()
  private entries = new Map<number, Entry>()
  private list: Actor[] = []
  private action?: { signal: Signal; start: number }
  reduce = false
  phase?: number

  constructor(
    public root: HTMLElement,
    public onReady: (ids: number[], fallback: number[]) => void,
  ) {}

  async init() {
    await this.app.init({
      width: 1600,
      height: 900,
      resolution: 1.25,
      autoDensity: true,
      backgroundAlpha: 0,
      preference: ['webgl', 'canvas'],
      antialias: true,
    })
    if (this.stopped) {
      this.app.destroy()
      return
    }
    this.root.dataset.renderer = this.app.renderer.type === RendererType.WEBGL ? 'webgl' : 'canvas'
    this.root.appendChild(this.app.canvas)
    this.app.ticker.maxFPS = 60
    this.app.ticker.add(this.tick)
    this.active = true
    this.update(this.list)
  }

  private async request(actor: Actor) {
    if (this.loading.has(actor.skin) || this.failed.has(actor.skin)) return
    this.loading.add(actor.skin)
    try {
      const img = new Image()
      img.src = preview(actor.id, actor.skin.endsWith('-alt') ? 3 : 1)
      await img.decode()
      if (!this.stopped) this.textures.set(actor.skin, Texture.from(img))
    } catch {
      this.failed.add(actor.skin)
    } finally {
      this.loading.delete(actor.skin)
      if (!this.stopped) this.update(this.list)
    }
  }

  update(list: Actor[]) {
    this.list = list
    if (!this.active) return
    for (const [uid, entry] of this.entries) {
      if (!list.some((a) => a.uid === uid && !a.dead && a.skin === entry.actor.skin)) {
        entry.piece.destroy()
        this.entries.delete(uid)
      }
    }
    for (const a of list) {
      if (a.dead) continue
      const texture = this.textures.get(a.skin)
      if (!texture) {
        void this.request(a)
        continue
      }
      const current = this.entries.get(a.uid)
      if (current) {
        current.actor = a
        continue
      }
      const piece = new Sprite(texture)
      piece.anchor.set(0.5, 1)
      this.app.stage.addChild(piece)
      this.entries.set(a.uid, { piece, actor: a })
    }
    this.tick()
    this.onReady(
      list.filter((a) => a.dead || this.entries.has(a.uid)).map((a) => a.uid),
      list.filter((a) => this.failed.has(a.skin)).map((a) => a.uid),
    )
  }

  private tick = () => {
    const cue = this.action?.signal
    const elapsed = this.action
      ? ((performance.now() - this.action.start) * this.action.signal.speed) / 1000
      : 0
    this.phase = cue ? Math.min(1, elapsed / cue.span) : undefined
    for (const [uid, { actor, piece }] of this.entries) {
      let lift = 0,
        push = 0
      if (cue && !this.reduce) {
        if (uid === cue.fx.actor && elapsed < cue.span)
          lift = Math.sin((Math.PI * elapsed) / cue.span) * (cue.big ? 38 : 18)
        const time = elapsed - cue.hit
        if (time > 0 && time < 0.22 && cue.fx.events.some((event) => event.target === uid))
          push = (uid < 0 ? 1 : -1) * Math.sin((Math.PI * time) / 0.22) * 10
      }
      piece.position.set(actor.x + push, actor.y - lift)
      piece.scale.set((actor.h / piece.texture.height) * 0.78)
    }
  }

  signal(signal: Signal) {
    this.action = { signal, start: performance.now() }
  }
  mount(uid: number, name?: string) {
    const entry = this.entries.get(uid)
    if (!entry) return
    return { x: entry.piece.x, y: entry.piece.y - entry.piece.height * (name === 'mounthead' ? 0.83 : 0.53) }
  }
  clearInsert() {
    this.action = undefined
    this.phase = undefined
  }
  dispose() {
    if (this.stopped) return
    this.stopped = true
    if (!this.active) return
    this.active = false
    this.app.ticker.remove(this.tick)
    this.app.destroy({ removeView: true }, { children: true })
    for (const texture of this.textures.values()) texture.destroy(true)
    this.textures.clear()
    this.entries.clear()
  }
}
