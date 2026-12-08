import { QueryClient, QueryClientProvider, queryOptions } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { currentUserQuery } from '#/modules/account'
import type * as AnalyticsModule from '#/modules/analytics'
import type { EveryYear } from '#/modules/analytics'

const everyYear: EveryYear = {
  firstDay: '2024-01-03',
  firstYear: 2024,
  kpis: {
    bestFullYear: { received: 1200, year: 2025 },
    growth: { from: 2024, rate: 0.2, to: 2025 },
    received: { gifts: 30, received: 3190 },
    thisYear: { change: { kind: 'against', prior: 900 }, received: 990 },
  },
  pace: {
    lastWeek: 45,
    points: [
      { cumulative: 800, week: 45, weekly: 20, year: 2024 },
      { cumulative: 1000, week: 52, weekly: 30, year: 2024 },
      { cumulative: 900, week: 45, weekly: 25, year: 2025 },
      { cumulative: 1200, week: 52, weekly: 40, year: 2025 },
      { cumulative: 990, week: 45, weekly: 35, year: 2026 },
    ],
    thisWeek: { days: 6, lastYear: 25 },
  },
  today: '2026-11-10',
  year: 2026,
  years: [
    {
      change: { kind: 'against', prior: 900 },
      donors: 6,
      gifts: 10,
      median: 50.5,
      received: 990,
      year: 2026,
    },
    {
      change: { kind: 'against', prior: 1000 },
      donors: 12,
      gifts: 12,
      median: 60,
      received: 1200,
      year: 2025,
    },
    { change: { kind: 'first-year' }, donors: 5, gifts: 8, median: 40, received: 1000, year: 2024 },
  ],
}

vi.mock<typeof AnalyticsModule>(import('#/modules/analytics'), async (actual) => {
  const module = await actual()
  return {
    ...module,
    everyYearQuery: () =>
      queryOptions({ ...module.everyYearQuery(), queryFn: () => Promise.resolve(everyYear) }),
  }
})

const { Route } = await import('./index')

const loader = Route.options.loader as (options: { context: unknown }) => Promise<unknown>
const Page = Route.options.component as () => React.ReactNode

async function firstRender(privacyMode: boolean) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(currentUserQuery().queryKey, {
    type: 'SUCCESS',
    value: { userSettings: { privacyMode } },
  } as never)
  await loader({ context: { queryClient } })
  return renderToString(
    createElement(QueryClientProvider, { client: queryClient }, createElement(Page)),
  )
}

const text = (html: string) => html.replaceAll(/<[^>]*>/gu, ' ').replaceAll('&nbsp;', ' ')

describe('the every year tab', () => {
  it('draws the totals and this year against the same days of last year', async () => {
    expect.hasAssertions()

    const page = text(await firstRender(false))

    expect(page).toContain('All donors, every year since 2024.')
    expect(page).toContain('Received since 2024')
    expect(page).toContain('2026 is 10% ahead of the same days of 2025')
  })

  it('draws every year running from 1 January, with this year as a line', async () => {
    expect.hasAssertions()

    const html = await firstRender(false)

    expect(html).toMatch(
      /<svg aria-label="Running total of gifts by week, one line per year from 2024 to 2026/u,
    )
  })

  it('dashes the gifts and donors of a year under 10 donors', async () => {
    expect.hasAssertions()

    const page = text(await firstRender(false))

    expect(page).toContain('First year')
    expect(page).toContain('— under 10')
  })

  it('shows no amount while amounts are hidden', async () => {
    expect.hasAssertions()

    const page = text(await firstRender(true))

    expect(page).toContain('RM\u00A0•••')
    expect(page).not.toMatch(/RM\s?\d/u)
  })
})
