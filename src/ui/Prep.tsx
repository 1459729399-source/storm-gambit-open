import { useState } from 'react'
import {
  ArrowUp,
  Backpack,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Eye,
  Heart,
  KeyRound,
  LibraryBig,
  Lock,
  LockOpen,
  Plus,
  RefreshCcw,
  Skull,
  Swords,
  Users,
  Ticket,
  PackageOpen,
  Medal,
  Trash2,
} from 'lucide-react'
import {
  type Unit,
  heroes,
  face,
  capacity,
  units,
  frontMax,
  stage,
  districts,
  waveType,
} from '../engine/model'
import {
  buy,
  canDeployBench,
  needsStandIn,
  deployBench,
  refresh,
  experience,
  needed,
  refreshCost,
  synergy,
  totalHp,
  tiers,
  interest,
  itemInfo,
} from '../engine/town'
import { FameArt } from './FameArt'
import { start } from '../engine/battle'
import { SupportPreview, ResistanceButton } from './Support'
import { availableRecipes } from '../engine/crafting'
import { rearSkill, frontAlternative } from '../engine/support'
import { BanSummary, OfferTraits } from './Bans'
import { DrillBar } from './Drill'
import { drillGoal } from '../engine/drill'
import { DiscoveryTray } from './RunRules'
import { promotionPlan } from '../engine/promotion'
import { PromotionBadge, PromotionInfo } from './Promotion'
import { discoveryCost, rulesFor, shopTier, rankName } from '../engine/difficulty'
import { CampaignBadge } from './Campaign'
import { traits } from '../data/rules'
import { deployPoint } from '../stage/layout'
import { useMatch } from './state'
import {
  coinLabel,
  Mark,
  Action,
  Avatar,
  Stars,
  Coin,
  Item,
  RewardIcon,
  SaleValue,
  seq,
  sortColor,
  Seal,
} from './Parts'
export function Top() {
  const { s, open, training, rearm, home } = useMatch()
  const goal = training && drillGoal(s)
  if (training)
    return (
      <header className={'top' + (s.b ? ' inBattle' : '')}>
        <button className="stageLabel" onClick={() => open('enemies')}>
          <Seal size={58} />
          <div>
            <span className="latin">TRAINING　/　4-5</span>
            <h3>
              满编演练
              <ChevronDown size={17} />
            </h3>
          </div>
        </button>
        {!s.b &&
          (goal ? (
            <button className="drillGoal" onClick={() => open('trait', goal.name)}>
              <Mark trait={goal.name} size={20} />
              {goal.name} · {goal.tier} 人演练
              <span>
                {tiers(s)[goal.name] === goal.tier
                  ? '目标档位生效'
                  : '当前 ' + (tiers(s)[goal.name] || 0) + ' 人档'}
              </span>
              <ChevronRight size={17} />
            </button>
          ) : (
            <span className="drillHeading">点击角色更换人选　·　拖动调整站位</span>
          ))}
        <div className="sanity drillActions">
          {s.b && s.phase === 'fight' && (
            <button onClick={rearm}>
              <RefreshCcw size={16} />
              重新布阵
            </button>
          )}
          <button onClick={home}>
            退出演练
            <ChevronRight size={16} />
          </button>
        </div>
      </header>
    )
  return (
    <header className={'top' + (s.b ? ' inBattle' : '')}>
      <button className="stageLabel" title="主线历程（M）" onClick={() => open('history')}>
        <Seal size={58} />
        <div>
          <span className="latin">
            STAGE　{stage(s.wave)} <small className="difficultyTag">{rankName(s)}</small>
          </span>
          <h3>
            {s.eyeOrigin ? '风眼挑战' : districts(s.wave)}
            <ChevronDown size={17} />
          </h3>
        </div>
      </button>
      <BanSummary />
      <button className="timeline" aria-label="主线历程" onClick={() => open('history')}>
        {seq(5).map((i) => {
          const current = (s.wave - 1) % 5,
            Icon = [PackageOpen, Swords, Swords, Medal, Skull][i]
          return (
            <div key={i} className={i === current ? 'now' : i < current ? 'past' : ''}>
              <i>
                <Icon size={i === current ? 20 : 16} />
              </i>
              {i === current && <small>{waveType(s.wave)}战</small>}
            </div>
          )
        })}
      </button>
      <button
        className={'sanity' + (s.sanity <= 25 ? ' danger' : '')}
        onClick={() => open('sanity')}
        title="整局的生命值。战败扣除理智，归零后本局结束。点击查看规则。"
      >
        <Heart size={22} fill="#e0a18e" color="#e0a18e" />
        <span>理智</span>
        <b>{s.sanity}</b>
        <em>/ {rulesFor(s).sanity}</em>
      </button>
    </header>
  )
}
function TraitRail() {
  const { s, open, training } = useMatch(),
    counts = synergy(s),
    levels = tiers(s)
  const [all, setAll] = useState(false)
  const names = Object.keys(counts).sort((a, b) => levels[b] - levels[a] || counts[b] - counts[a])
  const active = names.filter((n) => levels[n] > 0)
  const featured = active.length ? active.slice(0, 3) : names.slice(0, 2)
  const rows = all ? names : featured
  const option = !all && !training && frontAlternative(s)
  return (
    <aside className={'traitRail ' + (all ? 'all' : '')}>
      <h3>
        <Mark trait="羁绊" size={24} />
        羁绊 {active.length > 0 && <small>{active.length} 生效</small>}
        <button
          className="traitEntry"
          aria-label="羁绊图鉴"
          onClick={() => open('trait')}
          title="羁绊图鉴 · G"
        >
          全阶效果 <ChevronRight size={15} />
        </button>
      </h3>
      {rows.map((name) => {
        const thresholds = traits[name][0],
          next = thresholds.find((n) => n > counts[name])
        return (
          <button
            key={name}
            className={'traitLine ' + (levels[name] ? 'lit' : '')}
            onClick={() => open('trait', name)}
          >
            <i>
              <Mark trait={name} size={21} />
            </i>
            <span>{name}</span>
            <b>
              {counts[name]}
              <em> / {next || thresholds.at(-1)}</em>
            </b>
          </button>
        )
      })}
      {!names.length && (
        <button className="emptyTraits" onClick={() => open('trait')}>
          未上阵也可查看全部羁绊
        </button>
      )}
      {names.length > featured.length && (
        <button className="moreTraits" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? '收起' : '本阵容 ' + names.length + ' 项'} <ChevronDown size={17} />
        </button>
      )}
      {option && (
        <button
          className="frontOption"
          onClick={() => open('unit', option.index)}
          title={
            '前线最高攻击 ' +
            option.current +
            '。可将' +
            heroes[option.unit.id].name +
            '拖至前线，换位前留意幕后技能与羁绊变化。'
          }
        >
          <small>{option.last.win ? '上战 ' + option.last.turn + ' 回合' : '上战失利'}　·　前线备选</small>
          <img src={face(option.unit.id)} alt="" />
          <span>
            <strong>{heroes[option.unit.id].name}</strong>
            {option.index < 11 ? '幕后' : '备战席'} · 攻击 {option.power}
          </span>
          <ChevronRight size={16} />
        </button>
      )}
    </aside>
  )
}
function WornGear({ u }: { u: Unit }) {
  if (!u.equip.length) return null
  return (
    <div className="unitGear">
      {u.equip.map((code, index) => {
        const tag = 'worn:' + u.uid + ':' + index + ':' + code
        return (
          <span
            key={tag}
            className="wornGear"
            data-index={index}
            data-source={tag}
            data-spot={tag}
            title={itemInfo(code)[0] + ' · 拖到角色身上转交，拖到装备上交换，拖回行囊卸下'}
          >
            <Item code={code} />
          </span>
        )
      })}
    </div>
  )
}

