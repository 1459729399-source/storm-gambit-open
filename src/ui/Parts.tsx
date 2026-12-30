import { badge, media, hasMedia } from '../data/labels'
import type { ReactNode } from 'react'
import { X, ArrowRight, Feather } from 'lucide-react'
import { face, heroes, type Unit } from '../engine/model'
import { itemInfo, saleDetails } from '../engine/town'
import type { Spell } from '../data/spells'
import { emblems } from '../data/rules'
import { traitIcon, traitIcons } from '../data/traitArt'
export type Panel =
  | 'pause'
  | 'bans'
  | 'drillPick'
  | 'support'
  | 'resist'
  | 'files'
  | 'loadConfirm'
  | 'saveConfirm'
  | 'sanity'
  | 'settings'
  | 'guide'
  | 'atlas'
  | 'edict'
  | 'gear'
  | 'log'
  | 'accounts'
  | 'deck'
  | 'lineup'
  | 'restart'
  | 'buffs'
  | 'exit'
  | 'sell'
  | 'enemies'
  | 'unit'
  | 'trait'
  | 'history'
  | 'odds'
  | 'none'
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
export function Dial({ size = 100 }: { size?: number }) {
  return (
    <svg
      className="dial"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth=".45"
      aria-hidden
    >
      {[99, 95, 88, 85, 69, 65].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} strokeDasharray={r === 69 ? '1 2' : undefined} />
      ))}
      {seq(120).map((i) => (
        <path
          key={i}
          transform={'rotate(' + i * 3 + ' 100 100)'}
          d={'M100 5v' + (i % 10 === 0 ? 10 : i % 5 === 0 ? 6 : 3)}
        />
      ))}
      {seq(12).map((i) => (
        <path
          key={i}
          transform={'rotate(' + i * 30 + ' 100 100)'}
          d="M100 13l3 9-3 8-3-8z"
          fill={i % 3 ? 'none' : 'currentColor'}
        />
      ))}
      <path d="M100 15L174 143H26ZM100 185L26 57H174ZM100 1V199M1 100H199" />
      <circle cx="100" cy="100" r="43" />
      <circle cx="100" cy="100" r="39" strokeDasharray="1 1" />
    </svg>
  )
}
export function Seal({ size = 44 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden
    >
      <circle cx="32" cy="32" r="24" />
      <circle cx="32" cy="32" r="21" strokeDasharray="1 2" />
      <path d="M32 1L54 32 32 63 10 32Z M2 32H17M47 32H62" />
      <path d="M20 16H44L29 32 44 48H20L35 32Z" fill="currentColor" />
      <path d="M13 13L51 51M51 13L13 51" strokeWidth=".5" />
    </svg>
  )
}
// Stable local icon slots for each affinity.
const affinities: Record<string, number> = { 岩: 1, 星: 2, 木: 3, 兽: 4, 灵: 5, 智: 6 }
export function AffinitySeal({ id }: { id: number }) {
  return (
    <img
      className="affinitySeal"
      src={media('affinity/seal-' + affinities[heroes[id].affinity] + '.png', () =>
        badge(heroes[id].affinity, id, 'mark'),
      )}
      alt=""
      draggable={false}
    />
  )
}
// Category labels for optional local icons. Custom hand cards use
// the corresponding effect label too, except pollution (a discard cost).
const categories = {
  1: '攻击',
  3: '减益',
  4: '增益',
  5: '反击',
  6: '治疗',
  11: '复合',
  14: '能量',
} as const
const generatedCards: Partial<Record<number, keyof typeof categories>> = {
  [-2]: 6,
  [-3]: 4,
  [-4]: 1,
  [-5]: 4,
  [-6]: 11,
  [-7]: 1,
  [-8]: 14,
}
function actionLabel(p: Spell | number): keyof typeof categories | undefined {
  if (typeof p === 'number') return generatedCards[p]
  if (p.heal && p.power) return 11
  if (p.heal || p.regen) return 6
  if (p.counter) return 5
  if (p.weak || p.expose || p.poison || p.frail) return 3
  if (p.power) return 1
  if (p.charge && p.energy) return 14
  return 4
}
export function SkillAttribute({ spell, onCard = false }: { spell: Spell | number; onCard?: boolean }) {
  const n = actionLabel(spell)
  if (!n) return null
  const label = categories[n]
  if (!hasMedia('affinity/action-' + n + '.png')) {
    return onCard ? (
      <span className="cardType typeLabel">{label}</span>
    ) : (
      <i className="skillCategory" role="img" aria-label={label} title={label}>
        {label}
      </i>
    )
  }
  if (onCard)
    return (
      <span className="cardType">
        <img src={'./affinity/action-' + n + '.png'} alt={label} draggable={false} />
      </span>
    )
  return (
    <i
      className="skillAttribute"
      role="img"
      aria-label={label}
      title={label}
      style={{ backgroundImage: 'url(./affinity/action-' + n + '.png)' }}
    />
  )
}
export function Stars({ n, card = false }: { n: number; card?: boolean }) {
  return (
    <span className={card ? 'cardRank' : 'stars'} role="img" aria-label={n + (card ? ' 阶' : ' 星')}>
      {seq(n).map((i) => (
        <img
          key={i}
          src={media('affinity/rank-' + n + '.png', () => badge('★', n, 'mark', 3))}
          alt=""
          draggable={false}
        />
      ))}
      {card && seq(3 - n).map((i) => <i key={'empty' + i} />)}
    </span>
  )
}
export function Mark({ trait, size = 22 }: { trait: string; size?: number }) {
  if (affinities[trait])
    return (
      <img
        className="affinity"
        width={size}
        height={size}
        src={media('affinity/' + affinities[trait] + '.png', () => badge(trait, 0, 'mark'))}
        alt=""
        title={trait + '系灵感'}
        draggable={false}
      />
    )
  if (!traitIcons[trait]) return null
  return (
    <img
      className="traitMark"
      data-mark={trait}
      width={size}
      height={size}
      src={traitIcon(trait)}
      alt=""
      draggable={false}
    />
  )
}
export const sortColor = ['', '#c1c5b4', '#83cead', '#85bfe7', '#dba8e6', '#ffce7e']
export function Avatar({ u }: { u: Unit }) {
  return (
    <div className="avatar" style={{ borderColor: sortColor[heroes[u.id].cost] }}>
      <img src={face(u.id)} draggable={false} alt={heroes[u.id].name} />
      <Stars n={u.stars} />
    </div>
  )
}
export function EdictArt({ index }: { index: number }) {
  const art = 'props/edict-' + (index + 1) + '.webp'
  return (
    <img
      className="edictArt"
      src={media(art, () => badge(['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][index], index))}
      alt=""
      draggable={false}
    />
  )
}
export const coinLabel = () => media('props/currency.png', () => badge('金', 3, 'square', 3))
export function RewardIcon({ ticket = false }: { ticket?: boolean }) {
  return (
    <img
      className={ticket ? 'rewardIcon ticketIcon' : 'rewardIcon coinIcon'}
      src={ticket ? media('props/ticket.png', () => badge('券', 0)) : coinLabel()}
      alt=""
      draggable={false}
    />
  )
}
export function SaleValue({ unit, dragging = false }: { unit: Unit; dragging?: boolean }) {
  const { free, priced, cost, deduction, value } = saleDetails(unit)
  const math = priced ? priced + '张×' + cost + '金' + (deduction ? ' − 折价1金' : '') : ''
  const gifts = free ? free + '张赠卡不计价' : ''
  return (
    <span className="saleValue">
      <span>
        {dragging && '拖至此处'}
        {value ? '出售' : '遣返'}
        {dragging && ' ' + heroes[unit.id].name}
        <Coin value={value} />
      </span>
      {(free > 0 || unit.stars > 1) && <small>{[math, gifts].filter(Boolean).join(' · ')}</small>}
    </span>
  )
}
export function Coin({ value }: { value: number }) {
  return (
    <span className="coin">
      <RewardIcon />
      {value}
    </span>
  )
}
export function Item({ code }: { code: string }) {
  const g = code.replace('+', '')
  return (
    <span
      className={'object ' + (code[0] === '+' ? 'radiant' : g.length === 2 ? 'complete' : '')}
      title={itemInfo(code).join(' · ')}
    >
      <img
        src={media('props/' + g + '.png', () => badge(itemInfo(code)[0].slice(0, 2), g.charCodeAt(0)))}
        alt={itemInfo(code)[0]}
      />
      {emblems[g] && (
        <b>
          <Mark trait={emblems[g]} size={15} />
        </b>
      )}
    </span>
  )
}
export function Action({
  children,
  onClick,
  disabled = false,
  cls = '',
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  cls?: string
}) {
  return (
    <button disabled={disabled} className={'action ' + cls} onClick={onClick}>
      <span>{children}</span>
      <ArrowRight size={27} strokeWidth={1.4} />
    </button>
  )
}
export function Dialog({
  title,
  en,
  headerAction,
  children,
  close,
  cls = '',
}: {
  title: string
  en: string
  headerAction?: ReactNode
  children: ReactNode
  close: () => void
  cls?: string
}) {
  return (
    <div
      className="veil"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className={'dialog ' + cls} role="dialog" aria-modal aria-label={title}>
        <header>
          <Feather size={26} />
          <h2>{title}</h2>
          <span className="latin">{en}</span>
          {headerAction}
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
