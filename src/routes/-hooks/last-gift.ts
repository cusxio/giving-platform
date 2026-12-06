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

/** What the "Other amount" field keeps of what was typed: digits and at most two decimals. */
export function cleanAmount(typed: string) {
  const [whole = '', ...rest] = typed.replaceAll(/[^\d.]/gu, '').split('.')
  return rest.length === 0 ? whole : `${whole}.${rest.join('').slice(0, 2)}`
}
