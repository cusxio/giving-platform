import { describe, expect, it } from 'vitest'

import type { OverviewRows } from './overview'
import { defaultYear, getYearDateRange, giftScopeFor, summarizeOverview } from './overview'

const kl = (local: string) => new Date(`${local}+08:00`)

const NOW = kl('2026-03-10T21:00:00')

function gift(local: string, items: Record<string, number>) {
  const transactionId = `T ${local}`
  const giftAmount = Object.values(items).reduce((sum, amount) => sum + amount, 0)
  return Object.entries(items).map(([fundName, amount]) => ({
    amount,
    createdAt: kl(local),
    fundName,
    giftAmount,
    transactionId,
  }))
}

type Status = 'cancelled' | 'failed' | 'held' | 'pending' | 'refunded' | 'success'

function newest(local: string, status: Status, funds: Record<string, number>[] = []) {
  const rows = funds.length > 0 ? funds : [{ Tithe: 15_000 }, { Mission: 5000 }]
  return rows.flatMap((items) =>
    Object.entries(items).map(([fundName, amount]) => ({
      amount,
      createdAt: kl(local),
      fundName,
      giftAmount: 20_000,
      status,
    })),
  )
}

function yearHeroOf(overview: ReturnType<typeof summarizeOverview>) {
  if (overview.hero.kind !== 'year') {
    throw new Error('expected the year hero')
  }
  return overview.hero
}

function allHeroOf(overview: ReturnType<typeof summarizeOverview>) {
  if (overview.hero.kind !== 'all') {
    throw new Error('expected the all-years hero')
  }
  return overview.hero
}

const empty: OverviewRows = {
  cards: [],
  giftItems: [],
  newestAny: [],
  newestSuccess: [],
  recent: [],
  successYears: [],
}
const rows = (overrides: Partial<OverviewRows>): OverviewRows => ({ ...empty, ...overrides })

const card = (cardExp: string) => ({ cardExp, cardNoMask: '411111******4242', cardType: 'VISA' })

describe('the year the overview opens on', () => {
  it.each([
    ['this year once it has a gift', [2025, 2026], 2026],
    ['last year while this year has none (the January rule)', [2024, 2025], 2025],
    ['this year when last year has none either', [2023], 2026],
    ['this year for a donor who never gave', [], 2026],
  ])('is %s', (_case, successYears, year) => {
    expect.hasAssertions()

    expect(defaultYear(successYears, 2026)).toBe(year)
  })

  it('lists this year and every year with a gift, newest first', () => {
    expect.hasAssertions()

    const overview = summarizeOverview(2025, rows({ successYears: [2023, 2025] }), NOW)

    expect(overview.years).toStrictEqual([2026, 2025, 2023])
    expect(overview.defaultYear).toBe(2025)
    expect(overview.everGave).toBe(true)
    expect(summarizeOverview(2026, empty, NOW).everGave).toBe(false)
  })
})

