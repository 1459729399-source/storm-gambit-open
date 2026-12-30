import { cardArt, skillArt } from '../data/skillArt'
import { spells, secondaryPower } from '../data/spells'
import {
  attackAffinity,
  canMerge,
  cardInfo,
  cardName,
  cost,
  moveCost,
  playRank,
  ritualNeedsTarget,
  ritualReady,
  spellScale,
} from '../engine/battle'
import { battleUnit, front, heroes, type Game, type Card, type Unit } from '../engine/model'
import { tiers } from '../engine/town'
import type { Signal } from '../stage/timing'
import { SkillAttribute, Stars } from './Parts'
import { useHandMotion } from './handMotion'
import { useMatch } from './state'
import './hand.css'

function hasAdvantage(s: Game, id: number, slot: number) {
  const b = s.b!
  const target = b.enemies[b.target]
  const direct = slot === -4 || spells[id][slot === -6 ? 2 : slot]?.power
  return !!direct && target?.hp > 0 && attackAffinity(id, target) > 1
}

function Power({
  id,
  slot,
  rank = 1,
  over = false,
}: {
  id: number
  slot: number
  rank?: number
  over?: boolean
}) {
  const { s } = useMatch()
  const p = spells[id][slot]
  if (!p?.power) return null
  const percent = Math.round(100 * p.power * spellScale(s, slot, rank, over))
  return (
    <em>
      {p.all ? '群体' : '单体'}
      {heroes[id].damage}创伤　{p.all ? '主/次' : '基础倍率'}{' '}
      <strong>
        {percent}%{p.all ? ' / ' + Math.round(percent * secondaryPower) + '%' : ''}
        {p.hits ? ' × ' + p.hits : ''}
      </strong>
    </em>
  )
}

function Advantage() {
  return <span className="advantage">克制</span>
}

export function Incantation({
  card: c,
  i,
  quiet = false,
  signal,
}: {
  card: Card
  i: number
  quiet?: boolean
  signal?: Signal
}) {
  const { s, fight, setAuto, busy, drag } = useMatch()
  const h = heroes[battleUnit(s, c.uid)!.id]
  const price = cost(s, c)
  const b = s.b!
  const p = c.slot >= 0 ? spells[h.id][c.slot] : null
  const dragged = drag?.startsWith('card:') ? b.hand[Number(drag.split(':')[1])] : undefined
  const pair =
    !quiet &&
    !busy &&
    (dragged
      ? dragged.cid !== c.cid && canMerge(s, c, dragged)
      : b.hand.some((other) => other.cid !== c.cid && canMerge(s, c, other)))
  const unpayable = b.ap < price
  const name = cardName(s, c)
  const strong = !quiet && hasAdvantage(s, h.id, c.slot)
  const rank = p ? playRank(s, c) : c.rank
  const move = moveCost(s)
  const tip = 'card-tip-' + c.cid
  const promoted = signal?.fx.promoted?.includes(c.cid)
  const label = (
    <span className="spellText">
      <strong>{name}</strong>
      <span>{c.slot === -1 ? '污染' : h.name}</span>
    </span>
  )
  return (
    <button
      className={
        'handCard tier' +
        c.rank +
        (p ? ' illustrated' : ' special') +
        (pair ? ' pairable' : '') +
        (quiet ? ' quiet' : '') +
        (unpayable && !quiet ? ' unpaid' : '') +
        (!quiet && drag === 'card:' + i ? ' gripped' : '')
      }
      disabled={quiet || busy}
      aria-describedby={quiet || drag ? undefined : tip}
      aria-keyshortcuts={quiet ? undefined : String(i + 1)}
      data-card={quiet ? undefined : c.cid}
      data-card-hero={h.id}
      data-card-slot={c.slot}
      data-source={quiet ? undefined : 'card:' + i}
      data-spot={quiet ? undefined : 'card:' + i}
      aria-label={
        name +
        ' ' +
        c.rank +
        '阶 ' +
        price +
        '算力 · ' +
        h.name +
        (strong ? ' · 克制' : '') +
        (pair ? ' · 可合' : '')
      }
      onClick={() => {
        if (!quiet) {
          setAuto(false)
          fight((a) => a.play(i))
        }
      }}
    >
      <span className="cardFace">
        <span className="ink">
          <img src={cardArt(h.id, c.slot)} alt="" draggable={false} />
          <strong>{p ? h.name : name}</strong>
        </span>
        <Stars n={c.rank} card />
        {strong && <Advantage />}
        {pair && <span className="mergeTag">可合</span>}
        <span className="price">{price}</span>
        {c.slot === -1 ? (
          <span className="noiseLabel">污 染</span>
        ) : (
          <SkillAttribute spell={p ?? c.slot} onCard />
        )}
        {promoted && <i className="shimmer" key={signal?.id} />}
      </span>
      {quiet
        ? label
        : !drag && (
            <span className="tooltip" role="tooltip" id={tip}>
              <b>
                {label}
                <SkillAttribute spell={p ?? c.slot} />
              </b>
              <span>{cardInfo(s, c)}</span>
              <em>
                {c.rank} 阶　{price} 算力{rank !== c.rank && '　按 ' + rank + ' 阶施放'}
              </em>
              {p && <Power id={h.id} slot={c.slot} rank={rank} />}
              {strong && <em>对当前目标克制 ×1.3</em>}
              {pair && (
                <em>
                  同名同阶可合成　{move ? (b.ap < move ? '移牌算力不足' : '移牌需 1 算力') : '免费移牌'}
                </em>
              )}
              <em>{unpayable ? '算力不足' : '点击打出，或拖向目标'}</em>
            </span>
          )}
    </button>
  )
}

