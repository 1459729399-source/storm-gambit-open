// UI-only run from a reproducible, untouched seed. All purchases, drags,
// combinations, selections and battle commands run through public controls.
import { preview } from 'vite'
import { executable, meta } from '../tools/client.mjs'
import path from 'node:path'
import fs from 'node:fs'
import { chromium, _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { newGame } from '../src/engine/town.ts'
import { clearSeeds, retrySeed } from './boards.ts'
import { giftDecision, playRun, canAutoCombine, frontSwap, adjustsFront } from './play-run.ts'
import { standardClears, difficulties, unlockTarget, highSanity } from '../src/engine/difficulty.ts'
import { heroes, front, units } from '../src/engine/model.ts'
const desktop = process.argv.includes('--desktop')
const challenge = process.argv.includes('--challenge')
const finalTier = process.argv.includes('--final')
const standard = process.argv.includes('--standard')
const levelArg = process.argv.find((v) => v.startsWith('--rank='))
const difficulty = levelArg
  ? Number(levelArg.slice(7)) - 1
  : finalTier
    ? 19
    : challenge
      ? 10
      : standard
        ? 5
        : 0
assert.ok(Number.isInteger(difficulty) && difficulty >= 0 && difficulty < difficulties.length)
if (challenge) assert.equal(difficulty, 10)
const seed = Number(process.env.SEED || (challenge ? retrySeed : clearSeeds[difficulty]))
const reducedMotion = process.env.FULL_MOTION ? 'no-preference' : 'reduce'
const flags = ['--mute-audio', ...(process.env.STORM_CANVAS ? ['--disable-gpu', '--disable-webgl'] : [])]

async function openCampaign() {
  if (desktop) {
    fs.mkdirSync('.cache', { recursive: true })
    const profile = fs.mkdtempSync(path.resolve('.cache', 'qa-campaign-'))
    const app = await electron.launch({
      executablePath: path.resolve(process.env.STORM_EXE || executable),
      args: ['--smoke-test', '--user-data-dir=' + profile, ...flags],
      timeout: 30000,
    })
    try {
      const [folder, version] = await app.evaluate(({ app }) => [app.getPath('userData'), app.getVersion()])
      assert.equal(path.resolve(folder).toLowerCase(), profile.toLowerCase())
      assert.equal(version, meta.version)
      const page = await app.firstWindow({ timeout: 18000 })
      await page.waitForURL('storm://game/index.html')
      await page.waitForLoadState()
      await page.emulateMedia({ reducedMotion })
      assert.equal(await page.evaluate(() => localStorage.getItem('storm-gambit-open.run.v1')), null)
      // The first load precedes emulateMedia. Reread platform preferences on reload in this empty profile.
      await page.evaluate(() => localStorage.removeItem('storm-gambit-open.settings'))
      console.log('Packaged client', version, 'isolated empty profile')
      return { page, start: () => page.reload(), close: () => app.close() }
    } catch (err) {
      await app.close()
      throw err
    }
  }
  const server = await preview({
    build: { outDir: process.env.STORM_DIST || 'dist' },
    preview: {
      host: '127.0.0.1',
      port: Number(process.env.PREVIEW_PORT) || 0,
      strictPort: true,
      open: false,
    },
  })
  let browser
  const close = async () => {
    try {
      await browser?.close()
    } finally {
      await server.close()
    }
  }
  try {
    browser = await chromium.launch({
      channel: process.env.STORM_BROWSER || (process.platform === 'win32' ? 'msedge' : undefined),
      headless: true,
      args: process.env.STORM_CANVAS ? flags : [...flags, '--enable-unsafe-swiftshader'],
    })
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion })
    return { page, start: () => page.goto(server.resolvedUrls.local[0]), close }
  } catch (err) {
    await close()
    throw err
  }
}
const { page: p, start, close } = await openCampaign()
const issues = []
p.setDefaultTimeout(desktop ? 35000 : 18000)
if (desktop)
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) issues.push('External request')
  })
p.on('pageerror', (e) => {
  if (!issues.length) console.error(e.stack || e.message)
  issues.push(e.message.slice(0, 160))
})
p.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) issues.push(m.text().slice(0, 200))
})
p.on('response', (r) => {
  if (r.status() >= 400) issues.push(r.status() + ' ' + r.url())
})
const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('storm-gambit-open.run.v1')))
const output =
  (process.env.STORM_EVIDENCE || 'artifacts/' + meta.version) +
  (desktop ? '/desktop' : '') +
  '/rank-' +
  difficulties[difficulty].number +
  (process.env.STORM_CANVAS ? '/canvas/' : '/')
