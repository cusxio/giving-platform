import { describe, expect, it } from 'vitest'

import type { Reachable } from '#/core/transaction-status'
import { sourcesOf } from '#/core/transaction-status'
import { createDriverDb } from '#/server/testing/driver-db'
import { errValue, okValue } from '#/server/testing/result'

import type { PaymentRecord, Settling, Transition } from './payment-outcome'
import { planTransition } from './payment-outcome'
import {
  findProviderTxnIds,
  findReceipt,
  guestGiftItems,
  insertPendingGuestTransaction,
  insertTransactionItems,
  lockTransaction,
  moveTransaction,
  receiptItems,
} from './transactions.repository.server'

const TRANSACTION_ID = 'T2000000000000000001'

const record: PaymentRecord = {
  amountInCents: 100,
  currency: 'MYR',
  message: '',
  method: 'CC',
  paidAt: null,
  providerTxnId: '',
  transactionId: TRANSACTION_ID,
}

async function sent(run: (db: ReturnType<typeof createDriverDb>) => Promise<unknown>) {
  const statements: { params: unknown[]; sql: string }[] = []
  const db = createDriverDb((sql, params) => {
    statements.push({ params, sql: sql.replaceAll(/\s+/gu, ' ') })
    return Promise.resolve({ rows: [] })
  })
  await run(db)
  return statements
}

const lockedAs = (status: string) =>
  createDriverDb(() => Promise.resolve({ rowCount: 1, rows: [[100, 'guest', status, 7]] })).run(
    lockTransaction(TRANSACTION_ID),
  )

const OUTCOME_INTO = {
  cancelled: {
    kind: 'cancelled',
    record: { ...record, message: 'Buyer cancelled', providerTxnId: '' },
  },
  failed: { kind: 'failed', record },
  held: { card: null, kind: 'succeeded', record: { ...record, amountInCents: 9900 } },
  refunded: {
    kind: 'refunded',
    record: { ...record, message: 'Transaction refunded' },
    refund: { kind: 'none' },
  },
  success: { card: null, kind: 'succeeded', record },
} as const satisfies Record<Reachable, Settling>

const planned = (to: Reachable): Transition => {
  const plan = planTransition(
    {
      amountInCents: record.amountInCents,
      createdAs: 'guest',
      providerTxnIds: [],
      status: 'pending',
      userId: 1,
    },
    OUTCOME_INTO[to],
  )
  if (plan.kind === 'absorb') {
    throw new Error('expected a transition')
  }
  return plan.transition
}

describe('the settlement statements', () => {
  it('locks the row for update', async () => {
    expect.hasAssertions()

    const statements = await sent((db) => db.run(lockTransaction(TRANSACTION_ID)))

    expect(statements).toStrictEqual([
      {
        params: [TRANSACTION_ID],
        sql:
          'select "amount", "created_as", "status", "user_id" from "transactions" ' +
          'where "transactions"."id" = $1 for update',
      },
    ])
  })

  it('reads the locked row with its status', async () => {
    expect.hasAssertions()

    expect(okValue(await lockedAs('pending'))).toStrictEqual({
      amountInCents: 100,
      createdAs: 'guest',
      status: 'pending',
      userId: 7,
    })
  })

  it('reads the gateway TxnID of every payments row of the transaction', async () => {
    expect.hasAssertions()

    const statements = await sent((db) => db.run(findProviderTxnIds(TRANSACTION_ID)))

    expect(statements).toStrictEqual([
      {
        params: [TRANSACTION_ID],
        sql:
          'select "provider_transaction_id" from "payments" ' +
          'where "payments"."transaction_id" = $1',
      },
    ])
  })

  it('fails the lock, naming the value, when the status is not one the table knows', async () => {
    expect.hasAssertions()

    const failure = errValue(await lockedAs('voided'))

    expect(failure).toMatchObject({
      _tag: 'InfraError',
      op: 'payments.lockTransaction',
      reason: 'failed',
    })
    expect(failure.cause).toMatchObject({
      message:
        'transaction status "voided" is not one of pending, success, failed, held, cancelled, refunded',
      name: 'UnknownStatusError',
    })
  })

  it.each([
    ['success', 'in ($4, $5, $6)', ['pending', 'failed', 'cancelled']],
    ['failed', 'in ($4)', ['pending']],
    ['held', 'in ($4, $5, $6)', ['pending', 'failed', 'cancelled']],
    ['cancelled', 'in ($4)', ['pending']],
    ['refunded', 'in ($4)', ['pending']],
  ] as const)(
    'moves into %s only from the statuses the table lists',
    async (to, sources, params) => {
      expect.hasAssertions()

      const [statement] = await sent((db) => db.run(moveTransaction(planned(to))))

      expect(statement?.sql).toBe(
        'update "transactions" set "status" = $1, "updated_at" = $2 ' +
          `where ("transactions"."id" = $3 and "transactions"."status" ${sources}) returning "status"`,
      )
      expect(statement?.params).toStrictEqual([to, expect.any(String), TRANSACTION_ID, ...params])
    },
  )
})

