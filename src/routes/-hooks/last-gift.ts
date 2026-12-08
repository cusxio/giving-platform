import { clientTz, differenceInDays } from '#/core/date'

/** Days without a gift after which the give page greets a donor by name. */
const GAP_DAYS = 90

export const backAfterGap = (lastGiven: Date, today: Date) =>
  differenceInDays(today, lastGiven) > GAP_DAYS

/** The day of the last gift in the church's time zone, such as `8 Oct`, with the year when it isn't this year. */
const yearOf = (date: Date) =>
  new Intl.DateTimeFormat('en-MY', { timeZone: clientTz, year: 'numeric' }).format(date)

export function lastGiftDay(lastGiven: Date, today: Date) {
  return new Intl.DateTimeFormat('en-MY', {
    day: 'numeric',
    month: 'short',
    timeZone: clientTz,
    ...(yearOf(lastGiven) !== yearOf(today) && { year: 'numeric' }),
  }).format(lastGiven)
}

/** The most digits before the point: room to type past RM 5,000,000 and see why it can't go. */
const WHOLE_DIGITS = 7

/**
 * What the amount field keeps of what was typed: digits and the first point, at most two
 * decimals, no leading zeros, and at most seven digits before the point.
 */
export function cleanAmount(typed: string) {
  const [typedWhole = '', ...rest] = typed.replaceAll(/[^\d.]/gu, '').split('.')
  const whole = typedWhole.replace(/^0+(?=\d)/u, '').slice(0, WHOLE_DIGITS)
  return rest.length === 0 ? whole : `${whole}.${rest.join('').slice(0, 2)}`
}
