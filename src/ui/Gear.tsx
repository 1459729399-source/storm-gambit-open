import { useRef, useState } from 'react'
import { emblemBanned } from '../engine/bans'
import { Ban, ChevronRight, Hammer, Check, ArrowRight } from 'lucide-react'
import { byUid, has, heroes, type Game } from '../engine/model'
import { equip, itemInfo } from '../engine/town'
import { allRecipes, availableRecipes, craftRecipe, type Recipe, type Ingredient } from '../engine/crafting'
import { Avatar, Dialog, Item } from './Parts'
import { useMatch } from './state'

function origin(s: Game, x: Ingredient) {
  if (x.uid === undefined) return '行囊'
  const u = byUid(s, x.uid)!
  const i = s.slots.indexOf(u)
  const seat = i < 5 ? '前线 ' + (i + 1) : i < 11 ? '幕后 ' + (i - 4) : '备战 ' + (i - 10)
  return seat + ' · ' + heroes[u.id].name
}

function Materials({ code }: { code: string }) {
  return (
    <div className="materials">
      <Item code={code[0]} />
      <em>+</em>
      <Item code={code[1]} />
      <ArrowRight size={16} />
    </div>
  )
}

function RecipeRow({
  plan,
  craft,
  confirm,
  toggle,
}: {
  plan: Recipe
  craft: () => void
  confirm: boolean
  toggle: () => void
}) {
  const { s } = useMatch()
  const row = useRef<HTMLDivElement>(null)
  const [name, description] = itemInfo(plan.code)
  const materials = plan.sources.map((x) => itemInfo(x.code)[0])
  return (
    <div ref={row} className={'recipeRow' + (plan.worn ? ' withGear' : '')} data-recipe={plan.code}>
      <div className="recipeMain">
        <Materials code={plan.code} />
        <Item code={plan.code} />
        <div>
          <strong>
            {name} <em>×{plan.count}</em>
          </strong>
          <p>{description}</p>
        </div>
        <button
          className="makeGear"
          onClick={() => {
            if (!plan.worn) return craft()
            toggle()
            if (!confirm) requestAnimationFrame(() => row.current?.scrollIntoView({ block: 'nearest' }))
          }}
          title={materials.join(' + ') + ' → ' + name}
          aria-label={(plan.worn ? '查看取下合成 ' : '合成 ') + name}
        >
          {plan.worn ? (confirm ? '取消' : '取下合成') : '合成'}
        </button>
      </div>
      {!plan.worn && <div className="gearSources">{materials.join(' ＋ ')}</div>}
      {plan.worn && (
        <div className="gearSources">
          {plan.sources.map((x, i) => (
            <span key={i}>
              {materials[i]} · {origin(s, x)}
            </span>
          ))}
        </div>
      )}
      {plan.worn && confirm && (
        <div className="craftConfirm">
          <span>将取下上述散件，{plan.code === 'HH' ? '皇冠立即生效。' : '成品放入行囊。'}</span>
          <button onClick={craft}>
            <Check size={18} />
            确认取下合成
          </button>
        </div>
      )}
    </div>
  )
}

export function GearView() {
  const { s, act, close, detail } = useMatch()
  const [selected, select] = useState(0),
    [catalog, show] = useState(false)
  const [pending, setPending] = useState('')
  const g = s.bag[selected]
  const plans = availableRecipes(s)
  const available = new Set(plans.map((p) => p.code))
  function assemble(plan: Recipe) {
    setPending('')
    act((game) => {
      craftRecipe(game, plan, plan.worn)
    }, 'merge')
    select(0)
  }
  return (
    <Dialog title="心相行囊" en="Inventory" close={close} cls="bagPanel">
      <div className="body">
        <div className="bagHead">
          <div className="filters">
            <button className={!catalog ? 'selected' : ''} onClick={() => show(false)}>
              随身物品　{s.bag.length}
            </button>
            <button
              className={catalog ? 'selected' : ''}
              onClick={() => {
                setPending('')
                show(true)
              }}
            >
              合成图谱　{allRecipes.length}
            </button>
          </div>
          <span>
            {has(s, 20)
              ? '贪婪锻造炉 · 每次合成额外获得 4 金币'
              : '优先使用行囊散件，取下已穿戴的装备前会请你确认。'}
          </span>
        </div>
        {catalog ? (
          <div className="recipe">
            {allRecipes.map((code) => (
              <button
                key={code}
                className={available.has(code) ? 'possible' : emblemBanned(s, code) ? 'bannedGear' : ''}
                title={emblemBanned(s, code) ? '该羁绊本局已禁用' : itemInfo(code).join(' · ')}
                aria-disabled={!available.has(code)}
                onClick={() => {
                  if (!available.has(code)) return
                  show(false)
                  requestAnimationFrame(() =>
                    document.querySelector<HTMLElement>('[data-recipe="' + code + '"] .makeGear')?.focus(),
                  )
                }}
              >
                <Materials code={code} />
                <Item code={code} />
                <span>{itemInfo(code)[0]}</span>
                {available.has(code) && <Check size={18} />}
                {emblemBanned(s, code) && <Ban size={17} aria-label="本局禁用" />}
              </button>
            ))}
          </div>
        ) : (
          <div className="inventory">
            <section className="stash">
              <h3>行囊物品</h3>
              <p>选中物品后，点击右侧角色佩戴。</p>
              <div className="bagItems">
                {s.bag.map((code, i) => (
                  <button
                    key={i}
                    aria-pressed={selected === i}
                    className={selected === i ? 'selected' : ''}
                    onClick={() => select(i)}
                  >
                    <Item code={code} />
                  </button>
                ))}
                {!s.bag.length && <span>行囊为空。补给、精英和首领战获胜可选散件。</span>}
              </div>
              {g && (
                <article>
                  <Item code={g} />
                  <div>
                    <b>{itemInfo(g)[0]}</b>
                    <p>{itemInfo(g)[1]}</p>
                  </div>
                </article>
              )}
            </section>
            <section className="craftable">
              <h3>
                <Hammer size={22} />
                当前可合成 <b>{plans.length}</b>
              </h3>
              <p>
                {plans.length
                  ? '每次合成一件。不同配方可能使用同一份材料。'
                  : '凑齐两件散件后，这里会自动列出配方。'}
              </p>
              <div className="recipeScroll">
                {plans.map((plan) => {
                  const confirm = pending === plan.code
                  return (
                    <RecipeRow
                      plan={plan}
                      key={plan.code}
                      confirm={confirm}
                      toggle={() => setPending(confirm ? '' : plan.code)}
                      craft={() => assemble(plan)}
                    />
                  )
                })}
                {!plans.length && (
                  <button className="ghost" onClick={() => show(true)}>
                    查看全部配方
                    <ChevronRight size={17} />
                  </button>
                )}
              </div>
            </section>
            <section>
              <h3>选择佩戴者</h3>
              <p>{g ? '已选 · ' + itemInfo(g)[0] : '暂无可佩戴物品'}</p>
              <div className="wearers">
                {s.slots.map(
                  (u, i) =>
                    u && (
                      <button
                        key={u.uid}
                        className={Number(detail) === u.uid ? 'active' : ''}
                        disabled={!g}
                        onClick={() => {
                          setPending('')
                          act((x) => equip(x, selected, u.uid), 'deal')
                          select(0)
                        }}
                      >
                        <Avatar u={u} />
                        <span>
                          {heroes[u.id].name}
                          <em>
                            {i < 5 ? '前线' : i < 11 ? '幕后' : '备战席'}　{u.equip.length}/3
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
