import { hasSound } from '../data/labels'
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
  seq,
  sortColor,
  Dial,
} from './Parts'
import { SupportPanel, ResistancePanel, SkillSummary } from './Support'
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
import { getTraits, unequip, synergy, itemInfo, atk, life, move, sale, sell, canField } from '../engine/town'
import { CampaignMap } from './Campaign'
import { augments, odds, traits } from '../data/rules'
import { spells } from '../data/spells'

const guides = [
  [
    '如何开始',
    '每局共有五个时代、25 波战斗。开局随机获得 3 名一费角色，拖动上阵或点击「一键上阵」。按 M 查看每波敌人和奖励。战败会损失理智，归零时本局结束。通关后可挑战无尽模式。',
    '每章第 2、3 波常规战胜利加 1 金币。第 1、4、5 波获胜都有三选一，首领还会给一件散件。点击理智可查看战败损失。按 Esc 暂停、保存或读档。',
  ],
  [
    '难度与风眼',
    '共 20 档，首次从第 1 档开始。通关开放下一档。通关时理智达到上限的 80%，或打赢风眼，各多开一档，最多跳到第 15 档。第 16 至 20 档逐档开放。跳过的难度可回头补打，奖杯只记录实际通关。',
    '第 5 档起，首次选秀的第一次重随必出彩阶名人卡。通关后可挑战一次风眼，失败不扣理智，主线战利品照常保留。第 9 档起，前四章的精英各多一名援敌。第 11 档起，所有章节首领都必须击败。',
  ],
  [
    '禁位与选秀',
    '第 6、11、16、20 档起，开局分别随机禁用 1、2、3、4 条羁绊，读档沿用。点击左上角禁用标记，可查看名单。角色只要还保留一条羁绊，就能正常招募。被禁用的羁绊不生效，对应纹章无法合成。',
    '进入 1-4、3-2、4-2 的备战阶段时，先从三张名人卡里选一张。每个位置可重随一次，选定后能立即按效果调整阵容。',
  ],
  [
    '招募与成长',
    '三个同名同星角色碰成高一星，每次碰牌可从高于商店一阶的三名角色中免费选一名，最高五费。可连续触发，原商店保留。数字键 1–3 选奖励，右键查看详情。按 D 刷新，F 升级，L 锁店。锁定后的剩余商品保留至下次备战。',
    '每 10 枚金币在结算时产生 1 枚利息，基础上限由难度决定。连胜或连败均有额外奖励。点击商店等级查看碰牌奖励和招募概率。',
  ],
  [
    '前线与幕后',
    '拖动角色到空位即可上阵，拖到其他角色身上可交换。也可以点击空位选择角色。每名前线两种技能各带 4 张牌，并贡献全部生命，幕后不入牌库，贡献 50% 生命和被动技能。',
    '前线通常 4 席，11 级或名人卡可开第 5 席，幕后最多 6 席。同名角色只计一次羁绊。点击「幕后」查看技能和本场贡献。标题页和备战暂停菜单均可进入「满编演练」。',
  ],
  [
    '心相与羁绊',
    '打开「心相行囊」会列出当前可合成的全部配方。优先消耗包内散件，需要取下装备时会显示佩戴者，确认后才会取下。每次合成一件，点击右侧角色即可佩戴。',
    '每人最多携带三件。拖动装备到另一人身上可转交，拖到装备上互换，拖回行囊卸下。相同羁绊达到门槛时自动激活，至多显示两个核心界域。',
  ],
  [
    '出牌与合卡',
    '点击敌人锁定目标，点牌施放。拖牌瞄准可预览伤害、护盾与算力，按 Esc 取消。每回合通常有 3 点算力。数字键 1 至 8 对应手牌，空格结束回合并重抽 5 张。',
    '同角色同技能同阶牌相邻即合，最高三阶。合成给 20% 激情、15 银钥，移牌合成再给 15 银钥。花 1 算力移动角色牌但未合成时，角色也得 20% 激情。',
  ],
  [
    '逆转战局',
    '金条满 100% 后，点击角色身下的仪式按钮。单体仪式要再点一个敌人，按 Esc 或右键取消。二星起可继续积累紫色超限条，两条全满后释放超限。银钥跨波次保留，满槽且冷却结束后，点击左下角发动律令。',
    '按 A 切换托管。打开「托管保留」后只会由你手动释放律令。点击「死抗」查看抵抗致命伤的概率和加成。成功时保留 1 点生命，通常每次降低 25 个百分点。回合耗尽无法抵抗。',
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
  const { s, act, playing } = useMatch(),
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
          <Heart size={19} aria-label="生命" />
          {u ? life(u) : Math.round(h.hp * (stars === 3 ? (h.cost === 5 ? 6 : 3.2) : 1))}
        </span>
        <span>
          <Swords size={19} aria-label="攻击" />
          {u ? atk(s, u) : Math.round(h.atk * (stars === 3 ? (h.cost === 5 ? 5.5 : 2.85) : 1))}
        </span>
      </div>
      <div className="hex">
        {(u ? getTraits(u) : h.traits).map((t) => (
          <span
            key={t}
            className={playing && traitBanned(s, t) ? 'bannedTrait' : ''}
            title={playing && traitBanned(s, t) ? '本局禁用 · ' + traits[t][1] : traits[t][1]}
          >
            <Mark trait={t} size={19} />
            {t}
          </span>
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
        {h.cost === 5 && (
          <div>
            <b>
              专属羁绊 · {h.traits.at(-1)}
              {playing && traitBanned(s, h.traits.at(-1)!) ? '（本局禁用）' : ''}
            </b>
            <p>{traits[h.traits.at(-1)!][1]}</p>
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
              {training ? (
                <button className="ghost changeDrill" onClick={() => open('drillPick', index)}>
                  更换角色与星级
                </button>
              ) : (
                <button
                  className="ghost sellUnit"
                  onClick={() => {
                    act((g) => sell(g, index), 'coin')
                    close()
                  }}
                >
                  出售 <Coin value={sale(u)} />
                </button>
              )}
            </>
          )}
        </section>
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
  if (p === 'buffs')
    return (
      <Dialog title="领队手册" en="档案" close={close}>
        <div className="body notebook">
          <h3>
            <KeyRound />
            {edicts[s.edict][0]}
          </h3>
          <p>
            {edicts[s.edict][1]}　{edictRule(s.difficulty)}。银钥 {s.b?.silver ?? s.silver ?? 0} /
            100，未用部分带入下一战。
          </p>
          <hr />
          <h3>名人卡　·　{s.buffs.length} / 3</h3>
          {!s.buffs.length && <p>在 1-4、3-2、4-2 开始备战时各有一次三选一的机会。</p>}
          {s.buffs.map((a) => (
            <article key={a}>
              <b className={'bookGrade grade' + (a > 22 ? 3 : a > 10 ? 2 : 1)}>
                {a > 22 ? '彩阶' : a > 10 ? '金阶' : '银阶'}
              </b>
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
