import {
  battleUnit,
  byUid,
  capacity,
  front,
  frontMax,
  has,
  heroes,
  pick,
  rand,
  rear,
  shuffle,
  stage,
  tell,
  units,
  type Game,
  type Unit,
} from './model'
import {
  activeRoster,
  heroBanned,
  traitBanned,
  emblemBanned,
  availableEmblems,
  augmentBanned,
  giftHeroes,
} from './bans'
import { bossGate, defaultDifficulty, discoveryCost, rulesFor, type Difficulty } from './difficulty'
import { choicesFor, draftWaves, receivePrize } from './campaign'
import { matchingSeats } from './promotion'
import { deposit, investment, postGold } from './economy'
import { augments, core, emblems, gear, odds, pool, traits, xpNeed } from '../data/rules'

export const canField = (s: Game, i: number) => i >= 0 && i < 20 && (i !== 4 || frontMax(s) === 5)
export const countItem = (u: Unit, code: string) =>
  u.equip.reduce((n, g) => n + (g === code ? 1 : g === '+' + code ? 2 : 0), 0)
export const teamItem = (s: Game, code: string) => units(s).reduce((n, u) => n + countItem(u, code), 0)
export const itemInfo = (g: string) =>
  g[0] === '+' ? ['光明 · ' + gear[g.slice(1)][0], '双倍属性 · ' + gear[g.slice(1)][1]] : gear[g]
export const getTraits = (u: Unit, s?: Game) =>
  [...new Set([...heroes[u.id].traits, ...u.equip.map((g) => emblems[g]).filter(Boolean)])].filter(
    (t) => !s || !traitBanned(s, t),
  )
export function synergy(s: Game) {
  const map: Record<string, number> = {}
  const unique = new Set<string>()
  for (const u of units(s))
    for (const t of getTraits(u, s)) {
      const k = u.id + '/' + t
      if (!unique.has(k)) {
        unique.add(k)
        map[t] = (map[t] || 0) + 1
      }
    }
  if (map.百灵百验) {
    const best = Object.keys(map)
      .filter((t) => core.includes(t))
      .sort((a, b) => map[b] - map[a])[0]
    if (best) map[best] += 2
  }
  return map
}
export function tiers(s: Game) {
  const map = synergy(s)
  const final = units(s).some((u) => u.id === 3146 && u.stars === 3)
  const rise = !!s.b?.turnBuff.chorus
  return Object.fromEntries(
    Object.entries(map).map(([name, count]) => {
      const ranks = traits[name][0]
      const tier = ranks.filter((n) => n <= count).length
      const rank =
        final && core.includes(name)
          ? ranks.at(-1)
          : ranks[Math.min(tier + Number(tier > 0 && rise), ranks.length) - 1]
      return [name, rank || 0]
    }),
  )
}
export const attackGrowth = (stars: number, cost: number) =>
  stars === 1 ? 1 : stars === 2 ? (cost <= 2 ? 1.6 : 1.5) : cost === 5 ? 2.5 : 2.1
export const lifeGrowth = (stars: number, cost: number) =>
  stars === 1 ? 1 : stars === 2 ? 1.55 : cost === 5 ? 2.9 : 2.25
