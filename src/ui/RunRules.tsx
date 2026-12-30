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
import {
  available,
  difficulties,
  difficultyGroups,
  difficultyBoost,
  passedRank,
  clearedTotal,
  rankName,
  sanityTarget,
  rulesFor,
  type Difficulty,
} from '../engine/difficulty'
import { heroes, face, stage, has } from '../engine/model'
import { promotionPlan } from '../engine/promotion'
import { PromotionBadge } from './Promotion'
import { discover, canRecruit, defeatBase, defeatLoss } from '../engine/town'
import { OfferTraits } from './Bans'
import { Dialog, Stars, Action, sortColor } from './Parts'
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
            {rankName(s)}　·　{stage(s.wave)}
          </span>
        </div>
        <div className="progress">
          <i style={{ width: (100 * s.sanity) / r.sanity + '%' }} />
        </div>
        <p>
          理智是整局的生命值，归零后本局结束。每场战斗开始时，小队生命会回满，理智则会保留。出牌只消耗算力。
        </p>
        <hr />
        {s.eyeOrigin ? (
          <>
            <h3>风眼挑战</h3>
            <p>胜负不扣理智，结束后恢复主线通关时的阵容和资源。</p>
          </>
        ) : (
          <>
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
            {s.progression === 'ladder' && r.id < 13 && s.wave <= 25 && (
              <p className="sanityGoal">
                通关时理智达到 {sanityTarget(r.id)} 点（80%），可额外开放一档，最高到 15 档。
              </p>
            )}
          </>
        )}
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
  const first = difficultyBoost(1, value)
  const locked = !available(value, clears)
  const status = locked
    ? '预览'
    : clears.eye & (1 << value)
      ? '风眼已破'
      : passedRank(value, clears)
        ? '已通关'
        : value === clears.highest
          ? '当前挑战'
          : '可挑战'
  return (
    <section className="difficulty" aria-label="弈局难度">
      <div className="difficultyList">
        {difficultyGroups.map((name, group) => {
          const Icon = [CloudDrizzle, CloudRain, CloudLightning, Tornado][group]
          return (
            <div
              className={'rankBand' + (r.group === group ? ' currentBand' : '')}
              key={name}
              role="group"
              aria-label={name}
            >
              <span>
                <Icon size={21} />
                {name}
              </span>
              {difficulties
                .filter((rule) => rule.group === group)
                .map((rule) => {
                  const id = rule.id
                  const closed = !available(id, clears)
                  const passed = passedRank(id, clears)
                  const completedEye = !!(clears.eye & (1 << id))
                  const hint = closed
                    ? '未解锁，点击预览'
                    : passed
                      ? completedEye
                        ? '风眼已击破，可再次挑战'
                        : '已通关，可再次挑战'
                      : '当前挑战'
                  return (
                    <button
                      key={id}
                      data-difficulty={id}
                      data-rank={id + 1}
                      data-locked={closed}
                      data-passed={passed}
                      data-eye={completedEye}
                      onClick={() => select(id)}
                      aria-pressed={value === id}
                      aria-label={'难度 ' + rule.number + ' ' + rule.family + '，' + hint}
                      title={hint}
                    >
                      <b>{rule.number}</b>
                      {closed ? (
                        <LockKeyhole size={14} />
                      ) : passed ? (
                        <Trophy size={15} fill={completedEye ? 'currentColor' : 'none'} />
                      ) : value === id ? (
                        <Check size={17} />
                      ) : (
                        <ChevronRight size={17} />
                      )}
                    </button>
                  )
                })}
            </div>
          )
        })}
      </div>
      <div className="difficultyDetail" aria-live="polite">
        <div className="rankTitle">
          <strong>
            难度 {r.number}　{r.family}
          </strong>
          <span className={locked ? 'lockedRank' : ''}>{status}</span>
          <small>
            <Trophy size={16} />
            {clearedTotal(clears)} / {difficulties.length}
          </small>
        </div>
        <div className="rankStats">
          <span>
            初始理智 <b>{r.sanity}</b>
          </span>
          <span>
            回合上限 <b>{r.turns}</b>
          </span>
          <span>
            首领回复 <b>+{r.recovery}</b>
          </span>
          <span>
            利息上限 <b>{r.interest}</b>
          </span>
        </div>
        <p>
          首波敌人生命 ×{first.hp.toFixed(2)}　攻击 ×{first.attack.toFixed(2)}
          {r.banCount > 0 && <span className="rankBan">　·　随机禁用 {r.banCount} 条羁绊</span>}
        </p>
        <p>
          {r.ward ? '精英和首领战初始护盾 ' + Math.round(r.ward * 100) + '%' : '敌方无初始护盾'}　·　
          {r.requireBoss ? '每章首领必须击败' : '终章首领必须击败'}
        </p>
        <p className="rankPerks">
          {r.advancedDraft ? '首次选秀重随保底彩阶　·　通关可挑战风眼' : '首轮名人卡为银阶或金阶'}
          {r.reinforcements ? '　·　精英增援' : ''}
        </p>
      </div>
    </section>
  )
}

