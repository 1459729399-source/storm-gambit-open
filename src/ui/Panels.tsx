import { hasSound } from '../data/labels'
import { badge } from '../data/labels'
import { useState, useEffect } from 'react'
import { skillArt, type ArtSlot } from '../data/skillArt'
import {
  ChevronRight,
  Check,
  Heart,
  Swords,
  KeyRound,
  Clock3,
  Music2,
  ShieldHalf,
  Flame,
  Plus,
  Hourglass,
} from 'lucide-react'
import { Dialog, Action, Avatar, Stars, Mark, Item, Coin, seq, sortColor, Dial } from './Parts'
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
import { Incantation } from './Fight'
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
  equip,
  combine,
  fusion,
  synergy,
  parts,
  itemInfo,
  atk,
  life,
  move,
  sale,
  sell,
  canField,
} from '../engine/town'
import { CampaignMap } from './Campaign'
import { augments, odds, traits, gear } from '../data/rules'
import { spells } from '../data/spells'

const guides = [
  [
    '如何开始',
    '每局共有五个时代、25 波战斗。开局已有 3 名神秘学家，点击「开始战斗」即可交锋。点击「主线地图」或按 M 查看每波敌人和奖励。补给、精英与首领战胜利后可选择一份战利品。战败会损失理智，归零时本局结束。通关后可挑战无尽模式。',
    '点击右上角理智可查看战败损失。按 Esc 可暂停、手动保存或载入进度，三个手动档位与自动进度分开保留。',
  ],
  [
    '难度与风眼',
    '共 20 档，首次从第 1 档开始。通关开放下一档。通关时理智达到上限的 80%，或打赢风眼，各多开一档，最多跳到第 15 档。第 16 至 20 档逐档开放。跳过的难度可回头补打，奖杯只记录实际通关。',
    '第 5 档起，首次选秀的第一次重随必出彩阶名人卡。通关后可挑战一次风眼，失败不扣理智，主线战利品照常保留。第 9 档起，前四章的精英各多一名援敌。第 11 档起，所有章节首领都必须击败。',
  ],
  [
    '招募与成长',
    '三个同名同星角色碰成高一星，每次碰牌可从高于商店一阶的三名角色中免费选一名，最高五费。可连续触发，原商店保留。数字键 1–3 选奖励，右键查看详情。按 D 刷新，F 升级，L 锁店。锁定后的剩余商品保留至下次备战。',
    '每 10 枚金币在结算时产生 1 枚利息，基础上限由难度决定。连胜或连败均有额外奖励。点击商店等级查看碰牌奖励和招募概率。',
  ],
  [
    '前线与幕后',
    '拖动角色到空位即可上阵，拖到其他角色身上可交换。也可以点击空位选择角色。每名前线贡献 2 张牌和全部生命，幕后不入牌库，贡献 50% 生命和被动技能。',
    '上阵人数由等级决定。前线最多 4 名，幕后最多 6 名。同名角色只计一次羁绊。拖到商店可出售。',
  ],
  [
    '心相与羁绊',
    '点击心相行囊，选择一件装备再指定角色。也可以在备战画面将装备拖到角色身上。选中两件散件可预览合成。每人最多携带三件。',
    '角色详情里可以免费卸下装备。相同羁绊达到门槛时自动激活，至多显示两个核心界域。',
  ],
  [
    '出牌与合卡',
    '点击敌人锁定目标，点牌施放。拖牌瞄准可预览伤害、护盾与算力，按 Esc 取消。每回合通常有 3 点算力。数字键 1 至 8 对应手牌，空格结束回合并重抽 5 张。',
    '拖牌排序消耗 1 算力。同角色同名同阶的相邻牌自动合并，最高三阶。合卡奖励 20% 激情和 15 银钥。',
  ],
  [
    '逆转战局',
    '金条满 100% 后，点击角色身下的仪式按钮。单体仪式要再点一个敌人，按 Esc 或右键取消。二星起可继续积累紫色超限条，两条全满后释放超限。银钥满且冷却结束后，可点击左下角发动律令。',
    '先看敌人意图，再考虑防守。点击战报查看伤害构成。按 A 可切换自动托管，右上角调节速度。每战回合上限由开局难度决定。按 Esc 可暂停或返回上一级。',
  ],
]
function Guide() {
  const { close } = useMatch(),
    [i, set] = useState(0)
  return (
    <Dialog title="玩法指南" en="Field Guide" close={close} cls="guide">
      <div className="split">
        <div className="tabs">
          {guides.map(([name], n) => (
            <button key={n} className={n === i ? 'selected' : ''} onClick={() => set(n)}>
              0{n + 1}　{name}
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        <article>
          <span className="latin">CHAPTER 0{i + 1}</span>
          <h3>{guides[i][0]}</h3>
          <p>{guides[i][1]}</p>
          <p>{guides[i][2]}</p>
          <button className="ghost" onClick={() => (i === guides.length - 1 ? close() : set(i + 1))}>
            {i === guides.length - 1 ? '合上指南' : '下一页'}
            <ChevronRight size={16} />
          </button>
        </article>
      </div>
    </Dialog>
  )
}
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
  const { close, startNew, s, clears, detail } = useMatch()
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
  const maxRank = unlockTarget(difficulty, true, true)
  return (
    <Dialog title="启程准备" en="First Measure" close={close} cls="edict">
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
              <button className={i === edict ? 'active' : ''} key={name} onClick={() => set(i)}>
                <small>0{i + 1}</small>
                <div>
                  <Dial size={145} />
                  <Icon size={46} />
                </div>
                <strong>{name}</strong>
                <p>{text}</p>
                <i>{edict === i && <Check size={18} />}</i>
              </button>
            )
          })}
        </div>
        <div className="actions">
          <span>
            {locked
              ? '当前开放至难度 ' + difficulties[clears.highest].number + '，通关后继续解锁。'
              : difficulty === 19
                ? '最高难度　·　战胜第 25 波首领即通关'
                : maxRank <= clears.highest
                  ? passedRank(difficulty, clears)
                    ? '重玩不会改变已开放的难度。'
                    : '通关可补领本档奖杯。'
                  : difficulty >= 13
                    ? '通关后解锁下一档。难度 16–20 逐档开放。'
                    : '通关开下一档。理智达到 ' +
                      sanityTarget(difficulty) +
                      ' 点（80%）' +
                      (difficulty >= 4 ? '、击破风眼各' : '可') +
                      '多开一档，最高到 ' +
                      difficulties[maxRank].number +
                      ' 档。'}
          </span>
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
      <strong>{skillTitle(id, slot)}</strong>
      <span>
        返回立绘　<kbd>Esc</kbd>
      </span>
    </button>
  )
}
function HeroInfo({ id, stars, u, preview }: { id: number; stars: number; u?: Unit; preview: Preview }) {
  const { s, act } = useMatch(),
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
          <Mark trait={h.affinity} />
          {h.affinity} · {h.damage}
        </b>
        <span>
          <Heart size={19} />
          {u ? life(u) : Math.round(h.hp * (stars === 3 ? (h.cost === 5 ? 6 : 3.2) : 1))}
        </span>
        <span>
          <Swords size={19} />
          {u ? atk(s, u) : Math.round(h.atk * (stars === 3 ? (h.cost === 5 ? 5.5 : 2.85) : 1))}
        </span>
      </div>
      <div className="hex">
        {(u ? getTraits(u) : h.traits).map((t) => (
          <span key={t} title={traits[t][1]}>
            <Mark trait={t} size={19} />
            {t}
          </span>
        ))}
      </div>
      <div className="textscroll">
        {h.skills.map((p, i) => {
          const e = spells[id][i],
            key = u && skillKey(u, i)
          return (
            <div key={p.name} className="skillRow">
              {thumbnail(id, i === 0 ? 0 : 1, preview)}
              <div>
                <b>
                  {p.name} <em>· {stars === 3 && i === 0 ? 0 : p.cost} 算力</em>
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
                  {e.power
                    ? '　·　' + Math.round(e.power * 100) + '% 攻击' + (e.hits ? ' × ' + e.hits : '')
                    : ''}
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
        <div>
          <b>幕后共鸣</b>
          <p>{h.cost === 5 ? traits[h.traits.at(-1)!][1] : h.support}</p>
        </div>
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
  const { s, detail, open, act, close } = useMatch(),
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
          {preview.slot !== undefined ? (
            <LargeSkill id={u.id} preview={preview} />
          ) : (
            <img src={portrait(u.id, u.stars)} alt={heroes[u.id].name} />
          )}
        </div>
        <HeroInfo id={u.id} u={u} stars={u.stars} preview={preview} />
        <section className="manage">
          <h3>心相装备</h3>
          {seq(3).map((i) =>
            u.equip[i] ? (
              <button
                key={i}
                className="gearRow"
                disabled={s.phase !== 'prep'}
                onClick={() => act((g) => unequip(g, g.slots[index]!, i), 'deal')}
              >
                <Item code={u.equip[i]} />
                <span>
                  {itemInfo(u.equip[i])[0]}
                  <em>{s.phase === 'prep' ? '点击卸下' : '已装备'}</em>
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
              {index >= 5 && (
                <button className="ghost" disabled={!can || to(0, 5) < 0} onClick={() => place(to(0, 5))}>
                  移至前线
                </button>
              )}
              {(index < 5 || index >= 11) && (
                <button className="ghost" disabled={!can || to(5, 11) < 0} onClick={() => place(to(5, 11))}>
                  移至幕后
                </button>
              )}
              {index < 11 && (
                <button className="ghost" disabled={to(11, 20) < 0} onClick={() => place(to(11, 20))}>
                  撤回备战席
                </button>
              )}
              <button
                className="ghost sellUnit"
                onClick={() => {
                  act((g) => sell(g, index), 'coin')
                  close()
                }}
              >
                出售 <Coin value={sale(u)} />
              </button>
            </>
          )}
        </section>
      </div>
    </Dialog>
  )
}
function GearView() {
  const { s, act, detail, close } = useMatch()
  const [a, select] = useState(0),
    [b, add] = useState(-1),
    [tab, show] = useState(false)
  const g = s.bag[a],
    pair = b >= 0 && g && parts.includes(g) && parts.includes(s.bag[b]) ? fusion(g, s.bag[b]) : null
  const item = pair || g
  return (
    <Dialog title="心相行囊" en="Inventory" close={close} cls="bagPanel">
      <div className="body">
        <div className="filters">
          <button className={!tab ? 'selected' : ''} onClick={() => show(false)}>
            随身物品　{s.bag.length}
          </button>
          <button className={tab ? 'selected' : ''} onClick={() => show(true)}>
            合成图谱
          </button>
        </div>
        {tab ? (
          <div className="recipe">
            {parts.map((p, i) => (
              <div key={p}>
                {parts.slice(i).map((q) => (
                  <button
                    key={q}
                    title={gear[p + q].join(' · ')}
                    onClick={() => {
                      const x = s.bag.indexOf(p),
                        y = s.bag.findIndex((v, j) => j !== x && v === q)
                      if (x >= 0 && y >= 0) {
                        select(x)
                        add(y)
                        show(false)
                      }
                    }}
                  >
                    <Item code={p} />
                    <em>+</em>
                    <Item code={q} />
                    <ChevronRight size={15} />
                    <Item code={p + q} />
                    <span>{gear[p + q][0]}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="inventory">
            <section>
              <p>选一件装备指定角色，或选择两件散件合成。</p>
              <div className="bagItems">
                {s.bag.map((x, i) => (
                  <button
                    className={i === a || i === b ? 'selected' : ''}
                    key={i}
                    onClick={() => {
                      if (a === i || i === b) {
                        add(-1)
                        return
                      }
                      if (parts.includes(g) && parts.includes(x) && b === -1) add(i)
                      else {
                        select(i)
                        add(-1)
                      }
                    }}
                  >
                    <Item code={x} />
                  </button>
                ))}
                {!s.bag.length && <span>行囊为空。补给战、精英战和首领战可掉落散件。</span>}
              </div>
              {item && (
                <article>
                  <Item code={item} />
                  <div>
                    <b>{itemInfo(item)[0]}</b>
                    <p>{itemInfo(item)[1]}</p>
                  </div>
                </article>
              )}
              {pair && (
                <Action
                  onClick={() => {
                    act((x) => combine(x, a, b), 'merge')
                    select(0)
                    add(-1)
                  }}
                >
                  确认合成
                </Action>
              )}
            </section>
            <section>
              <h3>选择佩戴者</h3>
              <div className="wearers">
                {s.slots.map(
                  (u, i) =>
                    u && (
                      <button
                        key={u.uid}
                        className={Number(detail) === u.uid ? 'active' : ''}
                        disabled={!g || !!pair}
                        onClick={() => {
                          act((x) => equip(x, a, u.uid), 'deal')
                          select(0)
                          add(-1)
                        }}
                      >
                        <Avatar u={u} />
                        <span>
                          {heroes[u.id].name}
                          <em>
                            {i < 5 ? '前线' : i < 11 ? '幕后' : '备战席'}　 {u.equip.length}/3
                          </em>
                        </span>
                      </button>
                    ),
                )}
              </div>
            </section>
          </div>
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
  const { s, close } = useMatch(),
    b = s.b!,
    [index, set] = useState(-1)
  const damage = Object.entries(b.damage).sort((a, d) => d[1] - a[1])
  return (
    <Dialog title="战术记录" en="Combat Report" close={close} cls="report">
      <div className="body">
        <section>
          <h3>伤害统计</h3>
          {damage.map(([key, n]) => {
            const u = battleUnit(s, +key)
            if (!u) return null
            return (
              <article key={key}>
                <span>
                  {heroes[u.id].name}
                  <strong>{formatNum(n)}</strong>
                </span>
                <div className="progress">
                  <i style={{ width: (100 * n) / Math.max(1, damage[0][1]) + '%' }} />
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
          <div>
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
  const { panel: p, detail, s, close, home, open, savedToDisk } = useMatch()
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
  if (p === 'buffs')
    return (
      <Dialog title="领队手册" en="档案" close={close}>
        <div className="body notebook">
          <h3>
            <KeyRound />
            {edicts[s.edict][0]}
          </h3>
          <p>
            {edicts[s.edict][1]}　{edictRule(s.difficulty)}。
          </p>
          <hr />
          <h3>名人卡　·　{s.buffs.length} / 3</h3>
          {!s.buffs.length && <p>在 1-4、3-2、4-2 开战前各有一次三选一的机会。</p>}
          {s.buffs.map((a) => (
            <article key={a}>
              <img src={badge('档案', Number(a))} />
              <div>
                <strong>{augments[a][0]}</strong>
                <p>{augments[a][1]}</p>
              </div>
            </article>
          ))}
        </div>
      </Dialog>
    )
  if (p === 'odds')
    return (
      <Dialog title="商店概率" en="Recruitment" close={close}>
        <div className="body notebook">
          <p>
            等级 {s.level}　·　商店 {shopTier(s.level)} 阶　·　碰牌免费选一名 {discoveryCost(s.level)} 费角色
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
  if (p === 'trait') {
    const t = String(detail),
      n = synergy(s)[t] || 0
    return (
      <Dialog title={t + '　·　' + n + ' 人'} en="Resonance" close={close}>
        <div className="body notebook">
          <div className="hex">
            {traits[t][0].map((v) => (
              <span key={v} className={n >= v ? 'on' : ''}>
                {v} 人{n >= v ? ' · 激活' : ''}
              </span>
            ))}
          </div>
          <p>{traits[t][1]}</p>
          <hr />
          <h3>关联神秘学家</h3>
          <div className="members">
            {roster
              .filter((h) => h.traits.includes(t))
              .map((h) => (
                <button
                  key={h.id}
                  onClick={() => open('atlas', h.id)}
                  className={units(s).some((u) => u.id === h.id) ? 'active' : ''}
                >
                  <img src={face(h.id)} />
                  {h.name}
                </button>
              ))}
          </div>
        </div>
      </Dialog>
    )
  }
  return null
}
