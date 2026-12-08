import { useState } from 'react'

import { DownloadIcon } from '#/components/icons'
import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, CardNote, Dot, ShareBar, TH } from './card'
import {
  TONE_TEXT,
  UNDER_TEN,
  changeText,
  count,
  fundColor,
  isSmall,
  money,
  percent,
} from './format'
import { fundsCsv, fundsCsvName } from './funds-csv'

function downloadCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

interface FundsPanelProps {
  funds: Analytics['funds']
  hidden: boolean
  period: Analytics['period']
}

export function FundsPanel(props: FundsPanelProps) {
  const { funds, hidden, period } = props
  const [saved, setSaved] = useState<string | null>(null)
  const total = funds.reduce((sum, fund) => sum + fund.amount, 0)

  return (
    <Card aria-labelledby="funds-title" className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-5 pr-5 pb-3 pl-6">
        <h2 className="text-title" id="funds-title">
          Funds
        </h2>
        <div className="flex items-center gap-3">
          {saved !== null && (
            <output className="text-small text-fg-label">{`Saved ${saved}`}</output>
          )}
          <button
            className="flex h-11 press items-center gap-2 rounded-full bg-well px-5 text-small font-medium edge-strong disabled:text-fg-label"
            disabled={funds.length === 0}
            onClick={() => {
              const name = fundsCsvName(period)
              downloadCsv(name, fundsCsv(funds))
              setSaved(name)
            }}
            type="button"
          >
            <DownloadIcon size={16} />
            Export CSV
          </button>
        </div>
      </div>
      {funds.length === 0 ? (
        <p className="px-6 py-8 text-center text-fg-secondary">No gifts in this period.</p>
      ) : (
        <div className="overflow-x-auto px-2 pb-1">
          <table className="phone-stack w-full min-w-190 border-collapse tabular-nums">
            <thead>
              <tr className="text-right">
                <th className={cx(TH, 'text-left')} scope="col">
                  Fund
                </th>
                <th className={TH} scope="col">
                  Received
                </th>
                <th className={cx(TH, 'w-[22%] text-left')} scope="col">
                  Share
                </th>
                <th className={TH} scope="col">
                  Same days last year
                </th>
                <th className={TH} scope="col">
                  Gifts
                </th>
                <th className={TH} scope="col">
                  Signed in
                </th>
                <th className={TH} scope="col">
                  Guest
                </th>
              </tr>
            </thead>
            <tbody>
              {funds.map((fund) => {
                const change = changeText(fund.amount, fund.prior)
                const share = total > 0 ? fund.amount / total : 0
                const few = isSmall(fund.gifts)
                const dim = few ? 'text-fg-label' : 'text-fg'
                return (
                  <tr className="text-right rule-t" key={fund.fundName}>
                    <th className="px-4 py-4 text-left font-medium" data-label="Fund" scope="row">
                      <span className="flex items-center gap-3">
                        <Dot color={fundColor(fund.fundName)} />
                        {fund.fundName}
                      </span>
                    </th>
                    <td className="px-4 py-4 font-medium whitespace-nowrap" data-label="Received">
                      {money(fund.amount, hidden)}
                    </td>
                    <td className="px-4 py-4 text-left" data-label="Share">
                      <span className="share flex items-center gap-3">
                        <ShareBar color={fundColor(fund.fundName)} share={share} />
                        <span className="w-10 shrink-0 text-right text-fg-secondary">
                          {percent(share)}
                        </span>
                      </span>
                    </td>
                    <td
                      className="px-4 py-4 whitespace-nowrap text-fg"
                      data-label="Same days last year"
                    >
                      {money(fund.prior, hidden)}
                      <span className={cx('block text-small', TONE_TEXT[change.tone])}>
                        {change.text}
                      </span>
                    </td>
                    <td className={cx('px-4 py-4', dim)} data-label="Gifts">
                      {few ? UNDER_TEN : count.format(fund.gifts)}
                    </td>
                    <td className={cx('px-4 py-4 whitespace-nowrap', dim)} data-label="Signed in">
                      {few ? UNDER_TEN : money(fund.signedIn, hidden)}
                    </td>
                    <td className={cx('px-4 py-4 whitespace-nowrap', dim)} data-label="Guest">
                      {few ? UNDER_TEN : money(fund.guest, hidden)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <CardNote>
        The bar and the percent both show the fund’s share of the money. A gift split across funds
        counts once in each fund, so fund gift counts add up to more than the gifts above. A fund
        with fewer than 10 gifts shows a dash for its gifts and its signed-in and guest split.
      </CardNote>
    </Card>
  )
}
