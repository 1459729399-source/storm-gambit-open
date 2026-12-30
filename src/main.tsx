import { plan, type Signal } from './stage/timing'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef } from 'react'
import { defaults, unlock, cue, mix, playCue, stopCue, aimVoice, type Options, type Cue } from './audio'
import { Ascension, type Promotion } from './ui/Ascension'
import { Cover, Tools } from './ui/Cover'
import type { Panel } from './ui/Parts'
import { DragLayer, type DragControl } from './ui/Trajectory'
import { cardDrop, applyDrop } from './engine/forecast'
import { World } from './stage/World'
import { Prep, Top } from './ui/Prep'
import { GameContext, type UI } from './ui/state'
import { newDrill, newTraitDrill, type TraitDrill } from './engine/drill'
import {
  newGame,
  draft,
  move,
  equip,
  transferGear,
  unequip,
  experience,
  refresh,
  sell,
  buy,
  discover,
  canDeployBench,
  deployBench,
  tiers,
} from './engine/town'
import { type Game, byUid, units, front } from './engine/model'
import { Combat, start, ritualNeedsTarget, ritualReady } from './engine/battle'
import { Panels } from './ui/Panels'
import { Fight, After } from './ui/Fight'
import './style.css'

import {
  available,
  creditRun,
  developerClears,
  initialLadder,
  playableRanks,
  readDeveloperRanks,
  standardClears,
  type DeveloperRanks,
  type Difficulty,
  validDifficulty,
  validClears,
} from './engine/difficulty'
import { loadRun, writeRun } from './engine/archive'
import { readPoint, savePoint } from './engine/saves'
const optKey = 'storm-gambit-open.settings'
function read<T>(name: string): T | undefined {
  try {
    return JSON.parse(localStorage.getItem(name) || 'null') || undefined
  } catch {
    return undefined
  }
}
const { game: initial, notice: loadNotice } = loadRun()
function App() {
  const [scale, setScale] = useState(() => Math.min(innerWidth / 1600, innerHeight / 900))
  const [s, setGame] = useState(() => initial ?? newGame())
  const drill = useRef<{ before: Game; wasPlaying: boolean; formation: Game } | undefined>(undefined)
  const training = !!drill.current
  const [saved, save] = useState(!!initial)
  const [savedToDisk, setSavedToDisk] = useState(!!initial)
  const [playing, setPlay] = useState(false)
  const [regular, setRegular] = useState(() => {
    const n = read<unknown>(standardClears)
    return validClears(n) ? n : initialLadder
  })
  const [developer, setDeveloper] = useState(() => readDeveloperRanks(read(developerClears)))
  const clears = playableRanks(regular, developer)
  function saveDeveloper(next: DeveloperRanks) {
    setDeveloper(next)
    try {
      localStorage.setItem(developerClears, JSON.stringify(next))
    } catch {
      show('开发者设置与跳级记录仅在本次运行中有效')
    }
  }
  useEffect(() => {
    if (drill.current) return
    // Only above-limit wins go to the separate record. Normal clears still progress the ladder.
    const rank = (s.eyeOrigin ?? s).difficulty
    const skipped = developer.enabled && validDifficulty(rank) && !available(rank, regular)
    const record = skipped ? playableRanks(initialLadder, developer) : regular
    const updated = creditRun(s, record)
    if (updated === record) return
    if (skipped) return saveDeveloper({ enabled: true, won: updated.won, eye: updated.eye })
    setRegular(updated)
    try {
      localStorage.setItem(standardClears, JSON.stringify(updated))
    } catch {
      show('通关记录暂时仅保存在本次运行中')
    }
  }, [s, regular, developer])
  const [panel, setPanel] = useState<Panel>('none'),
    [detail, setDetail] = useState<string | number>(-1)
  const [assembled, ready] = useState(false)
  const [aim, setAim] = useState<number>()
  const [auto, setAuto] = useState(false),
    [speed, setSpeed] = useState(1),
    [busy, lock] = useState(false)
  const [cfg, setCfg] = useState<Options>(() => ({ ...defaults, ...read<Partial<Options>>(optKey) }))
  const [toast, notify] = useState(''),
    [signal, emit] = useState<Signal>()
  const [promotion, celebrate] = useState<Promotion>()
  const promotionTimer = useRef(0)
  const [prior, hold] = useState<Game>()
  const impactTimer = useRef(0)
  const [dragTag, setDragTag] = useState<string>()
  const dragLayer = useRef<DragControl>(null)
  const root = useRef<HTMLDivElement>(null)
  const live = useRef(s),
    wait = useRef(0),
    timer = useRef(0),
    pending = useRef(false)
  // A link between the two indexes must remember the local tab / selected
  // hero. The global detail is only the entry that first opened the index.
  const trail = useRef<{ panel: Panel; detail: number | string }[]>([])
  const open = (p: Panel, id: string | number = -1, returnDetail?: number | string) => {
    if (aim !== undefined) chooseRitual()
    if (returnDetail === undefined) trail.current = []
    else trail.current.push({ panel, detail: returnDetail })
    setPanel(p)
    setDetail(id)
  }
  const close = () => {
    const previous = trail.current.pop()
    if (previous) {
      setPanel(previous.panel)
      setDetail(previous.detail)
    } else if (panel === 'drillPick') open('unit', detail)
    else if (panel === 'loadConfirm' || panel === 'saveConfirm') open('files')
    else if (panel === 'files' && playing) open('pause')
    else open('none')
  }
  function show(text: string) {
    notify(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => notify(''), 1900)
  }
  useEffect(() => {
    if (loadNotice) show(loadNotice)
    return () => {
      clearTimeout(timer.current)
      clearTimeout(impactTimer.current)
      clearTimeout(wait.current)
      clearTimeout(promotionTimer.current)
    }
  }, [])
  function persist(g: Game) {
    live.current = g
    setGame(g)
    if (drill.current) return
    save(true)
    try {
      writeRun(g)
      setSavedToDisk(true)
    } catch {
      setSavedToDisk(false)
      show('存档空间不足，本次进度暂未保存')
    }
  }
  function startNew(edict: number, difficulty: Difficulty) {
    if (drill.current || !validDifficulty(difficulty) || !available(difficulty, clears)) return
    enterRun(newGame(Date.now(), edict, difficulty))
  }
  function saveToSlot(slot: number, overwrite: boolean) {
    if (drill.current || !playing) return false
    try {
      savePoint(slot, live.current, overwrite)
      cue('deal')
      return true
    } catch {
      return false
    }
  }
  function loadSlot(slot: number) {
    if (drill.current) return false
    if (!slot) {
      if (!saved) return false
      const current = structuredClone(live.current)
      if (draft(current)) enterRun(current)
      else {
        open('none')
        setPlay(true)
        cue('deal')
      }
      return true
    }
    const point = readPoint(slot)
    if (point.status !== 'ready') return false
    enterRun(point.game)
    return true
  }
  function enterRun(g: Game) {
    // Older saves can be on a draft wave before the former start-battle prompt.
    draft(g)
    stopCue()
    cancelDrag()
    clearTimeout(timer.current)
    notify('')
    celebrate(undefined)
    setAuto(false)
    setSpeed(1)
    lock(false)
    pending.current = false
    clearTimeout(wait.current)
    clearTimeout(impactTimer.current)
    hold(undefined)
    emit(undefined)
    persist(g)
    setPlay(true)
    open('none')
    cue('deal')
  }
  function train(index: number | TraitDrill = 0) {
    const now = live.current
    const size = drill.current && now.level === 11 ? 11 : 10
    const formation = typeof index === 'number' ? newDrill(index, size) : newTraitDrill(index, size)
    drill.current = {
      before: drill.current?.before ?? now,
      wasPlaying: drill.current?.wasPlaying ?? playing,
      formation,
    }
    enterRun(formation)
  }
  function rearm() {
    if (drill.current) enterRun(drill.current.formation)
  }
  function home() {
    stopCue()
    clearTimeout(wait.current)
    lock(false)
    pending.current = false
    clearTimeout(impactTimer.current)
    celebrate(undefined)
    hold(undefined)
    setAuto(false)
    if (drill.current) {
      const { before, wasPlaying } = drill.current
      drill.current = undefined
      live.current = before
      setGame(before)
      setPlay(wasPlaying)
      clearTimeout(timer.current)
      notify('')
      cancelDrag()
      setSpeed(1)
    } else setPlay(false)
    open('none')
    emit(undefined)
  }
  function act(fn: (g: Game) => void, sound?: Cue) {
    const prev = live.current
    const g = structuredClone(prev)
    fn(g)
    if (drill.current && prev.phase === 'prep' && g.phase === 'fight') drill.current.formation = prev
    if (sound) cue(sound)
    const raised = units(g, 0, 20).find((u) => u.stars > (byUid(prev, u.uid)?.stars || u.stars))
    if (g.phase === 'prep' && raised && !cfg.reduce) {
      const at = performance.now()
      cue('merge')
      if (raised.stars === 3) cue('bell', 0.09)
      celebrate({ u: raised, at })
      clearTimeout(promotionTimer.current)
      promotionTimer.current = window.setTimeout(() => celebrate(undefined), raised.stars === 3 ? 2050 : 1180)
    } else if (g.notice !== prev.notice) {
      show(g.message)
      if (g.message.includes('洞悉') || g.message.includes('合成成功')) cue('merge')
    }
    if (prev.phase !== g.phase) {
      // A preparation message must not hide the new turn's boss instructions.
      if (prev.notice === g.notice) {
        clearTimeout(timer.current)
        notify('')
      }
      emit(undefined)
      if (g.phase !== 'prep') celebrate(undefined)
      else stopCue()
    }
    persist(g)
  }
  const opening = s.phase === 'fight' && !!s.b?.arrivals?.length
  function chooseRitual(uid?: number) {
    if (uid === undefined || uid === aim) {
      setAim(undefined)
      aimVoice()
      return
    }
    const current = live.current
    if (current.phase !== 'fight' || opening || pending.current || panel !== 'none') return
    const unit = front(current).find((u) => u.uid === uid)
    if (!unit || !ritualReady(current.b!, uid, tiers(current).仪式 >= 8)) return
    setAuto(false)
    if (ritualNeedsTarget(unit)) {
      setAim(uid)
      aimVoice(unit.id)
    } else {
      setAim(undefined)
      fight((c) => c.ritual(uid))
    }
  }
  function confirmRitual(index: number) {
    const target = live.current.b?.enemies[index]
    if (aim === undefined || pending.current || !target || target.hp <= 0) return
    setAim(undefined)
    fight((c) => c.ritual(aim, index))
  }
  function fight(fn: (c: Combat) => void, awaken = false) {
    if (pending.current || live.current.phase !== 'fight' || (!awaken && live.current.b?.arrivals?.length))
      return
    const g = structuredClone(live.current)
    const fx = g.b!.fx
    const n = g.b!.stats.merged || 0
    fn(new Combat(g))
    if (g.notice !== live.current.notice) show(g.message)
    if (fx === g.b!.fx && g.phase === 'fight') return
    const effect = g.b!.fx
    const signal = plan(g, effect, speed, cfg.reduce, cfg.natural)
    const seconds = signal.span / speed,
      contact = signal.hit / speed
    hold(live.current)
    clearTimeout(impactTimer.current)
    impactTimer.current = window.setTimeout(() => hold(undefined), Math.round(contact * 1000))
    pending.current = true
    lock(true)
    clearTimeout(wait.current)
    wait.current = window.setTimeout(() => {
      pending.current = false
      lock(false)
      emit(undefined)
      if (g.phase === 'reward') cue(g.reward?.win ? 'win' : 'loss')
    }, seconds * 1000)
    emit(signal)
    playCue(signal, (g.b!.stats.merged || 0) > n)
    persist(g)
  }
  useEffect(() => {
    if (!opening || !playing || busy || panel !== 'none') return
    const handle = setTimeout(() => fight((c) => c.awaken(), true), assembled ? 450 / speed : 2600)
    return () => clearTimeout(handle)
  }, [playing, s, assembled, opening, speed, panel, busy])
  useEffect(() => {
    if (!playing || s.phase !== 'fight' || busy || opening || panel !== 'none' || !auto) return
    const handle = setTimeout(() => fight((c) => c.auto()), 260 / speed)
    return () => clearTimeout(handle)
  }, [playing, s, auto, speed, panel, busy])
  useEffect(() => {
    mix(
      cfg,
      playing && (s.phase === 'fight' || (s.phase === 'reward' && busy)),
      playing ? s.wave : 1,
      playing,
    )
    try {
      localStorage.setItem(optKey, JSON.stringify(cfg))
    } catch {}
  }, [cfg, playing, s.phase, s.wave, busy])
  useEffect(() => {
    const resize = () => setScale(Math.min(innerWidth / 1600, innerHeight / 900))
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const drag = useRef<{ tag: string; x: number; y: number; pointer: number; started: boolean } | undefined>(
    undefined,
  )
  const suppress = useRef(false)
  const pointerStart = (e: React.PointerEvent) => {
    if (!e.isPrimary) return
    unlock()
    suppress.current = false
    const el = e.target as HTMLElement
    const tag = el.closest<HTMLElement>('[data-source]')?.dataset.source
    if (el.closest('button') && !el.closest('.offer,.handCard,.action,.entry')) cue('tick')
    if (!tag || e.button !== 0 || el.closest('button:disabled')) return
    if (tag.startsWith('card:')) {
      if (aim !== undefined || busy || opening || s.phase !== 'fight') return
      setAuto(false)
    }
    drag.current = { tag, x: e.clientX, y: e.clientY, pointer: e.pointerId, started: false }
  }
  function pointerMove(e: React.PointerEvent) {
    const d = drag.current
    if (!d || !root.current || d.pointer !== e.pointerId) return
    if (!d.started && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return
    if (!d.started) {
      d.started = true
      root.current.setPointerCapture(e.pointerId)
      setDragTag(d.tag)
    }
    const rect = root.current.getBoundingClientRect()
    const over = dropElement(e)
    const previous = root.current.querySelector('.over')
    if (previous !== over) {
      previous?.classList.remove('over')
      over?.classList.add('over')
    }
    dragLayer.current?.({
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale,
      fromX: (d.x - rect.left) / scale,
      fromY: (d.y - rect.top) / scale,
      tag: d.tag,
      spot: over?.dataset.spot,
    })
  }
  function dropElement(e: React.PointerEvent) {
    const el = document.elementFromPoint(e.clientX, e.clientY)
    const equipment = drag.current?.tag.startsWith('worn:')
    const over = el?.closest<HTMLElement>(
      equipment ? '[data-spot]' : '[data-spot]:not(.wornGear):not(.cabinet)',
    )
    if (over?.dataset.spot === 'play' && el?.closest('button,.commandBar,.auto')) return
    return over
  }
  function cancelDrag() {
    const d = drag.current
    drag.current = undefined
    if (!d?.started) return
    suppress.current = true
    root.current?.querySelector('.over')?.classList.remove('over')
    dragLayer.current?.()
    setDragTag(undefined)
  }
  useEffect(() => {
    window.addEventListener('blur', cancelDrag)
    return () => window.removeEventListener('blur', cancelDrag)
  }, [])
  function pointerEnd(e: React.PointerEvent) {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const dest = dropElement(e)?.dataset.spot
    cancelDrag()
    if (!d.started || e.type !== 'pointerup' || !dest || dest === d.tag) return
    const [k, i] = d.tag.split(':'),
      [t, j] = dest.split(':')
    if (k === 'slot' && t === 'sell') act((g) => sell(g, +i), 'coin')
    if (k === 'slot' && t === 'slot') act((g) => move(g, +i, +j), 'deal')
    if (k === 'gear' && t === 'slot') {
      const u = s.slots[+j]
      if (u) act((g) => equip(g, +i, u.uid), 'deal')
    }
    if (k === 'worn') {
      const [, , index, code] = d.tag.split(':')
      const owner = byUid(s, +i)
      if (!owner || owner.equip[+index] !== code) return
      if (t === 'bag') {
        act((g) => unequip(g, byUid(g, owner.uid)!, +index), 'deal')
      } else {
        const target = t === 'slot' ? s.slots[+j] : t === 'worn' ? byUid(s, +j) : undefined
        if (!target || target.uid === owner.uid) return
        const swap = t === 'worn' ? Number(dest.split(':')[2]) : undefined
        act((g) => transferGear(g, owner.uid, +index, target.uid, swap), 'deal')
      }
      if (panel === 'unit') close()
    }
    if (k === 'card' && root.current) {
      const action = cardDrop(+i, dest, (e.clientY - root.current.getBoundingClientRect().top) / scale)
      if (action) fight((c) => applyDrop(c, +i, action))
    }
  }
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof HTMLInputElement && e.code !== 'Escape')
      )
        return
      unlock()
      if (drag.current) {
        if (e.code === 'Escape') cancelDrag()
        return
      }
      if (aim !== undefined) {
        if (e.code === 'Escape') {
          e.preventDefault()
          chooseRitual()
        } else if (/^(Digit|Numpad)[1-9]$/.test(e.code)) {
          e.preventDefault()
          confirmRitual(Number(e.code.slice(-1)) - 1)
        } else if (e.code === 'Space') e.preventDefault()
        return
      }
      if (e.code === 'Escape') {
        e.preventDefault()
        if (panel !== 'none') close()
        else if (playing) open('pause')
        return
      }
      if (e.code === 'KeyG' && panel === 'none' && (!playing || s.phase === 'fight' || s.phase === 'prep')) {
        open('trait')
        return
      }
      if (!playing || panel !== 'none') return
      if (e.code === 'KeyM') {
        open('history')
        return
      }
      if (e.code === 'Space') e.preventDefault()
      if (s.phase === 'prep') {
        if (training && e.code !== 'Space') return
        const ticket = s.discoveries?.[0]
        if (ticket && /^Digit[1-3]$/.test(e.code)) {
          act((g) => discover(g, ticket.serial, +e.code.slice(-1) - 1), 'deal')
          return
        }
        if (e.code === 'KeyD') act((g) => refresh(g), 'deal')
        if (e.code === 'KeyF') act((g) => experience(g), 'coin')
        if (e.code === 'Space') act(canDeployBench(s) && !ticket ? deployBench : start, 'deal')
        if (e.code === 'KeyL')
          act((g) => {
            g.locked = !g.locked
          })
        if (/^Digit[1-5]$/.test(e.code)) act((g) => buy(g, +e.code.slice(-1) - 1), 'coin')
      } else if (s.phase === 'fight') {
        if (e.code === 'KeyA') setAuto(!auto)
        if (e.code === 'Space') {
          setAuto(false)
          fight((c) => c.end())
        }
        if (/^Digit[1-8]$/.test(e.code)) {
          setAuto(false)
          fight((c) => c.play(+e.code.slice(-1) - 1))
        }
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  })
  const prefs = (patch: Partial<Options>) => setCfg({ ...cfg, ...patch })
  const screen: Game =
    prior?.b && s.b
      ? {
          ...s,
          b: {
            ...s.b,
            hp: prior.b.hp,
            assists: prior.b.assists,
            resist: prior.b.resist,
            deaths: prior.b.deaths,
            max: prior.b.max,
            shield: prior.b.shield,
            enemies: prior.b.enemies,
            target: prior.b.target,
            meter: prior.b.meter,
            domains: prior.b.domains,
            silver: prior.b.silver,
            nextEdict: prior.b.nextEdict,
            turn: prior.b.turn,
          },
        }
      : s
  const data: UI = {
    s: screen,
    training,
    train,
    rearm,
    savedToDisk,
    playing,
    hasSave: saved,
    saveToSlot,
    loadSlot,
    clears,
    developerRanks: developer.enabled,
    toggleDeveloperRanks: () => saveDeveloper({ ...developer, enabled: !developer.enabled }),
    act,
    fight,
    aim,
    chooseRitual,
    confirmRitual,
    open,
    panel,
    detail,
    close,
    auto,
    setAuto,
    speed,
    setSpeed,
    startNew,
    home,
    busy: busy || opening,
    cfg,
    prefs,
    drag: dragTag,
  }
  return (
    <GameContext.Provider value={data}>
      <div
        ref={root}
        className={'game ' + (playing ? 'play ' : '') + (cfg.reduce ? 'reduced' : '')}
        style={{ transform: 'translate(-50%,-50%) scale(' + scale + ')' }}
        onContextMenu={(e) => {
          e.preventDefault()
          if (aim !== undefined) chooseRitual()
        }}
        onPointerDownCapture={pointerStart}
        onPointerUp={pointerEnd}
        onPointerMove={pointerMove}
        onPointerCancel={pointerEnd}
        onLostPointerCapture={(e) => {
          // Touch starts with implicit capture on the child. Its loss bubbles
          // when the drag transfers capture to the game surface.
          if (e.target === e.currentTarget) pointerEnd(e)
        }}
        onClickCapture={(e) => {
          if (suppress.current && e.detail) {
            e.stopPropagation()
            suppress.current = false
          }
        }}
      >
        {playing ? (
          <>
            <World s={screen} onReady={ready} speed={speed} reduced={cfg.reduce} signal={signal} />
            <Top />
            {s.b ? <Fight signal={signal} /> : <Prep />}
            <After />
          </>
        ) : (
          <Cover game={saved ? s : undefined} resume={() => loadSlot(0)} open={open} />
        )}
        <Tools cfg={cfg} prefs={prefs} open={open} inGame={playing} />
        {panel !== 'none' && !(panel === 'unit' && dragTag?.startsWith('worn:')) && <Panels />}
        {promotion && playing && s.phase === 'prep' && panel === 'none' && (
          <Ascension key={promotion.at} event={promotion} />
        )}
        {toast && (
          <div className="toast" role="status" key={toast}>
            {toast}
          </div>
        )}
        <DragLayer ref={dragLayer} />
      </div>
    </GameContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