describe('the year hero', () => {
  const giftItems = [
    ...gift('2025-01-05T10:00:00', { Tithe: 10_000 }),
    ...gift('2025-03-10T23:30:00', { Tithe: 2000 }),
    ...gift('2025-03-11T00:30:00', { Tithe: 4000 }),
    ...gift('2025-12-31T23:59:00', { Offering: 1000 }),
    ...gift('2026-01-01T23:59:00', { Offering: 5000, Tithe: 30_000 }),
    ...gift('2026-03-10T08:00:00', { Mission: 5050 }),
  ]
  const successYears = [2025, 2026]

  it("compares this year so far with last year's total by the same date", () => {
    expect.hasAssertions()

    const hero = yearHeroOf(summarizeOverview(2026, rows({ giftItems, successYears }), NOW))

    expect(hero).toMatchObject({
      against: { sameDay: true, total: 120, year: 2025 },
      ongoing: true,
      total: 400.5,
      year: 2026,
    })
  })

  it('compares a past year with the whole year before', () => {
    expect.hasAssertions()

    const hero = yearHeroOf(
      summarizeOverview(2026, rows({ giftItems, successYears }), kl('2027-02-01T10:00:00')),
    )

    expect(hero).toMatchObject({ against: { sameDay: false, total: 170, year: 2025 } })
    expect(hero.ongoing).toBe(false)
  })

  it('has no comparison when nothing was given the year before', () => {
    expect.hasAssertions()

    const hero = yearHeroOf(summarizeOverview(2025, rows({ giftItems, successYears }), NOW))

    expect(hero.against).toBeNull()
  })

  it('splits each month by fund, Tithe at the bottom, with last year as the tick', () => {
    expect.hasAssertions()

    const { months } = yearHeroOf(summarizeOverview(2026, rows({ giftItems, successYears }), NOW))

    expect(months[0]).toStrictEqual({
      funds: [
        { amount: 300, fundName: 'Tithe' },
        { amount: 50, fundName: 'Offering' },
      ],
      month: 0,
      prior: 100,
      running: false,
      total: 350,
    })
    expect(months[1]).toMatchObject({ funds: [], prior: null, total: 0 })
  })

  it("counts last year's running month only up to today's date, and no tick ahead of today", () => {
    expect.hasAssertions()

    const { months } = yearHeroOf(summarizeOverview(2026, rows({ giftItems, successYears }), NOW))

    expect(months[2]).toMatchObject({ prior: 20, running: true, total: 50.5 })
    expect(months[11]).toMatchObject({ prior: null, running: false })
  })

  it('keeps every month of last year as a tick once the year is over', () => {
    expect.hasAssertions()

    const { months } = yearHeroOf(
      summarizeOverview(2026, rows({ giftItems, successYears }), kl('2027-02-01T10:00:00')),
    )

    expect(months[2]).toMatchObject({ prior: 60, running: false })
    expect(months[11]).toMatchObject({ prior: 10 })
  })

  it('steps the running total up on each day with a gift, last year on this year’s calendar', () => {
    expect.hasAssertions()

    const { running } = yearHeroOf(summarizeOverview(2026, rows({ giftItems, successYears }), NOW))

    expect(running).toStrictEqual({
      days: 365,
      lastYear: [
        { day: 4, total: 100 },
        { day: 68, total: 120 },
        { day: 69, total: 160 },
        { day: 364, total: 170 },
      ],
      thisYear: [
        { day: 0, total: 350 },
        { day: 68, total: 400.5 },
      ],
      today: 68,
    })
  })

  it('moves 29 February onto the 28th of a year without one', () => {
    expect.hasAssertions()

    const leap = [
      ...gift('2024-02-29T10:00:00', { Tithe: 1000 }),
      ...gift('2025-01-01T10:00:00', { Tithe: 1000 }),
    ]

    const { running } = yearHeroOf(
      summarizeOverview(2025, rows({ giftItems: leap, successYears: [2024, 2025] }), NOW),
    )

    expect(running.lastYear).toStrictEqual([{ day: 58, total: 10 }])
  })

  it('counts the months given against the months since the first gift', () => {
    expect.hasAssertions()

    const { monthsGiven } = yearHeroOf(
      summarizeOverview(2026, rows({ giftItems, successYears }), NOW),
    )

    expect(monthsGiven).toStrictEqual({
      count: 2,
      everyMonth: false,
      given: [true, false, true, ...Array.from({ length: 9 }, () => false)],
    })
  })

  it('reads every month from the first gift, so a first year that started late is complete', () => {
    expect.hasAssertions()

    const firstYear = [
      ...gift('2025-11-03T10:00:00', { Tithe: 1000 }),
      ...gift('2025-12-03T10:00:00', { Tithe: 1000 }),
    ]

    const { monthsGiven } = yearHeroOf(
      summarizeOverview(2025, rows({ giftItems: firstYear, successYears: [2025] }), NOW),
    )

    expect(monthsGiven).toMatchObject({ count: 2, everyMonth: true })
  })
})

