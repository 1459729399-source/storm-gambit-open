import { deployedGame, clearSeeds, eyeLossSeed } from './boards'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  available,
  canEnterEye,
  clearedTotal,
  creditRun,
  difficulties,
  earned,
  highSanity,
  initialLadder,
  nextChallenge,
  passedRank,
  playableRanks,
  readDeveloperRanks,
  rulesFor,
  unlockTarget,
  validClears,
  type Difficulty,
} from '../src/engine/difficulty'
import { decodeSave } from '../src/engine/archive'
import { type Game } from '../src/engine/model'
import { startEye, start, Combat } from '../src/engine/battle'
import { encounter, hasReserve } from '../src/engine/encounter'
import { newGame, advance, reroll, prismReroll } from '../src/engine/town'
import { playRun } from './play-run'

function reload(s: Game) {
  const result = decodeSave(JSON.stringify(s))
  assert.ok(result, '无法读取 ' + s.phase + ' 波次 ' + s.wave)
  return result
}
function reach(rank: Difficulty) {
  let record = initialLadder
  for (const { id } of difficulties.slice(0, rank)) record = earned(id, record)
  return record
}
test('开发者 · 全档开放可撤销，不补发奖杯，跳级通关与风眼记录独立', () => {
  const regular = earned(4, reach(4), true, true)
  const off = readDeveloperRanks(null)
  assert.equal(playableRanks(regular, off), regular)
  const on = { ...off, enabled: true }
  const open = playableRanks(regular, on)
  assert.equal(difficulties.every(({ id }) => available(id, open)), true)
  assert.equal(open.won, regular.won)
  assert.equal(open.eye, regular.eye)
  assert.equal(validClears(open), false)
  const extra = earned(19, playableRanks(initialLadder, on), true, true)
  const reloaded = readDeveloperRanks(JSON.parse(JSON.stringify({ ...on, won: extra.won, eye: extra.eye })))
  const completed = playableRanks(regular, reloaded)
  assert.deepEqual(completed, earned(19, open, true, true))
  assert.equal(clearedTotal(completed), clearedTotal(regular) + 1)
  assert.equal(completed.eye, regular.eye | (1 << 19))
  assert.equal(playableRanks(regular, { ...reloaded, enabled: false }), regular)
  assert.ok(!available(19, regular) && validClears(regular))
  for (const invalid of [true, {}, { ...on, enabled: 'true' }, { ...on, won: 2 ** 20 }, { ...on, eye: 16 }])
    assert.deepEqual(readDeveloperRanks(invalid), off)
})
test('难度 · 跳级不补发奖杯，回头补打、重载或重复结算不会累计开放等级', () => {
  assert.deepEqual(earned(0, initialLadder), { highest: 1, won: 1, eye: 0 })
  const third = earned(0, initialLadder, true, true)
  assert.deepEqual(third, { highest: 2, won: 1, eye: 0 })
  assert.ok(available(1, third) && !passedRank(1, third))
  assert.equal(earned(0, third, true), third)
  assert.equal(earned(4, third, true, true), third)
  const fifth = earned(2, third, true)
  assert.equal(fifth.highest, 4)
  assert.equal(earned(4, fifth, false, true).highest, 6)
  assert.equal(earned(4, fifth, true).highest, 6)
  const eighth = earned(4, fifth, true, true)
  assert.ok(validClears(eighth))
  assert.deepEqual(eighth, { highest: 7, won: 21, eye: 16 })
  assert.equal(clearedTotal(eighth), 3)
  const more = earned(1, eighth, true, true)
  assert.equal(more.highest, 7)
  assert.equal(clearedTotal(more), 4)
  assert.equal(more.eye, 16)
  for (const v of [
    { ...eighth, highest: 8 },
    { ...eighth, eye: 1 },
    { ...eighth, won: 1 },
    { ...eighth, won: 2 ** 20 },
    { ...eighth, won: 3.1 },
    { ...eighth, eye: -1 },
    [1, 4, 5],
    { highest: 20, won: 1, eye: 0 },
  ])
    assert.equal(validClears(v), false)
})
test('难度 · 额外解锁不越过 15 档，16–20 档逐档通关且最高档可点亮奖杯', () => {
  for (const { id } of difficulties) {
    const high = id + 1 + Number(id >= 4) + 1
    assert.equal(unlockTarget(id, true, true), Math.min(19, Math.max(id + 1, Math.min(14, high))))
    if (id >= 13) assert.equal(unlockTarget(id, true, true), unlockTarget(id))
    const all = earned(id, reach(id), true, true)
    assert.ok(validClears(all))
    assert.equal(passedRank(id, all), true)
    assert.equal(clearedTotal(all), id + 1)
    assert.equal(earned(id, all, true, true), all)
  }
})
test('理智奖励 · 按本档上限的 80% 判断，结算后锁定，不随无尽战再变动', () => {
  for (const { id } of difficulties) {
    const s = newGame(110, 0, id)
    const threshold = Math.ceil(rulesFor(s).sanity * 0.8)
    s.sanity = threshold - 1
    assert.equal(highSanity(s), false)
    s.sanity = threshold
    assert.equal(highSanity(s), true)
    assert.equal(creditRun(s, initialLadder), initialLadder)
    s.flags.finishSanity = threshold - 1
    s.wave = 26
    const record = reach(id)
    assert.equal(creditRun(s, record).highest, unlockTarget(id))
    s.flags.finishSanity = threshold
    s.sanity = 0
    assert.equal(creditRun(s, record).highest, unlockTarget(id, true))
    s.progression = 'classic'
    assert.equal(creditRun(s, record), record)
  }
})
test('05 档名人卡 · 第 1 次选秀任意位置的首次重随必为彩阶，读档后不会再次保底', () => {
  for (const { id } of difficulties)
    for (let index = 0; index < 3; index++) {
      const s = deployedGame(3039 + index, 0, id)
      s.wave = 4
      start(s)
      assert.equal(prismReroll(s), id >= 4)
      assert.ok(s.choices.every((n) => n <= 22))
      reroll(s, index)
      assert.equal(s.choices[index] > 22, id >= 4)
      const restored = reload(s)
      assert.equal(prismReroll(restored), false)
      const next = (index + 1) % 3
      reroll(restored, next)
      assert.ok(restored.choices[next] <= 22)
      assert.equal(new Set(restored.choices).size, 3)
    }
  const classic = deployedGame(912, 0, 10)
  classic.progression = 'classic'
  classic.wave = 4
  start(classic)
  assert.equal(prismReroll(classic), false)
  const later = deployedGame(912, 0, 19)
  later.wave = 12
  start(later)
  assert.equal(prismReroll(later), false)
})
test('09 档精英 · 前四章各增加一名援敌，旧档、首领和原有敌人数值保持不变', () => {
  for (const { id } of difficulties)
    for (let wave = 1; wave <= 25; wave++) {
      const extra = id >= 8 && [4, 9, 14, 19].includes(wave)
      assert.equal(hasReserve(wave, id), extra)
      assert.equal(hasReserve(wave, id, true), false)
      const before = encounter(wave, id, true),
        after = encounter(wave, id)
      assert.equal(after.length, before.length + Number(extra))
      assert.deepEqual(after.slice(0, before.length), before)
      if (extra) assert.ok(after[2].hp > 0 && after[2].atk > 0)
    }
})
test('20 档可通关，16 档风眼均可击破，只有补齐跳过的难度才能完成全奖杯', () => {
  const seeds = clearSeeds
  assert.equal(seeds.length, difficulties.length)
  let record = initialLadder
  const path = []
  const missing = []
  for (let count = 0; count < seeds.length; count++) {
    const next = nextChallenge(record)
    assert.ok(next)
    const { id } = next
    if (passedRank(19, record)) missing.push(id + 1)
    else path.push(id + 1)
    const s = playRun(seeds[id], undefined, id)
    assert.equal(s.phase, 'won', 'rank ' + (id + 1))
    record = creditRun(s, record)
    assert.ok(validClears(record))
    if (id >= 4) {
      startEye(s)
      let n = 0
      while (s.eyeOrigin && s.b && !s.reward && n++ < 600) new Combat(s).auto()
      assert.ok(s.reward?.win, 'wind eye ' + (id + 1))
      const saved = reload(s)
      record = creditRun(saved, record)
      advance(saved)
      assert.equal(saved.phase, 'won')
      assert.equal(saved.flags.eye, 1)
      assert.equal(creditRun(saved, record), record)
      assert.ok(validClears(record))
    }
    assert.equal(clearedTotal(record), count + 1)
  }
  assert.equal(nextChallenge(record), undefined)
  assert.equal(record.won, (1 << 20) - 1)
  assert.equal(record.eye, (1 << 20) - 16)
  assert.deepEqual(path.slice(-6), [15, 16, 17, 18, 19, 20])
  assert.ok(missing.includes(2) && missing.includes(4))
})
test('风眼 · 低档、旧弈局和没有胜利的局不得进入', () => {
  for (const [seed, id, classic] of [
    [1, 0, false],
    [clearSeeds[4], 4, true],
    [clearSeeds[2], 2, false],
  ] as const) {
    const s = playRun(seed, undefined, id)
    if (classic) s.progression = 'classic'
    assert.equal(s.phase, 'won')
    const before = JSON.stringify(s)
    startEye(s)
    assert.equal(JSON.stringify(s), before)
  }
  const s = newGame(822, 0, 9)
  assert.equal(canEnterEye(s), false)
  startEye(s)
  assert.equal(s.phase, 'prep')
})
for (const [seed, id, win] of [
  [clearSeeds[4], 4, true],
  [eyeLossSeed, 4, false],
  [clearSeeds[19], 19, true],
] as const) {
  test(
    '风眼 · ' + (id + 1) + ' 档' + (win ? '击破' : '失败') + '逐次重载，保留主线、无尽随机数及结算奖励',
    () => {
      const campaign = playRun(seed, undefined, id)
      assert.equal(campaign.phase, 'won')
      assert.equal(canEnterEye(campaign), true)
      const ledger = reach(id)
      const main = creditRun(campaign, ledger)
      let s = reload(campaign)
      startEye(s)
      assert.equal(s.phase, 'fight')
      assert.equal(s.b?.enemies[0].name, '风眼之主')
      // Deployment passives can already inflict debuffs before the first input.
      const stats = (enemy: ReturnType<typeof encounter>[number]) => [enemy.id, enemy.max, enemy.atk]
      assert.deepEqual(s.b?.enemies.map(stats), encounter(25, id, false, true).map(stats))
      assert.deepEqual(s.eyeOrigin, reload(campaign))
      for (const flags of [
        { ...s.flags, eye: 1 },
        { ...s.flags, finishSanity: -3 },
        { ...s.flags, finishSanity: 90.1 },
      ]) {
        assert.equal(decodeSave(JSON.stringify({ ...s, flags })), undefined)
      }
      assert.equal(creditRun(s, main), main)
      assert.equal(decodeSave(JSON.stringify({ ...s, eyeOrigin: s })), undefined)
      assert.equal(decodeSave(JSON.stringify({ ...s, eyeOrigin: { ...s.eyeOrigin, wave: 24 } })), undefined)
      assert.equal(
        decodeSave(JSON.stringify({ ...s, eyeOrigin: { ...s.eyeOrigin, difficulty: 0 } })),
        undefined,
      )
      const live = reload(s)
      for (let turn = 0; s.phase === 'fight' && turn < 600; turn++) {
        new Combat(live).auto()
        new Combat(s).auto()
        assert.equal(JSON.stringify(live), JSON.stringify(s))
        s = reload(s)
      }
      assert.equal(s.phase, 'reward')
      assert.equal(s.reward?.win, win)
      assert.equal(s.reward?.income, 0)
      assert.equal(s.reward?.lost, 0)
      const credited = creditRun(s, main)
      assert.equal(credited.highest, unlockTarget(id, true, win))
      assert.equal(credited.eye, win ? 1 << id : 0)
      advance(s)
      assert.equal(creditRun(s, credited), credited)
      assert.equal(s.phase, 'won')
      assert.equal(canEnterEye(s), false)
      startEye(s)
      assert.equal(s.phase, 'won')
      assert.equal(s.flags.eye, win ? 1 : -1)
      delete s.flags.eye
      assert.deepEqual(reload(s), reload(campaign))
      advance(s)
      advance(campaign)
      assert.equal(s.wave, 26)
      assert.deepEqual(reload(s), reload(campaign))
    },
  )
}
