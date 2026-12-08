import { describe, expect, it } from 'vitest'

import type { TransactionStatus } from '#/core/transaction-status'
import type { GiftRow } from '#/modules/history'

import { giftsView } from './gifts-view'

const gift = (
  id: string,
  createdAt: string,
  status: TransactionStatus,
  items: [string, number][],
): GiftRow => ({
  amount: items.reduce((total, [, amount]) => total + amount, 0),
  createdAt: new Date(createdAt),
  id,
  items: items.map(([fundName, amount]) => ({ amount, fundName })),
  status,
})

const GIFTS = [
  gift('T5', '2026-11-13T02:00:00Z', 'success', [
    ['Tithe', 200],
    ['Offering', 10.5],
  ]),
  gift('T4', '2026-11-09T12:00:00Z', 'pending', [['Tithe', 200]]),
  gift('T3', '2026-10-08T02:00:00Z', 'held', [['Tithe', 200]]),
  gift('T2', '2026-10-01T01:00:00Z', 'failed', [
    ['Tithe', 200],
    ['Offering', 10],
  ]),
  // 1 Oct 01:00 in Kuala Lumpur is still 30 Sep in UTC.
  gift('T1', '2026-09-30T17:00:00Z', 'success', [['Mission', 150]]),
]

describe('the gifts list', () => {
  it('counts and adds only gifts that went through, and lists the rest', () => {
    expect.hasAssertions()

    expect(giftsView(GIFTS)).toMatchObject({ count: 2, listed: 5, total: 360.5 })
  })

  it('holds every gift being confirmed in one group, whatever its month', () => {
    expect.hasAssertions()

    const view = giftsView(GIFTS)

    expect(view.confirming.map((line) => line.gift.id)).toStrictEqual(['T4', 'T3'])
  })

  it('groups the rest by their Kuala Lumpur month, newest first, with what went through', () => {
    expect.hasAssertions()

    const view = giftsView(GIFTS)

    expect(
      view.months.map((month) => [month.key, month.total, month.lines.map((line) => line.gift.id)]),
    ).toStrictEqual([
      ['2026-11', 210.5, ['T5']],
      ['2026-10', 150, ['T2', 'T1']],
    ])
  })

  it("shows a fund's share of each gift, and the whole gift it is part of", () => {
    expect.hasAssertions()

    const view = giftsView(GIFTS, 'offering')

    expect(view.months.flatMap((month) => month.lines)).toMatchObject([
      { amount: 10.5, fundNames: ['Offering'], partOf: 210.5 },
      { amount: 10, fundNames: ['Offering'], partOf: 210 },
    ])
    expect(view).toMatchObject({ count: 1, listed: 2, total: 10.5 })
    expect(view.months.map((month) => month.total)).toStrictEqual([10.5, 0])
  })

  it('lists a whole year at once', () => {
    expect.hasAssertions()

    const many = Array.from({ length: 40 }, (_, index) =>
      gift(`T${index}`, '2026-03-01T02:00:00Z', 'success', [['Tithe', 1]]),
    )

    expect(giftsView(many).months[0]?.lines).toHaveLength(40)
    expect(giftsView([])).toStrictEqual({
      confirming: [],
      count: 0,
      listed: 0,
      months: [],
      total: 0,
    })
  })
})
