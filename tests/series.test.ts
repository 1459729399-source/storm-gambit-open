import assert from 'node:assert/strict'
import test from 'node:test'
import { campaignSeries, longestUnopposed } from '../tools/series'

const quiet = (wave: number) => ({ wave, actions: 0, win: true })
const run = Array.from({ length: 30 }, (_, i) => quiet(i + 1))

test('十波连胜统计只取 16 到 25 波，战败、守备和不连续的波次会打断记录', () => {
  assert.equal(longestUnopposed(run), 10)
  assert.equal(longestUnopposed([...run.slice(0, 19), { ...quiet(20), win: false }, ...run.slice(19)]), 6)
  assert.equal(longestUnopposed([quiet(15), quiet(16), quiet(17), quiet(19)]), 2)
  assert.equal(longestUnopposed([quiet(18), quiet(19), { ...quiet(20), actions: 1 }, quiet(21)]), 2)
  assert.equal(longestUnopposed(run.slice(25)), 0)
})
test('连续未行动占比以通关局为分母，未通关不记作零次', () => {
  const both = campaignSeries([
    { win: true, battles: run },
    { win: true, battles: run.map((b) => ({ ...b, actions: 1 })) },
    { win: false, battles: run.slice(0, 23) },
  ])
  assert.equal(both.threePct, 50)
  assert.equal(both.ten, 1)
  assert.equal(both.tenPct, 50)
  assert.equal(both.histogram[0], 1)
  assert.equal(campaignSeries([{ win: false, battles: run.slice(0, 24) }]).tenPct, null)
})
