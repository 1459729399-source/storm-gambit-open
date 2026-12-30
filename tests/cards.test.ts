import test from 'node:test'
import assert from 'node:assert/strict'
import { roster } from '../src/engine/model'
import { perform, rehearsal } from '../src/stage/rehearsal'
import { score, phraseFor, finales } from '../src/stage/cards/score'
import { plan } from '../src/stage/timing'
import { fadeTint } from '../src/stage/paint'
import { soundtrack, transients } from '../src/stage/soundtrack'

test('60 人 × 两张基础牌全部使用自己的图形与路径组合，辅助牌围绕施法方', () => {
  const forms = new Set<string>(),
    tokens = new Set<string>(),
    pairs = new Set<string>()
  const aid = new Set(['dome', 'wall', 'wreath', 'rising', 'fan', 'spring', 'dance', 'pledge'])
  assert.deepEqual(Object.keys(score).map(Number).sort(), roster.map((h) => h.id).sort())
  for (const h of roster) {
    const stage = rehearsal(h.id, 1)
    for (const index of [0, 1]) {
      const p = perform(stage, index, 1, false),
        item = phraseFor(p)!
      assert.equal(p.card, index, h.name)
      assert.equal(item, score[h.id][index])
      assert.equal(aid.has(item.form), p.party, h.name)
      if (!p.party)
        assert.ok(
          p.fx.events.some((v) => v.target < 0),
          p.fx.name,
        )
      forms.add(item.form)
      tokens.add(item.token)
      pairs.add(item.form + ':' + item.token)
      assert.match(item.color, /^#[a-f0-9]{6}$/)
    }
    for (const index of [2, 3]) assert.equal(phraseFor(perform(stage, index, 1, false)), undefined)
  }
  assert.equal(forms.size, 20)
  assert.equal(tokens.size, 65)
  assert.equal(pairs.size, 120)
})
test('不同倍速下每张牌主声部都对齐自己的发射或命中，减少动态效果时省略独立声音', () => {
  for (const h of roster)
    for (const stars of [1, 3]) {
      const stage = rehearsal(h.id, stars)
      for (const index of [0, 1]) {
        const cue = score[h.id][index].cue
        assert.ok(transients[cue])
        for (const speed of [0.5, 1, 2, 4])
          for (const natural of [true, false]) {
            const p = perform(stage, index, speed, false, natural)
            const expected = ['twang', 'sweep', 'ratchet', 'paper'].includes(cue) ? p.launch : p.hit
            assert.ok(p.launch > 0 && p.launch < p.hit && p.hit < p.span)
            const track = soundtrack(p)
            assert.ok(
              track.some(
                (shot) =>
                  shot.key === cue &&
                  Math.abs(shot.at + transients[cue]! - shot.offset - expected / speed) < 0.00001,
              ),
              h.name,
            )
            assert.ok(
              track.every(
                (x) =>
                  x.at >= 0 &&
                  x.at < p.span / speed &&
                  x.offset >= 0 &&
                  x.pan >= -1 &&
                  x.pan <= 1 &&
                  x.gain > 0,
              ),
            )
          }
        const quiet = soundtrack(perform(stage, index, 2, true))
        assert.ok(quiet.length <= 1)
      }
    }
})
test('特殊道具和额外界域不污染角色技能的归属与瞄准方向', () => {
  const s = rehearsal(3023, 1)
  const boost = perform(s, 1, 1, false)
  const fx = { ...boost.fx, events: [...boost.fx.events, { target: -1, value: '720', color: '#fff' }] }
  assert.equal(plan(s, fx, 1, false).party, true)
  const other = plan(s, { ...fx, clip: 'skill1', name: '黄金术具' }, 1, false)
  assert.equal(phraseFor(other), undefined)
  assert.equal(other.party, false)
})

test('1 到 4 费的 53 段仪式都有对应收招，触发共振时维持主技能方向', () => {
  const roles = roster.filter((h) => h.cost < 5)
  const forms = new Set(['dome', 'wall', 'wreath', 'rising', 'fan', 'spring', 'dance', 'pledge'])
  assert.deepEqual(Object.keys(finales).map(Number).sort(), roles.map((h) => h.id).sort())
  const unique = new Set(
    Object.values(score)
      .flat()
      .map((k) => k.form + '-' + k.token),
  )
  for (const h of roles) {
    const ending = finales[h.id]!
    assert.ok(transients[ending.cue])
    unique.add(ending.form + '-' + ending.token)
    for (const stars of [1, 3])
      for (const num of [2, 3]) {
        const stage = rehearsal(h.id, stars)
        const p = perform(stage, num, 1, false)
        assert.equal(p.party, forms.has(ending.form), h.name)
        const f = { ...p.fx, events: [...p.fx.events, { target: -2, value: '390', color: '#fff' }] }
        assert.equal(plan(stage, f, 2, false).party, p.party)
        const sound = soundtrack(p)
        assert.ok(
          sound.some((shot) => shot.key === ending.cue),
          h.name,
        )
        assert.ok(
          sound.every((k) => k.at >= 0 && k.at < p.span && k.offset >= 0 && k.gain > 0),
          h.name,
        )
      }
  }
  assert.equal(unique.size, 173)
})
test('受击暖色恢复时三个颜色分量始终单调，不会闪入无关颜色', () => {
  for (const tint of [0xffb9a1, 0x9bc8fa, 0x183717]) {
    assert.equal(fadeTint(tint, 1), tint)
    let previous = tint
    for (let j = 1; j <= 120; j++) {
      const current = fadeTint(tint, 1 - j / 120)
      for (const n of [0, 8, 16]) {
        const step = ((current >>> n) & 255) - ((previous >>> n) & 255)
        assert.ok(step >= 0 && step <= 3)
      }
      previous = current
    }
    assert.equal(previous, 0xffffff)
  }
})
