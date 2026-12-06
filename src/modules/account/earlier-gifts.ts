import { centsToRinggit } from '#/core/money'

/** One fund of a guest gift, in cents, as the payments module reads it. */
interface GuestGiftItemRow {
  amount: number
  createdAt: Date
  fundName: string
  transactionId: string
}

/** A gift the user made as a guest before they had an account, in ringgit. */
export interface EarlierGift {
  amount: number
  createdAt: Date
  id: string
  items: { amount: number; fundName: string }[]
}

/** Groups the rows into gifts, keeping their order. Sums in cents, so no ringgit drift. */
export function toEarlierGifts(rows: readonly GuestGiftItemRow[]): EarlierGift[] {
  const gifts = new Map<string, { cents: number; gift: EarlierGift }>()
  for (const row of rows) {
    const held = gifts.get(row.transactionId) ?? {
      cents: 0,
      gift: { amount: 0, createdAt: row.createdAt, id: row.transactionId, items: [] },
    }
    held.cents += row.amount
    held.gift.amount = centsToRinggit(held.cents)
    held.gift.items.push({ amount: centsToRinggit(row.amount), fundName: row.fundName })
    gifts.set(row.transactionId, held)
  }
  return Array.from(gifts.values(), ({ gift }) => gift)
}
