import { TZDate, clientTz } from '#/core/date'
import type { Overview } from '#/modules/history'
import { fundOf } from '#/modules/history'

import { dayMonth, listFunds, longMonthYear, money } from '../../-components/format'

type Hero = Overview['hero']
type YearHero = Extract<Hero, { kind: 'year' }>
type AllHero = Extract<Hero, { kind: 'all' }>

const cents = (ringgit: number) => Math.round(ringgit * 100)
const shown = (ringgit: number) => money(ringgit, false)
const yearOf = (date: Date) => new TZDate(date, clientTz).getFullYear()

/** What the page covers: "this year", "in 2025" or "since December 2024". */
export function periodWords(hero: Hero) {
  if (hero.kind === 'year') {
    return hero.today === null ? `in ${hero.year}` : 'this year'
  }
  return hero.since ? `since ${longMonthYear.format(hero.since)}` : 'across all years'
}

/** The line under "By fund", as "Completed gifts in 2026". */
export function fundsScope(hero: Hero) {
  return hero.kind === 'year'
    ? `Completed gifts in ${hero.year}`
    : `Completed gifts ${periodWords(hero)}`
}

/**
 * The line under the year's total. It never says behind: a smaller total names last year's
 * figure and nothing else.
 */
export function yearDelta(hero: YearHero, privacyMode: boolean) {
  const before = hero.lastYearSameDay
  if (before === null || before === 0) {
    return null
  }
  if (privacyMode) {
    return 'Last year’s figure is hidden too'
  }
  const against = hero.today === null ? `in ${hero.year - 1}` : 'by this day last year'
  const gap = cents(hero.total) - cents(before)
  if (gap > 0) {
    return `${shown(gap / 100)} more than ${against} (${shown(before)})`
  }
  return gap === 0 ? `The same as ${against}` : `${shown(before)} ${against}`
}

/** The line under the total of every year: this year so far, and all of last year. */
export function allDelta(hero: AllHero, privacyMode: boolean) {
  const [current, last] = hero.years
  const thisYear = `${money(current.total, privacyMode)} in ${current.year} so far`
  return last ? `${thisYear}, ${money(last.total, privacyMode)} in all of ${last.year}` : thisYear
}

/** Reads out the year picked on the all-years chart. */
export function paceReadout(hero: AllHero, picked: number, privacyMode: boolean) {
  if (privacyMode) {
    return 'Amounts are hidden. Pick a year to see its line on the chart.'
  }
  const [current, last] = hero.years
  const row = hero.years.find((candidate) => candidate.year === picked) ?? current
  if (row === current) {
    const lead = `By today you have given ${shown(current.total)} in ${current.year}`
    if (!last) {
      return `${lead}.`
    }
    const before = last.runningTotals[hero.today] ?? 0
    const gap = cents(current.total) - cents(before)
    if (gap > 0) {
      return `${lead}, ${shown(gap / 100)} more than by the same day in ${last.year}.`
    }
    return gap === 0
      ? `${lead}, the same as by the same day in ${last.year}.`
      : `${lead}. By the same day in ${last.year} you had given ${shown(before)}.`
  }
  const ended = `The year ended at ${shown(row.total)}.`
  if (hero.since && yearOf(hero.since) === row.year) {
    return `Your first gift came in ${longMonthYear.format(hero.since)}. ${ended}`
  }
  const today = dayMonth.format(new TZDate(current.year, 0, 1 + hero.today, clientTz))
  return `By ${today} ${row.year} you had given ${shown(row.runningTotals[hero.today] ?? 0)}. ${ended}`
}

/** The year chart's name for a screen reader, with the figures a sighted donor reads off it. */
export function yearChartLabel(hero: YearHero, privacyMode: boolean) {
  const { lastYear, today, total, year } = hero
  const subject = lastYear
    ? `Running total of your giving in ${year} against ${year - 1}`
    : `Running total of your giving in ${year}`
  if (privacyMode) {
    return `${subject}, by month. Amounts are hidden.`
  }
  const lastEnded = lastYear ? ` ${year - 1} ended at ${shown(lastYear.at(-1) ?? 0)}.` : ''
  if (today === null) {
    return `${subject}. ${year} ended at ${shown(total)}.${lastEnded}`
  }
  const day = dayMonth.format(new TZDate(year, 0, 1 + today, clientTz))
  const against =
    hero.lastYearSameDay === null
      ? ''
      : `, against ${shown(hero.lastYearSameDay)} by the same day in ${year - 1}`
  return `${subject}. By ${day} you had given ${shown(total)}${against}.${lastEnded}`
}

/** The all-years chart's name for a screen reader. */
export function allChartLabel(hero: AllHero, privacyMode: boolean) {
  const [current] = hero.years
  const oldest = hero.years.at(-1)?.year ?? current.year
  const subject = `Running total within each year, ${oldest} to ${current.year}`
  if (privacyMode) {
    return `${subject}, by month. Amounts are hidden.`
  }
  const totals = hero.years.map((row) =>
    row === current ? `${row.year} so far ${shown(row.total)}` : `${row.year} ${shown(row.total)}`,
  )
  return `${subject}. ${totals.join(', ')}.`
}

export function rhythmTitle(monthsGiven: number, period: string) {
  return `You gave in ${monthsGiven} ${monthsGiven === 1 ? 'month' : 'months'} ${period}`
}

/** Whole percentages that add up to 100, each share rounded down and the rest handed out by largest remainder. */
export function percentShares(shares: readonly number[]) {
  const exact = shares.map((share) => share * 100)
  const whole = exact.map((value) => Math.floor(value))
  const left =
    Math.round(exact.reduce((sum, value) => sum + value, 0)) - whole.reduce((a, b) => a + b, 0)
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (const { index } of byRemainder.slice(0, Math.max(0, left))) {
    whole[index] = (whole[index] ?? 0) + 1
  }
  return whole
}

/** Names the funds of a gift that no longer take gifts, which giving it again leaves out. */
export function closedFundsNote(items: readonly { fundName: string }[]) {
  const closed = items.filter((item) => fundOf(item.fundName) === undefined)
  if (closed.length === 0) {
    return null
  }
  const names = listFunds(closed.map((item) => item.fundName))
  return closed.length === 1
    ? `${names} is no longer open for gifts, so it is left out.`
    : `${names} are no longer open for gifts, so they are left out.`
}

/** Whether a saved card expires this month or next, as the notice's title says it. */
export function expiryWhen(expires: { month: number; year: number }, today: Date) {
  const local = new TZDate(today, clientTz)
  const sameMonth = expires.year === local.getFullYear() && expires.month === local.getMonth() + 1
  return sameMonth ? 'this month' : 'next month'
}
