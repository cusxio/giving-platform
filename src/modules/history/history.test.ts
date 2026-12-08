import { isNotFound, isRedirect } from '@tanstack/react-router'
import { describe, expect, expectTypeOf, it } from 'vitest'

import { TRANSACTION_STATUSES } from '#/core/transaction-status'
import type { TransactionStatus } from '#/core/transaction-status'
import { unexpiredSavedCards } from '#/modules/payments/server'
import { createDriverDb } from '#/server/testing/driver-db'
import { createFakeDb } from '#/server/testing/fake-db'
import { recordingLogger } from '#/server/testing/recording-logger'
import { errValue, okValue } from '#/server/testing/result'
import { MEMBER, testContext } from '#/server/testing/test-context'

import { paidWith } from './gifts'
import { TransactionNotFound } from './history.errors'
import type { getAvailableYears, getGifts, getOverview, getTransaction } from './history.functions'
import {
  listedGiftItems,
  newestGiftItems,
  recentTransactions,
  successGiftItems,
  successYears,
  transactionById,
  transactionItemsOf,
} from './history.repository.server'
import type { OverviewInput, TransactionInput, YearInput } from './history.server'
import {
  findOwnTransaction,
  getAvailableYearsAction,
  getLastGiftAction,
  getOverviewAction,
  getGiftsAction,
  getTransactionAction,
  loadAvailableYears,
  loadGifts,
  loadLastGift,
  loadOverview,
} from './history.server'

const transaction = {
  amount: 5000,
  createdAt: new Date('2025-02-01T02:00:00Z'),
  id: 'T2000000000000000001',
  status: 'success' as TransactionStatus,
  userId: 2,
}
const PAID_AT = new Date('2025-02-01T02:01:00Z')
interface Found {
  payment: { message: null | string; method: null | string; paidAt: Date | null } | null
  transaction: typeof transaction
}
const found: Found = {
  payment: { message: 'Approved', method: 'CC', paidAt: PAID_AT },
  transaction,
}
const items = [{ amountInCents: 5000, fundName: 'Tithe' }]
const detail = {
  amount: 50,
  createdAt: transaction.createdAt,
  fill: { tithe: 5000 },
  id: transaction.id,
  items: [{ amount: 50, fundName: 'Tithe' }],
  paidAt: PAID_AT,
  paidWith: 'Card',
  status: 'success',
  told: null,
}

function dbWith(row: Found | null, itemRows: typeof items) {
  return createFakeDb()
    .on(transactionById, (id) => (row?.transaction.id === id ? row : null))
    .on(transactionItemsOf, () => itemRows)
}

function capture() {
  const statements: { params: unknown[]; sql: string }[] = []
  const db = createDriverDb((sql, params) => {
    statements.push({ params, sql })
    return Promise.resolve({ rowCount: 0, rows: [] })
  })
  return { db, statements }
}

const donor = { id: 2, journey: 'start_fresh' as const }
const row = {
  amount: 5000,
  createdAt: transaction.createdAt,
  id: transaction.id,
  status: 'success' as const,
}
/** A session whose journey differs from what a client might still send. */
const migrating = { ...MEMBER, journey: 'migrate' as const }

const giftItem = {
  amount: 5000,
  createdAt: row.createdAt,
  fundName: 'Tithe',
  giftAmount: 5000,
  transactionId: row.id,
}
const savedCard = {
  cardExp: '202503',
  cardHolder: 'MEM BER',
  cardNoMask: '411111******4242',
  cardType: 'VISA',
  createdAt: row.createdAt,
  id: 7,
  lastUsedAt: row.createdAt,
  token: 'tok_visa',
  tokenType: 'OCP' as const,
  updatedAt: row.createdAt,
  userId: 2,
}
const newestItem = (statuses: readonly TransactionStatus[]) => {
  const failed = statuses.length > 1
  return [
    {
      amount: failed ? 7000 : 5000,
      createdAt: failed ? new Date('2025-02-27T02:00:00Z') : row.createdAt,
      fundName: 'Tithe',
      giftAmount: failed ? 7000 : 5000,
      status: failed ? ('failed' as const) : ('success' as const),
    },
  ]
}
const overviewDb = () =>
  createFakeDb()
    .on(successGiftItems, () => [giftItem])
    .on(recentTransactions, () => [{ ...row, funds: ['Tithe'] }])
    .on(newestGiftItems, (_donor, statuses) => newestItem(statuses))
    .on(unexpiredSavedCards, () => [savedCard])
    .on(successYears, () => [2025])
