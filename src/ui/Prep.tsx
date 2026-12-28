import { useState } from 'react'
import {
  ArrowUp,
  Backpack,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Coins,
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
  Waypoints,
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
  deployBench,
  refresh,
  experience,
  needed,
  refreshCost,
  synergy,
  totalHp,
  tiers,
  interest,
  sale,
  itemInfo,
} from '../engine/town'
import { start } from '../engine/battle'
import { SupportPreview, ResistanceButton } from './Support'
import { availableRecipes } from '../engine/crafting'
import { rearSkill } from '../engine/support'
import { BanSummary, OfferTraits } from './Bans'
import { DrillBar } from './Drill'
import { DiscoveryTray } from './RunRules'
import { discoveryCost, rulesFor, shopTier, rankName } from '../engine/difficulty'
import { CampaignBadge } from './Campaign'
import { traits } from '../data/rules'
import { deployPoint } from '../stage/layout'
import { useMatch } from './state'
import { Mark, Action, Avatar, Stars, Coin, Item, seq, sortColor, Seal } from './Parts'
export function Top() {
  const { s, open, training, rearm, home } = useMatch()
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
        {!s.b && <span className="drillHeading">点击角色更换人选　·　拖动调整站位</span>}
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
  const { s, open } = useMatch(),
    counts = synergy(s),
    levels = tiers(s)
  const [all, setAll] = useState(false)
  const names = Object.keys(counts).sort((a, b) => levels[b] - levels[a] || counts[b] - counts[a])
  const active = names.filter((n) => levels[n] > 0)
  const featured = active.length ? active.slice(0, 3) : names.slice(0, 2)
  const rows = all ? names : featured
  return (
    <aside className={'traitRail ' + (all ? 'all' : '')}>
      <h3>
        <Waypoints />
        羁绊 {active.length > 0 && <small>{active.length} 已激活</small>}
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
      {!names.length && <p>上阵角色激活羁绊</p>}
      {names.length > featured.length && (
        <button className="moreTraits" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? '收起' : '全部 ' + names.length + ' 项'} <ChevronDown size={17} />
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

function Slot({ i, preview }: { i: number; preview?: (i: number) => void }) {
  const { s, open } = useMatch(),
    u = s.slots[i],
    hero = u ? heroes[u.id] : null,
    front = i < 5
  const pt = deployPoint(i, frontMax(s))
  return (
    <button
      className={(front ? 'unit' : 'slot') + (u ? ' has' : ' empty')}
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
        <Ticket size={20} /> 名人卡 <b>{s.buffs.length} / 3</b>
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
function Shop() {
  const { s, act, open, drag } = useMatch()
  const [focus, hover] = useState(-1)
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
          className="trade"
          disabled={!!ticket || s.gold < price}
          onClick={() => act((g) => refresh(g), 'deal')}
        >
          <RefreshCcw />
          刷新 <kbd>D</kbd>
          <Coin value={price} />
        </button>
      </section>
      <section className="market">
        {ticket ? (
          <DiscoveryTray />
        ) : (
          <div className="merchants">
            {s.shop.map((id, i) => {
              const h = heroes[id]
              const copies = units(s, 0, 20).filter((v) => v.id === id && v.stars === 1).length
              return h ? (
                <button
                  aria-label={'招募' + h.name}
                  key={i + ':' + id}
                  style={{ '--rarity': sortColor[h.cost] } as React.CSSProperties}
                  className={'offer ' + (copies >= 2 ? 'join' : '') + (s.gold < h.cost ? ' poor' : '')}
                  onMouseEnter={() => hover(i)}
                  onMouseLeave={() => hover(-1)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    open('atlas', id)
                  }}
                  onClick={() => act((g) => buy(g, i), 'coin')}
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
                  {copies >= 2 && <small className="pair">可碰 · {discoveryCost(s.level)} 费</small>}
                </button>
              ) : (
                <div className="sold" key={i}>
                  <Seal size={46} />
                  <span>已招募</span>
                </div>
              )
            })}
          </div>
        )}
        {moving && (
          <div data-spot="sell" className="sell">
            <Trash2 size={30} />
            拖至此处出售 {heroes[moving.id].name}
            <Coin value={sale(moving)} />
          </div>
        )}
        {!ticket && focus >= 0 && s.shop[focus] > 0 && !moving && (
          <aside className="offerInfo">
            <span>
              {heroes[s.shop[focus]].name}　·　{heroes[s.shop[focus]].skills.map((x) => x.name).join(' / ')}
              　·　幕后技 {rearSkill(s.shop[focus]).name}
            </span>
            <em>右键查看详情</em>
          </aside>
        )}
      </section>
      <div className="cashdesk">
        <div className="money">
          <span title={'利息 +' + interest(s)}>
            <Coins size={29} />
            <strong>{s.gold}</strong>
            <small>利息 +{interest(s)}</small>
          </span>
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
          {ticket ? '请选奖励' : deploy ? '一键上阵' : '开始战斗'}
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
            {canDeployBench(s)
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
        <Slot key={i} i={i} />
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
            <Slot i={j + 5} key={j} preview={setHover} />
          ))}
        </div>
        <i />
        <strong>
          备战<small>席位</small>
        </strong>
        <div className="bench">
          {seq(9).map((j) => (
            <Slot i={j + 11} key={j} preview={setHover} />
          ))}
        </div>
      </div>
      {training ? <DrillBar /> : <Shop />}
    </div>
  )
}
