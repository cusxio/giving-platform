import { createCurrencyFormatter, createDateFormatter } from '#/core/formatters'

const wholeCurrency = createCurrencyFormatter({ maximumFractionDigits: 0, showSymbol: true })
const exactCurrency = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

/** Whole ringgit as "RM 840", and any sen to two places, as "RM 1,934.50". */
export const money = (amount: number, privacyMode: boolean) =>
  (Number.isInteger(Math.round(amount * 100) / 100) ? wholeCurrency : exactCurrency).format(
    amount,
    privacyMode,
  )

/** A total to the sen, as the hero shows it. */
export const exactMoney = (amount: number, privacyMode: boolean) =>
  exactCurrency.format(amount, privacyMode)

export const dayMonth = createDateFormatter({ day: 'numeric', month: 'short' })
export const dayMonthYear = createDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' })
export const monthYear = createDateFormatter({ month: 'short', year: 'numeric' })
export const longMonthYear = createDateFormatter({ month: 'long', year: 'numeric' })

const fundList = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** As "Tithe, Offering and Mission". */
export const listFunds = (fundNames: readonly string[]) => fundList.format(fundNames)
