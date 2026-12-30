import { useState } from 'react'
import { Ban, Check, ChevronRight, Play } from 'lucide-react'
import { core, emblems, fields, gear, traits } from '../data/rules'
import { traitSteps } from '../data/traits'
import { face, roster, units } from '../engine/model'
import { heroBanned, traitBanned } from '../engine/bans'
import { drillGoal } from '../engine/drill'
import { getTraits, synergy, tiers } from '../engine/town'
import { activeDomains, rearSkill } from '../engine/support'
import { Dialog, Mark } from './Parts'
import { useMatch } from './state'

const all = Object.keys(traits)
const exclusive = (t: string) => traits[t][0].length === 1
const members = (name: string) => roster.filter((h) => h.traits.includes(name))

export function TraitBook() {
  const { s, detail, playing, open, close, train, training } = useMatch()
  const canTry = !playing || s.phase === 'prep'
  const counts = playing ? synergy(s) : {}
  const levels = playing ? tiers(s) : {}
  const [name, setName] = useState(() => {
    if (typeof detail === 'string' && all.includes(detail)) return detail
    if (training && drillGoal(s)) return drillGoal(s)!.name
    return Object.keys(counts).sort((a, b) => levels[b] - levels[a] || counts[b] - counts[a])[0] || core[0]
  })
  const unique = exclusive(name)
  const [group, setGroup] = useState(unique)
  const index = all.filter((t) => exclusive(t) === group)
  const ranks = traits[name][0]
  const max = ranks.at(-1)!
  const current = levels[name] || 0
  const n = counts[name] || 0
  const locked = playing && traitBanned(s, name)
  const field = fields[core.indexOf(name)]
  const activeField = !!field && playing && (s.b ? name in s.b.domains : activeDomains(levels).includes(name))
  const list = members(name)
  const team = playing ? units(s) : []
  const owners = new Set(team.filter((u) => getTraits(u, s).includes(name)).map((u) => u.id))
  const native = list.filter((h) => owners.has(h.id)).length
  const badge = Object.keys(emblems).find((code) => emblems[code] === name)
  const missing = max - list.length
  const enter = (t: string) => {
    setName(t)
    setGroup(exclusive(t))
  }
  const member = list[0]
  const state = locked
    ? '本局禁用'
    : !playing
      ? '全阶预览'
      : !current
        ? '未激活'
        : current === max
          ? '最高档生效'
          : current + ' 人档生效'
  return (
    <Dialog title="羁绊图鉴" en="Resonance" close={close} cls="traitBook">
      <div className="traitLayout">
        <nav className="traitIndex" aria-label="全部羁绊">
          <div className="traitTabs">
            {[false, true].map((special) => (
              <button
                key={String(special)}
                aria-pressed={group === special}
                onClick={() => {
                  if (group !== special) enter(all.find((t) => exclusive(t) === special)!)
                }}
              >
                {special ? '专属' : '常规'}{' '}
                <small>{all.filter((t) => exclusive(t) === special).length}</small>
              </button>
            ))}
          </div>
          {index.map((t) => {
            const banned = playing && traitBanned(s, t)
            return (
              <button
                key={t}
                data-trait={t}
                aria-pressed={name === t}
                onClick={() => enter(t)}
                className={banned ? 'blocked' : levels[t] ? 'formed' : ''}
              >
                <Mark trait={t} size={21} />
                <span>{t}</span>
                {banned ? (
                  <Ban size={18} aria-label="本局禁用" />
                ) : (
                  <small>
                    {playing && <b>{counts[t] || 0} / </b>}
                    {traits[t][0].at(-1)}
                    {!playing && ' 人'}
                  </small>
                )}
              </button>
            )
          })}
        </nav>
        <div className="traitSheet">
          <div className="traitHeading">
            <div className="traitIcon">
              <Mark trait={name} size={32} />
            </div>
            <div>
              <h3>{name}</h3>
              <small>
                {field
                  ? field + (current ? (activeField ? ' · 界域已开启' : ' · 未进入前两个界域') : '')
                  : unique
                    ? '专属羁绊'
                    : '阵容羁绊'}
              </small>
            </div>
            <div className={'traitProgress' + (locked ? ' blocked' : '')}>
              {playing && !locked && (
                <span>
                  计入 <b>{n}</b> / {max} 人
                </span>
              )}
              <strong>{state}</strong>
            </div>
          </div>
          <div className="tierList">
            {ranks.map((rank) => {
              const status = locked
                ? '已禁用'
                : !playing
                  ? rank === max
                    ? '最高档'
                    : ''
                  : rank === current
                    ? '当前生效'
                    : rank < current
                      ? '已达成'
                      : '差 ' + (rank - n) + ' 人'
              return (
                <div
                  key={rank}
                  className={
                    'traitLevel' + (current === rank ? ' current' : current > rank ? ' achieved' : '')
                  }
                  data-tier={rank}
                >
                  <div className="tierNumber">
                    <strong>
                      {rank} <small>人</small>
                    </strong>
                    {status && (
                      <span>
                        {current === rank && <Check size={15} />}
                        {status}
                      </span>
                    )}
                  </div>
                  <p>{traitSteps[name][rank]}</p>
                  {canTry && (
                    <button
                      className="tryTier"
                      aria-label={'演练 ' + rank + ' 人' + name}
                      title={'进入独立演练 · ' + rank + ' 人' + name + ' · 不改主线存档'}
                      onClick={() => train({ name, tier: rank })}
                    >
                      <Play size={15} />
                      演练
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          {unique && (
            <div className="exclusiveHero">
              <img src={face(member.id)} alt="" />
              <div>
                <b>
                  {member.name}　·　{member.cost} 费
                </b>
                <p>
                  {locked ? '本局禁用该专属羁绊。' : '前线或幕后均可触发专属羁绊。'}
                  幕后技「{rearSkill(member.id).name}」
                </p>
                <p>{rearSkill(member.id).text}</p>
                {member.traits
                  .filter((t) => t !== name)
                  .map((t) => (
                    <button key={t} onClick={() => enter(t)}>
                      <Mark trait={t} size={18} />
                      {t}
                      <ChevronRight size={15} />
                    </button>
                  ))}
              </div>
            </div>
          )}
          <div className="traitSource">
            {locked ? (
              <span className="blocked">
                本局不计入该羁绊，仍可预览全部效果。{badge && '对应纹章不可合成。'}
              </span>
            ) : (
              <>
                {playing && (
                  <span>
                    上阵 {native} 人{owners.size > native && '　纹章 +' + (owners.size - native)}
                    {n > owners.size && '　百灵百验 +' + (n - owners.size)}
                  </span>
                )}
                {badge && (
                  <span>
                    <b>{name}纹章</b>　{gear[badge[0]][0]} ＋ {gear[badge[1]][0]}
                  </span>
                )}
              </>
            )}
          </div>
          <div className="traitRoster">
            <h4>
              原生角色 <em>{list.length}</em>
              {missing > 0 && !locked ? (
                <small>
                  {max} 人档可用 {list.length} 名原生角色加 {missing} 枚纹章
                  {(!playing || !traitBanned(s, '百灵百验')) && '，或用晨铃的「百灵百验」补足'}。
                </small>
              ) : (
                <small>前线和幕后均计入，同名只计一次。</small>
              )}
            </h4>
            <div
              className={list.length > 10 ? 'manyMembers' : undefined}
              style={{ gridTemplateColumns: 'repeat(' + Math.max(10, list.length) + ', minmax(0,1fr))' }}
            >
              {list.map((h) => {
                const status = !playing
                  ? ''
                  : heroBanned(s, h.id)
                    ? '禁用'
                    : team.some((u) => u.id === h.id)
                      ? '上阵'
                      : units(s, 11, 20).some((u) => u.id === h.id)
                        ? '备战'
                        : s.shop.includes(h.id)
                          ? '商店'
                          : ''
                return (
                  <button
                    key={h.id}
                    title={h.name + ' · 查看角色'}
                    data-location={status}
                    onClick={() => open('atlas', h.id, name)}
                  >
                    <img src={face(h.id)} alt="" />
                    {status && <i>{status}</i>}
                    {h.name}
                  </button>
                )
              })}
            </div>
          </div>
          <footer>
            <Mark trait="羁绊" size={17} />
            高档保留低档效果，同一数值取高档。核心界域最多开启两个。
            <span>
              {!canTry
                ? '回到备战可演练任意档位'
                : training
                  ? '切换档位会重置演练阵容'
                  : '演练独立布阵，不影响主线存档'}
            </span>
          </footer>
        </div>
      </div>
    </Dialog>
  )
}