export const atk = (s: Game, u: Unit) => {
  const g = (k: string) => countItem(u, k)
  const base = heroes[u.id]
  const growth = attackGrowth(u.stars, base.cost)
  return Math.round(
    base.atk *
      growth *
      (1 +
        g('A') * 0.15 +
        g('AA') * 0.45 +
        (g('AB') + g('AC') + g('AG')) * 0.25 +
        g('AF') * 0.3 +
        Number(has(s, 25)) * 0.15),
  )
}
export const life = (u: Unit) => {
  const g = (k: string) => countItem(u, k)
  const base = heroes[u.id]
  const growth = lifeGrowth(u.stars, base.cost)
  return Math.round(
    base.hp *
      growth *
      (1 +
        g('G') * 0.25 +
        (g('AG') + g('DG')) * 0.4 +
        g('BG') * 0.45 +
        (g('CG') + g('FG')) * 0.5 +
        g('GG') * 0.65),
  )
}
export function rearLifeRatio(s: Game, t = tiers(s)) {
  return Math.max(
    ({ 2: 0.75, 4: 1, 6: 1.4 } as Record<number, number>)[t.幕后策应] || 0.5,
    has(s, 10) ? 0.8 : 0,
  )
}
export function totalHp(s: Game) {
  const t = tiers(s)
  const ratio = rearLifeRatio(s, t)
  const sum = (a: Unit[]) => a.reduce((n, u) => n + life(u), 0)
  return Math.round(
    (sum(front(s)) + sum(rear(s)) * ratio) *
      (t.薪血 >= 8 ? 2 : t.薪血 ? 1.15 : 1) *
      (has(s, 25) ? 1.15 : 1) *
      (units(s).some((u) => u.id === 3120 && u.stars === 3) ? 1.25 : 1),
  )
}
export function saleDetails(u: Unit) {
  const cost = heroes[u.id].cost
  const free = u.freeCopies ?? 0
  const priced = 3 ** (u.stars - 1) - free
  const deduction = Number(priced > 0 && u.stars > 1 && cost > 1)
  return { cost, free, priced, deduction, value: Math.max(0, cost * priced - deduction) }
}
export const sale = (u: Unit) => saleDetails(u).value
export const refreshCost = (s: Game) => (s.free > 0 ? 0 : has(s, 14) ? 1 : 2)
export const levelCap = (s: Game) => (has(s, 23) ? 11 : 10)
export const needed = (s: Game) =>
  s.level >= levelCap(s) ? 0 : Math.ceil(xpNeed[s.level] * (has(s, 14) ? 1.2 : 1))
export function experience(s: Game, amount = 0) {
  if (s.phase !== 'prep') return
  if (!amount) {
    if (!needed(s) || s.gold < 4) return tell(s, '经验不足以购买或等级已满')
    postGold(s, 'xp', -4)
    amount = has(s, 23) ? 7 : 4
  }
  s.xp += amount
  while (needed(s) && s.xp >= needed(s)) {
    s.xp -= needed(s)
    s.level++
    tell(s, '升至等级 ' + s.level + ' · 新增一个上阵席位')
  }
  if (s.level >= levelCap(s)) s.xp = 0
}
export function refresh(s: Game, skipCharge = false) {
  if (s.phase !== 'prep') return
  if (!skipCharge) {
    if (s.discoveries?.length) return tell(s, '先选择碰牌奖励，原商店会保留')
    const price = refreshCost(s)
    if (s.gold < price) return tell(s, '金币不足')
    if (!price) s.free--
    postGold(s, 'roll', -price)
    s.locked = false
  }
  const counts: Record<number, number> = {}
  for (const u of units(s, 0, 20)) counts[u.id] = (counts[u.id] || 0) + 3 ** (u.stars - 1)
  const available = activeRoster(s)
  // Preserve the tier roll. Only a natural refresh can favour a first promotion,
  // and cards visible in this shop never count towards the pair.
  const pairs =
    skipCharge && s.wave > 1 && s.wave <= 12
      ? new Set(available.filter((h) => h.cost <= 2 && counts[h.id] === 2).map((h) => h.id))
      : undefined
  s.shop = []
  for (let j = 0; j < 5; j++) {
    let r = rand(s) * 100
    const rank = odds[s.level - 3].findIndex((chance) => (r -= chance) < 0) + 1
    const ids = available
      .filter((h) => h.cost === rank)
      .flatMap((h) => Array(Math.max(0, pool[rank] - (counts[h.id] || 0))).fill(h.id) as number[])
    const matches = pairs?.size && rank <= 2 ? ids.filter((id) => pairs.has(id)) : []
    if (matches.length) pairs!.clear()
    const candidates = matches.length ? matches : ids
    const id = pick(
      s,
      candidates.length ? candidates : available.filter((h) => h.cost === 1).map((h) => h.id),
    )
    s.shop.push(id)
    counts[id] = (counts[id] || 0) + 1
  }
}
const makeUnit = (s: Game, id: number, stars = 1): Unit => ({ uid: s.next++, id, stars, equip: [] })
export function canRecruit(s: Game, id: number, stars = 1) {
  if (!heroes[id] || heroBanned(s, id)) return false
  return s.slots.some((u, i) => i >= 11 && !u) || (stars < 3 && matchingSeats(s, id, stars).length >= 2)
}

