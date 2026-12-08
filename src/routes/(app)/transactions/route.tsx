import { Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import * as v from 'valibot'

import { Page, PageHead } from '#/components/page'
import { config } from '#/core/brand'
import { funds } from '#/core/brand/funds'
import { clientTz, now } from '#/core/date'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { availableYearsQuery, giftsQuery } from '#/modules/history'

import { GiftsEmpty } from './-components/gifts-empty'
import { GiftsTools } from './-components/gifts-filters'
import { GiftsList } from './-components/gifts-list'
import { giftsView } from './-components/gifts-view'

// A year outside these bounds is read as no year, so it never reaches the server.
const year = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(2000),
  v.check((value) => value <= now(clientTz).getFullYear() + 1),
)
const searchSchema = v.object({ fund: v.optional(v.picklist(funds)), year: v.optional(year) })
type GiftsSearch = v.InferOutput<typeof searchSchema>

/** Each field is read on its own, so one bad value doesn't drop the others. */
function parseSearch(search: Record<string, unknown>): GiftsSearch {
  const pick = <K extends keyof GiftsSearch>(key: K) => {
    const parsed = v.safeParse(searchSchema.entries[key], search[key])
    return parsed.success ? (parsed.output as GiftsSearch[K]) : undefined
  }
  return { fund: pick('fund'), year: pick('year') }
}

/** This year and every year with a gift that went through, newest first. */
function yearChoices(currentYear: number, dataYears: readonly number[]) {
  const years = [...new Set([currentYear, ...dataYears])]
  years.sort((a, b) => b - a)
  return years
}

export const Route = createFileRoute('/(app)/transactions')({
  validateSearch: (search): GiftsSearch => parseSearch(search),

  loaderDeps: ({ search }) => ({ year: search.year }),

  component: RouteComponent,

  head: () => ({ meta: [{ title: `Gifts · ${config.entity}` }] }),

  async loader({ context, deps }) {
    const { id: userId, journey } = context.user
    const currentYear = now(clientTz).getFullYear()
    const effectiveYear = deps.year ?? currentYear

    const gifts = context.queryClient.query({
      ...giftsQuery(userId, journey, effectiveYear),
      staleTime: 'static',
    })
    gifts.catch(() => {})
    const dataYears = await context.queryClient.query({
      ...availableYearsQuery(userId, journey),
      staleTime: 'static',
    })
    const years = yearChoices(currentYear, dataYears)
    if (!years.includes(effectiveYear) || deps.year === currentYear) {
      throw redirect({
        replace: true,
        search: (prev) => ({ ...prev, year: undefined }),
        to: '/transactions',
      })
    }
    await gifts
    return { currentYear, years }
  },
})

function RouteComponent() {
  const { fund } = Route.useSearch()
  const { currentYear, years } = Route.useLoaderData()
  const { year = currentYear } = Route.useLoaderDeps()
  const {
    user: { id: userId, journey },
    userSettings: { privacyMode },
  } = useAuthUser()
  const { data: gifts } = useSuspenseQueryDeferred(giftsQuery(userId, journey, year))
  const navigate = useNavigate({ from: Route.fullPath })

  // Nothing moves on a pick: the list is redrawn in place and the page keeps its scroll.
  const pick = (next: GiftsSearch) => {
    void navigate({ replace: true, resetScroll: false, search: (prev) => ({ ...prev, ...next }) })
  }
  const neverGave = years.length === 1 && gifts.length === 0

  return (
    <Page className="gifts" width="mid">
      <PageHead title="Gifts" />
      {neverGave ? (
        <GiftsEmpty />
      ) : (
        <>
          <GiftsTools
            fund={fund}
            onFund={(next) => {
              pick({ fund: next })
            }}
            onYear={(next) => {
              pick({ year: next === currentYear ? undefined : next })
            }}
            year={year}
            years={years}
          />
          <GiftsList
            current={year === currentYear}
            fund={fund}
            privacyMode={privacyMode}
            view={giftsView(gifts, fund)}
            year={year}
          />
        </>
      )}
      <Outlet />
    </Page>
  )
}
