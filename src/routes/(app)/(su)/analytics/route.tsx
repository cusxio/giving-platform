import { Link, Outlet, createFileRoute } from '@tanstack/react-router'

import { PrivacyEye } from '#/components/ui/privacy-eye'
import { config } from '#/core/brand'
import { useAuthUser } from '#/modules/account'
import { cx } from '#/styles/cx'

export const Route = createFileRoute('/(app)/(su)/analytics')({
  component: RouteComponent,
  head: () => ({ meta: [{ title: `Analytics · ${config.entity}` }] }),
})

/** The lit view changes at once, as the view switch is a navigation. Only the hover colour fades in. */
const view = cx(
  'flex h-11 press items-center rounded-full px-4 text-small font-medium text-fg-secondary hover:text-fg hover:[transition:color_160ms_var(--ease-out),transform_120ms_var(--ease-out)]',
  'data-[status=active]:bg-raised data-[status=active]:text-fg',
)

function RouteComponent() {
  const { privacyMode } = useAuthUser().userSettings
  return (
    <div className="page an flex flex-col pb-4">
      <header className="head flex-row flex-wrap items-end justify-between gap-4 px-1 pt-8 pb-6">
        <h1 className="text-display">Analytics</h1>
        <div className="flex items-center gap-3">
          <nav
            aria-label="Analytics views"
            className="flex gap-0.5 rounded-full bg-surface p-1 shadow-edge"
          >
            <Link
              activeOptions={{ exact: true, includeSearch: false }}
              className={view}
              data-an="years"
              to="/analytics"
            >
              Every year
            </Link>
            <Link
              activeOptions={{ includeSearch: false }}
              className={view}
              data-an="period"
              search={{ end: undefined, start: undefined }}
              to="/analytics/period"
            >
              Period
            </Link>
          </nav>
          <PrivacyEye act="an-eye" privacyMode={privacyMode} />
        </div>
      </header>
      <Outlet />
    </div>
  )
}
