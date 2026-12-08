import { describe, expect, it } from 'vitest'

import {
  allChartLabel,
  allDelta,
  closedFundsNote,
  expiryWhen,
  fundsScope,
  paceReadout,
  percentShares,
  periodWords,
  rhythmTitle,
  yearChartLabel,
  yearDelta,
} from './overview-text'

const kl = (local: string) => new Date(`${local}+08:00`)

/** Intl puts a no-break space after RM; these read it as a space. */
const words = (text: string | null) => text?.replaceAll('\u00A0', ' ') ?? null

// 13 Nov is day 316 of 2026.
const TODAY = 316

const yearHero = (total: number, lastYearSameDay: number | null, today: number | null = TODAY) => ({
  kind: 'year' as const,
  lastYear: lastYearSameDay === null ? null : [0, lastYearSameDay, 5750],
  lastYearSameDay,
  thisYear: [0, total],
  today,
  total,
  year: 2026,
})

const pace = (year: number, atToday: number, total: number) => ({
  runningTotals: Array.from({ length: 365 }, (_, day) => (day < TODAY ? 0 : atToday)).map(
    (value, day) => (day === 364 ? total : value),
  ),
  total,
  year,
})

const allHero = (current: number, lastAtToday: number) => ({
  kind: 'all' as const,
  lastYearSameDay: lastAtToday,
  since: kl('2024-12-08T10:00:00'),
  today: TODAY,
  total: current + 5750 + 600,
  years: [
    { runningTotals: [current], total: current, year: 2026 },
    pace(2025, lastAtToday, 5750),
    pace(2024, 0, 600),
  ] as [ReturnType<typeof pace>, ...ReturnType<typeof pace>[]],
})

describe('the line under the year’s total', () => {
  it('says how much more than by this day last year, with last year’s figure', () => {
    expect.hasAssertions()

    expect(words(yearDelta(yearHero(5900, 5210), false))).toBe(
      'RM 690 more than by this day last year (RM 5,210)',
    )
  })

  it('says the same, to the sen', () => {
    expect.hasAssertions()

    expect(words(yearDelta(yearHero(5210, 5210), false))).toBe('The same as by this day last year')
    expect(words(yearDelta(yearHero(5210.01, 5210), false))).toMatch(/^RM 0\.01 more/u)
  })

  it('never says behind: a smaller total names only last year’s figure', () => {
    expect.hasAssertions()

    expect(words(yearDelta(yearHero(4000, 6480), false))).toBe('RM 6,480 by this day last year')
  })

  it('compares a year that is over with all of the year before', () => {
    expect.hasAssertions()

    expect(words(yearDelta(yearHero(6000, 5750, null), false))).toBe(
      'RM 250 more than in 2025 (RM 5,750)',
    )
    expect(words(yearDelta(yearHero(5000, 5750, null), false))).toBe('RM 5,750 in 2025')
  })

  it('hides last year’s figure with the amounts, and says nothing without one', () => {
    expect.hasAssertions()

    expect(words(yearDelta(yearHero(5900, 5210), true))).toBe('Last year’s figure is hidden too')
    expect(words(yearDelta(yearHero(5900, null), false))).toBeNull()
    expect(words(yearDelta(yearHero(5900, 0), false))).toBeNull()
  })
})