const sharedQueries = [
  newestGiftItems.queryName,
  newestGiftItems.queryName,
  unexpiredSavedCards.queryName,
  successYears.queryName,
]
const overviewQueries = [successGiftItems.queryName, recentTransactions.queryName, ...sharedQueries]
const MARCH_1 = new Date('2025-03-01T04:00:00Z')

const listed = (id: string, status: TransactionStatus, fundName: string, amount: number) => ({
  amount,
  createdAt: row.createdAt,
  fundName,
  giftAmount: 7000,
  status,
  transactionId: id,
})
const giftsDb = () =>
  createFakeDb().on(listedGiftItems, () => [
    listed('T2', 'held', 'Tithe', 5000),
    listed('T2', 'held', 'Offering', 2000),
    listed('T1', 'success', 'Tithe', 7000),
  ])

interface Row {
  amount: number
  createdAt: Date
  id: string
  status: 'cancelled' | 'failed' | 'held' | 'pending' | 'refunded' | 'success'
}

interface Repeatable {
  amount: number
  date: Date
  give: { future?: number; mission?: number; offering?: number; tithe?: number }
  items: { amount: number; fundName: string }[]
}

describe('a transaction detail', () => {
  it('is shown to the donor who made it, with its items and when eGHL paid it', async () => {
    expect.hasAssertions()

    const db = dbWith(found, items)

    expect(
      okValue(await findOwnTransaction({ db }, { transactionId: transaction.id, viewerId: 2 })),
    ).toStrictEqual(detail)
    expect(db.roundTrips).toStrictEqual([[transactionById.queryName, transactionItemsOf.queryName]])
  })

  it("carries eGHL's message only for a gift that didn't go through", async () => {
    expect.hasAssertions()

    const failed: Found = {
      payment: { message: 'The bank declined the card.', method: 'DD', paidAt: null },
      transaction: { ...transaction, status: 'failed' },
    }

    expect(
      okValue(
        await findOwnTransaction(
          { db: dbWith(failed, items) },
          { transactionId: transaction.id, viewerId: 2 },
        ),
      ),
    ).toMatchObject({
      paidAt: null,
      paidWith: 'Online banking',
      status: 'failed',
      told: 'The bank declined the card.',
    })
  })

  it('reads a gift without a payment reply, and gives nothing again for a closed fund', async () => {
    expect.hasAssertions()

    const db = dbWith({ payment: null, transaction }, [
      { amountInCents: 5000, fundName: 'Building' },
    ])

    expect(
      okValue(await findOwnTransaction({ db }, { transactionId: transaction.id, viewerId: 2 })),
    ).toMatchObject({ fill: null, paidAt: null, paidWith: null, told: null })
  })

  it('adds up a fund named twice, in cents, to give the same again', async () => {
    expect.hasAssertions()

    const db = dbWith(found, [
      { amountInCents: 4000, fundName: 'Offering' },
      { amountInCents: 80_000, fundName: 'Tithe' },
      { amountInCents: 1050, fundName: 'Offering' },
      { amountInCents: 900, fundName: 'Building' },
    ])

    expect(
      okValue(await findOwnTransaction({ db }, { transactionId: transaction.id, viewerId: 2 })),
    ).toMatchObject({ fill: { offering: 5050, tithe: 80_000 } })
  })

  it('reads the latest payment reply with the gift', async () => {
    expect.hasAssertions()

    const { db, statements } = capture()

    expect(okValue(await db.run(transactionById(transaction.id)))).toBeNull()
    expect(statements).toStrictEqual([
      {
        params: [transaction.id, 1],
        sql: [
          'select "payments"."message", "payments"."payment_method", "payments"."paid_at",',
          '"transactions"."amount",',
          '"transactions"."created_at", "transactions"."id", "transactions"."status",',
          '"transactions"."user_id" from "transactions"',
          'left join "payments" on "payments"."transaction_id" = "transactions"."id"',
          'where "transactions"."id" = $1 order by "payments"."id" desc limit $2',
        ].join(' '),
      },
    ])
  })

  it('lists the fund rows in the order they were added', async () => {
    expect.hasAssertions()

    const { db, statements } = capture()

    expect(okValue(await db.run(transactionItemsOf(transaction.id)))).toStrictEqual([])
    expect(statements).toStrictEqual([
      {
        params: [transaction.id],
        sql: [
          'select "transaction_items"."amount", "funds"."name" from "transaction_items"',
          'inner join "funds" on "funds"."id" = "transaction_items"."fund_id"',
          'where "transaction_items"."transaction_id" = $1 order by "transaction_items"."id" asc',
        ].join(' '),
      },
    ])
  })

  it.each([
    { case: 'another donor', itemRows: items, row: found, viewerId: 3 },
    { case: 'a missing transaction', itemRows: items, row: null, viewerId: 2 },
    { case: 'a transaction without items', itemRows: [], row: found, viewerId: 2 },
  ])('is not found for $case', async ({ itemRows, row, viewerId }) => {
    expect.hasAssertions()

    const db = dbWith(row, itemRows)

    expect(
      errValue(await findOwnTransaction({ db }, { transactionId: transaction.id, viewerId })),
    ).toBeInstanceOf(TransactionNotFound)
  })

  it('answers the signed-in owner and hides it from anyone else', async () => {
    expect.hasAssertions()

    const db = dbWith(found, items)
    const data = { transactionId: transaction.id }
    expectTypeOf<TransactionInput>().toEqualTypeOf<{ transactionId: string }>()
    expectTypeOf<Awaited<ReturnType<typeof getTransaction>>['told']>().toEqualTypeOf<
      null | string
    >()

    await expect(
      getTransactionAction({ context: testContext(MEMBER, { db }), data }),
    ).resolves.toStrictEqual(detail)
    const other = await getTransactionAction({
      context: testContext({ ...MEMBER, id: 3 }, { db }),
      data,
    }).catch((error: unknown) => error)
    const guest = await getTransactionAction({ context: testContext(null, { db }), data }).catch(
      (error: unknown) => error,
    )

    expect(isNotFound(other)).toBe(true)
    expect(isRedirect(guest)).toBe(true)
    expect(guest).toMatchObject({ options: { to: '/auth/login' } })
    expect(db.roundTrips).toHaveLength(2)
  })

  it('logs a failed read and answers a generic error', async () => {
    expect.hasAssertions()

    const { events, logger } = recordingLogger()
    const db = createFakeDb()
      .on(transactionById, () => found)
      .on(transactionItemsOf, () => {
        throw new Error('relation "transaction_items" does not exist')
      })

    await expect(
      getTransactionAction({
        context: testContext(MEMBER, { db, logger }),
        data: { transactionId: transaction.id },
      }),
    ).rejects.toThrow(new Error('Internal Server Error'))
    expect(events).toMatchObject([
      {
        event: 'history.transaction.failed',
        op: `${transactionById.queryName} + ${transactionItemsOf.queryName}`,
      },
    ])
  })
})

