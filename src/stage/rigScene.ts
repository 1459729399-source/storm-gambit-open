import { Application, Assets, Container, RendererType } from 'pixi.js'
import { Spine } from '@esotericsoftware/spine-pixi-v8'
import { gsap } from 'gsap'
import type { Signal } from './timing'
import { art } from '../engine/model'
import { insertFor, interludePose } from './interlude'
import type { Actor } from './layout'
import { fadeTint } from './paint'
import { installPlane } from './software'

// Soft framing is applied to the entire animated skeleton. This leaves the
// authored bone curves, attachment offsets and weapon trajectories intact.
export function frameShift(position: number, lo: number, hi: number, width = 38) {
  const soften = (d: number) => (d <= 0 ? 0 : d < 2 * width ? (d * d) / (4 * width) : d - width)
  return soften(lo + width - position) - soften(position - hi + width)
}
interface Entry {
  flash: { weight: number }
  box: Container
  model: Spine
  skin: string
  actor: Actor
}
const screenOptions = {
  width: 1600,
  height: 900,
  backgroundAlpha: 0,
  resolution: 1.25,
  antialias: true,
  autoDensity: true,
  canvasOptions: { resolution: 1 },
}
export class Scene {
  app = new Application()
  crew = new Map<number, Entry>()
  requests = new Map<number, string>()
  ready = false
  stopped = false
  speed = 1
  reduce = false
  list: Actor[] = []
  failed = new Set<string>()
  impact?: gsap.core.Tween
  private interrupted = false
  private resume = new Set<number>()
  private offInsert?: () => void
  private alternate?: { uid: number; rig: Spine }
  phase?: number
  private performance?: { action: Signal; start: number }
  constructor(
    public root: HTMLElement,
    public onReady: (ids: number[], fallback: number[]) => void,
  ) {}
  async init(forceCanvas = false) {
    try {
      await this.app.init({
        ...screenOptions,
        preference: forceCanvas ? ['canvas'] : ['webgl', 'canvas'],
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: true,
      })
    } catch (error) {
      if (forceCanvas) throw error
      // A driver can vanish between the WebGL probe and renderer creation.
      if (this.stopped) return
      await this.app.init({ ...screenOptions, preference: ['canvas'] })
    }
    if (this.stopped) {
      this.app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true })
      return
    }
    this.app.stage.sortableChildren = true
    this.app.ticker.maxFPS = 60
    const webgl = this.app.renderer.type === RendererType.WEBGL
    this.root.dataset.renderer = webgl ? 'webgl' : 'canvas'
    if (webgl) this.app.canvas.addEventListener('webglcontextlost', this.onLost)
    else installPlane(this.app, this.root)
    this.root.appendChild(this.app.canvas)
    this.ready = true
    this.interrupted = false
    this.update(this.list)
  }
  // A renderer owns its batches and its rig listeners. Rebuild from the
  // cached atlas, then seek the active animation to the current action time.
  // The camera, damage, audio clock and game state continue independently.
  private onLost = (event: Event) => {
    event.preventDefault()
    if (this.stopped || this.interrupted) return
    this.interrupted = true
    this.resume = new Set(this.crew.keys())
    this.root.dataset.renderer = 'recovering'
    this.publish()
    this.removeApp()
    this.app = new Application()
    void this.init(true).catch((err) => {
      if (this.stopped) return
      this.root.dataset.renderer = 'static'
      this.publish()
      console.warn('角色渲染已切换到静态外观', err)
    })
  }
  private removeApp() {
    if (!this.ready) return
    this.ready = false
    this.clearInsert()
    const renderer = this.app.renderer
    this.app.canvas.removeEventListener('webglcontextlost', this.onLost)
    // Do not ask the driver to lose a context that has already been lost.
    if ('gl' in renderer && renderer.context.isLost) delete renderer.context.extensions.loseContext
    for (const e of this.crew.values()) this.discard(e)
    this.crew.clear()
    this.requests.clear()
    this.app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true })
  }
  discard(entry: Entry) {
    // Multitarget property cancellation can leave a not-yet-initialized
    // single-target tween queued. Kill the whole tween before Pixi releases
    // position and scale, even on two lineup changes in the same frame.
    const targets = [entry.box, entry.box.scale, entry.model, entry.model.state, entry.flash]
    for (const tween of gsap.getTweensOf(targets)) tween.kill()
    entry.box.destroy({ children: true })
  }
  dispose() {
    this.stopped = true
    this.impact?.kill()
    this.removeApp()
  }
  update(list: Actor[]) {
    this.list = list
    if (this.interrupted) this.publish()
    for (const id of this.resume) if (!list.some((a) => a.uid === id)) this.resume.delete(id)
    if (!this.ready || this.stopped) return
    for (const [uid, entry] of this.crew)
      if (!list.find((a) => a.uid === uid && a.skin === entry.skin)) {
        this.discard(entry)
        this.crew.delete(uid)
      }
    for (const a of list) {
      const entry = this.crew.get(a.uid)
      if (entry) this.pose(entry, a)
      else if (this.requests.get(a.uid) !== a.skin && !this.failed.has(a.skin)) void this.load(a)
    }
    this.publish()
  }
  private publish() {
    if (this.stopped) return
    if (this.interrupted) {
      this.onReady(
        [],
        this.list.map((a) => a.uid),
      )
      return
    }
    this.onReady(
      [...this.crew.keys()],
      this.list.filter((a) => this.failed.has(a.skin)).map((a) => a.uid),
    )
  }
  async load(wanted: Actor) {
    const instance = this.app
    const { skin, uid } = wanted,
      base = './art/' + skin
    this.requests.set(uid, skin)
    try {
      await Promise.all([Assets.load(base + '.atlas'), Assets.load(base + '.skel')])
      const a = this.list.find((v) => v.uid === uid && v.skin === skin)
      if (!a || this.stopped || this.app !== instance || this.crew.get(uid)?.skin === skin) return
      const model = Spine.from({ skeleton: base + '.skel', atlas: base + '.atlas', ticker: this.app.ticker })
      const box = new Container()
      const follow = new Container()
      box.addChild(follow)
      follow.addChild(model)
      const head = model.skeleton.findBone('mounthead')
      if (head)
        model.afterUpdateWorldTransforms = () => {
          if (box.destroyed || model.destroyed) return
          const scale = box.scale.x || 1
          const x = box.x + (model.x + head.worldX * model.scale.x) * scale
          const y = box.y + (model.y + head.worldY * model.scale.y) * scale
          if (Number.isFinite(x + y))
            follow.position.set(frameShift(x, 98, 1502) / scale, frameShift(y, 143, 492) / scale)
        }
      const entry = { model, box, skin, actor: a, flash: { weight: 0 } }
      model.state.data.defaultMix = 0.12
      model.state.setAnimation(0, art[skin].idle, true)
      model.update(0)
      this.app.stage.addChild(box)
      this.crew.set(uid, entry)
      this.pose(entry, a, true, this.resume.delete(uid))
      const playing = this.performance
      if (
        playing &&
        (playing.action.fx.actor === a.uid ||
          (playing.action.enemy &&
            a.uid < 0 &&
            !a.dead &&
            (!playing.action.fx.strikers || playing.action.fx.strikers.includes(a.uid))))
      ) {
        const age = (performance.now() - playing.start) / 1000
        if (age * playing.action.speed < playing.action.span) {
          this.attack(entry, playing.action, playing.action.fx.actor === a.uid, age)
        }
      }
      this.publish()
    } catch (e) {
      if (!this.stopped && this.app === instance) {
        console.warn('骨骼加载失败', skin, String(e))
        this.failed.add(skin)
        this.publish()
      }
    } finally {
      if (this.app === instance && this.requests.get(uid) === skin) this.requests.delete(uid)
    }
  }
  pose(entry: Entry, a: Actor, first = false, resumed = false) {
    const { model, box, actor: before } = entry
    entry.actor = a
    if (a.dead) {
      if (!before.dead || first) {
        this.act(entry, 'die')
        gsap.to(box, { alpha: 0, delay: 0.26 / this.speed, duration: 0.38 / this.speed })
      }
      return
    }
    if (before.dead) {
      gsap.killTweensOf(box, 'alpha')
      box.alpha = 1
      model.state.setAnimation(0, art[a.skin].idle, true)
    }
    const [, , , height] = art[a.skin].bounds
    const scale = a.h / Math.max(height, 230)
    model.scale.set(scale * (a.flip ? -1 : 1), scale)
    model.y = art[a.skin].bounds[1] * scale
    box.zIndex = a.y
    if (first || this.reduce) {
      box.position.set(a.x, a.y)
      if (first && !resumed && !this.reduce) gsap.from(box, { alpha: 0, duration: 0.36 })
    } else if (a.x !== before.x || a.y !== before.y) {
      gsap.to(box, { x: a.x, y: a.y, duration: 0.48, ease: 'power2.inOut', overwrite: 'auto' })
    }
  }
  mount(uid: number, name = 'mountweapon') {
    const e = this.crew.get(uid)
    if (!e || e.box.destroyed) return
    const model = this.alternate?.uid === uid ? this.alternate.rig : e.model
    const joint = model.skeleton.findBone(name)
    if (!joint) return
    const point = model.toGlobal({ x: joint.worldX, y: joint.worldY })
    if (
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      point.x < 0 ||
      point.x > 1600 ||
      point.y < 54 ||
      point.y > 630
    )
      return
    return { x: point.x, y: point.y }
  }
  act(e: Entry, clip: string, span?: number, natural = false) {
    if (this.reduce || !clip) return
    const model = e.model
    const names = model.skeleton.data.animations.map((x) => x.name)
    const actual =
      names.find((n) => n === clip) ||
      names.find((n) => n.startsWith(clip + '_')) ||
      (clip.startsWith('skill') && names.includes('skill1') ? 'skill1' : art[e.skin].idle)
    gsap.killTweensOf(model.state)
    model.state.timeScale = 1
    const entry = model.state.setAnimation(0, actual, false)
    const maxTime = span ?? (clip === 'die' ? 0.54 : 0.44)
    entry.timeScale =
      (natural ? 1 : Math.max(span ? 0.56 : 1, entry.animation!.duration / maxTime)) * this.speed
    if (clip !== 'die') model.state.addAnimation(0, art[e.skin].idle, true, 0)
    return entry
  }

  clearInsert() {
    this.offInsert?.()
    this.phase = undefined
    this.alternate = undefined
    this.offInsert = undefined
    delete this.root.dataset.insert
  }
  private insert(e: Entry, signal: Signal, track: NonNullable<ReturnType<Scene['act']>>) {
    const part = insertFor(signal)
    if (!part || !e.model.skeleton.data.findAnimation(part.clip)) return
    const asset = './art/' + e.skin
    const rig = Spine.from({ skeleton: asset + '.skel', atlas: asset + '.atlas', autoUpdate: false })
    const action = rig.state.setAnimation(0, part.clip, false)
    action.timeScale = 0
    rig.zIndex = 672
    this.app.stage.addChild(rig)
    const body = rig.skeleton.findBone('mountbody')
    let last = 0
    const advance = () => {
      if (e.model.destroyed || this.stopped || this.reduce || e.model.state.getCurrent(0) !== track) {
        this.clearInsert()
        return
      }
      const phase = track.trackTime / Math.max(0.001, track.animationEnd)
      this.phase = phase
      const pose = interludePose(part, phase, e.actor)
      if (!pose) {
        if (rig.visible) {
          rig.visible = false
          this.alternate = undefined
          delete this.root.dataset.insert
        }
        return
      }
      if (!rig.visible || !this.alternate) {
        this.root.dataset.insert = part.kind
        this.alternate = { uid: e.actor.uid, rig }
      }
      rig.visible = true
      rig.alpha = pose.alpha
      if (part.kind === 'shadow') e.model.alpha = 1 - pose.alpha
      const scale = Math.abs(e.model.scale.y) * pose.scale
      rig.scale.set((pose.mirror ? -1 : 1) * Math.sign(e.model.scale.x) * scale, scale)
      const t = pose.ratio * action.animationEnd
      action.trackTime = t
      rig.update(Math.max(0, Math.min(t - last, 0.05)))
      last = t
      if (pose.anchor && body)
        rig.position.set(pose.x - body.worldX * rig.scale.x, pose.y - body.worldY * scale)
      else rig.position.set(pose.x, pose.y + art[e.skin].bounds[1] * scale)
    }
    this.offInsert = () => {
      this.app.ticker.remove(advance)
      if (part.kind === 'shadow' && !e.model.destroyed) e.model.alpha = 1
      rig.destroy({ children: true })
    }
    // Read the primary clip after its Spine ticker, before the Pixi render.
    this.app.ticker.add(advance, undefined, -1)
    advance()
  }
  private attack(e: Entry, signal: Signal, caster: boolean, age = 0) {
    const { speed, span, party, big, hit } = signal
    const track = this.act(e, caster ? signal.clip : 'skill1', span, caster && signal.natural)
    if (track && age) track.trackTime = age * track.timeScale
    if (caster && track) this.insert(e, signal, track)
    gsap.killTweensOf(e.model, 'x')
    const x = (e.actor.flip ? 1 : -1) * (party ? 8 : big ? 77 : 39)
    const progress = Math.min(0.35, hit * 0.75) / speed
    gsap
      .fromTo(
        e.model,
        { x: 0 },
        {
          x,
          duration: progress,
          ease: 'power2.out',
          repeat: 1,
          yoyo: true,
          repeatDelay: Math.max(0, hit / speed - progress),
        },
      )
      .totalTime(age)
    if (caster && (signal.giant || signal.legend)) {
      // A reserve can be mounted after the opening frame. Seek to its current
      // mark on the action clock to keep the entrance locked to the starfall.
      const size = signal.giant ? 1.98 : 1.21
      const duration = (signal.giant ? 0.49 : 0.35) / speed
      const delay = (signal.giant ? 0.67 : 0.2) / speed
      const scale = gsap.fromTo(
        e.box.scale,
        { x: 1, y: 1 },
        {
          x: size,
          y: size,
          delay: Math.max(0, delay - age),
          ease: 'power3.inOut',
          duration,
          yoyo: true,
          repeat: 1,
          repeatDelay: Math.max(0, span / speed - 2 * duration - delay - 0.08),
          overwrite: true,
          onComplete: () => {
            if (!e.box.destroyed) e.box.zIndex = e.actor.y
          },
        },
      )
      if (age > delay) scale.totalTime(age - delay)
      e.box.zIndex = 665
    }
  }
  signal(signal: Signal) {
    const { fx, speed, hit, big } = signal
    if (this.stopped || this.reduce || !fx.clip) return
    this.clearInsert()
    this.performance = { action: signal, start: performance.now() }
    if (!this.ready) return
    const actor = this.crew.get(fx.actor)
    if (actor) this.attack(actor, signal, true)
    if (signal.enemy)
      for (const e of this.crew.values())
        if (e.actor.uid < 0 && !e.actor.dead && (!fx.strikers || fx.strikers.includes(e.actor.uid)))
          this.attack(e, signal, false)
    const targets = new Set(fx.events.map((v) => v.target))
    if (targets.has(0) && fx.events.some((v) => v.value.startsWith('-')))
      for (const e of this.crew.values()) if (e.actor.uid > 0) targets.add(e.actor.uid)
    this.impact?.kill()
    this.impact = gsap.delayedCall(hit / speed, () => {
      if (this.stopped) return
      const actor = this.crew.get(fx.actor)
      if (actor && big && !signal.natural && !actor.box.destroyed) {
        actor.model.state.timeScale = 0.04
        gsap.to(actor.model.state, {
          timeScale: 1,
          delay: 0.052 / speed,
          duration: 0.095 / speed,
          overwrite: true,
        })
      }
      for (const uid of targets) {
        const e = this.crew.get(uid)
        if (!e || e.box.destroyed || e.actor.dead) continue
        this.act(e, 'hit')
        gsap.fromTo(
          e.flash,
          { weight: 1 },
          {
            weight: 0,
            duration: 0.16 / speed,
            ease: 'sine.out',
            overwrite: true,
            onUpdate: () => {
              if (!e.box.destroyed) e.box.tint = fadeTint(0xffb9a1, e.flash.weight)
            },
          },
        )
        const old = e.box.x
        gsap.killTweensOf(e.box, 'x')
        gsap.fromTo(
          e.box,
          { x: old + (uid > 0 ? -1 : 1) * (big ? 33 : 14) },
          { x: e.actor.x, duration: 0.38 / speed, ease: 'power3.out' },
        )
      }
    })
  }
}