function addDiscovery(s: Game, from: number, stars: number) {
  const cost = discoveryCost(s.level)
  const offers = activeRoster(s)
    .filter((h) => h.cost === cost)
    .map((h) => h.id)
  const owned = units(s, 0, 20)
  const inPool = offers.filter(
    (id) =>
      owned.filter((u) => u.id === id).reduce((n, u) => n + 3 ** (u.stars - 1), 0) +
        s.shop.filter((i) => i === id).length <
      pool[cost],
  )
  const options = shuffle(s, inPool.length >= 3 ? inPool : offers).slice(0, 3)
  const serial = (s.flags.discoveries || 0) + 1
  s.flags.discoveries = serial
  ;(s.discoveries ??= []).push({ serial, from, stars, cost, options })
}

// Queue in merge order. A free recruit can itself finish one or two more triples.
export function discover(s: Game, serial: number, index: number) {
  const choice = s.discoveries?.[0]
  if (s.phase !== 'prep' || !choice || choice.serial !== serial || !Number.isInteger(index)) return false
  const id = choice.options[index]
  if (!id || !canRecruit(s, id)) {
    if (id) tell(s, '备战席已满，请先上阵或出售。奖励会保留')
    return false
  }
  if (!recruit(s, id, 'discovery')) return false
  s.discoveries!.shift()
  if (!s.discoveries!.length) delete s.discoveries
  if (s.flags.discoveries === serial) tell(s, '免费招募 · ' + heroes[id].name)
  return true
}
export function recruit(s: Game, id: number, gift: boolean | 'discovery' = false, stars = 1) {
  if (!heroes[id] || heroBanned(s, id)) return false
  const bench = s.slots.findIndex((u, i) => i >= 11 && !u)
  if (!canRecruit(s, id, stars)) {
    if (gift === true) {
      postGold(s, 'overflow', heroes[id].cost * 3 ** (stars - 1))
      tell(s, '备战席已满，赠送角色已折为金币')
    } else tell(s, '备战席已满，请先上阵或出售')
    return false
  }
  const u = makeUnit(s, id, stars)
  if (gift === 'discovery') u.freeCopies = 3 ** (stars - 1)
  // When this copy finishes a set, never let an earlier empty bench seat
  // displace an existing unit, its equipment order or its sealed skills.
  const merges = stars < 3 && matchingSeats(s, id, stars).length >= 2
  s.slots[merges ? 20 : bench] = u
  for (let rank = stars; rank <= 2; rank++) {
    const same = matchingSeats(s, id, rank)
    if (same.length < 3) break
    const target = s.slots[same[0]]!
    target.stars++
    for (const i of same.slice(1, 3)) {
      const free = s.slots[i]!.freeCopies
      if (free) target.freeCopies = (target.freeCopies || 0) + free
      target.equip.push(...s.slots[i]!.equip)
      s.slots[i] = null
    }
    s.bag.push(...target.equip.splice(3))
    addDiscovery(s, id, target.stars)
    tell(s, heroes[id].name + ' · ' + target.stars + ' 星洞悉')
  }
  s.slots.length = 20
  return true
}
export function buy(s: Game, i: number) {
  const id = s.shop[i]
  if (s.phase !== 'prep' || !id || s.discoveries?.length) return
  if (s.gold < heroes[id].cost) return tell(s, '金币不足')
  if (recruit(s, id)) {
    s.shop[i] = 0
    postGold(s, 'recruit', -heroes[id].cost)
  }
}
export function move(s: Game, i: number, j: number) {
  if (s.phase !== 'prep' || !canField(s, i) || !canField(s, j) || !s.slots[i] || i === j) return
  if (i >= 11 && j < 11 && !s.slots[j] && units(s).length >= capacity(s))
    return tell(s, '上阵人数已满，可交换位置或购买经验升级')
  ;[s.slots[i], s.slots[j]] = [s.slots[j], s.slots[i]]
}
// Selling the last recruit must not strand a run, including an old empty save.
// A fixed legal one-cost substitute has no resale value and consumes no RNG.
export const needsStandIn = (s: Game) =>
  s.phase === 'prep' &&
  !s.discoveries?.length &&
  !s.slots.some(Boolean) &&
  !s.shop.some((id) => id && heroes[id].cost <= s.gold)