describe('how a gift was paid', () => {
  it.each([
    ['CC', 'Card'],
    ['DD', 'Online banking'],
    ['WA', 'E-wallet'],
    ['ANY', null],
    ['OTC', null],
    ['toString', null],
    [null, null],
  ])('reads %s as %s', (method, shown) => {
    expect.hasAssertions()

    expect(paidWith(method)).toBe(shown)
  })
})

/** Answers the recent gifts of 2025 with `thisYear`, and of any other year with `lastYear`. */
function recentFromStart<T>(thisYear: T, lastYear: T) {
  return (scope: { start?: Date | null }) =>
    scope.start?.getTime() === Date.UTC(2024, 11, 31, 16) ? thisYear : lastYear
}

describe('the overview', () => {
  it('reads everything for one Kuala Lumpur year in one round trip', async () => {
    expect.hasAssertions()

    const db = overviewDb()

    const overview = okValue(await loadOverview({ db }, { donor, now: MARCH_1, year: 2025 }))

    expect(db.roundTrips).toStrictEqual([overviewQueries])
    expect(db.calls.map((call) => call.args)).toStrictEqual([
      [
        {
          donor,
          endExclusive: new Date('2025-12-31T16:00:00Z'),
          start: new Date('2023-12-31T16:00:00Z'),
        },
      ],
      [
        {
          donor,
          endExclusive: new Date('2025-12-31T16:00:00Z'),
          start: new Date('2024-12-31T16:00:00Z'),
        },
      ],
      [donor, TRANSACTION_STATUSES],
      [donor, ['success']],
      [2],
      [donor],
    ])
    expect(overview).toMatchObject({
      defaultYear: 2025,
      expiringCard: { cardType: 'VISA', expires: { month: 3, year: 2025 }, last4: '4242' },
      funds: [{ amount: 50, fundName: 'Tithe', share: 1 }],
      giveAgain: { give: { tithe: 50 } },
      hero: { kind: 'year', running: { today: 59 }, total: 50 },
      notice: { amount: 70, give: { tithe: 70 }, kind: 'missed' },
      recent: [{ ...row, amount: 50, funds: ['Tithe'] }],
      year: 2025,
      years: [2025],
    })
  })

  it.each([
    ['this year once it has a gift', [2024, 2025], 2025, 'this'],
    ['last year while this year has none', [2024], 2024, 'last'],
  ] as const)(
    'opens on %s, reading both years in one round trip',
    async (_case, years, year, recentOf) => {
      expect.hasAssertions()

      const recentByYear = {
        last: [{ ...row, funds: ['Offering'], id: 'T-last' }],
        this: [{ ...row, funds: ['Tithe'], id: 'T-this' }],
      }
      const db = overviewDb()
        .on(successYears, () => [...years])
        .on(recentTransactions, recentFromStart(recentByYear.this, recentByYear.last))

      const overview = okValue(await loadOverview({ db }, { donor, now: MARCH_1, year: undefined }))

      expect(db.roundTrips).toStrictEqual([
        [
          successGiftItems.queryName,
          recentTransactions.queryName,
          recentTransactions.queryName,
          ...sharedQueries,
        ],
      ])
      expect(db.calls[0]?.args).toStrictEqual([
        {
          donor,
          endExclusive: new Date('2025-12-31T16:00:00Z'),
          start: new Date('2022-12-31T16:00:00Z'),
        },
      ])
      expect(overview.year).toBe(year)
      expect(overview.recent.map((gift) => gift.id)).toStrictEqual([recentByYear[recentOf][0]?.id])
    },
  )

  it("lists each recent gift's funds in item order, five gifts at most", async () => {
    expect.hasAssertions()

    const statements: string[] = []
    const params: unknown[][] = []
    const db = createDriverDb((sql, values) => {
      statements.push(sql)
      params.push(values)
      return Promise.resolve({ rowCount: 0, rows: [] })
    })

    await db.run(recentTransactions({ donor, endExclusive: undefined, start: undefined }))

    expect(params[0]?.at(-1)).toBe(5)
    expect(statements[0]).toContain(
      'coalesce(array_agg("funds"."name" order by "transaction_items"."id") filter (where "funds"."name" is not null), \'{}\')',
    )
    expect(statements[0]).toMatch(
      /group by "transactions"\."id" order by "transactions"\."created_at" desc limit \$\d+$/u,
    )
  })

  it("reads the items of the donor's newest transaction among the given statuses", async () => {
    expect.hasAssertions()

    const statements: { params: unknown[]; sql: string }[] = []
    const db = createDriverDb((sql, params) => {
      statements.push({ params, sql })
      return Promise.resolve({ rowCount: 0, rows: [] })
    })

    await db.run(newestGiftItems(donor, ['success']))

    expect(statements).toStrictEqual([
      {
        params: [2, 'success', 'user', 1],
        sql: [
          'select "transaction_items"."amount", "transactions"."created_at", "funds"."name",',
          '"transactions"."amount", "transactions"."status" from "transaction_items"',
          'inner join "transactions" on "transaction_items"."transaction_id" = "transactions"."id"',
          'inner join "funds" on "transaction_items"."fund_id" = "funds"."id"',
          'where "transaction_items"."transaction_id" in (select "id" from "transactions"',
          'where ("transactions"."user_id" = $1 and "transactions"."status" in ($2)',
          'and "transactions"."created_as" = $3) order by "transactions"."created_at" desc limit $4)',
          'order by "transaction_items"."id" asc',
        ].join(' '),
      },
    ])
  })

  it('never carries the card token', async () => {
    expect.hasAssertions()

    const overview = okValue(
      await loadOverview({ db: overviewDb() }, { donor, now: MARCH_1, year: 2025 }),
    )

    expect(JSON.stringify(overview)).not.toContain(savedCard.token)
  })

  it("reads the signed-in donor's own journey, whatever the client sends", async () => {
    expect.hasAssertions()

    const db = overviewDb()
    expectTypeOf<YearInput>().toEqualTypeOf<{ year: 'all' | number }>()
    expectTypeOf<OverviewInput>().toEqualTypeOf<{ year?: 'all' | number }>()
    type Wire = Awaited<ReturnType<typeof getOverview>>
    expectTypeOf<Wire['hero']['kind']>().toEqualTypeOf<'all' | 'year'>()
    expectTypeOf<Wire['year']>().toEqualTypeOf<'all' | number>()
    expectTypeOf<Wire['notice']>().toEqualTypeOf<{
      amount: number
      date: Date
      funds: string[]
      give: Repeatable['give'] | null
      kind: 'confirming' | 'missed'
    } | null>()
    expectTypeOf<Wire['giveAgain']>().toEqualTypeOf<Repeatable | null>()
    expectTypeOf<Wire['recent']>().toEqualTypeOf<
      { amount: number; createdAt: Date; funds: string[]; id: string; status: Row['status'] }[]
    >()

    const overview = await getOverviewAction({
      context: testContext(migrating, { db }),
      data: { journey: 'start_fresh', year: 'all' },
    })

    expect(overview.recent).toStrictEqual([{ ...row, amount: 50, funds: ['Tithe'] }])
    expect(db.calls[0]?.args).toStrictEqual([
      { donor: { id: 2, journey: 'migrate' }, endExclusive: undefined, start: undefined },
    ])
  })

  it("answers real amounts to a donor in privacy mode, since hiding them is the screen's job", async () => {
    expect.hasAssertions()

    const overview = await getOverviewAction({
      context: testContext(MEMBER, { db: overviewDb() }, { privacyMode: true, userId: 2 }),
      data: { year: 'all' },
    })

    expect(overview.hero.total).toBe(50)
    expect(overview.funds).toStrictEqual([{ amount: 50, fundName: 'Tithe', share: 1 }])
  })

  it('redirects a signed-out caller to login without reading', async () => {
    expect.hasAssertions()

    const db = overviewDb()

    const guest = await getOverviewAction({
      context: testContext(null, { db }),
      data: { year: 'all' },
    }).catch((error: unknown) => error)

    expect(isRedirect(guest)).toBe(true)
    expect(guest).toMatchObject({ options: { to: '/auth/login' } })
    expect(db.calls).toStrictEqual([])
  })

  it('refuses a year that is not a calendar year or all, without reading', async () => {
    expect.hasAssertions()

    const { events, logger } = recordingLogger()
    const db = overviewDb()

    await expect(
      getOverviewAction({ context: testContext(MEMBER, { db, logger }), data: { year: '2025' } }),
    ).rejects.toThrow(new Error('Invalid input'))
    expect(events).toMatchObject([{ event: 'history.overview.validation_failed' }])
    expect(db.calls).toStrictEqual([])
  })

  it('logs a failed read and answers a generic error', async () => {
    expect.hasAssertions()

    const { events, logger } = recordingLogger()
    const db = overviewDb().on(recentTransactions, () => {
      throw new Error('relation "transaction_items" does not exist')
    })

    await expect(
      getOverviewAction({ context: testContext(MEMBER, { db, logger }), data: { year: 'all' } }),
    ).rejects.toThrow(new Error('Internal Server Error'))
    expect(events).toMatchObject([
      { event: 'history.overview.failed', op: overviewQueries.join(' + ') },
    ])
  })
})

