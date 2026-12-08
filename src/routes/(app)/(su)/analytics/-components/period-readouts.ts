import type { Analytics, GiftBand, Range } from '#/modules/analytics'
import { MIN_PERIOD_DAYS, daysOf, resolvePeriod } from '#/modules/analytics'

import { byFundOrder, isSmall, monthsOf, percent } from './format'

/** A period being picked: both days, first to last, or a first day waiting for its other end. */
export interface Draft {
  readonly end: string | null
  readonly start: string
}

const ordered = (a: string, b: string): Range =>
  a < b ? { end: b, start: a } : { end: a, start: b }

/** Whether `day` would close a lone first day into a period under 7 days. */
export function tooClose(draft: Draft, day: string) {
  return (
    draft.end === null && day !== draft.start && daysOf(ordered(day, draft.start)) < MIN_PERIOD_DAYS
  )
}

/** A full period starts over from the picked day. A lone first day takes the other end. */
export function pickDay(draft: Draft, day: string): Draft {
  if (draft.end !== null || tooClose(draft, day)) {
    return { end: null, start: day }
  }
  return day === draft.start ? draft : ordered(day, draft.start)
}

export interface Preset {
  readonly label: string
  /** The days the search resolves to, as the server reads them. */
  readonly range: Range
  /** What the period page is asked for. An empty search is this year so far. */
  readonly search: { readonly end?: string; readonly start?: string }
}

const pad = (value: number) => String(value).padStart(2, '0')

const preset = (label: string, search: Preset['search'], today: string): Preset => ({
  label,
  range: resolvePeriod(search, today).period,
  search,
})

/** This month, last quarter, this year and last year, as of `today`. */
export function presetsOf(today: string): readonly Preset[] {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  const quarter = Math.floor((month - 1) / 3)
  const quarterYear = quarter === 0 ? year - 1 : year
  const firstMonth = quarter === 0 ? 10 : (quarter - 1) * 3 + 1
  const quarterEnd = new Date(Date.UTC(quarterYear, firstMonth + 2, 0)).toISOString().slice(0, 10)
  return [
    preset('This month', { start: `${today.slice(0, 7)}-01` }, today),
    preset(
      'Last quarter',
      { end: quarterEnd, start: `${quarterYear.toString()}-${pad(firstMonth)}-01` },
      today,
    ),
    preset('This year', {}, today),
    preset(
      'Last year',
      { end: `${(year - 1).toString()}-12-31`, start: `${(year - 1).toString()}-01-01` },
      today,
    ),
  ]
}

export interface MonthBar {
  /** Each fund given to in the period, in stacking order, bottom first. */
  readonly funds: readonly { readonly amount: number; readonly fundName: string }[]
  /** `YYYY-MM`. */
  readonly month: string
  /** The same days of that month a year earlier. */
  readonly prior: number
  readonly total: number
}

export function monthBars(data: Pick<Analytics, 'monthly' | 'monthlyLastYear' | 'period'>) {
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  const fundNames = [...new Set(data.monthly.map((row) => row.fundName))].sort(byFundOrder)
  return monthsOf(data.period).map((month): MonthBar => {
    const funds = fundNames.map((fundName) => ({
      amount: data.monthly
        .filter((row) => row.month === month && row.fundName === fundName)
        .reduce((sum, row) => sum + row.amount, 0),
      fundName,
    }))
    return {
      funds,
      month,
      prior: data.monthlyLastYear.find((row) => row.month === month)?.amount ?? 0,
      total: funds.reduce((sum, fund) => sum + fund.amount, 0),
    }
  })
}

export const BAND_LABELS: Record<GiftBand, string> = {
  '100-199': 'RM\u00A0100 to 199',
  '1000-plus': 'RM\u00A01,000 or more',
  '200-499': 'RM\u00A0200 to 499',
  '50-99': 'RM\u00A050 to 99',
  '500-999': 'RM\u00A0500 to 999',
  'under-50': 'Under RM\u00A050',
}

export function giftSizesTakeaway(sizes: Analytics['giftSizes']) {
  const gifts = sizes.reduce((sum, size) => sum + size.gifts, 0)
  const money = sizes.reduce((sum, size) => sum + size.amount, 0)
  const large = sizes.filter((size) => size.band === '500-999' || size.band === '1000-plus')
  const largeGifts = large.reduce((sum, size) => sum + size.gifts, 0)
  const largeMoney = large.reduce((sum, size) => sum + size.amount, 0)
  if (isSmall(largeGifts)) {
    return 'Fewer than 10 gifts were RM 500 or more, so no share is shown for them.'
  }
  return `Gifts of RM 500 or more are ${percent(largeGifts / gifts)} of gifts and ${percent(largeMoney / money)} of the money.`
}

/** The signed-in share of money and gifts, or `null` with fewer than 10 gifts. */
export function signedInSentence(split: Analytics['signedInGuest']) {
  const gifts = split.user.gifts + split.guest.gifts
  const money = split.user.amount + split.guest.amount
  if (isSmall(gifts) || money === 0) {
    return null
  }
  return `Signed-in donors gave ${percent(split.user.amount / money)} of the money, in ${percent(split.user.gifts / gifts)} of the gifts.`
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const BLOCK_NAMES = ['12 am', '3 am', '6 am', '9 am', '12 pm', '3 pm', '6 pm', '9 pm']

/** The week's busiest three hours, or `null` with fewer than 10 gifts or no one block ahead. */
export function busiestSentence(cells: Analytics['whenPeopleGive']) {
  const total = cells.reduce((sum, cell) => sum + cell.gifts, 0)
  const most = Math.max(0, ...cells.map((cell) => cell.gifts))
  const busiest = cells.filter((cell) => cell.gifts === most)
  const [cell] = busiest
  if (isSmall(total) || busiest.length !== 1 || cell === undefined) {
    return null
  }
  const from = BLOCK_NAMES[cell.block] ?? ''
  const until = BLOCK_NAMES[(cell.block + 1) % BLOCK_NAMES.length] ?? ''
  return `More gifts arrive on ${DAY_NAMES[cell.weekday - 1] ?? ''} between ${from} and ${until} than in any other three hours of the week: ${percent(most / total)} of them, Kuala Lumpur time.`
}

/** Payment method codes as eGHL records them. */
const METHOD_NAMES: Record<string, string> = {
  CC: 'Card',
  DD: 'Online banking (FPX)',
  WA: 'E-wallet',
}

export const methodName = (method: string | null) =>
  method === null ? 'Not recorded' : (METHOD_NAMES[method] ?? method)

export const attemptsOf = (row: Analytics['payments'][number]) =>
  row.succeeded + row.failed + row.cancelled + row.refunded + row.held + row.pending

/** Below this paid share, a way to pay is marked. */
export const LOW_PAID_SHARE = 0.9
