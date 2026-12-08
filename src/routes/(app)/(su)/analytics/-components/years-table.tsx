import type { EveryYear } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, CardNote, ShareBar, TH } from './card'
import { TONE_TEXT, UNDER_TEN, groupCount, isSmall, money, yearChangeText } from './format'
import { growthNote } from './pace'

export function YearsTable(props: { everyYear: EveryYear; hidden: boolean }) {
  const { everyYear, hidden } = props
  const { year, years } = everyYear
  const largest = Math.max(0, ...years.map((row) => row.received))
  const comparesSameDays = years.some((row) => row.year === year && row.change.kind === 'against')
  const growth = growthNote(everyYear, hidden)

  return (
    <Card aria-labelledby="years-title" className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 px-6 pt-6 pb-4">
        <h2 className="text-title" id="years-title">
          Year by year
        </h2>
        {comparesSameDays && (
          <span className="text-small text-fg-label">
            {`${year.toString()} compares with the same days of ${(year - 1).toString()}`}
          </span>
        )}
      </div>
      <div className="overflow-x-auto px-2 pb-2">
        <table className="phone-stack w-full min-w-180 border-collapse tabular-nums">
          <thead>
            <tr className="text-right">
              <th className={cx(TH, 'text-left')} scope="col">
                Year
              </th>
              <th className={cx(TH, 'w-[26%] text-left')} scope="col">
                Received
              </th>
              <th className={TH} scope="col">
                Change
              </th>
              <th className={TH} scope="col">
                Gifts
              </th>
              <th className={TH} scope="col">
                Donors
              </th>
              <th className={TH} scope="col">
                Usual gift
              </th>
            </tr>
          </thead>
          <tbody>
            {years.map((row) => {
              const current = row.year === year
              const change = yearChangeText(
                row.received,
                row.change,
                current ? `the same days of ${(year - 1).toString()}` : (row.year - 1).toString(),
              )
              const share = largest > 0 ? row.received / largest : 0
              return (
                <tr className="text-right rule-t" key={row.year}>
                  <th
                    className="p-4 text-left font-medium whitespace-nowrap"
                    data-label="Year"
                    scope="row"
                  >
                    {row.year}
                    {current && (
                      <span className="ml-2 text-small font-normal text-fg-label">so far</span>
                    )}
                  </th>
                  <td className="p-4 text-left" data-label="Received">
                    <span className="share flex items-center gap-4">
                      <ShareBar
                        color={current ? 'var(--color-fg)' : 'var(--color-fg-faint)'}
                        share={share}
                      />
                      <span className="min-w-26 shrink-0 text-right font-medium whitespace-nowrap">
                        {money(row.received, hidden)}
                      </span>
                    </span>
                  </td>
                  <td
                    className={cx('p-4 whitespace-nowrap', TONE_TEXT[change.tone])}
                    data-label="Change"
                  >
                    {change.text}
                  </td>
                  <td
                    className={cx(
                      'p-4 whitespace-nowrap',
                      isSmall(row.gifts) ? 'text-fg-label' : 'text-fg',
                    )}
                    data-label="Gifts"
                  >
                    {groupCount(row.gifts)}
                  </td>
                  <td
                    className={cx(
                      'p-4 whitespace-nowrap',
                      isSmall(row.donors) ? 'text-fg-label' : 'text-fg',
                    )}
                    data-label="Donors"
                  >
                    {groupCount(row.donors)}
                  </td>
                  <td
                    className={cx(
                      'p-4 whitespace-nowrap',
                      isSmall(row.gifts) ? 'text-fg-label' : 'text-fg',
                    )}
                    data-label="Usual gift"
                  >
                    {isSmall(row.gifts) ? UNDER_TEN : money(row.median, hidden)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {growth !== null && <CardNote className="text-fg-secondary">{growth}</CardNote>}
    </Card>
  )
}
