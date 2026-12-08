import { QueryClient, queryOptions } from '@tanstack/react-query'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
  isRedirect,
} from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { clientTz, now } from '#/core/date'
import type * as History from '#/modules/history'

import type * as RunningChart from './-components/running-chart'

type Year = number | 'all'
type Overview = History.Overview

const server = vi.hoisted(() => ({
  getOverview: vi.fn<(year: Year | undefined) => Promise<unknown>>(),
}))

vi.mock<typeof History>(import('#/modules/history'), async (actual) => {
  const history = await actual()
  return {
    ...history,
    overviewQuery: (userId, journey, year) =>
      queryOptions({
        ...history.overviewQuery(userId, journey, year),
        queryFn: () => server.getOverview(year) as never,
      }),
  }
})

const chartCode = vi.hoisted(() => ({ loaded: false }))

vi.mock<typeof RunningChart>(import('./-components/running-chart'), async (actual) => {
  chartCode.loaded = true
  return actual()
})

const { Route } = await import('./route')
const { ByFund } = await import('./-components/by-fund')
const { AllYearsHero, YearHero } = await import('./-components/overview-hero')
const { MonthBars } = await import('./-components/month-bars')
const { RecentGifts } = await import('./-components/recent-gifts')

interface Search {
  readonly year?: Year
}
const validateSearch = Route.options.validateSearch as (search: Record<string, unknown>) => Search
const loaderDeps = Route.options.loaderDeps as (options: { search: Search }) => Search
const loader = Route.options.loader as (options: {
  context: unknown
  deps: Search
}) => Promise<unknown>

const thisYear = now(clientTz).getFullYear()
const toOverview = { replace: true, search: { year: undefined }, to: '/overview' }

const month = (index: number, total: number, prior: number | null) => ({
  funds: total > 0 ? [{ amount: total, fundName: 'Tithe' }] : [],
  month: index,
  prior,
  running: false,
  total,
})
const yearHero: Extract<Overview['hero'], { kind: 'year' }> = {
  against: { sameDay: true, total: 975.5, year: 2025 },
  kind: 'year',
  months: Array.from({ length: 12 }, (_, i) => month(i, i < 3 ? 1234.5 : 0, i < 3 ? 800 : null)),
  monthsGiven: { count: 3, everyMonth: true, given: Array.from({ length: 12 }, (_, i) => i < 3) },
  ongoing: true,
  running: {
    days: 365,
    lastYear: [{ day: 3, total: 800 }],
    thisYear: [{ day: 5, total: 3703.5 }],
    today: 80,
  },
  total: 3703.5,
  year: 2026,
}
const allHero: Extract<Overview['hero'], { kind: 'all' }> = {
  kind: 'all',
  since: new Date('2024-12-01T00:00:00Z'),
  total: 4679,
  years: [
    { funds: [{ amount: 3703.5, fundName: 'Tithe' }], total: 3703.5, year: 2026 },
    { funds: [{ amount: 975.5, fundName: 'Offering' }], total: 975.5, year: 2025 },
  ],
}

function overview(years: number[], defaultYear: number, year: Year = defaultYear) {
  return {
    defaultYear,
    everGave: years.some((listed) => listed !== thisYear) || years.length > 1,
    expiringCard: null,
    funds: [],
    giveAgain: null,
    hero: yearHero,
    notice: null,
    recent: [],
    year,
    years,
  }
}

function given(answer: (year: Year | undefined) => Promise<unknown>) {
  server.getOverview.mockReset().mockImplementation(answer)
}

function load(search: Record<string, unknown>) {
  const context = { queryClient: new QueryClient(), user: { id: 7, journey: 'migrate' } }
  return loader({ context, deps: loaderDeps({ search: validateSearch(search) }) })
}

async function redirectOf(loading: Promise<unknown>) {
  const thrown = await loading.then(
    () => null,
    (error: unknown) => error,
  )
  return isRedirect(thrown) ? thrown.options : thrown
}

