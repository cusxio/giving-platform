import type { Fund } from '#/core/brand/funds'
import { funds } from '#/core/brand/funds'
import { TZDate, clientTz } from '#/core/date'
import { createCurrencyFormatter, createDateFormatter, monthLabel } from '#/core/formatters'
import type { Analytics, Change, Range, Rate } from '#/modules/analytics'

/** A group, band or fund under this shows a dash, and a percent needs this many behind it. */
const MIN_GROUP = 10

export const UNDER_TEN = '— under 10'

export const NO_VALUE = '—'

const whole = createCurrencyFormatter({ maximumFractionDigits: 0, showSymbol: true })
const exact = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

/** As `RM 371,800`, or `RM •••` with amounts hidden. */
export const money = (amount: number, hidden: boolean) => whole.format(amount, hidden)

/** As `RM 150.00`. */
export const exactMoney = (amount: number, hidden: boolean) => exact.format(amount, hidden)

/** As `RM 372k` or `RM 1.53M`, for an axis or a chip. */
export function compactMoney(amount: number, hidden: boolean) {
  const thousands = Math.round(amount / 1000)
  if (hidden || amount < 1000) {
    return whole.format(amount, hidden)
  }
  if (thousands >= 1000) {
    return `RM ${(amount / 1_000_000).toFixed(2)}M`
  }
  if (amount >= 10_000) {
    return `RM ${thousands}k`
  }
  return `RM ${(amount / 1000).toFixed(1).replace(/\.0$/u, '')}k`
}

export const count = new Intl.NumberFormat('en-MY')

export const percent = (share: number) => `${Math.round(share * 100)}%`

export const isSmall = (value: number) => value < MIN_GROUP

/** A count, or a dash under 10. */
export const groupCount = (value: number) => (isSmall(value) ? UNDER_TEN : count.format(value))

/** A share as a percent, or `null` with fewer than 10 behind it. */
export const shareText = (part: number, of: number) => (isSmall(of) ? null : percent(part / of))

export type Tone = 'down' | 'flat' | 'up'

export const TONE_TEXT: Record<Tone, string> = {
  down: 'text-missed',
  flat: 'text-fg-label',
  up: 'text-went',
}

interface Toned {
  readonly text: string
  readonly tone: Tone
}

/** A figure against the same days last year, as `Up 9.7%`. */
export function changeText(value: number, prior: number): Toned {
  if (prior === 0) {
    return value === 0
      ? { text: 'None either year', tone: 'flat' }
      : { text: 'None last year', tone: 'up' }
  }
  const change = (value - prior) / prior
  if (Math.abs(change) < 0.0005) {
    return { text: 'Same as last year', tone: 'flat' }
  }
  return {
    text: `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change * 100).toFixed(1)}%`,
    tone: change > 0 ? 'up' : 'down',
  }
}

/** A change, or a dash when fewer than 10 stand behind either side of it. */
export function changeOver(behind: { prior: number; value: number }, change: Toned): Toned {
  return isSmall(behind.value) || isSmall(behind.prior)
    ? { text: '— under 10', tone: 'flat' }
    : change
}

/** A year against `against`, as `10% more than the same days of 2025`. */
export function yearChangeText(value: number, change: Change, against: string): Toned {
  if (change.kind === 'first-year') {
    return { text: 'First year', tone: 'flat' }
  }
  if (change.kind === 'first-full-year') {
    return { text: 'First full year', tone: 'flat' }
  }
  if (change.prior === 0) {
    return { text: `None in ${against}`, tone: 'flat' }
  }
  const points = Math.round(((value - change.prior) / change.prior) * 100)
  if (points === 0) {
    return { text: `The same as ${against}`, tone: 'flat' }
  }
  return {
    text: `${Math.abs(points)}% ${points > 0 ? 'more' : 'less'} than ${against}`,
    tone: points > 0 ? 'up' : 'down',
  }
}

/** `YYYY-MM-DD` as its parts. */
const partsOf = (iso: string) => ({
  day: Number(iso.slice(8, 10)),
  month: Number(iso.slice(5, 7)),
  year: Number(iso.slice(0, 4)),
})

export const shortMonth = (month: number) => monthLabel(month, 'long').slice(0, 3)

const dayMonthYear = createDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' })

/** As `13 Nov 2026`. */
export function dayText(iso: string) {
  const { day, month, year } = partsOf(iso)
  return dayMonthYear.format(new TZDate(year, month - 1, day, clientTz))
}

/** As `1 Jan to 13 Nov 2026`, or `1 – 13 Nov 2026` joined by an en dash. */
export function rangeText(range: Range, joiner = ' to ') {
  const start = partsOf(range.start)
  const end = partsOf(range.end)
  if (start.year !== end.year) {
    return `${dayText(range.start)}${joiner}${dayText(range.end)}`
  }
  if (start.month !== end.month) {
    return `${start.day} ${shortMonth(start.month)}${joiner}${dayText(range.end)}`
  }
  return `${start.day}${joiner}${dayText(range.end)}`
}

