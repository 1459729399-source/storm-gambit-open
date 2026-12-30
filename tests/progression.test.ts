import { knownBoard } from './boards'
import { deployedGame } from './boards'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,
  recruit,
  refresh,
  buy,
  equip,
  sell,
  discover,
  experience,
  interest,
  advance,
  settle,
  choose,
  cash,
} from '../src/engine/town'
import { start, Combat, canCommand, edictWait } from '../src/engine/battle'
import { heroes, units, type Game } from '../src/engine/model'
import { decodeSave } from '../src/engine/archive'
import {
  initialLadder,
  clearedTotal,
  defaultDifficulty,
  difficulties,
  legacyRanks,
  highestAvailable,
  validClears,
  validDifficulty,
  rulesFor,
  available,
  earned,
  shopTier,
  discoveryCost,
} from '../src/engine/difficulty'
import { encounter } from '../src/engine/encounter'
import { themeFor, score, positionAt } from '../src/stage/music'

function reload(game: Game) {
  const decoded = decodeSave(JSON.stringify(game))
  assert.ok(decoded)
  return decoded
}
function pair() {
  const s = knownBoard(1005)
  buy(s, 0)
  s.shop[3] = 3023
  return s
}

test('碰牌免费三选一 · 保留原店、金币、锁定与刷新次数，拒绝重复领取', () => {
  const s = pair()
  s.locked = true
  s.free = 2
  buy(s, 3)
  const shop = s.shop.slice()
  assert.equal(s.slots[0]?.stars, 2)
  assert.equal(s.gold, 8)
  const choice = s.discoveries![0]
  assert.equal(choice.cost, 2)
  assert.equal(new Set(choice.options).size, 3)
  assert.ok(choice.options.every((h) => heroes[h].cost === 2))
  const seed = s.seed
  start(s)
  assert.equal(s.phase, 'prep')
  buy(s, 1)
  refresh(s)
  assert.equal(s.seed, seed)
  assert.equal(s.gold, 8)
  assert.deepEqual(s.shop, shop)
  assert.equal(s.free, 2)
  assert.equal(s.locked, true)
  const restored = reload(s)
  assert.deepEqual(restored.discoveries, s.discoveries)
  assert.ok(!discover(restored, choice.serial, 3))
  assert.ok(discover(restored, choice.serial, 1))
  assert.ok(!discover(restored, choice.serial, 0))
  assert.equal(restored.gold, 8)
  assert.deepEqual(restored.shop, shop)
  assert.equal(restored.slots[11]?.id, choice.options[1])
  assert.equal(restored.discoveries, undefined)
  start(restored)
  assert.equal(restored.phase, 'fight')
})

test('商店阶位 · 领取时保留碰牌瞬间的费用，五费封顶', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10, 11].map(shopTier), [1, 1, 2, 2, 3, 3, 4, 5, 5])
  for (let level = 3; level <= 11; level++) {
    const s = pair()
    s.level = level
    if (level === 11) s.buffs.push(23)
    buy(s, 3)
    const d = s.discoveries![0]
    assert.equal(d.cost, discoveryCost(level))
    assert.ok(d.options.every((id) => heroes[id].cost === d.cost))
    experience(s, 1000)
    assert.deepEqual(reload(s).discoveries![0], d)
  }
})

test('连碰 · 九张一星合成三星产生四次独立选择', () => {
  let s = knownBoard(108)
  for (let n = 0; n < 8; n++) recruit(s, 3023)
  assert.equal(s.slots[0]?.stars, 3)
  assert.deepEqual(
    s.discoveries?.map((d) => d.stars),
    [2, 2, 2, 3],
  )
  assert.deepEqual(
    s.discoveries?.map((d) => d.serial),
    [1, 2, 3, 4],
  )
  for (let n = 1; n <= 4; n++) {
    s = reload(s)
    const d = s.discoveries![0]
    const idx = d.options.findIndex((id) => !units(s, 0, 20).some((u) => u.id === id))
    assert.ok(discover(s, n, Math.max(idx, 0)))
    assert.equal(discover(s, n, 1), false)
  }
  assert.equal(s.discoveries, undefined)
  assert.equal(s.gold, 10)
})

