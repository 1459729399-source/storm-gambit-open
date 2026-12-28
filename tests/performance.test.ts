import test from 'node:test'
import assert from 'node:assert/strict'
import { rig, roster } from '../src/engine/model'
import { perform, rehearsal } from '../src/stage/rehearsal'
import { insertFor, interludePose } from '../src/stage/interlude'
import { levels, signatures, soundtrack } from '../src/stage/soundtrack'
import motion from '../src/data/motion'
test('补充演出使用当前角色自己的片段，初始与三星造型均完整', () => {
  const kinds = new Set<string>(),
    roles = new Set<number>()
  for (const h of roster)
    for (const stars of [1, 3]) {
      const skin = rig(h.id, stars)
      const layers = motion[skin as keyof typeof motion].map(({ clip }, i) =>
        insertFor({ hero: h.id, big: i > 1, clip }),
      )
      if (!layers.some(Boolean)) continue
      for (const layer of layers) {
        if (!layer) continue
        kinds.add(layer.kind)
        roles.add(h.id)
        const foot = { x: 420, y: 521 }
        assert.equal(interludePose(layer, layer.start - 0.01, foot), undefined)
        assert.equal(interludePose(layer, layer.end, foot), undefined)
        let prev = -1
        for (let i = 0; i < 90; i++) {
          const pose = interludePose(layer, layer.start + ((layer.end - layer.start) * i) / 90, foot)!
          assert.ok(pose.ratio >= 0 && pose.ratio <= 1 && pose.ratio >= prev)
          assert.ok(pose.scale > 0 && pose.alpha >= 0 && pose.alpha <= 1)
          assert.ok(Number.isFinite(pose.x + pose.y))
          prev = pose.ratio
        }
      }
    }
  assert.equal(kinds.size, 9)
  assert.equal(roles.size, 9)
})
test('七种五费专属音效在 0.5、1、2 和 4 倍下均对齐命中帧', () => {
  const heroes = roster.filter((x) => x.cost === 5)
  assert.equal(new Set(heroes.map((h) => signatures[h.id]?.[0])).size, 7)
  for (const gain of Object.values(levels)) assert.ok(gain > 0)
  for (const h of heroes)
    for (const stars of [1, 3]) {
      const stage = rehearsal(h.id, stars)
      for (const speed of [0.5, 1, 2, 4])
        for (const index of [2, 3])
          for (const original of [true, false]) {
            const s = perform(stage, index, speed, false, original)
            const [key, attack] = signatures[h.id]!
            const shots = soundtrack(s)
            const hit = shots.find(
              (x) => x.key === key && Math.abs(x.at + attack - x.offset - s.hit / speed) < 0.00001,
            )
            assert.ok(hit, h.name + ' ' + speed + ' ' + index)
            assert.ok(shots.every((x) => x.at >= 0 && x.offset >= 0 && x.at < s.span / speed && x.gain > 0))
          }
      const quiet = soundtrack(perform(stage, 3, 1, true))
      assert.ok(quiet.every((x) => x.key !== signatures[h.id]![0]))
    }
})
test('归雁的小技能与仪式均可沿飞行轨迹折返', () => {
  for (const k of [0, 1, 2, 3]) {
    const action = perform(rehearsal(3004, 3), k, 1, false)
    const part = insertFor(action)!
    assert.equal(part.kind, 'rider')
    const foot = { x: 420, y: 521 }
    const start = interludePose(part, part.start, foot)!
    const end = interludePose(part, part.end - 0.001, foot)!
    assert.ok(start.x > 1400 && end.x < 540)
    assert.equal(start.mirror, true)
    assert.equal(start.anchor, true)
  }
})
