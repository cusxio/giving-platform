import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import * as v from 'valibot'

import { config } from '#/core/brand'
import { funds } from '#/core/brand/funds'
import { clientTz, now } from '#/core/date'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { availableYearsQuery, giftsQuery } from '#/modules/history'

import { GiftsEmpty } from './-components/gifts-empty'
import { FundChips, YearSegments } from './-components/gifts-filters'
import { GiftsList } from './-components/gifts-list'
import { giftsView } from './-components/gifts-view'

// A year outside these bounds is read as no year, so it never reaches the server.
const year = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(2000),
  v.check((value) => value <= now(clientTz).getFullYear() + 1),
)
const searchSchema = v.object({
  fund: v.optional(v.picklist(funds)),
  page: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(2))),
  year: v.optional(v.union([year, v.literal('all')])),
})
type GiftsSearch = v.InferOutput<typeof searchSchema>

/** Each field is read on its own, so one bad value doesn't drop the others. */
function parseSearch(search: Record<string, unknown>): GiftsSearch {
  const pick = <K extends keyof GiftsSearch>(key: K) => {
    const parsed = v.safeParse(searchSchema.entries[key], search[key])
    return parsed.success ? (parsed.output as GiftsSearch[K]) : undefined
  }
  return { fund: pick('fund'), page: pick('page'), year: pick('year') }
}

/** The years a donor can pick, newest first, with every year when there is more than one. */
function yearChoices(currentYear: number, dataYears: readonly number[]) {
  const years = [...new Set([currentYear, ...dataYears])]
  years.sort((a, b) => b - a)
  return years.length > 1 ? [...years, 'all' as const] : years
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
    const years: readonly (number | 'all')[] = yearChoices(currentYear, dataYears)
    if (!years.includes(effectiveYear) || deps.year === currentYear) {
      throw redirect({
        replace: true,
        search: (prev) => ({ ...prev, page: undefined, year: undefined }),
        to: '/transactions',
      })
    }
    await gifts
    return { currentYear, years }
  },
})

function RouteComponent() {
  const { fund, page = 1 } = Route.useSearch()
  const { currentYear, years } = Route.useLoaderData()
  const { year = currentYear } = Route.useLoaderDeps()
  const {
    user: { id: userId, journey },
    userSettings: { privacyMode },
  } = useAuthUser()
  const { data: gifts } = useSuspenseQueryDeferred(giftsQuery(userId, journey, year))

  const neverGave = years.length === 1 && gifts.length === 0

  return (
    <div className="mx-auto flex w-full max-w-118 flex-col">
      <header className="flex animate-rise flex-col gap-0.5 pt-4 pb-5">
        <h1 className="text-[28px] font-medium tracking-[-0.02em]">Gifts</h1>
        {neverGave && <p className="text-fg-secondary">No gifts yet</p>}
      </header>
      {neverGave ? (
        <GiftsEmpty />
      ) : (
        <>
          <YearSegments year={year} years={years} />
          <FundChips fund={fund} />
          <GiftsList
            fund={fund}
            privacyMode={privacyMode}
            view={giftsView(gifts, fund, page)}
            year={year}
          />
        </>
      )}
      <Outlet />
    </div>
  )
}
