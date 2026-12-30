import { badge, media, hasSound } from '../data/labels'
import { useState, useEffect } from 'react'
import { skillArt, type ArtSlot } from '../data/skillArt'
import {
  ChevronRight,
  Check,
  LockKeyholeOpen,
  Clock3,
  Music2,
  ShieldHalf,
  Flame,
  Plus,
  Hourglass,
} from 'lucide-react'
import {
  Dialog,
  Action,
  Avatar,
  Stars,
  Mark,
  AffinitySeal,
  SkillAttribute,
  Item,
  Coin,
  SaleValue,
  EdictArt,
  seq,
  sortColor,
  Dial,
} from './Parts'
import { SupportPanel, ResistancePanel, SkillSummary } from './Support'
import { Accounts } from './Accounts'
import { BanPanel } from './Bans'
import { traitBanned, heroBanned } from '../engine/bans'
import { GearView } from './Gear'
import { DrillPick } from './Drill'
import { SaveDesk } from './SaveDesk'
import { DifficultyPicker, PauseMenu, edictRule, SanityInfo } from './RunRules'
import {
  highestAvailable,
  validDifficulty,
  sanityTarget,
  unlockTarget,
  passedRank,
  discoveryCost,
  shopTier,
  difficulties,
  available,
  type Difficulty,
} from '../engine/difficulty'
import { Theater } from './Theater'
import { Clapperboard } from 'lucide-react'
import { Incantation } from './Hand'
import { useMatch } from './state'
import {
  art,
  heroes,
  roster,
  rig,
  portrait,
  face,
  has,
  skillKey,
  edicts,
  front,
  frontMax,
  units,
  formatNum,
  battleUnit,
  capacity,
  type Unit,
} from '../engine/model'
import {
  getTraits,
  unequip,
  itemInfo,
  atk,
  life,
  move,
  sell,
  canField,
  attackGrowth,
  lifeGrowth,
} from '../engine/town'
import { TraitBook } from './Traits'
import { CampaignMap } from './Campaign'
import { FameBook } from './FameBook'
import { odds } from '../data/rules'
import { traitSteps } from '../data/traits'
import { spells } from '../data/spells'

import { Guide } from './Guide'