test('免费角色再碰 · 选择本身也能触发下一次奖励', () => {
  const s = pair()
  buy(s, 3)
  const d = s.discoveries![0]
  const id = d.options[2]
  recruit(s, id)
  recruit(s, id)
  assert.ok(discover(s, d.serial, 2))
  assert.equal(s.discoveries?.length, 1)
  assert.equal(s.discoveries![0].from, id)
  assert.equal(s.discoveries![0].serial, d.serial + 1)
  assert.equal(units(s, 0, 20).find((u) => u.id === id)?.stars, 2)
  assert.ok(reload(s))
})

test('满席时保留三选一，腾位后可领，能直接碰成时允许满席招募', () => {
  for (const merge of [false, true]) {
    const s = pair()
    buy(s, 3)
    const d = s.discoveries![0]
    for (let i = 11; i < 20; i++)
      s.slots[i] = { id: merge && i <= 12 ? d.options[0] : 3023, uid: s.next++, stars: 1, equip: [] }
    if (!merge) {
      assert.equal(discover(s, d.serial, 0), false)
      assert.equal(s.gold, 8)
      assert.deepEqual(reload(s).discoveries![0], d)
      sell(s, 19)
    }
    assert.ok(discover(s, d.serial, 0))
    assert.equal(s.slots.length, 20)
    assert.equal(units(s, 0, 20).find((u) => u.id === d.options[0])?.stars, merge ? 2 : 1)
    assert.ok(reload(s))
  }
})

test('复制器和名人卡赠送同样参与碰牌，普通手牌合卡不生成招募', () => {
  const s = pair()
  s.bag.push('小')
  equip(s, 2, s.slots[0]!.uid)
  assert.equal(s.discoveries?.length, 1)
  assert.equal(s.bag.includes('小'), false)
  const b = knownBoard(41)
  b.phase = 'draft'
  b.choices = [16, 17, 18]
  choose(b, 0)
  assert.equal(b.discoveries?.[0].from, 3023)
  const t = knownBoard(11)
  start(t)
  const c = new Combat(t),
    u = t.slots[0]!
  c.b.hand = [c.card(u.uid, 0), c.card(u.uid, 0)]
  c.move(0, 1)
  assert.equal(c.b.hand[0].rank, 2)
  assert.ok(!t.discoveries)
})

test('秘藏赠送二星角色 · 结算时碰出三星，领取流程经过胜利页和读档仍然只结算一次', () => {
  for (const wave of [5, 25]) {
    const s = knownBoard(3627)
    s.wave = wave
    s.level = 9
    s.locked = true
    start(s)
    settle(s, true)
    s.vault = 1200
    const probe = structuredClone(s)
    cash(probe)
    const id = probe.slots[11]!.id
    assert.equal(heroes[id].cost, 5)
    for (let i = 0; i < 2; i++) assert.equal(recruit(s, id, false, 2), true)
    cash(s)
    const offer = s.discoveries![0]
    assert.equal(offer.from, id)
    assert.equal(offer.stars, 3)
    assert.equal(offer.cost, 5)
    assert.equal(s.slots[11]?.stars, 3)
    // During settlement the slot stays reserved until the player returns to preparation.
    assert.equal(discover(s, offer.serial, 0), false)
    const earned = s.gold
    cash(s)
    assert.equal(s.gold, earned)
    assert.equal(s.flags.crowns, 1)
    const after = reload(s)
    advance(after)
    if (wave === 25) {
      assert.equal(after.phase, 'won')
      assert.ok(reload(after))
      advance(after)
    }
    assert.equal(after.phase, 'prep')
    assert.equal(after.wave, wave + 1)
    assert.deepEqual(after.shop, s.shop)
    const next = reload(after)
    assert.deepEqual(next.discoveries, [offer])
    assert.ok(discover(next, offer.serial, 1))
    assert.equal(next.discoveries, undefined)
    assert.equal(next.flags.crowns, 1)
    assert.equal(next.gold, after.gold)
  }
})

