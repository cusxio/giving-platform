import { isNotFound } from '@tanstack/react-router'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import { createFakeDb } from '#/server/testing/fake-db'
import { recordingLogger } from '#/server/testing/recording-logger'
import { errValue, okValue } from '#/server/testing/result'
import { MEMBER, testContext } from '#/server/testing/test-context'

import { givingDeviceCookie } from './giving-device.server'
import { ReceiptNotFound } from './payments.errors'
import type { getReceipt } from './payments.functions'
import type { ReceiptViewer, TransactionReceipt } from './receipt'
import { getReceiptAction, loadReceipt } from './receipt.server'
import { countCountedGiftsUntil, findReceipt, receiptItems } from './transactions.repository.server'

const io = vi.hoisted(() => ({ cookies: new Map<string, string>() }))

vi.mock(import('@tanstack/react-start/server'), () => ({
  getCookie: (name) => io.cookies.get(name),
}))

const WARN = 40
const ERROR = 50

function fail(): never {
  throw new Error('connection terminated')
}

const GAVE_AT = new Date('2026-10-01T10:00:00Z')
const HOUR = 60 * 60 * 1000
const DONOR_ID = 42

const transaction = {
  amount: 21_000,
  createdAt: GAVE_AT,
  id: 'txn_abc123',
  status: 'success' as const,
  userId: DONOR_ID,
}

const guest = { email: 'guest@example.com', firstName: 'Ada', status: 'guest' as const }
const member = { ...guest, status: 'active' as const }

const ITEMS = [
  { amount: 20_000, fundName: 'Tithe' },
  { amount: 1000, fundName: 'Offering' },
]

function receiptDb(
  overrides: {
    countedSoFar?: number
    message?: null | string
    status?: 'failed' | 'pending' | 'success'
    user?: typeof guest | typeof member
  } = {},
) {
  const { countedSoFar = 3, message = null, status = 'success', user = guest } = overrides
  return createFakeDb()
    .on(findReceipt, () => ({
      payment: message === null ? null : { message },
      transaction: { ...transaction, status },
      user,
    }))
    .on(receiptItems, () => ITEMS)
    .on(countCountedGiftsUntil, () => countedSoFar)
}

const SOMEONE: ReceiptViewer = { gaveHere: false, privacyMode: false, userId: null }
const OWNER: ReceiptViewer = { gaveHere: false, privacyMode: false, userId: DONOR_ID }
const GIVING_DEVICE: ReceiptViewer = { gaveHere: true, privacyMode: false, userId: null }

const read = (db: ReturnType<typeof receiptDb>, viewer: ReceiptViewer, now = GAVE_AT) =>
  loadReceipt({ db }, { now, transactionId: 'txn_abc123', viewer })

const GIFT = { createdAt: GAVE_AT, id: 'txn_abc123', status: 'success' }

describe('who sees the donor view of a receipt', () => {
  it('shows someone else only the status, the day and the ID, without reading the amounts', async () => {
    expect.hasAssertions()

    const db = receiptDb()

    expect(okValue(await read(db, SOMEONE))).toStrictEqual({ donor: null, gift: GIFT })
    expect(db.calls.map((call) => call.name)).toStrictEqual(['payments.findReceipt'])
  })

  it('shows a signed-in donor their name, email, funds and amounts', async () => {
    expect.hasAssertions()

    const db = receiptDb({ user: member })

    expect(
      okValue(await read(db, OWNER, new Date(GAVE_AT.getTime() + 400 * 24 * HOUR))),
    ).toStrictEqual({
      donor: {
        amount: 210,
        email: 'guest@example.com',
        eghlMessage: null,
        firstGift: false,
        firstName: 'Ada',
        guest: false,
        hideAmounts: false,
        items: [
          { amount: 200, fundName: 'Tithe' },
          { amount: 10, fundName: 'Offering' },
        ],
        signedIn: true,
      },
      gift: GIFT,
    })
    expect(db.roundTrips).toStrictEqual([
      ['payments.findReceipt'],
      ['payments.receiptItems', 'payments.countCountedGiftsUntil'],
    ])
  })

  it('shows the giving device the amounts for a day, without the name', async () => {
    expect.hasAssertions()

    const receipt = okValue(
      await read(receiptDb(), GIVING_DEVICE, new Date(GAVE_AT.getTime() + 23 * HOUR)),
    )

    expect(receipt.donor).toMatchObject({
      amount: 210,
      email: 'guest@example.com',
      firstName: null,
      guest: true,
      signedIn: false,
    })
  })

  it('keeps a member’s email off the giving device until they sign in', async () => {
    expect.hasAssertions()

    const receipt = okValue(await read(receiptDb({ user: member }), GIVING_DEVICE))

    expect(receipt.donor).toMatchObject({ email: null, firstName: null, guest: false })
  })

  it('stops showing the giving device the amounts after a day', async () => {
    expect.hasAssertions()

    const db = receiptDb()

    expect(
      okValue(await read(db, GIVING_DEVICE, new Date(GAVE_AT.getTime() + 24 * HOUR))),
    ).toStrictEqual({ donor: null, gift: GIFT })
  })

  it('shows another signed-in user only the status', async () => {
    expect.hasAssertions()

    const receipt = okValue(await read(receiptDb(), { ...OWNER, userId: MEMBER.id }))

    expect(receipt.donor).toBeNull()
  })

  it('hides a signed-in donor’s amounts when they keep amounts private', async () => {
    expect.hasAssertions()

    const signedIn = okValue(await read(receiptDb(), { ...OWNER, privacyMode: true }))
    const device = okValue(await read(receiptDb(), { ...GIVING_DEVICE, privacyMode: true }))

    expect(signedIn.donor?.hideAmounts).toBe(true)
    expect(device.donor?.hideAmounts).toBe(false)
  })
})

