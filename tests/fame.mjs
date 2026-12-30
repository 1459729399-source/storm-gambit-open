import assert from 'node:assert/strict'
import { newGame, deployBench, draft } from '../src/engine/town.ts'
import { augments } from '../src/data/rules.ts'
import { openClient } from './client-fixture.mjs'

const { output, page, server, browser, resume, fit, click, save, picture, failures } =
  await openClient('fame/')
const artwork = async (selector, expected) => {
  await page
    .locator(selector + ' .fameArt')
    .first()
    .waitFor()
  const actual = await page.locator(selector + ' .fameArt').evaluateAll(async (nodes) => {
    return Promise.all(
      nodes.map(async (node) => {
        const labels = Array.from(node.querySelectorAll('text'), (node) => node.textContent)
        if (node.querySelector('image') || labels.length !== 3 || labels.some((x) => !x))
          throw Error('Missing offline label')
        if (labels[0] !== node.dataset.fame.padStart(2, '0') || !node.getBoundingClientRect().height)
          throw Error('Mismatched card')
        return Number(node.dataset.fame)
      }),
    )
  })
  assert.deepEqual(actual, expected)
}
function offer(ids, wave = 4) {
  const s = newGame(1090)
  deployBench(s)
  s.wave = wave
  assert.ok(draft(s))
  s.choices = ids
  return s
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await artwork('.fameShortcut', [17, 9])
  await picture('title')
  await click('.fameShortcut')
  await artwork('.albumDetail', [9])
  await fit('.albumPages,.albumDetail,.fameAlbum')
  assert.equal(await page.locator('.fameAlbum header .ghost').count(), 0)
  await picture('coverAlbum')
  await page.keyboard.press('Escape')
  assert.equal(await save(), undefined)
  await resume(offer([9, 17, 12]))
  await page.locator('.choice').first().waitFor()
  await artwork('.choice', [9, 17, 12])
  await fit('.choice button,.draft,.choice p')
  await picture('draft')
  await page.locator('.choice .ghost').nth(2).click()
  const changed = await save()
  assert.notEqual(changed.choices[2], 12)
  await resume()
  await artwork('.choice', changed.choices)
  await click('.choice button:first-child')
  await page.locator('.prep').waitFor()
  assert.deepEqual((await save()).buffs, [9])
  await click('.scout:has-text("名人卡")')
  await artwork('.heldFame', [9])
  await click('.heldFame')
  await artwork('.albumDetail', [9])
  await picture('reference')
  await page.locator('.albumDetail .fameArt').screenshot({ path: output + 'inset.png' })
  const before = await save()
  const seen = []
  for (let i = 0; i < 3; i++) {
    await page.locator('.albumPages nav button').nth(i).click()
    const ids = Array.from({ length: [10, 12, 10][i] }, (_, k) => k + [1, 11, 23][i])
    await artwork('.albumCards', ids)
    await fit('.albumPages,.albumCards,.albumCards button,.fameAlbum')
    for (const id of ids) {
      await page.locator('.albumCards button').nth(ids.indexOf(id)).click()
      await artwork('.albumDetail', [id])
      assert.equal(await page.locator('.albumDetail h3').textContent(), augments[id][0])
      assert.equal(await page.locator('.albumDetail p').textContent(), augments[id][1])
      await fit('.albumDetail')
      if ([14, 16, 17, 18, 19, 29].includes(id))
        await page.locator('.albumDetail .fameArt').screenshot({ path: output + 'art' + id + '.png' })
      seen.push(id)
    }
    await picture('rank' + (i + 1))
  }
  assert.deepEqual(seen, augments.map((_, i) => i).slice(1))
  await click('.fameAlbum header .ghost')
  await artwork('.heldFame', [9])
  assert.deepEqual(await save(), before)
  const s = offer([26, 29, 32], 17)
  s.buffs = [9, 18]
  await resume(s)
  await artwork('.choice', s.choices)
  await picture('prism')
  await click('.choice button:first-child')
  await page.locator('.relicList button').nth(1).click()
  await page.locator('.prep').waitFor()
  const chosen = await save()
  assert.deepEqual(chosen.buffs, [9, 18, 26])
  assert.ok(chosen.bag.includes('+BB'))
  await resume()
  await click('.scout:has-text("名人卡")')
  await artwork('.heldFame', chosen.buffs)
  await artwork('.fameStack', chosen.buffs)
  await fit('.scout')
  await fit('.fameBook, .fameBook .body, .heldFame')
  await picture('book')
  // Check the text beside the illustrations as well as the album. Mixed
  // grades exercise all three frames at once in the actual draft dialog.
  const groups = Array.from({ length: 10 }, (_, i) => [1 + i, 11 + i, 23 + i])
  groups.push([21, 22, 9])
  const sizes = [
    [1024, 576],
    [1366, 768],
    [2560, 1080],
  ]
  for (const group of groups) {
    await resume(offer(group, 17))
    await artwork('.choice', group)
    assert.deepEqual(
      await page.locator('.choice h3').allTextContents(),
      group.map((i) => augments[i][0]),
    )
    assert.deepEqual(
      await page.locator('.choice p').allTextContents(),
      group.map((i) => augments[i][1]),
    )
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
      await fit('.draft,.choice,.choice button,.choice p,.choice h3,.choice small')
      const errors = await page.locator('.choice').evaluateAll((choices) =>
        choices.flatMap((choice) => {
          const pieces = [...choice.querySelectorAll('button:first-child > *')].map((e) =>
            e.getBoundingClientRect(),
          )
          const issues = []
          if (pieces.some((a, i) => i && a.top < pieces[i - 1].bottom - 1)) issues.push('overlap')
          for (const b of choice.querySelectorAll('button')) {
            const box = b.getBoundingClientRect()
            if (!b.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)))
              issues.push('blocked')
          }
          return issues
        }),
      )
      assert.deepEqual(errors, [], group + ' at ' + width + 'px ' + errors.join(','))
      if (group[0] === 9) await picture('mixed-' + width)
    }
  }
  assert.equal(new Set(groups.flat()).size, 32)
  assert.deepEqual(failures, [])
  console.log(
    'All 32 offline card labels, grade filters, reroll, relic choice, save round-trip and draft layouts at three widths passed.',
  )
} finally {
  await browser.close()
  await server.close()
}
