import { monthLabel } from '#/core/formatters'
import type { EveryYear } from '#/modules/analytics'

import { count, money, shortMonth } from './format'

export type Measure = 'running' | 'weekly'

type Point = EveryYear['pace']['points'][number]

/** Days 365 and 366 fold into week 52. */
const LAST_WEEK = 52

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

const lastWeekDays = (year: number) => (isLeap(year) ? 9 : 8)

/** Each year's points, week 1 first. */
function weeksOf(points: readonly Point[], year: number): Point[] {
  return (
    points
      .filter((point) => point.year === year)
      // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
      .sort((a, b) => a.week - b.week)
  )
}

/** Every year oldest first, from the points. */
export function yearsOf(points: readonly Point[]): number[] {
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  return [...new Set(points.map((point) => point.year))].sort((a, b) => a - b)
}

/** Every year as a running total. Each week, the picked year and the one before it, or after it for the first. */
export function shownYears(years: readonly number[], measure: Measure, picked: number) {
  if (measure === 'running') {
    return years
  }
  const at = years.indexOf(picked)
  const partner = years[at - 1] ?? years[at + 1]
  return years.filter((year) => year === picked || year === partner)
}

/**
 * The values a year's line draws, one a week. Each week, this year stops at the last full week:
 * a part week is never set against a full one.
 */
export function seriesOf(everyYear: EveryYear, year: number, measure: Measure): number[] {
  const weeks = weeksOf(everyYear.pace.points, year)
  if (measure === 'running') {
    return weeks.map((point) => point.cumulative)
  }
  const weekly = weeks.map((point) => point.weekly)
  return year === everyYear.year ? weekly.slice(0, everyYear.pace.lastWeek - 1) : weekly
}

/** The top of the amount axis, rounded up to half a power of ten. */
export function niceTop(largest: number) {
  if (largest <= 0) {
    return 100
  }
  const step = 10 ** Math.floor(Math.log10(largest)) / 2
  return Math.ceil(largest / step) * step
}

/** Rounds an estimate to three figures, so it never reads as exact. */
export function aboutAmount(amount: number) {
  if (amount <= 0) {
    return 0
  }
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(amount)) - 2)
  return Math.round(amount / unit) * unit
}

export interface Estimate {
  /** Last year's whole total, scaled by how far this year is ahead of its same days. */
  readonly end: number
  readonly lastYear: number
  readonly soFar: number
  /** From today's week to week 52. */
  readonly values: readonly number[]
}

/** The rest of this year if it follows last year's weeks. An estimate, never a goal. */
export function estimateOf(everyYear: EveryYear): Estimate | null {
  const { change, received } = everyYear.kpis.thisYear
  const lastYear = everyYear.year - 1
  const lastTotal = everyYear.years.find((row) => row.year === lastYear)?.received
  const lastWeeks = weeksOf(everyYear.pace.points, lastYear)
  if (change.kind !== 'against' || change.prior <= 0 || lastTotal === undefined) {
    return null
  }
  const ratio = received / change.prior
  const { lastWeek } = everyYear.pace
  const values = Array.from({ length: LAST_WEEK - lastWeek + 1 }, (_, index) => {
    const week = lastWeek + index
    const after = (lastWeeks[week - 1]?.cumulative ?? change.prior) - change.prior
    return index === 0 ? received : received + Math.max(0, after) * ratio
  })
  return { end: lastTotal * ratio, lastYear, soFar: received, values }
}

const runningAt = (everyYear: EveryYear, year: number) =>
  weeksOf(everyYear.pace.points, year)[everyYear.pace.lastWeek - 1]?.cumulative ?? 0

export function runningTakeaway(everyYear: EveryYear) {
  const { change, received } = everyYear.kpis.thisYear
  const { year } = everyYear
  if (change.kind !== 'against' || change.prior <= 0) {
    return 'Running total from 1 January, one line per year.'
  }
  const ahead = Math.round((received / change.prior - 1) * 100)
  const sameDays = `the same days of ${year - 1}`
  const position =
    ahead === 0
      ? `level with ${sameDays}`
      : `${Math.abs(ahead)}% ${ahead > 0 ? 'ahead of' : 'behind'} ${sameDays}`
  const earlier = yearsOf(everyYear.pace.points).filter((other) => other < year - 1)
  const aheadOfEvery =
    ahead > 0 &&
    earlier.length > 0 &&
    earlier.every((other) => received > runningAt(everyYear, other))
  return `${year} is ${position}${aheadOfEvery ? ', and ahead of every earlier year at this point' : ''}.`
}

const days = (value: number) => `${count.format(value)} ${value === 1 ? 'day' : 'days'}`

/** The year's biggest week, or `null` for a year without gifts. */
function biggestWeek(everyYear: EveryYear, year: number, hidden: boolean) {
  const weekly = seriesOf(everyYear, year, 'weekly')
  const largest = Math.max(0, ...weekly)
  if (largest === 0) {
    return null
  }
  const index = weekly.indexOf(largest)
  const start = new Date(Date.UTC(year, 0, 1 + index * 7))
  const ran = index === LAST_WEEK - 1 ? ` and ran ${days(lastWeekDays(year))}` : ''
  return `Its biggest week began ${start.getUTCDate()} ${shortMonth(start.getUTCMonth() + 1)}${ran}, with ${money(largest, hidden)}.`
}

