import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import {
  TZDate,
  addDays,
  addYears,
  clientTz,
  differenceInDays,
  serverTz,
  startOfDay,
  startOfYear,
} from '#/core/date'
import { centsToRinggit } from '#/core/money'
import type { TransactionStatus } from '#/core/transaction-status'

/** A Kuala Lumpur calendar year, or every year. */
export type OverviewYear = 'all' | number

const MISSED_GIFT_NOTICE_DAYS = 7

/** The order a month's bar stacks its funds, bottom up. A fund that no longer takes gifts sits on top. */
const STACK: readonly Fund[] = ['tithe', 'offering', 'mission', 'future']

interface GiftItemRow {
  readonly amount: number
  readonly createdAt: Date
  readonly fundName: string
  readonly giftAmount: number
  readonly transactionId: string
}

interface NewestItemRow {
  readonly amount: number
  readonly createdAt: Date
  readonly fundName: string
  readonly giftAmount: number
  readonly status: TransactionStatus
}

interface RecentRow {
  readonly amount: number
  readonly createdAt: Date
  readonly funds: readonly string[]
  readonly id: string
  readonly status: TransactionStatus
}

interface CardRow {
  /** `YYYYMM`. */
  readonly cardExp: string
  readonly cardNoMask: string
  readonly cardType: string
}

interface Gift {
  readonly amount: number
  readonly createdAt: Date
  readonly items: readonly { readonly amount: number; readonly fundName: string }[]
}

type GiveSearch = Partial<Record<Fund, number>>

export function getYearDateRange(year: OverviewYear) {
  if (year === 'all') {
    return { endDateUTCExclusive: undefined, startDateUTC: undefined }
  }

  const referenceDate = new TZDate(year, 0, 1, clientTz)
  const startDate = startOfYear(referenceDate)
  const endDate = startOfYear(addYears<TZDate>(startDate, 1))

  return {
    endDateUTCExclusive: new Date(endDate.withTimeZone(serverTz)),
    startDateUTC: new Date(startDate.withTimeZone(serverTz)),
  }
}

export function scopeFor<Donor>(donor: Donor, year: OverviewYear) {
  const { startDateUTC, endDateUTCExclusive } = getYearDateRange(year)
  return { donor, endExclusive: endDateUTCExclusive, start: startDateUTC }
}

/** The gifts a year's overview reads: that year and the one before, which its comparisons need. */
export function giftScopeFor<Donor>(donor: Donor, year: OverviewYear) {
  const scope = scopeFor(donor, year)
  return year === 'all' ? scope : { ...scope, start: getYearDateRange(year - 1).startDateUTC }
}

/** The fund a name refers to, if it is one the give page takes. */
export function fundOf(fundName: string): Fund | undefined {
  return funds.find((fund) => fund === fundName.toLowerCase())
}

export const klYear = (date: Date) => new TZDate(date, clientTz).getFullYear()

const klMonth = (date: Date) => new TZDate(date, clientTz).getMonth()

const daysIn = (year: number) =>
  differenceInDays(new TZDate(year + 1, 0, 1, clientTz), new TZDate(year, 0, 1, clientTz))

/**
 * The 0-based day of `year` that has the same Kuala Lumpur calendar date as `date`. A 29 February
 * moved into a year without one lands on 28 February.
 */
function dayIndex(date: Date, year: number) {
  const local = new TZDate(date, clientTz)
  const moved = addYears<TZDate>(local, year - local.getFullYear())
  return differenceInDays(startOfDay(moved), startOfYear(moved))
}

/**
 * The year the overview opens on: this year, or last year while this year has no gift that went
 * through and last year has one, so January does not open on an empty page.
 */
export function defaultYear(successYears: readonly number[], thisYear: number) {
  return !successYears.includes(thisYear) && successYears.includes(thisYear - 1)
    ? thisYear - 1
    : thisYear
}

function groupGifts(rows: readonly GiftItemRow[]): Gift[] {
  const byId = new Map<string, Gift>()
  for (const row of rows) {
    const gift = byId.get(row.transactionId)
    const item = { amount: row.amount, fundName: row.fundName }
    byId.set(
      row.transactionId,
      gift
        ? { ...gift, items: [...gift.items, item] }
        : { amount: row.giftAmount, createdAt: row.createdAt, items: [item] },
    )
  }
  return [...byId.values()]
}

const sumCents = (gifts: readonly Gift[]) => gifts.reduce((sum, gift) => sum + gift.amount, 0)

/** Orders fund names as `order` lists the open funds, then closed funds by name. */
function byFundOrder(order: readonly Fund[]) {
  const rank = (name: string) => {
    const fund = fundOf(name)
    return fund === undefined ? order.length : order.indexOf(fund)
  }
  return (a: string, b: string) => rank(a) - rank(b) || a.localeCompare(b)
}

