import type { SQL } from 'drizzle-orm'
import { and, asc, count, countDistinct, desc, eq, gte, isNotNull, lt, sql } from 'drizzle-orm'

import { clientTz } from '#/core/date'
import { COUNTED_STATUS } from '#/core/transaction-status'
import { defineQuery, firstOrNull, rows } from '#/server/db.server'
import { funds, payments, transactionItems, transactions } from '#/server/schema.server'
import { safeSum } from '#/server/sql.server'

interface Span {
  readonly end: Date
  readonly start: Date
}

const createdWithin = (span: Span) =>
  and(gte(transactions.createdAt, span.start), lt(transactions.createdAt, span.end))

const countedWithin = (span: Span) =>
  and(eq(transactions.status, COUNTED_STATUS), createdWithin(span))

/**
 * Inlined rather than bound: GROUP BY must repeat a SELECT expression exactly, and two bindings of
 * one value are two different parameters to Postgres.
 */
const localTime = sql`(${transactions.createdAt} AT TIME ZONE '${sql.raw(clientTz)}')`

const sumWhere = (where: SQL | undefined) =>
  sql<number>`COALESCE(SUM(${transactions.amount}) FILTER (WHERE ${where}), 0)`.mapWith(Number)

const countWhere = (where: SQL | undefined) =>
  sql<number>`(COUNT(*) FILTER (WHERE ${where}))::integer`

export const periodTotals = defineQuery(
  'analytics.periodTotals',
  (db, span: Span) => {
    const asUser = eq(transactions.createdAs, 'user')
    const asGuest = eq(transactions.createdAs, 'guest')
    return db
      .select({
        donors: countDistinct(transactions.userId),
        gifts: count(),
        guestAmount: sumWhere(asGuest),
        guestGifts: countWhere(asGuest),
        median: sql<number>`COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ${transactions.amount}), 0)::float`,
        received: safeSum(transactions.amount),
        userAmount: sumWhere(asUser),
        userGifts: countWhere(asUser),
      })
      .from(transactions)
      .where(countedWithin(span))
  },
  firstOrNull,
)

export const monthlyByFund = defineQuery(
  'analytics.monthlyByFund',
  (db, span: Span) => {
    const month = sql<string>`to_char(${localTime}, 'YYYY-MM')`
    return db
      .select({ amount: safeSum(transactionItems.amount), fundName: funds.name, month })
      .from(transactions)
      .innerJoin(transactionItems, eq(transactionItems.transactionId, transactions.id))
      .innerJoin(funds, eq(funds.id, transactionItems.fundId))
      .where(countedWithin(span))
      .groupBy(month, funds.name)
      .orderBy(asc(month), asc(funds.name))
  },
  rows,
)

interface DonorWindows {
  readonly compare: Span
  readonly last12Months: Span
  readonly months12to24: Span
  readonly months24to36: Span
  readonly period: Span
  readonly yearBeforePeriod: Span
}

export const donorWindows = defineQuery(
  'analytics.donorWindows',
  (db, windows: DonorWindows) =>
    db
      .select({
        compare: sumWhere(createdWithin(windows.compare)),
        firstGiftAt: sql<Date>`MIN(${transactions.createdAt})`.mapWith(transactions.createdAt),
        last12Months: sumWhere(createdWithin(windows.last12Months)),
        months12to24: sumWhere(createdWithin(windows.months12to24)),
        months24to36: sumWhere(createdWithin(windows.months24to36)),
        monthsGivenLast12: sql<number>`(COUNT(DISTINCT to_char(${localTime}, 'YYYY-MM')) FILTER (WHERE ${createdWithin(windows.last12Months)}))::integer`,
        period: sumWhere(createdWithin(windows.period)),
        yearBeforePeriod: sumWhere(createdWithin(windows.yearBeforePeriod)),
      })
      .from(transactions)
      .where(eq(transactions.status, COUNTED_STATUS))
      .groupBy(transactions.userId),
  rows,
)

