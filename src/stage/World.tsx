import { hasMedia } from '../data/labels'
import { useEffect, useRef, useState } from 'react'
import type { Game } from '../engine/model'
import { battleUnit, heroes, preview, rig } from '../engine/model'
import { feedback } from './feedback'
import { actors } from './layout'
import type { Scene } from './scene'
import { Sequence } from './effects'
import type { Signal } from './timing'
import { Rain } from '../ui/Cover'

export function World({
  s,
  speed,
  reduced,
  signal,
  onReady,
}: {
  s: Game
  speed: number
  reduced: boolean
  signal?: Signal
  onReady?: (ready: boolean) => void
}) {
  const list = actors(s)
  const guest = signal && battleUnit(s, signal.fx.actor)
  if (guest && !list.some((a) => a.uid === guest.uid))
    list.push({
      uid: guest.uid,
      skin: rig(guest.id, guest.stars),
      id: guest.id,
      x: 460,
      y: 557,
      h: 236,
      flip: true,
      dead: false,
    })
  const era = Math.floor((s.wave - 1) / 5) % 5
  const root = useRef<HTMLDivElement>(null)
  const low = useRef<HTMLCanvasElement>(null),
    high = useRef<HTMLCanvasElement>(null),
    camera = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const [loaded, ready] = useState<number[]>([])
  const [offline, fallback] = useState(false)
  const [still, setStill] = useState<number[]>([])
  const lineup = JSON.stringify(list)
  const current = useRef(list)
  current.current = list
  const realms = [
    ...new Set(
      s.slots
        .slice(0, 11)
        .filter((u) => u && heroes[u.id]?.cost === 5)
        .map((u) => u!.id),
    ),
  ]
    .sort()
    .join(',')
  useEffect(() => {
    if (!realms || reduced) return
    const art = realms
      .split(',')
      .filter((id) => hasMedia('realms/' + id + '.png'))
      .map((id) => {
        const img = new Image()
        img.src = './realms/' + id + '.png'
        void img.decode().catch(() => {})
        return img
      })
    return () => {
      art.length = 0
    }
  }, [realms, reduced])
  useEffect(() => {
    let stopped = false
    void import('./scene')
      .then(({ Scene }) => {
        if (stopped || !root.current) return
        const view = (scene.current = new Scene(root.current, (ids, standins) => {
          ready(ids)
          setStill(standins)
        }))
        view.update(current.current)
        return view.init()
      })
      .catch((err) => {
        console.warn('静态渲染', err)
        if (!stopped) fallback(true)
      })
    return () => {
      stopped = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [])
  useEffect(() => {
    const view = scene.current
    if (!view) return
    view.reduce = reduced
    view.update(current.current)
  }, [lineup, speed, reduced, loaded.length])
  useEffect(() => {
    if (!signal?.fx.clip || reduced || !low.current || !high.current || !camera.current) return
    scene.current?.signal(signal)
    const seq = new Sequence(
      signal,
      current.current,
      low.current,
      high.current,
      camera.current,
      (name) => scene.current?.mount(signal.fx.actor, name),
      () => scene.current?.phase,
    )
    return () => {
      seq.stop()
      scene.current?.clearInsert()
    }
  }, [signal, reduced])
  const assembled = offline || list.every((a) => loaded.includes(a.uid) || still.includes(a.uid))
  useEffect(() => {
    onReady?.(assembled)
  }, [onReady, assembled])
  const fx = signal?.fx
  return (
    <div className={'world era' + era + (s.b ? ' battling' : '')}>
      <div className="camera" ref={camera}>
        <div className="landscape" key={era} />
        <Rain />
        <div className="mist" />
        {!reduced && signal?.realm && (
          <div key={signal.id} className="otherworld" data-realm={signal.hero}>
            {signal.realm.startsWith('./') ? (
              <img alt="" src={signal.realm} />
            ) : (
              <div style={{ position: 'absolute', inset: 0, backgroundImage: signal.realm }} />
            )}
          </div>
        )}
        <canvas className="fxCanvas" ref={low} width={1600} height={900} />
        {list
          .filter((a) => !a.dead)
          .map((a) => (
            <div key={a.uid} className="shadow" style={{ left: a.x, top: a.y }} />
          ))}
        {list
          .filter((a) => !a.dead && !loaded.includes(a.uid))
          .map((a) => (
            <img
              key={a.uid}
              alt=""
              className="standin"
              src={preview(a.id, a.skin.includes('alt') ? 3 : 1)}
              style={{
                height: a.h,
                left: a.x,
                top: a.y,
                transform: 'translate(-50%,-100%)',
              }}
            />
          ))}
        <div
          className="pixi"
          ref={root}
          data-loaded={loaded.length}
          data-mode={offline ? 'static' : 'type'}
        />
        <canvas className="fxCanvas high" ref={high} width={1600} height={900} />
      </div>
      {s.b && signal && fx && (
        <div className="feedback" key={signal.id} style={{ '--speed': signal.speed } as React.CSSProperties}>
          {feedback(fx).map((p, i) => {
            const a = list.find((v) => v.uid === p.target)
            const n = p.ordinal
            const y = (a ? a.y - a.h * 0.74 : 401) - n * 47
            return (
              <strong
                key={i}
                className={'float' + (p.total ? ' combo' : '')}
                style={{
                  left: (a?.x || 407) + [0, -44, 43, 0][n],
                  top: y,
                  color: p.color,
                  fontSize: p.value.length >= 8 ? 36 : undefined,
                  animationDelay: (signal.hit + 0.04 + n * 0.083) / signal.speed + 's',
                }}
              >
                {p.value}
                {p.total && <small>{p.total} 连击</small>}
              </strong>
            )
          })}
        </div>
      )}
    </div>
  )
}
