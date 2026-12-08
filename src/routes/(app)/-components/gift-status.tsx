import type { TransactionStatus } from '#/core/transaction-status'

interface GiftStatus {
  /** Money that never moved, or moved back, is struck through. */
  readonly struck: boolean
  /** The word before the gift's date and time on its sheet. */
  readonly when: 'Paid' | 'Started' | 'Tried'
}

/** How a gift's amount and time read in the lists and on its sheet. Its badge says the status. */
export const GIFT_STATUS: Record<TransactionStatus, GiftStatus> = {
  cancelled: { struck: true, when: 'Tried' },
  failed: { struck: true, when: 'Tried' },
  held: { struck: false, when: 'Started' },
  pending: { struck: false, when: 'Started' },
  refunded: { struck: true, when: 'Paid' },
  success: { struck: false, when: 'Paid' },
}
