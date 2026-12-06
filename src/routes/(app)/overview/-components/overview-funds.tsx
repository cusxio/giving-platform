import { useId } from 'react'

import type { Overview } from '#/modules/history'
import { cx } from '#/styles/cx'

import { money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'

import { OverviewCard } from './overview-card'
import { percentShares } from './overview-text'

interface OverviewFundsProps {
  className?: string
  funds: Overview['funds']
  /** What the shares cover, as "this year" or "since December 2024". */
  period: string
  privacyMode: boolean
  /** The line under the title, as "Completed gifts in 2026". */
  scope: string
}

export function OverviewFunds(props: OverviewFundsProps) {
  const { className, funds, period, privacyMode, scope } = props
  const id = useId()
  const percents = percentShares(funds.map((fund) => fund.share))

  return (
    <OverviewCard
      aria-labelledby={id}
      className={cx('flex flex-col gap-4.5 p-5 lg:px-6', className)}
      delay={120}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-title" id={id}>
          By fund
        </h2>
        <span className="text-small text-fg-label">{scope}</span>
      </div>
      {funds.length === 0 ? (
        <p className="text-small text-fg-secondary">
          Your funds will appear after your first gift goes through.
        </p>
      ) : (
        <ul className="flex flex-col gap-5">
          {funds.map((fund, index) => {
            const percent = percents[index] ?? 0
            return (
              <li className="flex flex-col gap-2.5" key={fund.fundName}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex items-center gap-2.5">
                    <FundInk className="size-2" fundName={fund.fundName} />
                    {fund.fundName}
                  </span>
                  <span className="flex items-baseline gap-2">
                    <span className="font-medium tabular-nums">
                      {money(fund.amount, privacyMode)}
                    </span>
                    {!privacyMode && (
                      <span className="min-w-8 text-right text-small text-fg-label tabular-nums">
                        {percent}%
                      </span>
                    )}
                  </span>
                </div>
                <meter
                  aria-label={
                    privacyMode
                      ? `${fund.fundName}, share hidden`
                      : `${fund.fundName}, ${percent}% of your giving ${period}`
                  }
                  aria-valuetext={privacyMode ? 'hidden' : `${percent}%`}
                  className="sr-only"
                  max={100}
                  min={0}
                  value={privacyMode ? 0 : percent}
                />
                <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-well">
                  <FundInk
                    className="block h-full"
                    fundName={fund.fundName}
                    style={{ width: privacyMode ? 0 : `${(fund.share * 100).toFixed(1)}%` }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </OverviewCard>
  )
}
