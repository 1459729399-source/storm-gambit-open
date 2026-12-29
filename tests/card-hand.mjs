import assert from 'node:assert/strict'
import { Combat, start } from '../src/engine/battle.ts'
import { knownBoard } from './boards.ts'
import { meta } from '../tools/client.mjs'
import { openClient } from './client-fixture.mjs'

const game = knownBoard(4471)
game.level = 5
game.buffs = [25]
for (const id of [3030, 3028]) {
  game.slots[game.slots.indexOf(null)] = { uid: game.next++, id, stars: 1, equip: [] }
}
start(game)
const b = game.b
const combat = new Combat(game)
const archer = game.slots[1].uid
for (const u of game.slots.slice(0, 5)) b.meter[u.uid] = 100
b.hand = game.slots
  .slice(0, 4)
  .flatMap((u, i) => [0, 1].map((slot) => combat.card(u.uid, slot, 1 + ((i + slot) % 3))))
b.enemies[0].affinity = '星'
b.enemies[0].hp = b.enemies[0].max = 8000
b.enemies[1].affinity = '岩'
b.enemies[1].hp = 1

const { page, server, browser, failures, picture, resume, save, key, fit } = await openClient('card-hand/')
const hand = page.locator('.hand > .handCard')
const rituals = page.locator('.hand > .ritualCard')
const ready = page.locator('.hand > .ritualCard[data-ritual="' + archer + '"]')
const second = page.locator('[data-spot="enemy:1"]')
const advantage = hand.first().locator('.advantage')
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('.coverFoot').waitFor()
  assert.ok((await page.locator('.coverFoot').textContent()).includes('V.' + meta.version))
  await resume(game)
  await ready.waitFor()
  await picture('full')
  assert.equal(await hand.count(), 8)
  assert.equal(await rituals.count(), 5)
  assert.equal(await rituals.locator('.ritualName').count(), 5)
  const marks = await hand.evaluateAll((cards) =>
    cards.map((el) => {
      const rank = el.querySelector('.cardRank')
      const box = el.getBoundingClientRect()
      const type = el.querySelector('.cardType').getBoundingClientRect()
      const bottom = type.height > 0 && type.top > box.y + box.height / 2
      return [el.dataset.source, rank.children.length, rank.querySelectorAll('img').length, bottom]
    }),
  )
  assert.deepEqual(
    marks,
    b.hand.map((c, i) => ['card:' + i, 3, c.rank, true]),
  )
  assert.ok(await advantage.isVisible())
  assert.equal(await hand.nth(1).locator('.advantage').count(), 0, 'A party buff has no affinity advantage')

  await page.setViewportSize({ width: 1024, height: 576 })
  await hand.last().hover()
  await hand.last().locator('.tooltip').waitFor()
  await fit('.hand .tooltip:visible')
  await second.click()
  await advantage.waitFor({ state: 'hidden' })
  await page.locator('[data-spot="enemy:0"]').click()
  await advantage.waitFor()

  // Aim away from the selected target. Cancelling preserves both the ritual and the hand.
  await ready.click()
  await page.locator('.targeting').waitFor()
  assert.equal((await save()).b.meter[archer], 100)
  await key('Escape')
  await page.locator('.targeting').waitFor({ state: 'detached' })
  assert.equal((await save()).b.meter[archer], 100)
  await ready.click()
  await page.locator('.targeting').waitFor()
  await picture('target')
  await second.click()
  await page.locator('.finish .action:enabled').waitFor()
  await advantage.waitFor()
  const after = (await save()).b
  assert.equal(after.enemies[1].hp, 0)
  assert.equal(after.enemies[0].hp, 8000)
  assert.equal(after.target, 0)
  assert.ok(after.meter[archer] < 100)
  assert.equal(await ready.count(), 0)
  assert.equal(await rituals.count(), 4)
  assert.deepEqual(after.hand, b.hand)

  await key('8')
  await page.locator('.finish .action:enabled').waitFor()
  assert.deepEqual((await save()).b.hand, b.hand.slice(0, 7))
  assert.equal(await page.locator('.flightLayer > *').count(), 0)
  console.log('Eight cards, five rituals, rank slots, affinity, targeting and number keys passed')

  // A normal ritual must not advertise the overdrive execution. Temporary
  // upgrades affect the next cast, but must not change the physical rank.
  const extra = knownBoard(12)
  extra.slots[1].id = 3128
  extra.slots[1].stars = 2
  start(extra)
  const current = extra.b
  const [lead, finisher, support] = extra.slots
  const cast = new Combat(extra)
  current.hand = [cast.card(lead.uid, 0), cast.card(support.uid, 1), cast.card(lead.uid, 0)]
  current.enemies[0].affinity = '星'
  current.turnBuff.upgrade = 1
  current.meter[finisher.uid] = 100
  current.meter[lead.uid] = 80
  await resume(extra)
  await rituals.first().hover()
  assert.equal(await rituals.locator('.ritualName').innerText(), '灯舟 · 仪式')
  assert.match(await rituals.locator('.tooltip').innerText(), /400%/)
  assert.doesNotMatch(await rituals.locator('.tooltip').innerText(), /斩杀/)
  await hand.first().hover()
  assert.match(await hand.first().locator('.tooltip').innerText(), /按 3 阶施放/)
  assert.equal(await hand.first().locator('.cardRank img').count(), 1)

  current.meter[finisher.uid] = 200
  await page.setViewportSize({ width: 1440, height: 810 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => localStorage.removeItem('storm-gambit-open.settings'))
  await resume(extra)
  await rituals.first().hover()
  assert.match(await rituals.locator('.tooltip').innerText(), /斩杀/)
  assert.equal(await rituals.locator('.ritualSeal').innerText(), '超限')
  await picture('empowered')
  // Observe the two retiring faces before the short animation cleans itself up.
  await page.locator('.flightLayer').evaluate((layer) => {
    window.mergeFrames = []
    new MutationObserver(() => {
      if (!layer.querySelector('.joinSpark')) return
      window.mergeFrames.push(
        [...layer.querySelectorAll('.launched')].map((el) => [
          el.inert,
          el.hasAttribute('data-card'),
          el.querySelectorAll('.cardRank img').length,
        ]),
      )
    }).observe(layer, { childList: true })
  })
  await hand.last().dragTo(hand.first())
  await page.locator('.finish .action:enabled').waitFor()
  assert.deepEqual(await page.evaluate(() => window.mergeFrames[0]), [
    [true, false, 1],
    [true, false, 1],
  ])
  assert.equal(await page.locator('.flightLayer > *').count(), 0)
  assert.equal(await hand.count(), 2)
  assert.equal(await hand.first().locator('.cardRank img').count(), 2)
  assert.equal(await rituals.count(), 2)
  assert.deepEqual(failures, [])
  console.log('Normal and empowered ritual text, temporary rank, merge animation and cleanup passed')
} finally {
  await browser.close()
  await server.close()
}
