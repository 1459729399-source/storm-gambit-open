import { badge } from '../data/labels'
import { useHandMotion } from './handMotion'
import { CastTitle } from '../stage/CastTitle'
import type { Signal } from '../stage/timing'
import { useState } from 'react'
import {
  ChevronRight,
  Crown,
  FastForward,
  Heart,
  KeyRound,
  Layers3,
  Pause,
  Play,
  RefreshCw,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Target,
  TriangleAlert,
  Wind,
  Zap,
} from 'lucide-react'
import { useMatch } from './state'
import {
  front,
  battleUnit,
  heroes,
  edicts,
  portrait,
  face,
  stage,
  formatNum,
  has,
  type Card,
} from '../engine/model'
import { actors } from '../stage/layout'
import { cardName, cardInfo, cost, moveCost } from '../engine/battle'
import { intent } from '../engine/encounter'
import { PrizeChoice, RoundHeader } from './Campaign'
import { bossGate, rulesFor } from '../engine/difficulty'
import { bossAt, chapterScene, phaseNames } from '../engine/campaign'
import { augments, fields, core } from '../data/rules'
import { advance, choose, reroll, cash, radiant, itemInfo } from '../engine/town'
import { spells } from '../data/spells'
import { Action, Item, Mark, Stars, Dial, seq } from './Parts'

