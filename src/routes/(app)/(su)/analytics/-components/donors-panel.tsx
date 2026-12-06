import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, CardNote, TH } from './card'
import { count, gaveAgainText, groupCount, isSmall, percent, rangeText } from './format'

interface Row {
  readonly name: string
  /** A second line, shown only beside a group of 10 or more. */
  readonly sub?: string
  readonly value: number
}

interface Group {
  readonly name: string
  readonly rows: readonly Row[]
}

function groupsOf(donors: Analytics['donors']): Group[] {
  const { change, regular, segments } = donors
  const both = change.more + change.same + change.less
  return [
    {
      name: 'Who gave this period',
      rows: [
        { name: 'Returning', value: segments.returning },
        { name: 'New', value: segments.new },
        { name: 'Came back after a gap', value: segments.cameBack },
      ],
    },
    {
      name: `Against the same days last year, of ${isSmall(both) ? 'fewer than 10' : count.format(both)} who gave in both`,
      rows: [
        { name: 'Gave more', value: change.more },
        { name: 'Gave about the same', value: change.same },
        { name: 'Gave less', value: change.less },
      ],
    },
    {
      name: 'Over the last 12 months',
      rows: [
        {
          name: `Gave in ${regular.minMonths.toString()} or more of the 12 months`,
          sub: `${percent(regular.shareOfMoney)} of the last 12 months’ money`,
          value: regular.donors,
        },
      ],
    },
  ]
}

/** Counts of donors only, and a dash for any group under 10. */
export function DonorsPanel(props: {
  donors: Analytics['donors']
  gaveAgain: Analytics['kpis']['gaveAgain']
}) {
  const { donors, gaveAgain } = props
  return (
    <Card aria-labelledby="donors-title" className="flex flex-col overflow-hidden" delay={240}>
      <h2 className="px-6 pt-5.5 pb-2.5 text-title" id="donors-title">
        Donors
      </h2>
      <div className="px-2">
        <table className="w-full border-collapse tabular-nums">
          <thead>
            <tr>
              <th className={cx(TH, 'text-left')} scope="col">
                Group
              </th>
              <th className={cx(TH, 'text-right')} scope="col">
                This period
              </th>
            </tr>
          </thead>
          {groupsOf(donors).map((group) => (
            <tbody key={group.name}>
              <tr className="border-t border-hairline-strong">
                <th
                  className="px-4 pt-3.5 pb-1.5 text-left text-small font-medium text-fg-secondary"
                  colSpan={2}
                  scope="colgroup"
                >
                  {group.name}
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr className="border-t border-hairline" key={row.name}>
                  <th className="px-4 py-2.75 text-left font-normal text-fg-chip" scope="row">
                    {row.name}
                  </th>
                  <td className="px-4 py-2.75 text-right whitespace-nowrap">
                    <span className={isSmall(row.value) ? 'text-fg-label' : 'font-medium'}>
                      {groupCount(row.value)}
                    </span>
                    {row.sub !== undefined && !isSmall(row.value) && (
                      <span className="block text-small text-fg-label">{row.sub}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <div className="mx-4 mt-2 mb-4 flex flex-col gap-1.5 rounded-well bg-well px-4 py-3.5">
        <span className="font-medium">{gaveAgainText(gaveAgain.value, gaveAgain.prior)}</span>
        <span className="text-small text-pretty text-fg-secondary">
          {`Of everyone who gave from ${rangeText(donors.gaveAgain.window)}, the share who gave again in the 12 months after. The window ends on the period’s last day, so it covers the same people whatever period is picked.`}
        </span>
      </div>
      <CardNote>
        A group with fewer than 10 donors shows a dash. About the same means within 10%.
      </CardNote>
    </Card>
  )
}
