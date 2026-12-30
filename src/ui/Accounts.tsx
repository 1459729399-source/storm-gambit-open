import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Coins, ScrollText } from 'lucide-react'
import { accountIndex, balanceSheet } from '../engine/economy'
import { face, formatNum, heroes, stage } from '../engine/model'
import { interest } from '../engine/town'
import { coinLabel, Dialog } from './Parts'
import { useMatch } from './state'
import './accounts.css'

const signed = (n: number) => (n > 0 ? '+' : '') + formatNum(n)
export function Accounts() {
  const { s, close } = useMatch()
  const current = accountIndex(s)
  const [index, pick] = useState(current)
  const attempt = s.history[index]
  const row = s.accounts?.[index]
  const page = balanceSheet(row ?? { opening: s.gold, flow: {} })
  const info = s.eyeOrigin
    ? '风眼挑战不改动主线收支'
    : s.phase === 'reward' && s.reward?.choices && !s.reward.claimed
      ? '自选奖励将于离开结算页时入账'
      : s.phase === 'prep'
        ? '当前预计利息 +' + interest(s) + ' 金'
        : '已入账金额包含战斗中的即时收益'
  const list = Array.from({ length: current + 1 }, (_, i) => current - i)
  return (
    <Dialog title="金币收支" en="Ledger" close={close} cls="accounts">
      <div className="accountBody">
        <aside>
          <div>
            <span>各波收支</span>
            <small>净变化</small>
          </div>
          <div className="accountList">
            {list.map((i) => {
              const r = s.history[i]
              const data = s.accounts?.[i]
              const total = data ? balanceSheet(data) : undefined
              const net = total ? total.income - total.spent : 0
              return (
                <button key={i} aria-pressed={i === index} onClick={() => pick(i)} data-account={i}>
                  {r?.captain ? (
                    <img src={face(r.captain)} alt="" title={heroes[r.captain].name} />
                  ) : (
                    <ScrollText size={26} />
                  )}
                  <span>
                    第 {r?.stage ?? stage(s.wave)} 波
                    <small>
                      {r
                        ? (r.win ? '胜利' : '失利') + '　·　' + r.turn + ' 回合'
                        : s.phase === 'fight'
                          ? '战斗中'
                          : '备战中'}
                    </small>
                  </span>
                  <b className={net < 0 ? 'out' : 'in'}>{total || !r ? signed(net) : '—'}</b>
                  <ChevronRight size={16} />
                </button>
              )
            })}
          </div>
        </aside>
        <article>
          <header>
            <div>
              <small>
                第 {attempt?.stage ?? stage(s.wave)} 波　/　
                {attempt ? (attempt.win ? '胜利' : '失利') : s.phase === 'fight' ? '战斗中' : '备战中'}
              </small>
              <h3>
                {index === current ? '当前余额' : '结束余额'}　
                {index === current ? formatNum(s.gold) : row ? formatNum(page.closing) : '—'}
              </h3>
            </div>
            <img src={coinLabel()} alt="金币" />
          </header>
          {!row && attempt ? (
            <p className="earlier">
              这场旧战斗没有收支明细。
              {attempt.income !== undefined ? '当时的结算收益为 ' + attempt.income + ' 金。' : ''}
            </p>
          ) : (
            <>
              <div className="totals">
                <span>期初余额　{formatNum(page.opening)}</span>
                <span className="in">收入　+{formatNum(page.income)}</span>
                <span className="out">支出　−{formatNum(page.spent)}</span>
              </div>
              <div className="transactions">
                {[true, false].map((gain) => (
                  <div key={String(gain)}>
                    <strong>
                      {gain ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      {gain ? '金币来源' : '金币用途'}
                    </strong>
                    {page.entries
                      .filter((e) => e.value > 0 === gain)
                      .map((e) => (
                        <div key={e.source} data-source={e.source}>
                          <span>{e.label}</span>
                          <b className={gain ? 'in' : 'out'}>{signed(e.value)}</b>
                        </div>
                      ))}
                    {!(gain ? page.income : page.spent) && <small>暂无{gain ? '收入' : '支出'}</small>}
                  </div>
                ))}
              </div>
            </>
          )}
          <footer>
            <Coins size={19} />
            {index === current ? info : '每次首领重试单独记录。赠卡可升星，出售时不计价。'}
          </footer>
        </article>
      </div>
    </Dialog>
  )
}