describe('the available years', () => {
  it('are the years the donor gave in', async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(successYears, () => [2024, 2025])

    expect(okValue(await loadAvailableYears({ db }, donor))).toStrictEqual([2024, 2025])
    expect(db.calls).toStrictEqual([{ args: [donor], name: successYears.queryName }])
  })

  it("read the signed-in donor's own journey and redirect a signed-out caller", async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(successYears, () => [2024, 2025])
    expectTypeOf<Awaited<ReturnType<typeof getAvailableYears>>>().toEqualTypeOf<number[]>()

    await expect(
      getAvailableYearsAction({
        context: testContext(migrating, { db }),
        data: { journey: 'start_fresh' },
      }),
    ).resolves.toStrictEqual([2024, 2025])
    const guest = await getAvailableYearsAction({ context: testContext(null, { db }) }).catch(
      (error: unknown) => error,
    )

    expect(isRedirect(guest)).toBe(true)
    expect(db.calls).toStrictEqual([
      { args: [{ id: 2, journey: 'migrate' }], name: successYears.queryName },
    ])
  })

  it('log a failed read and answer a generic error', async () => {
    expect.hasAssertions()

    const { events, logger } = recordingLogger()
    const db = createFakeDb().on(successYears, () => {
      throw new Error('relation "transactions" does not exist')
    })

    await expect(
      getAvailableYearsAction({ context: testContext(MEMBER, { db, logger }) }),
    ).rejects.toThrow(new Error('Internal Server Error'))
    expect(events).toMatchObject([
      { event: 'history.available_years.failed', op: successYears.queryName },
    ])
  })
})

