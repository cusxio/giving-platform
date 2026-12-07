import { createFileRoute } from '@tanstack/react-router'

import { ErrorMessage } from '#/components/error'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { everyYearQuery } from '#/modules/analytics'

import { EveryYearKpis } from './-components/every-year-kpis'
import { PacePanel } from './-components/pace-panel'
import { YearsTable } from './-components/years-table'

export const Route = createFileRoute('/(app)/(su)/analytics/')({
  component: RouteComponent,
  errorComponent: ErrorMessage,

  async loader({ context }) {
    await context.queryClient.query({ ...everyYearQuery(), staleTime: 'static' })
  },
})

function RouteComponent() {
  const { data } = useSuspenseQueryDeferred(everyYearQuery())
  const { privacyMode } = useAuthUser().userSettings

  return (
    <div className="flex flex-col gap-4">
      <p className="mx-1 animate-rise text-fg-secondary [animation-delay:20ms]">
        {`All donors, every year since ${data.firstYear.toString()}. Pick Period to look at a date range.`}
      </p>

      <EveryYearKpis everyYear={data} hidden={privacyMode} />

      {data.years.length === 0 ? (
        <p className="rounded-card border border-hairline bg-surface px-6 py-8 text-center text-fg-secondary">
          No gifts yet.
        </p>
      ) : (
        <>
          <PacePanel everyYear={data} hidden={privacyMode} />
          <YearsTable everyYear={data} hidden={privacyMode} />
        </>
      )}

      <p className="mx-1 mt-1 text-small text-fg-label">
        Every number is an aggregate. No donor is named on this page.
      </p>
    </div>
  )
}
