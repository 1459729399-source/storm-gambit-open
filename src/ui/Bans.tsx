import { Ban, ChevronRight } from 'lucide-react'
import { heroBanned, traitBanned } from '../engine/bans'
import { face, heroes, roster } from '../engine/model'
import { Dialog, Mark } from './Parts'
import { useMatch } from './state'

export function BanSummary() {
  const { s, open } = useMatch()
  const names = s.bans
  if (!names?.length) return null
  return (
    <button
      className="banSummary"
      aria-label={'本局禁用羁绊 · ' + names.join('、')}
      onClick={() => open('bans')}
    >
      <Ban size={19} />
      <span>
        {names.slice(0, 2).join(' · ')}
        {names.length > 2 && (
          <>
            <br />
            {names.slice(2).join(' · ')}
          </>
        )}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}

export function OfferTraits({ id }: { id: number }) {
  const { s } = useMatch()
  const names = [...heroes[id].traits].sort((a, b) => Number(traitBanned(s, a)) - Number(traitBanned(s, b)))
  return (
    <div className="offerTags">
      {names.slice(0, 2).map((t) => (
        <span key={t} className={traitBanned(s, t) ? 'bannedTrait' : ''}>
          <Mark trait={t} size={16} />
          {t}
        </span>
      ))}
    </div>
  )
}

export function BanPanel() {
  const { s, open, close } = useMatch()
  const bans = s.bans || []
  const affected = roster.filter((h) => h.traits.some((t) => traitBanned(s, t)))
  const unavailable = affected.filter((h) => heroBanned(s, h.id))
  const available = affected.filter((h) => !heroBanned(s, h.id))
  const grid = (list: typeof roster) => (
    <div className="banGrid">
      {list.map((h) => (
        <button
          key={h.id}
          data-hero={h.id}
          onClick={() => open('atlas', h.id)}
          title={h.name + ' · 查看详情'}
        >
          <img alt="" src={face(h.id)} />
          <span>
            <b>{h.name}</b>
            <small>
              {h.traits.map((t) => (
                <span key={t} className={traitBanned(s, t) ? 'bannedTrait' : ''}>
                  {t}
                </span>
              ))}
            </small>
          </span>
        </button>
      ))}
    </div>
  )
  return (
    <Dialog cls="banPanel" title="本局禁用" en="Restrictions" close={close}>
      <div className="body">
        <div className="banTraits">
          {bans.map((t) => (
            <span key={t}>
              <Mark trait={t} size={20} />
              {t}
            </span>
          ))}
        </div>
        <p>
          开局随机抽取，整局固定。禁用羁绊不生效，对应纹章无法合成。角色的全部羁绊都被禁用时，才会移出招募池。
        </p>
        <div className="banList">
          <section className="outOfPool">
            <h3>
              本局无法招募 <b>{unavailable.length}</b>
            </h3>
            {unavailable.length ? grid(unavailable) : <p>所有角色都至少保留了一条可用羁绊。</p>}
          </section>
          {available.length > 0 && (
            <section className="stillInPool">
              <h3>
                仍可招募 <b>{available.length}</b>
                <small>仅列出部分羁绊被禁用的角色</small>
              </h3>
              {grid(available)}
            </section>
          )}
        </div>
      </div>
    </Dialog>
  )
}
