import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
let browser
try {
  const url = server.resolvedUrls.local[0]
  const origin = new URL(url).origin
  browser = await chromium.launch({
    channel: process.env.STORM_BROWSER || (process.platform === 'win32' ? 'msedge' : undefined),
    headless: true,
    args: process.env.STORM_CANVAS
      ? ['--disable-webgl', '--disable-webgl2']
      : ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
    reducedMotion: 'no-preference',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.route(/^https?:/, (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) {
      errors.push('Off-site request: ' + request.origin)
      return route.abort()
    }
    return route.continue()
  })
  page.setDefaultTimeout(15000)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const photo = async (name) => {
    if (process.env.STORM_SCREENSHOTS) await page.screenshot({ path: 'artifacts/smoke/' + name + '.png' })
  }
  const checkImages = async () => {
    const broken = await page.evaluate(async () => {
      const images = [...document.images].filter((i) => i.getBoundingClientRect().width)
      await Promise.allSettled(images.map((i) => i.decode()))
      return images.filter((i) => i.isConnected && !i.naturalWidth).map((i) => i.src.slice(0, 55))
    })
    assert.deepEqual(broken, [])
  }
  await page.goto(url)
  await page.getByText('开始弈局', { exact: true }).waitFor()
  await photo('home')
  await page.getByText('开始弈局', { exact: true }).click()
  await button('确认启程').click()
  assert.equal(await page.locator('.bench .has').count(), 3)
  await button('一键上阵').click()
  await page.locator('.pixi[data-loaded="3"]').waitFor({ state: 'attached' })
  const renderer = await page.locator('.pixi').first().getAttribute('data-renderer')
  assert.ok(['webgl', 'canvas'].includes(renderer), renderer)
  if (process.env.STORM_CANVAS) assert.equal(renderer, 'canvas')
  await checkImages()
  await photo('prep')
  await button('开始战斗').click()
  await button('结束回合').waitFor()
  await page.waitForFunction(() => !!document.querySelector('.pixi') && [...document.images].length > 0)
  await checkImages()
  await photo('combat')
  assert.equal(
    await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('storm-gambit.'))),
    false,
  )
  await page.reload()
  await page.getByText('继续弈局', { exact: true }).click()
  await button('结束回合').waitFor()
  await checkImages()
  assert.deepEqual(errors, [])
  console.log('Fresh start, deployment, combat and save reload passed.', renderer)
} finally {
  await browser?.close()
  await server.close()
}
