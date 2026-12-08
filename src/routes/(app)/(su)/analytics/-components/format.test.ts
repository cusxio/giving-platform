import { describe, expect, it, vi } from 'vitest'

import {
  changeOver,
  changeText,
  compactMoney,
  gaveAgainText,
  groupCount,
  nextGiftReadout,
  monthsOf,
  partialMonthsNote,
  rangeText,
  secondGiftReadout,
  shareText,
  yearChangeText,
} from './format'

describe('a change against last year', () => {
  it.each([
    [108.2, 100, { text: 'Up 8.2%', tone: 'up' }],
    [82, 100, { text: 'Down 18.0%', tone: 'down' }],
    [100, 100, { text: 'Same as last year', tone: 'flat' }],
    [5, 0, { text: 'None last year', tone: 'up' }],
    [0, 0, { text: 'None either year', tone: 'flat' }],
  ])('reads %d against %d as %o', (value, prior, expected) => {
    expect.hasAssertions()

    expect(changeText(value, prior)).toStrictEqual(expected)
  })
})

describe('a change with fewer than 10 behind it', () => {
  it.each([
    [{ prior: 2, value: 4 }, '— under 10'],
    [{ prior: 23, value: 9 }, '— under 10'],
    [{ prior: 10, value: 10 }, 'Up 8.2%'],
  ])('reads %o as %s', (behind, text) => {
    expect.hasAssertions()

    expect(changeOver(behind, changeText(108.2, 100)).text).toBe(text)
  })
})

describe("a year's change", () => {
  const against = 'the same days of 2025'

  it('reads as more or less than the year it is set against', () => {
    expect.hasAssertions()

    expect(yearChangeText(1100, { kind: 'against', prior: 1000 }, against)).toStrictEqual({
      text: '10% more than the same days of 2025',
      tone: 'up',
    })
    expect(yearChangeText(900, { kind: 'against', prior: 1000 }, against).text).toBe(
      '10% less than the same days of 2025',
    )
    expect(yearChangeText(1001, { kind: 'against', prior: 1000 }, against).text).toBe(
      'The same as the same days of 2025',
    )
    expect(yearChangeText(50, { kind: 'against', prior: 0 }, against).text).toBe(
      'None in the same days of 2025',
    )
  })

  it('names a first year and a first full year instead of a change', () => {
    expect.hasAssertions()

    expect(yearChangeText(500, { kind: 'first-year' }, against).text).toBe('First year')
    expect(yearChangeText(500, { kind: 'first-full-year' }, against).text).toBe('First full year')
  })
})

describe('a compact amount', () => {
  it.each([
    [371_800, 'RM\u00A0372k'],
    [1_530_000, 'RM\u00A01.53M'],
    [5500, 'RM\u00A05.5k'],
    [5000, 'RM\u00A05k'],
  ])('reads %d as %s', (amount, text) => {
    expect.hasAssertions()

    expect(compactMoney(amount, false)).toBe(text)
  })
})

describe('a small group', () => {
  it('reads as a dash under 10, and has no percent with fewer than 10 behind it', () => {
    expect.hasAssertions()

    expect(groupCount(9)).toBe('— under 10')
    expect(groupCount(1200)).toBe('1,200')
    expect(shareText(2, 9)).toBeNull()
    expect(shareText(5, 10)).toBe('50%')
  })

  it('gives the gave-again rate as counts under 10, and as a percent from 10', () => {
    expect.hasAssertions()

    expect(gaveAgainText(null, null)).toBe('Gave again within 12 months: not enough history yet.')
    expect(gaveAgainText({ gaveAgain: 2, of: 3 }, null)).toBe(
      'Gave again within 12 months: 2 of 3 donors.',
    )
    expect(gaveAgainText({ gaveAgain: 24, of: 78 }, { gaveAgain: 35, of: 70 })).toBe(
      'Gave again within 12 months: 31% of 78 donors, against 50% a year earlier.',
    )
    expect(gaveAgainText({ gaveAgain: 24, of: 78 }, { gaveAgain: 5, of: 9 })).toBe(
      'Gave again within 12 months: 31% of 78 donors.',
    )
  })
})

describe('the months of a period', () => {
  it('runs from its first month to its last, across a year end', () => {
    expect.hasAssertions()

    expect(monthsOf({ end: '2026-02-10', start: '2025-11-20' })).toStrictEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ])
  })

  it('names each month the chart holds only some days of', () => {
    expect.hasAssertions()

    expect(partialMonthsNote({ end: '2026-11-13', start: '2026-01-01' })).toBe(
      'Nov counts 1 to 13 Nov in both years.',
    )
    expect(partialMonthsNote({ end: '2026-02-28', start: '2025-12-20' })).toBe(
      'Dec counts 20 to 31 Dec in both years.',
    )
    expect(partialMonthsNote({ end: '2026-11-13', start: '2026-11-07' })).toBe(
      'Nov counts 7 to 13 Nov in both years.',
    )
    expect(partialMonthsNote({ end: '2026-11-30', start: '2026-11-01' })).toBe('')
  })
})

describe('the days of a period', () => {
  it.each(['UTC', 'America/Los_Angeles', 'Asia/Kuala_Lumpur', 'Pacific/Kiritimati'])(
    'read as the same Kuala Lumpur days on a host in %s',
    (hostTz) => {
      expect.hasAssertions()

      vi.stubEnv('TZ', hostTz)
      try {
        expect(rangeText({ end: '2026-11-10', start: '2026-01-01' })).toBe('1 Jan to 10 Nov 2026')
        expect(rangeText({ end: '2026-03-08', start: '2025-12-31' })).toBe(
          '31 Dec 2025 to 8 Mar 2026',
        )
        expect(rangeText({ end: '2026-12-06', start: '2026-12-01' }, ' – ')).toBe('1 – 6 Dec 2026')
      } finally {
        vi.unstubAllEnvs()
      }
    },
  )
})

describe('giving again', () => {
  const window = { end: '2026-09-09', start: '2025-09-10' }

  it('reads the share of new donors who gave a second time, beside a year earlier', () => {
    expect.hasAssertions()

    expect(
      secondGiftReadout({
        prior: { gaveAgain: 13, of: 21 },
        value: { gaveAgain: 16, of: 24 },
        window,
      }),
    ).toStrictEqual({
      lines: ['16 of 24 new donors', '62% a year earlier'],
      small: false,
      value: '67%',
    })
  })

  it('dashes under 10 new donors, and leaves out a year earlier under 10', () => {
    expect.hasAssertions()

    expect(
      secondGiftReadout({ prior: { gaveAgain: 1, of: 2 }, value: { gaveAgain: 5, of: 9 }, window }),
    ).toStrictEqual({ lines: [], small: true, value: '— under 10' })
    expect(
      secondGiftReadout({ prior: { gaveAgain: 1, of: 2 }, value: { gaveAgain: 5, of: 10 }, window })
        .lines,
    ).toStrictEqual(['5 of 10 new donors'])
  })

  it('reads the median days to the next gift, beside a year earlier', () => {
    expect.hasAssertions()

    expect(
      nextGiftReadout({
        prior: { gifts: 427, medianDays: 1 },
        value: { gifts: 623, medianDays: 31 },
      }),
    ).toStrictEqual({
      lines: ['Half of repeat gifts came sooner', '1 day a year earlier'],
      small: false,
      value: '31 days',
    })
    expect(
      nextGiftReadout({ prior: { gifts: 0, medianDays: 0 }, value: { gifts: 9, medianDays: 4 } }),
    ).toStrictEqual({ lines: [], small: true, value: '— under 10' })
  })
})
