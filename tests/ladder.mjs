import assert from 'node:assert/strict'
import fs from 'node:fs'
import { openClient } from './client-fixture.mjs'
import { finishFixture } from './finish-fixture.mjs'
import { newGame, advance } from '../src/engine/town.ts'
import { clearSeeds, eyeLossSeed } from './boards.ts'
import {
  initialLadder,
  earned,
  highSanity,
  validClears,
  standardClears,
  developerClears,
  clearedTotal,
} from '../src/engine/difficulty.ts'

const {
  output,
  page,
  server,
  browser,
  failures,
  key,
  click,
  tap,
  save,
  resume,
  picture,
  fit,
  action,
  peek,
  files,
  unpause,
} = await openClient('ladder/')
page.setDefaultTimeout(26000)
const seeds = clearSeeds
const json = (s) => JSON.parse(JSON.stringify(s))
let expected = initialLadder
const ledger = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), standardClears)
const progress = []
async function check() {
  await page.waitForFunction(
    ([key, want]) => {
      const v = JSON.parse(localStorage.getItem(key))
      return v && v.highest === want.highest && v.won === want.won && v.eye === want.eye
    },
    [standardClears, expected],
    { timeout: 4500 },
  )
  const recorded = await ledger()
  assert.ok(validClears(recorded))
  assert.deepEqual(recorded, expected)
}
const selected = async () =>
  Number(await page.locator('.difficultyList [aria-pressed="true"]').getAttribute('data-rank'))
