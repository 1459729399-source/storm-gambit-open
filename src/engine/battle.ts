import { startingLife, shieldLimit, poisonLimit, insightLimit } from './limits'
import { prepareSpell, finishCard, onTurn, onHit, improvisation, negative } from './talents'
import { rearSkill, assistFactor, activeDomains, openingResist, resistRate } from './support'
import { spells, type Spell, secondaryPower } from '../data/spells'
import { core, fields } from '../data/rules'
import {
  heroes,
  front,
  rear,
  units,
  byUid,
  battleUnit,
  has,
  pick,
  shuffle,
  rand,
  tell,
  skillKey,
  affinityBonus,
  type Card,
  type Unit,
  type Battle,
  type Assist,
  type Game,
  type Enemy,
  type Volley,
} from './model'
import { atk, totalHp, tiers, getTraits, countItem, teamItem, settle, draft } from './town'
import { rulesFor, canEnterEye } from './difficulty'
import { encounter, intent, patterns, guardThreshold, openingGuard, attrition } from './encounter'
import { bossAt, bossStep, shiftBoss } from './campaign'
import { battleCoins, deposit } from './economy'

// The wait affects casting only. Cards, merges and rituals keep charging the silver key.
export const edictWait = (b: Battle) => Math.max(0, (b.nextEdict ?? 0) - b.turn)
export const canCommand = (b: Battle) => b.silver >= 100 && !edictWait(b)
export function ritualReady(b: Battle, uid: number, quick: boolean) {
  return b.meter[uid] >= 100 && (b.turnBuff['rituals' + uid] || 0) < (quick && b.turn > 1 ? 2 : 1)
}

export function startEye(s: Game) {
  if (!canEnterEye(s) || !front(s).length) return
  // Keep a full victory snapshot. Optional combat must not spend the player's
  // resources, perturb the endless-mode seed, or award a second chapter prize.
  s.eyeOrigin = structuredClone(s)
  s.phase = 'prep'
  delete s.discoveries
  delete s.reward
  delete s.b
  start(s)
}
export function start(s: Game) {
  if (s.phase !== 'prep') return
  if (s.discoveries?.length) return tell(s, '请先选择碰牌奖励')
  const f = front(s)
  if (!f.length) return tell(s, '先将一名神秘学家放入前线')
  if (draft(s)) return
  const max = totalHp(s)
  s.phase = 'fight'
  s.b = {
    deployment: Object.fromEntries(f.concat(rear(s)).map((u) => [u.uid, structuredClone(u)])),
    turn: 0,
    max,
    hp: max,
    shield: 0,
    resist: 15,
    deaths: 0,
    ap: 0,
    silver: s.eyeOrigin?.b?.silver ?? s.silver ?? 0,
    meter: {},
    enemies: encounter(s.wave, s.difficulty ?? 0, s.progression === 'classic', !!s.eyeOrigin),
    target: 0,
    hand: [],
    deck: [],
    discard: [],
    log: [],
    stats: { initialLife: max, foeAttacks: 0, foeGuards: 0 },
    turnBuff: {},
    damage: {},
    domains: {},
    fx: { actor: 0, clip: 'born', name: '', events: [] },
  }
  const c = new Combat(s)
  c.open()
  const score = bossAt(s.wave)
  if (score) c.log(score.rule, score.clue)
}
export const cardName = (s: Game, c: Card) =>
  c.slot < 0
    ? ['暴雨杂讯', '薪火结晶', '续写章回', '黄金术具', '策应支援', '终章改写', '剧毒咒钉', '热情之诗'][
        -1 - c.slot
      ]
    : heroes[battleUnit(s, c.uid)!.id].skills[c.slot].name
export const cardInfo = (s: Game, c: Card) =>
  c.slot < 0
    ? [
        '打出清除，回合末留在手中扣除 15 生命。',
        '回复 12% 生命，激情 +20%。每战前 4 张各使伤害 +15%。',
        '复制手中最高阶的神秘术并升一阶。',
        '单体 240% 创伤，获得 1 金币。金衡每战最多产出 5 金。',
        '获得团队护盾，回复 1 算力。',
        '免费施放主攻手的超限仪式，每回合获得 1 张。',
        '引爆全体敌人的中毒层数，造成一次本源创伤。',
        '回升全队激情并将一张神秘术升阶。',
      ][-1 - c.slot]
    : heroes[battleUnit(s, c.uid)!.id].skills[c.slot].text
export const cost = (s: Game, c: Card) => {
  if (c.slot < 0) return c.slot === -1 ? 1 : 0
  if (s.b!.stats.rewritten && s.b!.turn === 1) return 0
  const b = s.b!,
    u = battleUnit(s, c.uid)!
  if (
    b.turnBuff.discount ||
    b.turnBuff.free ||
    (has(s, 30) && [0, 3].includes(b.turnBuff.played)) ||
    (u.stars === 3 && c.slot === 0 && !b.turnBuff['insight' + u.uid])
  )
    return 0
  return Math.max(0, heroes[u.id].skills[c.slot].cost - c.off)
}
// A spell is identified by its visible character and skill. Individual copies
// keep their own equipment, gauges and draw piles when the spell is recycled.
export function canMerge(s: Game, x: Card, y: Card) {
  return (
    x.slot >= 0 &&
    x.slot === y.slot &&
    x.rank === y.rank &&
    x.rank < 3 &&
    battleUnit(s, x.uid)!.id === battleUnit(s, y.uid)!.id
  )
}
const originalOwners = (card: Card) => card.owners ?? card.base.map(() => card.uid)
export const moveCost = (s: Game) =>
  has(s, 11) || (has(s, 8) && !s.b!.turnBuff.moves) || tiers(s).升阶 >= 6 || s.b!.turnBuff.slide ? 0 : 1
export const singularity = (s: Game, turn: number) => (has(s, 24) ? (turn === 1 ? 1 : 2) : 0)
export const meterMax = (s: Game, u: Unit) =>
  u.stars >= 2 || has(s, 12) || tiers(s).仪式 >= 4 || countItem(u, 'CD') ? 200 : 100
// Only spells that affect a specific opponent need a manual target.
export function ritualNeedsTarget(u: Unit) {
  const p = spells[u.id][2]
  return !p.all && !!(p.power || p.stun || p.follow || p.poison || p.frail || p.weak || p.expose)
}
const add = (o: Record<string, number>, k: string, n = 1) => (o[k] = (o[k] || 0) + n)
const limit = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const rankScale = (r: number) => [0, 1, 1.6, 2.5][r]
export function playRank(s: Game, c: Card) {
  const { upgrade, played } = s.b!.turnBuff
  return upgrade || (has(s, 30) && [0, 3].includes(played)) ? 3 : c.rank
}
export const spellScale = (s: Game, slot: number, rank: number, over: boolean) =>
  slot === 2 ? (over ? 2 * (has(s, 12) ? 1.3 : 1) : 1) : rankScale(rank)
export const attackAffinity = (id: number, e: Enemy) =>
  id === 3086 ? 1.3 : affinityBonus(heroes[id].affinity, e.affinity)
