import type { Overview } from '#/modules/history'

import { money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'

import { inkOf, percentLabel, percentShares } from './overview-words'

/**
 * Each fund's share of the year, largest first. Hidden amounts keep their bars, so the shapes
 * stay and only the numbers go.
 */
export function ByFund(props: { funds: Overview['funds']; hidden: boolean }) {
  const { funds, hidden } = props
  const percents = percentShares(funds.map((fund) => fund.share))
  return (
    <div className="rank">
      {funds.map((fund, index) => {
        const percent = percents[index] ?? 0
        return (
          <div className="row" key={fund.fundName}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <FundInk className="dot" fundName={fund.fundName} />
                {fund.fundName}
              </span>
              <span>
                <b className="font-medium">{money(fund.amount, hidden)}</b>
                <small>{hidden ? ' ' : percentLabel(percent, fund.share)}</small>
              </span>
            </div>
            <meter
              aria-label={fund.fundName}
              aria-valuetext={hidden ? 'hidden' : `${percent}%`}
              className="sr-only"
              max={100}
              min={0}
              value={percent}
            />
            <span aria-hidden className="track">
              <i
                className={inkOf(fund.fundName)}
                style={{ width: `${Math.max(fund.share * 100, 1).toFixed(1)}%` }}
              />
            </span>
          </div>
        )
      })}
    </div>
  )
}
