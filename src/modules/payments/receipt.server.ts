import { getCookie } from '@tanstack/react-start/server'
import { Result } from 'better-result'
import { Type } from 'typebox'
import { Compile } from 'typebox/compile'

import { anyone } from '#/server/authorize.server'
import type { Deps } from '#/server/deps.server'
import type { Parsed } from '#/server/input.server'
import { parseWith } from '#/server/input.server'
import { defineRead, toNotFound } from '#/server/procedure.server'

import { gaveOnThisDevice } from './giving-device.server'
import { ReceiptNotFound } from './payments.errors'
import type { ReceiptViewer } from './receipt'
import { donorAccess, toTransactionReceipt } from './receipt'
import type { TransactionId } from './transactions.repository.server'
import { countCountedGiftsUntil, findReceipt, receiptItems } from './transactions.repository.server'

/** The receipt as `viewer` may see it. Only the donor's view reads the amounts. */
export function loadReceipt(
  deps: Pick<Deps, 'db'>,
  input: {
    readonly now: Date
    readonly transactionId: TransactionId
    readonly viewer: ReceiptViewer
  },
) {
  const { now, transactionId, viewer } = input
  return Result.gen(async function* receipt() {
    const row = yield* Result.await(deps.db.run(findReceipt(transactionId)))
    if (row === null) {
      return Result.err(new ReceiptNotFound({ transactionId }))
    }
    const access = donorAccess(row.transaction, viewer, now)
    if (access === null) {
      return Result.ok(toTransactionReceipt(row, null))
    }
    const [items, countedSoFar] = yield* Result.await(
      deps.db.batch([
        receiptItems(transactionId),
        countCountedGiftsUntil(row.transaction.userId, row.transaction.createdAt),
      ]),
    )
    return Result.ok(
      toTransactionReceipt(row, { access, countedSoFar, items, privacyMode: viewer.privacyMode }),
    )
  })
}

const receiptInput = parseWith(Compile(Type.Object({ transactionId: Type.String() })))
export type ReceiptInput = Parsed<typeof receiptInput>

/**
 * Anyone holding the transaction id may read the receipt's status. The amounts, funds and name
 * show only to the donor: signed in, or on the device that gave, for a day.
 */
export const getReceiptAction = defineRead({
  auth: anyone,
  event: 'transaction.receipt',
  input: receiptInput,
  run: ({ deps, user, userSettings }, { transactionId }) =>
    loadReceipt(deps, {
      now: new Date(),
      transactionId,
      viewer: {
        gaveHere: gaveOnThisDevice(deps.hashToken, transactionId, getCookie),
        privacyMode: userSettings?.privacyMode ?? false,
        userId: user?.id ?? null,
      },
    }),
  wire: {
    ReceiptNotFound: (error) =>
      toNotFound({
        event: 'transaction.receipt.not_found',
        fields: { transaction_id: error.transactionId },
        msg: 'Receipt not found',
      }),
  },
})