export function Incantation({ card: c, i, quiet = false }: { card: Card; i: number; quiet?: boolean }) {
  const { s, fight, setAuto, busy, drag } = useMatch()
  const u = battleUnit(s, c.uid)!,
    h = heroes[u.id],
    price = cost(s, c),
    b = s.b!
  const p = c.slot >= 0 ? spells[h.id][c.slot] : null
  const Icon = !p
    ? Sparkles
    : p.heal
      ? Heart
      : p.shield
        ? Shield
        : p.buff || (p.energy && !p.power)
          ? Zap
          : p.all
            ? Wind
            : Swords
  const unpayable = b.ap < price
  const style = (
    { 岩: '#aa7349', 兽: '#963e39', 灵: '#835e91', 智: '#987e46', 星: '#486990', 木: '#497357' } as Record<
      string,
      string
    >
  )[h.affinity]
  return (
    <button
      className={
        'handCard tier' +
        c.rank +
        (b.fx.promoted?.includes(c.cid) && !quiet ? ' promoted' : '') +
        (c.slot === 1 ? ' other' : '') +
        (quiet ? ' quiet' : '') +
        (unpayable && !quiet ? ' unpaid' : '') +
        (!quiet && drag === 'card:' + i ? ' gripped' : '')
      }
      disabled={!quiet && busy}
      data-card={quiet ? undefined : c.cid}
      data-source={quiet ? undefined : 'card:' + i}
      data-spot={quiet ? undefined : 'card:' + i}
      style={{ '--tone': c.slot < 0 ? '#7e6960' : style } as React.CSSProperties}
      aria-label={cardName(s, c) + ' ' + price + '算力'}
      onClick={() => {
        if (!quiet) {
          setAuto(false)
          fight((a) => a.play(i))
        }
      }}
    >
      {!quiet && b.fx.promoted?.includes(c.cid) && <i className="shimmer" key={b.stats.merged || c.rank} />}
      <div className="ink">
        <img
          src={
            c.slot < 0 ? badge('指令', -c.slot, 'skill') : c.slot === 0 ? face(h.id) : portrait(h.id, u.stars)
          }
          alt=""
        />
        <Stars n={c.rank} />
        <i className="spellIcon">
          <Icon size={19} />
        </i>
      </div>
      <div className="spellText">
        <strong>{cardName(s, c)}</strong>
        <span>{c.slot === -1 ? '污染' : h.name}</span>
      </div>
      <span className="price">
        <b>{price}</b>
      </span>
      {!quiet && !drag && (
        <span className="tooltip">
          <b>
            {cardName(s, c)}　·　{c.rank} 阶
          </b>
          <span>{cardInfo(s, c)}</span>
          {p?.power && (
            <em>
              基础倍率 {Math.round(p.power * [0, 100, 160, 250][c.rank])}%{p.hits ? ' × ' + p.hits : ''}　
              {h.damage}创伤
            </em>
          )}
          <em>{unpayable ? '算力不足' : '点击打出，或拖向目标'}</em>
        </span>
      )}
    </button>
  )
}
function EnemyMarks() {
  const { s, act, drag, busy, setAuto } = useMatch(),
    b = s.b!
  const list = actors(s).filter((x) => x.uid < 0)
  return (
    <>
      {b.enemies.map((e, i) => {
        const a = list[i],
          m = intent(s, e)
        if (!e.hp) return null
        const Icon = [Swords, Shield, Skull, TriangleAlert, Zap, Pause][m.kind]
        return (
          <button
            key={i}
            className={'target ' + (b.target === i ? 'chosen' : '')}
            data-spot={'enemy:' + i}
            style={{ left: a.x, top: a.y, height: a.h + 129 }}
            onClick={() => {
              if (!busy) {
                setAuto(false)
                act((g) => {
                  g.b!.target = i
                })
              }
            }}
            aria-label={'目标 ' + e.name}
          >
            <div className={'intent kind' + m.kind}>
              <Icon size={20} />
              <span>{m.label}</span>
              <b>{m.text}</b>
            </div>
            <div className="enemyInfo">
              <div>
                <strong>{e.name}</strong>
                {!!e.shield && (
                  <small>
                    <Shield size={15} />
                    {e.shield}
                  </small>
                )}
              </div>
              <div className="progress">
                <i style={{ width: (e.hp / e.max) * 100 + '%' }} />
                {e.cycle !== undefined &&
                  bossAt(s.wave)?.thresholds.map((p) => (
                    <b className="bossThreshold" key={p} style={{ left: p * 100 + '%' }} />
                  ))}
              </div>
              <div>
                <span>
                  <Mark trait={e.affinity} size={14} />
                  {e.hp} / {e.max}
                </span>
                <small>
                  {e.poison ? '毒 ' + e.poison + ' ' : ''}
                  {e.frail ? '易伤 ' : ''}
                  {e.weak ? '虚弱 ' : ''}
                  {e.expose ? '破防' : ''}
                </small>
              </div>
            </div>
            <div className="targetMarker">
              <Target size={25} />
            </div>
            {!drag && !busy && (
              <span className="readIntent" style={{ left: 910 - a.x, top: 194 - a.y + (a.h + 129) * 0.79 }}>
                <strong>
                  {e.name}　·　{e.affinity}
                  {e.phase ? '　' + phaseNames[e.phase] : ''}
                </strong>
                <span>
                  {m.kind === 1
                    ? '获得护盾 ' + m.value
                    : m.kind === 5
                      ? '本回合无法行动'
                      : m.label + '　' + m.text + '　预计合计 ' + formatNum(m.value * m.count)}
                </span>
                {m.kind === 3 && (
                  <span>
                    {m.noise ? '抽牌堆顶加入 ' + m.noise + ' 张暴雨杂讯' : '将一张污染牌置入弃牌堆'}
                  </span>
                )}
                <span>
                  防御 {Math.round(e.def * (e.expose ? 0.65 : 1))}　护盾 {formatNum(e.shield)}
                </span>
                <em>
                  {Object.entries({
                    中毒: e.poison,
                    虚弱: e.weak,
                    易伤: e.frail,
                    破防: e.expose,
                    燃烧: e.burn,
                    导电: e.voltage,
                    标记: e.mark,
                    眩晕: e.stun,
                  })
                    .filter(([, n]) => n)
                    .map(([status, n]) => status + ' ' + n)
                    .join('　') || '无负面状态'}
                </em>
              </span>
            )}
          </button>
        )
      })}
    </>
  )
}
function Resources() {
  const { s, open, fight, setAuto, busy } = useMatch(),
    b = s.b!
  const allies = actors(s).filter((a) => a.uid > 0)
  return (
    <>
      <button className="teamHealth" onClick={() => open('lineup')}>
        <div>
          <Heart size={21} fill="#a9d5c5" color="#a9d5c5" />
          <strong>{formatNum(b.hp)}</strong>
          <em>/ {formatNum(b.max)}</em>
          <span>
            <Shield size={18} />
            {formatNum(b.shield)}
          </span>
          <small>死抗 {Math.min(has(s, 31) ? 95 : 85, b.resist + (b.turnBuff.resist || 0))}%</small>
        </div>
        <div className="progress">
          <i style={{ width: (100 * b.hp) / b.max + '%' }} />
        </div>
      </button>
      {front(s).map((u, i) => {
        const a = allies[i],
          value = b.meter[u.uid] || 0,
          ready = value >= 100
        return (
          <button
            className={'passion ' + (ready ? 'ready' : '') + (value >= 200 ? ' overdrive' : '')}
            key={u.uid}
            style={{ left: a.x, top: a.y + 3, width: front(s).length > 4 ? 123 : 158 }}
            disabled={busy}
            onClick={() => {
              if (ready) {
                setAuto(false)
                fight((c) => c.ritual(u.uid))
              } else open('unit', s.slots.indexOf(u))
            }}
          >
            <span>
              {ready ? (value >= 200 ? '超限爆发' : '至终的仪式') : heroes[u.id].name}
              <b>{value}%</b>
            </span>
            <div className="gauge">
              {seq(5).map((j) => (
                <i key={j}>
                  <b
                    style={{
                      width:
                        Math.max(0, Math.min(100, ((value > 100 ? value - 100 : value) - j * 20) * 5)) + '%',
                    }}
                  />
                </i>
              ))}
            </div>
            {ready && (
              <i>
                <Crown size={23} />
              </i>
            )}
          </button>
        )
      })}
      <div className="fields">
        {Object.entries(b.domains).map(([name, val]) => (
          <button key={name} onClick={() => open('trait', name)}>
            <Mark trait={name} />
            <span>
              {fields[core.indexOf(name)]}
              {name === '电能' ? ' Lv.' + (b.stats.volt || 0) : ''}
            </span>
            <b>
              {val}
              {name === '启示' ? ' 点' : '%'}
            </b>
            <div className="progress">
              <i style={{ width: Math.min(100, val) + '%' }} />
            </div>
          </button>
        ))}
      </div>
    </>
  )
}
export function Fight({ signal }: { signal?: Signal }) {
  const { s, auto, setAuto, busy, fight, open, speed, setSpeed, drag, cfg } = useMatch(),
    b = s.b!
  const { ref, flights } = useHandMotion(s, signal, cfg.reduce)
  const fx = signal?.fx,
    hero = fx?.actor && battleUnit(s, fx.actor)
  return (
    <section
      className={
        'fight' + (busy && signal?.big ? ' casting' : '') + (drag?.startsWith('card:') ? ' aiming' : '')
      }
      data-spot="play"
    >
      <RoundHeader />
      <div className="auto">
        <button className={auto ? 'active' : ''} onClick={() => setAuto(!auto)} title="切换托管 A">
          {auto ? <Pause size={18} /> : <Play size={18} />}
          {auto ? '托管中' : '自动托管'}
        </button>
        <button onClick={() => setSpeed(speed === 4 ? 1 : speed * 2)} title="切换速度">
          <FastForward size={19} />
          {speed}×
        </button>
        <button onClick={() => open('log')}>
          <ScrollText size={19} />
          战报
        </button>
      </div>
      <Resources />
      <EnemyMarks />
      {busy && signal && fx?.clip === 'command' && (
        <div className="skillLabel">
          <b>领队律令</b>
          {edicts[s.edict][0]}
        </div>
      )}
      {busy && signal && !!fx?.fields?.length && (
        <div
          key={'resonance-' + signal.id}
          className="resonance"
          style={{ animationDelay: signal.hit / signal.speed + 's' }}
        >
          {fx.fields.map((name) => (
            <span key={name}>
              <Mark trait={name} />
              {fields[core.indexOf(name)]} · 共振
            </span>
          ))}
        </div>
      )}
      {busy && signal && fx?.resisted && (
        <div
          key={'survived-' + signal.id}
          className="survived"
          style={{ animationDelay: signal.hit / signal.speed + 's' }}
        >
          死亡抵抗
        </div>
      )}
      {busy && hero && signal && <CastTitle key={signal.id} signal={signal} stars={hero.stars} />}
      <div className="commandBar">
        <div className="tuning">
          <button
            className={'key ' + (b.silver === 100 ? 'ready' : '')}
            disabled={busy}
            onClick={() => {
              if (b.silver >= 100) {
                setAuto(false)
                fight((c) => c.command())
              } else open('buffs')
            }}
            title={edicts[s.edict].join('　')}
          >
            <Dial size={128} />
            <KeyRound size={37} />
            <b>
              {b.silver}
              <em> / 100</em>
            </b>
          </button>
          <span>{edicts[s.edict][0]}</span>
          <button className="piles" onClick={() => open('deck')}>
            <Layers3 size={19} />抽 {b.deck.length}
            <i />弃 {b.discard.length}
          </button>
        </div>
        <div ref={ref} className={'hand ' + (b.hand.length > 6 ? 'many' : '')}>
          {b.hand.map((c, i) => (
            <Incantation key={c.cid} card={c} i={i} />
          ))}
          {!b.hand.length && <div className="handBlank">本回合手牌已用尽</div>}
          <div ref={flights} className="flightLayer" aria-hidden="true" />
        </div>
        <div className="finish">
          <div className="points">
            <span>算力</span>
            {seq(Math.min(6, Math.max(has(s, 24) ? 5 : 3, b.ap))).map((i) => (
              <i key={i} className={i < b.ap ? 'charged' : ''} />
            ))}
            <b>{b.ap}</b>
          </div>
          <Action
            disabled={busy}
            onClick={() => {
              setAuto(false)
              fight((c) => c.end())
            }}
          >
            {busy ? '行动中' : '结束回合'}
          </Action>
          <small>拖动移牌消耗 {moveCost(s)} 算力</small>
        </div>
      </div>
    </section>
  )
}
function Draft() {
  const { s, act } = useMatch()
  const [select, pick] = useState(-1)
  return (
    <div className="veil">
      <section className="draft">
        <span className="latin">档案　/　CELEBRITY CARDS</span>
        <h2>{select === -1 ? '选择一张名人卡' : '选择一件光明心相'}</h2>
        {select < 0 ? (
          <div className="choiceList">
            {s.choices.map((id, i) => (
              <article key={id} className={'choice ' + (id > 22 ? 'prism' : id > 10 ? 'gilded' : '')}>
                <button onClick={() => (id === 26 ? pick(i) : act((g) => choose(g, i), 'merge'))}>
                  <small>
                    {id > 22 ? '彩阶' : id > 10 ? '金阶' : '银阶'}　/　{String(id).padStart(2, '0')}
                  </small>
                  <img src={badge('档案', Number(id))} />
                  <h3>{augments[id][0]}</h3>
                  <p>{augments[id][1]}</p>
                  <b>
                    收录 <ChevronRight size={18} />
                  </b>
                </button>
                <button
                  disabled={s.rerolled[i]}
                  className="ghost"
                  onClick={() => act((g) => reroll(g, i), 'deal')}
                >
                  <RefreshCw size={18} />
                  {s.rerolled[i] ? '已重随' : '重随一次'}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="relicList">
            {radiant.map((g, i) => (
              <button key={g} onClick={() => act((x) => choose(x, select, i), 'merge')}>
                <Item code={'+' + g} />
                <b>{itemInfo(g)[0]}</b>
                <p>{itemInfo(g)[1]}</p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
function Reward() {
  const { s, act, open } = useMatch(),
    r = s.reward!,
    b = s.b!
  const canOpen = !r.vaultUsed && s.vault > 0 && (r.win || s.vaultAge >= 3)
  const top = Object.entries(b.damage).sort((a, b) => b[1] - a[1])[0],
    mvp = top && battleUnit(s, +top[0])
  return (
    <div className="veil resultVeil">
      <section className={'reward ' + (!r.win ? 'defeat' : '') + (r.choices ? ' hasPrizes' : '')}>
        <div className="rewardArt">
          <Dial size={530} />
          <img src={portrait(mvp?.id || front(s)[0].id, mvp?.stars)} />
          {mvp && (
            <div>
              <span className="latin">MVP　/　最高伤害</span>
              <h3>{heroes[mvp.id].name}</h3>
              <strong>{formatNum(top[1])}</strong>
            </div>
          )}
        </div>
        <div className="settlement">
          <span className="latin">
            STAGE　{stage(s.wave)}　 /　{chapterScene(s.wave).title}　 /　{b.turn} 回合
          </span>
          <h2>{r.win ? '战斗胜利' : '战斗失利'}</h2>
          <p>
            {r.win
              ? '理智 ' +
                s.sanity +
                (r.recovered ? '（+' + r.recovered + '）' : '') +
                '　·　' +
                s.streak +
                ' 连胜'
              : '失去 ' + r.lost + ' 理智　·　剩余 ' + s.sanity}
          </p>
          {r.win && bossAt(s.wave) && s.wave <= 25 && (
            <div className="chapterEnding">{bossAt(s.wave)!.ending}</div>
          )}
          {!r.win && bossGate(s.wave, s.difficulty) && s.sanity > 0 && (
            <div className="chapterEnding">
              仍有理智，下一战可重试{bossAt(s.wave)!.rule}。{bossAt(s.wave)!.clue}
            </div>
          )}
          <div className="revenue">
            <b>金币收益</b>
            <strong>+ {r.income}</strong>
          </div>
          <div className="summaryLine">
            基础 +{r.base}　 利息 +{r.interest}　 连胜败 +{r.streak}　 奖励 +{r.bonus}
          </div>
          {(!!r.drop.length || !r.choices) && (
            <div className="spoils">
              {r.drop.map((g, i) => (
                <span key={i}>
                  <Item code={g} />
                  {itemInfo(g)[0]}
                </span>
              ))}
              {!r.drop.length && <span>本波无额外掉落</span>}
            </div>
          )}
          <PrizeChoice />
          {canOpen && (
            <div className="cash">
              <span>秘藏 {s.vault} 层</span>
              <button className="ghost" onClick={() => act((g) => cash(g), 'coin')}>
                开启
              </button>
              <button className="ghost" onClick={() => act((g) => cash(g, true), 'coin')}>
                加注
              </button>
            </div>
          )}
          <div className="actions">
            <button className="ghost" onClick={() => open('log')}>
              <ScrollText size={19} />
              战报
            </button>
            <Action onClick={() => act(advance, 'deal')}>
              {!s.sanity || (s.wave === 25 && r.win) ? '本局结算' : '继续备战'}
            </Action>
          </div>
        </div>
      </section>
    </div>
  )
}
export function After() {
  const { s, busy, home, act, open } = useMatch()
  if (s.phase === 'draft') return <Draft />
  if (s.phase === 'reward' && !busy) return <Reward />
  if (s.phase !== 'won' && s.phase !== 'lost') return null
  const won = s.phase === 'won'
  return (
    <div className={'ending ' + (won ? 'won' : 'lost')}>
      <div>
        <span className="latin">FINALE　 /　{won ? 'VICTORY' : 'DEFEAT'}</span>
        <h2>{won ? '暴雨已歇' : '时代落幕'}</h2>
        <p>
          {rulesFor(s).name}　 ·　 抵达 {stage(s.wave)}　 ·　 胜利 {s.wins} 次　 ·　 剩余理智 {s.sanity}
        </p>
        {won && s.difficulty === 2 && <p className="clearUnlock">已解锁极限难度「逆流」</p>}
        <div className="actions">
          <button className="ghost" onClick={() => open('history')}>
            主线历程
          </button>
          <button className="ghost" onClick={home}>
            主菜单
          </button>
          <Action onClick={() => (won ? act(advance, 'merge') : open('edict'))}>
            {won ? '无尽模式' : '重开弈局'}
          </Action>
        </div>
      </div>
    </div>
  )
}
