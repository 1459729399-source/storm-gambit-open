import { badge, media } from '../data/labels'
import type { ReactNode } from 'react'
import {
  X,
  ArrowRight,
  Orbit,
  Swords,
  HeartPulse,
  Zap,
  Ban,
  Flame,
  Skull,
  Theater,
  HandHelping,
  Shield,
  Music2,
  ArrowUpFromLine,
  PackageOpen,
  Sparkle,
  Star,
  Flower2,
  Gem,
  Eye,
  Brain,
  Feather,
  Coins,
} from 'lucide-react'
import { face, heroes, type Unit } from '../engine/model'
import { itemInfo } from '../engine/town'
import { emblems } from '../data/rules'
export type Panel =
  | 'pause'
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
export function Mark({ trait, size = 22 }: { trait: string; size?: number }) {
  const Icon =
    (
      {
        仪式: Theater,
        薪血: Flame,
        电能: Zap,
        中毒: Skull,
        启示: Orbit,
        额外行动: Music2,
        幕后策应: HandHelping,
        守护: Shield,
        升阶: ArrowUpFromLine,
        缄默: Ban,
        重塑秘藏: PackageOpen,
        机械升华: Swords,
        木: Flower2,
        星: Star,
        岩: Gem,
        兽: HeartPulse,
        智: Brain,
        灵: Eye,
      } as Record<string, typeof Zap>
    )[trait] || Sparkle
  return <Icon size={size} strokeWidth={1.6} />
}
export const sortColor = ['', '#c1c5b4', '#83cead', '#85bfe7', '#dba8e6', '#ffce7e']
export function Stars({ n }: { n: number }) {
  return (
    <span className={'stars rank' + n}>
      {seq(n).map((i) => (
        <svg key={i} width="18" height="17" viewBox="0 0 18 17">
          <path fill="currentColor" fillRule="evenodd" d="M9 1L17 16H1ZM9 5L5 13H13Z" />
          <circle cx="9" cy="10" r="1.5" fill="currentColor" />
        </svg>
      ))}
    </span>
  )
}
export function Avatar({ u }: { u: Unit }) {
  return (
    <div className="avatar" style={{ borderColor: sortColor[heroes[u.id].cost] }}>
      <img src={face(u.id)} draggable={false} alt={heroes[u.id].name} />
      <Stars n={u.stars} />
    </div>
  )
}
export function Coin({ value }: { value: number }) {
  return (
    <span className="coin">
      <Coins size={21} strokeWidth={1.6} />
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
  children,
  close,
  cls = '',
}: {
  title: string
  en: string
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
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
