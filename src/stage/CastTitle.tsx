import type { CSSProperties } from 'react'
import { type Signal, palette } from './timing'
import { heroes, portrait } from '../engine/model'
import { Dial } from '../ui/Parts'

export function CastTitle({ signal, stars }: { signal: Signal; stars: number }) {
  const { hero, fx, speed, title, big, motif, over } = signal
  const h = heroes[hero]
  if (!h || !fx.clip) return null
  const [base, light] = palette[motif]
  return (
    <>
      <div className="skillLabel">
        <b>{h.name}</b>
        {title}
      </div>
      {big && (
        <div
          className={'curtain' + (over ? ' overlimit' : '')}
          style={
            {
              '--accent': base,
              '--illume': light,
              '--s': speed,
              animationDuration: (over ? 1.05 : 0.91) / speed + 's',
            } as CSSProperties
          }
        >
          <Dial size={790} />
          <img src={portrait(hero, stars)} alt="" />
          <div>
            <small>
              {h.name} <i>{h.en}</i>
            </small>
            <b>{title}</b>
            <em>
              {signal.legend ? '三星洞悉　·　' : ''}
              {fx.name}
            </em>
          </div>
        </div>
      )}
    </>
  )
}