const stackOrder = byFundOrder(STACK)
const listOrder = byFundOrder(funds)

/** Each fund's ringgit across `gifts`, bottom of the stack first. */
function stackedFunds(gifts: readonly Gift[]) {
  const cents = new Map<string, number>()
  for (const { items } of gifts) {
    for (const item of items) {
      cents.set(item.fundName, (cents.get(item.fundName) ?? 0) + item.amount)
    }
  }
  return (
    [...cents]
      // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
      .sort(([a], [b]) => stackOrder(a, b))
      .map(([fundName, amount]) => ({ amount: centsToRinggit(amount), fundName }))
  )
}

/** The total as it grew through `year`: one step per day with a gift, on `year`'s calendar. */
function steps(gifts: readonly Gift[], year: number) {
  const perDay = new Map<number, number>()
  for (const gift of gifts) {
    const day = dayIndex(gift.createdAt, year)
    perDay.set(day, (perDay.get(day) ?? 0) + gift.amount)
  }
  let total = 0
  return (
    [...perDay]
      // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
      .sort(([a], [b]) => a - b)
      .map(([day, cents]) => ({ day, total: centsToRinggit((total += cents)) }))
  )
}

function yearHero(gifts: readonly Gift[], year: number, now: TZDate, firstGift: Date | null) {
  const thisYear = gifts.filter((gift) => klYear(gift.createdAt) === year)
  const lastYear = gifts.filter((gift) => klYear(gift.createdAt) === year - 1)
  const ongoing = now.getFullYear() === year
  const today = ongoing ? dayIndex(now, year) : null
  const nowMonth = now.getMonth()

  const months = Array.from({ length: 12 }, (_, month) => {
    const given = thisYear.filter((gift) => klMonth(gift.createdAt) === month)
    // In the month still running, last year counts only up to today's date.
    const running = ongoing && month === nowMonth
    const before =
      ongoing && month > nowMonth
        ? []
        : lastYear.filter(
            (gift) =>
              klMonth(gift.createdAt) === month &&
              (!running || new TZDate(gift.createdAt, clientTz).getDate() <= now.getDate()),
          )
    return {
      funds: stackedFunds(given),
      month,
      prior: before.length === 0 ? null : centsToRinggit(sumCents(before)),
      running,
      total: centsToRinggit(sumCents(given)),
    }
  })

  const given = months.map((month) => month.funds.length > 0)
  const count = given.filter(Boolean).length
  // Months count from the donor's first gift, so a first year never reads as months missed.
  const began = firstGift !== null && klYear(firstGift) === year ? klMonth(firstGift) : 0
  const open = (ongoing ? nowMonth + 1 : 12) - began
  const byToday = lastYear.filter(
    (gift) => today === null || dayIndex(gift.createdAt, year) <= today,
  )

  return {
    against:
      lastYear.length === 0
        ? null
        : { sameDay: ongoing, total: centsToRinggit(sumCents(byToday)), year: year - 1 },
    kind: 'year' as const,
    months,
    monthsGiven: { count, everyMonth: count === open, given },
    ongoing,
    running: {
      days: daysIn(year),
      lastYear: lastYear.length === 0 ? null : steps(lastYear, year),
      thisYear: steps(thisYear, year),
      today,
    },
    total: centsToRinggit(sumCents(thisYear)),
    year,
  }
}

function allHero(gifts: readonly Gift[], firstGift: Date | null) {
  const byYear = new Map<number, Gift[]>()
  for (const gift of gifts) {
    const year = klYear(gift.createdAt)
    byYear.set(year, [...(byYear.get(year) ?? []), gift])
  }
  return {
    kind: 'all' as const,
    since: firstGift,
    total: centsToRinggit(sumCents(gifts)),
    years: [...byYear]
      // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
      .sort(([a], [b]) => b - a)
      .map(([year, given]) => ({
        funds: stackedFunds(given),
        total: centsToRinggit(sumCents(given)),
        year,
      })),
  }
}

/** Each fund's ringgit and share of the total, largest first. */
function fundShares(gifts: readonly Gift[]) {
  const given = stackedFunds(gifts)
  const total = given.reduce((sum, fund) => sum + fund.amount, 0)
  return (
    given
      // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
      .sort((a, b) => b.amount - a.amount || a.fundName.localeCompare(b.fundName))
      .map((fund) => Object.assign(fund, { share: fund.amount / total }))
  )
}

/** A gift's amounts per fund that still takes gifts, as a giving link reads them, or `null` when none does. */
export function giveSearch(items: readonly { amount: number; fundName: string }[]) {
  const cents = new Map<Fund, number>()
  for (const item of items) {
    const fund = fundOf(item.fundName)
    if (fund) {
      cents.set(fund, (cents.get(fund) ?? 0) + item.amount)
    }
  }
  if (cents.size === 0) {
    return null
  }
  const give: GiveSearch = Object.fromEntries(
    [...cents].map(([fund, amount]) => [fund, centsToRinggit(amount)]),
  )
  return give
}

