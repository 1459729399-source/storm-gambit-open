import { art, battleUnit, heroes, units, type Game, type Unit } from './model'
import { validDifficulty, rulesFor, legacyRanks } from './difficulty'
import { validAccounts } from './economy'
import { bossAt } from './campaign'
import { heroBanned, emblemBanned, augmentBanned } from './bans'
import { gear, augments, traits } from '../data/rules'

export const saveKey = 'storm-gambit-open.run.v1'
export const recoveryKey = saveKey + '.previous'

type Shelf = Pick<Storage, 'getItem' | 'setItem'>
type RunStatus = { game?: Game; notice?: string }
const validGear = (code: string) => typeof code === 'string' && Object.hasOwn(gear, code.replace(/^\+/, ''))
const validPrize = (p: unknown) => {
  if (!p || typeof p !== 'object' || Object.keys(p).length !== 1) return false
  if ('item' in p) return typeof p.item === 'string' && validGear(p.item)
  const n = 'gold' in p ? p.gold : 'rolls' in p ? p.rolls : 0
  return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 10
}
const validUnit = (u: Unit) =>
  !!u &&
  !!heroes[u.id] &&
  Number.isInteger(u.uid) &&
  u.uid > 0 &&
  [1, 2, 3].includes(u.stars) &&
  (u.freeCopies === undefined ||
    (Number.isInteger(u.freeCopies) && u.freeCopies >= 0 && u.freeCopies <= 3 ** (u.stars - 1))) &&
  Array.isArray(u.equip) &&
  u.equip.every(validGear)
const allowed = (id: number) => Number.isInteger(id) && id > 0 && id < augments.length
const numberList = (xs: number[]) => xs.every(Number.isFinite)

