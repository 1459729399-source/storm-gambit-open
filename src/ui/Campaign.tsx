import { useState } from 'react'
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Coins,
  Crown,
  Flag,
  Landmark,
  Map as RouteMap,
  PackageOpen,
  ScrollText,
  ShieldCheck,
  Skull,
  Swords,
  Ticket,
  Medal,
  X,
} from 'lucide-react'
import {
  bossAt,
  chapterScene,
  chapters,
  draftWaves,
  phaseNames,
  pickPrize,
  routeHint,
  tactic,
} from '../engine/campaign'
import { bossGate, rulesFor, rankName } from '../engine/difficulty'
import {
  encounter,
  intent,
  openingIntent,
  hasReserve,
  openingGuard,
  guardThreshold,
  attrition,
} from '../engine/encounter'
import { battleUnit, face, formatNum, heroes, stage, stages, waveType, type Prize } from '../engine/model'
import { itemInfo } from '../engine/town'
import { Dialog, Item, Mark, RewardIcon, seq } from './Parts'
import { useMatch } from './state'

function prizeLabel(prize: Prize) {
  if ('gold' in prize) return prize.gold + ' 金币'
  if ('rolls' in prize) return '刷新 ' + prize.rolls + ' 次'
  return itemInfo(prize.item)[0]
}
export function PrizeChoice() {
  const { s, act } = useMatch()
  const r = s.reward!
  if (!r.choices || r.claimed) return null
  const selected = r.selection ?? 0
  const choice = r.choices[selected]
  const info =
    'gold' in choice
      ? '加入下一次备战的可用金币。'
      : 'rolls' in choice
        ? '免费刷新商店，未用完的次数会保留。'
        : itemInfo(choice.item)[1]
  return (
    <section className="prizes" aria-label="选择战利品">
      <div>
        <b>{s.wave % 5 === 1 ? '沿途补给' : s.wave % 5 === 4 ? '精英战利品' : '首领奖赏'}</b>
        <span>任选一份，继续时领取</span>
      </div>
      <div className="prizeTray">
        {r.choices.map((offer, i) => (
          <button key={i} aria-pressed={i === selected} onClick={() => act((g) => pickPrize(g, i), 'tick')}>
            {'item' in offer ? <Item code={offer.item} /> : <RewardIcon ticket={'rolls' in offer} />}
            <span>{prizeLabel(offer)}</span>
            {i === selected && <Check size={15} />}
          </button>
        ))}
      </div>
      <small>{info}</small>
    </section>
  )
}

