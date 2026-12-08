import { Result } from 'better-result'
import { Type } from 'typebox'
import { Compile } from 'typebox/compile'

import { now } from '#/core/date'
import { COUNTED_STATUS, TRANSACTION_STATUSES } from '#/core/transaction-status'
import { unexpiredSavedCards } from '#/modules/payments/server'
import { requireUser } from '#/server/authorize.server'
import type { Deps } from '#/server/deps.server'
import type { Parsed } from '#/server/input.server'
import { noInput, parseWith } from '#/server/input.server'
import { defineRead, toNotFound } from '#/server/procedure.server'

import { giftDetail, toGifts } from './gifts'
import { TransactionNotFound } from './history.errors'
import type { Donor, TransactionId } from './history.repository.server'
import {
  listedGiftItems,
  newestGiftItems,
  recentTransactions,
  successGiftItems,
  successYears,
  transactionById,
  transactionItemsOf,
} from './history.repository.server'
import type { OverviewYear } from './overview'
import {
  defaultYear,
  giftScopeFor,
  klYear,
  repeatable,
  scopeFor,
  summarizeOverview,
} from './overview'

/**
 * The overview of `year`, or, with no year, of the year the page opens on. Without a year it reads
 * this year and last year's recent gifts at once, so the January rule costs no second round trip.
 */
export async function loadOverview(
  deps: Pick<Deps, 'db'>,
  input: { readonly donor: Donor; readonly now: Date; readonly year: OverviewYear | undefined },
) {
  const { donor, now: at } = input
  const shared = [
    newestGiftItems(donor, TRANSACTION_STATUSES),
    newestGiftItems(donor, [COUNTED_STATUS]),
    unexpiredSavedCards(donor.id),
    successYears(donor),
  ] as const

  if (input.year !== undefined) {
    const { year } = input
    const read = await deps.db.batch([
      successGiftItems(giftScopeFor(donor, year)),
      recentTransactions(scopeFor(donor, year)),
      ...shared,
    ])
    return read.map(([giftItems, recent, newestAny, newestSuccess, cards, years]) =>
      summarizeOverview(
        year,
        { cards, giftItems, newestAny, newestSuccess, recent, successYears: years },
        at,
      ),
    )
  }

  const thisYear = klYear(at)
  const read = await deps.db.batch([
    successGiftItems({
      ...scopeFor(donor, thisYear),
      start: giftScopeFor(donor, thisYear - 1).start,
    }),
    recentTransactions(scopeFor(donor, thisYear)),
    recentTransactions(scopeFor(donor, thisYear - 1)),
    ...shared,
  ])
  return read.map(
    ([giftItems, recentNow, recentBefore, newestAny, newestSuccess, cards, years]) => {
      const year = defaultYear(years, thisYear)
      const recent = year === thisYear ? recentNow : recentBefore
      return summarizeOverview(
        year,
        { cards, giftItems, newestAny, newestSuccess, recent, successYears: years },
        at,
      )
    },
  )
}

/** The donor's newest gift that went through, to give the same again. */
export async function loadLastGift(deps: Pick<Deps, 'db'>, donor: Donor) {
  const read = await deps.db.run(newestGiftItems(donor, [COUNTED_STATUS]))
  return read.map((rows) => repeatable(rows))
}

export function loadAvailableYears(deps: Pick<Deps, 'db'>, donor: Donor) {
  return deps.db.run(successYears(donor))
}

/** The donor's listed gifts in a year, or every year, newest first. */
export async function loadGifts(
  deps: Pick<Deps, 'db'>,
  input: { readonly donor: Donor; readonly year: OverviewYear },
) {
  const read = await deps.db.run(listedGiftItems(scopeFor(input.donor, input.year)))
  return read.map((rows) => toGifts(rows))
}

/** The gift and its items, if it has items and belongs to the viewer. */
export async function findOwnTransaction(
  deps: Pick<Deps, 'db'>,
  input: { readonly transactionId: TransactionId; readonly viewerId: Donor['id'] },
) {
  const read = await deps.db.batch([
    transactionById(input.transactionId),
    transactionItemsOf(input.transactionId),
  ])
  return read.andThen(([found, items]) =>
    found === null || found.transaction.userId !== input.viewerId || items.length === 0
      ? Result.err(new TransactionNotFound())
      : Result.ok(giftDetail(found, items)),
  )
}

const yearInput = parseWith(
  Compile(Type.Object({ year: Type.Union([Type.Literal('all'), Type.Integer()]) })),
)
/** A Kuala Lumpur calendar year, or `all`. */
export type YearInput = Parsed<typeof yearInput>

const overviewInput = parseWith(
  Compile(Type.Object({ year: Type.Optional(Type.Union([Type.Literal('all'), Type.Integer()])) })),
)
/** A Kuala Lumpur calendar year, `all`, or none for the year the overview opens on. */
export type OverviewInput = Parsed<typeof overviewInput>

export const getOverviewAction = defineRead({
  auth: requireUser,
  event: 'history.overview',
  input: overviewInput,
  run: ({ deps, user }, { year }) =>
    loadOverview(deps, { donor: { id: user.id, journey: user.journey }, now: now(), year }),
  wire: {},
})

export const getLastGiftAction = defineRead({
  auth: requireUser,
  event: 'history.last_gift',
  input: noInput,
  run: ({ deps, user }) => loadLastGift(deps, { id: user.id, journey: user.journey }),
  wire: {},
})

export const getAvailableYearsAction = defineRead({
  auth: requireUser,
  event: 'history.available_years',
  input: noInput,
  run: ({ deps, user }) => loadAvailableYears(deps, { id: user.id, journey: user.journey }),
  wire: {},
})

export const getGiftsAction = defineRead({
  auth: requireUser,
  event: 'history.gifts',
  input: yearInput,
  run: ({ deps, user }, { year }) =>
    loadGifts(deps, { donor: { id: user.id, journey: user.journey }, year }),
  wire: {},
})

const transactionInput = parseWith(Compile(Type.Object({ transactionId: Type.String() })))
export type TransactionInput = Parsed<typeof transactionInput>

export const getTransactionAction = defineRead({
  auth: requireUser,
  event: 'history.transaction',
  input: transactionInput,
  run: ({ deps, user }, { transactionId }) =>
    findOwnTransaction(deps, { transactionId, viewerId: user.id }),
  wire: { TransactionNotFound: () => toNotFound() },
})
