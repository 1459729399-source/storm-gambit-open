import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  FastForward,
  Hourglass,
  EyeOff,
  Repeat,
  Play,
} from 'lucide-react'
import { skillArt } from '../data/skillArt'
import { rehearsal, perform } from '../stage/rehearsal'
import { World } from '../stage/World'
import { CastTitle } from '../stage/CastTitle'
import { type Signal } from '../stage/timing'
import { art, face, rig, roster, heroes } from '../engine/model'
import { playCue, stopCue } from '../audio'
import { useMatch } from './state'
import { Mark, Stars } from './Parts'

type Props = {
  id: number
  stars: number
  change: (id: number) => void
  skin: (show: boolean) => void
  back: () => void
}
export function Theater({ id, stars, change, skin, back }: Props) {
  const { cfg } = useMatch()
  const h = heroes[id],
    pos = roster.indexOf(h)
  const stage = useMemo(() => rehearsal(id, stars), [id, stars])
  const [loaded, setReady] = useState(false),
    [speed, setSpeed] = useState(1)
  const [natural, original] = useState(cfg.natural)
  const [signal, show] = useState<Signal>()
  const [busy, lock] = useState(false),
    [last, pick] = useState(3)
  const [clean, setClean] = useState(false),
    [loop, setLoop] = useState(false)
  const loopRef = useRef(false)
  const repeat = (value: boolean) => {
    loopRef.current = value
    setLoop(value)
  }
  const wait = useRef(0)
  const select = (step: number) => {
    if (busy) return
    repeat(false)
    setReady(false)
    show(undefined)
    change(roster[(pos + step + roster.length) % roster.length].id)
  }
  function start(index: number) {
    if (busy || !loaded) return
    const mark = perform(stage, index, speed, cfg.reduce, natural)
    pick(index)
    show(mark)
    lock(true)
    playCue(mark, false, true)
    wait.current = window.setTimeout(
      () => {
        lock(false)
        show(undefined)
        if (loopRef.current) {
          const tier = roster.filter((x) => x.cost === h.cost)
          const next = tier[(tier.indexOf(h) + 1) % tier.length]
          setReady(false)
          change(next.id)
        }
      },
      (mark.span * 1000) / speed,
    )
  }
  useEffect(
    () => () => {
      clearTimeout(wait.current)
      stopCue()
    },
    [],
  )
  useEffect(() => {
    if (!loop || busy || !loaded) return
    const next = window.setTimeout(() => start(last), cfg.reduce ? 1550 : 510)
    return () => clearTimeout(next)
  }, [loop, busy, loaded, id, last, natural, speed])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.code === 'Escape') {
        e.stopImmediatePropagation()
        if (clean) setClean(false)
        else back()
        return
      }
      if (e.code === 'KeyH') {
        e.preventDefault()
        setClean(!clean)
      }
      if (e.code === 'KeyR') {
        e.preventDefault()
        repeat(!loopRef.current)
      }
      if (e.code === 'ArrowLeft') select(-1)
      if (e.code === 'ArrowRight') select(1)
      if (e.code === 'Space') {
        e.preventDefault()
        start(last)
      }
      if (/^Digit[1-4]$/.test(e.code)) start(+e.code.slice(-1) - 1)
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  })
  return (
    <section
      className={'theater' + (busy ? ' screening' : '') + (clean ? ' cleanView' : '')}
      role="dialog"
      aria-label="演出试映"
      aria-modal
    >
      <World s={stage} speed={speed} reduced={cfg.reduce} signal={signal} onReady={setReady} />
      {clean && (
        <button className="showReel" aria-label="恢复试映界面" onClick={() => setClean(false)}>
          <span>点击画面或按 H 恢复界面</span>
        </button>
      )}
      <header inert={clean}>
        <button className="ghost" onClick={back}>
          <ArrowLeft size={19} />
          返回图鉴
        </button>
        <div>
          <Clapperboard size={26} />
          <strong>演出试映</strong>
          <small className="latin">REHEARSAL</small>
        </div>
        <div className="rehearseOpts">
          <button
            className="ghost"
            title={stars === 3 ? '切回初始外观' : '换上 ' + art[rig(id, 3)].skin}
            disabled={busy}
            onClick={() => {
              show(undefined)
              setReady(false)
              skin(stars !== 3)
            }}
          >
            <Hourglass size={18} />
            {art[rig(id, stars)].skin}
          </button>
          <button
            className={'ghost' + (natural ? ' selected' : '')}
            aria-pressed={natural}
            disabled={busy || cfg.reduce}
            onClick={() => original(!natural)}
            title="延长技能演出"
          >
            {natural ? '完整动作' : '紧凑动作'}
          </button>
          <button
            className="ghost"
            disabled={busy}
            onClick={() => setSpeed(speed === 2 ? 0.5 : speed * 2)}
            title="切换速度"
          >
            <FastForward size={19} />
            {speed}×
          </button>
        </div>
      </header>
      {signal && busy && <CastTitle key={signal.id} signal={signal} stars={stars} />}
      <button className="reelSwitch prev" aria-label="上一个角色" disabled={busy} onClick={() => select(-1)}>
        <ChevronLeft size={38} />
      </button>
      <button className="reelSwitch next" aria-label="下一个角色" disabled={busy} onClick={() => select(1)}>
        <ChevronRight size={38} />
      </button>
      <footer inert={clean}>
        <div className="performer">
          <img src={face(id)} alt="" />
          <div>
            <small className="latin">
              N° {String(pos + 1).padStart(2, '0')}　/　{roster.length}
            </small>
            <h2>{h.name}</h2>
            <span>
              <Mark trait={h.affinity} size={19} />
              {h.affinity} · {h.damage}
              <Stars n={stars} />
            </span>
          </div>
        </div>
        <div className="reelControls">
          {[h.skills[0].name, h.skills[1].name, '至终的仪式', '超限狂想'].map((title, i) => {
            return (
              <button
                key={i}
                className={last === i ? 'selected' : ''}
                aria-label={title}
                disabled={!loaded || busy}
                onClick={() => start(i)}
              >
                <img
                  className="reelCard"
                  src={skillArt(h.id, i === 0 ? 0 : i === 1 ? 1 : 2)}
                  alt=""
                  draggable={false}
                />
                <span>{i < 2 ? '三阶神秘术' : i === 2 ? '激情 100%' : '激情 200%'}</span>
                <strong>{title}</strong>
                <i>{i + 1}</i>
              </button>
            )
          })}
        </div>
        <div className="reelActions">
          <button onClick={() => setClean(true)} title="隐藏界面 H">
            <EyeOff size={18} />
            纯净画面 <kbd>H</kbd>
          </button>
          <button
            aria-pressed={loop}
            onClick={() => repeat(!loopRef.current)}
            title="连播同费用角色的当前技能 R"
          >
            <Repeat size={18} />
            {loop ? '停止连播' : '同费连播'} <kbd>R</kbd>
          </button>
        </div>
        <div className="reelNotes">
          <span>
            {cfg.reduce
              ? '已开启「减少动态效果」'
              : !loaded
                ? '正在装入角色…'
                : '← →　切换角色　　　 1 – 4　施放技能'}
          </span>
          <button disabled={busy || !loaded} onClick={() => start(last)}>
            <Play size={16} />
            空格重播
          </button>
        </div>
      </footer>
    </section>
  )
}
