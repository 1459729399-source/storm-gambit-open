import type { Difficulty } from './difficulty'
import roster from '../data/roster.json'
import { badge, media, assets } from '../data/labels'
export { roster }
export type Hero = (typeof roster)[number]
export const heroes: Record<number, Hero> = Object.fromEntries(roster.map((h) => [h.id, h]))
export const art = assets
export const rig = (id: number, stars = 1) => String(id) + (stars >= 3 && art[id + '-alt'] ? '-alt' : '')
export const face = (id: number) =>
  media('art/' + id + '-face.webp', () => badge(heroes[id]?.name || '敌', id))
export const portrait = (id: number, stars = 1) =>
  media('art/' + rig(id, stars) + '-art.webp', () => badge(heroes[id]?.name || '敌', id, 'portrait', stars))
export const preview = (id: number, stars = 1) =>
  media('art/' + rig(id, stars) + '.webp', () => badge(heroes[id]?.name || '敌', id, 'piece', stars))

export type Unit = {
  uid: number
  id: number
  stars: number
  equip: string[]
  // Number of base copies from promotion rewards. Older saves retain their original sale value.
  freeCopies?: number
}
export type Card = {
  cid: number
  uid: number
  slot: number
  rank: number
  base: number[]
  owners?: number[]
  off: number
}
export type Enemy = {
  // Missing on ordinary enemies and fights saved before the campaign update.
  cycle?: number
  shell?: number
  bone?: number
  burn?: number
  voltage?: number
  mark?: number
  gilded?: number
  id: number
  name: string
  affinity: string
  max: number
  hp: number
  shield: number
  atk: number
  def: number
  poison: number
  weak: number
  frail: number
  expose: number
  stun: number
  reflect: number
  intent: number
  phase: number
}
export type LogEntry = { turn: number; text: string; detail?: string }
export type Volley = {
  from: number
  to: number
  kind: 'spark' | 'spore' | 'pursuit' | 'ember' | 'starlight' | 'burn'
  count: number
}
export type Assist = {
  turn: number
  text: string
  healing: number
  shield: number
  prevented: number
}
export type FX = {
  assists?: number[]
  spent?: number
  combined?: Record<number, number>
  volleys?: Volley[]
  guards?: number[]
  actor: number
  clip: string
  name: string
  rank?: number
  fields?: string[]
  resisted?: boolean
  promoted?: number[]
  strikers?: number[]
  events: { target: number; value: string; color: string }[]
}
export type Battle = {
  assists?: Record<number, Assist>
  deployment?: Record<number, Unit>
  arrivals?: number[]
  waiting?: number[] // Free casts on future endless turns, in deployment order.
  turn: number
  hp: number
  max: number
  shield: number
  ap: number
  resist: number
  deaths: number
  silver: number
  nextEdict?: number
  meter: Record<number, number>
  enemies: Enemy[]
  target: number
  hand: Card[]
  deck: Card[]
  discard: Card[]
  log: LogEntry[]
  fx: FX
  stats: Record<string, number>
  domains: Record<string, number>
  damage: Record<number, number>
  turnBuff: Record<string, number>
}
export type Prize = { item: string } | { gold: number } | { rolls: number }
export type StageRecord = {
  stage: string
  win: boolean
  turn: number
  total: number
  captain?: number
  peak?: number
  sanity?: number
  prize?: Prize
  income?: number
  drops?: string[]
}
export type Reward = {
  battleGold?: number
  choices?: Prize[]
  selection?: number
  claimed?: boolean
  recovered?: number
  vaultUsed?: boolean
  income: number
  base: number
  interest: number
  streak: number
  bonus: number
  lost: number
  drop: string[]
  win: boolean
}
export type Discovery = { serial: number; from: number; stars: number; cost: number; options: number[] }
export type Game = {
  accounts?: Record<number, import('./economy').Ledger>
  version: 1
  difficulty?: Difficulty
  progression?: 'classic' | 'ladder'
  // Absent on old saves and ranks without bans. Drawn once, before recruiting.
  bans?: string[]
  // Present only during an optional post-victory encounter.
  eyeOrigin?: Game
  discoveries?: Discovery[]
  seed: number
  next: number
  phase: 'prep' | 'fight' | 'draft' | 'reward' | 'won' | 'lost'
  wave: number
  level: number
  xp: number
  gold: number
  sanity: number
  wins: number
  streak: number
  slots: (Unit | null)[]
  shop: number[]
  locked: boolean
  bag: string[]
  free: number
  buffs: number[]
  choices: number[]
  rerolled: boolean[]
  edict: number
  silver?: number
  reserveEdict?: boolean
  b?: Battle
  reward?: Reward
  vault: number
  vaultAge: number
  history: StageRecord[]
  supply: number
  flags: Record<string, number>
  seals: string[]
  message: string
  notice: number
}
export function rand(s: Game) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export const pick = <T>(s: Game, items: T[]) => items[Math.floor(rand(s) * items.length)]
export function shuffle<T>(s: Game, a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const n = Math.floor(rand(s) * (i + 1))
    ;[a[n], a[i]] = [a[i], a[n]]
  }
  return a
}
export function tell(s: Game, msg: string) {
  s.notice++
  s.message = msg
}
export const stage = (n: number) => Math.ceil(n / 5) + '-' + (((n - 1) % 5) + 1)
export const place = (n: number) => ['雾港序曲', '旧城寻踪', '静默巡游', '黄昏来客', '时代终幕'][(n - 1) % 5]
export const waveType = (n: number) => ['补给', '常规', '常规', '精英', '首领'][(n - 1) % 5]
export const frontMax = (s: Game) => (s.buffs.includes(25) || s.level === 11 ? 5 : 4)
export const units = (s: Game, from = 0, end = 11) => s.slots.slice(from, end).filter((u): u is Unit => !!u)
export const front = (s: Game) => units(s, 0, 5)
export const rear = (s: Game) => units(s, 5)
export const byUid = (s: Game, uid: number) => s.slots.find((a) => a?.uid === uid) as Unit | undefined
export const battleUnit = (s: Game, uid: number) => s.b?.deployment?.[uid] || byUid(s, uid)
export const has = (s: Game, num: number) => s.buffs.includes(num)
export const capacity = (s: Game) =>
  Math.min(frontMax(s) + 6, s.level + (s.flags.crowns || 0) + Number(has(s, 25)))
export const skillKey = (u: Unit, n: number) => u.id + '-' + n
export const formatNum = (n: number) => Math.round(n).toLocaleString('en-US')
export const affinityBonus = (a: string, b: string) =>
  ['木岩', '岩星', '星兽', '兽木', '灵智', '智灵'].includes(a + b) ? 1.3 : 1
export const edicts = [
  ['最初的刻度', '抽取 2 张牌，并使 2 张随机手牌升阶。'],
  ['伟大的乐队', '回复 2 算力，前线激情 +25%，本回合移牌免费。'],
  ['未锈之盾', '获得最大生命 22% 的护盾，本回合死抗 +25%。'],
  ['重塑的诱惑', '弃置并重抽等量手牌，重抽的牌本回合费用 −1。'],
]
export const stages = ['泰晤士河畔', '齿轮长街', '午夜剧院', '最后的钟楼', '逆流终站']
export const districts = (n: number) => stages[Math.ceil(n / 5) - 1] || '无尽暴雨'
