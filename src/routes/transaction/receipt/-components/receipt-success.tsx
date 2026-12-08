import { Link } from '@tanstack/react-router'

import { CopyGiftId } from '#/components/gift-id-row'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'
import { cx } from '#/styles/cx'

import type { Donor, ReceiptProps } from './receipt-parts'
import {
  Amount,
  Facts,
  formatDay,
  formatTotal,
  Lines,
  PrivateActions,
  PrivateNote,
  ReceiptPage,
  Ring,
} from './receipt-parts'

/** A guest's way to see this gift, and the ones after it, in a history. */
function KeepARecord(props: { donor: Donor }) {
  return (
    <div className="card record">
      <b>Keep a record of your giving</b>
      <span className="text-small text-pretty text-fg-secondary">
        Sign up with the email you just used, and this gift shows up in your history with every gift
        after it.
      </span>
      <Link
        className={cx(buttonVariants.second, 'w-full')}
        search={{ email: props.donor.email ?? undefined }}
        to="/welcome/signup"
      >
        Sign up
      </Link>
    </div>
  )
}

/** A gift that went through: to someone else, only that it did; to the donor, what and where. */
export function Success(props: ReceiptProps) {
  const { donor, gift, hidden } = props

  if (donor === null) {
    return (
      <ReceiptPage>
        <Ring />
        <h1 className="text-display text-balance">This gift went through</h1>
        <p className="sub flex flex-wrap items-center justify-center gap-x-1 text-fg-secondary">
          <span>{formatDay(gift.createdAt)} · Gift ID</span>
          <CopyGiftId className="-my-[11px] px-1" id={gift.id} />
        </p>
        <PrivateNote />
        <PrivateActions gift={gift} />
      </ReceiptPage>
    )
  }

  const sent =
    donor.signedIn && donor.email !== null
      ? `It went through. eGHL emails a confirmation to ${donor.email}.`
      : 'It went through. eGHL emails a confirmation to your email.'

  return (
    <ReceiptPage>
      <Ring />
      <h1 className="text-display text-balance">
        {donor.firstName === null ? 'Thank you' : `Thank you, ${donor.firstName}`}
      </h1>
      <Amount amount={donor.amount} hidden={hidden} />
      <p className="sub text-pretty text-fg-secondary">
        <span className="sr-only">
          {hidden
            ? 'Your gift went through.'
            : `Your gift of ${formatTotal(donor.amount)} went through.`}
        </span>
        {sent}
      </p>
      {donor.firstGift && <p className="badge quiet">Your first gift to {config.entity}.</p>}
      <Lines {...props} donor={donor} total={false} />
      <Facts gift={gift} withTime={false} />
      {donor.guest && !donor.signedIn && <KeepARecord donor={donor} />}
      {donor.signedIn ? (
        <>
          <Link className={cx(buttonVariants.main, 'w-full')} to="/overview">
            Done
          </Link>
          <Link className={cx(buttonVariants.text, 'w-full')} to="/transactions">
            See it in your gifts
          </Link>
        </>
      ) : (
        <Link className={cx(buttonVariants.main, 'w-full')} replace to="/">
          Done
        </Link>
      )}
    </ReceiptPage>
  )
}
