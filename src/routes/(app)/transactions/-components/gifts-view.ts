import type { Fund } from '#/core/brand/funds'
import { TZDate, clientTz } from '#/core/date'
import { COUNTED_STATUS } from '#/core/transaction-status'
import type { GiftRow } from '#/modules/history'
import { fundOf } from '#/modules/history'

import { GIFT_STATUS } from '../../-components/gift-status'

/** A gift as one row of the list: the whole gift, or the picked fund's share of it. */
export interface GiftLine {
  readonly amount: number
  readonly fundNames: readonly string[]
  readonly gift: GiftRow
  /** The whole gift's amount, when the row shows only the picked fund's share of it. */
  readonly partOf: null | number
}

interface GiftMonth {
  readonly key: string
  readonly lines: readonly GiftLine[]
  /** The first day of the month, in Kuala Lumpur. */
  readonly month: Date
  /** What went through this month. */
  readonly total: number
}

export interface GiftsView {
  /** Gifts eGHL is still confirming, whatever their month. They count toward no total. */
  readonly confirming: readonly GiftLine[]
  /** How many gifts went through. */
  readonly count: number
  /** Every gift listed, confirming or not. */
  readonly listed: number
  /** Every other gift by month, newest first. */
  readonly months: readonly GiftMonth[]
  readonly total: number
}

const sum = (amounts: readonly number[]) =>
  Math.round(amounts.reduce((total, amount) => total + amount * 100, 0)) / 100

const counted = (lines: readonly GiftLine[]) =>
  lines.filter((line) => line.gift.status === COUNTED_STATUS)

const confirming = (line: GiftLine) => GIFT_STATUS[line.gift.status].state === 'confirming'

function lineOf(gift: GiftRow, fund: Fund | undefined): GiftLine | null {
  if (fund === undefined) {
    return {
      amount: gift.amount,
      fundNames: gift.items.map((item) => item.fundName),
      gift,
      partOf: null,
    }
  }
  const items = gift.items.filter((item) => fundOf(item.fundName) === fund)
  if (items.length === 0) {
    return null
  }
  return {
    amount: sum(items.map((item) => item.amount)),
    fundNames: items.map((item) => item.fundName),
    gift,
    partOf: items.length < gift.items.length ? gift.amount : null,
  }
}

function byMonth(lines: readonly GiftLine[]): GiftMonth[] {
  const months: { key: string; lines: GiftLine[]; month: Date }[] = []
  for (const line of lines) {
    const local = new TZDate(line.gift.createdAt, clientTz)
    const key = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}`
    const last = months.at(-1)
    if (last?.key === key) {
      last.lines.push(line)
    } else {
      months.push({
        key,
        lines: [line],
        month: new TZDate(local.getFullYear(), local.getMonth(), 1, clientTz),
      })
    }
  }
  return months.map(({ key, lines: monthLines, month }) => ({
    key,
    lines: monthLines,
    month,
    total: sum(counted(monthLines).map((line) => line.amount)),
  }))
}

/**
 * A year's gifts, all of them, for a fund or every fund. Totals and the count take only gifts that
 * went through; a gift being confirmed waits in its own group, and one that didn't go through
 * stays in its month and adds nothing.
 */
export function giftsView(gifts: readonly GiftRow[], fund?: Fund): GiftsView {
  const lines = gifts.flatMap((gift) => lineOf(gift, fund) ?? [])
  const went = counted(lines)
  return {
    confirming: lines.filter((line) => confirming(line)),
    count: went.length,
    listed: lines.length,
    months: byMonth(lines.filter((line) => !confirming(line))),
    total: sum(went.map((line) => line.amount)),
  }
}