/** Whether today's week is drawn: this year is shown and has a line. */
export const showsToday = (everyYear: EveryYear, shown: readonly number[]) =>
  shown.includes(everyYear.year) && weeksOf(everyYear.pace.points, everyYear.year).length > 0

export function weeklyTakeaway(
  everyYear: EveryYear,
  shown: readonly number[],
  picked: number,
  hidden: boolean,
) {
  const { lastWeek, thisWeek } = everyYear.pace
  const biggest = biggestWeek(everyYear, picked, hidden)
  if (showsToday(everyYear, shown)) {
    const soFar = weeksOf(everyYear.pace.points, everyYear.year)[lastWeek - 1]?.weekly ?? 0
    const hadLastYear = yearsOf(everyYear.pace.points).includes(everyYear.year - 1)
    return [
      `Week ${lastWeek} so far, ${days(thisWeek.days)}: ${money(soFar, hidden)}.`,
      hadLastYear
        ? `The same ${days(thisWeek.days)} last year: ${money(thisWeek.lastYear, hidden)}.`
        : '',
      picked === everyYear.year ? (biggest ?? '') : '',
    ]
      .filter((part) => part !== '')
      .join(' ')
  }
  const other = shown.find((year) => year !== picked)
  const intro =
    other === undefined ? `Each week of ${picked}.` : `Each week of ${picked} against ${other}.`
  return biggest === null ? intro : `${intro} ${biggest}`
}

export function paceFootnote(everyYear: EveryYear, measure: Measure, shown: readonly number[]) {
  const today = showsToday(everyYear, shown)
  if (measure === 'weekly') {
    return [
      'Each week shows the picked year and the year before, since every year at once would tangle.',
      today
        ? `Week ${everyYear.pace.lastWeek} has ${days(everyYear.pace.thisWeek.days)} so far, so ${everyYear.year}’s line stops at the last full week: a part week is never set against a full one.`
        : '',
      'Pick a year to change which two.',
    ]
      .filter((part) => part !== '')
      .join(' ')
  }
  const startedLate =
    everyYear.firstDay !== null &&
    everyYear.years.some((row) => row.change.kind === 'first-full-year')
  return [
    'Each line restarts on 1 January.',
    startedLate && everyYear.firstDay !== null
      ? `${everyYear.firstYear} starts in ${monthLabel(Number(everyYear.firstDay.slice(5, 7)), 'long')}, when giving began.`
      : '',
    today ? 'Thin dashed line: today.' : '',
    estimateOf(everyYear) === null
      ? ''
      : `Dotted line: the estimate for the rest of ${everyYear.year}.`,
    'Pick a year to bring it forward.',
  ]
    .filter((part) => part !== '')
    .join(' ')
}

/** Week 52's length, named for the leap year among the years shown. */
export function lastWeekLabel(shown: readonly number[]) {
  const leap = shown.find((year) => isLeap(year))
  return `Week 52 · 8 days${leap === undefined ? '' : `, 9 in ${leap}`}`
}

export interface LineLook {
  readonly color: string
  readonly dashed: boolean
  readonly opacity: number
  readonly width: number
}

const AGE_OPACITY = [0.9, 0.7, 0.5, 0.35]

/** This year bright, the picked year in blue, older years dashed and fading. Each week, the picked year bright. */
export function lineLook(
  year: number,
  measure: Measure,
  thisYear: number,
  picked: number,
): LineLook {
  if (measure === 'weekly') {
    return year === picked
      ? { color: 'var(--color-fg)', dashed: false, opacity: 1, width: 2.25 }
      : { color: 'var(--color-fg-faint)', dashed: true, opacity: 1, width: 1.5 }
  }
  if (year === thisYear) {
    return {
      color: 'var(--color-fg)',
      dashed: false,
      opacity: 1,
      width: picked === year ? 2.5 : 2.25,
    }
  }
  if (year === picked) {
    return { color: 'var(--color-link)', dashed: false, opacity: 1, width: 2.25 }
  }
  const age = Math.min(thisYear - year, AGE_OPACITY.length)
  return {
    color: 'var(--color-fg-secondary)',
    dashed: true,
    opacity: AGE_OPACITY[age - 1] ?? 0.35,
    width: 1.5,
  }
}

/** Growth per year beside the years it comes from, or `null` without two full years. */
export function growthNote(everyYear: EveryYear, hidden: boolean) {
  const { growth } = everyYear.kpis
  if (growth === null) {
    return null
  }
  const receivedIn = (year: number) =>
    everyYear.years.find((row) => row.year === year)?.received ?? 0
  const from = receivedIn(growth.from)
  const to = receivedIn(growth.to)
  const span = growth.to - growth.from
  const total = Math.round((to / from - 1) * 100)
  const perYear = Math.round(growth.rate * 100)
  const fullYears = everyYear.years.filter(
    (row) => row.year >= growth.from && row.year <= growth.to,
  ).length
  return [
    `Growth per year, ${growth.from} to ${growth.to}: ${money(to, hidden)} in ${growth.to} against ${money(from, hidden)} in ${growth.from}`,
    ` is ${Math.abs(total)}% ${total >= 0 ? 'more' : 'less'} over ${span} ${span === 1 ? 'year' : 'years'},`,
    ` about ${Math.abs(perYear)}% ${perYear >= 0 ? '' : 'less '}a year.`,
    ` With only ${fullYears} full years this figure swings widely, so it sits here beside the years it comes from, not in a tile of its own.`,
  ].join('')
}