describe('the all-years hero', () => {
  it('totals each year by fund, newest first, since the first gift', () => {
    expect.hasAssertions()

    const giftItems = [
      ...gift('2024-12-05T10:00:00', { Offering: 2000 }),
      ...gift('2026-02-01T10:00:00', { Mission: 1000, Tithe: 3000 }),
    ]

    const hero = allHeroOf(
      summarizeOverview('all', rows({ giftItems, successYears: [2024, 2026] }), NOW),
    )

    expect(hero).toStrictEqual({
      kind: 'all',
      since: kl('2024-12-05T10:00:00'),
      total: 60,
      years: [
        {
          funds: [
            { amount: 30, fundName: 'Tithe' },
            { amount: 10, fundName: 'Mission' },
          ],
          total: 40,
          year: 2026,
        },
        { funds: [{ amount: 20, fundName: 'Offering' }], total: 20, year: 2024 },
      ],
    })
  })
})

describe('the funds', () => {
  it("sum each fund's amounts in the shown year, largest first", () => {
    expect.hasAssertions()

    const giftItems = [
      ...gift('2025-06-01T10:00:00', { Offering: 90_000 }),
      ...gift('2026-01-01T10:00:00', { Mission: 1000, Tithe: 3000 }),
      ...gift('2026-02-01T10:00:00', { Tithe: 1000 }),
    ]

    expect(summarizeOverview(2026, rows({ giftItems }), NOW).funds).toStrictEqual([
      { amount: 40, fundName: 'Tithe', share: 0.8 },
      { amount: 10, fundName: 'Mission', share: 0.2 },
    ])
  })
})

describe('give again', () => {
  it("prefills the give page with the newest success's funds", () => {
    expect.hasAssertions()

    const newestSuccess = newest('2026-03-02T10:00:00', 'success', [
      { Tithe: 15_000 },
      { Mission: 5000 },
      { Mission: 1050 },
    ])

    expect(summarizeOverview(2026, rows({ newestSuccess }), NOW).giveAgain).toStrictEqual({
      amount: 200,
      date: kl('2026-03-02T10:00:00'),
      give: { mission: 60.5, tithe: 150 },
      items: [
        { amount: 150, fundName: 'Tithe' },
        { amount: 50, fundName: 'Mission' },
        { amount: 10.5, fundName: 'Mission' },
      ],
    })
  })

  it('is absent without a gift the give page can take, or in a past year', () => {
    expect.hasAssertions()

    const retired = newest('2025-03-02T10:00:00', 'success', [{ Builder: 5000 }])
    const lastYear = newest('2025-03-02T10:00:00', 'success')

    expect(summarizeOverview(2026, empty, NOW).giveAgain).toBeNull()
    expect(summarizeOverview(2026, rows({ newestSuccess: retired }), NOW).giveAgain).toBeNull()
    expect(
      summarizeOverview(2025, rows({ newestSuccess: lastYear, successYears: [2025, 2026] }), NOW)
        .giveAgain,
    ).toBeNull()
  })

  it('shows on all years, and on last year while the page opens on it', () => {
    expect.hasAssertions()

    const newestSuccess = newest('2025-12-02T10:00:00', 'success')

    expect(summarizeOverview('all', rows({ newestSuccess }), NOW).giveAgain).toMatchObject({
      amount: 200,
    })
    expect(
      summarizeOverview(2025, rows({ newestSuccess, successYears: [2025] }), NOW).giveAgain,
    ).toMatchObject({ amount: 200 })
  })
})

