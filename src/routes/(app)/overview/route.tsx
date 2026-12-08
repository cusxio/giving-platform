import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import * as v from 'valibot'

import { HeartIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { PrivacyEye } from '#/components/ui/privacy-eye'
import { config } from '#/core/brand'
import { clientTz, now } from '#/core/date'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { availableYearsQuery, overviewQuery } from '#/modules/history'
import { cx } from '#/styles/cx'

import { GreetUser } from './-components/greet-user'
import { heroCharts } from './-components/load-hero-charts'
import { OverviewEmpty } from './-components/overview-empty'
import { OverviewFunds } from './-components/overview-funds'
import { OverviewGiveAgain } from './-components/overview-give-again'
import { OverviewHero } from './-components/overview-hero'
import { FailedGiftNotice, OverviewNotices } from './-components/overview-notices'
import { OverviewRecent } from './-components/overview-recent'
import { AllYearsRhythm, OverviewRhythm } from './-components/overview-rhythm'
import { fundsScope, periodWords } from './-components/overview-text'
import { OverviewWelcome } from './-components/overview-welcome'
import { PeriodControl } from './-components/period-control'

// A year outside these bounds is read as no year, so it never reaches the server.
const year = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(2000),
  v.check((value) => value <= now(clientTz).getFullYear() + 1),
)
const searchSchema = v.object({ year: v.optional(v.union([year, v.literal('all')])) })

export const Route = createFileRoute('/(app)/overview')({
  validateSearch(search): v.InferOutput<typeof searchSchema> {
    const parseResult = v.safeParse(searchSchema, search)

    if (!parseResult.success) {
      return { year: undefined }
    }

    return { year: parseResult.output.year }
  },

  loaderDeps: ({ search }) => ({ year: search.year }),

  component: RouteComponent,

  head: () => ({ meta: [{ title: `Overview · ${config.entity}` }] }),

  async loader({ context, deps }) {
    const { user, queryClient } = context
    const { id: userId, journey } = user

    const currentCalendarYear = now(clientTz).getFullYear()
    const requestedYear = deps.year
    const effectiveYear = requestedYear ?? currentCalendarYear

    const ready = Promise.all([
      queryClient.query({ ...overviewQuery(userId, journey, effectiveYear), staleTime: 'static' }),
      heroCharts.load(),
    ])
    ready.catch(() => {})

    const dataYears = await queryClient.query({
      ...availableYearsQuery(userId, journey),
      staleTime: 'static',
    })

    const sortedYears = [...new Set([currentCalendarYear, ...dataYears])]
    sortedYears.sort((a, b) => b - a)

    const availableYears: ('all' | number)[] =
      dataYears.length > 1 ? ['all', ...sortedYears] : sortedYears

    if (!availableYears.includes(effectiveYear) || requestedYear === currentCalendarYear) {
      throw redirect({ replace: true, search: { year: undefined }, to: '/overview' })
    }

    await ready

    return {
      hasZeroTransactions: dataYears.length === 0,
      year: effectiveYear,
      years: availableYears,
    }
  },
})

function RouteComponent() {
  const { year, years, hasZeroTransactions } = Route.useLoaderData()
  const {
    user,
    userSettings: { privacyMode },
  } = useAuthUser()

  const {
    data: { funds, giveAgain, hero, notices, recent, rhythm },
  } = useSuspenseQueryDeferred(overviewQuery(user.id, user.journey, year))

  const today = now(clientTz)

  if (hasZeroTransactions) {
    return (
      <div className="mx-auto flex w-full max-w-140 flex-col gap-3 pt-2 pb-4 lg:gap-4 lg:pt-14">
        {notices.failedGift && <FailedGiftNotice gift={notices.failedGift} />}
        <OverviewWelcome firstName={user.firstName} />
      </div>
    )
  }

  const period = periodWords(hero)

  return (
    <div className="flex flex-col gap-3 pb-4 lg:gap-4">
      <div className="flex animate-rise flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between lg:gap-4 lg:px-1 lg:pt-7 lg:pb-2">
        <GreetUser className="px-1 pb-2 lg:p-0" user={user} />
        <div className="flex items-center gap-2.5">
          {years.includes('all') && (
            <PeriodControl className="flex-1 lg:flex-none" currentYear={today.getFullYear()} />
          )}
          <PrivacyEye act="ov-eye" privacyMode={privacyMode} />
          <Link className={cx(buttonVariants.main, 'max-lg:hidden')} to="/">
            <HeartIcon />
            Give
          </Link>
        </div>
      </div>

      <OverviewNotices notices={notices} today={today} />

      {recent.length > 0 ? (
        <>
          <div className="flex flex-wrap gap-3 lg:gap-4">
            <OverviewHero className="flex-[999_1_35rem]" hero={hero} privacyMode={privacyMode} />
            <div className="flex min-w-0 flex-[1_1_18rem] flex-col gap-3 lg:gap-4">
              {giveAgain && <OverviewGiveAgain gift={giveAgain} privacyMode={privacyMode} />}
              <OverviewFunds
                funds={funds}
                period={period}
                privacyMode={privacyMode}
                scope={fundsScope(hero)}
              />
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(22.5rem,100%),1fr))] items-start gap-3 lg:gap-4">
            {rhythm.kind === 'all' && (
              <AllYearsRhythm period={period} privacyMode={privacyMode} rhythm={rhythm} />
            )}
            {rhythm.kind === 'year' && typeof year === 'number' && (
              <OverviewRhythm
                period={period}
                privacyMode={privacyMode}
                rhythm={rhythm}
                year={year}
              />
            )}
            <OverviewRecent privacyMode={privacyMode} recent={recent} />
          </div>
        </>
      ) : (
        typeof year === 'number' && <OverviewEmpty year={year} />
      )}
    </div>
  )
}
