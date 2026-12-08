import type { TransactionStatus } from '#/core/transaction-status'

/** The prototype's three states, and Refunded, which it never drew. A row carries it as its class. */
export type GiftState = 'confirming' | 'missed' | 'refunded' | 'went'

interface GiftStatus {
  readonly state: GiftState
  /** Money that never moved, or moved back, is struck through in a list. */
  readonly struck: boolean
}

const CONFIRMING: GiftStatus = { state: 'confirming', struck: false }
const MISSED: GiftStatus = { state: 'missed', struck: true }

/** How a gift reads in the lists and on its sheet. Its badge says the status in words. */
export const GIFT_STATUS: Record<TransactionStatus, GiftStatus> = {
  cancelled: MISSED,
  failed: MISSED,
  held: CONFIRMING,
  pending: CONFIRMING,
  refunded: { state: 'refunded', struck: true },
  success: { state: 'went', struck: false },
}
