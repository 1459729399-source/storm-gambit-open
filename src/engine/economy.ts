import type { Game } from './model'

// Keep one aggregate per attempt (not per wave number). A retry gets its own
// page. Reward choices and vault payouts still belong to the completed attempt.
export const goldLabels = {
  base: '基础收入',
  interest: '利息',
  streak: '连胜或连败',
  victory: '胜利奖励',
  insurance: '连败保险',
  hunt: '猎获',
  treasury: '享乐宝库',
  empire: '黄金帝国',
  award: '自选金币',
  vault: '重塑秘藏',
  draft: '名人卡',
  forge: '锻造炉',
  overflow: '满席补偿',
  sale: '出售角色',
  recruit: '招募角色',
  roll: '刷新商店',
  xp: '购买经验',
} as const
type GoldSource = keyof typeof goldLabels
export type Ledger = { opening: number; flow: Partial<Record<GoldSource, number>> }
export function accountIndex(s: Game) {
  const finished = s.eyeOrigin || ['won', 'lost', 'reward'].includes(s.phase)
  return Math.max(0, s.history.length - (finished ? 1 : 0))
}
export function postGold(s: Game, source: GoldSource, value: number) {
  if (!value || s.eyeOrigin) return
  const pages = (s.accounts ??= {})
  const index = accountIndex(s)
  const entry: Ledger = (pages[index] ??= { opening: s.gold, flow: {} })
  entry.flow[source] = (entry.flow[source] ?? 0) + value
  s.gold += value
}
export function balanceSheet(record: Ledger) {
  const entries = (Object.keys(goldLabels) as GoldSource[]).flatMap((source) => {
    const value = record.flow[source]
    return value ? [{ source, label: goldLabels[source], value }] : []
  })
  const income = entries.reduce((n, x) => n + Math.max(0, x.value), 0)
  const spent = entries.reduce((n, x) => n + Math.max(0, -x.value), 0)
  return { entries, income, spent, opening: record.opening, closing: record.opening + income - spent }
}
export function validAccounts(accounts: Game['accounts'], length: number) {
  if (accounts === undefined) return true
  if (!accounts || typeof accounts !== 'object' || Array.isArray(accounts)) return false
  return Object.entries(accounts).every(([k, entry]) => {
    if (
      !/^(0|[1-9]\d*)$/.test(k) ||
      Number(k) > length ||
      !entry ||
      !Number.isSafeInteger(entry.opening) ||
      entry.opening < 0 ||
      !entry.flow ||
      typeof entry.flow !== 'object' ||
      Array.isArray(entry.flow)
    )
      return false
    return Object.entries(entry.flow).every(
      ([source, n]) => Object.hasOwn(goldLabels, source) && Number.isSafeInteger(n),
    )
  })
}

// A battle pays immediately. Settlement displays this subtotal but never pays it twice.
// Copies, echoes and extra turns all use the same account, including after a reload.
const limits = { hunt: 3, treasury: 5, empire: 15 } as const
export function battleCoins(s: Game, source: keyof typeof limits, requested = 1) {
  if (s.eyeOrigin || s.phase !== 'fight' || !s.b) return 0
  const key = 'coins.' + source
  const stats = s.b.stats
  const paid = stats[key] || 0
  const amount = Math.max(0, Math.min(requested, limits[source] - paid))
  if (amount) {
    stats[key] = paid + amount
    stats.coins = (stats.coins || 0) + amount
    postGold(s, source, amount)
  }
  return amount
}

export const vaultLimit = 1200
export function deposit(s: Game, points: number) {
  if (!s.eyeOrigin && s.vault < vaultLimit) s.vault = Math.min(vaultLimit, s.vault + points)
}
export function investment(s: Game) {
  if (s.vaultAge < 3 || s.vault <= 0 || s.vault >= vaultLimit) return 0
  return Math.min(Math.ceil(s.vault * 0.3), 70, vaultLimit - s.vault)
}