// A ready ritual is a shortcut to the existing gauge. It never enters the draw pile,
// takes a hand slot, or participates in the order used by merges and number keys.
function RitualCard({ unit, over }: { unit: Unit; over: boolean }) {
  const { s, chooseRitual, busy, drag } = useMatch()
  const hero = heroes[unit.id]
  const b = s.b!
  const title = over ? '超限爆发' : '至终的仪式'
  const strong = hasAdvantage(s, hero.id, 2)
  const tip = 'ritual-tip-' + unit.uid
  const description = over ? hero.ultimate : hero.ultimate.split(/\s*\/?\s*超限：/)[0]
  return (
    <button
      className={'ritualCard' + (over ? ' empowered' : '')}
      data-ritual={unit.uid}
      disabled={busy}
      aria-describedby={drag ? undefined : tip}
      aria-label={hero.name + ' · ' + title + ' · ' + b.meter[unit.uid] + '% 激情'}
      onClick={() => chooseRitual(unit.uid)}
    >
      <span className="cardFace">
        <img className="ritualArt" src={skillArt(unit.id, 2)} alt="" draggable={false} />
        <svg
          className="ritualTrim"
          viewBox="0 0 132 232"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path d="M2 230V66a64 64 0 1 1 128 0v164H2Z M6 218V67a60 60 0 0 1 120 0v151" />
          <path
            d="M1 74h6m118 0h6M1 168h6m118 0h6M2 192c26 42 73 48 106 16l21-22M5 221q67 23 119-25"
            strokeWidth=".8"
          />
          <path d="M66 0l3 6-3 6-3-6Z M4 105l3 6-3 6-3-6Z M128 105l3 6-3 6-3-6Z" fill="currentColor" />
        </svg>
        <span className="ritualName">{hero.name} · 仪式</span>
        {over && <span className="ritualSeal">超限</span>}
        {strong && <Advantage />}
      </span>
      {!drag && (
        <span className="tooltip" role="tooltip" id={tip}>
          <b>
            {hero.name}　·　{title}
          </b>
          {description && <span>{description}</span>}
          <Power id={unit.id} slot={2} over={over} />
          {strong && <em>对当前目标克制 ×1.3</em>}
          <em>
            激情 {b.meter[unit.uid]}%　·　{ritualNeedsTarget(unit) ? '点击选择目标' : '点击施放'}
          </em>
        </span>
      )}
    </button>
  )
}

export function Hand({ signal }: { signal?: Signal }) {
  const { s, cfg, speed } = useMatch()
  const b = s.b!
  const quick = tiers(s).仪式 >= 8
  const rituals = front(s).filter((u) => ritualReady(b, u.uid, quick))
  const { ref, flights } = useHandMotion(s, signal, cfg.reduce, rituals)
  const count = b.hand.length + rituals.length
  return (
    <div
      ref={ref}
      className={'hand' + (count > 8 ? ' many' : '')}
      style={{ '--pace': signal?.speed ?? speed } as React.CSSProperties}
    >
      {rituals.map((u) => (
        <RitualCard key={'ritual-' + u.uid} unit={u} over={quick || b.meter[u.uid] >= 200} />
      ))}
      {b.hand.map((c, i) => (
        <Incantation key={c.cid} card={c} i={i} signal={signal} />
      ))}
      {!count && <div className="handBlank">本回合手牌已用尽</div>}
      <div ref={flights} className="flightLayer" aria-hidden="true" />
    </div>
  )
}