function Slot({ i, preview, match }: { i: number; preview?: (i: number) => void; match?: number }) {
  const { s, open } = useMatch(),
    u = s.slots[i],
    hero = u ? heroes[u.id] : null,
    front = i < 5
  const pt = deployPoint(i, frontMax(s))
  return (
    <button
      className={(front ? 'unit' : 'slot') + (u ? ' has' : ' empty')}
      data-matched={u && match === u.id ? true : undefined}
      aria-label={(front ? '前线' : i < 11 ? '幕后' : '备战席') + (i + 1) + ' ' + (hero?.name || '空位')}
      style={front ? { left: pt.x, top: pt.y } : undefined}
      data-spot={'slot:' + i}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && u) preview?.(i)
      }}
      onPointerLeave={() => preview?.(-1)}
      data-source={u ? 'slot:' + i : undefined}
      onClick={() => {
        if (u) open('unit', i)
        else open('lineup', i)
      }}
    >
      {front ? (
        u && hero ? (
          <>
            <div className="unitRing" />
            <div className="unitName">
              <Stars n={u.stars} />
              <span>
                <Mark trait={hero.affinity} size={17} />
                {hero.name}
              </span>
              <WornGear u={u} />
            </div>
          </>
        ) : (
          <div className="openSeat">
            <i>
              <Plus size={29} />
            </i>
            <span>前线席位</span>
          </div>
        )
      ) : u ? (
        <>
          <Avatar u={u} />
          <WornGear u={u} />
        </>
      ) : (
        <Plus size={18} />
      )}
    </button>
  )
}
function Side() {
  const { s, open } = useMatch()
  const available = availableRecipes(s).length
  return (
    <aside className="station">
      <button className="scout" onClick={() => open('enemies')}>
        <Eye size={20} /> 敌情预览 <ChevronRight size={19} />
      </button>
      <button className="cabinet" data-spot="bag" onClick={() => open('gear')}>
        <h3>
          <Backpack size={21} />
          心相行囊{' '}
          <small className={available ? 'forgeCount' : ''}>
            {available ? '可合成 ' + available : s.bag.length}
          </small>
          <ChevronRight size={18} />
        </h3>
        <div>
          {seq(3).map((i) =>
            s.bag[i] ? (
              <span key={i} data-source={'gear:' + i}>
                <Item code={s.bag[i]} />
              </span>
            ) : (
              <span key={i} className="object">
                <Plus size={15} />
              </span>
            ),
          )}
        </div>
      </button>
      <button className="scout" onClick={() => open('buffs')}>
        {s.buffs.length ? (
          <span className="fameStack" aria-hidden>
            {s.buffs.map((id) => (
              <FameArt key={id} id={id} />
            ))}
          </span>
        ) : (
          <Ticket size={20} />
        )}{' '}
        名人卡 <b>{s.buffs.length} / 3</b>
      </button>
      <div className="supportTools">
        <button onClick={() => open('atlas')} title="神秘学家">
          <LibraryBig />
          图鉴
        </button>
        <button onClick={() => open('guide')} title="玩法指南">
          <BookOpen />
          指南
        </button>
      </div>
      {s.vault > 0 && (
        <button className="vault" onClick={() => open('trait', '重塑秘藏')}>
          <PackageOpen size={21} />
          秘藏 {s.vault} 层
        </button>
      )}
    </aside>
  )
}
function Shop({ hover }: { hover: (i: number) => void }) {
  const { s, act, open, drag } = useMatch()
  const ticket = s.discoveries?.[0]
  const deploy = canDeployBench(s)
  const price = refreshCost(s),
    next = needed(s)
  const moving = drag?.startsWith('slot:') && s.slots[Number(drag.split(':')[1])]
  return (
    <div className={'shop' + (s.locked ? ' locked' : '') + (ticket ? ' claiming' : '')}>
      <section className="education">
        <button
          className="xp"
          onClick={() => open('odds')}
          title={'商店 ' + shopTier(s.level) + ' 阶，碰牌可免费选一名 ' + discoveryCost(s.level) + ' 费角色'}
        >
          <span>
            Lv. <b>{s.level}</b>
            <i className="shopTier">{shopTier(s.level)} 阶</i>
          </span>
          <small>{next ? s.xp + ' / ' + next : 'MAX'} EXP</small>
          <ChevronRight size={17} />
        </button>
        <div className="progress">
          <i style={{ width: (next ? (s.xp / next) * 100 : 100) + '%' }} />
        </div>
        <button
          className="trade"
          disabled={!next || s.gold < 4}
          onClick={() => act((g) => experience(g), 'coin')}
        >
          <ArrowUp />
          购买经验 <kbd>F</kbd>
          <Coin value={4} />
        </button>
        <button
          className="trade refreshShop"
          data-free-rolls={s.free}
          title={s.free ? '剩余 ' + s.free + ' 次免费刷新，未用完可保留' : '刷新商店 · ' + price + ' 金币'}
          disabled={!!ticket || s.gold < price}
          onClick={() => act((g) => refresh(g), 'deal')}
        >
          {s.free > 0 ? <RewardIcon ticket /> : <RefreshCcw />}
          刷新 <kbd>D</kbd>
          {s.free > 0 ? (
            <span className="freeRolls">
              免费 × <b>{s.free}</b>
            </span>
          ) : (
            <Coin value={price} />
          )}
        </button>
      </section>
      <section className="market">
        {ticket ? (
          <DiscoveryTray hover={hover} />
        ) : (
          <div className="merchants">
            {s.shop.map((id, i) => {
              const h = heroes[id]
              if (!h)
                return (
                  <div className="sold" key={i}>
                    <Seal size={46} />
                    <span>已招募</span>
                  </div>
                )
              const plan = promotionPlan(s, id)
              return (
                <button
                  aria-label={'招募' + h.name}
                  key={i + ':' + id}
                  style={{ '--rarity': sortColor[h.cost] } as React.CSSProperties}
                  className={'offer ' + (plan.possible ? 'join' : '') + (s.gold < h.cost ? ' poor' : '')}
                  onMouseMove={() => hover(i)}
                  onMouseLeave={() => hover(-1)}
                  onFocus={() => hover(i)}
                  onBlur={() => hover(-1)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    open('atlas', id)
                  }}
                  onClick={() => {
                    hover(-1)
                    act((g) => buy(g, i), 'coin')
                  }}
                >
                  <img src={face(id)} alt="" />
                  {s.locked && (
                    <i className="offerLock" aria-hidden="true">
                      <Lock size={15} />
                    </i>
                  )}
                  <OfferTraits id={id} />
                  <div className="offerLabel">
                    <b>
                      <Mark trait={h.affinity} size={19} />
                      {h.name}
                    </b>
                    <Coin value={h.cost} />
                  </div>
                  <PromotionBadge plan={plan} />
                </button>
              )
            })}
          </div>
        )}
        {moving && (
          <div data-spot="sell" className="sell">
            <Trash2 size={30} />
            <SaleValue unit={moving} dragging />
          </div>
        )}
      </section>
      <div className="cashdesk">
        <div className="money">
          <button
            className="openLedger"
            aria-label="金币收支"
            onClick={() => open('accounts')}
            title="本局金币收支"
          >
            <img src={coinLabel()} alt="" />
            <strong>{s.gold}</strong>
            <small>利息 +{interest(s)}</small>
            <ChevronRight size={16} />
          </button>
          <button
            className={s.locked ? 'pinned' : ''}
            onClick={() =>
              act((g) => {
                g.locked = !g.locked
              }, 'tick')
            }
            aria-label="锁定商店"
            aria-pressed={s.locked}
            title={s.locked ? '已锁定，保留至下波。点击解锁（L）' : '锁定商店至下波（L）'}
          >
            {s.locked ? <Lock /> : <LockOpen />}
          </button>
        </div>
        <Action
          onClick={() => act(deploy ? deployBench : start, 'deal')}
          disabled={!!ticket || (!deploy && !units(s, 0, 5).length)}
        >
          {ticket ? '请选奖励' : needsStandIn(s) ? '应急上阵' : deploy ? '一键上阵' : '开始战斗'}
        </Action>
        <small role="status">
          {s.locked ? (
            <>
              <Lock size={15} />
              已锁定 · 下波保留
            </>
          ) : ticket ? (
            '数字键 1 – 3 选择'
          ) : (
            <>
              <kbd>空格</kbd> {deploy ? '上阵' : '开战'}
            </>
          )}
        </small>
      </div>
    </div>
  )
}
export function Prep() {
  const { s, drag, training, open, panel } = useMatch()
  const [hover, setHover] = useState(-1)
  const [offer, setOffer] = useState(-1)
  const ticket = s.discoveries?.[0]
  const focus = !training && !drag && panel === 'none' ? (ticket?.options ?? s.shop)[offer] : undefined
  const plan = focus ? promotionPlan(s, focus, !!ticket) : undefined
  const showProgress = plan && (plan.byStar.some((row) => row.length) || plan.inShop + Number(!!ticket) > 1)
  const active = drag?.startsWith('slot:')
    ? s.slots[Number(drag.split(':')[1])]
    : !drag && panel === 'none'
      ? s.slots[hover]
      : null
  const vacant = !units(s, 0, 5).length
  return (
    <div className={'prep' + (vacant ? ' vacant' : '')}>
      {active && <SupportPreview unit={active} />}
      {vacant && !drag && !active && (
        <div className="deployGuide">
          <strong>
            {needsStandIn(s)
              ? '队伍已空，可免费上阵一名一费角色'
              : canDeployBench(s)
                ? '拖动备战席角色上阵'
                : units(s).length
                  ? '将一名幕后角色移至前线'
                  : '先在下方商店招募角色'}
          </strong>
          <span>
            <b>前线</b> 提供手牌与仪式　·　<b>幕后</b> 自动发动支援技
          </span>
        </div>
      )}
      {!!focus && (
        <aside className="offerInfo">
          <strong>{heroes[focus].name}</strong>
          {showProgress ? (
            <PromotionInfo plan={plan} level={s.level} gift={!!ticket} />
          ) : (
            <span>
              {heroes[focus].skills.map((x) => x.name).join(' / ')}　·　幕后技 {rearSkill(focus).name}
            </span>
          )}
          <em>右键查看详情</em>
        </aside>
      )}
      <div className="formation">
        {!training && <CampaignBadge />}
        <span>
          <Users size={21} />
          上阵{' '}
          <b>
            {units(s).length} / {capacity(s)}
          </b>
        </span>
        <span>
          <Heart size={19} />
          小队生命 <b>{totalHp(s)}</b>
        </span>
        <ResistanceButton />
        {!!s.silver && (
          <span title="带入下一场战斗">
            <KeyRound size={18} />
            银钥 <b>{s.silver}</b>
          </span>
        )}
      </div>
      <TraitRail />
      <Side />
      {seq(frontMax(s)).map((i) => (
        <Slot key={i} i={i} match={focus} />
      ))}
      <div className="reserves">
        <button
          className="supportEntry"
          aria-label="查看幕后技能"
          title="查看幕后技能"
          onClick={() => open('support')}
        >
          <strong>
            幕后<small>共鸣</small>
          </strong>
        </button>
        <div className="rear">
          {seq(6).map((j) => (
            <Slot i={j + 5} key={j} preview={setHover} match={focus} />
          ))}
        </div>
        <i />
        <strong>
          备战<small>席位</small>
        </strong>
        <div className="bench">
          {seq(9).map((j) => (
            <Slot i={j + 11} key={j} preview={setHover} match={focus} />
          ))}
        </div>
      </div>
      {training ? <DrillBar /> : <Shop hover={setOffer} />}
    </div>
  )
}
