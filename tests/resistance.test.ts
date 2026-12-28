import test from 'node:test'
import assert from 'node:assert/strict'
import { knownBoard } from './boards'
import { Combat, start } from '../src/engine/battle'
import { openingResist, resistRate, resistCap } from '../src/engine/support'
import { decodeSave } from '../src/engine/archive'

test('致命伤按实际死抗判定，成功锁定 1 血并衰减，失败写入战报', () => {
  const s = knownBoard(88)
  assert.equal(openingResist(s), 15)
  start(s)
  const c = new Combat(s)
  s.seed = 2000
  c.hurt(c.b.max + 500)
  assert.equal(c.b.hp, 1)
  assert.equal(c.b.deaths, 1)
  assert.equal(resistRate(s), 0)
  assert.ok(c.b.log.some((v) => v.text.includes('死亡抵抗') && v.detail?.includes('15%')))
  assert.equal(decodeSave(JSON.stringify(s))!.b!.deaths, 1)
  c.hurt(1)
  assert.equal(c.b.hp, 0)
  assert.ok(c.b.log.some((v) => v.text.includes('抵抗失败')))
})
test('不灭死抗宣言前三次不衰减，装备与临时加成均受上限约束', () => {
  const s = knownBoard(93)
  s.buffs = [31]
  s.slots[0]!.equip = ['GG', 'GG']
  assert.equal(resistCap(s), 95)
  assert.equal(openingResist(s), 95)
  start(s)
  const c = new Combat(s)
  for (let k = 1; k <= 4; k++) {
    s.seed = 2000
    c.hurt(c.b.max * 2)
    assert.equal(c.b.deaths, k)
    assert.equal(resistRate(s), k === 4 ? 70 : 95)
  }
  c.b.turnBuff.resist = 40
  assert.equal(resistRate(s), 95)
})
