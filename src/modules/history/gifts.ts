import { centsToRinggit } from '#/core/money'
import type { TransactionStatus } from '#/core/transaction-status'

import { giveSearch } from './overview'

interface ListedItemRow {
  readonly amount: number
  readonly createdAt: Date
  readonly fundName: string
  readonly giftAmount: number
  readonly status: TransactionStatus
  readonly transactionId: string
}

interface DetailRow {
  readonly payment: { readonly message: null | string; readonly paidAt: Date | null } | null
  readonly transaction: {
    readonly amount: number
    readonly createdAt: Date
    readonly id: string
    readonly status: TransactionStatus
  }
}

/** A fund's share of a gift, in ringgit. */
interface GiftItem {
  readonly amount: number
  readonly fundName: string
}

/** One gift of the list, in ringgit. */
export interface Gift {
  readonly amount: number
  readonly createdAt: Date
  readonly id: string
  readonly items: readonly GiftItem[]
  readonly status: TransactionStatus
}

/** Folds fund rows, already in gift order, into one gift each. */
export function toGifts(rows: readonly ListedItemRow[]): Gift[] {
  const gifts: { -readonly [K in keyof Gift]: Gift[K] }[] = []
  for (const row of rows) {
    const item = { amount: centsToRinggit(row.amount), fundName: row.fundName }
    const last = gifts.at(-1)
    if (last?.id === row.transactionId) {
      last.items = [...last.items, item]
    } else {
      gifts.push({
        amount: centsToRinggit(row.giftAmount),
        createdAt: row.createdAt,
        id: row.transactionId,
        items: [item],
        status: row.status,
      })
    }
  }
  return gifts
}

/** One gift with what its sheet shows: when eGHL paid it and, for a failed gift, what eGHL said. */
export function giftDetail(
  found: DetailRow,
  itemRows: readonly { amountInCents: number; fundName: string }[],
) {
  const { payment, transaction } = found
  return {
    amount: centsToRinggit(transaction.amount),
    createdAt: transaction.createdAt,
    give: giveSearch(
      itemRows.map((row) => ({ amount: row.amountInCents, fundName: row.fundName })),
    ),
    id: transaction.id,
    items: itemRows.map((row) => ({
      amount: centsToRinggit(row.amountInCents),
      fundName: row.fundName,
    })),
    paidAt: payment?.paidAt ?? null,
    status: transaction.status,
    told: transaction.status === 'failed' ? (payment?.message ?? null) : null,
  }
}