export function CampaignBadge() {
  const { s, open } = useMatch()
  const { title } = chapterScene(s.wave)
  return (
    <button className="campaignBadge" onClick={() => open('history')} aria-label="主线地图">
      <RouteMap size={18} />
      <span>
        {s.wave <= 25 ? '主线' : '无尽'}　{title}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}

export function RoundHeader() {
  const { s, open } = useMatch()
  const b = s.b!
  const limit = rulesFor(s).turns
  const boost = attrition(b.turn)
  const next = b.waiting?.length && b.turn < limit ? battleUnit(s, b.waiting[0]) : undefined
  const marker = (
    <>
      {boost > 0 && (
        <em className="attrition" title="第 7 回合起，我方每回合增伤 20 个百分点，最高 100%。">
          增伤 +{boost}%
        </em>
      )}
      {next && (
        <em
          className="nextArrival"
          title={'后续登场顺序　' + b.waiting!.map((uid) => heroes[battleUnit(s, uid)!.id].name).join(' → ')}
        >
          <img src={face(next.id)} alt="" />
          下回合 · {heroes[next.id].name}（待登场 {b.waiting!.length}）
        </em>
      )}
    </>
  )
  const tip = tactic(s.wave, b)
  const boss = bossAt(s.wave)
  return tip && boss ? (
    <button
      onClick={() => open('enemies')}
      className={'bossPlan' + (tip.countered ? ' met' : '')}
      aria-label="查看首领机制"
    >
      <span>
        <Crown size={18} />
        {s.eyeOrigin ? '风眼之主' : boss.rule}
        <i>{phaseNames[b.enemies[0].phase]}</i>
        <span className={b.turn + 2 >= limit ? 'lastTurns' : ''}>
          回合 {b.turn} / {limit}
        </span>
        {marker}
      </span>
      <strong>
        {tip.countered && <ShieldCheck size={17} />} {tip.text}
      </strong>
    </button>
  ) : (
    <div className="roundNo">
      回合 <b className={b.turn + 2 >= limit ? 'lastTurns' : ''}>{b.turn}</b> / {limit} {marker}
    </div>
  )
}

const roman = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ']
const symbols = [PackageOpen, Swords, Swords, Medal, Skull]
const resultWord = (wave: number, won: boolean) => (won ? '已获胜' : wave === 25 ? '挑战失利' : '已战败')

export function CampaignMap() {
  const { s, close, open, detail, playing, training } = useMatch()
  const [wave, go] = useState(typeof detail === 'number' && detail > 0 ? detail : s.wave)
  const rules = rulesFor(s)
  const [log, view] = useState(detail === 'ledger')
  const endless = wave > 25
  const cycle = Math.floor((wave - 1) / 25)
  const upper = s.wave > 25 ? 5 * Math.ceil(s.wave / 5) : 25
  const page = cycle * 25
  const { title, story, chapter } = chapterScene(wave)
  const boss = bossAt(wave)
  const live = s.phase === 'fight' && s.wave === wave && s.b
  const guard = openingGuard(wave, live ? live.turn : 1)
  const party = live ? live.enemies : encounter(wave, s.difficulty ?? 0, s.progression === 'classic')
  const records = s.history.filter((r) => r.stage === stage(wave)),
    latest = records.at(-1)
  const current = s.wave === wave
  const retry =
    current &&
    bossGate(wave, s.difficulty) &&
    !latest?.win &&
    !!records.length &&
    s.sanity > 0 &&
    s.phase !== 'reward'
  const status = retry
    ? '再次挑战'
    : latest
      ? resultWord(wave, latest.win)
      : current
        ? '当前波次'
        : '尚未抵达'
  const nav = (to: number) => {
    go(to)
    view(false)
  }
  const won = new Set(s.history.filter((x) => x.win).map((x) => x.stage))
  return (
    <Dialog
      title="主线历程"
      en="Chronicle"
      cls="campaignMap"
      close={close}
      headerAction={
        playing &&
        !training && (
          <button className="ghost moneyHistory" onClick={() => open('accounts', -1, log ? 'ledger' : wave)}>
            <Coins size={18} />
            金币收支
          </button>
        )
      }
    >
      <div className="routeBook">
        <aside>
          <div className="routeTools">
            <span>{endless ? '无尽 · ' + (cycle + 1) : rankName(s) + ' · 主线'}</span>
            <button onClick={() => nav(s.wave)}>
              <Flag size={15} />
              当前 {stage(s.wave)}
            </button>
          </div>
          <div className="routes">
            {chapters.map((c, j) => {
              const start = page + j * 5 + 1
              const n = seq(5).filter((i) => won.has(stage(start + i))).length
              return (
                <section key={c.name} className={wave >= start && wave < start + 5 ? 'visiting' : ''}>
                  <div>
                    <em>{roman[j]}</em>
                    <b>{stages[j]}</b>
                    <small>{n} / 5</small>
                  </div>
                  <div className="routeStops">
                    {seq(5).map((i) => {
                      const w = start + i,
                        label = stage(w),
                        done = s.history.some((a) => a.stage === label)
                      const Icon = symbols[i]
                      return (
                        <button
                          key={w}
                          data-wave={w}
                          className={
                            w === s.wave ? 'here' : won.has(label) ? 'cleared' : done ? 'fallen' : ''
                          }
                          aria-pressed={w === wave}
                          aria-label={label + ' ' + chapterScene(w).title}
                          disabled={w > upper}
                          onClick={() => nav(w)}
                        >
                          <i>
                            <Icon size={20} />
                          </i>
                          <span>{label}</span>
                          {draftWaves.includes(w) && <Ticket className="smallTicket" size={13} />}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
          <div className="routeFoot">
            {s.wave > 25 && (
              <>
                <button disabled={!cycle} onClick={() => nav(page)} aria-label="上一组时代">
                  <ChevronLeft size={19} />
                </button>
                <button disabled={page + 26 > upper} onClick={() => nav(page + 26)} aria-label="下一组时代">
                  <ChevronRight size={19} />
                </button>
              </>
            )}
            <button onClick={() => view(!log)} aria-pressed={log}>
              <ScrollText size={17} />
              {log ? '返回地图' : '历次战果'}
            </button>
            <small>
              {s.wins} 胜　{s.history.length - s.wins} 负
            </small>
          </div>
        </aside>
        {log ? (
          <section className="routeLedger">
            <header>
              <h3>本局战果</h3>
              <span>
                剩余理智 {s.sanity}　·　{s.streak < 0 ? '连败' : '连胜'} {Math.abs(s.streak)}
              </span>
            </header>
            {!s.history.length && <p>完成首战后，可以在这里回看逐波阵容表现和战利品。</p>}
            <div>
              {s.history
                .slice()
                .reverse()
                .map((r, i) => {
                  const [a, b] = r.stage.split('-').map(Number)
                  const number = (a - 1) * 5 + b
                  return (
                    <button key={i} onClick={() => nav(number)}>
                      {r.win ? <Check size={18} /> : <X size={18} />}
                      <span>{r.stage}</span>
                      <strong>{chapterScene(number).title}</strong>
                      <span>{r.turn} 回合</span>
                      <span>伤害 {formatNum(r.total)}</span>
                      <small>
                        {r.captain && (
                          <>
                            <img className="recordFace" src={face(r.captain)} alt="" />
                            {heroes[r.captain].name}
                          </>
                        )}
                      </small>
                      <ChevronRight size={17} />
                    </button>
                  )
                })}
            </div>
          </section>
        ) : (
          <section className="routeDetail">
            <div
              className="routePhoto"
              style={{
                backgroundImage: 'linear-gradient(135deg,#365550,#091310 85%)',
              }}
            >
              <div>
                <span>
                  第 {stage(wave)} 波　·　{waveType(wave)}战　/　{chapter.name}
                </span>
                <b>{status}</b>
              </div>
              <h2>{title}</h2>
              <p>{story}</p>
            </div>
            <div className="routeInfo">
              <div className="routeInfoTitle">
                <b>
                  <Swords size={19} />
                  {live ? '战场情报' : '开战前瞻'}
                </b>
                <span>
                  {guard
                    ? (wave > 25
                        ? '首回合全程减伤 '
                        : '首回合低于 ' + guardThreshold(wave) * 100 + '% 生命部分减伤 ') +
                      Math.round(guard * 100) +
                      '%'
                    : live
                      ? '本回合意图'
                      : '首回合基础意图'}
                  　·　{rules.turns} 回合上限
                </span>
              </div>
              <div className="routeEnemies">
                {party.map((e, i) => {
                  const move = live ? intent(s, e) : openingIntent(wave, party, e)
                  return (
                    <div key={i}>
                      <img src={face(e.id)} alt="" />
                      <strong>
                        {boss && i === 0 && <Crown size={16} />} {e.name}
                      </strong>
                      <span>
                        <Mark trait={e.affinity} size={16} />
                        {e.affinity}
                      </span>
                      <span className="enemyHealth">
                        生命 {formatNum(e.hp)}
                        {e.shield > 0 && <small>护盾 {formatNum(e.shield)}</small>}
                      </span>
                      <span>
                        攻 {e.atk}　防 {e.def}
                      </span>
                      <b>{e.hp ? move.label + ' ' + move.text : '已击溃'}</b>
                    </div>
                  )
                })}
              </div>
              <div className="routeNote">
                <b>
                  <Landmark size={18} />
                  {boss ? boss.rule : draftWaves.includes(wave) ? '名人卡选秀' : '行动提示'}
                </b>
                <p>
                  {live && boss && party[0].cycle === undefined
                    ? '这场战斗沿用旧版规则。下次开战后使用新的首领机制。'
                    : s.progression === 'ladder' && wave === 4 && rules.advancedDraft
                      ? '首次重随必出一张彩阶名人卡。其余位置可各重随一次。'
                      : hasReserve(wave, rules.id, s.progression === 'classic')
                        ? '本场有一名额外援敌，优先处理低生命目标可减少敌方行动。'
                        : routeHint(wave)}
                </p>
              </div>
              <div className="routeOutcome">
                {latest ? (
                  <>
                    <b>
                      {records.length > 1 ? '最近一次 · ' : ''}
                      {latest.win ? '胜利' : '战败'}
                    </b>
                    <span>
                      {latest.turn} 回合　伤害 {formatNum(latest.total)}
                    </span>
                    {latest.captain && <span>主力 {heroes[latest.captain].name}</span>}
                    {latest.prize && <span>{prizeLabel(latest.prize)}</span>}
                  </>
                ) : (
                  <>
                    <b>{boss ? '首领奖励' : '本波奖励'}</b>
                    <span>
                      {wave % 5 === 1
                        ? '补给三选一'
                        : wave % 5 === 4
                          ? '散件三选一'
                          : boss
                            ? '散件、额外奖赏三选一' +
                              (rules.recovery ? '、恢复 ' + rules.recovery + ' 理智' : '')
                            : '胜利金币 +1'}
                    </span>
                    {draftWaves.includes(wave) && <span>档案 三选一</span>}
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </Dialog>
  )
}
