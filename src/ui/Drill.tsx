import { useState } from 'react'
import { Check, Users, RotateCcw, Shield } from 'lucide-react'
import { presets, resizeDrill, setDrillHero, drillGoal } from '../engine/drill'
import { face, front, heroes, rear, roster, units } from '../engine/model'
import { rearSkill } from '../engine/support'
import { canDeployBench, deployBench } from '../engine/town'
import { start } from '../engine/battle'
import { useMatch } from './state'
import { Action, Dialog, Mark, Stars, sortColor } from './Parts'

export function DrillBar() {
  const { s, act, train, open } = useMatch()
  const goal = drillGoal(s)
  const current = goal ? -1 : s.flags.drillPreset
  const deploy = canDeployBench(s)
  return (
    <div className="shop drillBar">
      <section className="capacityPicker">
        <h3>
          <Users size={20} />
          上阵人数
        </h3>
        {([10, 11] as const).map((n) => (
          <button key={n} aria-pressed={s.level === n} onClick={() => act((g) => resizeDrill(g, n), 'deal')}>
            <b>{n} 人</b>
            <span>{n - 6} 前线　6 幕后</span>
          </button>
        ))}
      </section>
      <section className="drillPresets">
        {presets.map((p, i) => (
          <button
            key={i}
            aria-pressed={current === i}
            onClick={() => train(i)}
            title={i === current ? '恢复此阵容的初始配置' : '切换预设并重置角色与行囊'}
          >
            <img src={face(p.role)} alt="" />
            <i>{current === i ? <Check size={19} /> : '0' + (i + 1)}</i>
            <div>
              <strong>{p.name}</strong>
              <span>
                <Mark trait={p.trait} size={17} />
                {p.tier} {p.trait}
              </span>
            </div>
          </button>
        ))}
        <small>点击角色可更换人选与星级　·　切换预设会重置配置</small>
        <button className="restorePreset" onClick={() => train(goal ?? current)}>
          <RotateCcw size={16} />
          {goal ? '恢复羁绊阵容' : '恢复预设'}
        </button>
      </section>
      <section className="drillRun">
        <button onClick={() => open('enemies')}>
          <Shield size={17} />
          4-5　首领战
        </button>
        <Action
          disabled={!front(s).length && !deploy}
          onClick={() => act(deploy ? deployBench : start, 'deal')}
        >
          {deploy ? '一键上阵' : '开始演练'}
        </Action>
        <small>独立演练 · 不写入存档</small>
      </section>
    </div>
  )
}

export function DrillPick() {
  const { s, detail, act, open, close } = useMatch()
  const index = Number(detail),
    u = s.slots[index]!
  const [id, choose] = useState(u.id),
    [stars, set] = useState(u.stars)
  const hero = heroes[id],
    skill = rearSkill(id)
  return (
    <Dialog title="更换角色" en="Training" close={close} cls="drillPick">
      <div className="body">
        <div className="drillList">
          {roster.map((h) => (
            <button
              key={h.id}
              className={id === h.id ? 'selected' : ''}
              style={{ borderBottomColor: sortColor[h.cost] }}
              title={h.traits.join(' / ') + ' · 幕后技「' + rearSkill(h.id).name + '」'}
              onClick={() => choose(h.id)}
            >
              <img src={face(h.id)} alt="" />
              <span>{h.name}</span>
            </button>
          ))}
        </div>
        <div className="drillEdit">
          <div>
            <h3>
              <Mark trait={hero.affinity} />
              {hero.name}
              <small>{hero.traits.join('　·　')}</small>
            </h3>
            <p>
              幕后 · {skill.name}　{skill.text}
            </p>
          </div>
          <div>
            {[1, 2, 3].map((n) => (
              <button key={n} aria-pressed={stars === n} aria-label={n + ' 星'} onClick={() => set(n)}>
                <Stars n={n} />
              </button>
            ))}
          </div>
          <Action
            onClick={() => {
              act((g) => setDrillHero(g, index, id, stars), 'deal')
              open('none')
            }}
          >
            确认更换
          </Action>
        </div>
      </div>
    </Dialog>
  )
}

export function DrillResult() {
  const { s, home, open, rearm } = useMatch()
  const won = !!s.reward?.win
  const goal = drillGoal(s)
  return (
    <div className={'ending drillResult ' + (won ? 'won' : 'lost')}>
      <div>
        <span className="latin">
          TRAINING　 /　{goal ? goal.tier + ' 人' + goal.name : presets[s.flags.drillPreset].name}
        </span>
        <h2>{won ? '演练胜利' : '演练失利'}</h2>
        <p>
          {units(s).length} 人　·　前线 {front(s).length}　幕后 {rear(s).length}　·　用时 {s.b!.turn} 回合
          {goal?.name === '重塑秘藏' && '　·　秘藏 +' + s.vault + ' 层'}
        </p>
        <div className="actions">
          <button className="ghost" onClick={home}>
            退出演练
          </button>
          <button className="ghost" onClick={() => open('log')}>
            战报
          </button>
          <Action onClick={rearm}>调整阵容</Action>
        </div>
      </div>
    </div>
  )
}
