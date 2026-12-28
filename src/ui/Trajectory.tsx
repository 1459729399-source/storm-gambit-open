import { useImperativeHandle, useState, useMemo, type Ref } from 'react'
import { ArrowLeftRight, Crosshair, X } from 'lucide-react'
import { cardDrop, forecast } from '../engine/forecast'
import { actors } from '../stage/layout'
import { byUid, heroes } from '../engine/model'
import { itemInfo } from '../engine/town'
import { Avatar, Item } from './Parts'
import { useMatch } from './state'
import './trajectory.css'

type Ghost = { tag: string; x: number; y: number; fromX: number; fromY: number; spot?: string }
export type DragControl = (point?: Ghost) => void

// Only the pointer layer rerenders for every movement. Recompute predictions
// when entering a different drop zone, never for each pixel of the cursor.
export function DragLayer({ ref }: { ref: Ref<DragControl> }) {
  const [point, update] = useState<Ghost>()
  useImperativeHandle(ref, () => update, [])
  const { s } = useMatch()
  if (!point) return null
  const [tag, index] = point.tag.split(':')
  if (tag === 'worn') return <GearGhost point={point} />
  if (tag === 'card') return <Trajectory point={point} index={+index} />
  return (
    <div className="dragGhost" style={{ left: point.x, top: point.y }}>
      {tag === 'slot' && s.slots[+index] ? (
        <Avatar u={s.slots[+index]!} />
      ) : tag === 'gear' && s.bag[+index] ? (
        <Item code={s.bag[+index]} />
      ) : null}
    </div>
  )
}

function GearGhost({ point }: { point: Ghost }) {
  const { s } = useMatch()
  const [, from, index] = point.tag.split(':')
  const code = byUid(s, +from)?.equip[+index]
  if (!code) return null
  const [kind, to, n] = (point.spot || '').split(':')
  const u = kind === 'worn' ? byUid(s, +to) : kind === 'slot' ? s.slots[+to] : undefined
  const swapped = u?.equip[+n]
  const valid = u && u.uid !== +from
  const hint =
    kind === 'bag'
      ? '卸回行囊'
      : !valid
        ? '拖至其他角色，或拖回行囊'
        : swapped
          ? '交换 · ' + itemInfo(swapped)[0]
          : u.equip.length === 3
            ? '装备已满 · 拖到装备上交换'
            : '交给 ' + heroes[u.id].name
  return (
    <>
      <div className="dragGhost transferGhost" style={{ left: point.x, top: point.y }}>
        <Item code={code} />
      </div>
      <span
        className="transferHint"
        style={{
          left: Math.min(1440, Math.max(160, point.x)),
          top: point.y < 109 ? point.y + 55 : point.y - 99,
        }}
      >
        {hint}
      </span>
    </>
  )
}

function Trajectory({ point, index }: { point: Ghost; index: number }) {
  const { s } = useMatch()
  const { x, y, fromX, fromY, spot } = point
  const drop = cardDrop(index, spot, y)
  const zone = drop ? spot : undefined
  const view = useMemo(() => forecast(s, index, drop), [s, index, zone])
  const positions = useMemo(() => actors(s).filter((a) => a.uid < 0), [s])
  if (!view) return null
  const moving = drop?.kind === 'move'
  const dx = x - fromX,
    dy = y - fromY
  const size = Math.hypot(dx, dy)
  const bow = Math.min(size * 0.34, 225)
  const cx = (x + fromX) / 2 + ((Math.sign(dx || 1) * dy) / Math.max(1, size)) * bow
  const cy = (y + fromY) / 2 - (Math.abs(dx) / Math.max(1, size)) * bow
  const path = 'M ' + fromX + ' ' + fromY + ' Q ' + cx + ' ' + cy + ' ' + x + ' ' + y
  const Icon = !view.valid ? X : moving ? ArrowLeftRight : Crosshair
  return (
    <div className={'trajectory' + (!view.valid ? ' invalid' : moving ? ' moving' : '')} aria-hidden="true">
      <svg width="1600" height="900" viewBox="0 0 1600 900">
        <path d={path} stroke="#14150f70" strokeWidth="7" />
        <path d={path} stroke="currentColor" strokeWidth="2.2" />
        <path
          className="pathLight"
          d={path}
          stroke="#fff9d6"
          strokeDasharray="2 27"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <circle cx={fromX} cy={fromY} r="8" fill="currentColor" stroke="#211f1a" strokeWidth="2" />
        <circle cx={fromX} cy={fromY} r="15" stroke="currentColor" strokeWidth="1" />
        <g transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="25" fill="#1b221dbc" stroke="currentColor" strokeWidth="1.6" />
          <g className="reticle" stroke="currentColor">
            <circle r="34" strokeWidth="2.2" strokeDasharray="33.4 20" />
            <path d="M0 -30 V-44 M0 30 V44 M-30 0 H-44 M30 0 H44" strokeWidth="2.6" />
          </g>
        </g>
      </svg>
      <Icon size={25} style={{ left: x, top: y }} />
      {view.targets.map(
        (v, i) =>
          v &&
          positions[i] && (
            <span
              key={i}
              className="predict"
              style={{ left: positions[i].x, top: positions[i].y - positions[i].h - 58 }}
            >
              {v}
            </span>
          ),
      )}
      <div className="aimCaption">
        <b>{view.name}</b>
        {view.text}
      </div>
    </div>
  )
}