interface GivingAgainWindows {
  readonly compare: Span
  readonly compareNewDonors: Span
  readonly newDonors: Span
  readonly period: Span
}

const within = (at: SQL.Aliased, span: Span) =>
  sql`${at} >= ${span.start.toISOString()}::timestamptz AND ${at} < ${span.end.toISOString()}::timestamptz`

/**
 * New donors and their second gifts, and the days from each gift to the same donor's one before.
 * Guests are left out: with no id, their gifts cannot be told apart by donor.
 */
export const givingAgain = defineQuery(
  'analytics.givingAgain',
  (db, windows: GivingAgainWindows, withinDays: number) => {
    const byDonor = sql`PARTITION BY ${transactions.userId} ORDER BY ${transactions.createdAt}, ${transactions.id}`
    const gifts = db.$with('donor_gifts').as(
      db
        .select({
          at: sql<Date>`${transactions.createdAt}`.as('at'),
          before: sql<Date>`LAG(${transactions.createdAt}) OVER (${byDonor})`.as('before'),
          nth: sql<number>`ROW_NUMBER() OVER (${byDonor})`.as('nth'),
        })
        .from(transactions)
        .where(and(eq(transactions.status, COUNTED_STATUS), isNotNull(transactions.userId))),
    )
    const firstGifts = (span: Span) =>
      sql<number>`(COUNT(*) FILTER (WHERE ${gifts.nth} = 1 AND ${within(gifts.at, span)}))::integer`
    const secondGifts = (span: Span) =>
      sql<number>`(COUNT(*) FILTER (WHERE ${gifts.nth} = 2 AND ${within(gifts.before, span)} AND ${gifts.at} < ${gifts.before} + make_interval(days => ${withinDays})))::integer`
    const nextGifts = (span: Span) =>
      sql<number>`(COUNT(*) FILTER (WHERE ${gifts.nth} > 1 AND ${within(gifts.at, span)}))::integer`
    const medianDays = (span: Span) =>
      sql<number>`COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM ${gifts.at} - ${gifts.before}) / 86400) FILTER (WHERE ${gifts.nth} > 1 AND ${within(gifts.at, span)}), 0)::float`
    return db
      .with(gifts)
      .select({
        medianDays: medianDays(windows.period),
        newDonors: firstGifts(windows.newDonors),
        nextGifts: nextGifts(windows.period),
        priorMedianDays: medianDays(windows.compare),
        priorNewDonors: firstGifts(windows.compareNewDonors),
        priorNextGifts: nextGifts(windows.compare),
        priorSecondGifts: secondGifts(windows.compareNewDonors),
        secondGifts: secondGifts(windows.newDonors),
      })
      .from(gifts)
  },
  firstOrNull,
)

const itemSumAs = (createdAs: 'guest' | 'user') =>
  sql<number>`COALESCE(SUM(${transactionItems.amount}) FILTER (WHERE ${eq(transactions.createdAs, createdAs)}), 0)`.mapWith(
    Number,
  )

export const fundTotals = defineQuery(
  'analytics.fundTotals',
  (db, span: Span) =>
    db
      .select({
        amount: safeSum(transactionItems.amount),
        fundName: funds.name,
        gifts: countDistinct(transactions.id),
        guest: itemSumAs('guest'),
        signedIn: itemSumAs('user'),
      })
      .from(transactions)
      .innerJoin(transactionItems, eq(transactionItems.transactionId, transactions.id))
      .innerJoin(funds, eq(funds.id, transactionItems.fundId))
      .where(countedWithin(span))
      .groupBy(funds.name),
  rows,
)

const localYear = sql<number>`EXTRACT(YEAR FROM ${localTime})::integer`

