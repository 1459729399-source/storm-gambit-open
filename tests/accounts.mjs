import assert from 'node:assert/strict'
import { openClient } from './client-fixture.mjs'
import { newGame, advance, deployBench, buy, experience, refresh } from '../src/engine/town.ts'
import { start, Combat } from '../src/engine/battle.ts'
import { balanceSheet } from '../src/engine/economy.ts'
import { casualPrep } from './play-run.ts'
import { retrySeed } from './boards.ts'
import { manage, takeLoot } from '../tools/strategies.ts'

const { page, browser, server, picture, fit, click, key, resume, save, failures } =
  await openClient('accounts/')
function finish(s) {
  start(s)
  for (let n = 0; s.phase === 'fight'; n++) {
    assert.ok(n < 700)
    new Combat(s).auto()
  }
  assert.equal(s.phase, 'reward')
}
const value = (source) =>
  page
    .locator('.transactions [data-source="' + source + '"] b')
    .innerText()
    .then(Number)
async function checkRows(selector) {
  const list = page.locator(selector)
  const clipped = await list.evaluateAll((rows) =>
    rows
      .filter((r) => r.scrollWidth > r.clientWidth + 2 || r.scrollHeight > r.clientHeight + 2)
      .map((r) => r.innerText),
  )
  assert.deepEqual(clipped, [])
  for (const row of [list.last(), list.first()]) {
    await row.scrollIntoViewIfNeeded()
    assert.ok(
      await row.evaluate((r) => {
        const a = r.getBoundingClientRect(),
          p = r.parentElement.getBoundingClientRect()
        return (
          a.top >= p.top - 1 && a.bottom <= p.bottom + 1 && a.left >= p.left - 1 && a.right <= p.right + 1
        )
      }),
    )
  }
}
const verify = async () => {
  await page.locator('.accounts').waitFor()
  await fit('.accounts,.accountBody,.accountBody article,.accountBody article header,.transactions,.totals')
  await checkRows('.accountList button')
  const invalid = await page
    .locator('.accountList img,.accountBody article img')
    .evaluateAll(async (imgs) => {
      await Promise.all(imgs.map((img) => img.decode()))
      return imgs.filter((e) => !e.naturalWidth).length
    })
  assert.equal(invalid, 0)
}
try {
  await page.goto(server.resolvedUrls.local[0])
  const fresh = newGame(96)
  deployBench(fresh)
  await resume(fresh)
  await click('.openLedger')
  await verify()
  assert.equal((await save()).accounts, undefined)
  await key('Escape')
  await key('f')
  await key('d')
  await click('.openLedger')
  await verify()
  assert.equal(await value('xp'), -4)
  assert.equal(await value('roll'), -2)
  await picture('prep')
  await key('Escape')
  const s = newGame(96)
  deployBench(s)
  experience(s)
  refresh(s)
  buy(s, 0)
  finish(s)
  await resume(s)
  await click('.revenue')
  await verify()
  assert.equal(await value('base'), s.reward.base)
  assert.match(await page.locator('.accountBody footer').innerText(), /离开结算页/)
  await key('Escape')
  await click('.settlement .ghost')
  const n = s.b.stats
  await page.locator('.report .foeSummary').waitFor()
  assert.equal(await page.locator('.damageRow img').count(), Object.keys(s.b.damage).length)
  const text = await page.locator('.foeSummary').innerText()
  assert.ok(text.includes('攻击 ' + n.foeAttacks + ' 次') && text.includes('防御 ' + n.foeGuards + ' 次'))
  await fit('.report,.foeSummary,.damageRow')
  await picture('battle')
  await key('Escape')
  await page.locator('.prizeTray button').nth(1).click()
  await click('.settlement .action')
  await click('.openLedger')
  await click('[data-account="0"]')
  await verify()
  assert.equal(await value('award'), 4)
  assert.equal((await save()).gold, balanceSheet((await save()).accounts[0]).closing)
  await picture('claim')
  await key('Escape')
  await resume()
  await key('m')
  await click('.routeFoot button[aria-pressed]')
  await click('.moneyHistory')
  await verify()
  await click('[data-account="0"]')
  assert.equal(await value('award'), 4)
  await key('Escape')
  await page.locator('.routeLedger').waitFor()
  await key('Escape')
  const legacy = await save()
  delete legacy.accounts
  await resume(legacy)
  await click('.openLedger')
  await click('[data-account="0"]')
  await page.locator('.earlier').waitFor()
  assert.deepEqual(await save(), legacy)
  await key('Escape')
  const long = newGame(retrySeed, 0, 10)
  deployBench(long)
  for (let n = 0; long.wave <= 25 && (long.phase === 'prep' || long.phase === 'draft'); n++) {
    assert.ok(n < 32)
    casualPrep(long)
    finish(long)
    advance(long)
  }
  assert.equal(long.history.length, 26)
  assert.equal(long.phase, 'won')
  advance(long)
  await page.setViewportSize({ width: 1024, height: 576 })
  await resume(long)
  await click('.openLedger')
  await verify()
  assert.equal(await page.locator('.accountList button').count(), 27)
  const repeat = long.history.findIndex((r, i) => i > 0 && long.history[i - 1].stage === r.stage)
  assert.ok(repeat > 0)
  for (const i of [repeat - 1, repeat]) {
    await click('[data-account="' + i + '"]')
    const record = balanceSheet(long.accounts[i])
    assert.ok((await page.locator('.accountBody h3').innerText()).endsWith('' + record.closing))
  }
  await picture('retry')
  await key('Escape')
  await key('m')
  await click('.routeFoot button[aria-pressed]')
  await fit('.routeLedger')
  await checkRows('.routeLedger>div>button')
  await picture('history')
  assert.deepEqual(await save(), long)
  // Replay a naturally occurring four-digit wallet from a fresh N1 game.
  // Leaving the store untouched in endless mode should still allow the
  // player to inspect interest and select earlier waves without spending.
  const saver = newGame(186394, 2, 0)
  deployBench(saver)
  while (saver.wave <= 62) {
    assert.ok(['prep', 'draft'].includes(saver.phase))
    assert.ok(saver.history.length < 63)
    const bank = saver.wave > 25
    manage(saver, 'rush', bank)
    finish(saver)
    takeLoot(saver, 'rush', bank)
    advance(saver)
    if (saver.phase === 'won') advance(saver)
  }
  assert.equal(saver.gold, 1023)
  assert.equal(saver.accounts[61].opening, 998)
  await resume(saver)
  assert.equal(await page.locator('.openLedger strong').innerText(), '1023')
  assert.match(await page.locator('.openLedger small').innerText(), /\+10/)
  await fit('.cashdesk,.money,.money .openLedger')
  await picture('banked')
  await click('.openLedger')
  await verify()
  assert.equal(await page.locator('.accountList button').count(), 63)
  await click('[data-account="61"]')
  assert.match(await page.locator('.accountBody h3').innerText(), /1,023$/)
  assert.equal(await value('interest'), 10)
  assert.equal(await value('treasury'), 5)
  await picture('thousand')
  await click('[data-account="24"]')
  assert.ok((await page.locator('.accountBody h3').innerText()).endsWith('14'))
  assert.deepEqual(await save(), saver)
  assert.deepEqual(failures, [])
  console.log(
    'Ledger, battle actions, delayed payout, old record, N11 retry, map and N1 four-digit balance passed.',
  )
} finally {
  await browser.close()
  await server.close()
}