describe('the gift notice', () => {
  it.each(['pending', 'held'] as const)('says a %s gift is being confirmed', (status) => {
    expect.hasAssertions()

    const newestAny = newest('2026-01-04T21:01:00', status, [{ Tithe: 15_000 }, { Offering: 5000 }])

    expect(summarizeOverview(2026, rows({ newestAny }), NOW).notice).toStrictEqual({
      amount: 200,
      date: kl('2026-01-04T21:01:00'),
      funds: ['Offering', 'Tithe'],
      give: { offering: 50, tithe: 150 },
      kind: 'confirming',
    })
  })

  it.each(['failed', 'cancelled'] as const)(
    'offers to retry a %s gift under seven days old',
    (status) => {
      expect.hasAssertions()

      const newestAny = newest('2026-03-04T21:01:00', status)

      expect(summarizeOverview(2026, rows({ newestAny }), NOW).notice).toMatchObject({
        funds: ['Tithe', 'Mission'],
        give: { mission: 50, tithe: 150 },
        kind: 'missed',
      })
    },
  )

  it.each([
    ['missed seven days ago', newest('2026-03-03T21:00:00', 'failed')],
    ['that went through', newest('2026-03-09T10:00:00', 'success')],
    ['that was refunded', newest('2026-03-09T10:00:00', 'refunded')],
  ])('stays quiet for a gift %s', (_case, newestAny) => {
    expect.hasAssertions()

    expect(summarizeOverview(2026, rows({ newestAny }), NOW).notice).toBeNull()
  })

  it('shows on the views that include today', () => {
    expect.hasAssertions()

    const newestAny = newest('2026-03-09T10:00:00', 'failed')

    expect(
      summarizeOverview(2025, rows({ newestAny, successYears: [2025, 2026] }), NOW).notice,
    ).toBeNull()
    expect(summarizeOverview('all', rows({ newestAny }), NOW).notice).toMatchObject({ amount: 200 })
  })
})

describe('the expiring card notice', () => {
  it('names the first card that expires this month or next', () => {
    expect.hasAssertions()

    const cards = [card('202605'), card('202604'), card('202603')]

    expect(summarizeOverview(2026, rows({ cards }), NOW).expiringCard).toStrictEqual({
      cardType: 'VISA',
      expires: { month: 4, year: 2026 },
      last4: '4242',
    })
  })

  it('reaches into January from December, by the Kuala Lumpur month', () => {
    expect.hasAssertions()

    const december = kl('2026-12-01T00:30:00')

    expect(
      summarizeOverview(2026, rows({ cards: [card('202701')] }), december).expiringCard,
    ).toMatchObject({ expires: { month: 1, year: 2027 } })
    expect(
      summarizeOverview(2026, rows({ cards: [card('202702')] }), december).expiringCard,
    ).toBeNull()
  })

  it('shows on the views that include today', () => {
    expect.hasAssertions()

    const cards = [card('202603')]

    expect(
      summarizeOverview(2025, rows({ cards, successYears: [2025, 2026] }), NOW).expiringCard,
    ).toBeNull()
    expect(summarizeOverview('all', rows({ cards }), NOW).expiringCard).toMatchObject({
      last4: '4242',
    })
  })
})

describe('the recent gifts', () => {
  it('carry ringgit and their funds in item order', () => {
    expect.hasAssertions()

    const recent = [
      {
        amount: 35_050,
        createdAt: NOW,
        funds: ['Tithe', 'Mission'],
        id: 'T1',
        status: 'pending' as const,
      },
    ]

    expect(summarizeOverview(2026, rows({ recent }), NOW).recent).toStrictEqual([
      { amount: 350.5, createdAt: NOW, funds: ['Tithe', 'Mission'], id: 'T1', status: 'pending' },
    ])
  })
})

describe('overview year range', () => {
  it('leaves the range open for all years', () => {
    expect.hasAssertions()

    expect(getYearDateRange('all')).toStrictEqual({
      endDateUTCExclusive: undefined,
      startDateUTC: undefined,
    })
  })

  it('spans the Kuala Lumpur calendar year in UTC', () => {
    expect.hasAssertions()

    expect(getYearDateRange(2025)).toStrictEqual({
      endDateUTCExclusive: new Date('2025-12-31T16:00:00Z'),
      startDateUTC: new Date('2024-12-31T16:00:00Z'),
    })
  })

  it('reads a year with the year before it', () => {
    expect.hasAssertions()

    expect(giftScopeFor('donor', 2025)).toStrictEqual({
      donor: 'donor',
      endExclusive: new Date('2025-12-31T16:00:00Z'),
      start: new Date('2023-12-31T16:00:00Z'),
    })
  })
})