const secondary: Record<string, Volley['kind']> = {
  涌动电场: 'spark',
  连锁电击: 'spark',
  并联放电: 'spark',
  渡口引灯: 'starlight',
  中毒: 'spore',
  毒爆: 'spore',
  剧毒咒钉: 'spore',
  提前引爆: 'spore',
  追击: 'pursuit',
  反伤: 'pursuit',
  光谱反击: 'pursuit',
  共情: 'ember',
  燃烧: 'burn',
  即兴咒语: 'starlight',
  星陨: 'starlight',
  灵光: 'starlight',
  群星坍缩: 'starlight',
}
const noFX = () => ({ actor: 0, clip: '', name: '', events: [] })
export class Combat {
  b: Battle
  t: Record<string, number>
  f: Unit[]
  back: Unit[]
  lead: Unit
  amp: number
  private supportingShot = false
  constructor(public s: Game) {
    this.b = s.b!
    this.t = tiers(s)
    this.f = front(s)
    this.back = rear(s)
    this.lead = [...this.f].sort((a, b) => atk(s, b) - atk(s, a))[0]
    this.amp = assistFactor(this.t)
  }
  get legends() {
    return units(this.s).filter((u) => u.stars === 3 && heroes[u.id].cost === 5)
  }
  get alive() {
    return this.b.enemies.filter((e) => e.hp > 0)
  }
  get target() {
    return this.b.enemies[this.b.target]?.hp > 0 ? this.b.enemies[this.b.target] : this.alive[0]
  }
  support(id: number) {
    return this.back.some((u) => u.id === id) ? this.amp : 0
  }
  // A passive can affect many targets in one action. Announce it once, retain all actual amounts.
  assist(id: number, text: string, gains: Partial<Pick<Assist, 'healing' | 'shield' | 'prevented'>> = {}) {
    const u = this.back.find((v) => v.id === id)
    if (!u) return
    const b = this.b
    const ledger = (b.assists ??= {})
    const note = (ledger[u.uid] ??= { turn: 0, text: '', healing: 0, shield: 0, prevented: 0 })
    note.turn = Math.max(1, b.turn)
    note.text = text
    note.healing += gains.healing ?? 0
    note.shield += gains.shield ?? 0
    note.prevented += gains.prevented ?? 0
    const list = (b.fx.assists ??= [])
    if (!list.includes(u.uid)) {
      list.push(u.uid)
      this.log('幕后 · ' + heroes[id].name + ' · ' + rearSkill(id).name, text)
    }
  }
  log(text: string, detail?: string) {
    const b = this.b
    b.log.unshift(detail ? { turn: b.turn, text, detail } : { turn: b.turn, text })
    if (b.log.length > 160) b.log.length = 160
  }
  pop(target: number, value: string, color = '#fff1c4') {
    this.b.fx.events.push({ target, value, color })
  }
  key(n: number) {
    this.b.silver = Math.min(100, Math.round(this.b.silver + n * (has(this.s, 7) ? 1.4 : 1)))
  }
  energy(u: Unit, n: number) {
    const b = this.b
    b.meter[u.uid] = limit(
      Math.round((b.meter[u.uid] || 0) + n * (this.t.仪式 >= 6 ? 1.35 : this.t.仪式 ? 1.15 : 1)),
      0,
      meterMax(this.s, u),
    )
  }
  allEnergy(n: number) {
    for (const u of this.f) this.energy(u, n)
  }
  heal(n: number) {
    const b = this.b
    const value = Math.round(n)
    const amount = Math.min(b.max - b.hp, value)
    b.hp += amount
    if (this.t.薪火君主 && value > amount) {
      const gained = b.stats.overheal || 0
      const room = Math.max(0, Math.round(startingLife(b) * 0.25) - gained)
      const extra = Math.min(room, value - amount)
      b.max += extra
      b.shield += Math.min(extra, this.shieldRoom())
      add(b.stats, 'overheal', extra)
    }
    if (amount) {
      this.pop(0, '+' + amount, '#a7efbd')
      this.field('薪血', (amount / b.max) * 140)
    }
    return amount
  }
  shieldValue(n: number, supported = true) {
    return Math.round(
      n *
        (1 +
          (({ 2: 0.2, 4: 0.45, 6: 0.8 } as Record<number, number>)[this.t.守护] || 0) +
          (supported ? 0.2 * this.support(3052) : 0)),
    )
  }
  shieldRoom() {
    return Math.max(0, shieldLimit(this.b, this.t.守护) - this.b.shield)
  }
  protect(n: number) {
    const amount = Math.min(this.shieldRoom(), this.shieldValue(n))
    if (amount) {
      this.b.shield += amount
      this.pop(0, '+' + amount, '#a6deef')
      if (this.support(3052)) {
        const shield = Math.max(0, amount - this.shieldValue(n, false))
        this.assist(3052, '额外护盾 +' + shield, { shield })
        this.field('额外行动', this.third('额外行动') * this.amp)
      }
    }
    return amount
  }
  burn(ratio: number) {
    const b = this.b,
      n = Math.min(b.hp - 1, Math.round(b.hp * ratio))
    if (n <= 0) return
    b.hp -= n
    this.field('薪血', (n / b.max) * 220)
    if (this.support(3030)) {
      const shield = this.protect(b.max * 0.04 * this.amp)
      this.assist(3030, '烧血护盾 +' + shield, { shield })
    }
  }
  card(uid: number, slot: number, rank = 1): Card {
    return { uid, slot, rank, cid: this.s.next++, base: slot >= 0 ? [rank] : [], off: 0 }
  }
  token(slot: number) {
    if (this.b.hand.length < 8) this.b.hand.push(this.card(this.lead.uid, slot))
    else this.b.deck.unshift(this.card(this.lead.uid, slot))
  }
  recycle(c: Card) {
    c.base.forEach((rank, i) => this.b.discard.push(this.card(c.owners?.[i] ?? c.uid, c.slot, rank)))
  }
  draw(n: number) {
    const b = this.b
    while (n-- > 0 && b.hand.length < 8) {
      if (!b.deck.length) b.deck = shuffle(this.s, b.discard.splice(0))
      if (!b.deck.length) break
      const c = b.deck.shift()!
      b.hand.push(c)
      if (c.uid && rand(this.s) < countItem(byUid(this.s, c.uid)!, 'D') * 0.2) this.key(1)
    }
  }
  promote(n: number, random = false) {
    let cards = shuffle(
      this.s,
      this.b.hand.filter((c) => c.rank < 3 && c.slot >= 0),
    )
    if (!random) cards = cards.sort((a, b) => a.rank - b.rank)
    for (const c of cards.slice(0, n)) {
      c.rank++
      this.promoted(c)
    }
  }
  promoted(c: Card) {
    const list = (this.b.fx.promoted ??= [])
    if (!list.includes(c.cid)) list.push(c.cid)
  }
  merge() {
    const { s, b, t } = this
    for (let i = 0; i < b.hand.length - 1;) {
      const x = b.hand[i],
        y = b.hand[i + 1]
      if (canMerge(s, x, y)) {
        const u = byUid(s, x.uid)!
        const merged = (b.fx.combined ??= {})
        merged[y.cid] = x.cid
        x.rank++
        this.promoted(x)
        if (x.uid !== y.uid || x.owners || y.owners) x.owners = originalOwners(x).concat(originalOwners(y))
        x.base.push(...y.base)
        x.off = Math.max(x.off, y.off)
        b.hand.splice(i + 1, 1)
        this.key(15)
        this.energy(u, 20)
        this.log('合卡 · ' + cardName(s, x) + ' 升至 ' + x.rank + ' 阶')
        add(b.stats, 'merged')
        if (t.升阶 >= 4 && (b.turnBuff.refund || 0) < (t.升阶 >= 6 ? 3 : 1)) {
          b.ap++
          add(b.turnBuff, 'refund')
        }
        if (this.support(3114) && !b.turnBuff.margin) {
          b.turnBuff.margin = 1
          b.ap++
          this.assist(3114, '首次合卡 · 算力 +1')
        }
        if (has(s, 11) && b.stats.merged <= 8) add(b.stats, 'power', 0.08)
        if (has(s, 16) && u.id === 3023) for (const c of b.hand) if (c !== x) c.off++
        if (t.额外行动 >= 4) this.chase()
        const sniper = this.back.find((v) => v.id === 3097)
        if (sniper && this.alive.length) {
          const target = this.alive.sort((a, b) => b.hp - a.hp)[0]
          this.assist(3097, '合卡追击 · ' + target.name)
          this.hit(sniper, target, 0.85 * this.amp, '追击')
        }
        i = Math.max(0, i - 1)
      } else i++
    }
  }
  open() {
    const { s, b, t } = this
    if (s.wave > 25) b.waiting = this.legends.map((u) => u.uid)
    for (const u of this.legends) {
      if (u.id === 3086 && t.机械升华) s.flags.lucy = 6
      if (u.id === 3120) b.stats.immortal = 1
      if (u.id === 3128) b.stats.execute = 0.35
      if (u.id === 3114) b.stats.rewritten = 1
      if (u.id === 3156 && !s.flags.empire && !s.eyeOrigin) {
        s.flags.empire = 1
        battleCoins(s, 'empire', 15)
        s.bag.push('+AA')
        this.log('黄金帝国 · 首次登场', '获得 15 金币与光明追猎勋章，每局一次')
      }
    }
    const gear = (g: string) => teamItem(s, g)
    b.resist = openingResist(s, t)
    if (this.support(3037))
      this.assist(3037, '初始死抗 +' + Math.round(15 * this.amp) + '% · 开场 ' + b.resist + '%')
    const glass = b.max * 0.12 * this.support(3031)
    const startShield =
      gear('F') * 120 +
      gear('AF') * 240 +
      (gear('BF') + gear('DF')) * 320 +
      gear('CF') * 360 +
      gear('EF') * 300 +
      gear('FG') * 400
    const applied = this.protect(startShield + glass)
    if (glass) {
      const shield = Math.max(0, applied - this.shieldValue(startShield))
      this.assist(3031, '开场护盾 +' + shield, { shield })
    }
    const active = activeDomains(t)
    for (const name of active) b.domains[name] = 0
    for (const u of this.f) {
      const g = (k: string) => countItem(u, k)
      // Equipment grants a fixed starting amount, separate from in-combat gains.
      const starting = Math.min(
        meterMax(s, u),
        g('C') * 15 +
          g('CC') * 60 +
          (g('AC') + g('CF') + g('CG')) * 30 +
          g('CE') * 35 +
          (u.stars === 3 ? 10 : 0),
      )
      b.meter[u.uid] = Math.min(60, starting)
      if (starting > 60) b.stats['reserve' + u.uid] = starting - 60
      for (const slot of [0, 1]) {
        if (s.seals.includes(skillKey(u, slot))) continue
        const rank = u.stars === 3 ? (heroes[u.id].cost === 5 ? 3 : 2) : u.stars === 2 && slot === 0 ? 2 : 1
        for (let copy = 0; copy < 4; copy++) b.deck.push(this.card(u.uid, slot, rank))
      }
    }
    if (!b.deck.length) b.deck.push(this.card(this.lead.uid, 0))
    shuffle(s, b.deck)
    for (const e of this.alive) {
      if (t.缄默) e.weak = 3
      if (t.缄默 >= 4) e.frail = 3
      if (t.缄默 >= 6) e.expose = 3
    }
    if (t.电能 >= 8) b.stats.volt = 3
    this.log('战斗开始 · ' + b.deck.length + ' 张基础神秘术')
    this.nextTurn()
    this.check()
  }
  awaken() {
    const { b, s } = this
    if (s.phase !== 'fight' || !b.arrivals?.length) return
    const u = byUid(s, b.arrivals.shift()!)
    if (!u) return
    b.fx = { actor: u.uid, clip: 'unique', name: '超限狂想', rank: 3, events: [] }
    this.log(heroes[u.id].name + ' · 三星洞悉')
    this.cast(u, 2, 1, true)
    this.check()
  }
  nextTurn() {
    const { s, b, t } = this
    const previous = b.turnBuff
    b.turn++
    if (b.turn === 2)
      for (const u of this.f) {
        const reserve = b.stats['reserve' + u.uid]
        if (reserve) {
          b.meter[u.uid] = Math.min(meterMax(s, u), b.meter[u.uid] + reserve)
          this.log(heroes[u.id].name + ' · 余下初始激情 +' + reserve + '%')
        }
      }
    // Old endless saves have no queue. Do not replay any of their opening casts.
    b.arrivals = b.waiting ? b.waiting.splice(0, 1) : b.turn === 1 ? this.legends.map((u) => u.uid) : []
    b.ap =
      3 +
      singularity(s, b.turn) +
      (b.turn <= 2 ? Math.round(this.support(3113)) : 0) +
      Number(b.stats.volt >= 3) +
      Number(!!previous.empty) +
      (previous.next || 0)
    b.turnBuff = { played: 0, moves: 0, guard: 0 }
    if (b.turn <= 2 && this.support(3113)) this.assist(3113, '算力 +' + Math.round(this.amp))
    if (this.support(3146)) {
      const low = this.f.reduce((a, d) => (b.meter[d.uid] < b.meter[a.uid] ? d : a))
      const before = b.meter[low.uid]
      this.energy(low, 20 * this.amp)
      const gained = b.meter[low.uid] - before
      if (gained > 0) this.assist(3146, heroes[low.id].name + ' · 激情 +' + gained + '%')
    }
    if (b.turn > 1 && b.stats.regen > 0) {
      this.heal(b.max * 0.08)
      b.stats.regen--
    }
    if (b.turn > 1 && previous.spare && this.support(3063)) {
      b.turnBuff.buff = 0.25 * this.amp
      this.assist(3063, '保留算力 · 本回合增伤 ' + Math.round(25 * this.amp) + '%')
    }
    if (this.support(3028) && '启示' in b.domains) {
      this.field('启示', 3 * this.amp)
      this.assist(3028, '启示 +' + Math.round(3 * this.amp))
    }
    if (this.support(3018)) {
      const targets = shuffle(s, this.alive).slice(0, 2)
      for (const e of targets) this.poison(e, 1)
      if (targets.length) this.assist(3018, '使 ' + targets.length + ' 名敌人中毒')
    }
    if (this.support(3083)) {
      b.turnBuff.vintage = 0.12 * this.amp
      this.assist(3083, heroes[this.lead.id].name + ' · 增伤 ' + Math.round(12 * this.amp) + '%')
    }
    if (teamItem(s, 'GG')) {
      this.burn(0.05)
      add(b.turnBuff, 'buff', 0.2)
    }
    if (t.电能 >= 8) for (let i = 0; i < 3; i++) this.lightning()
    if (t.启示 >= 6) this.field('启示', 12)
    if (b.stats.rewritten) this.token(-6)
    else if (t.作者之笔) this.token(-3)
    if (t.幕后策应 >= 6) this.token(-5)
    for (const u of this.f)
      if (countItem(u, 'BC') && b.hand.length < 8) {
        const idx = b.deck.findIndex((c) => c.uid === u.uid)
        if (idx >= 0) b.hand.push(...b.deck.splice(idx, 1))
      }
    this.draw(5 + singularity(s, b.turn) + 2 * Number(!!previous.empty))
    if (t.升阶) this.promote(t.升阶 >= 6 ? 4 : t.升阶 >= 4 ? 2 : 1)
    if (this.support(3087) && b.hand[0]) {
      const card = b.hand[0]
      b.turnBuff['focus' + card.uid] = 0.3 * this.amp
      this.assist(
        3087,
        cardName(s, card) + (card.rank < 3 && card.slot >= 0 ? ' · 升 1 阶' : '') + ' · 暴伤提升',
      )
      if (card.rank < 3 && card.slot >= 0) {
        card.rank++
        this.promoted(card)
      }
    }
    onTurn(this)
    this.merge()
    this.log('第 ' + b.turn + ' 回合 · 算力 ' + b.ap)
  }
  third(name: string) {
    return (this.b.domains[name] || 0) % 100 === 66 ? 34 : 33
  }
  field(name: string, n: number) {
    const { b, t, s } = this
    if (!(name in b.domains) || n <= 0) return
    if (name === '电能' && n > 0 && this.support(3107))
      this.assist(3107, '电场充能加成 +' + Math.round(30 * this.amp) + '%')
    if (name === '电能') n *= 1 + (t.电能 >= 4 ? 0.4 : 0) + 0.3 * this.support(3107)
    if (name === '薪血' && t.薪血 >= 4) n *= 2
    if (name === '启示') {
      const added = Math.max(0, Math.min(insightLimit - b.domains[name], Math.round(n)))
      add(b.stats, 'insight', added)
      b.domains[name] = Math.min(insightLimit, b.domains[name] + added)
      return
    }
    b.domains[name] = Math.min(200, b.domains[name] + Math.round(n))
    if (b.domains[name] < 100) return
    b.domains[name] -= 100
    if (has(s, 22))
      for (const other in b.domains)
        if (other !== name) {
          if (other === '启示') this.field(other, insightLimit / 2)
          else b.domains[other] = Math.min(100, b.domains[other] + 50)
        }
    const resonances = (b.fx.fields ??= [])
    if (!resonances.includes(name)) resonances.push(name)
    this.log('界域共振 · ' + fields[core.indexOf(name)])
    if (name === '电能') {
      b.stats.volt = Math.min(t.电能 >= 6 ? 3 : 2, (b.stats.volt || 0) + 1)
      this.lightning()
    } else if (name === '薪血') {
      if (t.薪血 >= 4) this.token(-2)
      this.spores()
    } else if (name === '中毒' && t.中毒 >= 4) {
      const p = Math.max(0, ...this.alive.map((e) => e.poison))
      // Never feed poison back to its source, even in a single-target encounter.
      for (const e of this.alive) {
        const extra = Math.min(4, Math.floor(p / 2), p - e.poison, poisonLimit - e.poison)
        if (extra > 0) this.addPoison(e, extra)
      }
    } else if (name === '额外行动') this.chase()
    else if (name === '仪式' && t.仪式 >= 4) b.turnBuff.encore = 1
  }
  lightning() {
    for (const e of this.alive) this.raw(this.lead, e, atk(this.s, this.lead) * 1.2, '涌动电场')
    this.spores()
  }
  spores() {
    if (this.b.turnBuff.spores || !this.support(3074)) return
    this.b.turnBuff.spores = 1
    const healing = this.heal(this.b.max * 0.1 * this.amp)
    const shield = this.protect(this.b.max * 0.1 * this.amp)
    this.assist(3074, '治疗 +' + healing + ' · 护盾 +' + shield, { healing, shield })
  }
  addPoison(e: Enemy, n: number) {
    const stacks = Math.min(n, poisonLimit - e.poison)
    if (stacks <= 0) return
    e.poison += stacks
    this.pop(-1 - this.b.enemies.indexOf(e), '毒 +' + stacks, '#b3e882')
  }
  poison(e: Enemy, n: number) {
    if (e.hp <= 0 || n <= 0) return
    this.addPoison(e, Math.ceil(n) + (this.t.中毒 ? 1 : 0))
    this.field('中毒', n * 5)
  }
  toxin(e: Enemy) {
    if (e.hp > 0 && e.poison >= 10 && this.support(3104) && !this.b.stats.ancient)
      this.assist(3104, '古巫剧毒 · 毒伤 +35%')
    return Math.round(
      Math.min(e.poison, poisonLimit) *
        atk(this.s, this.lead) *
        0.24 *
        (1 +
          (this.t.中毒 ? 0.3 : 0) +
          ((this.support(3104) && e.poison >= 10) || this.b.stats.ancient ? 0.35 : 0) +
          (this.b.stats.virulent ? 0.35 : 0)) *
        ((this.t.中毒 >= 4 || this.b.stats.lake) && rand(this.s) < 0.25 ? 1.5 : 1),
    )
  }
  raw(u: Unit, e: Enemy | undefined, n: number, label: string, detail = '', crit = false, ignore = false) {
    if (!e || e.hp <= 0 || n <= 0) return 0
    const { s, b, t } = this
    const bonus = attrition(b.turn)
    let damage = Math.max(1, Math.round(n * (1 + bonus / 100)))
    const blocked = ignore ? 0 : Math.min(e.shield, damage)
    e.shield -= blocked
    damage -= blocked
    const before = e.hp
    const guard = openingGuard(s.wave, b.turn, ignore)
    const unguarded = Math.max(0, before - e.max * guardThreshold(s.wave))
    // A strike crossing the threshold only loses damage on the protected part.
    const prevented =
      guard && damage > unguarded ? Math.min(damage - 1, Math.round((damage - unguarded) * guard)) : 0
    damage -= prevented
    const effective = Math.min(damage, e.hp)
    e.hp -= effective
    const index = b.enemies.indexOf(e)
    const kind = secondary[label]
    if (kind) {
      // Compact the source, destination and repeat count of each follow-up.
      const list = (b.fx.volleys ??= [])
      const to = -1 - index
      const burst = list.find((v) => v.from === u.uid && v.to === to && v.kind === kind)
      if (burst) burst.count++
      else list.push({ from: u.uid, to, kind, count: 1 })
    }
    add(b.damage, String(u.uid), effective)
    this.pop(
      -1 - index,
      (crit ? '✦ ' : '') + (effective || '格挡'),
      crit ? '#ffcc66' : ignore ? '#cbefea' : '#fff2da',
    )
    this.log(
      heroes[u.id].name + ' · ' + label + ' → ' + e.name + '  ' + effective,
      (detail || '本源创伤 ' + Math.round(n)) +
        (bonus ? ' · 持久战增伤 ' + bonus + '%' : '') +
        (blocked ? ' · 护盾抵消 ' + blocked : '') +
        (prevented ? ' · 首回合减伤 ' + prevented : ''),
    )
    const line = t.冥河摆渡 && units(s).find((v) => v.id === 3128)
    if (
      line &&
      e.hp > 0 &&
      e.hp / e.max <= Math.max([0, 0.1, 0.14, 0.28][line.stars], b.stats.execute || 0)
    ) {
      this.log('冥河摆渡 · 处决 ' + e.name)
      add(b.damage, String(line.uid), e.hp)
      e.hp = 0
      if (!b.turnBuff.ferry) {
        b.turnBuff.ferry = 1
        this.allEnergy(20)
        this.field('电能', 50)
      }
    }
    if (!e.hp) {
      if (this.support(3156) && !b.stats.jackpot) {
        b.stats.jackpot = 1
        const coins = battleCoins(s, 'treasury', 2)
        const silver = b.silver
        this.key(20)
        this.assist(3156, '金币 +' + coins + ' · 银钥 +' + (b.silver - silver))
      }
      add(b.stats, 'kill' + u.uid)
      if (u.id === 3026) battleCoins(s, 'hunt')
      else if (this.support(3026) && rand(s) < 0.25 && battleCoins(s, 'hunt')) {
        this.assist(3026, '猎获 · 金币 +1')
      }
      if (u.id === 3006) this.energy(u, 50)
    } else if (e.cycle === undefined && s.wave % 5 === 0 && index === 0 && e.hp < e.max * 0.5 && !e.phase) {
      e.phase = 1
      e.intent = 2
      e.shield += Math.ceil(e.max * 0.09)
      this.log(e.name + ' · 第二阶段，蓄力重击')
    }
    if (t.享乐宝库 && (b.stats.giltDrops || 0) < 2) {
      const total = b.enemies.reduce((sum, v) => sum + v.max, 0)
      const dealt = add(b.stats, 'gilt', effective)
      while ((b.stats.giltDrops || 0) < 2 && 3 * dealt >= total * ((b.stats.giltDrops || 0) + 1)) {
        add(b.stats, 'giltDrops')
        this.token(-4)
        battleCoins(s, 'treasury')
      }
    }
    const archer = this.back.find((x) => x.id === 3006)
    if (archer && before >= e.max * 0.5 && e.hp > 0 && e.hp < e.max * 0.5) {
      this.assist(3006, '半血截击 · ' + e.name)
      this.hit(archer, e, 1.1 * this.amp, '追击')
    }
    return effective
  }
  hit(u: Unit, e: Enemy | undefined, scale: number, kind = '术法', critRate = 0) {
    if (!e || e.hp <= 0) return 0
    const { b, s, t } = this,
      h = heroes[u.id],
      g = (k: string) => countItem(u, k)
    const attacks = atk(s, u) * (1 + (b.stats['chase' + u.uid] || 0) * 0.06 * g('AD'))
    const electric = h.traits.includes('电能') && !s.bans?.includes('电能')
    const sup = attackAffinity(u.id, e)
    const def = e.def * (e.expose ? 0.65 : 1) * (h.damage === '现实' ? 1 - 0.15 * this.support(3020) : 1)
    // Percentage mitigation keeps low-cost crews relevant in the last chapter.
    const base = (attacks * 100) / (100 + def)
    const missing = 1 - b.hp / b.max
    const first = b.turnBuff.played === 1 && b.fx.spent !== undefined && b.fx.actor === u.uid
    if (first && this.support(3023)) this.assist(3023, '首牌增伤 ' + Math.round(12 * this.amp) + '%')
    if (this.support(3020) && h.damage === '现实' && e.def)
      this.assist(3020, '现实防御 −' + Math.round(15 * this.amp) + '%')
    if (negative(e) && electric && this.support(3143))
      this.assist(3143, '电能增伤 ' + Math.round(18 * this.amp) + '%')
    if (negative(e) && kind === '仪式' && this.support(3084))
      this.assist(3084, '仪式增伤 ' + Math.round(25 * this.amp) + '%')
    const enhance =
      1 +
      (e.mark ? 0.25 : e.frail ? 0.2 : 0) +
      (b.stats.rusalka && h.damage === '精神' ? 0.25 : 0) +
      (electric ? b.turnBuff.conductive || 0 : 0) +
      (b.turnBuff.buff || 0) +
      (b.stats.power || 0) +
      (t.薪血 ? Math.floor(10 * missing) * 0.06 : 0) +
      (t.缄默 ? negative(e) * (t.缄默 >= 6 ? 0.28 : t.缄默 >= 4 ? 0.16 : 0.08) : 0) +
      (t.中毒 >= 6 ? Math.min(20, e.poison) * 0.03 : 0) +
      (negative(e) >= 2 ? 0.35 * g('BC') : 0) +
      (first ? 0.12 * this.support(3023) : 0) +
      0.1 * (b.stats.volt || 0) +
      (u.uid === this.lead.uid ? b.turnBuff.vintage || 0 : 0) +
      (negative(e) && electric ? 0.18 * this.support(3143) : 0)
    const spell =
      g('B') * 0.18 +
      g('AB') * 0.28 +
      g('BB') * 0.55 +
      g('BD') * 0.3 +
      g('BE') * 0.35 +
      (g('BF') + g('BG')) * 0.25
    const follow = g('D') * 0.15 + g('BD') * 0.4 + g('DD') * 0.35 + g('DE') * 0.45 + (g('DF') + g('DG')) * 0.5
    const ult =
      (b.turnBuff.ritual || 0) +
      (b.stats.boneZone ? 0.4 : 0) +
      (t.仪式 >= 6 ? 0.55 : t.仪式 ? 0.2 : 0) +
      (negative(e) ? 0.25 * this.support(3084) : 0)
    const skill =
      1 +
      (kind === '追击'
        ? follow +
          (t.额外行动 >= 6 ? 0.5 : t.额外行动 >= 4 ? 0.35 : t.额外行动 ? 0.2 : 0) +
          (b.stats.follow || 0)
        : spell +
          (kind === '仪式'
            ? ult + (b.stats.ritual || 0) + g('AA') * 0.25 * (b.stats['kill' + u.uid] || 0)
            : 0))
    const rate =
      0.1 +
      critRate +
      (b.turnBuff.precision || 0) +
      (b.turnBuff['rate' + u.uid] || 0) +
      (b.stats.rusalka ? 0.18 : 0) +
      g('E') * 0.2 +
      (g('AE') + g('DE')) * 0.35 +
      g('BE') * 0.25 +
      (g('CE') + g('EF')) * 0.3 +
      g('EE') * 0.6
    const crit = rand(s) < rate || !!(g('EG') && b.turnBuff.resisted)
    if (crit && missing >= 0.15 && this.support(3088))
      this.assist(3088, '暴伤 +' + Math.round(10 * this.amp * Math.floor(missing / 0.15)) + '%')
    if (crit && e.poison && this.support(3056))
      this.assist(3056, '中毒暴伤 +' + Math.round(4 * Math.min(12, e.poison) * this.amp) + '%')
    const critMult = crit
      ? 1.5 +
        (b.turnBuff.crit || 0) +
        (b.stats.rusalka ? 0.3 : 0) +
        0.1 * this.support(3088) * Math.floor(missing / 0.15) +
        0.04 * Math.min(12, e.poison) * this.support(3056) +
        (b.turnBuff['focus' + u.uid] || 0) +
        0.35 * g('AE') +
        0.25 * g('EE') +
        (g('AE') ? Math.max(0, rate - 1) : 0) +
        0.06 * (b.stats['chase' + u.uid] || 0) * g('AD') +
        (b.turnBuff.resisted ? 1.2 * g('EG') : 0) +
        (b.stats.crit || 0)
      : 1
    if (crit && has(s, 17) && u.id === 3006 && add(b.stats, 'sparrow') <= 8) add(b.stats, 'crit', 0.08)
    const damage =
      base * enhance * skill * critMult * sup * scale * (kind === '追击' && b.turnBuff.doubleFollow ? 2 : 1)
    const dealt = this.raw(
      u,
      e,
      damage,
      kind,
      '攻击 ' +
        Math.round(attacks) +
        ' × 100 ÷ (100 + 防御 ' +
        Math.round(def) +
        ') · 增伤 ×' +
        enhance.toFixed(2) +
        ' · 威力 ×' +
        skill.toFixed(2) +
        ' · 暴击 ×' +
        critMult.toFixed(2) +
        ' · 克制 ×' +
        sup.toFixed(2) +
        ' · 倍率 ×' +
        scale.toFixed(2),
      crit,
    )
    onHit(this, u, e, crit, kind)
    if (kind === '追击') this.followed(u)
    const arrow = this.back.find((v) => v.id === 3004)
    if (crit && !this.supportingShot && arrow && this.target && rand(s) < 0.35) {
      this.assist(3004, '暴击补射 · ' + this.target.name)
      this.supportingShot = true
      this.hit(arrow, this.target, 0.85 * this.amp, '追击')
      this.supportingShot = false
    }
    return dealt
  }
  followed(u: Unit) {
    const { b, t } = this
    const chases = add(b.stats, 'chase' + u.uid)
    if (chases > 6) b.stats['chase' + u.uid] = 6
    if (t.额外行动 >= 6 && this.f.includes(u)) this.energy(u, 10)
    if (this.support(3105) && add(b.stats, 'delivery') <= 10) {
      add(b.stats, 'follow', 0.04 * this.amp)
      this.assist(3105, '追击增伤 +' + Math.round(4 * this.amp) + '%')
    }
    const shell = this.back.find((v) => v.id === 3109)
    if (shell) {
      const healing = this.heal(0.025 * b.max * this.amp)
      this.assist(3109, (healing ? '治疗 +' + healing + ' · ' : '') + '贝壳追击', { healing })
      this.raw(shell, this.target, atk(this.s, shell) * 0.35 * this.amp, '贝壳', '', false, true)
    }
    const scholar = this.back.find((v) => v.id === 3066) || byUid(this.s, b.stats.enlightened)
    if (scholar) {
      const level = add(b.stats, 'eureka') % 5
      if (this.support(3066)) this.assist(3066, level ? '灵光 ' + level + ' / 5' : '灵光满 · 全体追击')
      if (!level)
        for (const enemy of this.alive)
          this.raw(scholar, enemy, atk(this.s, scholar) * this.amp, '灵光', '', false, true)
    }
  }
  chase() {
    const { s } = this
    const team = units(s).filter((u) => getTraits(u, s).includes('额外行动'))
    for (const u of team) {
      if (!this.target) return
      this.hit(u, this.target, 0.5, '追击')
    }
  }