fs.mkdirSync(output, { recursive: true })
const shot = async (name) => {
  await p.mouse.move(15, 161)
  await p.waitForTimeout(510)
  await p.screenshot({ path: output + 'run-' + name + '.jpg', quality: 92, timeout: 60000 })
}
const click = (selector) => p.locator(selector).first().click()
const tap = (name) => p.getByText(name, { exact: true }).first().click()
const press = async (key) => {
  await p.keyboard.press(key)
  return state()
}
async function drag(i, j) {
  const a = await p.locator('[data-source="slot:' + i + '"]').boundingBox()
  const b = await p.locator('[data-spot="slot:' + j + '"]').boundingBox()
  assert.ok(a && b)
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await p.mouse.down()
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 })
  await p.mouse.up()
}
try {
  await p.addInitScript(
    ([stage, key]) => {
      if (!localStorage.getItem('storm-gambit-open.run.v1')) {
        if (stage.difficulty)
          localStorage.setItem(
            key,
            JSON.stringify({ highest: stage.difficulty, won: 2 ** stage.difficulty - 1, eye: 0 }),
          )
        localStorage.setItem('storm-gambit-open.run.v1', JSON.stringify(stage))
      }
    },
    [newGame(seed, 0, difficulty), standardClears],
  )
  await start()
  await tap('继续弈局')
  assert.equal(await p.locator('.bench .has').count(), 3)
  await tap('一键上阵')
  await p.locator('[data-loaded="3"]').waitFor({ state: 'attached' })
  const renderer = await p.locator('.pixi').first().getAttribute('data-renderer')
  console.log('Campaign renderer', renderer)
  if (process.env.STORM_CANVAS) {
    assert.equal(renderer, 'canvas')
    assert.equal(await p.locator('.pixi').first().getAttribute('data-mode'), 'type')
  }
  let s = await state()
  assert.equal(s.difficulty, difficulty)
  let claims = 0,
    retries = 0
  const progress = []
  const claimAll = async () => {
    for (let guard = 0; s.discoveries?.length; guard++) {
      assert.ok(guard < 50)
      const choice = giftDecision(s)
      const tray = p.locator('.discoveries')
      await tray.waitFor()
      if (!claims) await shot('discovery')
      if (choice.sale >= 0) {
        const origin = await p.locator('[data-source="slot:' + choice.sale + '"]').boundingBox()
        await p.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2)
        await p.mouse.down()
        await p.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2 + 25, { steps: 3 })
        const dest = await p.locator('[data-spot="sell"]').boundingBox()
        await p.mouse.move(dest.x + dest.width / 2, dest.y + dest.height / 2, { steps: 5 })
        await p.mouse.up()
        s = await state()
        continue
      }
      const originalShop = s.shop
      const gold = s.gold
      const serial = s.discoveries[0].serial
      if (claims % 2 === 0) await tray.locator('button').nth(choice.index).click()
      else await press('Digit' + (choice.index + 1))
      claims++
      s = await state()
      assert.deepEqual(s.shop, originalShop)
      assert.equal(s.gold, gold)
      assert.notEqual(s.discoveries?.[0]?.serial, serial)
      const index = s.slots.findIndex((u, i) => i >= 11 && u?.id === choice.id)
      if (index >= 0 && units(s).length < s.level) {
        const place = s.slots.findIndex((u, i) => i !== 4 && !u)
        await drag(index, place)
        s = await state()
        assert.equal(s.slots[place]?.id, choice.id)
      }
    }
  }
  const levels = new Set()
  while ((s.phase === 'prep' || s.phase === 'draft') && s.wave <= 25 && s.history.length < 60) {
    if (s.phase === 'draft') {
      levels.add(s.wave)
      await shot('draft-' + s.wave)
      const item = s.choices[0]
      await click('.choiceList .choice button')
      if (item === 26) await click('.relicList button')
      s = await state()
      assert.equal(s.phase, 'prep')
    }
    await claimAll()
    const reserve = s.wave <= 4 ? 4 : 10
    for (let k = 0; k < 3 && s.gold >= reserve + 4 && s.level < 10; k++) s = await press('KeyF')
    for (let r = 0; r < 3; r++) {
      for (let j = 0; j < 5; j++) {
        const id = s.shop[j]
        if (!id) continue
        const owned = units(s, 0, 20).filter((u) => u.id === id)
        if (
          (units(s).length < s.level || (owned.length && !owned.find((v) => v.stars === 3))) &&
          s.gold >= heroes[id].cost
        ) {
          s = await press('Digit' + (j + 1))
          await claimAll()
          const idx = s.slots.findIndex((u, k) => k >= 11 && u?.id === id)
          if (idx >= 0 && units(s).length < s.level) {
            const place = s.slots.findIndex((u, k) => k !== 4 && !u)
            await drag(idx, place)
            s = await state()
            assert.equal(s.slots[place]?.id, id)
          }
        }
      }
      if (s.gold > reserve + 8 && r < 2) s = await press('KeyD')
    }
    while (canAutoCombine(s)) {
      await click('.cabinet')
      const wanted = s.bag.slice(0, 2).sort().join('')
      await click('[data-recipe="' + wanted + '"] .makeGear')
      assert.equal((await state()).bag[0], wanted === 'HH' ? s.bag[2] : wanted)
      s = await state()
      const u = front(s).find((v) => v.equip.length < 3)
      if (s.bag[0]?.length === 2 && u) {
        await p
          .locator('.wearers button')
          .nth(units(s, 0, 20).findIndex((v) => v.uid === u.uid))
          .click()
      }
      await click('[aria-label="关闭"]')
      s = await state()
    }
    if (adjustsFront(difficulty)) {
      const swap = frontSwap(s)
      if (swap) {
        const uid = s.slots[swap[0]].uid
        await drag(...swap)
        s = await state()
        assert.equal(s.slots[swap[1]]?.uid, uid)
      }
    }
    if (s.wave % 5 === 0) await shot('prep-' + s.wave)
    await tap('开始战斗')
    s = await state()
    assert.equal(s.phase, 'fight')
    if (s.wave % 5 === 0) {
      await p
        .locator('[data-loaded="' + (front(s).length + s.b.enemies.length) + '"]')
        .waitFor({ state: 'attached' })
      assert.equal(
        await p
          .locator('.toast')
          .filter({ hasText: /合成成功|升至等级|收录名人卡/ })
          .count(),
        0,
      )
      await shot('boss-' + s.wave)
    }
    if (s.phase === 'fight' && s.wave === 1) {
      await click('.auto button:nth-child(2)')
      await click('.auto button:nth-child(2)')
      await click('.auto button:first-child')
    }
    await p.locator('.reward').waitFor({ timeout: desktop ? 180000 : 85000 })
    s = await state()
    console.log(
      'Wave',
      s.wave,
      'Lv',
      s.level,
      'HP',
      s.sanity,
      'turns',
      s.b.turn,
      'win',
      s.reward.win,
      'issues',
      issues.length,
    )
    progress.push({
      wave: s.wave,
      level: s.level,
      sanity: s.sanity,
      turns: s.b.turn,
      win: s.reward.win,
      claims,
    })
    if (s.wave === 25) await shot('end')
    const retry = (difficulty >= 10 || s.wave === 25) && s.wave % 5 === 0 && !s.reward.win && s.sanity > 0
    if (retry && !retries) await shot('retry')
    const wave = s.wave
    await click('.settlement .action')
    s = await state()
    if (retry) {
      ++retries
      assert.equal(s.wave, wave)
      assert.equal(s.phase, 'prep')
      if (retries === 1) await shot('try-again')
    }
    assert.deepEqual(issues, [])
  }
  console.log('Free recruits', claims)
  assert.equal(claims, s.flags.discoveries || 0)
  assert.deepEqual([...levels], [4, 12, 17])
  assert.equal(s.phase, 'won')
  const expected = playRun(seed, undefined, difficulty)
  assert.deepEqual(s.history, expected.history)
  assert.deepEqual(s.accounts, expected.accounts)
  assert.equal(s.sanity, expected.sanity)
  assert.equal(claims, expected.flags.discoveries || 0)
  await p.waitForFunction(
    ([k, mask]) => JSON.parse(localStorage.getItem(k))?.won === mask,
    [standardClears, 2 ** (difficulty + 1) - 1],
  )
  if (challenge) {
    if (seed === retrySeed) assert.equal(retries, 1)
    await p.locator('.clearUnlock').waitFor()
  }
  await shot('win')
  await tap('主线历程')
  await tap('历次战果')
  await p.locator('.routeLedger').waitFor()
  assert.equal(await p.locator('.routeLedger button').count(), s.history.length)
  const rewards = s.history.filter((r) => r.prize).length
  if (s.wins === 25 && s.history.length === 25) assert.equal(rewards, 15)
  console.log('Full chronicle', s.history.length, 'battles', rewards, 'choices')
  await shot('chronicle')
  await p.keyboard.press('Escape')
  await tap('无尽模式')
  s = await state()
  assert.equal(s.wave, 26)
  assert.equal(s.phase, 'prep')
  await shot('endless')
  await p.reload()
  await tap('新弈局')
  await click('.confirm .action')
  const nextId = unlockTarget(difficulty, highSanity(expected))
  assert.equal(
    await p.locator('.difficultyList button[aria-pressed="true"]').getAttribute('data-difficulty'),
    String(nextId),
  )
  assert.equal(await p.locator('.difficultyList button[data-locked="false"]').count(), nextId + 1)
  assert.equal(await p.locator('.difficultyList [data-passed="true"]').count(), difficulty + 1)
  if (!desktop) await shot('unlock')
  await tap('确认启程')
  const nextRun = await state()
  assert.equal(nextRun.difficulty, nextId)
  assert.equal(nextRun.sanity, difficulties[nextId].sanity)
  console.log(
    'Boss retries',
    retries,
    'cleared rank',
    difficulty + 1,
    'after reload started rank',
    nextId + 1,
  )
  fs.writeFileSync(
    output + 'run-data.json',
    JSON.stringify(
      {
        version: meta.version,
        renderer,
        desktop,
        seed,
        difficulty,
        retries,
        claims,
        rewards,
        next: s.wave,
        progress,
      },
      null,
      2,
    ) + '\n',
  )
  assert.deepEqual(issues, [])
  console.log('Reached endless mode with', s.wins, 'wins. UI errors', issues.length)
} catch (e) {
  await shot('error').catch(() => {})
  console.error('Wave', (await state())?.wave, issues.slice(0, 3))
  throw e
} finally {
  await close()
}