describe('the last gift', () => {
  const oct8 = new Date('2026-10-08T02:00:00Z')
  const item = (fundName: string, amount: number) => ({
    amount,
    createdAt: oct8,
    fundName,
    giftAmount: 21_000,
    status: 'success' as const,
  })

  it('is the newest gift that went through, ready to give again', async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(newestGiftItems, () => [
      item('Tithe', 20_000),
      item('Offering', 1000),
    ])

    expect(okValue(await loadLastGift({ db }, donor))).toStrictEqual({
      amount: 210,
      date: oct8,
      give: { offering: 10, tithe: 200 },
      items: [
        { amount: 200, fundName: 'Tithe' },
        { amount: 10, fundName: 'Offering' },
      ],
    })
    expect(db.calls).toStrictEqual([
      { args: [donor, ['success']], name: newestGiftItems.queryName },
    ])
  })

  it('is null for a donor who has not given', async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(newestGiftItems, () => [])

    expect(okValue(await loadLastGift({ db }, donor))).toBeNull()
  })

  it("reads the signed-in donor's own journey and redirects a signed-out caller", async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(newestGiftItems, () => [])

    await expect(getLastGiftAction({ context: testContext(migrating, { db }) })).resolves.toBeNull()
    const guest = await getLastGiftAction({ context: testContext(null, { db }) }).catch(
      (error: unknown) => error,
    )

    expect(isRedirect(guest)).toBe(true)
    expect(db.calls).toStrictEqual([
      { args: [{ id: 2, journey: 'migrate' }, ['success']], name: newestGiftItems.queryName },
    ])
  })
})