export const canDeployBench = (s: Game) =>
  s.phase === 'prep' &&
  !front(s).length &&
  units(s).length < capacity(s) &&
  (!!units(s, 11, 20).length || needsStandIn(s))

// A deliberate shortcut, never invoked on a new run, resume or battle start.
export function deployBench(s: Game) {
  if (s.phase !== 'prep') return
  if (needsStandIn(s)) {
    const hero = activeRoster(s).find((h) => h.cost === 1)
    if (hero) {
      s.slots[0] = { ...makeUnit(s, hero.id, 1), freeCopies: 1 }
      tell(s, hero.name + ' · 应急支援已上阵，遣返不获得金币')
    }
    return
  }
  let free = capacity(s) - units(s).length
  for (let i = 0; i < frontMax(s) && free > 0; i++) {
    if (s.slots[i]) continue
    const next = s.slots.findIndex((u, j) => !!u && j >= 11)
    if (next < 0) break
    move(s, next, i)
    free--
  }
}
export function sell(s: Game, i: number) {
  const u = s.slots[i]
  if (s.phase !== 'prep' || !u) return
  postGold(s, 'sale', sale(u))
  s.bag.push(...u.equip)
  s.slots[i] = null
  tell(
    s,
    sale(u)
      ? '已出售 ' + heroes[u.id].name + ' · +' + sale(u) + ' 金币'
      : '已遣返 ' + heroes[u.id].name + ' · 免费招募不返还金币',
  )
}
export const parts = 'ABCDEFGH'.split('')
const drop = (s: Game) => (rand(s) < 0.045 ? 'H' : pick(s, parts.slice(0, 7)))
export const fusion = (x: string, y: string) => [x, y].sort().join('')
export function combine(s: Game, i: number, j: number) {
  const x = s.bag[i],
    y = s.bag[j]
  if (s.phase !== 'prep' || i === j || !parts.includes(x) || !parts.includes(y)) return
  const g = fusion(x, y)
  if (emblemBanned(s, g)) return
  s.bag.splice(Math.max(i, j), 1)
  s.bag.splice(Math.min(i, j), 1)
  if (g === 'HH') s.flags.crowns = (s.flags.crowns || 0) + 1
  else s.bag.unshift(g)
  if (has(s, 20)) postGold(s, 'forge', 4)
  tell(s, '合成成功 · ' + gear[g][0])
}
export function equip(s: Game, i: number, uid: number) {
  const g = s.bag[i],
    u = byUid(s, uid)
  if (s.phase !== 'prep' || !u || !g) return
  if (g === '小' || g === '大') {
    if (g === '小' && heroes[u.id].cost > 3) return tell(s, '只能复制三费及以下角色')
    if (!recruit(s, u.id)) return
  } else {
    if (u.equip.length >= 3) return tell(s, '该角色的装备栏已满')
    u.equip.push(g)
  }
  s.bag.splice(i, 1)
}
export function unequip(s: Game, u: Unit, index: number) {
  if (s.phase === 'prep' && u.equip[index]) s.bag.push(...u.equip.splice(index, 1))
}
export function transferGear(s: Game, from: number, index: number, to: number, swap?: number) {
  if (s.phase !== 'prep' || from === to || !Number.isInteger(index)) return
  const source = byUid(s, from)
  const target = byUid(s, to)
  const code = source?.equip[index]
  if (!source || !target || !code) return
  if (swap !== undefined) {
    if (!Number.isInteger(swap) || !target.equip[swap]) return
    source.equip[index] = target.equip[swap]
    target.equip[swap] = code
    return tell(s, '已交换 · ' + itemInfo(code)[0] + ' 与 ' + itemInfo(source.equip[index])[0])
  }
  if (target.equip.length >= 3) return tell(s, '对方装备已满，拖到指定装备上可交换')
  source.equip.splice(index, 1)
  target.equip.push(code)
  tell(s, heroes[target.id].name + ' · 装备了' + itemInfo(code)[0])
}
export function newGame(seed = Date.now(), edict = 0, difficulty: Difficulty = defaultDifficulty): Game {
  const s: Game = {
    version: 1,
    seed: seed >>> 0,
    next: 1,
    phase: 'prep',
    wave: 1,
    level: 3,
    xp: 0,
    gold: 10,
    difficulty,
    progression: 'ladder',
    sanity: rulesFor({ difficulty }).sanity,
    wins: 0,
    streak: 0,
    slots: Array(20).fill(null),
    shop: [],
    locked: false,
    bag: ['A', 'C'],
    free: 0,
    buffs: [],
    choices: [],
    rerolled: [],
    edict,
    vault: 0,
    vaultAge: 0,
    history: [],
    supply: 0,
    flags: {},
    seals: [],
    message: '',
    notice: 0,
  }
  const { banCount } = rulesFor(s)
  if (banCount) s.bans = shuffle(s, Object.keys(traits)).slice(0, banCount)
  const starters = shuffle(
    s,
    activeRoster(s).filter((h) => h.cost === 1),
  ).slice(0, 3)
  for (const h of starters) recruit(s, h.id)
  refresh(s, true)
  return s
}
function draftPool(s: Game) {
  return augments
    .map((_, i) => i)
    .filter(
      (i) =>
        i > 0 &&
        !has(s, i) &&
        !s.choices.includes(i) &&
        !augmentBanned(s, i) &&
        (s.wave === 4 ? i <= 22 : i >= 11),
    )
}
export function draft(s: Game) {
  if (s.phase !== 'prep' || !draftWaves.includes(s.wave) || s.flags['draft' + s.wave]) return false
  s.choices = []
  s.choices = shuffle(s, draftPool(s)).slice(0, 3)
  s.rerolled = [false, false, false]
  s.phase = 'draft'
  return true
}
export const prismReroll = (s: Game) =>
  s.phase === 'draft' &&
  s.wave === 4 &&
  s.progression === 'ladder' &&
  rulesFor(s).advancedDraft &&
  !s.rerolled.some(Boolean)
