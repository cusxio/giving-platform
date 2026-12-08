import { Link } from '@tanstack/react-router'

import { cardLabel } from '#/components/ui/payment-methods'
import type { Overview } from '#/modules/history'
import { centsOf } from '#/routes/-hooks/give-amounts'

import { dayMonth, money } from '../../-components/format'

import { MONTHS, andList } from './overview-words'

/** The newest gift, while it is unsettled. A gift that went through says nothing here. */
export function GiftNotice(props: { gift: NonNullable<Overview['notice']>; hidden: boolean }) {
  const { gift, hidden } = props
  const what = `Your ${money(gift.amount, hidden)} gift to ${andList(gift.funds)} on ${dayMonth.format(gift.date)}`
  if (gift.kind === 'confirming') {
    return (
      <div className="card notice">
        <span aria-hidden className="live" />
        <p>{what} is being confirmed. There is nothing more to do.</p>
      </div>
    )
  }
  return (
    <div className="card notice">
      <p>{what} did not go through.</p>
      {gift.give !== null && (
        <Link
          className="btn second"
          data-act="again"
          state={{ giveFill: centsOf(gift.give) }}
          to="/"
        >
          Try again
        </Link>
      )}
    </div>
  )
}

/** A saved card that runs out this month or next. eGHL asks for a new one, so nothing is due. */
export function CardNotice(props: { card: NonNullable<Overview['expiringCard']> }) {
  const { card } = props
  const label = cardLabel({ cardNoMask: card.last4, cardType: card.cardType })
  return (
    <div className="card notice quiet">
      <p>
        Your saved {label} expires at the end of {MONTHS[card.expires.month - 1]}. Next time you
        give, you can add a new card.
      </p>
    </div>
  )
}
