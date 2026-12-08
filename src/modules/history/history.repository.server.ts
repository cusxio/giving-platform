import { and, asc, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm'

import { clientTz } from '#/core/date'
import type { TransactionStatus } from '#/core/transaction-status'
import { COUNTED_STATUS, LISTED_STATUSES } from '#/core/transaction-status'
import { defineQuery, firstOrNull, rows } from '#/server/db.server'
import type { Transaction, User } from '#/server/schema.server'
import { funds, payments, transactionItems, transactions } from '#/server/schema.server'

/** The signed-in user whose giving history a query reads. */
export type Donor = Pick<User, 'id' | 'journey'>

export type TransactionId = Transaction['id']

/** A donor's transactions created in `[start, endExclusive)`; an unset bound leaves that side open. */
export interface DonorScope {
  readonly donor: Donor
  readonly endExclusive: Date | undefined
  readonly start: Date | undefined
}

/** A donor who chose to start fresh sees only what they gave while signed in, not as a guest. */
function startFreshOnly(journey: Donor['journey']) {
  return journey === 'start_fresh' ? eq(transactions.createdAs, 'user') : undefined
}

function inScope(scope: DonorScope) {
  return [
    eq(transactions.userId, scope.donor.id),
    scope.start ? gte(transactions.createdAt, scope.start) : undefined,
    scope.endExclusive ? lt(transactions.createdAt, scope.endExclusive) : undefined,
    startFreshOnly(scope.donor.journey),
  ]
}

export const recentTransactions = defineQuery(
  'history.recentTransactions',
  (db, scope: DonorScope) =>
    db
      .select({
        amount: transactions.amount,
        createdAt: transactions.createdAt,
        funds: sql<
          string[]
        >`coalesce(array_agg(${funds.name} order by ${transactionItems.id}) filter (where ${funds.name} is not null), '{}')`,
        id: transactions.id,
        status: transactions.status,
      })
      .from(transactions)
      .leftJoin(transactionItems, eq(transactionItems.transactionId, transactions.id))
      .leftJoin(funds, eq(funds.id, transactionItems.fundId))
      .where(and(...inScope(scope), inArray(transactions.status, LISTED_STATUSES)))
      .groupBy(transactions.id)
      .orderBy(desc(transactions.createdAt))
      .limit(5),
  rows,
)

export const successGiftItems = defineQuery(
  'history.successGiftItems',
  (db, scope: DonorScope) =>
    db
      .select({
        amount: transactionItems.amount,
        createdAt: transactions.createdAt,
        fundName: funds.name,
        giftAmount: transactions.amount,
        transactionId: transactions.id,
      })
      .from(transactionItems)
      .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
      .innerJoin(funds, eq(transactionItems.fundId, funds.id))
      .where(and(...inScope(scope), eq(transactions.status, COUNTED_STATUS)))
      .orderBy(asc(transactions.createdAt), asc(transactionItems.id)),
  rows,
)

export const newestGiftItems = defineQuery(
  'history.newestGiftItems',
  (db, donor: Donor, statuses: readonly TransactionStatus[]) => {
    const newest = db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, donor.id),
          inArray(transactions.status, [...statuses]),
          startFreshOnly(donor.journey),
        ),
      )
      .orderBy(desc(transactions.createdAt))
      .limit(1)
    return db
      .select({
        amount: transactionItems.amount,
        createdAt: transactions.createdAt,
        fundName: funds.name,
        giftAmount: transactions.amount,
        status: transactions.status,
      })
      .from(transactionItems)
      .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
      .innerJoin(funds, eq(transactionItems.fundId, funds.id))
      .where(inArray(transactionItems.transactionId, newest))
      .orderBy(asc(transactionItems.id))
  },
  rows,
)

/** Kuala Lumpur calendar years with a successful transaction, ascending. */
export const successYears = defineQuery(
  'history.successYears',
  (db, donor: Donor) => {
    const year =
      sql<number>`EXTRACT(YEAR FROM ${transactions.createdAt} AT TIME ZONE ${clientTz})::integer`.as(
        'year',
      )
    return db
      .selectDistinct({ year })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, donor.id),
          eq(transactions.status, COUNTED_STATUS),
          startFreshOnly(donor.journey),
        ),
      )
      .orderBy(asc(year))
  },
  (found) => found.map(({ year }) => year),
)

/** Every fund row of the donor's listed gifts in scope, newest gift first. */
export const listedGiftItems = defineQuery(
  'history.listedGiftItems',
  (db, scope: DonorScope) =>
    db
      .select({
        amount: transactionItems.amount,
        createdAt: transactions.createdAt,
        fundName: funds.name,
        giftAmount: transactions.amount,
        status: transactions.status,
        transactionId: transactions.id,
      })
      .from(transactionItems)
      .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
      .innerJoin(funds, eq(transactionItems.fundId, funds.id))
      .where(and(...inScope(scope), inArray(transactions.status, LISTED_STATUSES)))
      .orderBy(desc(transactions.createdAt), desc(transactions.id), asc(transactionItems.id)),
  rows,
)

/** A transaction with its latest payment reply, if eGHL sent one. */
export const transactionById = defineQuery(
  'history.transactionById',
  (db, transactionId: TransactionId) =>
    db
      .select({
        payment: {
          message: payments.message,
          method: payments.paymentMethod,
          paidAt: payments.paidAt,
        },
        transaction: {
          amount: transactions.amount,
          createdAt: transactions.createdAt,
          id: transactions.id,
          status: transactions.status,
          userId: transactions.userId,
        },
      })
      .from(transactions)
      .leftJoin(payments, eq(payments.transactionId, transactions.id))
      .where(eq(transactions.id, transactionId))
      .orderBy(desc(payments.id))
      .limit(1),
  firstOrNull,
)

/** A transaction's fund rows, in the order they were added. */
export const transactionItemsOf = defineQuery(
  'history.transactionItemsOf',
  (db, transactionId: TransactionId) =>
    db
      .select({ amountInCents: transactionItems.amount, fundName: funds.name })
      .from(transactionItems)
      .innerJoin(funds, eq(funds.id, transactionItems.fundId))
      .where(eq(transactionItems.transactionId, transactionId))
      .orderBy(asc(transactionItems.id)),
  rows,
)