describe('the gifts list', () => {
  it('folds fund rows into one gift each, held gifts included', async () => {
    expect.hasAssertions()

    const db = giftsDb()

    expect(okValue(await loadGifts({ db }, { donor, year: 2025 }))).toStrictEqual([
      {
        amount: 70,
        createdAt: row.createdAt,
        id: 'T2',
        items: [
          { amount: 50, fundName: 'Tithe' },
          { amount: 20, fundName: 'Offering' },
        ],
        status: 'held',
      },
      {
        amount: 70,
        createdAt: row.createdAt,
        id: 'T1',
        items: [{ amount: 70, fundName: 'Tithe' }],
        status: 'success',
      },
    ])
    expect(db.calls.map((call) => call.args)).toStrictEqual([
      [
        {
          donor,
          endExclusive: new Date('2025-12-31T16:00:00Z'),
          start: new Date('2024-12-31T16:00:00Z'),
        },
      ],
    ])
  })

  it('reads every year with no bounds', async () => {
    expect.hasAssertions()

    const db = giftsDb()

    await loadGifts({ db }, { donor, year: 'all' })

    expect(db.calls.map((call) => call.args)).toStrictEqual([
      [{ donor, endExclusive: undefined, start: undefined }],
    ])
  })

  it('lists every listed status, newest gift first, its funds in the order they were added', async () => {
    expect.hasAssertions()

    const { db, statements } = capture()

    await db.run(listedGiftItems({ donor, endExclusive: undefined, start: undefined }))

    expect(statements[0]?.sql).toContain(
      'order by "transactions"."created_at" desc, "transactions"."id" desc, "transaction_items"."id" asc',
    )
    expect(statements[0]?.params).toStrictEqual([
      2,
      'user',
      'pending',
      'success',
      'failed',
      'held',
      'cancelled',
      'refunded',
    ])
  })

  it("reads the signed-in donor's own journey and refuses a signed-out caller", async () => {
    expect.hasAssertions()

    const db = giftsDb()
    expectTypeOf<
      Awaited<ReturnType<typeof getGifts>>[number]['status']
    >().toEqualTypeOf<TransactionStatus>()

    await getGiftsAction({
      context: testContext(migrating, { db }),
      data: { journey: 'start_fresh', year: 'all' },
    })
    const guest = await getGiftsAction({
      context: testContext(null, { db }),
      data: { year: 'all' },
    }).catch((error: unknown) => error)

    expect(db.calls[0]?.args).toStrictEqual([
      { donor: { id: 2, journey: 'migrate' }, endExclusive: undefined, start: undefined },
    ])
    expect(isRedirect(guest)).toBe(true)
    expect(db.calls).toHaveLength(1)
  })

  it('logs a failed read and answers a generic error', async () => {
    expect.hasAssertions()

    const { events, logger } = recordingLogger()
    const db = createFakeDb().on(listedGiftItems, () => {
      throw new Error('relation "transactions" does not exist')
    })

    await expect(
      getGiftsAction({ context: testContext(MEMBER, { db, logger }), data: { year: 2025 } }),
    ).rejects.toThrow(new Error('Internal Server Error'))
    expect(events).toMatchObject([{ event: 'history.gifts.failed', op: listedGiftItems.queryName }])
  })
})