function Options() {
  const { close, cfg, prefs } = useMatch()
  return (
    <Dialog title="设置" en="Settings" close={close} cls="options">
      <div className="body">
        {!hasSound && <small>开源版使用文字铭牌，未附带美术或音频。</small>}
        {hasSound &&
          (['music', 'voice', 'sound', 'rain'] as const).map((k, i) => (
            <label key={k}>
              <span>{['背景音乐', '角色配音', '动作音效', '场景环境音'][i]}</span>
              <input
                type="range"
                aria-label={['背景音乐', '角色配音', '动作音效', '场景环境音'][i]}
                min="0"
                max="100"
                value={cfg[k]}
                onChange={(e) => prefs({ [k]: Number(e.target.value), mute: false })}
              />
              <b>{cfg[k]}</b>
            </label>
          ))}
        {(['mute', 'reduce', 'natural'] as const).map((k, i) =>
          !hasSound && k === 'mute' ? null : (
            <label key={k}>
              {['全部静音', '减少动态效果', '延长技能演出'][i]}
              <button
                className={'toggle ' + (cfg[k] ? 'on' : '')}
                onClick={() => prefs({ [k]: !cfg[k] })}
                role="switch"
                aria-checked={cfg[k]}
                aria-label={k}
              >
                <i />
              </button>
            </label>
          ),
        )}
        <small>设置与弈局进度自动保存在此设备。</small>
      </div>
    </Dialog>
  )
}
function Edict() {
  const { close, startNew, s, clears, detail, developerRanks, toggleDeveloperRanks } = useMatch()
  const [edict, set] = useState(0)
  const [difficulty, level] = useState<Difficulty>(
    validDifficulty(detail) && available(detail, clears)
      ? detail
      : s.phase === 'lost' &&
          s.progression === 'ladder' &&
          s.difficulty !== undefined &&
          available(s.difficulty, clears)
        ? s.difficulty
        : highestAvailable(clears),
  )
  const locked = !available(difficulty, clears)
  function rankHint() {
    if (developerRanks) return '已开放全部 20 档，跳级成绩单独保存。再次点击「开发者」恢复逐档解锁。'
    if (locked) return '当前开放至难度 ' + difficulties[clears.highest].number + '，通关后继续解锁。'
    if (difficulty === difficulties.length - 1) return '最高难度　·　战胜第 25 波首领即通关'
    const maxRank = unlockTarget(difficulty, true, true)
    if (maxRank <= clears.highest)
      return passedRank(difficulty, clears) ? '重玩不会改变已开放的难度。' : '通关可补领本档奖杯。'
    if (difficulty >= 13) return '通关后解锁下一档。难度 16–20 逐档开放。'
    return (
      '通关开下一档。理智达到 ' +
      sanityTarget(difficulty) +
      ' 点（80%）' +
      (difficulty >= 4 ? '、击破风眼各' : '可') +
      '多开一档，最高到 ' +
      difficulties[maxRank].number +
      ' 档。'
    )
  }
  return (
    <Dialog
      title="启程准备"
      en="First Measure"
      close={close}
      cls="edict"
      headerAction={
        <button
          type="button"
          className="developerRanks"
          aria-pressed={developerRanks}
          title={developerRanks ? '恢复逐档解锁，保留跳级挑战记录' : '立即开放全部 20 档，不补发奖杯'}
          onClick={toggleDeveloperRanks}
        >
          {developerRanks ? <Check size={18} /> : <LockKeyholeOpen size={18} />}
          开发者
          <span>{developerRanks ? '全难度已解锁' : '解锁全难度'}</span>
        </button>
      }
    >
      <div className="body">
        <DifficultyPicker value={difficulty} select={level} />
        <div className="edictHeading">
          <strong>领队律令</strong>
          <span>银钥蓄至 100 时可免费发动　·　{edictRule(difficulty)}</span>
        </div>
        <div className="laws">
          {edicts.map(([name, text], i) => {
            const Icon = [Clock3, Music2, ShieldHalf, Flame][i]
            return (
              <button
                className={i === edict ? 'active' : ''}
                key={name}
                aria-pressed={i === edict}
                onClick={() => set(i)}
              >
                <EdictArt index={i} />
                <small>0{i + 1}</small>
                <div>
                  <Dial size={145} />
                  <Icon size={24} />
                </div>
                <strong>{name}</strong>
                <p>{text}</p>
                <i>{edict === i && <Check size={18} />}</i>
              </button>
            )
          })}
        </div>
        <div className="actions">
          <span aria-live="polite">{rankHint()}</span>
          {locked && (
            <button className="ghost returnRank" onClick={() => level(highestAvailable(clears))}>
              返回可挑战档位
            </button>
          )}
          <Action disabled={locked} onClick={() => startNew(edict, difficulty)}>
            {locked ? '尚未解锁' : '确认启程'}
          </Action>
        </div>
      </div>
    </Dialog>
  )
}
function useSkillPreview() {
  const [slot, select] = useState<ArtSlot>()
  useEffect(() => {
    if (slot === undefined) return
    const dismiss = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      select(undefined)
    }
    window.addEventListener('keydown', dismiss, true)
    return () => window.removeEventListener('keydown', dismiss, true)
  }, [slot])
  return { slot, select }
}
type Preview = ReturnType<typeof useSkillPreview>
function skillTitle(id: number, slot: ArtSlot) {
  return slot === 2 ? '至终的仪式' : heroes[id].skills[slot].name
}
function thumbnail(id: number, slot: ArtSlot, preview: Preview) {
  const selected = preview.slot === slot
  return (
    <button
      className="skillThumbnail"
      type="button"
      data-skill-slot={slot}
      aria-pressed={selected}
      title={selected ? '返回角色立绘' : '查看完整卡面'}
      aria-label={(selected ? '收起' : '放大') + skillTitle(id, slot) + '卡面'}
      onClick={() => preview.select(selected ? undefined : slot)}
    >
      <img src={skillArt(id, slot)} alt="" draggable={false} />
    </button>
  )
}
function LargeSkill({ id, preview }: { id: number; preview: Preview }) {
  const slot = preview.slot!
  return (
    <button
      className="largeSkill"
      type="button"
      onClick={() => preview.select(undefined)}
      aria-label="返回角色立绘"
    >
      <span className="latin">
        {heroes[id].en}　/　0{slot + 1}
      </span>
      <img key={slot} src={skillArt(id, slot)} alt={skillTitle(id, slot)} draggable={false} />
      <strong>
        {skillTitle(id, slot)} <SkillAttribute spell={spells[id][slot]} />
      </strong>
      <span>
        返回立绘　<kbd>Esc</kbd>
      </span>
    </button>
  )
}
function HeroInfo({ id, stars, u, preview }: { id: number; stars: number; u?: Unit; preview: Preview }) {
  const { s, act, playing, open, detail } = useMatch(),
    h = heroes[id]
  return (
    <div className="dossier">
      <div className="heroName">
        <h3>{h.name}</h3>
        <Stars n={stars} />
        <Coin value={h.cost} />
      </div>
      <span className="latin">{h.en}</span>
      <div className="attribute">
        <b>
          <Mark trait={h.affinity} size={25} />
          {h.affinity} · {h.damage}
        </b>
        <span>
          <img
            width={23}
            height={23}
            src={media('affinity/stat-101.png', () => badge('生', 0, 'mark'))}
            alt="生命"
          />
          {u ? life(u) : Math.round(h.hp * lifeGrowth(stars, h.cost))}
        </span>
        <span>
          <img
            width={23}
            height={23}
            src={media('affinity/stat-102.png', () => badge('攻', 0, 'mark'))}
            alt="攻击"
          />
          {u ? atk(s, u) : Math.round(h.atk * attackGrowth(stars, h.cost))}
        </span>
      </div>
      <div className="hex">
        {(u ? getTraits(u) : h.traits).map((t) => (
          <button
            key={t}
            className={playing && traitBanned(s, t) ? 'bannedTrait' : ''}
            onClick={() => open('trait', t, u ? detail : id)}
            title={'查看「' + t + '」全部档位'}
          >
            <Mark trait={t} size={19} />
            {t}
            <ChevronRight size={14} />
          </button>
        ))}
      </div>
      {playing && heroBanned(s, id) && <p className="rankBan">全部羁绊已禁用，本局无法招募。</p>}
      <SkillSummary id={id} u={u} />
      <div className="textscroll">
        {h.skills.map((p, i) => {
          const e = spells[id][i],
            key = u && skillKey(u, i)
          return (
            <div key={p.name} className="skillRow">
              {thumbnail(id, i === 0 ? 0 : 1, preview)}
              <div>
                <b>
                  {p.name}{' '}
                  <em>
                    · {p.cost} 算力{stars === 3 && i === 0 && p.cost > 0 ? ' · 每回合首次免费' : ''}
                  </em>
                </b>
                {u && key && has(s, 2) && s.phase === 'prep' && (
                  <button
                    className="ghost seal"
                    onClick={() =>
                      act((g) => {
                        if (g.seals.includes(key)) g.seals = g.seals.filter((v) => v !== key)
                        else if (g.seals.length < 2 && !g.seals.includes(skillKey(u, 1 - i)))
                          g.seals.push(key)
                      })
                    }
                  >
                    {s.seals.includes(key) ? '已封印' : '封印'}
                  </button>
                )}
                <p>
                  {p.text}
                  {!!e.power && (
                    <span className="spellRatio">
                      ·　{Math.round(e.power * 100)}% 攻击{e.hits ? ' × ' + e.hits : ''}
                    </span>
                  )}
                </p>
              </div>
            </div>
          )
        })}
        <div className="skillRow">
          {thumbnail(id, 2, preview)}
          <div>
            <b>至终的仪式　/　超限</b>
            <p>{h.ultimate}</p>
          </div>
        </div>
        {h.cost === 5 && (
          <div>
            <b>
              专属羁绊 · {h.traits.at(-1)}
              {playing && traitBanned(s, h.traits.at(-1)!) ? '（本局禁用）' : ''}
            </b>
            <p>{traitSteps[h.traits.at(-1)!][1]}</p>
          </div>
        )}
        {h.final && (
          <div>
            <b>三星洞悉</b>
            <p>{h.final}</p>
          </div>
        )}
      </div>
    </div>
  )
}
function Atlas() {
  const { close, detail } = useMatch()
  const [id, select] = useState(Number(detail) > 0 ? Number(detail) : 3023),
    [filter, set] = useState(0),
    [alt, swap] = useState(false)
  const [show, screen] = useState(false)
  const preview = useSkillPreview()
  const stars = alt ? 3 : 1
  if (show) return <Theater id={id} stars={stars} change={select} skin={swap} back={() => screen(false)} />
  return (
    <Dialog title="神秘学家" en="Arcanists" close={close} cls="atlas">
      <div className="archive">
        <div className="directory">
          <div className="filters">
            {seq(6).map((i) => (
              <button key={i} className={filter === i ? 'selected' : ''} onClick={() => set(i)}>
                {i ? i + '费' : '全部'}
              </button>
            ))}
          </div>
          <div className="list">
            {roster
              .filter((h) => !filter || h.cost === filter)
              .map((h) => (
                <button
                  key={h.id}
                  style={{ borderColor: sortColor[h.cost] }}
                  className={id === h.id ? 'active' : ''}
                  onClick={() => {
                    select(h.id)
                    preview.select(undefined)
                    swap(false)
                  }}
                >
                  <img src={face(h.id)} alt="" />
                  <span>{h.name}</span>
                </button>
              ))}
          </div>
        </div>
        <div className="portrait">
          <Dial size={410} />
          {preview.slot === undefined && <AffinitySeal id={id} />}
          {preview.slot !== undefined ? (
            <LargeSkill id={id} preview={preview} />
          ) : (
            <>
              <img key={rig(id, stars)} src={portrait(id, stars)} alt={heroes[id].name} />
              <button className="ghost" onClick={() => swap(!alt)}>
                <Hourglass size={18} />
                {alt ? '切回初始' : art[rig(id, 3)].skin || '升星外观'}
              </button>
            </>
          )}
        </div>
        <div className="sheetHero">
          <HeroInfo key={id} id={id} stars={stars} preview={preview} />
          <button
            className="ghost trySpell"
            onClick={() => {
              preview.select(undefined)
              screen(true)
            }}
          >
            <Clapperboard size={20} />
            演出试映
          </button>
        </div>
      </div>
    </Dialog>
  )
}
function UnitView() {
  const preview = useSkillPreview()
  const [swapRow, swap] = useState<'前线' | '幕后'>()
  const { s, detail, open, act, close, training } = useMatch(),
    index = Number(detail),
    u = s.slots[index]!
  if (!u) return null
  const to = (start: number, end: number) =>
    s.slots.findIndex((v, i) => !v && i >= start && i < end && canField(s, i))
  const place = (i: number) => {
    if (i >= 0) {
      act((g) => move(g, index, i), 'deal')
      close()
    }
  }
  const can = index < 11 || units(s).length < capacity(s)
  function transfer(row: '前线' | '幕后') {
    const [a, b] = row === '前线' ? [0, 5] : [5, 11]
    const vacancy = can ? to(a, b) : -1
    if (vacancy >= 0)
      return (
        <button className="ghost" onClick={() => place(vacancy)}>
          移至{row}
        </button>
      )
    return (
      <button className="ghost" disabled={!units(s, a, b).length} onClick={() => swap(row)}>
        {row}换位
      </button>
    )
  }
  return (
    <Dialog
      title={index < 5 ? '前线主战' : index < 11 ? '幕后共鸣' : '备战席'}
      en="Profile"
      close={close}
      cls="unitPanel"
    >
      <div className="archive">
        <div className="portrait">
          <Dial size={390} />
          {preview.slot === undefined && <AffinitySeal id={u.id} />}
          {preview.slot !== undefined ? (
            <LargeSkill id={u.id} preview={preview} />
          ) : (
            <img src={portrait(u.id, u.stars)} alt={heroes[u.id].name} />
          )}
        </div>
        <HeroInfo id={u.id} u={u} stars={u.stars} preview={preview} />
        {swapRow && s.phase === 'prep' ? (
          <section className="manage exchange">
            <h3>与{swapRow}角色换位</h3>
            <p>
              {heroes[u.id].name} · 攻击 {atk(s, u)}
            </p>
            <small>
              选择交换对象，装备随角色移动。{index < 11 ? '换位后幕后技能会改变。' : '请留意上阵羁绊的变化。'}
            </small>
            {s.slots.map(
              (other, i) =>
                other &&
                (swapRow === '前线' ? i < 5 : i >= 5 && i < 11) && (
                  <button className="gearRow" key={other.uid} data-exchange={i} onClick={() => place(i)}>
                    <img src={face(other.id)} alt="" />
                    <span>
                      {heroes[other.id].name}
                      <em>
                        {other.stars} 星　·　攻击 {atk(s, other)}
                      </em>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ),
            )}
            <button className="ghost" onClick={() => swap(undefined)}>
              取消换位
            </button>
          </section>
        ) : (
          <section className="manage">
            <h3>心相装备</h3>
            {seq(3).map((i) =>
              u.equip[i] ? (
                <button
                  key={i}
                  className="gearRow"
                  data-source={s.phase === 'prep' ? 'worn:' + u.uid + ':' + i + ':' + u.equip[i] : undefined}
                  disabled={s.phase !== 'prep'}
                  onClick={() => act((g) => unequip(g, g.slots[index]!, i), 'deal')}
                >
                  <Item code={u.equip[i]} />
                  <span>
                    {itemInfo(u.equip[i])[0]}
                    <em>{s.phase === 'prep' ? '拖动转交 · 点击卸下' : '已装备'}</em>
                  </span>
                </button>
              ) : (
                <button
                  disabled={s.phase !== 'prep'}
                  key={i}
                  className="gearRow empty"
                  onClick={() => open('gear', u.uid)}
                >
                  <Plus />
                  添加装备
                </button>
              ),
            )}
            {s.phase === 'prep' && (
              <>
                <hr />
                {index >= 5 && transfer('前线')}
                {(index < 5 || index >= 11) && transfer('幕后')}
                {index < 11 && (
                  <button className="ghost" disabled={to(11, 20) < 0} onClick={() => place(to(11, 20))}>
                    撤回备战席
                  </button>
                )}
                {training ? (
                  <button className="ghost changeDrill" onClick={() => open('drillPick', index)}>
                    更换角色与星级
                  </button>
                ) : (
                  <button
                    className="ghost sellUnit"
                    title={
                      u.freeCopies
                        ? '含 ' + u.freeCopies + ' 张免费角色，出售时不计价。装备退回行囊。'
                        : undefined
                    }
                    onClick={() => {
                      act((g) => sell(g, index), 'coin')
                      close()
                    }}
                  >
                    <SaleValue unit={u} />
                  </button>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </Dialog>
  )
}
function Lineup() {
  const { s, detail, close, act, open } = useMatch(),
    position = Number(detail)
  return (
    <Dialog title={position >= 0 ? '选择角色' : '当前阵容'} en="Formation" close={close}>
      <div className="body">
        <p>
          前线 {front(s).length} / {frontMax(s)}　　上阵 {units(s).length} / {capacity(s)}　　点击角色
          {position >= 0 ? '移到所选位置' : '查看详情'}
        </p>
        <div className="wearers">
          {s.slots.map(
            (u, i) =>
              u && (
                <button
                  key={u.uid}
                  onClick={() => {
                    if (position < 0) open('unit', i)
                    else {
                      act((g) => move(g, i, position), 'deal')
                      close()
                    }
                  }}
                >
                  <Avatar u={u} />
                  <span>
                    {heroes[u.id].name}
                    <em>
                      {i < 5 ? '前线' : i < 11 ? '幕后' : '备战席'}　{u.stars} 星
                    </em>
                  </span>
                </button>
              ),
          )}
        </div>
      </div>
    </Dialog>
  )
}
function Report() {
  const { s, close, open } = useMatch(),
    b = s.b!,
    [index, set] = useState(-1)
  const damage = Object.entries(b.damage).sort((a, d) => d[1] - a[1])
  return (
    <Dialog title="战术记录" en="Combat Report" close={close} cls="report">
      <div className="body">
        <section>
          <h3>伤害统计</h3>
          <div className="reportLinks">
            <button onClick={() => open('support')}>幕后贡献</button>
            <button onClick={() => open('resist')}>死抗 {b.deaths} 次</button>
          </div>
          {damage.map(([key, n]) => {
            const u = battleUnit(s, +key)
            if (!u) return null
            return (
              <article className="damageRow" key={key}>
                <img className="reportFace" src={face(u.id)} alt="" />
                <div>
                  <span>
                    {heroes[u.id].name}
                    <strong>{formatNum(n)}</strong>
                  </span>
                  <div className="progress">
                    <i style={{ width: (100 * n) / Math.max(1, damage[0][1]) + '%' }} />
                  </div>
                </div>
              </article>
            )
          })}
          {!damage.length && <p>尚未造成伤害。</p>}
        </section>
        <section>
          <h3>
            行动明细 <em>选择记录查看计算过程</em>
          </h3>
          {b.stats.foeAttacks !== undefined && b.stats.foeGuards !== undefined && (
            <div className="foeSummary">
              {b.enemies.map((e, i) => (
                <img key={i} className="reportFace" src={face(e.id)} alt="" title={e.name} />
              ))}
              敌方行动　攻击 {b.stats.foeAttacks} 次　·　防御 {b.stats.foeGuards} 次
            </div>
          )}
          <div className="reportLog">
            {b.log.map((l, i) => (
              <button key={i} onClick={() => set(i === index ? -1 : i)}>
                <small>回合 {l.turn || 1}</small>
                <span>
                  {l.text}
                  {index === i && l.detail && <em>{l.detail}</em>}
                </span>
                {l.detail && <ChevronRight size={17} />}
              </button>
            ))}
          </div>
        </section>
      </div>
    </Dialog>
  )
}

export function Panels() {
  const { panel: p, s, close, home, open, savedToDisk } = useMatch()
  if (p === 'support') return <SupportPanel />
  if (p === 'resist') return <ResistancePanel />
  if (p === 'bans') return <BanPanel />
  if (p === 'drillPick') return <DrillPick />
  if (p === 'sanity') return <SanityInfo />
  if (p === 'pause') return <PauseMenu />
  if (p === 'files' || p === 'loadConfirm' || p === 'saveConfirm') return <SaveDesk />
  if (p === 'settings') return <Options />
  if (p === 'guide') return <Guide />
  if (p === 'atlas') return <Atlas />
  if (p === 'edict') return <Edict />
  if (p === 'unit') return <UnitView />
  if (p === 'lineup') return <Lineup />
  if (p === 'gear') return <GearView />
  if (p === 'log') return <Report />
  if (p === 'accounts') return <Accounts />
  if (p === 'exit' || p === 'restart') {
    const exit = p === 'exit'
    return (
      <Dialog title={exit ? '返回主菜单' : '开启新弈局'} en="Storm Gambit Open" close={close} cls="confirm">
        <div className="body">
          <p>
            {exit
              ? savedToDisk
                ? '本局进度已自动保存。下次可以从当前操作继续。'
                : '进度暂时保存在内存中。关闭游戏后，最近的操作可能丢失。'
              : '确认启程后，当前弈局进度将被新弈局替换。'}
          </p>
          <div className="actions">
            <button className="ghost" onClick={close}>
              取消
            </button>
            <Action onClick={exit ? home : () => open('edict')}>{exit ? '返回主菜单' : '开启新弈局'}</Action>
          </div>
        </div>
      </Dialog>
    )
  }
  if (p === 'deck' && s.b) {
    const b = s.b
    return (
      <Dialog title="牌库" en="Draw & Discard" close={close} cls="pilesView">
        <div className="body">
          <p className="pileSummary">
            手牌 {b.hand.length}　·　抽牌堆 {b.deck.length}　·　弃牌堆 {b.discard.length}
            　　每名前线两种神秘术各 4 张，合成牌弃置时拆回原牌。
          </p>
          {[b.deck, b.discard].map((list, i) => (
            <section key={i}>
              <h3>
                {i ? '弃牌堆' : '抽牌堆'} · {list.length}
              </h3>
              <div>
                {list.map((c, j) => (
                  <Incantation card={c} i={j} quiet key={c.cid} />
                ))}
                {!list.length && <p>暂无卡牌</p>}
              </div>
            </section>
          ))}
        </div>
      </Dialog>
    )
  }
  if (p === 'enemies' || p === 'history') return <CampaignMap />
  if (p === 'buffs') return <FameBook />
  if (p === 'odds')
    return (
      <Dialog title="商店概率" en="Recruitment" close={close}>
        <div className="body notebook">
          <p>
            等级 {s.level}　·　商店 {shopTier(s.level)} 阶　·　碰牌免费选一名 {discoveryCost(s.level)} 费角色
          </p>
          <p>
            第 2–12
            波自然刷新时，若有两张同名的一、二费角色，商店会优先在同费栏位补出一张。每次最多补一对，手动刷新和锁店保留不触发。
          </p>
          <table>
            <thead>
              <tr>
                <th>等级</th>
                <th>商店阶位</th>
                <th>碰牌奖励</th>
                {seq(5).map((i) => (
                  <th key={i} style={{ color: sortColor[i + 1] }}>
                    {i + 1} 费
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {odds.slice(0, has(s, 23) ? 9 : 8).map((row, i) => (
                <tr key={i} className={i + 3 === s.level ? 'active' : ''}>
                  <td>{i + 3}</td>
                  <td>{shopTier(i + 3)} 阶</td>
                  <td>{discoveryCost(i + 3)} 费</td>
                  {row.map((n, j) => (
                    <td key={j}>{n}%</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Dialog>
    )
  if (p === 'trait') return <TraitBook />
  return null
}
