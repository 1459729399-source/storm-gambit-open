import test from 'node:test'
import assert from 'node:assert/strict'
import { newGame, deployBench } from '../src/engine/town'
import { Combat, start } from '../src/engine/battle'
import { forecast } from '../src/engine/forecast'
import { decodeSave } from '../src/engine/archive'
import { front } from '../src/engine/model'

function game(duplicate = true) {
  const s = newGame(913)
  deployBench(s)
  const [a, b, c] = front(s)
  a.id = 3023
  b.id = duplicate ? 3023 : 3006
  c.id = 3024
  start(s)
  return { s, a, b, c, combat: new Combat(s) }
}
test('两名序言的同阶并肩合为一张，存读档、出牌后归还双方原牌', () => {
  const { s, a, b, combat } = game()
  const field = combat.b
  field.hand = [combat.card(a.uid, 1), combat.card(b.uid, 1)]
  field.discard = []
  field.silver = 0
  field.meter[a.uid] = 0
  field.meter[b.uid] = 0
  const before = structuredClone(s)
  const hint = forecast(s, 1, { kind: 'move', to: 0 })!
  assert.match(hint.text, /合卡/)
  assert.match(hint.text, /激情 \+20%/)
  assert.match(hint.text, /银钥 \+30/)
  assert.deepEqual(s, before)
  combat.move(1, 0)
  assert.equal(field.hand.length, 1)
  assert.equal(field.hand[0].rank, 2)
  assert.equal(field.silver, 30)
  assert.equal(field.meter[b.uid], 20)
  assert.equal(field.meter[a.uid], 0)
  const restored = decodeSave(JSON.stringify(s))!
  assert.ok(restored)
  new Combat(restored).play(0)
  assert.deepEqual(restored.b!.discard.map((x) => x.uid).sort(), [a.uid, b.uid].sort())
})

test('每名前线提供两种牌各四张，自动合成也能还原全部 24 张基础牌', () => {
  const { s, combat } = game(false)
  const b = combat.b
  const counts = () => {
    const piles = [...b.hand, ...b.deck, ...b.discard]
    return front(s).flatMap((u) =>
      [0, 1].map((slot) =>
        piles
          .filter((c) => c.slot === slot)
          .reduce((n, c) => n + c.base.filter((_, i) => (c.owners?.[i] ?? c.uid) === u.uid).length, 0),
      ),
    )
  }
  assert.deepEqual(counts(), [4, 4, 4, 4, 4, 4])
  for (let i = 0; i < 6 && s.phase === 'fight'; i++) {
    combat.end()
    assert.deepEqual(counts(), [4, 4, 4, 4, 4, 4])
  }
})

test('普通移牌没有合成时给被移角色 20% 激情，不能以免费移牌或污染牌刷激情', () => {
  const { s, a, b, combat } = game()
  const board = combat.b
  board.meter[a.uid] = 0
  board.hand = [combat.card(a.uid, 1), combat.card(b.uid, 0)]
  const paid = forecast(s, 0, { kind: 'move', to: 1 })!
  assert.match(paid.text, /激情 \+20%/)
  combat.move(0, 1)
  assert.equal(board.meter[a.uid], 20)
  assert.equal(board.hand.length, 2)
  board.turnBuff.slide = 1
  combat.move(1, 0)
  assert.equal(board.meter[a.uid], 20)
  board.turnBuff.slide = 0
  board.hand[0] = combat.card(a.uid, -1)
  combat.move(0, 1)
  assert.equal(board.meter[a.uid], 20)
})
test('不同技能、不同角色、不同阶、三阶和衍生牌不自动合并', () => {
  const { a, b, c, combat } = game()
  for (const [slot, rank, other, slot2, rank2] of [
    [0, 1, b.uid, 1, 1],
    [0, 1, c.uid, 0, 1],
    [1, 1, b.uid, 1, 2],
    [0, 3, b.uid, 0, 3],
    [-1, 1, b.uid, -1, 1],
  ]) {
    combat.b.hand = [combat.card(a.uid, slot, rank), combat.card(other, slot2, rank2)]
    combat.merge()
    assert.equal(combat.b.hand.length, 2)
  }
})

test('领队银钥跨回合、跨波次与读档保留，保留时托管不消耗，玩家仍能手动使用', async () => {
  const { advance } = await import('../src/engine/town')
  const { s, combat } = game(false)
  combat.b.silver = 100
  combat.end()
  assert.equal(combat.b.silver, 100)
  s.reserveEdict = true
  combat.auto()
  assert.equal(combat.b.silver, 100)
  for (const e of combat.b.enemies) e.hp = 0
  combat.check()
  advance(s)
  const next = decodeSave(JSON.stringify(s))!
  assert.equal(next.silver, 100)
  start(next)
  const c = new Combat(next)
  assert.equal(c.b.silver, 100)
  c.command()
  assert.ok(c.b.silver < 100)
  assert.ok(c.b.log.some((x) => x.text.includes('释放领队律令')))
  assert.equal(newGame(10).silver ?? 0, 0)
})
