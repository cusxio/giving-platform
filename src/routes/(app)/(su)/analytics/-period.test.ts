import { QueryClient, QueryClientProvider, queryOptions } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { currentUserQuery } from '#/modules/account'
import type * as AnalyticsModule from '#/modules/analytics'
import type { Analytics } from '#/modules/analytics'

const analytics: Analytics = {
  attention: {
    held: 1,
    payments: [
      { id: 'TRCPTHELD0001', startedAt: new Date('2026-11-09T08:40:00Z'), status: 'held' },
    ],
    stalePending: 0,
  },
  compare: { end: '2025-11-10', start: '2025-01-01' },
  donors: {
    change: { less: 3, more: 5, same: 4 },
    gaveAgain: {
      firstTime: { gaveAgain: 2, of: 3 },
      repeat: null,
      window: { end: '2025-11-10', start: '2024-11-11' },
    },
    nextGift: { prior: { gifts: 3, medianDays: 40 }, value: { gifts: 12, medianDays: 28 } },
    notYet: 7,
    regular: { donors: 4, minMonths: 6, shareOfMoney: 0.71 },
    secondGift: {
      prior: { gaveAgain: 1, of: 4 },
      value: { gaveAgain: 9, of: 12 },
      window: { end: '2026-08-12', start: '2025-08-13' },
    },
    segments: { cameBack: 1, new: 2, returning: 12 },
  },
  funds: [
    { amount: 1234.5, fundName: 'Tithe', gifts: 14, guest: 100, prior: 400, signedIn: 1134.5 },
  ],
  giftSizes: [
    { amount: 1234.5, band: '500-999', gifts: 14, priorAmount: 0, priorGifts: 0 },
    { amount: 0, band: 'under-50', gifts: 0, priorAmount: 30, priorGifts: 1 },
  ],
  kpis: {
    donors: { prior: 10, value: 15 },
    gaveAgain: { prior: null, value: { gaveAgain: 2, of: 3 } },
    gifts: { prior: 3, value: 14 },
    medianGift: { prior: 100, value: 125 },
    received: { prior: 400, value: 1234.5 },
  },
  monthly: [{ amount: 1234.5, fundName: 'Tithe', month: '2026-03' }],
  monthlyLastYear: [{ amount: 400, month: '2026-03' }],
  payments: [
    { cancelled: 1, failed: 1, held: 1, method: 'CC', pending: 0, refunded: 0, succeeded: 14 },
  ],
  period: { end: '2026-11-10', start: '2026-01-01' },
  signedInGuest: { guest: { amount: 100, gifts: 1 }, user: { amount: 1134.5, gifts: 13 } },
  today: '2026-11-10',
  whenPeopleGive: [{ block: 3, gifts: 14, weekday: 7 }],
}

vi.mock<typeof AnalyticsModule>(import('#/modules/analytics'), async (actual) => {
  const module = await actual()
  return {
    ...module,
    analyticsQuery: (search) =>
      queryOptions({ ...module.analyticsQuery(search), queryFn: () => Promise.resolve(analytics) }),
  }
})

const { Route } = await import('./period')

const loader = Route.options.loader as (options: {
  context: unknown
  deps: unknown
}) => Promise<unknown>
const Page = Route.options.component as () => React.ReactNode
const DEPS = { end: undefined, start: undefined }

vi.spyOn(Route, 'useSearch').mockReturnValue(DEPS)

async function firstRender(privacyMode: boolean) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(currentUserQuery().queryKey, {
    type: 'SUCCESS',
    value: { userSettings: { privacyMode } },
  } as never)
  await loader({ context: { queryClient }, deps: DEPS })
  const html = renderToString(
    createElement(QueryClientProvider, { client: queryClient }, createElement(Page)),
  )
  return html.replaceAll(/<[^>]*>/gu, ' ').replaceAll('&nbsp;', ' ')
}

describe('the period tab', () => {
  it('names the period and the same days a year earlier', async () => {
    expect.hasAssertions()

    const page = await firstRender(false)

    expect(page).toContain(
      'All donors, 1 Jan to 10 Nov 2026, compared with the same days a year earlier, 1 Jan to 10 Nov 2025.',
    )
    expect(page).toContain('1 payment needs a look')
    expect(page).toContain('TRCPTHELD0001')
  })

  it('reads each section once the loader has run, with no donor named', async () => {
    expect.hasAssertions()

    const page = await firstRender(false)

    expect(page).toContain('Gifts of RM 500 or more are 100% of gifts and 100% of the money.')
    expect(page).toContain('Gave again within 12 months: 2 of 3 donors.')
    expect(page).toContain('Signed-in donors gave 92% of the money, in 93% of the gifts.')
    expect(page).toContain('Every number is an aggregate. No donor is named on this page.')
  })

  it('dashes a donor group under 10', async () => {
    expect.hasAssertions()

    const page = await firstRender(false)

    expect(page).toMatch(/Returning\s+12/u)
    expect(page).toMatch(/New\s+— under 10/u)
  })

  it('reads how new donors gave again, and the days between gifts', async () => {
    expect.hasAssertions()

    const page = await firstRender(false)

    expect(page).toMatch(/Second gift within 90 days of a first\s+75%\s+9 of 12 new donors\s+Time/u)
    expect(page).toMatch(
      /Time to the next gift\s+28 days\s+Half of repeat gifts came sooner\s+Gave again/u,
    )
    expect(page).toContain(
      'New donors are those whose first gift came from 13 Aug 2025 to 12 Aug 2026',
    )
  })

  it('shows no amount while amounts are hidden, only the gift-size bands', async () => {
    expect.hasAssertions()

    const page = await firstRender(true)
    const withoutBands = page.replaceAll(/Under RM [\d,]+|RM [\d,]+ (?:to [\d,]+|or more)/gu, '')

    expect(page).toContain('RM •••')
    expect(withoutBands).not.toMatch(/RM\s?\d/u)
  })
})
