import { fundInk } from '#/components/fund-mark'
import { createCurrencyFormatter } from '#/core/formatters'
import type { Overview } from '#/modules/history'
import { fundOf } from '#/modules/history'

type YearHero = Extract<Overview['hero'], { kind: 'year' }>

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** The greeting for a Kuala Lumpur hour. */
export function greeting(hour: number) {
  if (hour < 12) {
    return 'Good morning'
  }
  return hour < 18 ? 'Good afternoon' : 'Good evening'
}

/** As "Tithe, Offering and Mission". */
export function andList(names: readonly string[]) {
  return names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`
}

const figure = createCurrencyFormatter({ decimal: 'always' })

/** The hero's figure without its "RM", always to the sen: "10,930.00", or "•••" when hidden. */
export const heroFigure = (amount: number, hidden: boolean) =>
  hidden ? '•••' : figure.format(amount)

export function heroLabel(hero: YearHero) {
  return `Given in ${hero.year}${hero.ongoing ? ' so far' : ''}`
}

/** "By this day last year: RM 9,750" or "In 2024: RM 9,450". */
export function againstLine(against: NonNullable<YearHero['against']>, amount: string) {
  return `${against.sameDay ? 'By this day last year' : `In ${against.year}`}: ${amount}`
}

/** "You gave in 10 months this year." or "You gave every month of 2025." */
export function monthsGivenLine(hero: YearHero) {
  const { count, everyMonth } = hero.monthsGiven
  const when = hero.ongoing ? 'this year' : `of ${hero.year}`
  return everyMonth
    ? `You gave every month ${when}.`
    : `You gave in ${count} ${count === 1 ? 'month' : 'months'} ${when}.`
}

export function monthsGivenLabel(given: readonly boolean[]) {
  return `The months you gave in: ${andList(MONTHS.filter((_, month) => given[month] === true))}.`
}

export function barsLabel(year: number, hasLastYear: boolean) {
  return `What you gave each month of ${year}, by fund${hasLastYear ? `, with the same month of ${year - 1} as a tick` : ''}`
}

export function chartLabel(year: number, hasLastYear: boolean, hidden: boolean) {
  return `The running total of what you gave through ${year}${hasLastYear ? `, beside ${year - 1}` : ''}.${hidden ? ' Amounts are hidden.' : ''}`
}

/**
 * The grid step for a chart whose top is `top`: 1, 2 or 5 times a power of ten, so about two lines
 * cross it whatever the donor gives.
 */
export function gridStep(top: number) {
  const rough = top / 2.5
  const power = 10 ** Math.floor(Math.log10(Math.max(rough, 1)))
  const step = [1, 2, 5, 10].map((m) => m * power).find((candidate) => candidate >= rough)
  return step ?? 10 * power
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

/** A share as By fund prints it: "81%", or "<1%" for a sliver. */
export const percentLabel = (percent: number, share: number) =>
  share > 0 && percent < 1 ? '<1%' : `${percent}%`

/** Names the funds of a gift that no longer take gifts, which giving it again leaves out. */
export function closedFundsNote(items: readonly { fundName: string }[]) {
  const closed = [...new Set(items.map((item) => item.fundName))].filter(
    (name) => fundOf(name) === undefined,
  )
  if (closed.length === 0) {
    return null
  }
  return closed.length === 1
    ? `${andList(closed)} is no longer open for gifts, so it is left out.`
    : `${andList(closed)} are no longer open for gifts, so they are left out.`
}

/** A fund's colour as a background class. A fund that no longer takes gifts is grey. */
export function inkOf(fundName: string) {
  const fund = fundOf(fundName)
  return fund ? fundInk(fund) : 'bg-fg-label'
}
