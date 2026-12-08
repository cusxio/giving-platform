import { Link, Outlet, createFileRoute } from '@tanstack/react-router'

import { PrivacyEye } from '#/components/ui/privacy-eye'
import { config } from '#/core/brand'
import { useAuthUser } from '#/modules/account'
import { cx } from '#/styles/cx'

export const Route = createFileRoute('/(app)/(su)/analytics')({
  component: RouteComponent,
  head: () => ({ meta: [{ title: `Analytics · ${config.entity}` }] }),
})

const segment = cx(
  'flex h-11 press items-center rounded-full px-4 text-[14px] font-medium text-fg-secondary transition-colors duration-160 hover:text-fg',
  'data-[status=active]:bg-raised data-[status=active]:text-fg',
)

function RouteComponent() {
  const { privacyMode } = useAuthUser().userSettings
  return (
    <div className="flex flex-col pb-4">
      <header className="flex animate-rise flex-wrap items-end justify-between gap-4 px-1 pt-7 pb-6">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em]">Analytics</h1>
        <div className="flex items-center gap-2.5">
          <nav
            aria-label="Analytics views"
            className="flex gap-0.5 rounded-full border border-hairline bg-surface p-1"
          >
            <Link
              activeOptions={{ exact: true, includeSearch: false }}
              className={segment}
              to="/analytics"
            >
              Every year
            </Link>
            <Link
              activeOptions={{ includeSearch: false }}
              className={segment}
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