export function reroll(s: Game, i: number) {
  if (s.phase !== 'draft' || s.rerolled[i] || !s.choices[i]) return
  const pool = prismReroll(s)
    ? augments
        .map((_, j) => j)
        .filter((j) => j > 22 && !has(s, j) && !s.choices.includes(j) && !augmentBanned(s, j))
    : draftPool(s)
  s.choices[i] = pick(s, pool)
  s.rerolled[i] = true
}
export const radiant = ['AA', 'BB', 'EE', 'GG', 'CF']
export function choose(s: Game, i: number, relic = 0) {
  const a = s.choices[i]
  if (s.phase !== 'draft' || !a || augmentBanned(s, a)) return
  s.buffs.push(a)
  s.flags['draft' + s.wave] = 1
  s.phase = 'prep'
  postGold(s, 'draft', ({ 1: 4, 3: 6, 14: 10, 23: 10, 28: 12, 29: 35 } as Record<number, number>)[a] || 0)
  if (a === 3) s.bag.push(drop(s))
  if (a === 9) s.bag.push('小')
  if (a === 13 || a === 27) {
    const code = pick(
      s,
      availableEmblems(s).filter((g) => g !== 'FH'),
    )
    const matches = activeRoster(s).filter((h) => h.traits.includes(emblems[code]))
    const best = matches.filter((h) => h.cost === (a === 13 ? 3 : 4))
    s.bag.push(code)
    recruit(s, pick(s, best.length ? best : matches).id, true)
    if (a === 27) s.bag.push(pick(s, radiant))
  }
  if (a >= 16 && a <= 19) for (let k = 0; k < 2; k++) recruit(s, giftHeroes[a], true)
  if (a === 20) s.bag.push(drop(s), drop(s))
  if (a === 23) experience(s, 12)
  if (a === 26) s.bag.push('+' + radiant[relic])
  if (a === 28) s.bag.push('大', '大')
  if (a === 32) {
    s.bag.push('FH')
    recruit(s, giftHeroes[a], true)
    deposit(s, 200)
  }
  s.choices = []
  tell(s, '收录名人卡 · ' + augments[a][0])
}
export const interest = (s: Game) =>
  Math.min(has(s, 29) ? 10 : has(s, 1) ? 7 : rulesFor(s).interest, Math.floor(s.gold / 10))