describe('the all-years hero', () => {
  it('gives this year so far and all of last year under the total', () => {
    expect.hasAssertions()

    expect(words(allDelta(allHero(5900, 5210), false))).toBe(
      'RM 5,900 in 2026 so far, RM 5,750 in all of 2025',
    )
    expect(words(allDelta(allHero(5900, 5210), true))).toBe(
      'RM ••• in 2026 so far, RM ••• in all of 2025',
    )
  })

  it('reads out this year against last year by the same day, more, same or less', () => {
    expect.hasAssertions()

    expect(words(paceReadout(allHero(5900, 5210), 2026, false))).toBe(
      'By today you have given RM 5,900 in 2026, RM 690 more than by the same day in 2025.',
    )
    expect(words(paceReadout(allHero(5210, 5210), 2026, false))).toBe(
      'By today you have given RM 5,210 in 2026, the same as by the same day in 2025.',
    )
    expect(words(paceReadout(allHero(4000, 5210), 2026, false))).toBe(
      'By today you have given RM 4,000 in 2026. By the same day in 2025 you had given RM 5,210.',
    )
  })

  it('reads out a past year by today’s date, and the first year by its first gift', () => {
    expect.hasAssertions()

    expect(words(paceReadout(allHero(5900, 5210), 2025, false))).toBe(
      'By 13 Nov 2025 you had given RM 5,210. The year ended at RM 5,750.',
    )
    expect(words(paceReadout(allHero(5900, 5210), 2024, false))).toBe(
      'Your first gift came in December 2024. The year ended at RM 600.',
    )
  })

  it('reads out no amounts when they are hidden', () => {
    expect.hasAssertions()

    expect(words(paceReadout(allHero(5900, 5210), 2025, true))).toBe(
      'Amounts are hidden. Pick a year to see its line on the chart.',
    )
  })
})

describe('the chart labels', () => {
  it('name the year chart’s figures, or say they are hidden', () => {
    expect.hasAssertions()

    expect(words(yearChartLabel(yearHero(5900, 5210), false))).toBe(
      'Running total of your giving in 2026 against 2025. By 13 Nov you had given RM 5,900, against RM 5,210 by the same day in 2025. 2025 ended at RM 5,750.',
    )
    expect(words(yearChartLabel(yearHero(5900, 5210), true))).toBe(
      'Running total of your giving in 2026 against 2025, by month. Amounts are hidden.',
    )
  })

  it('name each year’s total on the all-years chart', () => {
    expect.hasAssertions()

    expect(words(allChartLabel(allHero(5900, 5210), false))).toBe(
      'Running total within each year, 2024 to 2026. 2026 so far RM 5,900, 2025 RM 5,750, 2024 RM 600.',
    )
  })
})

describe('the overview’s words', () => {
  it('name the period the cards cover', () => {
    expect.hasAssertions()

    expect(periodWords(yearHero(1, null))).toBe('this year')
    expect(periodWords(yearHero(1, null, null))).toBe('in 2026')
    expect(periodWords(allHero(1, 1))).toBe('since December 2024')
    expect(fundsScope(yearHero(1, null))).toBe('Completed gifts in 2026')
    expect(fundsScope(allHero(1, 1))).toBe('Completed gifts since December 2024')
  })

  it('count the months given in', () => {
    expect.hasAssertions()

    expect(rhythmTitle(9, 'this year')).toBe('You gave in 9 months this year')
    expect(rhythmTitle(1, 'in 2025')).toBe('You gave in 1 month in 2025')
  })

  it('round shares to whole percentages that add up to 100', () => {
    expect.hasAssertions()

    expect(percentShares([4200 / 5900, 650 / 5900, 550 / 5900, 500 / 5900])).toStrictEqual([
      71, 11, 9, 9,
    ])
    expect(percentShares([1 / 3, 1 / 3, 1 / 3])).toStrictEqual([34, 33, 33])
    expect(percentShares([])).toStrictEqual([])
  })

  it('name the funds a repeated gift leaves out', () => {
    expect.hasAssertions()

    expect(closedFundsNote([{ fundName: 'Tithe' }, { fundName: 'Building' }])).toBe(
      'Building is no longer open for gifts, so it is left out.',
    )
    expect(closedFundsNote([{ fundName: 'Building' }, { fundName: 'Hall' }])).toBe(
      'Building and Hall are no longer open for gifts, so they are left out.',
    )
    expect(closedFundsNote([{ fundName: 'Tithe' }])).toBeNull()
  })

  it('say whether a saved card expires this month or next, by Kuala Lumpur month', () => {
    expect.hasAssertions()

    expect(expiryWhen({ month: 11, year: 2026 }, kl('2026-11-13T10:00:00'))).toBe('this month')
    expect(expiryWhen({ month: 12, year: 2026 }, kl('2026-11-30T23:30:00'))).toBe('next month')
    expect(expiryWhen({ month: 12, year: 2026 }, kl('2026-12-01T00:30:00'))).toBe('this month')
  })
})
