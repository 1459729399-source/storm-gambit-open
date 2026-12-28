import { discoveryCost } from '../engine/difficulty'
import { type PromotionPlan } from '../engine/promotion'

function promotionLabel(p: PromotionPlan, gift: boolean) {
  if (!p.enough) return ''
  if (p.missingSlots) return '缺 ' + p.missingSlots + ' 席'
  if (p.missingGold) return '差 ' + p.missingGold + ' 金'
  if (p.needed > 1)
    return (gift ? '领后买 ' : '买 ') + p.purchases + ' 张' + (p.promotions === 2 ? '连碰' : '可碰')
  if (p.promotions === 2) return '可连碰'
  return gift ? '可再碰' : '可碰'
}
export function PromotionBadge({ plan: p, gift = false }: { plan: PromotionPlan; gift?: boolean }) {
  if (!p.progress && !p.enough && !p.byStar[2].length) return null
  const count = p.progress + '/' + (p.byStar[1].length ? 9 : 3)
  const label = promotionLabel(p, gift)
  return (
    <small className={'pair' + (p.possible ? ' ready' : p.enough ? ' short' : '')}>
      <b>{!p.progress && p.byStar[2].length && !p.enough ? '已三星' : count}</b>
      {label && <span>{label}</span>}
    </small>
  )
}

export function PromotionInfo({
  plan: p,
  level,
  gift,
}: {
  plan: PromotionPlan
  level: number
  gift: boolean
}) {
  const zones = ['前线', '幕后', '备战']
  const seats = zones.map((label, i) => {
    const ranks = p.byStar
      .map((row, rank) => {
        const n = row.filter((index) => (index < 5 ? 0 : index < 11 ? 1 : 2) === i).length
        return n ? ['一星', '二星', '三星'][rank] + '×' + n : ''
      })
      .filter(Boolean)
    return (
      <span key={label}>
        {label} {ranks.join('、') || '0'}
      </span>
    )
  })
  const request = gift
    ? p.purchases
      ? '领取后再买 ' + p.purchases + ' 张'
      : '领取后'
    : p.needed === 1
      ? '买入后'
      : '再买 ' + p.needed + ' 张'
  const result = p.promotions === 2 ? '连碰升三星' : '升二星'
  const block = !p.enough
    ? '本店还缺 ' + (p.purchases - p.inShop) + ' 张'
    : p.missingSlots
      ? '需腾出 ' + p.missingSlots + ' 席'
      : p.missingGold
        ? '还差 ' + p.missingGold + ' 金币'
        : ''
  return (
    <div className="promotionInfo">
      {seats}
      <span>
        {gift ? '原店' : '本店'} {p.inShop} 张
      </span>
      <strong>
        {request}
        {result} · {discoveryCost(level)} 费奖励{p.promotions === 2 ? ' ×2' : ''}
      </strong>
      {block && <em>{block}</em>}
    </div>
  )
}
