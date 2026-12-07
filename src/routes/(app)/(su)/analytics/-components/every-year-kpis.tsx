import type { EveryYear } from '#/modules/analytics'

import { NO_VALUE, count, money, yearChangeText } from './format'
import type { Kpi } from './kpi-tiles'
import { KpiTiles } from './kpi-tiles'

export function EveryYearKpis(props: { everyYear: EveryYear; hidden: boolean }) {
  const { everyYear, hidden } = props
  const { bestFullYear, received, thisYear } = everyYear.kpis
  const kpis: Kpi[] = [
    {
      label: `Received since ${everyYear.firstYear}`,
      note: `${count.format(received.gifts)} gifts`,
      value: money(received.received, hidden),
    },
    {
      change: yearChangeText(
        thisYear.received,
        thisYear.change,
        `the same days of ${everyYear.year - 1}`,
      ),
      label: `${everyYear.year} so far`,
      value: money(thisYear.received, hidden),
    },
    {
      label: 'Best full year',
      note: bestFullYear === null ? 'Needs a full year' : String(bestFullYear.year),
      value: bestFullYear === null ? NO_VALUE : money(bestFullYear.received, hidden),
    },
  ]
  return <KpiTiles kpis={kpis} minWidth={240} />
}
