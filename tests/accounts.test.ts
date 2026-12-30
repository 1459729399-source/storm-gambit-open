import test from 'node:test'
import assert from 'node:assert/strict'
import { accountIndex, balanceSheet, battleCoins } from '../src/engine/economy'
import { advance, buy, cash, combine, experience, refresh, sell, settle } from '../src/engine/town'
import { start, startEye, Combat } from '../src/engine/battle'
import { pickPrize, receivePrize } from '../src/engine/campaign'
import { decodeSave } from '../src/engine/archive'
import { knownBoard, retrySeed, clearSeeds } from './boards'
import { playRun } from './play-run'

test('金币收支 · 买卖、锻造、刷新、战斗掉金、秘藏和自选奖励保留在同一个账页', () => {
  const s = knownBoard(250)
  s.buffs = [20]
  s.vault = 180
  s.vaultAge = 3
  const opening = s.gold
  buy(s, 0)
  const i = s.slots.findIndex((u, i) => i >= 11 && u?.id === 3023)
  sell(s, i)
  experience(s)
  refresh(s)
  combine(s, 0, 1)
  start(s)
  battleCoins(s, 'hunt', 9)
  battleCoins(s, 'treasury', 9)
  settle(s, true)
  const income = s.reward!.income
  assert.equal(accountIndex(s), 0)
  cash(s)
  cash(s)
  pickPrize(s, 1)
  const r = decodeSave(JSON.stringify(s))!
  receivePrize(r)
  receivePrize(r)
  advance(r)
  const row = r.accounts![0]
  assert.deepEqual(balanceSheet(row).opening, opening)
  assert.equal(row.flow.recruit, -1)
  assert.equal(row.flow.sale, 1)
  assert.equal(row.flow.xp, -4)
  assert.equal(row.flow.roll, -2)
  assert.equal(row.flow.forge, 4)
  assert.equal(row.flow.hunt, 3)
  assert.equal(row.flow.treasury, 5)
  assert.equal(row.flow.vault, 16)
  assert.equal(row.flow.award, 4)
  assert.equal(balanceSheet(row).spent, 7)
  assert.equal(balanceSheet(row).income, income + 1 + 4 + 3 + 5 + 16 + 4)
  assert.equal(balanceSheet(row).closing, r.gold)
  assert.equal(accountIndex(r), 1)
  refresh(r)
  assert.equal(r.accounts![1].opening, balanceSheet(row).closing)
  assert.deepEqual(decodeSave(JSON.stringify(r)), r)
})

test('金币收支 · 首领重试分两次记账，所有余额首尾相接', () => {
  const s = playRun(retrySeed, undefined, 10)
  assert.equal(s.phase, 'won')
  assert.equal(s.history.length, 26)
  const k = s.history.findIndex((r, i) => i > 0 && s.history[i - 1].stage === r.stage)
  assert.ok(k > 0)
  assert.notEqual(s.accounts![k - 1], s.accounts![k])
  let amount = 10
  for (const [index] of s.history.entries()) {
    const a = balanceSheet(s.accounts![index])
    assert.equal(a.opening, amount)
    amount = a.closing
  }
  assert.equal(s.gold, amount)
  assert.equal(accountIndex(s), 25)
  advance(s)
  assert.equal(accountIndex(s), 26)
})

test('金币收支 · 风眼既不花掉主线金币，也不重复记录收入', () => {
  const s = playRun(clearSeeds[4], undefined, 4)
  const snapshot = structuredClone(s)
  startEye(s)
  assert.ok(s.eyeOrigin)
  const original = accountIndex(s)
  assert.equal(original, s.history.length - 1)
  assert.equal(battleCoins(s, 'hunt', 4), 0)
  for (let i = 0; s.phase === 'fight'; i++) {
    assert.ok(i < 300)
    new Combat(s).auto()
  }
  advance(s)
  assert.deepEqual(s.accounts, snapshot.accounts)
  assert.equal(s.gold, snapshot.gold)
  assert.equal(accountIndex(s), original)
})
test('金币收支 · 旧存档缺失明细也能继续，错误来源和金额拒绝读入', () => {
  const g = knownBoard(433)
  const s = decodeSave(JSON.stringify(g))!
  assert.ok(!Object.hasOwn(s, 'accounts'))
  experience(s)
  assert.equal(s.accounts?.[0]?.opening, 10)
  for (const accounts of [
    { 0: { opening: 10, flow: { sale: 0.25 } } },
    { 0: { opening: 10, flow: { secret: 1 } } },
    { 2: { opening: 0, flow: {} } },
    [],
  ]) {
    assert.equal(decodeSave(JSON.stringify({ ...s, accounts })), undefined)
  }
})
