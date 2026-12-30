import { ChevronRight, ShieldPlus } from 'lucide-react'
import { face, formatNum, has, heroes, rear, units, type Game, type Unit } from '../engine/model'
import { rearLifeRatio, tiers } from '../engine/town'
import {
  activeDomains,
  assistFactor,
  guaranteedResist,
  openingResist,
  rearSkill,
  resistCap,
  resistRate,
  resistSources,
} from '../engine/support'
import { Dialog } from './Parts'
import { useMatch } from './state'

function status(s: Game, id: number, u?: Unit) {
  const row = rear(s)
  const at = row.find((v) => v.uid === u?.uid)
  const first = row.find((v) => v.id === id)
  const field = rearSkill(id).field
  const domains = s.b ? Object.keys(s.b.domains) : activeDomains(tiers(s))
  if (at && first?.uid !== u?.uid) return '同名不叠加'
  if (field && !domains.includes(field)) return '需' + field + '界域'
  if (at) return '已就位'
  return '移至幕后生效'
}

export function SkillSummary({ id, u }: { id: number; u?: Unit }) {
  const { s } = useMatch(),
    skill = rearSkill(id)
  const label = status(s, id, u)
  return (
    <div className="supportSummary">
      <b>
        幕后技 · {skill.name} <em className={label === '已就位' ? 'live' : ''}>{label}</em>
      </b>
      <p>{skill.text}</p>
    </div>
  )
}

export function SupportPreview({ unit }: { unit: Unit }) {
  const { s } = useMatch()
  const h = heroes[unit.id],
    skill = rearSkill(h.id)
  return (
    <aside className="supportHover">
      <b>
        {h.name}　·　{skill.name}
      </b>
      <em>{status(s, h.id, unit)}</em>
      <p>{skill.text}</p>
    </aside>
  )
}

function totals(s: Game, u: Unit) {
  const note = s.b?.assists?.[u.uid],
    damage = s.b?.damage[u.uid] || 0
  return [
    damage ? '伤害 ' + formatNum(damage) : '',
    note?.healing ? '治疗 ' + formatNum(note.healing) : '',
    note?.shield ? '护盾 ' + formatNum(note.shield) : '',
    note?.prevented ? '分摊 ' + formatNum(note.prevented) : '',
  ]
    .filter(Boolean)
    .join('　')
}

export function SupportPanel() {
  const { s, close, open } = useMatch(),
    row = rear(s),
    t = tiers(s)
  const list = row.length ? row : units(s, 0, 20)
  return (
    <Dialog title="幕后共鸣" en="Support" close={close} cls="supportPanel">
      <div className="body">
        <div className="supportIntro">
          <strong>幕后 {row.length} / 6</strong>
          <span>
            生命贡献 <b>{Math.round(100 * rearLifeRatio(s, t))}%</b>
          </span>
          <span>
            可强化效果 <b>×{assistFactor(t)}</b>
          </span>
          <button onClick={() => open('trait', '幕后策应')}>
            查看羁绊 <ChevronRight size={15} />
          </button>
        </div>
        <p>
          {row.length
            ? '幕后计入羁绊，不占手牌。以下是基础效果，同名技能只触发一份。'
            : '将角色拖进左下方的幕后席位即可发动支援。可用角色的幕后技如下。'}
        </p>
        <div className="supportList">
          {list.map((u) => {
            const h = heroes[u.id],
              skill = rearSkill(h.id)
            const label = status(s, u.id, u),
              note = s.b?.assists?.[u.uid]
            const summary = totals(s, u)
            return (
              <button className="assistRow" key={u.uid} onClick={() => open('unit', s.slots.indexOf(u))}>
                <img src={face(h.id)} alt="" />
                <div>
                  <strong>{h.name}</strong>
                  <b>{skill.name}</b>
                </div>
                <p>{skill.text}</p>
                <div className="supportOutcome">
                  {note ? (
                    <>
                      <strong>
                        第 {note.turn} 回合　·　{note.text}
                      </strong>
                      {summary && <span>{summary}</span>}
                    </>
                  ) : (
                    <>
                      <strong className={label === '已就位' ? '' : 'off'}>{label}</strong>
                      {summary ? <span>{summary}</span> : s.b && label === '已就位' && <span>等待触发</span>}
                    </>
                  )}
                </div>
                <ChevronRight size={18} />
              </button>
            )
          })}
        </div>
      </div>
    </Dialog>
  )
}

