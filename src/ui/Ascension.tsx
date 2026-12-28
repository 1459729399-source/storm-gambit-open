import { heroes, portrait, art, rig, type Unit } from '../engine/model'
import { Dial, Stars, seq } from './Parts'

export type Promotion = { u: Unit; at: number }
export function Ascension({ event }: { event: Promotion }) {
  const { u } = event,
    h = heroes[u.id],
    final = u.stars === 3
  return (
    <div aria-live="polite" className={'ascension ' + (final ? 'insight' : 'growth')}>
      <div className="starburst">
        {seq(27).map((i) => (
          <i
            key={i}
            style={
              {
                '--a': i * 137.5 + 'deg',
                '--r': 90 + (i % 9) * 19 + 'px',
                '--d': (i % 5) * 0.055 + 's',
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <Dial size={final ? 585 : 305} />
      <img src={portrait(u.id, u.stars)} alt="" />
      <div className="ascendTitle">
        <small className="latin">{final ? 'INSIGHT　 /　III' : 'INSIGHT　 /　II'}</small>
        <h2>{h.name}</h2>
        <Stars n={u.stars} />
        {final && <p>{art[rig(u.id, u.stars)].skin}</p>}
      </div>
    </div>
  )
}
