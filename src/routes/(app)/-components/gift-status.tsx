import type { TransactionStatus } from '#/core/transaction-status'
import { cx } from '#/styles/cx'

interface GiftStatus {
  /** The pill's background. */
  readonly ink: string
  readonly label: string
  /** Money that never moved, or moved back, is struck through. */
  readonly struck: boolean
  readonly tone: string
  /** The word before the gift's date and time on its sheet. */
  readonly when: 'Paid' | 'Started' | 'Tried'
}

const DIDNT_GO_THROUGH: GiftStatus = {
  ink: 'bg-missed-tint',
  label: "Didn't go through",
  struck: true,
  tone: 'text-missed',
  when: 'Tried',
}

const BEING_CONFIRMED: GiftStatus = {
  ink: 'bg-confirming-tint',
  label: 'Being confirmed',
  struck: false,
  tone: 'text-confirming',
  when: 'Started',
}

/**
 * How a gift reads in the lists and on its sheet. Only a completed gift counts. A held gift reads
 * as being confirmed, and a cancelled one as not going through, never as the donor leaving.
 */
export const GIFT_STATUS: Record<TransactionStatus, GiftStatus> = {
  cancelled: DIDNT_GO_THROUGH,
  failed: DIDNT_GO_THROUGH,
  held: BEING_CONFIRMED,
  pending: BEING_CONFIRMED,
  refunded: {
    ink: 'bg-raised',
    label: 'Refunded',
    struck: true,
    tone: 'text-fg-secondary',
    when: 'Paid',
  },
  success: {
    ink: 'bg-went-tint',
    label: 'Completed',
    struck: false,
    tone: 'text-went',
    when: 'Paid',
  },
}

export function StatusPill(props: { className?: string; status: TransactionStatus }) {
  const { className, status } = props
  const { ink, label, tone } = GIFT_STATUS[status]
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap',
        ink,
        tone,
        className,
      )}
    >
      {label}
    </span>
  )
}
