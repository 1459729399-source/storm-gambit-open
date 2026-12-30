import assert from 'node:assert/strict'
import { openClient } from './client-fixture.mjs'

const { page, server, browser, picture, fit, tap, failures, save } = await openClient('guide/')
try {
  await page.goto(server.resolvedUrls.local[0])
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: Math.round((width * 9) / 16) })
    await tap('玩法指南')
    const total = await page.locator('.guide .tabs button').count()
    assert.equal(total, 11)
    for (let i = 1; i <= total; i++) {
      const selected = page.locator('.guide .tabs button[aria-pressed=true]')
      assert.ok((await selected.innerText()).includes(await page.locator('.guidePlate h3').innerText()))
      const arts = await page.locator('.guideExample').evaluate(async (e) => {
        const files = [...e.querySelectorAll('img,image')].map(
          (img) => img.getAttribute('src') || img.getAttribute('href'),
        )
        for (const file of files) {
          const img = new Image()
          img.src = file
          await img.decode()
        }
        return files
      })
      assert.ok(arts.length || (await page.locator('.guideExample .fameArt text').count()) > 0)
      await fit('.guide,.guide .split,.guide article,.guide .tabs,.guide .ghost')
      if (width === 1440 || i === 7) await picture('chapter-' + i + '-' + width)
      await tap(i < total ? '下一页' : '合上指南')
    }
    assert.equal(await save(), undefined)
  }
  assert.deepEqual(failures, [])
  console.log('11 illustrated chapters, two window sizes, no profile changes.')
} finally {
  await browser.close()
  await server.close()
}
