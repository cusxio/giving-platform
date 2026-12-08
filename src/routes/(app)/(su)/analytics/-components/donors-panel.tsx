import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, CardNote, TH } from './card'
import type { Readout } from './format'
import {
  count,
  gaveAgainText,
  groupCount,
  isSmall,
  nextGiftReadout,
  percent,
  rangeText,
  secondGiftReadout,
} from './format'

interface Row {
  readonly name: string
  readonly readout: Readout
}

interface Group {
  readonly name: string
  readonly rows: readonly Row[]
}

/** A count of donors, dashed under 10, with `line` under it only beside 10 or more. */
const donorCount = (value: number, line?: string): Readout => ({
  lines: line === undefined || isSmall(value) ? [] : [line],
  small: isSmall(value),
  value: groupCount(value),
})

function groupsOf(donors: Analytics['donors']): Group[] {
  const { change, nextGift, regular, secondGift, segments } = donors
  const both = change.more + change.same + change.less
  return [
    {
      name: 'Who gave this period',
      rows: [
        { name: 'Returning', readout: donorCount(segments.returning) },
        { name: 'New', readout: donorCount(segments.new) },
        { name: 'Came back after a gap', readout: donorCount(segments.cameBack) },
      ],
    },
    {
      name: `Against the same days last year, of ${isSmall(both) ? 'fewer than 10' : count.format(both)} who gave in both`,
      rows: [
        { name: 'Gave more', readout: donorCount(change.more) },
        { name: 'Gave about the same', readout: donorCount(change.same) },
        { name: 'Gave less', readout: donorCount(change.less) },
      ],
    },
    {
      name: 'Over the last 12 months',
      rows: [
        {
          name: `Gave in ${regular.minMonths.toString()} or more of the 12 months`,
          readout: donorCount(
            regular.donors,
            `${percent(regular.shareOfMoney)} of the last 12 months’ money`,
          ),
        },
      ],
    },
    {
      name: 'Giving again',
      rows: [
        { name: 'Second gift within 90 days of a first', readout: secondGiftReadout(secondGift) },
        { name: 'Time to the next gift', readout: nextGiftReadout(nextGift) },
      ],
    },
  ]
}

/** Counts of donors only, and a dash for any group under 10. */
export function DonorsPanel(props: {
  donors: Analytics['donors']
  gaveAgain: Analytics['kpis']['gaveAgain']
  gifts: number
}) {
  const { donors, gaveAgain, gifts } = props
  return (
    <Card aria-labelledby="donors-title" className="flex flex-col overflow-hidden">
      <h2 className="px-6 pt-6 pb-3 text-title" id="donors-title">
        Donors
      </h2>
      {gifts === 0 ? (
        <p className="px-6 py-8 text-center text-fg-secondary">No gifts in this period.</p>
      ) : (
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
                <tr className="rule-t-strong">
                  <th
                    className="px-4 pt-4 pb-1.5 text-left text-small font-medium text-fg-secondary"
                    colSpan={2}
                    scope="colgroup"
                  >
                    {group.name}
                  </th>
                </tr>
                {group.rows.map((row) => (
                  <tr className="rule-t" key={row.name}>
                    <th className="px-4 py-3 text-left font-normal max-sm:w-1/2" scope="row">
                      {row.name}
                    </th>
                    <td className="px-4 py-3 text-right sm:whitespace-nowrap">
                      <span className={row.readout.small ? 'text-fg-label' : 'font-medium'}>
                        {row.readout.value}
                      </span>
                      {row.readout.lines.map((line) => (
                        <span className="block text-small text-fg-label" key={line}>
                          {line}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}
      <div className="mx-4 mt-2 mb-4 flex flex-col gap-1.5 rounded-well bg-well px-4 py-4">
        <span className="font-medium">{gaveAgainText(gaveAgain.value, gaveAgain.prior)}</span>
        <span className="text-small text-pretty text-fg-secondary">
          {`Of everyone who gave from ${rangeText(donors.gaveAgain.window)}, the share who gave again in the 12 months after. The window ends on the period’s last day, so it covers the same people whatever period is picked.`}
        </span>
      </div>
      <CardNote>
        {`A group with fewer than 10 donors shows a dash. About the same means within 10%. New donors are those whose first gift came from ${rangeText(donors.secondGift.window)}, so each had 90 days to give again. Time to the next gift is the days since the same donor’s gift before, for each gift this period.`}
      </CardNote>
    </Card>
  )
}
