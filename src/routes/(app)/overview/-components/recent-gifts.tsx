import { Link } from '@tanstack/react-router'

import { FundDots } from '#/components/fund-mark'
import { Badge } from '#/components/ui/badge'
import type { TransactionStatus } from '#/core/transaction-status'
import type { Overview } from '#/modules/history'
import { fundOf } from '#/modules/history'

import { dayMonth, money } from '../../-components/format'

/** The row's class, as the Gifts page's rows take it: confirming in grey, missed and refunded struck. */
const TONE: Record<TransactionStatus, string> = {
  cancelled: 'missed',
  failed: 'missed',
  held: 'confirming',
  pending: 'confirming',
  refunded: 'refunded',
  success: 'went',
}

/** The year's newest gifts. A gift that went through shows no badge. */
export function RecentGifts(props: { gifts: Overview['recent']; hidden: boolean }) {
  const { gifts, hidden } = props
  return (
    <div className="card rows g-list compact">
      {gifts.map((gift) => {
        const date = dayMonth.format(gift.createdAt)
        return (
          <Link
            className={`g-row ${TONE[gift.status]}`}
            data-act="gift"
            data-id={gift.id}
            key={gift.id}
            params={{ transactionId: gift.id }}
            to="/transactions/$transactionId"
          >
            <span className="g-date">{date}</span>
            <span className="g-what">
              <FundDots funds={gift.funds.flatMap((name) => fundOf(name) ?? [])} />
              <span className="grow">
                <b>{gift.funds.length > 0 ? gift.funds.join(', ') : 'Gift'}</b>
                <small>
                  <span className="when">{date}</span>
                </small>
              </span>
            </span>
            <span className="g-st">
              {gift.status === 'success' ? null : <Badge status={gift.status} />}
            </span>
            <span className="g-amt">{money(gift.amount, hidden)}</span>
          </Link>
        )
      })}
    </div>
  )
}
