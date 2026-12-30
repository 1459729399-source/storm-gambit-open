import { deployedGame, clearSeeds, retrySeed } from './boards'
import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeSave } from '../src/engine/archive'
import { playRun } from './play-run'
import { Combat, start } from '../src/engine/battle'
import { bossAt, chapterScene, draftWaves, pickPrize, tactic } from '../src/engine/campaign'
import { encounter, intent, openingIntent } from '../src/engine/encounter'
import { forecast } from '../src/engine/forecast'
import { type Game, front } from '../src/engine/model'
import { advance, settle } from '../src/engine/town'

function fight(wave: number) {
  const s = deployedGame(75)
  s.wave = wave
  s.flags['draft' + wave] = 1
  start(s)
  const b = s.b!,
    e = b.enemies[0],
    c = new Combat(s)
  return { s, b, e, c }
}
function restore(s: Game) {
  const other = decodeSave(JSON.stringify(s))
  assert.ok(other, '应能继续第 ' + s.wave + ' 波')
  return other
}
test('主线地图 · 25 个不同的波次和开场意图，情报不会改变随机数', () => {
  const names = new Set<string>()
  for (let w = 1; w <= 25; w++) {
    const { s, b } = fight(w)
    const before = JSON.stringify(s),
      foes = encounter(w)
    names.add(chapterScene(w).title)
    assert.deepEqual(
      foes.map((e) => openingIntent(w, foes, e)),
      b.enemies.map((e) => intent(s, e)),
    )
    assert.equal(!!bossAt(w), w % 5 === 0)
    assert.equal(JSON.stringify(s), before)
  }
  assert.equal(names.size, 25)
  assert.deepEqual(draftWaves, [4, 12, 17])
})
test('雾桥 · 跨过半血后产生护盾，破盾立即取消本次冲锋', () => {
  const { s, b, c, e } = fight(5)
  c.raw(c.lead, e, e.max * 0.52, '测试')
  c.check()
  assert.equal(e.phase, 1)
  assert.ok(e.shield > 0)
  assert.equal(intent(s, e).label, '冲锋')
  c.raw(c.lead, e, e.shield, '破盾')
  assert.equal(intent(s, e).kind, 5)
  const saved = restore(s)
  assert.equal(intent(saved, saved.b!.enemies[0]).value, 0)
  b.enemies[1].hp = 0
  const before = b.hp
  c.end()
  assert.equal(b.hp, before)
  assert.notEqual(intent(s, e).kind, 5)
})
test('水星 · 卫星的存活数量实时改变首领连击次数，半血增加一击', () => {
  const { s, b, e, c } = fight(10)
  assert.equal(intent(s, e).count, 3)
  b.enemies[1].hp = 0
  assert.equal(intent(s, e).count, 2)
  b.enemies[2].hp = 0
  assert.equal(intent(s, e).count, 1)
  e.hp = Math.floor(e.max * 0.47)
  c.check()
  assert.equal(intent(s, e).count, 2)
  assert.ok(tactic(10, b)?.countered)
})
test('剧场 · 抽牌堆顶的两张杂讯会增强下一次回声，出牌能消除增幅', () => {
  const { s, b, e, c } = fight(15)
  b.max = b.hp = 100000
  b.enemies.slice(1).forEach((u) => (u.hp = 0))
  e.hp = Math.floor(e.max * 0.49)
  c.check()
  assert.equal(intent(s, e).noise, 2)
  c.end()
  assert.equal(b.hand.filter((x) => x.slot === -1).length, 2)
  const high = intent(s, e).value
  const aim = forecast(
    s,
    b.hand.findIndex((x) => x.slot === -1),
    { kind: 'play' },
  )
  assert.ok(aim?.text.includes('首领伤害'))
  c.play(b.hand.findIndex((x) => x.slot === -1))
  assert.ok(intent(s, e).value < high)
  const damage = intent(s, e).value,
    hp = b.hp
  c.end()
  assert.equal(hp - b.hp, damage + 15)
  restore(s)
})
test('钟楼 · 高阶神秘术可令摆锤偏转，跨回合不保留', () => {
  const { s, b, e, c } = fight(20)
  e.hp = Math.floor(e.max * 0.47)
  c.check()
  const before = intent(s, e)
  assert.equal(before.label, '摆锤')
  b.hand = [c.card(c.lead.uid, 0, 2)]
  c.play(0)
  const after = intent(s, e)
  assert.equal(after.label, '偏转')
  assert.ok(Math.abs(after.value - before.value * 0.4) < 1)
  b.max = b.hp = 90000
  c.end()
  assert.ok(!b.turnBuff.highCard)
})
test('终站 · 三阶段按阈值推进，银钥与至终仪式均能阻止暴雨', () => {
  const { s, b, e, c } = fight(25)
  b.hp = b.max = 100000
  e.hp = Math.floor(e.max * 0.66)
  c.check()
  assert.equal(e.phase, 1)
  assert.equal(intent(s, e).label, '暴雨')
  b.silver = 100
  c.command()
  assert.equal(intent(s, e).label, '中断')
  c.end()
  e.hp = Math.floor(e.max * 0.31)
  c.check()
  assert.equal(e.phase, 2)
  assert.equal(intent(s, e).kind, 2)
  const uid = front(s)[0].uid
  b.meter[uid] = 100
  c.ritual(uid)
  assert.equal(intent(s, e).kind, 5)
  restore(s)
})
test('阶段转换 · 回合末毒伤不会消耗下一次重击的应对窗口', () => {
  const { s, b, e, c } = fight(5)
  e.hp = Math.ceil(e.max * 0.5) + 1
  e.poison = 10
  b.hp = b.max = 100000
  c.end()
  assert.equal(e.phase, 1)
  assert.equal(e.cycle, 0)
  assert.equal(intent(s, e).label, '冲锋')
  e.intent = 0
  restore(s)
  e.cycle = 99
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
})
test('补给、精英及首领奖赏 · 选择可修改、可跨重启、只发一次', () => {
  for (const w of [1, 4, 5, 6, 9, 10, 11, 14, 15, 16, 19, 20, 21, 24, 25, 26, 30]) {
    for (const slot of [0, 1, 2]) {
      const { s } = fight(w)
      settle(s, true)
      const r = s.reward!
      assert.equal(new Set(r.choices!.map((x) => JSON.stringify(x))).size, 3)
      pickPrize(s, (slot + 1) % 3)
      pickPrize(s, slot)
      pickPrize(s, 9)
      const g = restore(s)
      assert.equal(g.reward?.selection, slot)
      const prize = r.choices![slot],
        gold = g.gold,
        free = g.free,
        bag = [...g.bag]
      advance(g)
      if (w === 25) {
        assert.equal(g.phase, 'won')
        restore(g)
        advance(g)
      }
      advance(g)
      assert.equal(g.wave, w + 1)
      assert.equal(g.gold, gold + ('gold' in prize ? prize.gold : 0))
      assert.equal(g.free, free + ('rolls' in prize ? prize.rolls : 0))
      assert.deepEqual(g.bag, 'item' in prize ? [...bag, prize.item] : bag)
      assert.deepEqual(g.history[0].prize, prize)
      restore(g)
    }
  }
})
test('战败、普通波和旧版在途存档不会重复产生战利品', () => {
  const { s } = fight(25)
  settle(s, false)
  assert.equal(s.reward?.choices, undefined)
  advance(s)
  assert.equal(s.wave, 25)
  const brief = fight(2)
  settle(brief.s, true)
  assert.equal(brief.s.reward?.choices, undefined)
  const old = fight(5)
  delete old.e.cycle
  const saved = restore(old.s)
  const c = new Combat(saved)
  c.raw(c.lead, c.b.enemies[0], c.b.enemies[0].max * 0.51, '原存档')
  c.check()
  assert.equal(intent(saved, c.b.enemies[0]).label, '重击')
  restore(saved)
})
for (const [seed, level] of [
  [clearSeeds[0], 0],
  [clearSeeds[5], 5],
  [retrySeed, 10],
  [clearSeeds[19], 19],
] as const)
  test('主线续玩 · 第 ' + (level + 1) + ' 档每步重载与连续运行的目标、行动、随机数及结算一致', (t) => {
    let actions = 0
    const bosses = new Set<number>()
    // Keep one run uninterrupted and round-trip the second after every action.
    const ending = playRun(
      seed,
      (live) => {
        let reloaded = restore(live)
        if (bossAt(live.wave)) bosses.add(live.wave)
        for (let step = 0; live.phase === 'fight' && step < 350; step++) {
          new Combat(live).auto()
          new Combat(reloaded).auto()
          actions++
          const raw = JSON.stringify(live)
          assert.ok(
            raw === JSON.stringify(reloaded),
            '第 ' + live.wave + ' 波第 ' + (step + 1) + ' 次行动出现偏差',
          )
          reloaded = restore(reloaded)
        }
        assert.equal(live.phase, 'reward')
        if (live.reward?.choices) {
          pickPrize(reloaded, 0)
          reloaded = restore(reloaded)
        }
        const after = restore(live)
        advance(reloaded)
        advance(after)
        assert.deepEqual(reloaded, after)
      },
      level,
    )
    assert.equal(ending.phase, 'won')
    assert.equal(ending.history.length, level === 10 ? 26 : 25)
    const eligible = ending.history.filter((record) => record.win && /-[145]$/.test(record.stage))
    assert.deepEqual(
      ending.history.filter((record) => record.prize),
      eligible,
    )
    assert.equal(eligible.length, level === 19 ? 13 : 15)
    assert.deepEqual([...bosses], [5, 10, 15, 20, 25])
    const endless = restore(ending)
    advance(endless)
    assert.equal(restore(endless).wave, 26)
    t.diagnostic('连续战役逐次重载 ' + actions + ' 次')
  })
