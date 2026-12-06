import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { CloseIcon, InfoIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { cardLabel } from '#/components/ui/payment-methods'
import type { Overview } from '#/modules/history'
import { cx } from '#/styles/cx'

import { dayMonth } from '../../-components/format'

import { expiryWhen } from './overview-text'

type Notices = Overview['notices']

const card = 'animate-rise rounded-card border border-hairline bg-surface'

/** A gift that didn't go through. A cancel and a page timeout look the same, so this never says the donor left. */
export function FailedGiftNotice(props: { gift: NonNullable<Notices['failedGift']> }) {
  const { gift } = props
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={cx(card, 'flex flex-col gap-4 p-5 lg:flex-row lg:flex-wrap lg:items-center')}
    >
      <div className="flex flex-[1_1_17.5rem] items-start gap-3">
        <span
          aria-hidden
          className="flex size-8.5 shrink-0 items-center justify-center rounded-full bg-missed-tint text-missed"
        >
          <CloseIcon size={16} strokeWidth={2} />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 className="font-medium" id={id}>
            Your gift on {dayMonth.format(gift.date)} didn&apos;t go through
          </h2>
          <span className="text-small text-fg-secondary">
            Nothing was taken. Your amounts are kept.
          </span>
        </div>
      </div>
      <Link className={buttonVariants.second} search={gift.give} to="/">
        Try again
      </Link>
    </section>
  )
}

/** A saved card that runs out this month or next. eGHL asks for a new one, so nothing is due. */
function ExpiringCardNotice(props: { card: NonNullable<Notices['expiringCard']>; today: Date }) {
  const { card: saved, today } = props
  const title = `Your ${cardLabel({ cardNoMask: saved.last4, cardType: saved.cardType })} expires ${expiryWhen(saved.expires, today)}`
  return (
    <div
      className={cx(card, 'flex items-start gap-3 p-4 lg:items-center lg:py-3 lg:pr-4.5 lg:pl-3')}
      role="note"
      style={{ animationDelay: '20ms' }}
    >
      <span
        aria-hidden
        className="flex size-8.5 shrink-0 items-center justify-center rounded-full bg-well text-fg-secondary"
      >
        <InfoIcon size={16} />
      </span>
      <span className="flex flex-col gap-0.5 text-pretty lg:block">
        <span className="font-medium">
          {title}
          <span className="hidden lg:inline">.</span>
        </span>{' '}
        <span className="text-small text-fg-secondary lg:text-[14px]">
          Nothing to do now. Your next gift will ask for a card on eGHL&apos;s page.
        </span>
      </span>
    </div>
  )
}

interface OverviewNoticesProps {
  notices: Notices
  today: Date
}

export function OverviewNotices(props: OverviewNoticesProps) {
  const {
    notices: { expiringCard, failedGift },
    today,
  } = props

  if (!expiringCard && !failedGift) {
    return null
  }

  return (
    <div className="flex flex-col gap-3">
      {failedGift && <FailedGiftNotice gift={failedGift} />}
      {expiringCard && <ExpiringCardNotice card={expiringCard} today={today} />}
    </div>
  )
}