describe('the overview loader', () => {
  it('asks the server for the year in the address, and for none without one', async () => {
    expect.hasAssertions()
    given(() => Promise.resolve(overview([thisYear, thisYear - 1], thisYear)))

    await expect(load({})).resolves.toStrictEqual({
      year: thisYear,
      years: ['all', thisYear, thisYear - 1],
    })
    await load({ year: thisYear - 1 })

    expect(server.getOverview.mock.calls).toStrictEqual([[undefined], [thisYear - 1]])
  })

  it('leaves the chart code for the donor to reach for', async () => {
    expect.hasAssertions()
    given(() => Promise.resolve(overview([thisYear], thisYear)))

    await load({})

    expect(chartCode.loaded).toBe(false)
  })

  it.each<[string, Record<string, unknown>, Year | undefined]>([
    ['an unreadable year', { year: 'soon' }, undefined],
    ['a year before 2000', { year: 1999 }, undefined],
    ['a year after next year', { year: thisYear + 2 }, undefined],
    ['a fractional year', { year: thisYear - 0.5 }, undefined],
    ['next year', { year: thisYear + 1 }, thisYear + 1],
    ['all years', { year: 'all' }, 'all'],
  ])('reads %s', (_case, search, year) => {
    expect.hasAssertions()

    expect(validateSearch(search)).toStrictEqual({ year })
  })

  it.each<[string, Year, number[], number]>([
    ['the year the page opens on', thisYear, [thisYear, thisYear - 1], thisYear],
    ['last year while the page opens on it', thisYear - 1, [thisYear, thisYear - 1], thisYear - 1],
    ['a past year without a gift', thisYear - 5, [thisYear, thisYear - 1], thisYear],
    ['all years before a first gift', 'all', [thisYear], thisYear],
  ])('sends %s to the plain address', async (_case, year, years, defaultYear) => {
    expect.hasAssertions()
    given(() =>
      Promise.resolve({ ...overview(years, defaultYear, year), everGave: year !== 'all' }),
    )

    await expect(redirectOf(load({ year }))).resolves.toMatchObject(toOverview)
  })

  it('keeps next year, so January can open the new year before its first gift', async () => {
    expect.hasAssertions()
    given((year) => Promise.resolve(overview([thisYear, thisYear - 1], thisYear - 1, year)))

    await expect(load({ year: thisYear + 1 })).resolves.toStrictEqual({
      year: thisYear + 1,
      years: ['all', thisYear + 1, thisYear, thisYear - 1],
    })
  })

  it('fails with the overview read', async () => {
    expect.hasAssertions()
    given(() => Promise.reject(new Error('overview failed')))

    await expect(load({ year: thisYear - 1 })).rejects.toThrow('overview failed')
  })
})

const visibleText = (html: string) => html.replaceAll(/<[^>]*>/gu, ' ').replaceAll(/\s+/gu, ' ')
const labels = (html: string) =>
  [...html.matchAll(/aria-label="(?<label>[^"]*)"/gu)].map((m) => m.groups?.label ?? '')

/** Renders links, which need a router, on a bare one at `/`. */
async function withRouter(element: ReactElement) {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ['/'] }),
    routeTree: createRootRoute({ component: () => element }),
  })
  await router.load()
  return renderToString(createElement(RouterProvider, { router }))
}

const gift = (status: Overview['recent'][number]['status']) => ({
  amount: 210.5,
  createdAt: new Date('2026-11-13T02:00:00Z'),
  funds: ['Offering', 'Tithe'],
  id: `T-${status}`,
  status,
})

const noop = () => {}

function renderAmounts(hidden: boolean) {
  return withRouter(
    createElement('div', null, [
      createElement(YearHero, {
        hero: yearHero,
        hidden,
        key: 'year',
        onView: noop,
        view: 'months',
      }),
      // January picked, as after a tap.
      createElement(MonthBars, { hero: yearHero, hidden, key: 'bars', month: 0, onMonth: noop }),
      createElement(AllYearsHero, { hero: allHero, hidden, key: 'all', onYear: noop }),
      createElement(ByFund, {
        funds: [{ amount: 3703.5, fundName: 'Tithe', share: 1 }],
        hidden,
        key: 'funds',
      }),
      createElement(RecentGifts, { gifts: [gift('success')], hidden, key: 'recent' }),
    ]),
  )
}

describe('the overview', () => {
  it('shows the year to the sen and names the picked month against the year before', async () => {
    expect.hasAssertions()

    const text = visibleText(await renderAmounts(false))

    expect(text).toContain('Given in 2026 so far RM 3,703.50')
    expect(text).toMatch(/January 2026 Tithe RM 1,234\.50? January 2025 ?: RM 800/u)
  })

  it('hides every amount and keeps the shapes when amounts are hidden', async () => {
    expect.hasAssertions()

    const html = await renderAmounts(true)

    expect(visibleText(html)).not.toMatch(/\d,\d{3}|RM\s?\d|\d%/u)
    expect(labels(html).filter((label) => /RM\s?\d|\d,\d{3}/u.test(label))).toStrictEqual([])
    expect(html).toContain('RM •••')
    expect(html).toMatch(/class="[^"]*bg-fund-tithe[^"]*" style="width:100(?:\.0)?%"/u)
  })

  it('marks each month as a pressable bar, and an empty month as disabled', async () => {
    expect.hasAssertions()

    const html = await renderAmounts(false)

    expect(html).toContain('aria-label="January 2026" aria-pressed="true" data-act="ov-month"')
    expect(html).toMatch(
      /aria-label="April 2026" aria-pressed="false" data-act="ov-month" data-v="3" disabled/u,
    )
  })
})

const recentText = async (status: Overview['recent'][number]['status']) =>
  withRouter(createElement(RecentGifts, { gifts: [gift(status)], hidden: false }))

describe('the recent gifts', () => {
  it('names a gift by its funds and link it to its page', async () => {
    expect.hasAssertions()

    const html = await recentText('success')

    expect(visibleText(html)).toContain('Offering, Tithe')
    expect(html).toContain('href="/transactions/T-success"')
    expect(visibleText(html)).not.toContain('Went through')
  })

  it.each([
    ['failed', 'missed', 'Didn’t go through'],
    ['pending', 'confirming', 'Being confirmed'],
    ['refunded', 'refunded', 'Refunded'],
  ] as const)('marks a %s gift and says so', async (status, tone, words) => {
    expect.hasAssertions()

    const html = await recentText(status)

    expect(html).toContain(`class="g-row ${tone}"`)
    expect(visibleText(html)).toContain(words)
  })
})
