import { knownBoard } from './boards'
import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeSave, loadRun, saveKey, recoveryKey, writeRun } from '../src/engine/archive'
import { Combat, start } from '../src/engine/battle'
import { advance, choose } from '../src/engine/town'
import type { Game } from '../src/engine/model'
import { playRun } from './play-run'

test('本地档案 · 读取失败可回退一步，不把损坏的内容存入备份', () => {
  const data = new Map<string, string>()
  const shelf = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v)
    },
  }
  const read = () => loadRun(() => shelf)
  assert.equal(read().game, undefined)
  const a = knownBoard(88)
  writeRun(a, shelf)
  const b = structuredClone(a)
  start(b)
  writeRun(b, shelf)
  assert.equal(read().game?.phase, 'fight')
  data.set(saveKey, '{"version":1}')
  assert.equal(read().game?.phase, 'prep')
  assert.match(read().notice || '', /上一份/)
  writeRun(b, shelf)
  assert.deepEqual(decodeSave(shelf.getItem(recoveryKey)), a)
  data.set(saveKey, '{}')
  data.set(recoveryKey, '{')
  assert.equal(read().game, undefined)
  assert.equal(
    loadRun(() => {
      throw Error('storage unavailable')
    }).game,
    undefined,
  )
})
test('本地档案 · 可续玩备战、选秀、战斗、结算、胜负与无尽模式', () => {
  const roundTrip = (s: Game) => {
    const copy = JSON.parse(JSON.stringify(s))
    assert.deepEqual(decodeSave(JSON.stringify(s)), copy, s.phase + ' at wave ' + s.wave)
  }
  const s = knownBoard(30)
  roundTrip(s)
  s.wave = 4
  start(s)
  roundTrip(s)
  choose(s, 1)
  roundTrip(s)
  start(s)
  roundTrip(s)
  for (let i = 0; i < 80 && s.phase === 'fight'; i++) {
    new Combat(s).auto()
    roundTrip(s)
  }
  for (let i = 0; i < 10; i++) {
    const g = playRun(7200 + i, (game) => {
      roundTrip(game)
    })
    roundTrip(g)
    if (g.phase === 'won') {
      advance(g)
      roundTrip(g)
    }
  }
})
test('档案校验会拒绝失效的战斗指针、未知角色和缺失卡牌', () => {
  const s = knownBoard(30)
  start(s)
  const valid = JSON.stringify(s)
  assert.ok(decodeSave(valid))
  s.b!.hand[0].uid = 999999
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
  const b = JSON.parse(valid)
  b.slots[0].id = -1
  assert.equal(decodeSave(JSON.stringify(b)), undefined)
  b.slots[0].id = 3023
  b.b.target = 10
  assert.equal(decodeSave(JSON.stringify(b)), undefined)
})
