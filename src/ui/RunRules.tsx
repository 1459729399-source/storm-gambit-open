import {
  Check,
  ChevronRight,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
  LockKeyhole,
  Tornado,
  Ticket,
  Trophy,
  Pause,
  House,
  Play,
  FolderOpen,
} from 'lucide-react'
import { available, difficulties, rulesFor, type Difficulty } from '../engine/difficulty'
import { heroes, face, units, stage, has } from '../engine/model'
import { discover, canRecruit, defeatBase, defeatLoss } from '../engine/town'
import { Dialog, Stars, Action, Mark, sortColor } from './Parts'
import { useMatch } from './state'

export function SanityInfo() {
  const { s, close } = useMatch(),
    r = rulesFor(s)
  const count = s.phase === 'fight' && s.b ? s.b.enemies.filter((e) => e.hp > 0).length : 1
  return (
    <Dialog title="理智" en="Sanity" cls="sanityInfo" close={close}>
      <div className="body">
        <div className="sanityReadout">
          <b>
            {s.sanity} / {r.sanity}
          </b>
          <span>
            {r.name}　·　{stage(s.wave)}
          </span>
        </div>
        <div className="progress">
          <i style={{ width: (100 * s.sanity) / r.sanity + '%' }} />
        </div>
        <p>
          理智是整局的生命值，归零后本局结束。每场战斗开始时，小队生命会回满，理智则会保留。出牌只消耗算力。
        </p>
        <hr />
        <h3>战败会损失多少？</h3>
        <p>
          本章基础扣除 {defeatBase(s.wave)} 点，每剩一名敌人再扣 3 点。
          {has(s, 15) && '已激活减免，损失减半并向上取整。'}
        </p>
        <p className="lossExample">
          {s.phase === 'fight' ? '当前还剩 ' + count + ' 名敌人，若现在战败' : '例如，战败时若剩一名敌人'}
          会损失 {defeatLoss(s, count)} 点理智。
        </p>
        <p>
          {r.recovery
            ? '击败章节首领可恢复 ' + r.recovery + ' 点理智，最多恢复至 ' + r.sanity + ' 点。'
            : '此难度击败章节首领不会恢复理智。'}
        </p>
      </div>
    </Dialog>
  )
}
export function edictRule(value: Difficulty = 0) {
  const interval = difficulties[value].edictInterval
  return interval ? '每 ' + interval + ' 回合限用一次，冷却期间照常充能' : '充满即可再次发动'
}

export function DifficultyPicker({ value, select }: { value: Difficulty; select: (d: Difficulty) => void }) {
  const { clears } = useMatch()
  const r = difficulties[value]
  return (
    <section className="difficulty" aria-label="弈局难度">
      <div className="difficultyList">
        {difficulties.map((rule, i) => {
          const id = i as Difficulty
          const locked = !available(id, clears)
          const Icon = locked ? LockKeyhole : [CloudDrizzle, CloudRain, CloudLightning, Tornado][i]
          const passed = !!(clears & (1 << i))
          return (
            <button
              key={rule.name}
              data-difficulty={i}
              onClick={() => select(id)}
              disabled={locked}
              aria-pressed={value === id}
              title={locked ? '通关暴雨难度后解锁' : passed ? '已通关本难度' : rule.label + '难度'}
            >
              <Icon size={26} />
              <span>
                <b>{rule.name}</b>
                <small>{locked ? '通关暴雨解锁' : rule.label}</small>
              </span>
              {passed ? <Trophy aria-label="已通关" size={19} /> : value === id ? <Check size={20} /> : null}
            </button>
          )
        })}
      </div>
      <div className="difficultyDetail" aria-live="polite">
        <div>
          <b>理智 {r.sanity}</b>
          <i />
          首领回复 {r.recovery}
          <i />
          基础利息上限 {r.interest}
          <i />
          每战限 {r.turns} 回合
        </div>
        <span>
          {value === 0
            ? '敌方沿用原版强度，适合试阵。'
            : value === 1
              ? '前两章压力提升，战败扣除理智。'
              : '精英及首领战敌人带 ' + Math.round(r.ward * 100) + '% 护盾，首领战败须重试。'}
        </span>
      </div>
    </section>
  )
}

export function PauseMenu() {
  const { s, home, close, savedToDisk, open } = useMatch()
  return (
    <Dialog title="弈局暂停" en="Intermission" close={close} cls="pauseMenu">
      <div className="body">
        <div className="pauseLine">
          <Pause size={18} />
          {rulesFor(s).name}　 /　 {stage(s.wave)}
          <span>剩余理智 {s.sanity}</span>
        </div>
        <p>
          {savedToDisk
            ? '进度已保存。返回主菜单后，仍可从这里继续。'
            : '进度暂时保存在内存中，关闭客户端可能丢失最近的操作。'}
        </p>
        <div className="actions">
          <button className="ghost" onClick={home}>
            <House size={18} />
            返回主菜单
          </button>
          <button className="ghost" onClick={() => open('files')}>
            <FolderOpen size={18} />
            存档与读档
          </button>
          <Action onClick={close}>
            <Play size={18} />
            继续弈局 <kbd>Esc</kbd>
          </Action>
        </div>
      </div>
    </Dialog>
  )
}

export function DiscoveryTray() {
  const { s, act, open } = useMatch()
  const d = s.discoveries![0],
    count = s.discoveries!.length
  const copies = units(s, 0, 20)
  return (
    <div className="discoveries" data-ticket={d.serial} aria-label="碰牌奖励">
      <div className="permit">
        <div>
          <Ticket size={22} />
          碰牌奖励{count > 1 && <small>×{count}</small>}
        </div>
        <span>{heroes[d.from].name}</span>
        <Stars n={d.stars} />
        <strong>{d.cost} 费 · 免费三选一</strong>
      </div>
      {d.options.map((id, i) => {
        const h = heroes[id],
          owns = copies.filter((u) => u.id === id && u.stars === 1).length
        const room = canRecruit(s, id)
        return (
          <button
            type="button"
            key={d.serial + '-' + id}
            aria-label={'免费招募' + h.name}
            className={'offer giftOffer' + (owns >= 2 ? ' join' : '') + (!room ? ' tight' : '')}
            style={{ '--rarity': sortColor[h.cost] } as React.CSSProperties}
            onContextMenu={(e) => {
              e.preventDefault()
              open('atlas', id)
            }}
            title={
              room
                ? h.skills.map((c) => c.name).join(' / ') + '　·　右键查看详情'
                : '备战席已满，请先拖动备用角色上阵或出售'
            }
            onClick={() => act((g) => discover(g, d.serial, i), 'deal')}
          >
            <img src={face(id)} alt="" />
            <kbd>{i + 1}</kbd>
            <div className="offerTags">
              {h.traits.slice(0, 2).map((t) => (
                <span key={t}>
                  <Mark trait={t} size={16} />
                  {t}
                </span>
              ))}
            </div>
            {owns > 0 && <small className="pair">{owns >= 2 ? '可再碰' : '已有 1 张'}</small>}
            <div className="offerLabel">
              <b>{h.name}</b>
              <span>
                {room ? '免费' : '席位已满'}
                <ChevronRight size={16} />
              </span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
