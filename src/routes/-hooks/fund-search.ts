import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { fundAmountProblem } from '#/modules/payments'

export type FundSearch = Partial<Record<Fund, number>>

/** The amounts a giving link names, as the text each fund's field holds. */
export type LinkedGift = Partial<Record<Fund, string>>

function amountFrom(param: unknown): number | undefined {
  const amount =
    typeof param === 'string' && /^\d+(?:\.\d{1,2})?$/u.test(param) ? Number(param) : param
  return typeof amount === 'number' &&
    Number.isFinite(amount) &&
    amount >= 0 &&
    Math.round(amount * 100) / 100 === amount
    ? amount
    : undefined
}

/** Every fund is named, even as `undefined`, because the router keeps a raw param the route omits. */
export function parseFundSearch(search: Record<string, unknown>): FundSearch {
  return Object.fromEntries(funds.map((fund) => [fund, amountFrom(search[fund])]))
}

/** Give's search: a gift to review, or one fund's amount sheet (`?sheet=amount&fund=tithe`). */
export type GiveSearch = FundSearch & { fund?: Fund | undefined; sheet?: 'amount' | undefined }

export function parseGiveSearch(search: Record<string, unknown>): GiveSearch {
  const fund = funds.find((each) => each === search.fund)
  return {
    ...parseFundSearch(search),
    fund,
    sheet: search.sheet === 'amount' && fund !== undefined ? 'amount' : undefined,
  }
}

export function linkedGift(search: FundSearch): LinkedGift {
  const amounts: LinkedGift = {}
  for (const fund of funds) {
    const amount = search[fund]
    if (amount !== undefined && amount > 0) {
      amounts[fund] = String(amount)
    }
  }
  return amounts
}

/** A link whose every amount can go through opens on the review. */
export const opensOnDetails = (gift: LinkedGift) => {
  const amounts = Object.values(gift).map(Number)
  return amounts.length > 0 && amounts.every((amount) => fundAmountProblem(amount) === null)
}
