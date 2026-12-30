import assert from 'node:assert/strict'
import { newGame } from '../src/engine/town.ts'
import { heroes } from '../src/engine/model.ts'
import { openClient } from './client-fixture.mjs'

const { page, server, browser, key, tap, output, fit, picture, save, resume, failures } =
  await openClient('endless/')
const s = newGame(4096)
s.wave = 36
s.level = 10
s.slots.fill(null)
for (const [i, id] of [
  [0, 3086],
  [2, 3128],
  [3, 3006],
  [5, 3156],
  [6, 3114],
  [8, 3053],
]) {
  s.slots[i] = { id, uid: s.next++, stars: i === 6 ? 2 : 3, equip: [] }
}
const complete = async (turn, slot) => {
  await page.waitForFunction(
    ({ turn, uid }) => {
      const b = JSON.parse(localStorage.getItem('storm-gambit-open.run.v1'))?.b
      return (
        b?.turn === turn &&
        b?.fx?.actor === uid &&
        !b.arrivals?.length &&
        document.querySelector('.fight:not(.casting) .readIntent')
      )
    },
    { turn, uid: s.slots[slot].uid },
    { timeout: 28000 },
  )
  await page.locator('.commandBar').waitFor()
  await fit('.roundNo,.nextArrival,.auto')
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await resume(s)
  await key('m')
  await page.locator('.routeInfoTitle').waitFor()
  assert.match(await page.locator('.routeInfoTitle').innerText(), /首回合全程减伤 85%/)
  await fit('.routeInfoTitle,.routeEnemies,.routeEnemies>div')
  await picture('preview')
  await key('Escape')
  await tap('开始战斗')
  await complete(1, 0)
  const listing = page.locator('.nextArrival')
  assert.match(await listing.innerText(), new RegExp(heroes[3128].name + '.*2'))
  assert.match(await listing.getAttribute('title'), new RegExp(heroes[3156].name))
  assert.ok(
    await listing.locator('img').evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth > 0
    }),
  )
  const first = await save()
  assert.deepEqual(first.b.waiting, [s.slots[2].uid, s.slots[5].uid])
  assert.equal(
    await page
      .locator('.guardRange[data-active=true]')
      .first()
      .evaluate((e) => e.style.width),
    '100%',
  )
  await page.locator('.target .enemyInfo').first().hover()
  const read = page.locator('.readIntent').first()
  assert.match(await read.innerText(), /减伤 85%/)
  await fit('.readIntent,.guardRule')
  await page.waitForTimeout(450)
  await page.screenshot({ path: output + 'first-turn.jpg', quality: 94 })
  await resume()
  await page.locator('.nextArrival').waitFor()
  assert.deepEqual((await save()).b.damage, first.b.damage)
  await key('Space')
  await complete(2, 2)
  assert.equal(await page.locator('.guardRange').count(), 0)
  assert.match(await listing.innerText(), new RegExp(heroes[3156].name + '.*1'))
  await picture('second-turn')
  await key('m')
  await page.locator('.routeInfoTitle').waitFor()
  assert.doesNotMatch(await page.locator('.routeInfoTitle').innerText(), /减伤/)
  await key('Escape')
  await key('Space')
  await complete(3, 5)
  assert.equal(await listing.count(), 0)
  assert.deepEqual((await save()).b.waiting, [])
  await picture('third-turn')
  assert.deepEqual(failures, [])
  console.log('Wave 36. Preview, HP protection, save, front and rear arrivals on turns 1–3 passed.')
} finally {
  await browser.close()
  await server.close()
}
