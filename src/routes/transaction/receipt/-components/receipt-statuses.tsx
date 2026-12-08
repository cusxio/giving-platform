import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import {
  AlertIcon,
  CheckIcon,
  CrossCircleIcon,
  HourglassIcon,
  InfoIcon,
  ReturnIcon,
  SearchIcon,
} from '#/components/icons'
import { Button, buttonVariants } from '#/components/ui/button'
import { cx } from '#/styles/cx'

import type { ReceiptProps } from './receipt-parts'
import {
  BackToHome,
  Facts,
  FinanceLink,
  formatTime,
  formatTotal,
  GiveAgain,
  Head,
  Lines,
  Mark,
  PrivateActions,
  PrivateNote,
  ReceiptPage,
  recipient,
} from './receipt-parts'

/** The gift for its donor, or the note that it is private, then when and its ID. */
function TheGift(props: ReceiptProps) {
  return (
    <>
      {props.donor === null ? <PrivateNote /> : <Lines {...props} donor={props.donor} total />}
      <Facts gift={props.gift} withTime />
    </>
  )
}

/** A card of steps, one row each. */
function Steps(props: { children: ReactNode; label: string }) {
  return (
    <section aria-label={props.label} className="card lines steps">
      {props.children}
    </section>
  )
}

/** `checked` once a "Check again" came back still pending. */
export function Pending(
  props: ReceiptProps & { checked: boolean; checking: boolean; onCheck: () => void },
) {
  const { checked, checking, donor, gift, onCheck } = props
  const lead =
    donor === null
      ? 'eGHL hasn’t confirmed this payment yet. eGHL emails the donor when it does.'
      : `You can close this page. Some ways to pay, like bank transfers, take a while. eGHL emails ${recipient(donor)} when the payment succeeds, and the gift will show in your gifts.`

  return (
    <ReceiptPage>
      <Mark>
        <HourglassIcon size={28} />
      </Mark>
      <Head lead={lead} title="Your gift is processing" />
      <Steps label="Where your payment is">
        <div className="line">
          <span className="step done">
            <CheckIcon size={12} strokeWidth={2.6} />
          </span>
          <span className="grow">Sent to eGHL</span>
          <span className="text-small text-fg-label">{formatTime(gift.createdAt)}</span>
        </div>
        <div className="line">
          <span aria-hidden className="step now" />
          <span className="grow">Waiting for your bank</span>
          <span className="text-small text-fg-secondary">Now</span>
        </div>
        <div className="line">
          <span aria-hidden className="step" />
          <span className="grow">Confirmed, and added to your gifts</span>
        </div>
      </Steps>
      <TheGift {...props} />
      {donor === null ? (
        <PrivateActions gift={gift} />
      ) : (
        <>
          <output aria-live="polite" className="sub min-h-4.5 text-small text-fg-label">
            {checked && !checking ? 'Still waiting for eGHL. We checked just now.' : ''}
          </output>
          <Button block onClick={onCheck} variant="second" waiting={checking && 'Checking…'}>
            Check again
          </Button>
          {donor.signedIn ? (
            <Link className={cx(buttonVariants.text, 'w-full')} to="/transactions">
              See it in your gifts
            </Link>
          ) : (
            <BackToHome />
          )}
        </>
      )}
    </ReceiptPage>
  )
}

export function Failed(props: ReceiptProps) {
  const { donor, gift } = props
  const told = donor?.eghlMessage ?? null

  return (
    <ReceiptPage>
      <Mark>
        <AlertIcon size={28} />
      </Mark>
      <Head
        lead={
          <>
            <b className="font-medium text-fg">Nothing was taken.</b>{' '}
            {told === null &&
              'eGHL couldn’t complete the payment, which is usually the card details or the balance. '}
            Your amounts are kept for another try.
          </>
        }
        title="Your gift didn’t go through"
      />
      {told !== null && (
        <div className="well told">
          <span className="text-label text-fg-label uppercase">What eGHL told us</span>
          <span>{told}</span>
          <span className="text-small text-fg-secondary">
            Another card or online banking usually works.
          </span>
        </div>
      )}
      <TheGift {...props} />
      {donor === null ? (
        <PrivateActions gift={gift} />
      ) : (
        <>
          <p className="sub text-small text-pretty text-fg-label">
            Still not working? Email <FinanceLink gift={gift} /> with the reference above.
          </p>
          <GiveAgain donor={donor}>Try again with these amounts</GiveAgain>
          <BackToHome />
        </>
      )}
    </ReceiptPage>
  )
}

export function Cancelled(props: ReceiptProps) {
  const { donor, gift } = props
  return (
    <ReceiptPage>
      <Mark>
        <CrossCircleIcon size={28} />
      </Mark>
      {/* A cancel and a page timeout send the same reply, so this never says the donor left. */}
      <Head
        lead={
          <>
            The payment on eGHL’s page wasn’t finished, so{' '}
            <b className="font-medium text-fg">no money was taken.</b> You can try again with the
            same amounts.
          </>
        }
        title="Your gift wasn’t completed"
      />
      <TheGift {...props} />
      {donor === null ? (
        <PrivateActions gift={gift} />
      ) : (
        <>
          <GiveAgain donor={donor}>Give again</GiveAgain>
          <BackToHome />
        </>
      )}
    </ReceiptPage>
  )
}

export function Held(props: ReceiptProps) {
  const { donor, gift } = props
  return (
    <ReceiptPage>
      <Mark>
        <SearchIcon size={28} />
      </Mark>
      <span className="badge quiet">Being confirmed</span>
      <Head
        lead="eGHL’s reply didn’t match this gift, so our finance team is checking it with eGHL. You don’t need to do anything."
        title="We’re checking your payment"
      />
      <Steps label="What happens next">
        <div className="line when">
          <span className="text-small font-medium text-fg-secondary">Now</span>
          <span>Finance checks it with eGHL</span>
        </div>
        <div className="line when">
          <span className="text-small font-medium text-fg-secondary">Within 3 working days</span>
          <span>We email {recipient(donor)} with the result</span>
        </div>
      </Steps>
      <TheGift {...props} />
      <div className="card note">
        <InfoIcon className="text-fg-secondary" size={16} />
        <span className="flex flex-col gap-0.5">
          <b>Please don’t give this gift again yet</b>
          <span>
            You may already have paid. Questions? Email <FinanceLink gift={gift} /> with the
            reference above.
          </span>
        </span>
      </div>
      {donor === null ? (
        <PrivateActions gift={gift} />
      ) : (
        <Link className={cx(buttonVariants.second, 'w-full')} replace to="/">
          Back to home
        </Link>
      )}
    </ReceiptPage>
  )
}

export function Refunded(props: ReceiptProps) {
  const { donor, gift, hidden } = props
  const amount = donor === null || hidden ? 'amount' : formatTotal(donor.amount)
  return (
    <ReceiptPage>
      <Mark>
        <ReturnIcon size={28} />
      </Mark>
      <Head
        lead={`eGHL took your payment and then returned it. The full ${amount} goes back to the card or account you paid with, which can take a few days.`}
        title="Your gift was refunded"
      />
      <TheGift {...props} />
      {donor === null ? (
        <PrivateActions gift={gift} />
      ) : (
        <>
          <GiveAgain donor={donor}>Give again</GiveAgain>
          <BackToHome />
        </>
      )}
    </ReceiptPage>
  )
}
