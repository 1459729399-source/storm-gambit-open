import test from 'node:test'
import assert from 'node:assert/strict'
import { feedback } from '../src/stage/feedback'

test('同一回合多个敌人造成相同伤害时，飘字合计不会去重掉血', () => {
  const e = { target: 0, value: '-735', color: 'red' }
  const view = feedback({
    actor: 0,
    name: '敌方行动',
    clip: 'enemy',
    events: [e, e, { target: 0, value: '格挡', color: 'blue' }],
  })
  assert.equal(view[0].value, '-1,470')
  assert.equal(view[0].total, 2)
  assert.equal(view[1].value, '格挡')
})