export const yearTotals = defineQuery(
  'analytics.yearTotals',
  (db) =>
    db
      .select({
        donors: countDistinct(transactions.userId),
        firstDay: sql<string>`to_char(MIN(${localTime}), 'YYYY-MM-DD')`,
        gifts: count(),
        median: sql<number>`PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ${transactions.amount})::float`,
        received: safeSum(transactions.amount),
        year: localYear,
      })
      .from(transactions)
      .where(eq(transactions.status, COUNTED_STATUS))
      .groupBy(localYear)
      .orderBy(asc(localYear)),
  rows,
)

export const weeklyTotalsByYear = defineQuery(
  'analytics.weeklyTotalsByYear',
  (db) => {
    const week = sql<number>`((EXTRACT(DOY FROM ${localTime})::integer - 1) / 7 + 1)`

    return db
      .select({ week, weeklyAmount: safeSum(transactions.amount), year: localYear })
      .from(transactions)
      .where(eq(transactions.status, COUNTED_STATUS))
      .groupBy(localYear, week)
      .orderBy(asc(localYear), asc(week))
  },
  rows,
)

/** Gifts and money per size band. `bucket` is 0 below `bounds[0]`, and i from `bounds[i - 1]`. */
export const giftSizeBands = defineQuery(
  'analytics.giftSizeBands',
  (db, span: Span, bounds: readonly number[]) => {
    if (!bounds.every((bound) => Number.isSafeInteger(bound))) {
      throw new Error(`gift band bounds must be integers: ${bounds.join(', ')}`)
    }
    const thresholds = sql.raw(bounds.join(', '))
    const bucket = sql<number>`width_bucket(${transactions.amount}, ARRAY[${thresholds}]::integer[])`
    return db
      .select({ amount: safeSum(transactions.amount), bucket, gifts: count() })
      .from(transactions)
      .where(countedWithin(span))
      .groupBy(bucket)
  },
  rows,
)

export const givingHeatmap = defineQuery(
  'analytics.givingHeatmap',
  (db, span: Span) => {
    const weekday = sql<number>`EXTRACT(ISODOW FROM ${localTime})::integer`
    const block = sql<number>`(EXTRACT(HOUR FROM ${localTime})::integer / 3)`
    return db
      .select({ block, gifts: count(), weekday })
      .from(transactions)
      .where(countedWithin(span))
      .groupBy(weekday, block)
  },
  rows,
)

export const paymentMethodOutcomes = defineQuery(
  'analytics.paymentMethodOutcomes',
  (db, span: Span) => {
    const latest = db
      .select({ method: payments.paymentMethod })
      .from(payments)
      .where(eq(payments.transactionId, transactions.id))
      .orderBy(desc(payments.id))
      .limit(1)
      .as('latest')
    return db
      .select({
        cancelled: countWhere(eq(transactions.status, 'cancelled')),
        failed: countWhere(eq(transactions.status, 'failed')),
        held: countWhere(eq(transactions.status, 'held')),
        method: latest.method,
        pending: countWhere(eq(transactions.status, 'pending')),
        refunded: countWhere(eq(transactions.status, 'refunded')),
        succeeded: countWhere(eq(transactions.status, COUNTED_STATUS)),
      })
      .from(transactions)
      .leftJoinLateral(latest, sql`true`)
      .where(createdWithin(span))
      .groupBy(latest.method)
  },
  rows,
)

export const countHeld = defineQuery(
  'analytics.countHeld',
  (db) => db.select({ value: count() }).from(transactions).where(eq(transactions.status, 'held')),
  (found) => found[0]?.value ?? 0,
)

/** The newest held payments by gift ID, with nothing about who gave. */
export const heldPayments = defineQuery(
  'analytics.heldPayments',
  (db, limit: number) =>
    db
      .select({ createdAt: transactions.createdAt, id: transactions.id })
      .from(transactions)
      .where(eq(transactions.status, 'held'))
      .orderBy(desc(transactions.createdAt))
      .limit(limit),
  rows,
)
