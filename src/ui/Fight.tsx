import { BattleSupport, ResistanceButton } from './Support'
import { DrillResult } from './Drill'
import { FameArt, fameCategories, fameGrade, fameGrades } from './FameArt'
import { Hand } from './Hand'
import { CastTitle } from '../stage/CastTitle'
import type { Signal } from '../stage/timing'
import { useState } from 'react'
import {
  ChevronRight,
  Crown,
  FastForward,
  Heart,
  KeyRound,
  Hourglass,
  Layers3,
  Pause,
  Play,
  RefreshCw,
  ScrollText,
  Shield,
  Skull,
  Swords,
  Target,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { useMatch } from './state'
import { front, battleUnit, heroes, edicts, portrait, stage, formatNum } from '../engine/model'
import { actors } from '../stage/layout'
import {
  moveCost,
  edictWait,
  canCommand,
  singularity,
  meterMax,
  ritualNeedsTarget,
  ritualReady,
  startEye,
} from '../engine/battle'
import { insightLimit, shieldLimit } from '../engine/limits'
import { intent, guardThreshold, openingGuard, attrition } from '../engine/encounter'
import { PrizeChoice, RoundHeader } from './Campaign'
import {
  bossGate,
  rulesFor,
  rankName,
  difficulties,
  canEnterEye,
  highSanity,
  clearedTotal,
  passedRank,
  nextChallenge,
  unlockTarget,
} from '../engine/difficulty'
import { bossAt, chapterScene, phaseNames } from '../engine/campaign'
import { investment, vaultLimit } from '../engine/economy'
import { augments, fields, core } from '../data/rules'
import { advance, choose, reroll, cash, radiant, itemInfo, tiers, prismReroll } from '../engine/town'
import { skillArt } from '../data/skillArt'
import { Action, Item, Mark, Dial, EdictArt, seq } from './Parts'

function EnemyMarks() {
  const { s, act, drag, busy, setAuto, aim, confirmRitual } = useMatch(),
    b = s.b!
  const list = actors(s).filter((x) => x.uid < 0)
  const guard = openingGuard(s.wave, b.turn)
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
            className={'target ' + (aim !== undefined ? 'pickTarget' : b.target === i ? 'chosen' : '')}
            data-spot={'enemy:' + i}
            style={{ left: a.x, top: a.y, height: a.h + 129 }}
            onClick={() => {
              if (aim !== undefined) {
                confirmRitual(i)
                return
              }
              if (!busy) {
                setAuto(false)
                act((g) => {
                  g.b!.target = i
                })
              }
            }}
            aria-label={(aim !== undefined ? '选择目标 ' + (i + 1) + ' ' : '目标 ') + e.name}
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
                {!!guard && (
                  <em
                    className="guardRange"
                    data-active={e.hp / e.max <= guardThreshold(s.wave)}
                    style={{ width: guardThreshold(s.wave) * 100 + '%' }}
                  />
                )}
                {e.cycle !== undefined &&
                  bossAt(s.wave)?.thresholds.map((p) => (
                    <b className="bossThreshold" key={p} style={{ left: p * 100 + '%' }} />
                  ))}
              </div>
              <div>
                <span>
                  <Mark trait={e.affinity} size={17} />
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
            <div className="targetMarker">{aim !== undefined ? <b>{i + 1}</b> : <Target size={25} />}</div>
            {!drag && !busy && aim === undefined && (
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
                {attrition(b.turn) > 0 && (
                  <span className="guardRule">持久战 · 我方伤害提高 {attrition(b.turn)}%，最高 100%</span>
                )}
                {!!guard && (
                  <span className="guardRule">
                    {s.wave > 25 ? (
                      <>无尽 · 首回合全部生命减伤 {Math.round(guard * 100)}%，含无视护盾伤害</>
                    ) : (
                      <>
                        首回合生命低于 {guardThreshold(s.wave) * 100}% 的部分减伤 {Math.round(guard * 100)}
                        %，无视护盾的伤害除外
                      </>
                    )}
                  </span>
                )}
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
  const { s, open, chooseRitual, aim, busy } = useMatch(),
    b = s.b!
  const active = tiers(s)
  const quick = active.仪式 >= 8
  const allies = actors(s).filter((a) => a.uid > 0)
  return (
    <>
      <div className="teamHealth">
        <div>
          <button className="lifeReadout" aria-label="查看队伍" onClick={() => open('lineup')}>
            <Heart size={21} fill="#a9d5c5" color="#a9d5c5" />
            <strong>{formatNum(b.hp)}</strong>
            <em>/ {formatNum(b.max)}</em>
            <span title={'护盾上限 ' + formatNum(shieldLimit(b, active.守护))}>
              <Shield size={18} />
              {formatNum(b.shield)}
            </span>
          </button>
          <ResistanceButton />
        </div>
        <div className="progress">
          <i style={{ width: (100 * b.hp) / b.max + '%' }} />
        </div>
      </div>
      <BattleSupport />
      {front(s).map((u, i) => {
        const a = allies[i],
          value = b.meter[u.uid] || 0,
          ready = ritualReady(b, u.uid, quick),
          resting = !ready && value >= 100,
          main = Math.min(value, 100),
          over = ready && (value >= 200 || quick),
          extra = value >= 100 && meterMax(s, u) === 200 && !quick ? Math.min(100, value - 100) : 0
        const name = heroes[u.id].name
        const description = ready
          ? (aim === u.uid ? '取消选敌' : ritualNeedsTarget(u) ? '点击选择目标' : '点击施放') +
            (over ? ' · 超限爆发' : ' · 至终的仪式')
          : resting
            ? '本回合已施放，激情保留至下回合'
            : '激情满 100% 可使用至终的仪式'
        const energyInfo = quick
          ? '满激情直接超限。第 2 回合起每人每回合可主动施放两次'
          : meterMax(s, u) === 200
            ? '满激情后可继续积累超限。两条均满时强化施放，提前施放时，余量转回激情。'
            : ''
        return (
          <button
            className={
              'passion ' +
              (ready ? 'ready' : '') +
              (over ? ' overdrive' : '') +
              (aim === u.uid ? ' focusing' : '')
            }
            key={u.uid}
            style={{ left: a.x, top: a.y + 3, width: front(s).length > 4 ? 123 : 158 }}
            disabled={busy || (aim !== undefined && aim !== u.uid)}
            aria-pressed={aim === u.uid}
            aria-label={
              name + ' · 激情 ' + main + '%' + (extra ? ' · 超限 ' + extra + '%' : '') + ' · ' + description
            }
            title={[name + '　' + description, energyInfo].filter(Boolean).join('\n')}
            onClick={() => {
              if (ready) chooseRitual(u.uid)
              else open('unit', s.slots.indexOf(u))
            }}
          >
            <span>
              <Mark trait={heroes[u.id].affinity} size={16} />
              {aim === u.uid
                ? '选敌中'
                : ready
                  ? over
                    ? '超限爆发'
                    : '至终仪式'
                  : resting
                    ? '下回合'
                    : name}
              <b>{main}%</b>
            </span>
            <div className="gauge">
              {seq(5).map((j) => (
                <i key={j}>
                  <b
                    style={{
                      width: Math.max(0, Math.min(100, (main - j * 20) * 5)) + '%',
                    }}
                  />
                </i>
              ))}
            </div>
            {extra > 0 && (
              <span className="extraEnergy">
                <i>
                  <b style={{ width: extra + '%' }} />
                </i>
                超限 {extra}%
              </span>
            )}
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
              {name === '启示' ? '/' + insightLimit : '%'}
            </b>
            <div className="progress">
              <i style={{ width: Math.min(100, name === '启示' ? (100 * val) / insightLimit : val) + '%' }} />
            </div>
          </button>
        ))}
      </div>
    </>
  )
}
export function Fight({ signal }: { signal?: Signal }) {
  const { s, act, auto, setAuto, busy, fight, open, speed, setSpeed, drag, aim, chooseRitual } = useMatch(),
    b = s.b!
  const caster = aim !== undefined ? battleUnit(s, aim) : undefined
  const ready = canCommand(b)
  const cooling = edictWait(b) > 0
  const unlockAt = cooling
    ? b.nextEdict! <= rulesFor(s).turns
      ? '第 ' + b.nextEdict + ' 回合解锁'
      : '本场已用尽'
    : ''
  const fx = signal?.fx,
    hero = fx?.actor ? battleUnit(s, fx.actor) : undefined
  return (
    <section
      className={
        'fight' +
        (caster ? ' selecting' : '') +
        (busy && signal?.big ? ' casting' : '') +
        (drag?.startsWith('card:') ? ' aiming' : '')
      }
      data-spot="play"
    >
      {caster ? (
        <div className="targeting">
          <img className="targetRitual" src={skillArt(caster.id, 2)} alt="" draggable={false} />
          <span>
            {heroes[caster.id].name} ·{' '}
            {b.meter[caster.uid] >= 200 || tiers(s).仪式 >= 8 ? '超限爆发' : '至终的仪式'}
          </span>
          <strong role="status">选择目标</strong>
          <button onClick={() => chooseRitual()}>
            取消 <kbd>Esc</kbd>
          </button>
        </div>
      ) : (
        <RoundHeader />
      )}
      <div className="auto" inert={!!caster}>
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
        <button aria-label="羁绊图鉴" onClick={() => open('trait')} title="羁绊图鉴 · G">
          <Mark trait="羁绊" size={19} />
          羁绊
        </button>
      </div>
      <Resources />
      <EnemyMarks />
      {busy && signal && fx?.clip === 'command' && (
        <div className="skillLabel commandScene">
          <EdictArt index={s.edict} />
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
      <div className="commandBar" inert={!!caster}>
        <div className="tuning">
          <button
            className={'key ' + (ready ? 'ready' : cooling ? 'cooling' : '')}
            disabled={busy}
            onClick={() => {
              if (ready) {
                setAuto(false)
                fight((c) => c.command())
              } else open('buffs')
            }}
            title={
              edicts[s.edict].join('　') +
              '　银钥可跨波次保留' +
              (cooling ? '　·　' + unlockAt + '，冷却期间照常充能' : '')
            }
          >
            <EdictArt index={s.edict} />
            <Dial size={128} />
            {cooling ? <Hourglass size={28} /> : <KeyRound size={37} />}
            {cooling && <span className="keyWait">{unlockAt}</span>}
            <b>
              {b.silver}
              <em> / 100</em>
            </b>
          </button>
          <span>{edicts[s.edict][0]}</span>
          <button
            className="reserveKey"
            disabled={s.phase !== 'fight'}
            aria-pressed={!!s.reserveEdict}
            aria-label="托管保留银钥"
            title="未使用的银钥跨波次保留。开启后只由你手动释放律令。"
            onClick={() =>
              act((g) => {
                g.reserveEdict = !g.reserveEdict
              }, 'tick')
            }
          >
            <i />
            托管保留
          </button>
          <button className="piles" onClick={() => open('deck')}>
            <Layers3 size={19} />抽 {b.deck.length}
            <i />弃 {b.discard.length}
          </button>
        </div>
        <div className="finish">
          <div className="points">
            <span>算力</span>
            {seq(Math.min(6, Math.max(3 + singularity(s, b.turn), b.ap))).map((i) => (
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
          <small>{moveCost(s) ? '移牌 1 算力 · 可攒激情' : '免费移牌 · 合成获激情'}</small>
        </div>
        <Hand signal={signal} />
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
        <span className="latin">档案　/　{stage(s.wave)}　·　备战开始</span>
        <h2>{select === -1 ? '选择一张名人卡' : '选择一件光明心相'}</h2>
        {select < 0 && (
          <p className={prismReroll(s) ? 'prismOffer' : 'draftNote'}>
            {prismReroll(s) ? '本次选秀首次重随必出一张彩阶名人卡' : '收录后立即生效，可继续招募和调整阵容'}
          </p>
        )}
        {select < 0 ? (
          <div className="choiceList">
            {s.choices.map((id, i) => (
              <article key={id} className={'choice ' + (id > 22 ? 'prism' : id > 10 ? 'gilded' : '')}>
                <button onClick={() => (id === 26 ? pick(i) : act((g) => choose(g, i), 'merge'))}>
                  <small>
                    <span>
                      {fameGrades[fameGrade(id)]}　/　{String(id).padStart(2, '0')}
                    </span>
                    <span>{fameCategories[id]}</span>
                  </small>
                  <FameArt id={id} />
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
          <button
            className="revenue"
            aria-label="金币收支"
            onClick={() => open('accounts')}
            title="查看本局金币收支"
          >
            <b>
              金币收益 <ChevronRight size={16} />
            </b>
            <strong>+ {r.income + (r.battleGold || 0)}</strong>
          </button>
          <div className="summaryLine">
            基础 +{r.base}　利息 +{r.interest}　{r.win ? '连胜' : '连败'} +{r.streak}
            {!!r.bonus && (
              <>
                　{r.win ? '胜利' : '保险'} +{r.bonus}
              </>
            )}
            {!!r.battleGold && <>　战斗 +{r.battleGold}</>}
          </div>
          {(!!r.drop.length || !r.choices) && (
            <div className="spoils">
              {r.drop.map((g, i) => (
                <span key={i}>
                  <Item code={g} />
                  {itemInfo(g)[0]}
                </span>
              ))}
              {!r.drop.length && (
                <span className="payoutNote">
                  {r.win && [2, 3].includes(s.wave % 5)
                    ? '常规战 · 金币已入账　｜　' + stage(s.wave + 4 - (s.wave % 5)) + ' 精英战获胜可选散件'
                    : '金币已入账' + (s.sanity ? '　·　银钥 ' + b.silver + ' 带至下一战' : '')}
                </span>
              )}
            </div>
          )}
          <PrizeChoice />
          {canOpen && (
            <div className="cash">
              <span>秘藏 {s.vault} 层</span>
              <button className="ghost" onClick={() => act((g) => cash(g), 'coin')}>
                开启
              </button>
              <button
                className="ghost"
                disabled={!investment(s)}
                title="积攒 3 场后可加注 30%，每次最多增加 70 层"
                onClick={() => act((g) => cash(g, true), 'coin')}
              >
                {investment(s)
                  ? '加注 +' + investment(s)
                  : s.vault >= vaultLimit
                    ? '已满'
                    : '加注 ' + s.vaultAge + '/3'}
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
function EyeResult() {
  const { s, act, open, clears } = useMatch()
  const result = s.reward?.win
  return (
    <div className={'ending eyeResult ' + (result ? 'won' : 'lost')}>
      <div>
        <span className="latin">AFTER THE STORM　/　{rankName(s)}</span>
        <h2>{result ? '风眼已破' : '风眼未破'}</h2>
        <p>用时 {s.b!.turn} 回合　·　主线已通关，理智与奖励保留</p>
        <p className="clearUnlock">
          {result ? '已获得本档风眼印记　·　' : ''}已开放至难度 {difficulties[clears.highest].number}
        </p>
        <div className="actions">
          <button className="ghost" onClick={() => open('log')}>
            战报
          </button>
          <Action onClick={() => act(advance, 'deal')}>返回通关结算</Action>
        </div>
      </div>
    </div>
  )
}
export function After() {
  const { s, busy, home, act, open, clears, setAuto, training } = useMatch()
  if (training && s.b && s.phase !== 'fight' && !busy) return <DrillResult />
  if (s.phase === 'draft') return <Draft />
  if (s.phase === 'reward' && !busy) return s.eyeOrigin ? <EyeResult /> : <Reward />
  if (s.phase !== 'won' && s.phase !== 'lost') return null
  const won = s.phase === 'won'
  const challenge = canEnterEye(s)
  const top = difficulties[clears.highest]
  const allWon = clearedTotal(clears) === difficulties.length
  const topDone = passedRank(clears.highest, clears)
  const next = nextChallenge(clears)
  const eyeRank = unlockTarget(rulesFor(s).id, highSanity(s), true)
  return (
    <div className={'ending ' + (won ? 'won' : 'lost')}>
      <div>
        <span className="latin">FINALE　 /　{won ? 'VICTORY' : 'DEFEAT'}</span>
        <h2>{won ? '暴雨已歇' : '时代落幕'}</h2>
        <p>
          {rankName(s)}　 ·　 抵达 {stage(s.wave)}　 ·　 胜利 {s.wins} 次　 ·　 剩余理智 {s.sanity}
        </p>
        {won && (
          <>
            <p className="clearUnlock">
              {s.progression === 'classic'
                ? '旧版弈局已完成，新难度进度独立保留。'
                : allWon
                  ? '全部 20 档难度已通关'
                  : topDone
                    ? '已征服最高难度　·　通关 ' + clearedTotal(clears) + ' / 20 档'
                    : '已开放至难度 ' + top.number + '　·　' + top.family}
            </p>
            {s.progression === 'ladder' && (
              <div className="rankBadges">
                <span>
                  <Crown size={18} />
                  主线通关
                </span>
                {highSanity(s) && (
                  <span>
                    <Heart size={17} />
                    理智 ≥80%
                  </span>
                )}
                {!!s.flags.eye && (
                  <span>
                    <Target size={18} />
                    {s.flags.eye === 1 ? '风眼已破' : '风眼未破'}
                  </span>
                )}
              </div>
            )}
            {challenge && (
              <div className="eyeInvitation">
                <div>
                  <strong>隐藏挑战　·　风眼</strong>
                  <p>终章敌人生命 +25%，攻击 +15%，额外护盾 10%。</p>
                  <p>
                    {eyeRank > clears.highest
                      ? '击破后开放至难度 ' + difficulties[eyeRank].number + '。'
                      : '击破可获得本档风眼印记。'}
                    失败保留通关与奖励。
                  </p>
                </div>
                <button
                  className="ghost enterEye"
                  onClick={() => {
                    setAuto(false)
                    act(startEye, 'deal')
                  }}
                >
                  <Target size={20} />
                  挑战风眼
                </button>
              </div>
            )}
          </>
        )}
        <div className="actions">
          <button className="ghost" onClick={() => open('history')}>
            主线历程
          </button>
          <button className="ghost" onClick={home}>
            主菜单
          </button>
          {won && next ? (
            <>
              <button className="ghost" onClick={() => act(advance, 'merge')}>
                无尽模式
              </button>
              <Action cls="nextRank" onClick={() => open('edict', next.id)}>
                {topDone ? '补打难度' : '挑战难度'} {next.number}
              </Action>
            </>
          ) : (
            <Action onClick={() => (won ? act(advance, 'merge') : open('edict'))}>
              {won ? '无尽模式' : '重开弈局'}
            </Action>
          )}
        </div>
      </div>
    </div>
  )
}