describe('the receipt read', () => {
  it('joins only the latest payments row, so a corrected row shows its success', async () => {
    expect.hasAssertions()

    const statements = await sent((db) => db.run(findReceipt(TRANSACTION_ID)))

    expect(statements).toStrictEqual([
      {
        params: [TRANSACTION_ID, 1],
        sql:
          'select "payments"."message", "transactions"."amount", "transactions"."created_at", ' +
          '"transactions"."id", "transactions"."status", "transactions"."user_id", ' +
          '"users"."email", "users"."first_name", "users"."status" from "transactions" ' +
          'inner join "users" on "users"."id" = "transactions"."user_id" ' +
          'left join "payments" on "payments"."transaction_id" = "transactions"."id" ' +
          'where "transactions"."id" = $1 order by "payments"."id" desc limit $2',
      },
    ])
  })

  it('lists the funds largest first, then by name', async () => {
    expect.hasAssertions()

    const statements = await sent((db) => db.run(receiptItems(TRANSACTION_ID)))

    expect(statements).toStrictEqual([
      {
        params: [TRANSACTION_ID],
        sql:
          'select "transaction_items"."amount", "funds"."name" from "transaction_items" ' +
          'inner join "funds" on "funds"."id" = "transaction_items"."fund_id" ' +
          'where "transaction_items"."transaction_id" = $1 ' +
          'order by "transaction_items"."amount" desc, "funds"."name" asc',
      },
    ])
  })
})

describe('the earlier guest gifts', () => {
  it('reads only the guest gifts that went through, newest first', async () => {
    expect.hasAssertions()

    const statements = await sent((db) => db.run(guestGiftItems(7)))

    expect(statements).toStrictEqual([
      {
        params: [7, 'guest', 'success'],
        sql:
          'select "transaction_items"."amount", "transactions"."created_at", "funds"."name", ' +
          '"transactions"."id" from "transactions" ' +
          'inner join "transaction_items" on "transaction_items"."transaction_id" = "transactions"."id" ' +
          'inner join "funds" on "funds"."id" = "transaction_items"."fund_id" ' +
          'where ("transactions"."user_id" = $1 and "transactions"."created_as" = $2 ' +
          'and "transactions"."status" = $3) ' +
          'order by "transactions"."created_at" desc, "transactions"."id" desc, ' +
          '"transaction_items"."amount" desc, "funds"."name" asc',
      },
    ])
  })
})

// oxlint-disable typescript/no-misused-spread -- each spread is a forgery tsc must refuse
describe('the transition moveTransaction takes', () => {
  it('can be made only by planTransition', () => {
    expect.hasAssertions()

    const real = planned('success')
    const forgeries = [
      // @ts-expect-error an object literal is not a planned transition
      () => moveTransaction({ from: 'pending', to: 'success', transactionId: TRANSACTION_ID }),
      () => {
        // @ts-expect-error a typed literal is not a planned transition
        const typed: Transition = { from: 'success', to: 'failed', transactionId: TRANSACTION_ID }
        return moveTransaction(typed)
      },
      () => {
        // @ts-expect-error a spread copies the fields but not the planner's mark
        const respread: Transition = { ...real, from: 'success' }
        return moveTransaction(respread)
      },
      // @ts-expect-error nothing moves a row back to pending
      () => moveTransaction({ ...real, to: 'pending' }),
      // @ts-expect-error a spread cannot retarget another transaction
      () => moveTransaction({ ...real, transactionId: 'someone-else' }),
      // @ts-expect-error pending has no sources
      () => sourcesOf('pending'),
    ]

    expect(forgeries).toHaveLength(6)
  })

  it('cannot be retargeted after planning', () => {
    expect.hasAssertions()

    const real = planned('success')

    expect(() => Object.assign(real, { transactionId: 'someone-else' })).toThrow(TypeError)
    expect(real.transactionId).toBe(TRANSACTION_ID)
  })
})
// oxlint-enable typescript/no-misused-spread

describe('the pending contribution statements', () => {
  const GUEST = { amount: 1225, email: 'donor@give.test', id: TRANSACTION_ID }

  it("inserts the guest's transaction by selecting the guest row, so a registered email inserts nothing", async () => {
    expect.hasAssertions()

    const statements = await sent((db) => db.run(insertPendingGuestTransaction(GUEST)))

    expect(statements).toStrictEqual([
      {
        params: [TRANSACTION_ID, 1225, 'donor@give.test'],
        sql:
          'insert into "transactions" ("id", "amount", "created_as", "status", "user_id") ' +
          'select $1::varchar, $2::integer, \'guest\', \'pending\', "users"."id" from "users" ' +
          'where "users"."email" = $3 and "users"."status" = \'guest\' returning "id"',
      },
    ])
  })

  it("reads the guest transaction's id, or null when nothing was inserted", async () => {
    expect.hasAssertions()

    const inserted = createDriverDb(() =>
      Promise.resolve({ rowCount: 1, rows: [{ id: TRANSACTION_ID }] }),
    )
    const skipped = createDriverDb(() => Promise.resolve({ rowCount: 0, rows: [] }))

    expect(okValue(await inserted.run(insertPendingGuestTransaction(GUEST)))).toStrictEqual({
      id: TRANSACTION_ID,
    })
    expect(okValue(await skipped.run(insertPendingGuestTransaction(GUEST)))).toBeNull()
  })

  it('inserts the items by selecting the transaction row, so a missing transaction inserts nothing', async () => {
    expect.hasAssertions()

    const statements = await sent((db) =>
      db.run(
        insertTransactionItems(TRANSACTION_ID, [
          { amount: 225, fundId: 'fund_mission' },
          { amount: 1000, fundId: 'fund_general' },
        ]),
      ),
    )

    expect(statements).toStrictEqual([
      {
        params: ['fund_mission', 225, 'fund_general', 1000, TRANSACTION_ID],
        sql:
          'insert into "transaction_items" ("transaction_id", "fund_id", "amount") ' +
          'select "transactions"."id", item.fund_id, item.amount from "transactions", ' +
          '(values ($1::varchar, $2::integer), ($3::varchar, $4::integer)) as item (fund_id, amount) ' +
          'where "transactions"."id" = $5',
      },
    ])
  })
})