test('奖励存档 · 无效阶位、重复角色、失效编号与非法难度触发回退', () => {
  const s = pair()
  buy(s, 3)
  const d = s.discoveries![0]
  const valid = d.options.slice()
  d.options[2] = d.options[0]
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
  d.options = valid
  d.cost = 5
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
  d.cost = 2
  d.serial = 99
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
  d.serial = 1
  assert.equal(decodeSave(JSON.stringify({ ...s, difficulty: 20 })), undefined)
  const old = newGame()
  delete old.difficulty
  assert.equal(rulesFor(reload(old)).turns, 35)
})

test('难度 · 新局从第一档起步，普通通关解锁下一档，旧局沿用原规则', () => {
  assert.equal(newGame().difficulty, defaultDifficulty)
  assert.ok(!validDifficulty(-1) && !validDifficulty(2.7) && !validDifficulty('1'))
  assert.equal(defaultDifficulty, 0)
  assert.equal(difficulties.length, 20)
  assert.equal(new Set(difficulties.map((r) => r.name)).size, 20)
  let records = initialLadder
  for (const { id } of difficulties) {
    assert.equal(id, records.highest)
    assert.equal(highestAvailable(records), id)
    for (const t of difficulties) assert.equal(available(t.id, records), t.id <= id)
    if (id !== 19) assert.equal(earned(19, records), records)
    const old = records
    records = earned(id, records)
    assert.equal(records.highest, Math.min(19, old.highest + 1))
    assert.equal(earned(id, records), records)
    assert.ok(validClears(records))
  }
  assert.equal(clearedTotal(records), 20)
  assert.equal(highestAvailable(records), 19)
  for (const bad of [-1, 1.5, 21, 255, '7', NaN, null]) assert.equal(validClears(bad), false)
  for (const { id: difficulty } of difficulties) {
    const s = deployedGame(80, 1, difficulty)
    // Leave one front unit so starting debuffs do not change the enemy template.
    s.slots.fill(null, 1, 3)
    const rules = rulesFor(s)
    assert.equal(s.sanity, rules.sanity)
    s.gold = 60
    assert.equal(interest(s), rules.interest)
    s.sanity -= 13
    s.wave = 5
    start(s)
    assert.deepEqual(s.b?.enemies, encounter(5, difficulty))
    assert.equal(s.b!.enemies[0].shield, Math.round(s.b!.enemies[0].max * rules.ward))
    settle(s, true)
    assert.equal(s.reward?.recovered, rules.recovery)
    assert.equal(reload(s).difficulty, difficulty)
  }
  for (let wave = 1; wave <= 26; wave++) {
    const enemies = difficulties.map(({ id }) => encounter(wave, id)[0])
    for (let i = 1; i < difficulties.length; i++) {
      const a = difficulties[i - 1],
        b = difficulties[i]
      assert.ok(
        b.turns <= a.turns && b.interest <= a.interest && b.recovery <= a.recovery && b.sanity <= a.sanity,
      )
      assert.ok(b.ward >= a.ward && b.edictInterval >= a.edictInterval)
      assert.ok(enemies[i].hp > enemies[i - 1].hp)
      assert.ok(enemies[i].atk > enemies[i - 1].atk)
    }
  }
})

