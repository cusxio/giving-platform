import type { Fund } from '#/core/brand/funds'
import { TZDate, clientTz } from '#/core/date'
import { COUNTED_STATUS } from '#/core/transaction-status'
import type { GiftRow } from '#/modules/history'
import { fundOf } from '#/modules/history'

const PAGE_SIZE = 8

/** A gift as one row of the list: the whole gift, or the picked fund's share of it. */
export interface GiftLine {
  readonly amount: number
  readonly fundNames: readonly string[]
  readonly gift: GiftRow
  /** The whole gift's amount, when the row shows only the picked fund's share of it. */
  readonly partOf: null | number
}

const sum = (amounts: readonly number[]) =>
  Math.round(amounts.reduce((total, amount) => total + amount * 100, 0)) / 100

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

function byMonth(lines: readonly GiftLine[]) {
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
  return months
}

/**
 * The list for a fund, or every fund, one page at a time. The total counts only completed gifts;
 * a gift that didn't go through, or is still being confirmed, is listed but never added.
 */
export function giftsView(gifts: readonly GiftRow[], fund: Fund | undefined, page: number) {
  const lines = gifts.flatMap((gift) => lineOf(gift, fund) ?? [])
  const counted = lines.filter((line) => line.gift.status === COUNTED_STATUS)
  const pages = Math.max(1, Math.ceil(lines.length / PAGE_SIZE))
  const current = Math.min(Math.max(1, page), pages)
  return {
    count: counted.length,
    listed: lines.length,
    months: byMonth(lines.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)),
    page: current,
    pages,
    total: sum(counted.map((line) => line.amount)),
  }
}
