import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { meta } from '../tools/client.mjs'
import { decodeSave } from '../src/engine/archive.ts'
import { manualKey } from '../src/engine/saves.ts'

/** Fresh browser storage and production build. Save fixtures never touch the installed game. */
export async function openClient(folder = '') {
  const output = (process.env.STORM_EVIDENCE || 'artifacts/' + meta.version) + '/' + folder
  fs.mkdirSync(output, { recursive: true })
  const server = await preview({
    build: { outDir: process.env.STORM_DIST || 'dist' },
    // On Windows a randomly allocated port may be blocked by Chromium (e.g. 6668).
    // Vite takes the next available local port when other suites are already running.
    preview: { host: '127.0.0.1', port: 4173, strictPort: false, open: false },
  })
  const browser = await chromium.launch({
    channel: process.env.STORM_BROWSER || (process.platform === 'win32' ? 'msedge' : undefined),
    headless: true,
    args: ['--mute-audio', '--disable-webgl', '--disable-gpu'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(16000)
  const failures = [],
    sounds = new Set()
  page.on('pageerror', (e) => failures.push(e.message.slice(0, 220)))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) failures.push(m.text().slice(0, 240))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) failures.push(r.url())
    if (r.url().endsWith('.mp3')) sounds.add(r.url().split('/').pop())
  })
  const key = (k) => page.keyboard.press(k)
  const click = (q) => page.locator(q).first().click()
  const tap = (text) => page.getByText(text, { exact: true }).first().click()
  const save = () =>
    page.evaluate(() => localStorage.getItem('storm-gambit-open.run.v1')).then((raw) => decodeSave(raw))
  const resume = async (game) => {
    if (game)
      await page.evaluate((game) => localStorage.setItem('storm-gambit-open.run.v1', JSON.stringify(game)), game)
    await page.reload()
    await tap('继续弈局')
  }
  const picture = async (name) => {
    await page.mouse.move(3, 150)
    await page.waitForTimeout(390)
    await page.screenshot({ path: output + name + '.jpg', quality: 94 })
  }
  async function fit(q) {
    const over = await page.locator(q).evaluateAll(async (list) => {
      // Entrance keyframes translate shop cards 18px for up to 250ms, even on
      // the first reduced-motion frame. Measure layout after the real animation.
      await document.fonts.ready
      const arrivals = new Set(
        list
          .flatMap((node) => node.getAnimations({ subtree: true }))
          .filter((effect) => effect.animationName === 'arrive'),
      )
      await Promise.allSettled([...arrivals].map((effect) => effect.finished))
      return list
        .filter((e) => {
          const rect = e.getBoundingClientRect()
          return (
            rect.top < -0.5 ||
            rect.bottom > innerHeight + 0.5 ||
            rect.left < -0.5 ||
            rect.right > innerWidth + 0.5 ||
            e.scrollWidth > e.clientWidth + 3 ||
            e.scrollHeight > e.clientHeight + 4
          )
        })
        .map((e) => [
          e.className,
          e.innerText.slice(0, 40),
          e.scrollHeight,
          e.clientHeight,
          e.scrollWidth,
          e.clientWidth,
        ])
    })
    assert.deepEqual(over, [])
  }

  const slot = (index) => page.locator('[data-save-slot="' + index + '"]')
  const action = (index, name) => slot(index).getByRole('button', { name, exact: true }).click()
  const peek = (index) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), manualKey(index))
  const files = async () => {
    await key('Escape')
    await tap('存档与读档')
    await page.locator('.saveDesk').waitFor()
  }
  const unpause = async () => {
    await key('Escape')
    await page.locator('.pauseMenu').waitFor()
    await key('Escape')
    await page.locator('.pauseMenu').waitFor({ state: 'detached' })
  }

  return {
    output,
    page,
    server,
    browser,
    failures,
    sounds,
    key,
    click,
    tap,
    save,
    resume,
    picture,
    fit,
    slot,
    action,
    peek,
    files,
    unpause,
  }
}