  strengthenRitual(n: number) {
    const stats = this.b.stats,
      before = stats.ritual || 0
    stats.ritual = Math.min(1.5, before + n)
    return stats.ritual - before
  }
  cast(u: Unit, slot: number, rank: number, over = false, factor = 1) {
    const { b, s } = this
    const id = u.id
    const ritual = slot === 2
    const p: Spell = { ...spells[id][slot] }
    const multi = (ritual ? factor : 1) * spellScale(s, slot, rank, over)
    const gold = ritual && u.stars === 3 && heroes[id].cost === 5
    prepareSpell(this, u, p, slot, rank, over)
    if (id === 3023 && slot === 0 && rank >= 2) p.stun = 1
    if (id === 3006 && this.target?.hp <= this.target?.max * 0.5) p.crit = 1
    if (!ritual && id === 3006 && has(s, 17) && u.stars === 3) p.all = true
    if (id === 3026 && ritual) {
      battleCoins(s, 'hunt', 1 + Number(rand(s) > 0.5))
      if (over && !b.stats.heist) {
        b.stats.heist = 1
        deposit(s, 25)
      }
    }
    if (id === 3037 && slot !== 0) {
      add(b.turnBuff, 'resist', 15)
      if (ritual) b.stats.prayer = over ? 2 : 1
    }
    if (id === 3074 && ritual) this.field('薪血', over ? 100 : 50)
    if (id === 3097 && slot === 1) p.power! += 0.22 * b.hand.filter((c) => c.rank > 1).length
    if (id === 3083 && slot === 0) b.stats.wine = Math.min(3, (b.stats.wine || 0) + 1)
    if (id === 3083 && slot !== 0) {
      p.follow = (p.follow || 0) + Math.min(3, b.stats.wine || 0)
      b.stats.wine = 0
    }
    if (id === 3088 && slot === 1) p.power! += 2 * (1 - b.hp / b.max)
    if (id === 3105 && slot === 1) p.power! += 0.45 * b.turnBuff.played
    if (id === 3113 && slot === 0) b.turnBuff.next = 1
    if (id === 3113 && over && !b.stats.extra) {
      b.stats.extra = 1
      b.turnBuff.skip = 1
    }
    if (id === 3062 && slot === 1) this.strengthenRitual(0.25)
    if (id === 3062 && ritual) {
      this.strengthenRitual(0.35)
      if (over) this.energy(u, 100)
    }
    if (id === 3143 && ritual && has(s, 18)) {
      p.charge = 200
      b.ap++
    }
    if (id === 3086 && this.t.机械升华) {
      if (ritual) s.flags.lucy = Math.min(6, (s.flags.lucy || 0) + 1)
      if (p.power) p.power *= 1 + 0.05 * Math.min(s.flags.lucy || 0, 6)
    }
    if (id === 3128 && over) b.stats.execute = gold ? 0.35 : 0.25
    if (id === 3125 && slot === 1) add(b.turnBuff, 'resist', 10)
    if (id === 3125 && ritual) this.field('薪血', 100)
    if (id === 3146 && slot === 0) {
      const c = this.card(this.lead.uid, this.lead.id === 3146 ? 1 : 0, 3)
      c.base = []
      c.off = 2
      if (b.hand.length < 8) b.hand.push(c)
      p.draw = 0
    }
    if (id === 3080 && ritual) {
      this.heal(b.max * (over ? 0.4 : 0.2) * factor)
      for (const e of this.alive)
        this.raw(u, e, (b.stats.empathy || 0) * (over ? 2 : 1), '共情', '', false, true)
      b.stats.empathy = 0
    }
    if (over && [3023, 3097, 3063].includes(id)) this.promote(8)
    if (over && [3087, 3114].includes(id)) for (const c of b.hand) c.rank = 3
    if (over && id === 3006) p.follow = 2
    if (over && id === 3097) p.follow = 3
    if (over && id === 3004) {
      p.follow = 2
      this.chase()
    }
    if (over && id === 3114) b.turnBuff.free = 1
    if (over && id === 3120) {
      const before = b.hp
      this.burn(0.2)
      const tide = Math.min(2 * (before - b.hp), 8 * atk(s, u))
      for (const e of this.alive) this.raw(u, e, tide, '血海', '', false, true)
    }
    if (over && id === 3146) {
      b.turnBuff.chorus = 1
      this.allEnergy(35)
    }
    if (over && id === 3156 && !gold && !b.stats.forge && !s.eyeOrigin) {
      b.stats.forge = 1
      s.bag.push(pick(s, ['A', 'B', 'C', 'D', 'E', 'F', 'G']))
    }
    if (id === 3114 && slot === 0) {
      const first = b.hand.find((c) => c.slot >= 0 && c.rank < 3)
      if (first) {
        first.rank = 3
        this.promoted(first)
      }
    }
    if (id === 3114 && slot === 1) b.turnBuff.repeat = 1
    if (id === 3048 && slot === 1 && rank >= 2 && this.target && (s.wave % 5 || this.target !== b.enemies[0]))
      this.target.stun = 1
    if (gold) {
      if (id === 3048) {
        for (let bolt = 0; bolt < 9 && this.alive.length; bolt++) {
          const target = pick(s, this.alive)
          this.raw(u, target, atk(s, u) * 1.25, '星陨', '', false, true)
        }
      }
      if (id === 3146) for (const name of Object.keys(b.domains)) this.field(name, 100)
      if (id === 3114 || id === 3146) b.turnBuff.free = 1
      if (id === 3086 || id === 3156)
        for (const e of this.alive) this.raw(u, e, atk(s, u) * 4, '终幕', '', false, true)
    }
    if (p.burn) this.burn(p.burn)
    if (p.buff) add(b.turnBuff, 'buff', p.buff * multi)
    if (p.defend) add(b.turnBuff, 'guard', p.defend * multi)
    if (p.counter) add(b.turnBuff, 'counter', p.counter * multi)
    if (p.charge) this.field('电能', p.charge * multi)
    if (p.insight) this.field('启示', p.insight * multi)
    if (p.field) for (const k in b.domains) this.field(k, p.field)
    if (p.energy) {
      for (const ally of this.f) if (!ritual || ally.uid !== u.uid) this.energy(ally, p.energy * multi)
    }
    if (p.shield) this.protect(atk(s, u) * p.shield * multi)
    if (p.heal) this.heal(b.max * p.heal * multi + (id === 3024 && slot === 1 ? (b.max - b.hp) * 0.24 : 0))
    if (p.regen) b.stats.regen = 2
    if (p.clean) {
      const removed = b.hand.filter((c) => c.slot === -1).length
      b.hand = b.hand.filter((c) => c.slot !== -1)
      if (this.support(3036) && '电能' in b.domains) {
        this.assist(3036, '净化 · 电场充能')
        this.field('电能', 12 * Math.max(1, removed) * this.amp)
      }
    }
    if (p.draw) this.draw(p.draw)
    if (p.cards) this.promote(p.cards)
    if (p.mana) b.ap += p.mana
    const selected = this.target
    const targets =
      id === 3004 && slot === 1
        ? [this.target, ...this.alive.filter((e) => e !== this.target)].filter(Boolean).slice(0, 2)
        : p.all
          ? this.alive
          : [this.target].filter(Boolean)
    for (const e of targets) {
      if (p.weak) e.weak = Math.max(e.weak, p.weak)
      if (p.frail) e.frail = Math.max(e.frail, p.frail)
      if (p.expose) e.expose = Math.max(e.expose, p.expose)
      if (p.stun && rand(s) < p.stun && (s.wave % 5 || e !== b.enemies[0])) e.stun = 1
      if (p.poison) this.poison(e, p.poison * multi)
      if (p.power) {
        let power = p.power * multi * (p.all && e !== selected ? secondaryPower : 1)
        if (id === 3056) power *= 1 + Math.min(10, e.poison) * 0.1
        if (id === 3128 && slot === 1) power *= 2 - e.hp / e.max
        if (id === 3020 && negative(e)) power *= 1.3
        for (let i = 0; i < (p.hits || 1); i++) {
          const value = this.hit(
            u,
            e,
            power,
            ritual ? '仪式' : '术法',
            id === 3056 && ritual && e.poison ? 1 : p.crit,
          )
          if (p.drain) this.heal(p.drain * value)
        }
        if (((id === 3052 || id === 3031) && slot === 1) || (id === 3094 && ritual))
          this.raw(u, e, b.shield * (over ? 1.5 : 0.6), '护盾爆破')
      }
      if (p.melt || (id === 3098 && over)) {
        this.raw(u, e, this.toxin(e) * (over ? 1.25 : 1) * factor, '毒爆', '', false, true)
        if (!over && id === 3009) e.poison = 0
      }
      if (id === 3156 && ritual)
        this.raw(u, e, Math.min(5 * atk(s, u), b.stats.melt || 0), '熔炼', '', false, true)
    }
    if (id === 3156 && ritual) b.stats.melt = 0
    if (id === 3086 && slot === 1 && targets.some((e) => !e.hp))
      for (const e of this.alive) this.hit(u, e, 1.45, '追击')
    for (let i = 0; i < (p.follow || 0); i++) this.hit(u, this.target, 0.8 * multi, '追击')
  }
  play(i: number) {
    const { s, b, t } = this,
      c = b.hand[i]
    if (!c || s.phase !== 'fight') return
    const u = byUid(s, c.uid)!,
      price = cost(s, c)
    if (b.ap < price) return tell(s, '算力不足，结束回合可恢复')
    const rank = playRank(s, c)
    if (c.slot >= 0 && b.turnBuff.upgrade) b.turnBuff.upgrade--
    if (c.slot >= 0 && b.turnBuff.discount) b.turnBuff.discount--
    const name = cardName(s, c)
    b.fx = {
      spent: c.cid,
      actor: u.uid,
      clip: c.slot === -6 ? 'unique' : c.slot === 1 ? 'skill2' : 'skill1',
      name,
      rank,
      events: [],
    }
    b.hand.splice(i, 1)
    b.ap -= price
    if (u.stars === 3 && c.slot === 0) b.turnBuff['insight' + u.uid] = 1
    b.turnBuff.played++
    if (c.slot >= 0 && rank >= 2) b.turnBuff.highCard = 1
    if (c.slot === -6) {
      b.turnBuff.overture = 1
      delete b.turnBuff.rainPending
    }
    this.field('启示', price * 2)
    this.log(name + ' · 消耗 ' + price + ' 算力')
    if (c.slot >= 0) {
      this.energy(u, [0, 20, 30, 45][rank] + countItem(u, 'C') * 5)
      const list = getTraits(u, s)
      this.cast(u, c.slot, rank)
      if (list.includes('电能')) this.field('电能', 22)
      if (t.中毒 >= 6 && list.includes('中毒'))
        for (const e of this.alive) this.raw(u, e, this.toxin(e) * 0.35, '提前引爆', '', false, true)
      if (countItem(u, 'CD') && !b.turnBuff['mana' + u.uid]) {
        b.turnBuff['mana' + u.uid] = 1
        b.ap++
      }
      if (countItem(u, 'DD') && add(b.stats, 'rapid' + u.uid) % 2 === 0)
        this.hit(u, this.target, 1.65, '追击')
      this.recycle(c)
    } else if (c.slot === -2) {
      this.heal(0.12 * b.max)
      this.allEnergy(20)
      if (add(b.stats, 'crystals') <= 4) {
        add(b.stats, 'power', 0.15 + 0.12 * this.support(3125))
        if (this.support(3125)) this.assist(3125, '结晶增伤 +' + Math.round(12 * this.amp) + '%')
      }
    } else if (c.slot === -3) {
      const copy = b.hand.filter((h) => h.slot >= 0).sort((a, d) => d.rank - a.rank)[0]
      if (copy)
        b.hand.push({ ...copy, cid: s.next++, rank: Math.min(3, copy.rank + 1), base: [], owners: undefined })
      else this.draw(1)
    } else if (c.slot === -4) {
      this.hit(u, this.target, 2.4)
      battleCoins(s, 'treasury')
    } else if (c.slot === -5) {
      this.protect(atk(s, u) * 2)
      b.ap++
    } else if (c.slot === -6) {
      this.cast(u, 2, 1, true)
    } else if (c.slot === -7) {
      const witch = byUid(s, b.stats.witch) || u
      for (const e of this.alive) this.raw(witch, e, this.toxin(e), '剧毒咒钉', '', false, true)
    } else if (c.slot === -8) {
      this.allEnergy(24)
      this.promote(1)
    }
    finishCard(this, c, rank)
    if (b.turnBuff.played === 2 && this.target) {
      const lucy = this.back.find((v) => v.id === 3086)
      if (lucy) {
        const dealt = this.raw(lucy, this.target, atk(s, lucy) * 1.2 * this.amp, '并联放电', '', false, true)
        this.assist(3086, '电弧 · ' + dealt + ' 本源创伤')
      }
    }
    if (c.slot < 0 && this.support(3036) && '电能' in b.domains) {
      this.assist(3036, '打出衍生牌 · 电场充能')
      this.field('电能', 12 * this.amp)
    }
    this.key(8)
    if (t.额外行动)
      this.field('额外行动', t.额外行动 >= 8 ? 100 : t.额外行动 >= 4 ? 50 : this.third('额外行动'))
    if (t.电能 >= 4 && b.stats.volt >= 2)
      this.raw(u, this.target, atk(s, u) * 0.65, '连锁电击', '', false, true)
    this.merge()
    this.check()
  }
  move(i: number, j: number) {
    const { s, b } = this
    if (s.phase !== 'fight' || !b.hand[i] || !b.hand[j] || i === j) return
    const n = moveCost(s)
    if (b.ap < n) return tell(s, '移牌需要 1 点算力')
    b.fx = noFX()
    b.ap -= n
    b.turnBuff.moves++
    this.field('启示', n * 2)
    const card = b.hand.splice(i, 1)[0]
    b.hand.splice(j, 0, card)
    const before = b.hand.length
    this.merge()
    if (b.hand.length < before) {
      this.key(15)
      if (this.t.额外行动) this.chase()
    } else if (n > 0 && card.slot >= 0) {
      const u = byUid(s, card.uid)!
      const meter = b.meter[u.uid]
      this.energy(u, 20)
      const gain = b.meter[u.uid] - meter
      this.log('移牌 · ' + heroes[u.id].name + (gain ? ' 激情 +' + gain + '%' : ' 激情已满'))
    }
    this.check()
  }
  ritual(uid: number, target?: number) {
    const { s, b, t } = this,
      u = this.f.find((x) => x.uid === uid)
    if (s.phase !== 'fight' || !u || !ritualReady(b, uid, t.仪式 >= 8) || !this.alive.length) return
    if (target !== undefined) {
      if (!Number.isInteger(target) || !(b.enemies[target]?.hp > 0)) return
      b.target = target
    }
    const over = b.meter[uid] >= 200 || t.仪式 >= 8
    add(b.turnBuff, 'rituals' + uid)
    b.meter[uid] = Math.max(0, b.meter[uid] - (over ? 200 : 100))
    b.fx = { actor: uid, clip: 'unique', name: over ? '超限狂想' : '至终的仪式', events: [] }
    this.log(heroes[u.id].name + ' · ' + b.fx.name)
    this.cast(u, 2, 1, over)
    if (t.仪式 >= 8 && b.turn > 1 && !b.turnBuff['refund' + uid]) {
      b.turnBuff['refund' + uid] = 1
      this.energy(u, 100)
    }
    const first = !b.turnBuff.overture
    b.turnBuff.overture = 1
    delete b.turnBuff.rainPending
    if (first && this.support(3128) && this.alive.length) {
      const ferry = this.back.find((v) => v.id === 3128)!
      const lowest = this.alive.sort((a, d) => a.hp / a.max - d.hp / d.max)[0]
      const dealt = this.raw(ferry, lowest, atk(s, ferry) * 1.5 * this.amp, '渡口引灯', '', false, true)
      this.assist(3128, lowest.name + ' · ' + dealt + ' 本源创伤')
    }
    if (first && this.support(3025) && '启示' in b.domains) {
      this.assist(3025, '首次仪式 · 启示 +' + Math.round(6 * this.amp))
      this.field('启示', 6 * this.amp)
    }
    this.field('仪式', this.third('仪式'))
    if (b.turnBuff.encore || b.turnBuff.repeat) {
      b.turnBuff.encore = 0
      b.turnBuff.repeat = 0
      this.cast(u, 2, 1, over, t.仪式 >= 6 ? 1 : 0.65)
      if (t.仪式 >= 6) b.ap++
    }
    this.key(20)
    this.energy(u, 20 * countItem(u, 'CC'))
    if (add(b.stats, 'curtain' + uid) <= 3) add(b.stats, 'power', 0.12 * countItem(u, 'BB'))
    if (this.support(3062)) {
      const increase = this.strengthenRitual(0.08 * this.amp)
      if (increase > 0) this.assist(3062, '仪式威力 +' + Math.round(100 * increase) + '%')
    }
    this.merge()
    this.check()
  }
  command() {
    const { s, b } = this
    if (s.phase !== 'fight' || !canCommand(b)) return
    b.fx = { ...noFX(), clip: 'command', name: '领队律令' }
    b.silver = 0
    const interval = rulesFor(s).edictInterval
    if (interval) b.nextEdict = b.turn + interval
    b.turnBuff.decree = 1
    delete b.turnBuff.rainPending
    if (s.edict === 0) {
      this.draw(2)
      this.promote(2, true)
    }
    if (s.edict === 1) {
      b.ap += 2
      b.turnBuff.slide = 1
      this.allEnergy(25)
    }
    if (s.edict === 2) {
      this.protect(0.22 * b.max)
      add(b.turnBuff, 'resist', 25)
    }
    if (s.edict === 3) {
      const n = b.hand.length
      for (const c of b.hand.splice(0)) this.recycle(c)
      this.draw(n)
      for (const c of b.hand) c.off++
    }
    this.log('银钥 · 释放领队律令')
    this.merge()
    this.check()
  }
  hurt(amount: number, enemy?: Enemy) {
    const { s, b, t } = this
    if (b.hp <= 0 || amount < 1) return
    if (enemy && b.turnBuff.dodge) {
      b.turnBuff.dodge--
      this.pop(0, '闪避', '#aad8ff')
      this.log('闪避 · 避开 ' + enemy.name + ' 的打击')
      return
    }
    if (enemy && !b.turnBuff.starGuard) {
      const star = this.back.find((v) => v.id === 3048)
      if (star) {
        b.turnBuff.starGuard = 1
        const shield = this.protect(atk(s, star) * 0.9 * this.amp)
        this.assist(3048, '受击前护盾 +' + shield, { shield })
      }
    }
    const previous = b.shield
    const blocked = Math.min(amount, previous)
    b.shield -= blocked
    const def = 0.2 * teamItem(s, 'F') + 0.5 * teamItem(s, 'FF')
    const incoming = Math.round((amount - blocked) / (1 + def))
    const saved = Math.round(
      incoming * Math.max(b.turnBuff.empathy || 0, Math.min(0.4, 0.2 * this.support(3080))),
    )
    const prevented = saved - Math.round(incoming * (b.turnBuff.empathy || 0))
    if (prevented > 0 && this.support(3080)) this.assist(3080, '分摊 ' + prevented + ' 点伤害', { prevented })
    const n = incoming - saved
    b.hp -= n
    this.pop(0, n ? '-' + n : '格挡', '#ff9989')
    this.log(
      (enemy?.name || '暴雨杂讯') + ' · 受创 ' + n,
      '原始伤害 ' + amount + ' · 护盾吸收 ' + blocked + ' · 防护系数 ' + (1 + def).toFixed(2),
    )
    if (b.hp <= 0) {
      const rate = resistRate(s)
      if (t.薪血 >= 8 && !b.stats.lastStand) b.stats.lastStand = b.turn + 1
      const guarantee = !!b.stats.immortal || b.stats.lastStand >= b.turn
      if (b.stats.immortal && !(b.stats.lastStand >= b.turn)) b.stats.immortal = 0
      if (guarantee || rand(s) * 100 < rate) {
        b.hp = 1
        b.deaths++
        b.turnBuff.resisted = 1
        b.fx.resisted = true
        if (!has(s, 31) || b.deaths > 3) b.resist = Math.max(0, b.resist - 25)
        if (has(s, 5) && b.deaths === 1) this.heal(0.15 * b.max)
        if (has(s, 21)) {
          this.allEnergy(100)
          add(b.turnBuff, 'next', 1)
        }
        if (b.stats.prayer) {
          this.heal(0.3 * b.max)
          b.stats.prayer--
        }
        if (t.薪血 >= 6) {
          this.field('薪血', 100)
          this.allEnergy(50)
        }
        this.log(
          '死亡抵抗 · 绝境生还',
          (guarantee ? '必定抵抗' : '判定 ' + rate + '%') +
            ' · 锁血 1 点 · 本场第 ' +
            b.deaths +
            ' 次 · 当前 ' +
            resistRate(s) +
            '%',
        )
      } else {
        this.log('死亡抵抗失败 · 小队倒下', '判定 ' + rate + '% · 抵抗成功 ' + b.deaths + ' 次')
        b.hp = 0
        return
      }
    }
    if (n > 0 && b.hp < b.max * 0.4 && !b.stats.rekindled && this.support(3120)) {
      b.stats.rekindled = 1
      const healing = this.heal(b.max * 0.18 * this.amp)
      this.assist(3120, '濒危治疗 +' + healing, { healing })
    }
    this.field('薪血', (n / b.max) * 160)
    if (saved > 0) {
      // Only absorbed damage enters the shared pool. Front-line Kakania
      // spends it by casting her ritual. Only the rear seat counterattacks.
      const counter = this.back.find((v) => v.id === 3080)
      const limit = Math.max(1, Math.round(b.max * 0.25))
      const held = (b.stats.empathy = Math.min(limit, (b.stats.empathy || 0) + saved))
      if (counter && held === limit) {
        this.raw(counter, enemy && enemy.hp > 0 ? enemy : this.target, held, '共情', '', false, true)
        b.stats.empathy = 0
      }
    }
    if (enemy) {
      if (b.turnBuff.counter)
        for (const e of b.turnBuff.riposteAll ? this.alive : [enemy])
          this.hit(this.lead, e, b.turnBuff.counter, '追击')
      if (b.turnBuff.bulwark && previous)
        for (const e of this.alive) this.raw(this.lead, e, previous, '光谱反击')
      if (previous && teamItem(s, 'FF')) this.raw(this.lead, enemy, amount * 0.4, '反伤')
      const smith = this.back.find((v) => v.id === 3094)
      if (previous && !b.shield && smith) {
        for (const e of this.alive) this.hit(smith, e, 0.75 * this.amp, '追击')
        const shield = this.protect(previous * 0.15)
        this.assist(3094, '碎盾反击 · 护盾 +' + shield, { shield })
      }
      if (t.守护) {
        const u = pick(
          s,
          units(s).filter((v) => getTraits(v, s).includes('守护')),
        )
        this.hit(u, enemy, 0.65, '追击')
        this.allEnergy(8)
        if (has(s, 19) && u.id === 3052) this.raw(u, enemy, b.shield * 0.5, '堡垒')
      }
    }
  }
  end() {
    const { s, b, t } = this
    if (s.phase !== 'fight') return
    b.fx = { actor: 0, clip: 'enemy', name: '敌方行动', events: [], strikers: [] }
    if (has(s, 6) && !b.hand.length) b.turnBuff.empty = 1
    b.turnBuff.spare = b.ap
    b.turnBuff.leftNoise = b.hand.filter((c) => c.slot === -1).length
    for (const c of b.hand.splice(0)) {
      if (c.slot === -1) this.hurt(15)
      this.recycle(c)
    }
    if (!b.hp) {
      this.check()
      return
    }
    if (this.support(3024)) {
      const healing = this.heal(0.06 * b.max * this.amp)
      this.assist(3024, (healing ? '治疗 +' + healing + ' · ' : '') + '反击就绪', { healing })
      add(b.turnBuff, 'counter', 0.3 * this.amp)
    }
    if (this.support(3047)) {
      const max = b.max,
        healing = this.heal(0.08 * b.max * this.amp),
        extra = b.max - max
      this.assist(
        3047,
        healing ? '回合末治疗 +' + healing : extra ? '过量治疗 · 生命上限 +' + extra : '回合末治疗 · 已满血',
        { healing },
      )
    }
    if (this.support(3009) && this.alive.length) {
      this.assist(3009, '全体施毒 · ' + this.alive.length + ' 名敌人')
      for (const e of this.alive) this.poison(e, 2 * this.amp)
    }
    if (b.turnBuff.chant || (this.support(3107) && b.stats.volt >= 2)) {
      if (this.support(3107) && b.stats.volt >= 2) this.assist(3107, '回合末落雷')
      this.lightning()
    }
    this.field('启示', 4 * b.ap)
    if ('启示' in b.domains) {
      const volleys = Math.floor(b.domains.启示 / 2) + (t.启示 >= 4 ? 2 : 0) + (this.support(3108) ? 3 : 0)
      b.domains.启示 = 0
      improvisation(this, volleys + (b.turnBuff.extraNotes || 0))
      if (t.星海观测 && b.stats.insight >= insightLimit) {
        const power = atk(s, this.lead)
        for (const e of this.alive)
          this.raw(this.lead, e, 2 * power + Math.min(b.shield * 0.3, 3 * power), '群星坍缩')
      }
    }
    for (const e of this.alive) {
      if (!b.hp || b.turnBuff.skip) break
      if (!e.hp) continue
      const { kind, value, count, noise, label } = intent(s, e)
      if (label === '中断') this.log(e.name + ' · ' + bossAt(s.wave)?.rule + '已中断')
      if (label === '偏转') this.log(e.name + ' · 摆锤偏转，伤害降低 60%')
      if (kind === 1) {
        if (b.stats.foeGuards !== undefined) b.stats.foeGuards++
        ;(b.fx.guards ??= []).push(-1 - b.enemies.indexOf(e))
        e.shield += value
        this.log(e.name + ' · 获得 ' + value + ' 护盾')
      } else if (kind !== 5) {
        if (b.stats.foeAttacks !== undefined) b.stats.foeAttacks++
        b.fx.strikers!.push(-1 - b.enemies.indexOf(e))
        for (let i = 0; i < count && e.hp > 0 && b.hp > 0; i++) this.hurt(value, e)
        if (noise && b.hp > 0 && e.hp > 0) {
          for (let j = 0; j < noise; j++) b.deck.unshift(this.card(this.lead.uid, -1))
          this.log(e.name + ' · 抽牌堆顶加入 ' + noise + ' 张暴雨杂讯')
        } else if (kind === 3 && !noise) b.discard.push(this.card(this.lead.uid, -1))
      }
      if (!b.hp) break
      if (e.poison) {
        this.raw(this.lead, e, this.toxin(e), '中毒', '', false, true)
        if (!this.support(3098) && !b.stats.lake) e.poison--
        else if (this.support(3098) && !b.stats.lake) this.assist(3098, '保留中毒层数')
        this.field('中毒', 15)
      }
      if (e.burn) {
        this.raw(this.lead, e, atk(s, this.lead) * 0.64, '燃烧')
        e.burn--
      }
      if (e.mark) e.mark--
      if (e.voltage) e.voltage--
      for (const key of ['weak', 'frail', 'expose', 'stun'] as const) e[key] = Math.max(0, e[key] - 1)
      if (e.cycle !== undefined) bossStep(s.wave, e)
      else e.intent = patterns[(s.wave - 1) % 5][(b.turn + b.enemies.indexOf(e)) % 5]
    }
    if (b.stats.lake) b.stats.lake--
    const keep = Math.max(
      t.守护 >= 6 ? 1 : t.守护 >= 4 ? 0.7 : t.守护 ? 0.35 : 0,
      teamItem(s, 'FF') ? 0.5 : 0,
      has(s, 19) && units(s).find((u) => u.id === 3052) ? 1 : 0,
    )
    b.shield = Math.round(b.shield * keep)
    if (b.turn >= rulesFor(s).turns && this.alive.length) {
      b.hp = 0
      this.log('暴雨降临 · 已达回合上限')
    }
    this.check()
    if (s.phase === 'fight') {
      this.nextTurn()
      this.check()
    }
  }
  check() {
    if (this.s.phase !== 'fight') return
    if (this.b.hp <= 0 || !this.alive.length) settle(this.s, this.b.hp > 0)
    else {
      // Resolve a phase only after the complete action. Poison, counters and
      // pursuit hits must not consume an enemy warning before the next input.
      const changed = shiftBoss(this.s)
      if (changed) this.log(changed, bossAt(this.s.wave)?.clue)
      if (this.b.enemies[this.b.target].hp <= 0) this.b.target = this.b.enemies.indexOf(this.alive[0])
    }
  }
  auto() {
    const { s, b } = this
    if (s.phase !== 'fight') return
    if (b.arrivals?.length) return this.awaken()
    const index = b.enemies.indexOf(this.alive.sort((x, y) => x.hp - y.hp)[0])
    b.target = Math.max(0, index)
    if (b.turnBuff.played >= 20 || add(b.turnBuff, 'autoSteps') > 25) return this.end()
    const u = this.f.find((v) => ritualReady(b, v.uid, this.t.仪式 >= 8))
    if (u) return this.ritual(u.uid)
    if (!s.reserveEdict && canCommand(b) && (b.hand.length < 7 || s.edict !== 0)) return this.command()
    let best = -1,
      score = -1
    for (const [i, c] of b.hand.entries()) {
      if (cost(s, c) > b.ap) continue
      const unit = byUid(s, c.uid)!
      const p = c.slot >= 0 ? spells[unit.id][c.slot] : null
      const value = p
        ? (((p.power || 0) * (p.all ? this.alive.length : 1) * (p.hits || 1) +
            (p.poison || 0) * 0.6 +
            (p.heal || 0) * (b.hp < 0.7 * b.max ? 30 : 1) +
            (p.shield || 0) * 0.35 +
            (p.buff || 0) * b.ap * 3 +
            (p.follow || 0)) *
            rankScale(c.rank) *
            atk(s, unit)) /
          100
        : c.slot === -1
          ? 0
          : 4
      if (value > score) {
        score = value
        best = i
      }
    }
    if (best !== -1 && b.turnBuff.played < 20) return this.play(best)
    this.end()
  }
}