export const defeatBase = (wave: number) => [6, 9, 12, 16, 20][Math.ceil(wave / 5) - 1] ?? 20
export const defeatLoss = (s: Game, remaining: number) =>
  Math.ceil((defeatBase(s.wave) + remaining * 3) * (has(s, 15) ? 0.5 : 1))
export function settle(s: Game, win: boolean) {
  const b = s.b!
  if (s.phase !== 'fight') return
  if (s.eyeOrigin) {
    s.reward = { win, income: 0, base: 0, interest: 0, streak: 0, bonus: 0, lost: 0, drop: [] }
    s.phase = 'reward'
    return
  }
  const previous = s.streak
  s.streak = win ? Math.max(previous, 0) + 1 : Math.min(previous, 0) - 1
  if (win) s.wins++
  const n = Math.abs(s.streak),
    streak = n >= 5 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0
  const base = [4, 5, 5][s.wave - 1] ?? 6
  const bonus = win ? Number(s.wave % 5 !== 1) : has(s, 15) ? 3 : 0
  const extra = interest(s),
    income = base + extra + streak + bonus
  const lost = win ? 0 : defeatLoss(s, b.enemies.filter((e) => e.hp > 0).length)
  const items: string[] = []
  const choices = win && [0, 1, 4].includes(s.wave % 5) ? choicesFor(s.wave, drop(s)) : undefined
  const previousSanity = s.sanity
  if (win && s.wave % 5 === 0) {
    items.push(drop(s))
    const rules = rulesFor(s)
    s.sanity = Math.min(rules.sanity, s.sanity + rules.recovery)
  }
  if (win && previous < 0 && has(s, 15) && !s.flags.insurancePaid) {
    s.flags.insurancePaid = 1
    items.push(pick(s, radiant))
  }
  const t = tiers(s)
  if (t.重塑秘藏) {
    deposit(s, Math.round(win ? 15 : 40 * 1.35 ** (n - 1) * (t.重塑秘藏 >= 5 ? 1.5 : 1)))
    s.vaultAge++
    if (t.重塑秘藏 >= 5 && win && n % 2 === 0) items.push(drop(s))
  }
  if (t.机械升华) s.flags.lucy = Math.min(6, (s.flags.lucy || 0) + 1)
  s.bag.push(...items)
  s.sanity = Math.max(0, s.sanity - lost)
  postGold(s, 'base', base)
  postGold(s, 'interest', extra)
  postGold(s, 'streak', streak)
  postGold(s, win ? 'victory' : 'insurance', bonus)
  s.reward = {
    income,
    battleGold: b.stats.coins || 0,
    base,
    interest: extra,
    streak,
    bonus,
    lost,
    drop: items,
    win,
    recovered: Math.max(0, s.sanity - previousSanity),
    ...(choices ? { choices, selection: 0 } : {}),
  }
  const top = Object.entries(b.damage).sort((a, b) => b[1] - a[1])[0]
  s.history.push({
    stage: stage(s.wave),
    captain: top ? battleUnit(s, +top[0])?.id : undefined,
    peak: top?.[1],
    sanity: s.sanity,
    income,
    drops: [...items],
    win,
    turn: b.turn,
    total: Object.values(b.damage).reduce((n, v) => n + v, 0),
  })
  s.phase = 'reward'
}
export function cash(s: Game, invest = false) {
  if (
    s.phase !== 'reward' ||
    !s.reward ||
    s.reward.vaultUsed ||
    s.vault < 1 ||
    (!s.reward.win && s.vaultAge < 3)
  )
    return
  const extra = investment(s)
  if (invest && !extra) return
  s.reward.vaultUsed = true
  s.vaultAge = 0
  if (invest) {
    deposit(s, extra)
    return
  }
  const points = s.vault
  s.vault = 0
  const coins =
    points >= 1200
      ? 50
      : points >= 800
        ? 30
        : points >= 400
          ? 25
          : points >= 180
            ? 16
            : Math.max(1, Math.min(14, Math.floor(points / 8)))
  postGold(s, 'vault', coins)
  if (points >= 1200) {
    s.flags.crowns = (s.flags.crowns || 0) + 1
    s.bag.push('+' + pick(s, radiant), '+' + pick(s, radiant))
    recruit(
      s,
      pick(
        s,
        activeRoster(s).filter((h) => h.cost === 5),
      ).id,
      true,
      2,
    )
  } else if (points >= 800) {
    s.bag.push('+' + pick(s, radiant), 'H')
    for (let i = 0; i < 2; i++)
      recruit(
        s,
        pick(
          s,
          activeRoster(s).filter((h) => h.cost === 5),
        ).id,
        true,
      )
  } else if (points >= 400) {
    s.bag.push(pick(s, radiant), pick(s, radiant), pick(s, availableEmblems(s)))
    recruit(
      s,
      pick(
        s,
        activeRoster(s).filter((h) => h.cost === 4),
      ).id,
      true,
      2,
    )
  } else if (points >= 180) s.bag.push(pick(s, radiant), '大')
  else if (points >= 60) s.bag.push(drop(s))
  tell(s, '开启秘藏 · 获得 ' + coins + ' 金币' + (points >= 60 ? ' 及额外奖励' : ''))
}
export function advance(s: Game) {
  if (s.phase !== 'reward' && s.phase !== 'won') return
  if (s.eyeOrigin) {
    const won = !!s.reward?.win
    const original = s.eyeOrigin
    delete s.eyeOrigin
    delete s.discoveries
    Object.assign(s, original)
    s.flags.eye = won ? 1 : -1
    return
  }
  receivePrize(s)
  if (!s.sanity) {
    s.phase = 'lost'
    return
  }
  if (s.wave === 25 && s.reward?.win && s.phase === 'reward') {
    if (s.progression === 'ladder') s.flags.finishSanity = s.sanity
    s.phase = 'won'
    return
  }
  const retry = bossGate(s.wave, s.difficulty) && !s.reward?.win
  if (!retry) s.wave++
  s.phase = 'prep'
  s.silver = s.b?.silver ?? s.silver ?? 0
  delete s.b
  delete s.reward
  if (has(s, 4)) s.free += 2
  experience(s, 2)
  if (!s.locked) refresh(s, true)
  s.locked = false
  draft(s)
}
