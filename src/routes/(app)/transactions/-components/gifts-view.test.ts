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
  it('counts and adds only completed gifts, and lists the rest', () => {
    expect.hasAssertions()

    const view = giftsView(GIFTS, undefined, 1)

    expect(view).toMatchObject({ count: 2, listed: 5, total: 360.5 })
  })

  it('groups gifts by their Kuala Lumpur month, newest first', () => {
    expect.hasAssertions()

    const view = giftsView(GIFTS, undefined, 1)

    expect(
      view.months.map((month) => [month.key, month.lines.map((line) => line.gift.id)]),
    ).toStrictEqual([
      ['2026-11', ['T5', 'T4']],
      ['2026-10', ['T3', 'T2', 'T1']],
    ])
  })

  it("shows a fund's share of each gift, and the whole gift it is part of", () => {
    expect.hasAssertions()

    const view = giftsView(GIFTS, 'offering', 1)

    expect(view.months.flatMap((month) => month.lines)).toMatchObject([
      { amount: 10.5, fundNames: ['Offering'], partOf: 210.5 },
      { amount: 10, fundNames: ['Offering'], partOf: 210 },
    ])
    expect(view).toMatchObject({ count: 1, listed: 2, total: 10.5 })
  })

  it('reads 8 gifts a page and keeps a page number inside the pages there are', () => {
    expect.hasAssertions()

    const many = Array.from({ length: 17 }, (_, index) =>
      gift(`T${index}`, '2026-03-01T02:00:00Z', 'success', [['Tithe', 1]]),
    )

    expect(giftsView(many, undefined, 3).months[0]?.lines).toHaveLength(1)
    expect(giftsView(many, undefined, 9)).toMatchObject({ page: 3, pages: 3 })
    expect(giftsView(many, undefined, 0)).toMatchObject({ page: 1 })
    expect(giftsView([], undefined, 1)).toMatchObject({ listed: 0, page: 1, pages: 1, total: 0 })
  })
})
