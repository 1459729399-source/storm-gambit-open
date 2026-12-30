import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeSave } from '../src/engine/archive'
import type { Difficulty } from '../src/engine/difficulty'
import { balanceSheet } from '../src/engine/economy'
import { heroes, type Unit } from '../src/engine/model'
import { buy, canRecruit, discover, move, newGame, refresh, sell } from '../src/engine/town'

// Count original copies without using the production sale-price calculation.
// Combining two-star units can recover a prior discount, so checking the sum
// of current sale quotes alone would wrongly classify some merges as profit.
const principal = (u: Unit) => heroes[u.id].cost * (3 ** (u.stars - 1) - (u.freeCopies ?? 0))
test('商店 · 刷新、满席换位、连碰与读档时追踪每一份本金', () => {
  const n = Number(process.env.STORM_MARKET_RUNS || 40)
  assert.ok(Number.isSafeInteger(n) && n > 0 && n <= 10000)
  let actions = 0,
    awards = 0,
    chains = 0,
    reloads = 0,
    mixed = 0,
    three = 0
  for (let i = 0; i < n; i++) {
    let s = newGame(142001 + i, i % 4, (i % 20) as Difficulty)
    const discount = Math.floor(i / 20) % 2 === 1
    s.level = 3 + ((i * 7) % 9)
    s.gold = 100
    s.free = 2 + (i % 4)
    s.buffs = [...(discount ? [14] : []), ...(s.level === 11 ? [23] : [])]
    refresh(s, true)
    const total = () => s.gold + s.slots.reduce((a, u) => a + (u ? principal(u) : 0), 0)
    let original = total()
    let state = 7766 + i
    const choose = (length: number) => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return Math.floor((state / 4294967296) * length)
    }
    const check = () => {
      actions++
      assert.equal(total(), original, '本金发生变化，种子 ' + (142001 + i))
      assert.equal(s.slots.length, 20)
      assert.ok(s.gold >= 0 && Number.isInteger(s.gold))
      if (s.accounts?.[0]) assert.equal(balanceSheet(s.accounts[0]).closing, s.gold)
    }
    const occupied = () => s.slots.flatMap((u, k) => (u ? [k] : []))
    const cash = (k: number) => {
      const u = s.slots[k]!
      if (u.stars === 3) three++
      if (u.freeCopies && principal(u) > 0) mixed++
      if (u.stars > 1 && heroes[u.id].cost > 1 && principal(u) > 0) original--
      sell(s, k)
      check()
    }
    const load = () => {
      const copy = decodeSave(JSON.stringify(s))
      assert.ok(copy, '读档失败，种子 ' + (142001 + i))
      s = copy
      reloads++
      check()
    }
    const discard = () => {
      const pool = occupied()
      const byValue = pool.sort((a, b) => s.slots[a]!.stars - s.slots[b]!.stars)
      cash(byValue[choose(Math.min(4, pool.length))])
    }
    for (let step = 0; step < 260; step++) {
      const reward = s.discoveries?.[0]
      if (reward) {
        load()
        const choice = choose(reward.options.length)
        if (!canRecruit(s, reward.options[choice])) discard()
        if (!canRecruit(s, reward.options[choice])) continue
        assert.ok(discover(s, reward.serial, choice))
        assert.equal(discover(s, reward.serial, choice), false)
        awards++
        if (s.discoveries?.length) chains++
      } else {
        const targets = s.shop.flatMap((id, k) => (id && heroes[id].cost <= s.gold ? [k] : []))
        const seats = occupied()
        const dice = choose(100)
        if (seats.length && dice < 7) {
          move(s, seats[choose(seats.length)], choose(20))
        } else if (seats.length && (dice < 12 || (!targets.length && !s.gold))) {
          discard()
        } else if (targets.length && dice < 93) {
          const pair = targets.find(
            (k) => s.slots.filter((u) => u?.id === s.shop[k] && u.stars === 1).length >= 2,
          )
          const k = pair ?? targets[choose(targets.length)]
          if (canRecruit(s, s.shop[k])) buy(s, k)
          else discard()
        } else {
          const price = s.free ? 0 : discount ? 1 : 2
          if (s.gold < price) {
            if (!seats.length) break
            discard()
          } else {
            original -= price
            refresh(s)
          }
        }
      }
      check()
      if (step % 37 === 10) load()
    }
    for (const k of occupied()) cash(k)
    assert.equal(s.gold, original)
  }
  if (n >= 40) assert.ok(awards > 0 && mixed > 0)
  if (process.env.STORM_MARKET_RUNS)
    console.log(JSON.stringify({ n, actions, awards, chains, reloads, mixed, three }))
})