const verifyPicker = async () => {
  await page.locator('.difficultyList').waitFor()
  assert.equal(await page.locator('.difficultyList button').count(), 20)
  assert.equal(await page.locator('[data-locked="false"]').count(), expected.highest + 1)
  assert.equal(await page.locator('[data-passed="true"]').count(), clearedTotal(expected))
  assert.equal(
    await page.locator('[data-eye="true"]').count(),
    expected.eye.toString(2).replaceAll('0', '').length,
  )
  await fit('.difficultyDetail,.rankStats,.rankPerks,.edict .actions')
}
// Only supply the auto-save from a full simulated campaign, one click before settlement.
// No setup or test helper writes to the unlock record.
async function complete(rank, seed = seeds[rank - 1]) {
  const id = rank - 1
  assert.ok(id <= expected.highest, 'Locked rank ' + rank)
  const { reward, won } = finishFixture(seed, rank)
  await resume(reward)
  if (expected.won) await check()
  else assert.equal(await ledger(), null)
  await tap('本局结算')
  await page.locator('.ending.won').waitFor()
  assert.deepEqual(await save(), json(won))
  expected = earned(id, expected, highSanity(won))
  await check()
  assert.equal(await page.locator('.enterEye').count(), Number(rank >= 5))
  await fit('.ending>div,.ending .actions,.rankBadges,.eyeInvitation')
  const row = {
    rank,
    seed,
    sanity: won.sanity,
    highest: expected.highest + 1,
    cleared: clearedTotal(expected),
  }
  progress.push(row)
  console.log('Passed', rank, 'sanity', row.sanity, 'highest', row.highest, 'cleared', row.cleared)
  return won
}
async function challenge(won, win, store) {
  const id = won.difficulty
  await click('.enterEye')
  await page.locator('.auto').waitFor()
  const entered = await save()
  assert.equal(entered.b.enemies[0].name, '风眼之主')
  assert.deepEqual(entered.eyeOrigin, json(won))
  if (store) {
    await picture('eye-battle')
    await files()
    await action(1, '保存')
    assert.deepEqual((await peek(1)).game, entered)
    await picture('eye-save')
    await unpause()
    await resume()
    assert.deepEqual(await save(), entered)
  }
  const speed = '.auto button:nth-child(2)'
  await click(speed)
  await click(speed)
  assert.equal(await page.locator(speed).innerText(), '4×')
  await click('.auto button:first-child')
  await page.locator('.eyeResult').waitFor({ timeout: 85000 })
  assert.equal((await save()).reward.win, win)
  expected = earned(id, expected, highSanity(won), win)
  await check()
  await fit('.eyeResult>div,.eyeResult .actions')
  await picture(win ? 'eye-win' : 'eye-fail')
  await resume()
  await page.locator('.eyeResult').waitFor()
  await check()
  await tap('返回通关结算')
  await page.locator('.rankBadges').waitFor()
  const returned = await save()
  assert.equal(returned.flags.eye, win ? 1 : -1)
  delete returned.flags.eye
  assert.deepEqual(returned, json(won))
  await check()
  assert.equal(await page.locator('.enterEye').count(), 0)
  progress.push({ rank: id + 1, eye: win, highest: expected.highest + 1 })
  console.log('Eye', win ? 'win' : 'loss', 'highest', expected.highest + 1)
}
async function tryNext(rank) {
  await click('.nextRank')
  await verifyPicker()
  assert.equal(await selected(), rank)
  await tap('确认启程')
  assert.equal((await save()).difficulty, rank - 1)
  await check()
}
try {
  await page.goto(server.resolvedUrls.local[0])
  await tap('玩法指南')
  await click('.guide .tabs button:nth-child(2)')
  await fit('.guide,.guide .split,.guide article')
  await picture('guide')
  const chapters = await page.locator('.guide .tabs button').count()
  assert.ok(chapters >= 8)
  for (let n = 2; n < chapters; n++) {
    await tap('下一页')
    await fit('.guide,.guide .split,.guide article')
  }
  await tap('合上指南')
  await tap('开始弈局')
  await verifyPicker()
  assert.equal(await selected(), 1)
  await click('[data-rank="20"]')
  assert.ok(await page.locator('.edict .action').isDisabled())
  await picture('locked20')
  const developer = page.getByRole('button', { name: /开发者/ })
  await click('.laws button:nth-child(2)')
  await developer.click()
  assert.equal(await selected(), 20)
  assert.ok(await page.locator('.edict .action').isEnabled())
  assert.equal(await page.locator('[data-locked="false"]').count(), 20)
  assert.equal(await page.locator('[data-passed="true"], [data-eye="true"]').count(), 0)
  assert.equal(await ledger(), null)
  await fit('.developerRanks,.edict header,.edict .actions')
  await picture('developer20')
  await tap('确认启程')
  const skipped = await save()
  assert.equal(skipped.difficulty, 19)
  assert.equal(skipped.sanity, 58)
  assert.equal(skipped.bans.length, 4)
  assert.equal(skipped.edict, 1)
  await page.reload()
  await tap('新弈局')
  await page.getByRole('button', { name: '开启新弈局' }).click()
  assert.equal(await developer.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('[data-locked="false"]').count(), 20)
  await developer.click()
  await verifyPicker()
  assert.ok(await page.locator('.edict .action').isDisabled())
  assert.deepEqual(await save(), skipped)
  assert.equal(await ledger(), null)
  await developer.click()
  await resume(finishFixture(seeds[19], 20).reward)
  await tap('本局结算')
  await page.locator('.ending.won').waitFor()
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.won === 1 << 19, developerClears)
  assert.equal(await ledger(), null)
  await page.reload()
  await tap('新弈局')
  await click('.confirm .action')
  assert.equal(await page.locator('[data-rank="20"]').getAttribute('data-passed'), 'true')
  await developer.click()
  await verifyPicker()
  assert.equal(await ledger(), null)
  await click('.returnRank')
  assert.equal(await selected(), 1)
  await tap('确认启程')
  assert.equal((await save()).difficulty, 0)
  await complete(1)
  await tryNext(3)
  await complete(3)
  await tryNext(5)

  const draft = newGame(879, 0, 4)
  draft.wave = 4
  await resume(draft)
  await page.locator('.prismOffer').waitFor()
  await picture('draft')
  await click('.choice:nth-child(2) .ghost')
  assert.ok((await save()).choices[1] > 22)
  await resume()
  assert.equal(await page.locator('.prismOffer').count(), 0)
  assert.equal(await page.locator('.choice.prism').count(), 1)
  await picture('prism')

  const failed = await complete(5, eyeLossSeed)
  await challenge(failed, false, false)
  assert.equal(expected.highest, 6)
  await tap('无尽模式')
  const endless = json(failed)
  advance(endless)
  const continued = await save()
  assert.equal(continued.wave, 26)
  assert.equal(continued.flags.eye, -1)
  delete continued.flags.eye
  assert.deepEqual(continued, json(endless))

  const fifth = await complete(5)
  await picture('invitation')
  await challenge(fifth, true, true)
  assert.equal(expected.highest, 7)
  await picture('bonus')
  await click('.nextRank')
  await verifyPicker()
  assert.equal(await selected(), 8)
  assert.equal(await page.locator('[data-rank="2"]').getAttribute('data-passed'), 'false')
  assert.equal(await page.locator('[data-rank="5"]').getAttribute('data-eye'), 'true')
  await picture('eight')
  await tap('确认启程')
  await files()
  await action(1, '读取')
  await tap('确认读取')
  assert.ok((await save()).eyeOrigin)
  await check()
  console.log('Reading earlier mid-fight slot kept the later unlocks and medal')

  for (const rank of [8, 10, 12, 14, 15, 16, 17, 18, 19, 20]) {
    assert.equal(expected.highest + 1, rank)
    await complete(rank)
    if (rank < 20) await tryNext(Math.min(20, rank + (rank < 14 ? 2 : 1)))
  }
  await picture('twenty')
  await click('.nextRank')
  await verifyPicker()
  assert.equal(await selected(), 2)
  await key('Escape')
  for (const rank of [2, 4, 6, 7, 9, 11, 13]) {
    assert.equal(expected.highest, 19)
    await complete(rank)
  }
  assert.equal(expected.won, 2 ** 20 - 1)
  assert.equal(expected.eye, 16)
  await page.getByText('全部 20 档难度已通关').waitFor()
  await picture('all-won')
  await page.reload()
  await tap('新弈局')
  await click('.confirm .action')
  await verifyPicker()
  assert.equal(await selected(), 20)
  await picture('all-trophies')
  await check()
  assert.deepEqual(failures, [])
  fs.writeFileSync(output + 'progress.json', JSON.stringify({ progress, final: expected }, null, 2) + '\n')
  console.log('Ladder passed from blank profile through rank 20 and all 20 real trophies')
} catch (err) {
  await picture('failure').catch(() => {})
  console.log('record', await ledger(), 'expected', expected, 'issues', failures.slice(0, 3))
  throw err
} finally {
  await browser.close()
  await server.close()
}
