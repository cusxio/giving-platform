import { centsToRinggit } from '#/core/money'

import type { DonorRow, Rate } from './donors'
import { REGULAR_MIN_MONTHS, classifyDonors } from './donors'
import { giftSizes } from './gift-bands'
import type { Period, Range, Windows } from './period'
import { newDonorWindow, shiftYears, trailingYear } from './period'

export type { Rate } from './donors'
export type { GiftBand } from './gift-bands'
export type { Range } from './period'

interface Compared<T> {
  readonly prior: T
  readonly value: T
}

interface Split {
  readonly amount: number
  readonly gifts: number
}

/**
 * Everything the Analytics page shows, in ringgit. It is anonymous by construction: counts, sums
 * and rates only, never a donor's id, email or name.
 */
export interface Analytics {
  /** Payments someone must resolve at eGHL, of all time. `payments` holds the newest of them. */
  readonly attention: {
    readonly held: number
    readonly payments: readonly NeedsLook[]
    readonly stalePending: number
  }
  readonly compare: Range
  readonly donors: {
    /** Donors who gave in both the period and the compare span. "Same" is within 10%. */
    readonly change: { readonly less: number; readonly more: number; readonly same: number }
    /** `null` without the history the window needs. */
    readonly gaveAgain: {
      readonly firstTime: Rate | null
      readonly repeat: Rate | null
      readonly window: Range
    }
    /** Gifts that followed the same signed-in donor's gift before, and the median days between. */
    readonly nextGift: Compared<NextGift>
    /** Gave in the year before the period, and not yet in it. */
    readonly notYet: number
    readonly regular: {
      readonly donors: number
      readonly minMonths: number
      /** Of the last 12 months' money, from 0 to 1. */
      readonly shareOfMoney: number
    }
    /** Signed-in donors whose first gift fell in `window`, and how many gave again within 90 days. */
    readonly secondGift: Compared<Rate> & { readonly window: Range }
    readonly segments: {
      readonly cameBack: number
      readonly new: number
      readonly returning: number
    }
  }
  readonly funds: readonly {
    readonly amount: number
    readonly fundName: string
    readonly gifts: number
    readonly guest: number
    readonly prior: number
    readonly signedIn: number
  }[]
  readonly giftSizes: ReturnType<typeof giftSizes>
  readonly kpis: {
    readonly donors: Compared<number>
    readonly gaveAgain: Compared<Rate | null>
    readonly gifts: Compared<number>
    readonly medianGift: Compared<number>
    readonly received: Compared<number>
  }
  readonly monthly: readonly {
    readonly amount: number
    readonly fundName: string
    readonly month: string
  }[]
  /** The compare span's months, moved one year on so each lines up with its month in the period. */
  readonly monthlyLastYear: readonly { readonly amount: number; readonly month: string }[]
  /** Attempts in the period by the way they were paid. Held, pending and refunded count in no total. */
  readonly payments: readonly {
    readonly cancelled: number
    readonly failed: number
    readonly held: number
    readonly method: string | null
    readonly pending: number
    readonly refunded: number
    readonly succeeded: number
  }[]
  readonly period: Range
  readonly signedInGuest: { readonly guest: Split; readonly user: Split }
  /** No period runs past it. */
  readonly today: string
  /** All 56 cells: weekday 1 (Monday) to 7, block 0 (midnight to 3am) to 7. */
  readonly whenPeopleGive: readonly {
    readonly block: number
    readonly gifts: number
    readonly weekday: number
  }[]
}

export interface NextGift {
  readonly gifts: number
  /** Days, to the day. */
  readonly medianDays: number
}

/** A payment by its gift ID, which eGHL knows it by. */
export interface NeedsLook {
  readonly id: string
  readonly startedAt: Date
  readonly status: 'held' | 'pending'
}

/** How many payments the page lists by ID, newest first. */
export const NEEDS_LOOK_LISTED = 25

interface PaymentRow {
  readonly createdAt: Date
  readonly id: string
}

interface TotalsRow {
  readonly donors: number
  readonly gifts: number
  readonly guestAmount: number
  readonly guestGifts: number
  readonly median: number
  readonly received: number
  readonly userAmount: number
  readonly userGifts: number
}

interface MonthRow {
  readonly amount: number
  readonly fundName: string
  readonly month: string
}

interface FundRow {
  readonly amount: number
  readonly fundName: string
  readonly gifts: number
  readonly guest: number
  readonly signedIn: number
}

interface GivingAgainRow {
  readonly medianDays: number
  readonly newDonors: number
  readonly nextGifts: number
  readonly priorMedianDays: number
  readonly priorNewDonors: number
  readonly priorNextGifts: number
  readonly priorSecondGifts: number
  readonly secondGifts: number
}

interface BucketRow {
  readonly amount: number
  readonly bucket: number
  readonly gifts: number
}