/** A gift's funds and amounts, ready to give again, or `null` when no fund still takes gifts. */
export function repeatable(rows: readonly NewestItemRow[]) {
  const [first] = rows
  const give = giveSearch(rows)
  if (first === undefined || give === null) {
    return null
  }
  return {
    amount: centsToRinggit(first.giftAmount),
    date: first.createdAt,
    give,
    items: rows.map((row) => ({ amount: centsToRinggit(row.amount), fundName: row.fundName })),
  }
}

/** What the notice says of the newest gift. A gift that went through, or came back, says nothing. */
const NOTICE_OF: Partial<Record<TransactionStatus, 'confirming' | 'missed'>> = {
  cancelled: 'missed',
  failed: 'missed',
  held: 'confirming',
  pending: 'confirming',
}

/**
 * The newest gift while it is unsettled: being confirmed, or missed within the last week. A cancel
 * and a page timeout look the same, so a missed gift is never said to be the donor's choice.
 */
function giftNotice(rows: readonly NewestItemRow[], now: TZDate) {
  const [newest] = rows
  const kind = newest && NOTICE_OF[newest.status]
  if (newest === undefined || kind === undefined) {
    return null
  }
  const stale = newest.createdAt.getTime() <= addDays(now, -MISSED_GIFT_NOTICE_DAYS).getTime()
  if (kind === 'missed' && stale) {
    return null
  }
  return {
    amount: centsToRinggit(newest.giftAmount),
    date: newest.createdAt,
    // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
    funds: [...new Set(rows.map((row) => row.fundName))].sort(listOrder),
    give: giveSearch(rows),
    kind,
  }
}

const yearMonth = (date: TZDate) =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`

function expiringCard(cards: readonly CardRow[], now: TZDate) {
  const nextMonth = new TZDate(now.getFullYear(), now.getMonth() + 1, 1, clientTz)
  const window = new Set([yearMonth(now), yearMonth(nextMonth)])
  const card = cards.find((saved) => window.has(saved.cardExp))
  return card
    ? {
        cardType: card.cardType,
        expires: { month: Number(card.cardExp.slice(4)), year: Number(card.cardExp.slice(0, 4)) },
        last4: card.cardNoMask.slice(-4),
      }
    : null
}

/** The donor's first gift that went through, or the start of its year when `gifts` don't reach back to it. */
function firstGiftOf(gifts: readonly Gift[], successYears: readonly number[]) {
  const [firstYear] = successYears
  if (firstYear === undefined) {
    return null
  }
  let first: Date | null = null
  for (const { createdAt } of gifts) {
    if (klYear(createdAt) === firstYear && (first === null || createdAt < first)) {
      first = createdAt
    }
  }
  return first ?? new TZDate(firstYear, 0, 1, clientTz)
}

export interface OverviewRows {
  readonly cards: readonly CardRow[]
  readonly giftItems: readonly GiftItemRow[]
  readonly newestAny: readonly NewestItemRow[]
  readonly newestSuccess: readonly NewestItemRow[]
  readonly recent: readonly RecentRow[]
  /** Kuala Lumpur years with a gift that went through, ascending. */
  readonly successYears: readonly number[]
}

export function summarizeOverview(year: OverviewYear, rows: OverviewRows, now: Date) {
  const today = new TZDate(now, clientTz)
  const thisYear = today.getFullYear()
  const opensOn = defaultYear(rows.successYears, thisYear)
  const gifts = groupGifts(rows.giftItems)
  const shown = year === 'all' ? gifts : gifts.filter((gift) => klYear(gift.createdAt) === year)
  const firstGift = firstGiftOf(gifts, rows.successYears)
  // The newest gift and the again row belong to the views that reach today, and to the year the page opens on.
  const reachesToday = year === 'all' || year === thisYear || year === opensOn
  const years = [...new Set([thisYear, ...rows.successYears])]
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  years.sort((a, b) => b - a)

  return {
    defaultYear: opensOn,
    everGave: rows.successYears.length > 0,
    expiringCard: reachesToday ? expiringCard(rows.cards, today) : null,
    funds: fundShares(shown),
    giveAgain: reachesToday ? repeatable(rows.newestSuccess) : null,
    hero: year === 'all' ? allHero(gifts, firstGift) : yearHero(gifts, year, today, firstGift),
    notice: reachesToday ? giftNotice(rows.newestAny, today) : null,
    recent: rows.recent.map((row) => ({
      amount: centsToRinggit(row.amount),
      createdAt: row.createdAt,
      funds: [...row.funds],
      id: row.id,
      status: row.status,
    })),
    year,
    /** The picker's years, newest first: this year and every year with a gift that went through. */
    years,
  }
}
