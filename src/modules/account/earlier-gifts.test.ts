import { describe, expect, it } from 'vitest'

import { earlierTotal, toEarlierGifts } from './earlier-gifts'

const AUG = new Date('2026-08-09T02:00:00Z')
const JUL = new Date('2026-07-12T02:00:00Z')

describe('earlier gifts', () => {
  it('groups each gift’s funds under it, in the order read, in ringgit', () => {
    expect.hasAssertions()

    expect(
      toEarlierGifts([
        { amount: 20_000, createdAt: AUG, fundName: 'Tithe', transactionId: 'T2' },
        { amount: 20_000, createdAt: JUL, fundName: 'Tithe', transactionId: 'T1' },
        { amount: 2000, createdAt: JUL, fundName: 'Offering', transactionId: 'T1' },
      ]),
    ).toStrictEqual([
      { amount: 200, createdAt: AUG, id: 'T2', items: [{ amount: 200, fundName: 'Tithe' }] },
      {
        amount: 220,
        createdAt: JUL,
        id: 'T1',
        items: [
          { amount: 200, fundName: 'Tithe' },
          { amount: 20, fundName: 'Offering' },
        ],
      },
    ])
  })

  it('adds a gift up in cents, so sen do not drift', () => {
    expect.hasAssertions()

    const [gift] = toEarlierGifts([
      { amount: 10, createdAt: JUL, fundName: 'Tithe', transactionId: 'T1' },
      { amount: 20, createdAt: JUL, fundName: 'Offering', transactionId: 'T1' },
    ])

    expect(gift?.amount).toBe(0.3)
  })

  it('is empty without guest gifts', () => {
    expect.hasAssertions()

    expect(toEarlierGifts([])).toStrictEqual([])
  })

  it('adds the gifts in cents, so ringgit never drifts', () => {
    expect.hasAssertions()

    expect(earlierTotal([{ amount: 0.1 }, { amount: 0.2 }, { amount: 420 }])).toBe(420.3)
  })
})
