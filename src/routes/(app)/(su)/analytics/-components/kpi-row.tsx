import type { Analytics } from '#/modules/analytics'

import { UNDER_TEN, changeOver, changeText, count, exactMoney, isSmall, money } from './format'
import type { Kpi } from './kpi-tiles'
import { KpiTiles } from './kpi-tiles'

export function KpiRow(props: { hidden: boolean; kpis: Analytics['kpis'] }) {
  const { hidden } = props
  const { donors, gifts, medianGift, received } = props.kpis
  const kpis: Kpi[] = [
    {
      change: changeOver(gifts, changeText(received.value, received.prior)),
      label: 'Received',
      note: `· ${money(received.prior, hidden)} last year`,
      value: money(received.value, hidden),
    },
    {
      change: changeOver(gifts, changeText(gifts.value, gifts.prior)),
      label: 'Gifts',
      note: `· ${count.format(gifts.prior)} last year`,
      value: count.format(gifts.value),
    },
    {
      change: changeOver(donors, changeText(donors.value, donors.prior)),
      label: 'Donors',
      note: `· ${count.format(donors.prior)} last year`,
      value: count.format(donors.value),
    },
    // Under 10 gifts the median is a dash, as in the years table.
    isSmall(gifts.value)
      ? { label: 'Usual gift (median)', value: UNDER_TEN }
      : {
          change: changeOver(gifts, changeText(medianGift.value, medianGift.prior)),
          label: 'Usual gift (median)',
          note: `· ${exactMoney(medianGift.prior, hidden)} last year`,
          value: exactMoney(medianGift.value, hidden),
        },
  ]
  return <KpiTiles kpis={kpis} minWidth={220} />
}
