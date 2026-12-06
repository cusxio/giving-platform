import { describe, expect, it } from 'vitest'

import type { EveryYear } from '#/modules/analytics'

import {
  estimateOf,
  growthNote,
  lineLook,
  runningTakeaway,
  shownYears,
  weeklyTakeaway,
} from './pace'

/** A year of equal weeks, up to `weeks`. */
const weeksOf = (year: number, weekly: number, weeks = 52) =>
  Array.from({ length: weeks }, (_, index) => ({
    cumulative: weekly * (index + 1),
    week: index + 1,
    weekly,
    year,
  }))

const everyYear: EveryYear = {
  firstDay: '2024-01-03',
  firstYear: 2024,
  kpis: {
    bestFullYear: { received: 1040, year: 2025 },
    growth: { from: 2024, rate: 0.2, to: 2025 },
    received: { gifts: 30, received: 2550 },
    thisYear: { change: { kind: 'against', prior: 900 }, received: 990 },
  },
  pace: {
    lastWeek: 45,
    points: [...weeksOf(2024, 10), ...weeksOf(2025, 20), ...weeksOf(2026, 22, 45)],
    thisWeek: { days: 6, lastYear: 25 },
  },
  today: '2026-11-10',
  year: 2026,
  years: [
    {
      change: { kind: 'against', prior: 900 },
      donors: 12,
      gifts: 12,
      median: 50,
      received: 990,
      year: 2026,
    },
    {
      change: { kind: 'against', prior: 520 },
      donors: 12,
      gifts: 12,
      median: 50,
      received: 1040,
      year: 2025,
    },
    {
      change: { kind: 'first-year' },
      donors: 12,
      gifts: 12,
      median: 50,
      received: 520,
      year: 2024,
    },
  ],
}

const withThisYear = (change: EveryYear['kpis']['thisYear']['change']): EveryYear => ({
  ...everyYear,
  kpis: { ...everyYear.kpis, thisYear: { change, received: 990 } },
})

describe('the running takeaway', () => {
  it('sets this year against the same days of last year, and every earlier year', () => {
    expect.hasAssertions()

    expect(runningTakeaway(everyYear)).toBe(
      '2026 is 10% ahead of the same days of 2025, and ahead of every earlier year at this point.',
    )
    expect(runningTakeaway(withThisYear({ kind: 'against', prior: 990 }))).toBe(
      '2026 is level with the same days of 2025.',
    )
    expect(runningTakeaway(withThisYear({ kind: 'against', prior: 1100 }))).toBe(
      '2026 is 10% behind the same days of 2025.',
    )
    expect(runningTakeaway(withThisYear({ kind: 'first-year' }))).toBe(
      'Running total from 1 January, one line per year.',
    )
  })
})

describe('the estimate', () => {
  it("follows last year's weeks from today, scaled by how far this year is ahead", () => {
    expect.hasAssertions()

    const estimate = estimateOf(everyYear)

    expect(estimate?.values).toHaveLength(8)
    expect(estimate?.values[0]).toBe(990)
    expect(estimate?.values[1]).toBeCloseTo(1012)
    expect(estimate?.end).toBeCloseTo(1144)
  })

  it('is not drawn without the same days of last year', () => {
    expect.hasAssertions()

    expect(estimateOf(withThisYear({ kind: 'first-year' }))).toBeNull()
    expect(estimateOf(withThisYear({ kind: 'against', prior: 0 }))).toBeNull()
  })
})

describe('the weekly takeaway', () => {
  it("reads today's part week against the same days last year", () => {
    expect.hasAssertions()

    expect(weeklyTakeaway(everyYear, [2025, 2026], 2026, false)).toBe(
      'Week 45 so far, 6 days: RM 22. The same 6 days last year: RM 25. Its biggest week began 1 Jan, with RM 22.',
    )
  })

  it("names an earlier year's biggest week, against the year shown beside it", () => {
    expect.hasAssertions()

    expect(weeklyTakeaway(everyYear, [2024, 2025], 2024, false)).toBe(
      'Each week of 2024 against 2025. Its biggest week began 1 Jan, with RM 10.',
    )
    expect(weeklyTakeaway(everyYear, [2024, 2025], 2024, true)).not.toMatch(/RM\s?\d/u)
  })
})

describe('the pace chart years', () => {
  const years = [2022, 2023, 2024, 2025, 2026]

  it('shows every year as a running total, and two years each week', () => {
    expect.hasAssertions()

    expect(shownYears(years, 'running', 2024)).toBe(years)
    expect(shownYears(years, 'weekly', 2024)).toStrictEqual([2023, 2024])
    expect(shownYears(years, 'weekly', 2022)).toStrictEqual([2022, 2023])
    expect(shownYears([2026], 'weekly', 2026)).toStrictEqual([2026])
  })

  it('keeps this year bright, picks out another year, and fades older years', () => {
    expect.hasAssertions()

    expect(lineLook(2026, 'running', 2026, 2023).color).toBe('var(--color-fg)')
    expect(lineLook(2023, 'running', 2026, 2023).color).toBe('var(--color-link)')
    expect(lineLook(2025, 'running', 2026, 2023)).toMatchObject({ dashed: true, opacity: 0.9 })
    expect(lineLook(2018, 'running', 2026, 2023)).toMatchObject({ dashed: true, opacity: 0.35 })
  })

  it('draws the picked year bright each week, and the other year faint', () => {
    expect.hasAssertions()

    expect(lineLook(2023, 'weekly', 2026, 2023)).toMatchObject({
      color: 'var(--color-fg)',
      dashed: false,
    })
    expect(lineLook(2026, 'weekly', 2026, 2023)).toMatchObject({
      color: 'var(--color-fg-faint)',
      dashed: true,
    })
  })
})

describe('the growth note', () => {
  it('gives growth per year beside the full years it comes from', () => {
    expect.hasAssertions()

    expect(growthNote(everyYear, false)).toContain(
      'Growth per year, 2024 to 2025: RM 1,040 in 2025 against RM 520 in 2024 is 100% more over 1 year, about 20% a year.',
    )
    expect(
      growthNote({ ...everyYear, kpis: { ...everyYear.kpis, growth: null } }, false),
    ).toBeNull()
  })
})
