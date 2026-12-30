import { hasSound } from '../data/labels'
import {
  BookOpen,
  LibraryBig,
  Map as RouteMap,
  ChevronRight,
  RotateCcw,
  Volume2,
  VolumeX,
  Settings2,
  Maximize,
  Minimize,
  House,
  Hourglass,
  FolderOpen,
  Users,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { FameArt } from './FameArt'
import { augments } from '../data/rules'
import { version } from '../../package.json'
import { Dial, Seal, Mark, seq, type Panel } from './Parts'
import { useMatch } from './state'
import { stage, districts, type Game } from '../engine/model'
import { rankName } from '../engine/difficulty'
import { type Options } from '../audio'

export function Tools({
  cfg,
  prefs,
  open,
  inGame,
}: {
  cfg: Options
  prefs: (p: Partial<Options>) => void
  open: (p: Panel) => void
  inGame: boolean
}) {
  const { training, home } = useMatch()
  const [full, set] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const fn = () => set(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fn)
    return () => document.removeEventListener('fullscreenchange', fn)
  }, [])
  return (
    <nav className="tools">
      {!inGame && (
        <button className="fileEntry" onClick={() => open('files')}>
          <FolderOpen size={19} />
          读取存档
        </button>
      )}
      {inGame && (
        <button
          className="icon"
          aria-label={training ? '退出演练' : '返回主菜单'}
          title={training ? '退出演练' : '保存并返回主菜单'}
          onClick={() => (training ? home() : open('exit'))}
        >
          <House />
        </button>
      )}
      <button
        className="icon"
        aria-label={!hasSound ? '未配置本地音频' : cfg.mute ? '开启声音' : '静音'}
        disabled={!hasSound}
        title={hasSound ? '切换声音' : '开源版未配置本地音频'}
        onClick={() => prefs({ mute: !cfg.mute })}
      >
        {!hasSound || cfg.mute ? <VolumeX /> : <Volume2 />}
      </button>
      <button
        className="icon"
        aria-label="切换全屏"
        title="切换全屏"
        onClick={() => {
          if (full) void document.exitFullscreen()
          else void document.documentElement.requestFullscreen()
        }}
      >
        {full ? <Minimize /> : <Maximize />}
      </button>
      <button className="icon" aria-label="设置" title="设置" onClick={() => open('settings')}>
        <Settings2 />
      </button>
    </nav>
  )
}
export function Rain({ soft = false }: { soft?: boolean }) {
  return (
    <div aria-hidden className={'rain ' + (soft ? 'soft' : '')}>
      {seq(88).map((i) => (
        <i
          key={i}
          style={
            {
              '--i': i,
              left: ((i * 17.347) % 120) + '%',
              animationDelay: -i * 0.29 + 's',
              animationDuration: (soft ? 2.1 : 1.2) + (i % 7) * 0.19 + 's',
              height: 12 + (i % 6) * 8,
              opacity: 0.08 + (i % 4) * 0.07,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
export function Cover({ open, game, resume }: { open: (p: Panel) => void; game?: Game; resume: () => void }) {
  const { train } = useMatch()
  return (
    <main className="cover">
      <div className="coverArt" />
      <Rain soft />
      <div className="shade" />
      <div className="edge" />
      <div className="imprint">
        <Seal size={58} />
        <div>
          <span>时序档案馆</span>
          <small>HOROLOGICAL ARCHIVE</small>
        </div>
      </div>
      <div className="coverText">
        <Dial size={630} />
        <div className="overline">
          <i /> OPEN EDITION · 开源版 <i />
        </div>
        <h1>暴雨弈局</h1>
        <div className="subtitle">
          <span />
          STORM <em>✦</em> GAMBIT
          <span />
        </div>
        <button
          className={game ? 'entry savedEntry' : 'entry'}
          onClick={() => (game ? resume() : open('edict'))}
        >
          <span>
            <Hourglass size={25} />
            {game ? '继续弈局' : '开始弈局'}
          </span>
          <span className="entryHint">
            {game
              ? rankName(game) +
                '　' +
                stage(game.wave) +
                '　' +
                (game.eyeOrigin ? '风眼挑战' : districts(game.wave))
              : 'NEW GAME'}
            <ChevronRight size={26} />
          </span>
        </button>
        <div className="menuLinks routeMenu">
          <button onClick={() => open('history')}>
            <RouteMap />
            主线地图
          </button>
          {game && (
            <button onClick={() => open('restart')}>
              <RotateCcw />
              新弈局
            </button>
          )}
          <button onClick={() => open('atlas')}>
            <LibraryBig />
            神秘学家
          </button>
          <button onClick={() => open('guide')}>
            <BookOpen />
            玩法指南
          </button>
        </div>
        <div className="trainingMenu">
          <button className="drillEntry" onClick={() => train()}>
            <Users size={21} />
            满编演练 <span>10 / 11 人</span>
            <ChevronRight size={18} />
          </button>
          <button className="drillEntry traitShortcut" onClick={() => open('trait')} title="羁绊图鉴 · G">
            <Mark trait="羁绊" size={21} />
            羁绊图鉴
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <button className="fameShortcut" aria-label="名人卡图鉴" onClick={() => open('buffs')}>
        <span className="fameFan" aria-hidden>
          <FameArt id={17} />
          <FameArt id={9} />
        </span>
        <span>
          <small>档案　/　{augments.length - 1}</small>名人卡图鉴
        </span>
        <ChevronRight size={20} />
      </button>
      <footer className="coverFoot">
        <span>STORM GAMBIT OPEN　/　V.{version}</span>
        <i />
        <span>伦敦　·　雨季</span>
        <b>ⅩⅨ</b>
      </footer>
    </main>
  )
}
