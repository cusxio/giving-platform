import { createFileRoute } from '@tanstack/react-router'

import { ErrorMessage } from '#/components/error'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { analyticsQuery } from '#/modules/analytics'

import { periodSearch } from '../-period-search'

import { Attention } from './-components/attention'
import { Card } from './-components/card'
import { DonorsPanel } from './-components/donors-panel'
import { rangeText } from './-components/format'
import { FundsPanel } from './-components/funds-panel'
import { GiftSizesPanel } from './-components/gift-sizes-panel'
import { KpiRow } from './-components/kpi-row'
import { MonthlyPanel } from './-components/monthly-panel'
import { PaymentsPanel } from './-components/payments-panel'
import { PeriodPicker } from './-components/period-picker'
import { busiestSentence, signedInSentence } from './-components/period-readouts'

export const Route = createFileRoute('/(app)/(su)/analytics/period')({
  component: RouteComponent,
  errorComponent: ErrorMessage,

  validateSearch: (search) => periodSearch(search.start, search.end),

  loaderDeps: ({ search }) => ({ end: search.end, start: search.start }),

  async loader({ context, deps }) {
    await context.queryClient.query({ ...analyticsQuery(deps), staleTime: 'static' })
  },
})

function RouteComponent() {
  const search = Route.useSearch()
  const { data } = useSuspenseQueryDeferred(analyticsQuery(search))
  const { privacyMode } = useAuthUser().userSettings
  const periodKey = `${data.period.start}-${data.period.end}`
  const sentences = [signedInSentence(data.signedInGuest), busiestSentence(data.whenPeopleGive)]

  return (
    <div className="flex flex-col gap-4">
      <div className="mx-1 flex flex-col gap-3">
        <PeriodPicker period={data.period} today={data.today} />
        <p aria-live="polite" className="text-pretty text-fg-secondary">
          {`All donors, ${rangeText(data.period)}, compared with the same days a year earlier, ${rangeText(data.compare)}.`}
        </p>
      </div>

      <Attention attention={data.attention} />

      <KpiRow hidden={privacyMode} kpis={data.kpis} />

      <MonthlyPanel data={data} hidden={privacyMode} key={periodKey} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DonorsPanel
          donors={data.donors}
          gaveAgain={data.kpis.gaveAgain}
          gifts={data.kpis.gifts.value}
        />
        <GiftSizesPanel giftSizes={data.giftSizes} />
      </div>

      <FundsPanel funds={data.funds} hidden={privacyMode} period={data.period} />

      <PaymentsPanel payments={data.payments} />

      {sentences.some((sentence) => sentence !== null) && (
        <Card aria-label="Who gives, and when" className="flex flex-col px-6 py-1">
          {sentences.map(
            (sentence) =>
              sentence !== null && (
                <p className="py-4 text-pretty not-first:rule-t" key={sentence}>
                  {sentence}
                </p>
              ),
          )}
        </Card>
      )}

      <p className="mx-1 mt-1 text-small text-fg-label">
        Every number is an aggregate. No donor is named on this page.
      </p>
    </div>
  )
}
