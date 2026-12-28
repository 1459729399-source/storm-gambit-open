import { intent } from './encounter'
import { cardName, Combat, cost, moveCost } from './battle'
import { formatNum, type Game, type Enemy } from './model'

// Preview and commit share both target validation and the actual combat rules.
// The copy owns its PRNG and card IDs, including all follow-up spells.
export type CardDrop = { kind: 'play'; target?: number } | { kind: 'move'; to: number }

export function cardDrop(index: number, spot: string | undefined, y: number): CardDrop | undefined {
  if (!spot) return
  if (spot === 'play' && y >= 108 && y < 610) return { kind: 'play' }
  const [kind, token] = spot.split(':')
  const to = Number(token)
  if (!Number.isInteger(to) || to < 0) return
  if (kind === 'enemy') return { kind: 'play', target: to }
  if (kind === 'card' && to !== index) return { kind: 'move', to }
}

export function applyDrop(c: Combat, index: number, action: CardDrop) {
  if (action.kind === 'move') return c.move(index, action.to)
  if (action.target !== undefined) {
    if (!c.b.enemies[action.target]?.hp) return
    c.b.target = action.target
  }
  c.play(index)
}

function inflicted(before: Enemy, after: Enemy) {
  const list: string[] = []
  if (before.hp - after.hp > 0) list.push('−' + formatNum(before.hp - after.hp))
  if (before.shield - after.shield > 0) list.push('破盾 ' + formatNum(before.shield - after.shield))
  if (!after.hp) list.push('击溃')
  else {
    if (after.poison > before.poison) list.push('毒 +' + (after.poison - before.poison))
    for (const [key, label] of [
      ['stun', '眩晕'],
      ['frail', '易伤'],
      ['expose', '破防'],
      ['weak', '虚弱'],
      ['burn', '燃烧'],
      ['mark', '标记'],
    ] as const) {
      if ((after[key] || 0) > (before[key] || 0)) list.push(label)
    }
  }
  return list.slice(0, 3).join('  ')
}

export function forecast(s: Game, index: number, drop: CardDrop | undefined) {
  const b = s.b
  const card = b?.hand[index]
  if (!b || !card || s.phase !== 'fight') return
  const name = cardName(s, card)
  const blocked = (text: string) => ({ name, text, valid: false, targets: [] as string[] })
  if (!drop) return blocked('松手取消')
  const move = drop.kind === 'move'
  const price = move ? moveCost(s) : cost(s, card)
  if (price > b.ap) return blocked('算力不足  ·  需要 ' + price + ' 点')
  const g = structuredClone(s)
  const combat = new Combat(g)
  const previous = combat.b.fx
  const focus = drop.kind === 'play' ? (drop.target ?? b.target) : b.target
  applyDrop(combat, index, drop)
  const after = combat.b
  if (after.fx === previous) return blocked('松手取消')
  const targets = b.enemies.map((enemy, i) => (enemy.hp ? inflicted(enemy, after.enemies[i]) : ''))
  const deltas: string[] = []
  const hp = after.hp - b.hp,
    shield = after.shield - b.shield
  if (hp) deltas.push('生命 ' + (hp > 0 ? '+' : '') + formatNum(hp))
  if (shield > 0) deltas.push('护盾 +' + formatNum(shield))
  const count = targets.filter(Boolean).length
  const merges = (after.stats.merged || 0) - (b.stats.merged || 0)
  if (move)
    deltas.unshift(
      merges ? '移牌合卡' + (merges > 1 ? ' ×' + merges : '') : '移至第 ' + (drop.to + 1) + ' 位',
    )
  else if (count > 1) deltas.unshift('影响 ' + count + ' 名敌人')
  else if (count === 1) deltas.unshift(b.enemies[targets.findIndex(Boolean)]?.name)
  else if (b.enemies[focus] && card.slot === -4) deltas.unshift(b.enemies[focus].name)
  else if (!deltas.length) deltas.push('打出神秘术')
  if (b.enemies[0]?.cycle !== undefined && after.enemies[0]?.hp) {
    const from = intent(s, b.enemies[0]),
      to = intent(g, after.enemies[0])
    if (to.label === '中断' && from.kind !== 5) deltas.unshift('中断首领')
    else if (b.enemies[0].phase !== after.enemies[0].phase) deltas.unshift('首领转阶段')
    else if (from.kind !== 1 && from.value * from.count > to.value * to.count)
      deltas.unshift('首领伤害 −' + formatNum(from.value * from.count - to.value * to.count))
  }
  if (!move && merges > 0) deltas.push(merges > 1 ? merges + ' 次合卡' : '相邻合卡')
  if (move) {
    const gain = Object.entries(after.meter).reduce((n, [key, v]) => n + v - (b.meter[+key] || 0), 0)
    if (gain > 0) deltas.push('激情 +' + gain + '%')
    if (after.silver > b.silver) deltas.push('银钥 +' + (after.silver - b.silver))
  }
  deltas.push('算力 ' + b.ap + ' → ' + after.ap)
  return { name, text: deltas.join('　·　'), valid: true, targets }
}