test('难度 · 严格回合上限、首领战失利须重试、最终战全档重试', () => {
  for (const { id: d } of difficulties) {
    const s = deployedGame(7, 0, d)
    start(s)
    s.b!.turn = rulesFor(s).turns
    new Combat(s).end()
    assert.equal(s.phase, 'reward')
    assert.equal(s.reward?.win, false)
    for (const wave of [4, 5, 10, 20, 25, 30]) {
      const g = deployedGame(42, 0, d)
      g.wave = wave
      g.flags['draft' + wave] = 1
      start(g)
      settle(g, false)
      advance(g)
      assert.equal(g.wave, wave === 25 || (wave <= 25 && wave % 5 === 0 && d >= 10) ? wave : wave + 1)
    }
  }
})
test('律令间隔 · 手动与自动共享窗口，保留冷却中的充能与存档，跨战重置', () => {
  for (const { id: difficulty } of difficulties) {
    for (const law of [0, 1, 2, 3]) {
      let s = deployedGame(714, law, difficulty)
      start(s)
      let combat = new Combat(s)
      const interval = rulesFor(s).edictInterval
      combat.b.silver = 100
      assert.ok(canCommand(combat.b))
      combat.command()
      assert.equal(edictWait(combat.b), interval)
      combat.key(100)
      assert.equal(combat.b.silver, 100)
      assert.ok(interval >= 1)
      assert.equal(canCommand(combat.b), false)
      for (const foe of combat.b.enemies) foe.atk = 1
      for (let remaining = interval; remaining > 0; remaining--) {
        s = reload(s)
        combat = new Combat(s)
        assert.equal(edictWait(combat.b), remaining)
        const previous = structuredClone(s)
        combat.command()
        assert.deepEqual(s, previous)
        const automation = new Combat(structuredClone(s))
        automation.auto()
        assert.equal(automation.b.silver, 100)
        assert.equal(automation.b.nextEdict, combat.b.nextEdict)
        combat.end()
        assert.equal(s.phase, 'fight')
        assert.equal(combat.b.silver, 100)
      }
      assert.ok(canCommand(combat.b))
      combat.command()
      assert.equal(edictWait(combat.b), interval)
      assert.ok(combat.b.silver < 100)
      settle(s, true)
      advance(s)
      start(s)
      assert.equal(edictWait(s.b!), 0)
      assert.equal(s.b!.nextEdict, undefined)
    }
  }
})

test('旧版四档分别映射到 01、06、11、16，保留已存的战斗状态，后续指令使用当前档位冷却', () => {
  for (const [previous, level] of legacyRanks.entries()) {
    const g = deployedGame(441, 0, level)
    delete g.bans // saves from the original four ranks had no trait restrictions
    g.wave = 5
    start(g)
    g.b!.silver = 100
    new Combat(g).command()
    delete g.progression
    const old = { ...g, difficulty: previous }
    const loaded = decodeSave(JSON.stringify(old))!
    assert.equal(loaded.difficulty, level)
    assert.equal(loaded.progression, 'classic')
    assert.deepEqual(loaded.b, JSON.parse(JSON.stringify(g.b)))
    assert.deepEqual(reload(loaded), loaded)
    assert.equal(rulesFor(loaded).turns, [35, 25, 20, 12][previous])
    assert.equal(rulesFor(loaded).edictInterval, [1, 2, 3, 4][previous])
  }
  const bad = newGame(521)
  delete bad.progression
  assert.equal(decodeSave(JSON.stringify({ ...bad, difficulty: 4 })), undefined)
  assert.equal(decodeSave(JSON.stringify({ ...bad, progression: 'unknown' })), undefined)
})

test('旧版没有律令计时的战斗可继续，非法冷却日期不会覆盖有效存档', () => {
  const s = deployedGame(974, 1, 10)
  start(s)
  s.b!.silver = 100
  assert.equal(canCommand(reload(s).b!), true)
  s.b!.nextEdict = s.b!.turn + 99
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
  s.b!.nextEdict = 1.1
  assert.equal(decodeSave(JSON.stringify(s)), undefined)
})

test('配乐 · 五种场景、首次序奏、循环点与重返续播', () => {
  assert.deepEqual(
    [
      themeFor(false, false, 1),
      themeFor(true, false, 3),
      themeFor(true, true, 2),
      themeFor(true, true, 20),
      themeFor(true, true, 25),
    ],
    Object.keys(score),
  )
  for (const theme of Object.values(score)) {
    assert.equal(positionAt(0, 0, 79, theme.loop), 0)
    assert.equal(positionAt(0, 79, 79, theme.loop), theme.loop)
    assert.ok(Math.abs(positionAt(74, 4 * (79 - theme.loop) + 10, 79, theme.loop) - (5 + theme.loop)) < 1e-6)
  }
})