export interface AnalyticsReads {
  readonly bands: readonly BucketRow[]
  readonly compareBands: readonly BucketRow[]
  readonly compareFunds: readonly FundRow[]
  readonly compareMonthly: readonly MonthRow[]
  readonly compareTotals: TotalsRow | null
  readonly donors: readonly DonorRow[]
  readonly funds: readonly FundRow[]
  readonly givingAgain: GivingAgainRow | null
  readonly held: number
  readonly heldPayments: readonly PaymentRow[]
  readonly heatmap: readonly {
    readonly block: number
    readonly gifts: number
    readonly weekday: number
  }[]
  readonly monthly: readonly MonthRow[]
  readonly payments: Analytics['payments']
  readonly stalePending: number
  readonly stalePendingPayments: readonly PaymentRow[]
  readonly totals: TotalsRow | null
}

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const
const BLOCKS = [0, 1, 2, 3, 4, 5, 6, 7] as const

function fundsTable(period: readonly FundRow[], compare: readonly FundRow[]): Analytics['funds'] {
  const names = new Set([...period, ...compare].map((row) => row.fundName))
  return (
    [...names]
      .map((fundName) => {
        const now = period.find((row) => row.fundName === fundName)
        const before = compare.find((row) => row.fundName === fundName)
        return {
          amount: centsToRinggit(now?.amount ?? 0),
          fundName,
          gifts: now?.gifts ?? 0,
          guest: centsToRinggit(now?.guest ?? 0),
          prior: centsToRinggit(before?.amount ?? 0),
          signedIn: centsToRinggit(now?.signedIn ?? 0),
        }
      })
      // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
      .sort((a, b) => b.amount - a.amount || b.prior - a.prior)
  )
}

function monthlyLastYear(rows: readonly MonthRow[]): Analytics['monthlyLastYear'] {
  const byMonth = new Map<string, number>()
  for (const row of rows) {
    const month = shiftYears(`${row.month}-01`, 1).slice(0, 7)
    byMonth.set(month, (byMonth.get(month) ?? 0) + row.amount)
  }
  return [...byMonth].map(([month, amount]) => ({ amount: centsToRinggit(amount), month }))
}

function needsLook(reads: AnalyticsReads): NeedsLook[] {
  const listed = [
    ...reads.heldPayments.map((row) => ({
      id: row.id,
      startedAt: row.createdAt,
      status: 'held' as const,
    })),
    ...reads.stalePendingPayments.map((row) => ({
      id: row.id,
      startedAt: row.createdAt,
      status: 'pending' as const,
    })),
  ]
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  listed.sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
  return listed.slice(0, NEEDS_LOOK_LISTED)
}

const compared = <T>(value: T, prior: T): Compared<T> => ({ prior, value })

export function toAnalytics(
  { compare, period, today }: Period,
  windows: Windows,
  reads: AnalyticsReads,
): Analytics {
  const donors = classifyDonors(reads.donors, windows)
  const { compareTotals: prior, givingAgain: again, totals } = reads
  return {
    attention: { held: reads.held, payments: needsLook(reads), stalePending: reads.stalePending },
    compare,
    donors: {
      change: donors.change,
      gaveAgain: {
        firstTime: donors.gaveAgain.firstTime,
        repeat: donors.gaveAgain.repeat,
        window: trailingYear(period.end, 1),
      },
      nextGift: compared(
        { gifts: again?.nextGifts ?? 0, medianDays: Math.round(again?.medianDays ?? 0) },
        { gifts: again?.priorNextGifts ?? 0, medianDays: Math.round(again?.priorMedianDays ?? 0) },
      ),
      notYet: donors.notYet,
      regular: { ...donors.regular, minMonths: REGULAR_MIN_MONTHS },
      secondGift: {
        ...compared(
          { gaveAgain: again?.secondGifts ?? 0, of: again?.newDonors ?? 0 },
          { gaveAgain: again?.priorSecondGifts ?? 0, of: again?.priorNewDonors ?? 0 },
        ),
        window: newDonorWindow(period.end),
      },
      segments: donors.segments,
    },
    funds: fundsTable(reads.funds, reads.compareFunds),
    giftSizes: giftSizes(reads.bands, reads.compareBands),
    kpis: {
      donors: compared(totals?.donors ?? 0, prior?.donors ?? 0),
      gaveAgain: compared(donors.gaveAgain.all.value, donors.gaveAgain.all.prior),
      gifts: compared(totals?.gifts ?? 0, prior?.gifts ?? 0),
      medianGift: compared(centsToRinggit(totals?.median ?? 0), centsToRinggit(prior?.median ?? 0)),
      received: compared(
        centsToRinggit(totals?.received ?? 0),
        centsToRinggit(prior?.received ?? 0),
      ),
    },
    monthly: reads.monthly.map((row) => ({ ...row, amount: centsToRinggit(row.amount) })),
    monthlyLastYear: monthlyLastYear(reads.compareMonthly),
    payments: reads.payments,
    period,
    signedInGuest: {
      guest: { amount: centsToRinggit(totals?.guestAmount ?? 0), gifts: totals?.guestGifts ?? 0 },
      user: { amount: centsToRinggit(totals?.userAmount ?? 0), gifts: totals?.userGifts ?? 0 },
    },
    whenPeopleGive: WEEKDAYS.flatMap((weekday) =>
      BLOCKS.map((block) => ({
        block,
        gifts:
          reads.heatmap.find((row) => row.weekday === weekday && row.block === block)?.gifts ?? 0,
        weekday,
      })),
    ),
    today,
  }
}