export function decodeSave(raw: string | null): Game | undefined {
  if (!raw) return
  try {
    const s: Game = JSON.parse(raw)
    if (s.version !== 1 || !['prep', 'draft', 'fight', 'reward', 'won', 'lost'].includes(s.phase)) return
    if (
      !Number.isInteger(s.wave) ||
      s.wave < 1 ||
      !Number.isInteger(s.level) ||
      s.level < 3 ||
      s.level > 11 ||
      (s.silver !== undefined && (!Number.isInteger(s.silver) || s.silver < 0 || s.silver > 100)) ||
      (s.reserveEdict !== undefined && typeof s.reserveEdict !== 'boolean') ||
      ![0, 1, 2, 3].includes(s.edict)
    )
      return
    if (
      !numberList([
        s.seed,
        s.gold,
        s.sanity,
        s.xp,
        s.wins,
        s.streak,
        s.next,
        s.vault,
        s.vaultAge,
        s.free,
        s.notice,
      ])
    )
      return
    // Pre-0.7 saves used the same four numbers for different rules.
    // Map them exactly once, keeping those runs independent from the new ladder.
    if (s.progression === undefined) {
      if (s.difficulty !== undefined) {
        if (!validDifficulty(s.difficulty) || s.difficulty >= legacyRanks.length) return
        s.difficulty = legacyRanks.at(s.difficulty)
      }
      s.progression = 'classic'
    } else if (s.progression !== 'classic' && s.progression !== 'ladder') return
    if (
      s.difficulty !== undefined &&
      (!validDifficulty(s.difficulty) || s.sanity < 0 || s.sanity > rulesFor(s).sanity)
    )
      return
    if (
      s.bans !== undefined &&
      (s.progression !== 'ladder' ||
        !Array.isArray(s.bans) ||
        s.bans.length !== rulesFor(s).banCount ||
        new Set(s.bans).size !== s.bans.length ||
        s.bans.some((t) => typeof t !== 'string' || !Object.hasOwn(traits, t)))
    )
      return
    if (!s.flags || typeof s.flags !== 'object' || Array.isArray(s.flags)) return
    const { eye, finishSanity } = s.flags
    if (
      finishSanity !== undefined &&
      (s.progression !== 'ladder' ||
        s.wave < 25 ||
        !Number.isInteger(finishSanity) ||
        finishSanity < 1 ||
        finishSanity > rulesFor(s).sanity ||
        (s.wave === 25 && s.sanity !== finishSanity))
    )
      return
    if (
      eye !== undefined &&
      (s.progression !== 'ladder' ||
        !rulesFor(s).advancedDraft ||
        ![-1, 1].includes(eye) ||
        (s.wave <= 25 && s.phase !== 'won') ||
        finishSanity === undefined)
    )
      return
    if (s.eyeOrigin !== undefined) {
      if (
        !s.eyeOrigin ||
        s.eyeOrigin.eyeOrigin !== undefined ||
        s.wave !== 25 ||
        s.progression !== 'ladder' ||
        (s.phase !== 'fight' && s.phase !== 'reward')
      )
        return
      const origin = decodeSave(JSON.stringify(s.eyeOrigin))
      if (
        !origin ||
        origin.wave !== 25 ||
        origin.phase !== 'won' ||
        !origin.reward?.win ||
        origin.progression !== 'ladder' ||
        origin.difficulty !== s.difficulty ||
        origin.bans?.join('/') !== s.bans?.join('/') ||
        origin.sanity !== s.sanity ||
        origin.flags.finishSanity !== finishSanity ||
        finishSanity === undefined ||
        !rulesFor(origin).advancedDraft ||
        origin.flags.eye
      )
        return
      s.eyeOrigin = origin
    }
    if (s.discoveries !== undefined) {
      if (
        !Array.isArray(s.discoveries) ||
        !s.discoveries.length ||
        !Number.isSafeInteger(s.flags?.discoveries) ||
        !s.discoveries.every(
          (offer, i) =>
            offer &&
            Number.isSafeInteger(offer.serial) &&
            offer.serial > 0 &&
            offer.serial === s.flags.discoveries - s.discoveries!.length + 1 + i &&
            !!heroes[offer.from] &&
            !heroBanned(s, offer.from) &&
            [2, 3].includes(offer.stars) &&
            [2, 3, 4, 5].includes(offer.cost) &&
            Array.isArray(offer.options) &&
            offer.options.length === 3 &&
            new Set(offer.options).size === 3 &&
            offer.options.every(
              (id) => Number.isInteger(id) && heroes[id]?.cost === offer.cost && !heroBanned(s, id),
            ),
        )
      )
        return
    }
    if (!Array.isArray(s.slots) || s.slots.length !== 20 || !s.slots.every((u) => u === null || validUnit(u)))
      return
    const ids = s.slots.flatMap((u) => (u ? [u.uid] : []))
    if (new Set(ids).size !== ids.length || ids.some((id) => id >= s.next)) return
    if (!Array.isArray(s.shop) || s.shop.length !== 5 || !s.shop.every((id) => id === 0 || !!heroes[id]))
      return
    if (
      !Array.isArray(s.bag) ||
      !s.bag.every(validGear) ||
      !Array.isArray(s.buffs) ||
      !s.buffs.every(allowed)
    )
      return
    if (
      !Array.isArray(s.history) ||
      !validAccounts(s.accounts, s.history.length) ||
      !s.history.every(
        (x) =>
          x &&
          typeof x.stage === 'string' &&
          typeof x.win === 'boolean' &&
          numberList([x.turn, x.total]) &&
          (x.captain === undefined || !!heroes[x.captain]) &&
          (!x.prize || validPrize(x.prize)) &&
          (x.drops === undefined || (Array.isArray(x.drops) && x.drops.every(validGear))),
      ) ||
      !Array.isArray(s.choices) ||
      !Array.isArray(s.rerolled) ||
      !Array.isArray(s.seals)
    )
      return
    if (s.phase === 'draft' && (s.choices.length !== 3 || !s.choices.every(allowed))) return
    if (
      s.bans?.length &&
      (s.slots.some((u) => u && (heroBanned(s, u.id) || u.equip.some((code) => emblemBanned(s, code)))) ||
        s.shop.some((id) => id && heroBanned(s, id)) ||
        s.bag.some((code) => emblemBanned(s, code)) ||
        s.buffs.concat(s.choices).some((id) => augmentBanned(s, id)))
    )
      return
    if (s.phase === 'prep' || s.phase === 'draft') return s.b ? undefined : s
    const b = s.b
    if (
      !b ||
      !b.fx ||
      !b.meter ||
      typeof b.meter !== 'object' ||
      Array.isArray(b.meter) ||
      Object.values(b.meter).some((n) => !Number.isInteger(n) || n < 0 || n > 200) ||
      !b.stats ||
      !b.turnBuff ||
      !b.domains ||
      !b.damage ||
      !Array.isArray(b.log) ||
      !Array.isArray(b.enemies)
    )
      return
    if (
      !numberList([b.turn, b.ap, b.hp, b.max, b.shield, b.silver, b.resist, b.target]) ||
      (b.nextEdict !== undefined &&
        (!Number.isInteger(b.nextEdict) ||
          b.nextEdict < 1 ||
          b.nextEdict > b.turn + rulesFor(s).edictInterval)) ||
      b.max < 1 ||
      !b.enemies[b.target]
    )
      return
    if (
      !b.enemies.every(
        (e) => !!art[e.id] && numberList([e.hp, e.max, e.atk, e.shield, e.def, e.intent]) && e.max > 0,
      )
    )
      return
    for (const [n, e] of b.enemies.entries()) {
      if (e.cycle === undefined) continue
      const score = bossAt(s.wave)?.scoring[e.phase]
      if (
        n !== 0 ||
        !score ||
        !Number.isInteger(e.cycle) ||
        e.cycle < 0 ||
        e.cycle >= score.length ||
        // A character can interrupt a telegraphed heavy attack or combo.
        (e.intent !== score[e.cycle] && !(e.intent === 0 && [2, 4].includes(score[e.cycle])))
      )
        return
    }
    if (!s.slots.slice(0, 5).some(Boolean)) return
    if (s.phase === 'fight') {
      if (b.arrivals !== undefined && !Array.isArray(b.arrivals)) return
      if (
        b.waiting !== undefined &&
        (s.wave <= 25 || !Array.isArray(b.waiting) || (b.arrivals?.length ?? 0) > 1)
      )
        return
      const queued = [...(b.arrivals ?? []), ...(b.waiting ?? [])]
      const deployed = units(s).filter((u) => u.stars === 3 && heroes[u.id].cost === 5)
      if (new Set(queued).size !== queued.length || queued.some((id) => !deployed.some((u) => u.uid === id)))
        return
    }
    for (const pile of [b.hand, b.deck, b.discard]) {
      if (!Array.isArray(pile)) return
      for (const c of pile) {
        const u = battleUnit(s, c.uid)
        if (
          !u ||
          !validUnit(u) ||
          heroBanned(s, u.id) ||
          !Array.isArray(c.base) ||
          (c.owners !== undefined &&
            (!Array.isArray(c.owners) ||
              c.owners.length !== c.base.length ||
              c.owners.some((uid) => !Number.isInteger(uid) || battleUnit(s, uid)?.id !== u.id))) ||
          ![1, 2, 3].includes(c.rank) ||
          !Number.isInteger(c.slot) ||
          c.slot < -8 ||
          c.slot > 1
        )
          return
      }
    }
    if (s.phase === 'fight' && (!b.hp || !b.enemies.some((e) => e.hp > 0))) return
    if (
      s.phase !== 'fight' &&
      (!s.reward || !Array.isArray(s.reward.drop) || !s.reward.drop.every(validGear))
    )
      return
    if (s.reward?.choices !== undefined) {
      const { choices, selection, claimed } = s.reward
      if (
        !Array.isArray(choices) ||
        choices.length !== 3 ||
        !choices.every(validPrize) ||
        !Number.isInteger(selection) ||
        !choices[selection!] ||
        (claimed !== undefined && typeof claimed !== 'boolean')
      )
        return
    }
    return s
  } catch {
    return
  }
}

export function loadRun(store: () => Shelf = () => localStorage): RunStatus {
  try {
    const shelf = store()
    const raw = shelf.getItem(saveKey)
    const game = decodeSave(raw)
    if (game) return { game }
    const fallback = shelf.getItem(recoveryKey)
    const previous = decodeSave(fallback)
    if (previous) return { game: previous, notice: '最近一次存档无法读取，已恢复上一份进度' }
    if (raw || fallback) return { notice: '未找到可用进度，可以开始新弈局' }
    return {}
  } catch {
    return { notice: '本机存储不可用，本次进度可能无法保存' }
  }
}

// Preserve the last known good action, without ever copying a corrupt save
// over its recovery point. A full backup must not block a smaller main write.
export function writeRun(s: Game, shelf: Shelf = localStorage) {
  const previous = shelf.getItem(saveKey)
  const next = JSON.stringify(s)
  if (previous === next) return
  if (previous && decodeSave(previous)) {
    try {
      shelf.setItem(recoveryKey, previous)
    } catch {
      /* The primary slot still has priority. */
    }
  }
  shelf.setItem(saveKey, next)
}
