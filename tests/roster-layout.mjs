// Stress the actual profile and sale UI with three additional traits per hero.
import assert from 'node:assert/strict'
import { openClient } from './client-fixture.mjs'
import { newGame, sale, getTraits } from '../src/engine/town.ts'
import { heroes, roster } from '../src/engine/model.ts'
import { emblems } from '../src/data/rules.ts'

const { page, server, browser, failures, fit, save, resume, click, key, picture } =
  await openClient('profiles/')
const bad = []
let inspected = 0
try {
  await page.goto(server.resolvedUrls.local[0])
  for (const [k, width] of [1024, 1440, 1920].entries()) {
    await page.setViewportSize({ width, height: (width * 9) / 16 })
    const game = newGame(1212 + k)
    game.level = 11
    game.buffs = [23]
    game.slots = roster.slice(k * 20, k * 20 + 20).map(({ id, traits }, n) => ({
      id,
      uid: game.next++,
      stars: 3,
      freeCopies: (n % 9) + 1,
      equip: Object.keys(emblems)
        .filter((code) => !traits.includes(emblems[code]))
        .slice(0, 3),
    }))
    await resume(game)
    for (const [seat, u] of game.slots.entries()) {
      await click('[data-source="slot:' + seat + '"]')
      const title = heroes[u.id].name
      await page.locator('.sellUnit').waitFor()
      const selector = '.unitPanel .dossier '
      assert.equal(await page.locator(selector + '.heroName h3').innerText(), title)
      assert.equal(await page.locator(selector + '.hex button').count(), getTraits(u).length)
      assert.equal(await page.locator('.sellUnit .coin').innerText(), String(sale(u)))
      await fit(
        '.unitPanel,.unitPanel .manage,.sellUnit,.saleValue, .dossier .heroName, .dossier .attribute, .dossier .hex, .dossier .hex button',
      )
      const errors = await page.locator('.unitPanel').evaluate((el) => {
        const box = (e) => e.getBoundingClientRect()
        const issues = []
        const validChild = (parent, node) => {
          const p = box(parent),
            b = box(node)
          if (b.top < p.top - 1 || b.left < p.left - 1 || b.right > p.right + 1 || b.bottom > p.bottom + 1)
            issues.push([parent.className, node.className, node.innerText?.slice(0, 40)])
        }
        for (const selector of ['.heroName', '.attribute', '.hex', '.sellUnit', '.manage']) {
          const parent = el.querySelector(selector)
          for (const child of parent.children) validChild(parent, child)
        }
        let last = 0
        const details = el.querySelector('.dossier')
        for (const child of details.children) {
          validChild(details, child)
          if (box(child).top < last - 1) issues.push(['overlap', child.className])
          last = box(child).bottom
        }
        if (el.querySelector('.textscroll').clientHeight < 95) issues.push(['little room for skills'])
        return issues
      })
      if (errors.length) bad.push([title, errors])
      if (seat === 0 || seat === 15 || (errors.length && bad.length === 1)) await picture('hero-' + u.id)
      await key('Escape')
      await page.locator('.unitPanel').waitFor({ state: 'detached' })
      inspected++
    }
    assert.deepEqual((await save()).slots, game.slots)
  }
  assert.equal(inspected, roster.length)
  assert.deepEqual(bad, [])
  assert.deepEqual(failures, [])
  console.log(
    inspected,
    'fully equipped profiles, three screen sizes, checked all labels, prices and traits.',
  )
} finally {
  await browser.close()
  await server.close()
}
