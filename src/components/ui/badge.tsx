import type { TransactionStatus } from '#/core/transaction-status'
import { cx } from '#/styles/cx'

interface StatusBadge {
  readonly label: string
  /** Only a gift that went through has a colour; the rest are grey, so a status never borrows a fund's. */
  readonly tone: 'confirming' | 'missed' | 'quiet' | 'went'
}

const DIDNT_GO_THROUGH: StatusBadge = { label: 'Didn’t go through', tone: 'missed' }
const BEING_CONFIRMED: StatusBadge = { label: 'Being confirmed', tone: 'confirming' }

/** A held gift reads as being confirmed, and a cancelled one as not going through, never as the donor leaving. */
export const STATUS_BADGE: Record<TransactionStatus, StatusBadge> = {
  cancelled: DIDNT_GO_THROUGH,
  failed: DIDNT_GO_THROUGH,
  held: BEING_CONFIRMED,
  pending: BEING_CONFIRMED,
  refunded: { label: 'Refunded', tone: 'quiet' },
  success: { label: 'Went through', tone: 'went' },
}

export function Badge(props: { className?: string; status: TransactionStatus }) {
  const { label, tone } = STATUS_BADGE[props.status]
  return (
    <span className={cx('badge', tone, props.className)}>
      {tone === 'confirming' && <span aria-hidden className="live" />}
      {label}
    </span>
  )
}