export function PauseMenu() {
  const { s, home, close, savedToDisk, open, training, train, rearm } = useMatch()
  if (training)
    return (
      <Dialog title="演练暂停" en="Training" close={close} cls="pauseMenu">
        <div className="body">
          <p>本次演练不写入存档，不影响主线和难度解锁。</p>
          <div className="actions">
            <button className="ghost" onClick={home}>
              退出演练
            </button>
            {s.b && (
              <button className="ghost" onClick={rearm}>
                重新布阵
              </button>
            )}
            <Action onClick={close}>继续演练</Action>
          </div>
        </div>
      </Dialog>
    )
  return (
    <Dialog title="弈局暂停" en="Intermission" close={close} cls="pauseMenu">
      <div className="body">
        <div className="pauseLine">
          <Pause size={18} />
          {rankName(s)}　 /　 {s.eyeOrigin ? '风眼挑战' : stage(s.wave)}
          <span>剩余理智 {s.sanity}</span>
        </div>
        <p>
          {savedToDisk
            ? '进度已保存。返回主菜单后，仍可从这里继续。'
            : '进度暂时保存在内存中，关闭客户端可能丢失最近的操作。'}
        </p>
        {s.phase === 'prep' && (
          <button className="pauseTraining" onClick={() => train()}>
            满编演练　·　回到当前进度时保留阵容
          </button>
        )}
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

export function DiscoveryTray({ hover }: { hover: (i: number) => void }) {
  const { s, act, open } = useMatch()
  const d = s.discoveries![0],
    count = s.discoveries!.length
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
        <small>可连碰 · 赠卡不折金</small>
      </div>
      {d.options.map((id, i) => {
        const h = heroes[id],
          plan = promotionPlan(s, id, true)
        const room = canRecruit(s, id)
        return (
          <button
            type="button"
            key={d.serial + '-' + id}
            aria-label={'免费招募' + h.name}
            className={'offer giftOffer' + (plan.possible ? ' join' : '') + (!room ? ' tight' : '')}
            onMouseMove={() => hover(i)}
            onMouseLeave={() => hover(-1)}
            onFocus={() => hover(i)}
            onBlur={() => hover(-1)}
            style={{ '--rarity': sortColor[h.cost] } as React.CSSProperties}
            onContextMenu={(e) => {
              e.preventDefault()
              open('atlas', id)
            }}
            title={room ? undefined : '备战席已满，请先拖动备用角色上阵或出售'}
            onClick={() => {
              hover(-1)
              act((g) => discover(g, d.serial, i), 'deal')
            }}
          >
            <img src={face(id)} alt="" />
            <kbd>{i + 1}</kbd>
            <OfferTraits id={id} />
            <PromotionBadge plan={plan} gift />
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
