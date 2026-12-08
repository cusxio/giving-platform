import { describe, expect, it } from 'vitest'

import {
  busiestSentence,
  giftSizesTakeaway,
  monthBars,
  pickDay,
  presetsOf,
  signedInSentence,
  tooClose,
} from './period-readouts'

describe('a picked period', () => {
  const full = { end: '2026-12-31', start: '2026-12-01' }
  const lone = { end: null, start: '2026-12-10' }

  it('starts over from the day picked after a full period', () => {
    expect.hasAssertions()

    expect(pickDay(full, '2026-11-20')).toStrictEqual({ end: null, start: '2026-11-20' })
  })

  it('takes a second day as either end, first to last', () => {
    expect.hasAssertions()

    expect(pickDay(lone, '2026-12-16')).toStrictEqual({ end: '2026-12-16', start: '2026-12-10' })
    expect(pickDay(lone, '2026-12-04')).toStrictEqual({ end: '2026-12-10', start: '2026-12-04' })
    expect(pickDay(lone, '2026-12-10')).toStrictEqual(lone)
  })

  it('never closes under 7 days: a day too close starts over from it', () => {
    expect.hasAssertions()

    expect(pickDay(lone, '2026-12-13')).toStrictEqual({ end: null, start: '2026-12-13' })
  })

  it('marks the days within 6 of a lone first day, on both sides', () => {
    expect.hasAssertions()

    expect(
      ['2026-12-04', '2026-12-05', '2026-12-15', '2026-12-16'].map((day) => tooClose(lone, day)),
    ).toStrictEqual([false, true, true, false])
    expect(tooClose(lone, '2026-12-10')).toBe(false)
    expect(tooClose(full, '2026-12-02')).toBe(false)
  })
})

const rangesOf = (today: string) =>
  presetsOf(today).map((preset) => `${preset.label}: ${preset.range.start} to ${preset.range.end}`)

describe('the period presets', () => {
  it('resolve as the server reads them, so a short month widens to 7 days', () => {
    expect.hasAssertions()

    expect(rangesOf('2026-12-06')).toStrictEqual([
      'This month: 2026-11-30 to 2026-12-06',
      'Last quarter: 2026-07-01 to 2026-09-30',
      'This year: 2026-01-01 to 2026-12-06',
      'Last year: 2025-01-01 to 2025-12-31',
    ])
  })

  it('take last quarter from the year before in the first quarter', () => {
    expect.hasAssertions()

    expect(rangesOf('2026-02-10')[1]).toBe('Last quarter: 2025-10-01 to 2025-12-31')
  })
})

describe('the monthly bars', () => {
  it('stack each fund tithe first, with an empty month and the same month last year', () => {
    expect.hasAssertions()

    const bars = monthBars({
      monthly: [
        { amount: 100, fundName: 'Offering', month: '2026-03' },
        { amount: 300, fundName: 'Tithe', month: '2026-03' },
        { amount: 50, fundName: 'Tithe', month: '2026-04' },
      ],
      monthlyLastYear: [{ amount: 200, month: '2026-03' }],
      period: { end: '2026-05-31', start: '2026-03-01' },
    })

    expect(bars[0]).toStrictEqual({
      funds: [
        { amount: 300, fundName: 'Tithe' },
        { amount: 100, fundName: 'Offering' },
      ],
      month: '2026-03',
      prior: 200,
      total: 400,
    })
    expect(bars.map((bar) => [bar.month, bar.total, bar.prior])).toStrictEqual([
      ['2026-03', 400, 200],
      ['2026-04', 50, 0],
      ['2026-05', 0, 0],
    ])
  })
})

describe('the gift sizes takeaway', () => {
  it('gives the share of large gifts only with 10 or more of them', () => {
    expect.hasAssertions()

    expect(
      giftSizesTakeaway([
        { amount: 6000, band: '1000-plus', gifts: 4, priorAmount: 0, priorGifts: 0 },
        { amount: 500, band: 'under-50', gifts: 20, priorAmount: 0, priorGifts: 0 },
      ]),
    ).toBe('Fewer than 10 gifts were RM 500 or more, so no share is shown for them.')
    expect(
      giftSizesTakeaway([
        { amount: 6000, band: '500-999', gifts: 10, priorAmount: 0, priorGifts: 0 },
        { amount: 2000, band: 'under-50', gifts: 30, priorAmount: 0, priorGifts: 0 },
      ]),
    ).toBe('Gifts of RM 500 or more are 25% of gifts and 75% of the money.')
  })
})

describe('who gives, and when', () => {
  it('gives the signed-in share only with 10 gifts or more', () => {
    expect.hasAssertions()

    expect(
      signedInSentence({ guest: { amount: 250, gifts: 3 }, user: { amount: 750, gifts: 9 } }),
    ).toBe('Signed-in donors gave 75% of the money, in 75% of the gifts.')
    expect(
      signedInSentence({ guest: { amount: 250, gifts: 0 }, user: { amount: 750, gifts: 9 } }),
    ).toBeNull()
  })

  it('names the busiest three hours only when one is ahead, of 10 gifts or more', () => {
    expect.hasAssertions()

    expect(
      busiestSentence([
        { block: 3, gifts: 6, weekday: 7 },
        { block: 5, gifts: 4, weekday: 1 },
      ]),
    ).toBe(
      'More gifts arrive on Sunday between 9 am and 12 pm than in any other three hours of the week: 60% of them, Kuala Lumpur time.',
    )
    expect(
      busiestSentence([
        { block: 3, gifts: 5, weekday: 7 },
        { block: 5, gifts: 5, weekday: 1 },
      ]),
    ).toBeNull()
    expect(busiestSentence([{ block: 3, gifts: 9, weekday: 7 }])).toBeNull()
  })
})