/** The months a period touches, as `YYYY-MM`, first to last. */
export function monthsOf(range: Range): string[] {
  const months: string[] = []
  let { month, year } = partsOf(range.start)
  const last = range.end.slice(0, 7)
  for (;;) {
    const key = `${year}-${String(month).padStart(2, '0')}`
    months.push(key)
    if (key >= last) {
      return months
    }
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
}

/** As `November 2026`. */
export const monthYearText = (month: string) =>
  `${monthLabel(Number(month.slice(5, 7)), 'long')} ${month.slice(0, 4)}`

const lastDayOf = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

const counts = (month: number, from: number, to: number) =>
  `${shortMonth(month)} counts ${from} to ${to} ${shortMonth(month)} in both years.`

/** Says which months of the chart hold only some of their days, as `Nov counts 1 to 13 Nov in both years.` */
export function partialMonthsNote(range: Range) {
  const start = partsOf(range.start)
  const end = partsOf(range.end)
  const startsLate = start.day !== 1
  const endsEarly = end.day !== lastDayOf(end.year, end.month)
  if (range.start.slice(0, 7) === range.end.slice(0, 7)) {
    return startsLate || endsEarly ? counts(end.month, start.day, end.day) : ''
  }
  return [
    startsLate ? counts(start.month, start.day, lastDayOf(start.year, start.month)) : '',
    endsEarly ? counts(end.month, 1, end.day) : '',
  ]
    .filter((note) => note !== '')
    .join(' ')
}

const isFund = (key: string): key is Fund => (funds as readonly string[]).includes(key)

/** The fund a name from the database belongs to, or `null` for one the brand doesn't know. */
function fundOf(fundName: string): Fund | null {
  const key = fundName.toLowerCase()
  return isFund(key) ? key : null
}

/** A fund's colour, for a dot, a bar or a mark drawn in SVG. */
export function fundColor(fundName: string) {
  const fund = fundOf(fundName)
  return fund === null ? 'var(--color-fg-faint)' : `var(--color-fund-${fund})`
}

/** The order funds stack in, bottom first, as the boards draw them. */
const FUND_ORDER: readonly Fund[] = ['tithe', 'offering', 'mission', 'future']

function fundRank(name: string) {
  const fund = fundOf(name)
  return fund === null ? FUND_ORDER.length : FUND_ORDER.indexOf(fund)
}

export function byFundOrder(a: string, b: string) {
  return fundRank(a) - fundRank(b) || a.localeCompare(b)
}

/** The gave-again rate of the window before the period's last 12 months. */
export function gaveAgainText(value: Rate | null, prior: Rate | null) {
  if (value === null || value.of === 0) {
    return 'Gave again within 12 months: not enough history yet.'
  }
  const now = isSmall(value.of)
    ? `${count.format(value.gaveAgain)} of ${count.format(value.of)} donors`
    : `${percent(value.gaveAgain / value.of)} of ${count.format(value.of)} donors`
  const before =
    prior === null || isSmall(prior.of)
      ? '.'
      : `, against ${percent(prior.gaveAgain / prior.of)} a year earlier.`
  return `Gave again within 12 months: ${now}${before}`
}

/** A figure in the donors table: its value, dimmed under 10, and the lines under it. */
export interface Readout {
  readonly lines: readonly string[]
  readonly small: boolean
  readonly value: string
}

const SMALL: Readout = { lines: [], small: true, value: UNDER_TEN }

/** As `67%`, over `16 of 24 new donors` and `62% a year earlier`. */
export function secondGiftReadout(secondGift: Analytics['donors']['secondGift']): Readout {
  const { prior, value } = secondGift
  if (isSmall(value.of)) {
    return SMALL
  }
  return {
    lines: [
      `${count.format(value.gaveAgain)} of ${count.format(value.of)} new donors`,
      ...(isSmall(prior.of) ? [] : [`${percent(prior.gaveAgain / prior.of)} a year earlier`]),
    ],
    small: false,
    value: percent(value.gaveAgain / value.of),
  }
}

const daysText = (days: number) => `${count.format(days)} ${days === 1 ? 'day' : 'days'}`

/** As `31 days`, over `Half of repeat gifts came sooner` and `31 days a year earlier`. */
export function nextGiftReadout(nextGift: Analytics['donors']['nextGift']): Readout {
  const { prior, value } = nextGift
  if (isSmall(value.gifts)) {
    return SMALL
  }
  return {
    lines: [
      'Half of repeat gifts came sooner',
      ...(isSmall(prior.gifts) ? [] : [`${daysText(prior.medianDays)} a year earlier`]),
    ],
    small: false,
    value: daysText(value.medianDays),
  }
}
