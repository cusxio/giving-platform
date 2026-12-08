import { assertExhaustive } from '#/core/assert-exhaustive'
import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { createCurrencyFormatter } from '#/core/formatters'
import { centsToRinggit, ringgitToCents } from '#/core/money'
import { MAX_FUND_AMOUNT, MIN_FUND_AMOUNT } from '#/modules/payments'

import type { FundSearch } from './fund-search'

/** The gift being built: each fund's amount in integer cents. A fund with no amount is absent. */
export type Amounts = Partial<Record<Fund, number>>

export type AmountsAction =
  | { type: 'clear' }
  | { type: 'fill'; amounts: Amounts }
  | { type: 'remove'; fund: Fund }
  | { type: 'set'; cents: number; fund: Fund }

/** A fund's name as the page shows it: `Tithe`. */
export const fundLabel = (fund: Fund) => `${fund.charAt(0).toUpperCase()}${fund.slice(1)}`

const whole = createCurrencyFormatter({ showSymbol: true })
const exact = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

/** `RM 800`, or `RM 40.50` when the amount has sen. */
export const ringgit = (cents: number) =>
  (cents % 100 === 0 ? whole : exact).format(centsToRinggit(cents))

/** `RM 840.00`: a total always shows its sen. */
export const ringgitExact = (cents: number) => exact.format(centsToRinggit(cents))

const MIN_CENTS = ringgitToCents(MIN_FUND_AMOUNT)
const MAX_CENTS = ringgitToCents(MAX_FUND_AMOUNT)

export function amountsReducer(amounts: Amounts, action: AmountsAction): Amounts {
  switch (action.type) {
    case 'clear': {
      return {}
    }
    case 'fill': {
      return { ...action.amounts }
    }
    case 'remove': {
      return Object.fromEntries(
        funds.filter((fund) => fund !== action.fund && fund in amounts).map((f) => [f, amounts[f]]),
      )
    }
    case 'set': {
      return { ...amounts, [action.fund]: action.cents }
    }
    default: {
      return assertExhaustive(action)
    }
  }
}

/** One total, read by the rows, the bar, the review and Pay. */
export const totalCents = (amounts: Amounts) =>
  funds.reduce((sum, fund) => sum + (amounts[fund] ?? 0), 0)

/** Whether two gifts give the same amount to the same funds and nothing else. */
export const sameAmounts = (a: Amounts, b: Amounts) => funds.every((fund) => a[fund] === b[fund])

const fits = (cents: unknown): cents is number =>
  typeof cents === 'number' && Number.isInteger(cents) && cents >= MIN_CENTS && cents <= MAX_CENTS

/** What the amount field holds, in cents, when one fund can take it: RM 1 to RM 5,000,000. */
export function draftCents(typed: string): number | null {
  if (!/^\d*(?:\.\d{0,2})?$/u.test(typed) || !/\d/u.test(typed)) {
    return null
  }
  const cents = ringgitToCents(Number(typed))
  return fits(cents) ? cents : null
}

/** The gift as a giving link names it, in ringgit: the review's URL. */
export function toSearch(amounts: Amounts): FundSearch {
  return Object.fromEntries(
    funds.flatMap((fund) => {
      const cents = amounts[fund]
      return cents === undefined ? [] : [[fund, centsToRinggit(cents)]]
    }),
  )
}

/** What Pay sends: every fund in ringgit, 0 for a fund the gift leaves out. */
export const toContributions = (amounts: Amounts) =>
  Object.fromEntries(funds.map((fund) => [fund, centsToRinggit(amounts[fund] ?? 0)])) as Record<
    Fund,
    number
  >

/** A gift named in ringgit, by a giving link or a past gift, in cents. */
export function centsOf(gift: Partial<Record<Fund, number | string>>): Amounts {
  return Object.fromEntries(
    funds.flatMap((fund) => {
      const typed = gift[fund]
      return typed === undefined ? [] : [[fund, ringgitToCents(Number(typed))]]
    }),
  )
}

/**
 * The amounts another page hands Give in router state (`giveFill`), kept where a fund can take
 * them. History state outlives a reload and a deploy, so it is read like any outside input.
 */
export function fillFrom(given: unknown): Amounts | null {
  if (typeof given !== 'object' || given === null) {
    return null
  }
  const named = given as Partial<Record<Fund, unknown>>
  const amounts: Amounts = Object.fromEntries(
    funds.flatMap((fund) => {
      const cents = named[fund]
      return fits(cents) ? [[fund, cents]] : []
    }),
  )
  return Object.keys(amounts).length > 0 ? amounts : null
}
