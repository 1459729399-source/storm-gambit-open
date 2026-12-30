import assert from 'node:assert/strict'
import { newGame, atk } from '../src/engine/town.ts'
import { heroes } from '../src/engine/model.ts'
import { frontAlternative } from '../src/engine/support.ts'
import { openClient } from './client-fixture.mjs'

const { page, browser, server, click, key, fit, picture, resume, save, tap, failures } =
  await openClient('coach/')
const s = newGame(734)
s.slots.fill(null)
s.level = 10
s.wave = 20
s.buffs = [9, 18, 26]
s.history = [{ stage: '4-4', win: true, turn: 11, total: 5555 }]
for (const [i, id] of [3023, 3006, 3024, 3035, 0, 3081, 3053, 3065, 3079, 3033, 3041, 3003].entries()) {
  if (id) s.slots[i] = { id, uid: s.next++, stars: i === 5 ? 3 : 1, equip: i === 5 ? ['AA', 'BB'] : [] }
}
try {
  await page.goto(server.resolvedUrls.local[0])
  const alt = frontAlternative(s)
  assert.equal(alt.index, 5)
  await resume(s)
  await page.locator('.frontOption').waitFor()
  assert.equal(await page.locator('.frontOption strong').textContent(), heroes[alt.unit.id].name)
  assert.ok((await page.locator('.frontOption').innerText()).includes('攻击 ' + atk(s, alt.unit)))
  const top = await page.locator('.reserves').boundingBox()
  const card = await page.locator('.frontOption').boundingBox()
  assert.ok(card.y + card.height < top.y)
  await fit('.frontOption,.traitRail,.station,.scout')
  await picture('hint')
  await click('.frontOption')
  await tap('前线换位')
  await fit('.exchange,.exchange .gearRow')
  await picture('exchange')
  await tap('取消换位')
  assert.deepEqual((await save()).slots, s.slots)
  await tap('前线换位')
  await click('[data-exchange="0"]')
  const moved = await save()
  assert.deepEqual(moved.slots[5], s.slots[0])
  assert.deepEqual(moved.slots[0], s.slots[5])
  assert.equal(moved.seed, s.seed)
  assert.equal(await page.locator('.frontOption').count(), 0)
  await click('[data-spot="slot:11"]')
  await tap('幕后换位')
  await fit('.exchange,.exchange .gearRow')
  await click('[data-exchange="6"]')
  assert.deepEqual((await save()).slots[6], s.slots[11])
  await resume()
  assert.deepEqual((await save()).slots[11], s.slots[6])
  await click('.scout:has-text("名人卡")')
  await key('Escape')
  const empty = newGame(989)
  empty.slots.fill(null)
  empty.gold = 0
  await resume(empty)
  await picture('standIn')
  await tap('应急上阵')
  const saved = await save()
  assert.equal(saved.gold, 0)
  assert.equal(saved.seed, empty.seed)
  assert.equal(saved.slots[0].freeCopies, 1)
  await tap('开始战斗')
  assert.equal((await save()).phase, 'fight')
  assert.deepEqual(failures, [])
  console.log('Front candidate, 4/6-seat swaps, gear, saved moves and emergency deployment passed.')
} finally {
  await browser.close()
  await server.close()
}