describe('what the donor view says', () => {
  it('marks the donor’s first gift that went through', async () => {
    expect.hasAssertions()

    const first = okValue(await read(receiptDb({ countedSoFar: 1 }), OWNER))
    const later = okValue(await read(receiptDb({ countedSoFar: 2 }), OWNER))
    const pending = okValue(await read(receiptDb({ countedSoFar: 1, status: 'pending' }), OWNER))

    expect(first.donor?.firstGift).toBe(true)
    expect(later.donor?.firstGift).toBe(false)
    expect(pending.donor?.firstGift).toBe(false)
  })

  it('counts the donor’s gifts up to this one', async () => {
    expect.hasAssertions()

    const db = receiptDb()
    await read(db, OWNER)

    expect(db.calls).toContainEqual({
      args: [DONOR_ID, GAVE_AT],
      name: 'payments.countCountedGiftsUntil',
    })
  })

  it('passes on what eGHL said about a failed payment', async () => {
    expect.hasAssertions()

    const receipt = okValue(
      await read(receiptDb({ message: 'The bank declined the card.', status: 'failed' }), OWNER),
    )

    expect(receipt.donor?.eghlMessage).toBe('The bank declined the card.')
  })

  it('is ReceiptNotFound when no transaction has the id', async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(findReceipt, () => null)

    const error = errValue(
      await loadReceipt({ db }, { now: GAVE_AT, transactionId: 'txn_gone', viewer: SOMEONE }),
    )
    expect(error).toBeInstanceOf(ReceiptNotFound)
    expect(error).toMatchObject({ transactionId: 'txn_gone' })
  })
})

/** A Set-Cookie header as the browser sends the cookie back. */
function asSent(header: string): Record<string, string> {
  const [pair = ''] = header.split(';')
  const [name = '', value = ''] = pair.split('=')
  return { [name]: decodeURIComponent(value) }
}

/** A receipt made a minute ago, read through the action by a browser holding only `cookies`. */
function readNow(
  viewer: null | typeof MEMBER,
  cookies: Record<string, string> = {},
  settings?: { privacyMode: boolean; userId: number },
) {
  io.cookies = new Map(Object.entries(cookies))
  const db = receiptDb().on(findReceipt, () => ({
    payment: null,
    transaction: { ...transaction, createdAt: new Date(Date.now() - 60_000) },
    user: guest,
  }))
  return getReceiptAction({
    context: testContext(viewer, { db }, settings),
    data: { transactionId: 'txn_abc123' },
  })
}

describe('reading a receipt', () => {
  it('answers the status to anyone holding the id, signed in or not', async () => {
    expect.hasAssertions()

    expectTypeOf<Awaited<ReturnType<typeof getReceipt>>>().toEqualTypeOf<
      TransactionReceipt<'cancelled' | 'failed' | 'held' | 'pending' | 'refunded' | 'success'>
    >()

    for (const viewer of [null, MEMBER]) {
      // oxlint-disable-next-line no-await-in-loop -- one call per viewer
      const receipt = await readNow(viewer)
      expect(receipt.donor).toBeNull()
      expect(receipt.gift).toMatchObject({ id: 'txn_abc123', status: 'success' })
    }
  })

  it('shows the amounts to the browser holding the giving device’s cookie', async () => {
    expect.hasAssertions()

    const header = givingDeviceCookie(testContext(null).deps.hashToken, 'txn_abc123')

    const receipt = await readNow(null, asSent(header))
    expect(receipt.donor).toMatchObject({ amount: 210, signedIn: false })
  })

  it('refuses a cookie someone made up from the receipt link', async () => {
    expect.hasAssertions()

    const receipt = await readNow(null, { gift_txn_abc123: 'txn_abc123' })
    expect(receipt.donor).toBeNull()
  })

  it('reads the signed-in donor’s privacy setting', async () => {
    expect.hasAssertions()

    const receipt = await readNow(
      { ...MEMBER, id: DONOR_ID },
      {},
      { privacyMode: true, userId: DONOR_ID },
    )
    expect(receipt.donor).toMatchObject({ hideAmounts: true, signedIn: true })
  })

  it('is not found when no transaction has the id, and says so in the log', async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(findReceipt, () => null)
    const { events, logger } = recordingLogger()

    await expect(
      getReceiptAction({
        context: testContext(null, { db, logger }),
        data: { transactionId: 'txn_gone' },
      }),
    ).rejects.toSatisfy(isNotFound)
    expect(events).toMatchObject([
      {
        event: 'transaction.receipt.not_found',
        level: WARN,
        msg: 'Receipt not found',
        transaction_id: 'txn_gone',
      },
    ])
  })

  it('throws a generic error for an id that is not a string, without a query', async () => {
    expect.hasAssertions()

    const db = createFakeDb()
    const { events, logger } = recordingLogger()

    await expect(
      getReceiptAction({ context: testContext(null, { db, logger }), data: { transactionId: 7 } }),
    ).rejects.toThrow(new Error('Invalid input'))
    expect(db.calls).toStrictEqual([])
    expect(events).toMatchObject([{ event: 'transaction.receipt.validation_failed', level: WARN }])
  })

  it('logs a failed read once and throws a generic error', async () => {
    expect.hasAssertions()

    const db = createFakeDb().on(findReceipt, fail)
    const { events, logger } = recordingLogger()

    await expect(
      getReceiptAction({
        context: testContext(null, { db, logger }),
        data: { transactionId: 'txn_abc123' },
      }),
    ).rejects.toThrow(new Error('Internal Server Error'))
    expect(events).toMatchObject([
      { event: 'transaction.receipt.failed', level: ERROR, op: findReceipt.queryName },
    ])
  })
})
