// All effects are evaluated from a single action clock, including fast-forward.
// The background pass sits behind the rigs. Highlights and debris are in front.
import { palette, type Signal } from './timing'
import type { Actor } from './layout'
import { Resonance } from './resonance'
import { eventHorizon } from './illusions'
import { signature } from './signature'
import { incantation } from './cards'
import { resolveRitual } from './cards/ritual'
import { phraseFor, type Phrase } from './cards/score'
import { finish } from './finishes'
import { insertFor, interludePose, sortie } from './interlude'
import { Paint, angle, clamp, mix, noise, out, projectile, tau, torso, type Point } from './paint'
export class Sequence {
  private back: Paint
  private front: Paint
  private head: Point
  private source: Point
  private aims: Point[]
  private heroes: Actor[]
  private ground: Point
  private launched?: Point
  private started = 0
  private resonance: Resonance
  private card?: Phrase
  private realm: HTMLElement | null
  private frame = 0
  private active = true
  constructor(
    private signal: Signal,
    actors: Actor[],
    low: HTMLCanvasElement,
    high: HTMLCanvasElement,
    private stage: HTMLElement,
    private mount: (name?: string) => Point | undefined,
    private phase: () => number | undefined,
  ) {
    this.resonance = new Resonance(signal, actors)
    this.realm = signal.realm ? this.stage.querySelector('.otherworld') : null
    const { motif, fx, party, enemy } = signal
    this.card = phraseFor(signal)
    const [hue, light] = palette[motif]
    const base = this.card?.color ?? hue
    if (this.card) this.stage.dataset.phrase = this.card.token + '-' + this.card.form
    this.back = new Paint(low.getContext('2d')!, base, light)
    this.front = new Paint(high.getContext('2d')!, base, light)
    this.heroes = actors.filter((a) => a.uid > 0)
    const caster =
      actors.find((a) => a.uid === fx.actor) ||
      (enemy
        ? actors.find(
            (x) =>
              x.uid < 0 &&
              !x.dead &&
              (!fx.strikers ||
                fx.strikers.includes(x.uid) ||
                (!fx.strikers.length && fx.guards?.includes(x.uid))),
          )
        : this.heroes[0]) ||
      this.heroes[0]
    this.head = { x: caster.x, y: caster.y - caster.h * 0.81 }
    this.source = torso(caster)
    this.ground = { x: caster.x, y: caster.y }
    const hitIds = new Set(fx.events.map((e) => e.target))
    const targets = actors.filter((a) => a.uid < 0 && hitIds.has(a.uid))
    this.aims =
      enemy && fx.strikers?.length === 0
        ? actors.filter((a) => a.uid < 0 && !a.dead).map(torso)
        : party || enemy
          ? this.heroes.map(torso)
          : targets.map(torso)
    if (!this.aims.length) this.aims = [{ x: 1160, y: 405 }]
    this.stage.dataset.cue = motif
    this.started = performance.now()
    this.tick()
  }
  stop() {
    if (!this.active) return
    this.active = false
    cancelAnimationFrame(this.frame)
    for (const pen of [this.back, this.front]) pen.c.clearRect(0, 0, 1600, 900)
    this.stage.style.transform = ''
    this.stage.style.transformOrigin = ''
    delete this.stage.dataset.cue
    delete this.stage.dataset.phrase
  }
  private tick = () => {
    if (!this.active) return
    const t = ((performance.now() - this.started) / 1000) * this.signal.speed
    if (t >= this.signal.span) {
      this.stop()
      return
    }
    this.render(t)
    this.frame = requestAnimationFrame(this.tick)
  }
  private render(t: number) {
    const { motif: m, span, hit, big, over, party, enemy, accent, hero, giant, legend, fx } = this.signal
    const A = this.back,
      F = this.front,
      p = this.source,
      foot = this.ground
    const dt = t - hit,
      charge = clamp(t / hit),
      release = clamp(dt / (span - hit)),
      rise = out(t / (hit * 0.52))
    const fade = clamp(1 - release * 1.13),
      shine = dt < 0 ? 0 : Math.exp(-dt * (big ? 5.5 : 10))
    const aura = rise * fade,
      drive = rise * (1 - out(release))
    const strength = legend ? 1.63 : over ? 1.5 : big ? 1.3 : 1 + 0.18 * (accent - 1)
    const c = F.c
    for (const brush of [A, F]) {
      brush.c.clearRect(0, 0, 1600, 900)
      brush.c.globalCompositeOperation = 'lighter'
      brush.c.lineJoin = 'round'
    }
    const shake = (party ? 0.6 : big ? 11 : 3.8) * shine
    const focus = charge < 0.48 ? p.x : mix(p.x, this.aims[0].x, out((charge - 0.48) / 0.52))
    const zoom = 1 + (giant ? 0.055 : big ? 0.106 : 0.024) * drive
    this.stage.style.transformOrigin = focus + 'px 418px'
    this.stage.style.transform =
      'translate3d(' +
      Math.sin(115 * t) * shake +
      'px,' +
      Math.cos(87 * t) * shake * 0.71 +
      'px,0) scale(' +
      zoom +
      ')'
    // Colored ambient pass and an exposure ramp in place of a hard flash.
    A.c.globalCompositeOperation = 'source-over'
    if (this.realm) {
      const opacity = out((t - 0.13) / Math.min(0.67, hit * 0.43)) * clamp((1 - release) * 1.98)
      this.realm.style.opacity = String(opacity)
    }
    A.c.fillStyle = '#060d18'
    A.c.globalAlpha = aura * (this.realm ? 0.22 : big ? 0.82 : 0.24)
    A.c.fillRect(0, 0, 1600, 900)
    A.c.globalCompositeOperation = 'lighter'
    A.halo(p, (big ? 400 : 185) * strength, drive * (this.realm ? 0.37 : 0.6))
    A.halo(foot, 240 * strength, drive * 0.85, A.base, 0.24)
    if (!enemy) {
      if (!this.card) A.glyph(foot, (80 + 78 * rise) * strength, t * 0.85, aura, 6, 0.255)
      if (big || (accent === 3 && !this.card))
        A.glyph(
          p,
          (136 + 52 * rise) * strength,
          -t * 0.52,
          drive * (this.realm ? 0.58 : big ? 0.53 : 0.93),
          m === 'prism' ? 3 : 6,
        )
    }
    const fire = m === 'red' || m === 'fire',
      star = m === 'orbit' || m === 'prism',
      paper = m === 'ink' || m === 'quill'
    const lighting = m === 'volts' || m === 'eclipse'
    if (big || (accent === 3 && !this.card)) {
      const mid = { x: 930, y: 353 }
      A.halo(mid, 820, drive * (this.realm ? 0.1 : 0.32))
      for (let i = 0; i < 112; i++) {
        const theta = i * 2.4 + t * 0.13
        const rp = angle(mid, 950 * noise(i + hero) * (1 - 0.25 * drive), theta)
        A.star(rp, 0.9 + noise(i) * 4, t + i, aura * (0.25 + 0.42 * Math.sin(t * 6 + i) ** 2))
      }
      if (m === 'orbit' || (m === 'eclipse' && !this.realm)) {
        const center = { x: 1080, y: 310 }
        const r = 170 * rise * (1 + 0.34 * charge)
        A.halo(center, 2.3 * r, aura)
        eventHorizon(A, center, r, t, aura)
        A.ring(center, r, drive * 1.3, 4)
        A.ring(center, r + 11, drive * 0.72, 1)
        A.c.save()
        A.c.translate(center.x, center.y)
        A.c.rotate(-0.3)
        A.c.scale(1, 0.23)
        for (let i = 0; i < 36; i++)
          A.ring({ x: 0, y: 0 }, r * (1 + i / 17), aura * 0.55, 0.7 + (i % 3), t * (1 + i * 0.08) + i, 1.7)
        A.c.restore()
      }
      if (m === 'gold' || paper) {
        c.globalCompositeOperation = 'source-over'
        for (let i = 0; i < 45; i++) {
          const q = {
            x: 100 + noise(i + hero) * 1400 + Math.cos(t * 2 + i) * 90,
            y: ((noise(i * 9) * 910 + t * (200 + noise(i) * 260)) % 920) - 55,
          }
          if (paper) F.page(q, i + t * 0.6, 0.6 + noise(i) * 0.9, aura * 0.8)
          else {
            F.halo(q, 38, aura * 0.55)
            c.save()
            c.translate(q.x, q.y)
            c.rotate(i + t)
            c.scale(Math.abs(Math.cos(t * 6 + i)) * 0.9 + 0.12, 1)
            F.ring({ x: 0, y: 0 }, 6, aura, 12, t, tau, '#d5984c')
            F.ring({ x: 0, y: 0 }, 10, aura, 1.7)
            F.star({ x: 7, y: -7 }, 7, t, aura)
            c.restore()
          }
        }
        c.globalCompositeOperation = 'lighter'
      }
      if (!this.realm && (fire || lighting || m === 'harp' || m === 'hour')) {
        const pt = { x: 1070, y: 442 }
        A.glyph(pt, 310 * rise, t * 0.25, drive * 0.66, m === 'hour' ? 12 : 8)
        if (m === 'hour')
          for (let i = 0; i < 2; i++)
            A.line([pt, angle(pt, 230 - i * 68, t * (2 + 7 * i))], A.light, 5, drive)
      }
    }
    const insert = insertFor(this.signal)
    if (insert) {
      const pose = interludePose(insert, this.phase() ?? t / span, foot)
      if (pose && insert.kind === 'rider') {
        for (let j = -1; j <= 1; j++) {
          const strip = Array.from({ length: 33 }, (_, i) => {
            const a = sortie(pose.u + (i - 32) * 0.009, foot)
            return { x: a.x, y: a.y + j * (43 - i * 1.24) }
          })
          A.line(strip, j ? '#fa6748' : '#fff2c6', j ? 4 : 7, pose.alpha * 0.85)
        }
        A.halo(pose, 143, pose.alpha, '#ff6742', 0.48)
        A.star({ x: pose.x + 48, y: pose.y + 10 }, 36, -0.32, pose.alpha)
      }
    }
    if (big) signature(this.signal, A, F, p, this.aims, t)
    this.resonance.paint(A, F, t)
    if ((enemy && !this.resonance.strikers.length) || fx.clip === 'resonance') return
    // Windup particles converge on the cast, then follow a quadratic flight.
    const launch = clamp((t - this.signal.launch) / Math.max(0.001, hit - this.signal.launch))
    const head = this.mount('mounthead')
    if (head) this.head = { x: head.x, y: head.y + (giant ? 60 : 39) }
    const joint = this.launched || this.mount() || p
    if (launch > 0 && !this.launched) this.launched = joint
    if (this.card) {
      incantation(this.signal, this.card, A, F, p, joint, this.head, this.aims, t)
      return
    }
    if (!enemy && fx.actor && dt < 0) {
      const clear = clamp((Math.hypot(joint.x - this.head.x, joint.y - this.head.y) - 37) / 73)
      const light = clamp(charge * 1.85) * (1 - launch) * (0.28 + 0.72 * clear)
      F.halo(joint, 71 * strength, light * 0.75)
      F.star(joint, 16 * strength, t * 2.7, light)
    }
    for (let i = 0; i < (big ? 55 : 20); i++) {
      const f = (noise(i * 4.7) + t * 1.55) % 1
      const pos = angle(joint, (1 - f) * 153 * strength + 0.5, i * 2.4 - t)
      F.star(pos, (1 + 5 * f) * strength, i + t, drive * Math.sin(f * Math.PI))
    }
    if (m === 'harp' || m === 'quill') {
      for (let i = -2; i <= 2; i++) {
        const list = Array.from({ length: 42 }, (_, k) => ({
          x: p.x + (k / 41) * 1100 * charge,
          y: p.y + i * 9 + Math.sin(k * 0.26 - 5 * t) * 37,
        }))
        F.line(list, F.light, i ? 1.1 : 2.3, drive * 0.6)
        if (m === 'harp') for (let n = 1; n < 6; n++) F.star(list[n * 7], 6, t, drive)
      }
    }
    if (big && resolveRitual(this.signal, A, F, p, joint, this.aims, t)) return
    if (big && finish(this.signal, A, F, p, this.aims, t)) return
    for (const [index, q] of this.aims.entries()) {
      const size = strength * (this.aims.length > 2 ? 0.84 : 1)
      const r = (big ? 108 : 66) * size
      if (party || (enemy && m === 'shield')) {
        const base = { x: q.x, y: q.y + 103 }
        A.glyph(base, 111 * rise, t * 1.5, aura, 6, 0.3)
        F.halo(q, 160, aura * 0.36)
        if (m === 'shield' || m === 'mirror') F.shield(q, 140 * rise, aura * 0.93)
        else {
          for (let i = 0; i < 18; i++) {
            const f = (noise(i + index) + t * 0.92) % 1
            const pt = { x: q.x + (noise(i * 13 + index) - 0.5) * 185, y: base.y - f * 240 }
            const a = Math.sin(f * Math.PI) * aura
            F.line([pt, { x: pt.x, y: pt.y + 45 * f }], F.base, 1.25, a * 0.5)
            F.star(pt, 3 + 6 * noise(i), t + i, a)
          }
          F.halo(base, 120, shine * 0.75, F.base, 2.1)
        }
        continue
      }
      if (m === 'aim') {
        const radius = 40 + (1 - charge) * 75 + release * 38
        F.ring(q, radius, aura * 0.9, 1.5)
        F.ring(q, radius * 1.1, aura * 0.8)
        for (let i = 0; i < 4; i++)
          F.line(
            [angle(q, radius * 0.58, (i * tau) / 4 + t), angle(q, radius * 1.42, (i * tau) / 4 + t)],
            F.light,
            2,
            aura * 0.9,
          )
      }
      if (m === 'prism' || m === 'frost' || m === 'mirror') {
        A.glyph(q, 120 * rise, t * 0.93, aura * 0.85, 3)
        A.glyph(q, 110 * rise, -t * 0.95, aura * 0.6, 3)
      }
      const origin = enemy
        ? this.resonance.strikers[index % this.resonance.strikers.length]
        : (lighting && big) || (star && big)
          ? { x: q.x + (m === 'volts' ? -260 : 250), y: -95 }
          : joint
      if (launch > 0 && dt < 0.23) {
        const amount = fire || star || m === 'leaf' || m === 'toxin' ? 3 : 1
        for (let k = 0; k < amount; k++) {
          const arc = amount > 1 ? (k - 1) * 94 : -16
          const f = launch ** 1.4
          const tip = projectile(origin, q, f, arc)
          const tail = projectile(origin, q, Math.max(0, f - 0.13), arc)
          const visibility =
            clamp(0.96 - dt * 5) *
            (0.29 + 0.71 * clamp((Math.hypot(tip.x - this.head.x, tip.y - this.head.y) - 35) / 83))
          if (lighting && m === 'volts') F.bolt(origin, tip, t, visibility)
          else
            for (let j = 0; j < 18; j++) {
              const a = Math.max(0, f - (j + 1) * 0.036)
              const u = projectile(origin, q, a, arc),
                v = projectile(origin, q, Math.max(0, f - j * 0.036), arc)
              F.line([u, v], F.base, (14 - j * 0.7) * size, visibility * 0.26)
              F.line([u, v], F.light, (4 - j * 0.18) * size, visibility * (1 - j / 18))
            }
          F.halo(tip, 68 * size, visibility / (1 + (amount - 1) * 0.82 * (1 - clamp(launch * 2))))
          if (paper) {
            F.page(tip, t * 12, 0.89, visibility)
            F.line([tip, tail], F.light, 1.6, visibility)
          } else F.star(tip, 21 * size, t * 4, visibility / (1 + (amount - 1) * (1 - clamp(launch * 2))))
        }
      }
      if (dt < 0) continue
      const blast = out(dt / (big ? 0.88 : 0.49)),
        alpha = clamp((1 - release) * 1.32)
      A.halo(q, r * 2.7, alpha * 0.75)
      F.halo(q, r * 2.1, shine * 1.35)
      F.halo(q, r * 3.8, shine, F.light, 0.06)
      F.star(q, r * 1.3 * (1 - blast * 0.8), -0.22, shine)
      F.ring(q, r * (0.25 + 1.32 * blast), alpha * 0.72, 1 + (1 - blast) * 6)
      if (lighting || star || fire || m === 'gold' || m === 'harp') {
        const sky = { x: q.x + (m === 'volts' ? -210 : 12), y: 0 }
        const ground = { x: q.x, y: q.y + 88 }
        for (const [width, opacity] of [
          [124, 0.12],
          [56, 0.22],
          [17, 0.54],
          [5, 0.9],
        ])
          F.line([sky, ground], width >= 56 ? F.base : F.light, width * size * (1 - release), alpha * opacity)
        if (m === 'volts')
          for (let j = 0; j < 3; j++) F.bolt({ x: sky.x + j * 150, y: -50 }, ground, t + j, alpha)
        F.glyph(ground, r * 1.86, t, alpha, 6, 0.24)
      }
      if (m === 'toxin' || m === 'leaf' || m === 'bloom') {
        for (let i = 0; i < 17; i++) {
          const pt = { x: q.x + (noise(i) - 0.5) * r * 3 * blast, y: q.y + 62 - 180 * noise(i + 4) * blast }
          F.ring(pt, 4 + 13 * noise(i), alpha * 0.68, 1.2)
          F.halo(pt, 22, alpha * 0.48)
        }
      }
      if (fire || m === 'lance' || m === 'eclipse' || m === 'enemy' || paper) {
        for (let i = 0; i < (big ? 5 : 2); i++) {
          const a = -0.58 + (i % 2 ? 1.15 : 0) + i * 0.17
          const end = angle(q, r * 2.4 * blast, a),
            from = angle(q, r * 1.95, a + Math.PI)
          F.line([from, end], F.base, 14 * size * (1 - release), alpha * 0.35)
          F.line([from, end], F.light, 3 * size * (1 - release), alpha)
        }
      }
      for (let j = 0; j < (big ? 55 : 22); j++) {
        const a = j * 2.399 + index,
          l = r * (0.35 + noise(j * 3) * 1.92) * blast,
          pt = angle(q, l, a)
        pt.y += dt * dt * 130
        F.line(
          [pt, angle(pt, 3 + noise(j) * 32 * (1 - blast * 0.92), a)],
          j % 4 ? F.light : F.base,
          0.75 + 2 * noise(j),
          alpha,
        )
        if (j % 3 === 0) F.star(pt, noise(j) * 7 + 3, t * 3 + j, alpha)
      }
    }
  }
}