export function BattleSupport() {
  const { s, open } = useMatch(),
    row = rear(s),
    b = s.b!
  if (!row.length) return null
  const active = b.fx.assists ?? []
  const latest = row.filter((u) => active.includes(u.uid) && b.assists?.[u.uid])
  const speaker = latest.at(-1)
  return (
    <button className="battleSupport" aria-label="查看幕后技能与贡献" onClick={() => open('support')}>
      <div>
        <strong>幕后</strong>
        {row.map((u) => (
          <img
            key={u.uid}
            className={active.includes(u.uid) ? 'triggered' : ''}
            src={face(u.id)}
            alt={heroes[u.id].name}
          />
        ))}
        <ChevronRight size={15} />
      </div>
      {speaker && (
        <span key={b.turn + '-' + b.log.length} className="assistCue">
          {heroes[speaker.id].name} · {rearSkill(speaker.id).name}　{b.assists![speaker.uid].text}
          {latest.length > 1 ? '　等 ' + latest.length + ' 人' : ''}
        </span>
      )}
    </button>
  )
}

export function ResistanceButton() {
  const { s, open } = useMatch()
  return (
    <button
      className="resistance"
      onClick={() => open('resist')}
      title="查看死亡抵抗来源与判定记录"
      aria-label="查看死亡抵抗"
    >
      死抗 {guaranteedResist(s) ? '必定' : resistRate(s) + '%'}
    </button>
  )
}
export function ResistancePanel() {
  const { s, close } = useMatch()
  const count = s.b?.deaths || 0
  const temporary = s.b?.turnBuff.resist || 0
  const protectedCount = has(s, 31) ? 3 : 0
  const opening = openingResist(s),
    current = s.b?.resist ?? opening
  const last = s.b?.log.find((v) => v.text.startsWith('死亡抵抗'))
  return (
    <Dialog title="死亡抵抗" en="Last Stand" close={close} cls="resistPanel">
      <div className="body">
        <h3>
          <ShieldPlus size={36} />
          {guaranteedResist(s) ? '必定抵抗' : resistRate(s) + '%'}
          <small>
            上限 {resistCap(s)}%　·　本场已抵抗 {count} 次
          </small>
        </h3>
        <p>护盾和减伤结算后，致命伤会触发判定。成功则保留 1 点生命，再结算治疗等效果。回合耗尽无法抵抗。</p>
        <div className="resistSources">
          {Object.entries(resistSources(s))
            .filter(([, v]) => v > 0)
            .map(([source, v]) => (
              <div key={source}>
                {source}
                <b>+{v}%</b>
              </div>
            ))}
          {opening > current && (
            <div>
              本场衰减<b>−{opening - current}%</b>
            </div>
          )}
          {temporary > 0 && (
            <div>
              本回合加成<b>+{temporary}%</b>
            </div>
          )}
        </div>
        <p>
          开场 {opening}%。{protectedCount ? '前三次成功不衰减，之后每次' : '每次成功后'}降低 25
          个百分点，最低为 0%。
        </p>
        {guaranteedResist(s) && (
          <p>
            {s.b?.stats.immortal
              ? '余烬的三星洞悉可保住小队一次。'
              : '八人薪血首次受到致命伤时，本回合和下回合必定抵抗。'}
          </p>
        )}
        {last && (
          <aside>
            <b>
              {last.text}　·　第 {last.turn} 回合
            </b>
            <p>{last.detail}</p>
          </aside>
        )}
      </div>
    </Dialog>
  )
}
