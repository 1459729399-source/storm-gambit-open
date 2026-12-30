import test from 'node:test'
import assert from 'node:assert/strict'
import { front, rear, units } from '../src/engine/model'
import { newTraitDrill, resizeDrill } from '../src/engine/drill'
import { Combat, start, moveCost } from '../src/engine/battle'
import { synergy, tiers } from '../src/engine/town'
import { core } from '../src/data/rules'

const levels: Record<string, number[]> = {
  电能: [2, 4, 6, 8],
  薪血: [2, 4, 6, 8],
  额外行动: [2, 4, 6, 8],
  仪式: [2, 4, 6, 8],
  启示: [2, 4, 6],
  中毒: [2, 4, 6],
  守护: [2, 4, 6],
  升阶: [2, 4, 6],
  缄默: [2, 4, 6],
  幕后策应: [2, 4, 6],
  重塑秘藏: [3, 5],
  机械升华: [1],
  薪火君主: [1],
  冥河摆渡: [1],
  作者之笔: [1],
  星海观测: [1],
  享乐宝库: [1],
  百灵百验: [1],
}
test('所有 43 档均能用真实角色和装备试阵，10 人与 11 人切换不丢目标档位或核心界域', () => {
  for (const [name, ranks] of Object.entries(levels)) {
    for (const tier of ranks) {
      for (const size of [10, 11] as const) {
        const s = newTraitDrill({ name, tier }, size)
        const tag = name + ' ' + tier + ' / ' + size
        assert.equal(new Set(units(s).map((u) => u.id)).size, size, tag)
        assert.equal(synergy(s)[name], tier, tag)
        assert.equal(tiers(s)[name], tier, tag)
        assert.equal(front(s).length, size - 6)
        assert.equal(rear(s).length, 6)
        resizeDrill(s, size === 10 ? 11 : 10)
        assert.equal(synergy(s)[name], tier, tag)
        resizeDrill(s, size)
        start(s)
        assert.equal(s.phase, 'fight')
        if (core.includes(name)) assert.ok(name in s.b!.domains, tag)
        if (name === '星海观测') assert.ok('启示' in s.b!.domains, tag)
        let steps = 0
        while ((s.phase as string) === 'fight' && steps++ < 400) new Combat(s).auto()
        assert.equal(s.phase, 'reward', tag)
      }
    }
  }
})
test('高档试阵真实生效，8 电能开场三轮落雷，6 升阶移牌免费，6 缄默同时施加三类减益', () => {
  const lightning = newTraitDrill({ name: '电能', tier: 8 })
  assert.equal(units(lightning).filter((u) => u.equip.includes('BH')).length, 0)
  assert.equal(synergy(lightning).电能, 8, '新增两名原生电能角色后无需转职')
  start(lightning)
  assert.equal(lightning.b!.stats.volt, 3)
  assert.ok(lightning.b!.ap >= 4)
  const active = lightning.b!.enemies.length
  assert.equal(lightning.b!.log.filter((x) => x.text.includes('涌动电场 →')).length, active * 3)
  const up = newTraitDrill({ name: '升阶', tier: 6 })
  start(up)
  assert.equal(moveCost(up), 0)
  const silence = newTraitDrill({ name: '缄默', tier: 6 })
  start(silence)
  assert.ok(silence.b!.enemies.every((e) => e.weak === 3 && e.frail === 3 && e.expose === 3))
})
