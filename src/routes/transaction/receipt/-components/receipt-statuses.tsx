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
import { buttonVariants } from '#/components/ui/button'
import { cx } from '#/styles/cx'

import type { ReceiptProps } from './receipt-parts'
import {
  BackToHome,
  FinanceLink,
  formatTime,
  formatTotal,
  GiftCard,
  GiveAgain,
  PrivateActions,
  PrivateNote,
  ReceiptFrame,
  recipient,
  StatusHead,
  StatusMark,
} from './receipt-parts'

/** A card of steps, one row each. */
function Steps(props: { children: ReactNode; label: string }) {
  return (
    <section
      aria-label={props.label}
      className="mb-3 flex animate-rise flex-col rounded-card border border-hairline bg-surface px-4 py-1 [animation-delay:220ms]"
    >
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
    <ReceiptFrame
      actions={
        donor === null ? (
          <PrivateActions gift={gift} />
        ) : (
          <>
            <button
              aria-disabled={checking}
              className={cx(buttonVariants.second, 'w-full')}
              onClick={() => {
                if (!checking) {
                  onCheck()
                }
              }}
              type="button"
            >
              {checking && (
                <span
                  aria-hidden
                  className="size-4 animate-spin rounded-full border-2 border-white/25 border-t-fg"
                />
              )}
              {checking ? 'Checking…' : 'Check again'}
            </button>
            {donor.signedIn ? (
              <Link className={cx(buttonVariants.text, 'h-12 w-full text-base')} to="/transactions">
                See it in your gifts
              </Link>
            ) : (
              <BackToHome />
            )}
          </>
        )
      }
    >
      <StatusHead
        className="pt-5"
        lead={lead}
        mark={
          <StatusMark tone="confirming">
            <span
              aria-hidden
              className="absolute -inset-1.75 -rotate-30 rounded-full border-2 border-confirming/12 border-t-confirming/70"
            />
            <HourglassIcon size={30} />
          </StatusMark>
        }
        title="Your gift is processing"
      />
      <Steps label="Where your payment is">
        <div className="flex h-11 items-center gap-3">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-went-tint text-went">
            <CheckIcon size={12} strokeWidth={2.6} />
          </span>
          <span className="flex-1">Sent to eGHL</span>
          <span className="text-small text-fg-label">{formatTime(gift.createdAt)}</span>
        </div>
        <div className="flex h-11 items-center gap-3 border-t border-hairline">
          <span
            aria-hidden
            className="size-5 shrink-0 rounded-full border-2 border-confirming/20 border-t-confirming border-r-confirming"
          />
          <span className="flex-1">Waiting for your bank</span>
          <span className="text-small text-confirming">Now</span>
        </div>
        <div className="flex h-11 items-center gap-3 border-t border-hairline text-fg-label">
          <span
            aria-hidden
            className="size-5 shrink-0 rounded-full border-[1.5px] border-grabber"
          />
          <span className="flex-1">Confirmed, and added to your gifts</span>
        </div>
      </Steps>
      <GiftCard {...props} total />
      {donor === null ? (
        <PrivateNote />
      ) : (
        <output
          aria-live="polite"
          className="mt-3.5 block min-h-4.5 text-center text-small text-fg-label"
        >
          {checked && !checking ? 'Still waiting for eGHL. We checked just now.' : ''}
        </output>
      )}
    </ReceiptFrame>
  )
}

export function Failed(props: ReceiptProps) {
  const { donor, gift } = props
  const told = donor?.eghlMessage ?? null

  return (
    <ReceiptFrame
      actions={
        donor === null ? (
          <PrivateActions gift={gift} />
        ) : (
          <>
            <GiveAgain donor={donor}>Try again with these amounts</GiveAgain>
            <BackToHome />
          </>
        )
      }
    >
      <StatusHead
        className="pt-8"
        lead={
          <>
            <span className="font-medium text-fg">Nothing was taken.</span>{' '}
            {told === null &&
              'eGHL couldn’t complete the payment, which is usually the card details or the balance. '}
            Your amounts are kept for another try.
          </>
        }
        mark={
          <StatusMark tone="missed">
            <AlertIcon size={32} />
          </StatusMark>
        }
        title="Your gift didn’t go through"
      />
      {told !== null && (
        <div className="mb-3 flex animate-rise flex-col gap-0.5 rounded-well bg-well px-4 py-3 [animation-delay:220ms]">
          <span className="text-label text-fg-label uppercase">What eGHL told us</span>
          <span>{told}</span>
          <span className="text-small text-fg-secondary">
            Another card or online banking usually works.
          </span>
        </div>
      )}
      <GiftCard {...props} total />
      {donor === null ? (
        <PrivateNote />
      ) : (
        <p className="mt-4 px-2 text-center text-small text-pretty text-fg-label">
          Still not working? Email <FinanceLink gift={gift} /> with the gift ID above.
        </p>
      )}
    </ReceiptFrame>
  )
}

export function Cancelled(props: ReceiptProps) {
  const { donor, gift } = props
  return (
    <ReceiptFrame
      actions={
        donor === null ? (
          <PrivateActions gift={gift} />
        ) : (
          <>
            <GiveAgain donor={donor}>Give again</GiveAgain>
            <BackToHome />
          </>
        )
      }
    >
      {/* A cancel and a page timeout send the same reply, so this never says the donor left. */}
      <StatusHead
        className="pt-10 pb-7"
        lead={
          <>
            The payment on eGHL’s page wasn’t finished, so{' '}
            <span className="font-medium text-fg">no money was taken.</span> You can try again with
            the same amounts.
          </>
        }
        mark={
          <StatusMark tone="missed">
            <CrossCircleIcon size={32} />
          </StatusMark>
        }
        title="Your gift wasn’t completed"
      />
      <GiftCard {...props} total />
      {donor === null && <PrivateNote />}
    </ReceiptFrame>
  )
}

export function Held(props: ReceiptProps) {
  const { donor, gift } = props
  return (
    <ReceiptFrame
      actions={
        donor === null ? (
          <PrivateActions gift={gift} />
        ) : (
          <Link className={cx(buttonVariants.second, 'h-13 w-full')} replace to="/">
            Back to home
          </Link>
        )
      }
    >
      <StatusHead
        className="gap-2 pb-3.5"
        lead="eGHL’s reply didn’t match this gift, so our finance team is checking it with eGHL. You don’t need to do anything."
        mark={
          <StatusMark className="size-12" tone="confirming">
            <SearchIcon size={24} />
          </StatusMark>
        }
        title="We’re checking your payment"
      >
        <span className="flex h-7 animate-rise items-center rounded-full bg-confirming-tint px-3 text-small font-medium text-confirming [animation-delay:80ms]">
          Being confirmed
        </span>
      </StatusHead>
      <Steps label="What happens next">
        <div className="flex flex-col gap-0.5 py-2">
          <span className="text-small font-medium text-confirming">Now</span>
          <span>Finance checks it with eGHL</span>
        </div>
        <div className="flex flex-col gap-0.5 border-t border-hairline py-2">
          <span className="text-small font-medium text-fg-secondary">Within 3 working days</span>
          <span>We email {recipient(donor)} with the result</span>
        </div>
      </Steps>
      <GiftCard {...props} total />
      {donor === null && <PrivateNote />}
      <div className="mt-3 flex gap-3 rounded-card border border-hairline bg-surface px-4 py-3">
        <InfoIcon className="mt-px shrink-0 text-confirming" size={20} />
        <div className="flex flex-col gap-1">
          <span className="font-medium">Please don’t give this gift again yet</span>
          <span className="text-small text-pretty text-fg-secondary">
            You may already have paid. Questions? Email <FinanceLink gift={gift} /> with the gift ID
            above.
          </span>
        </div>
      </div>
    </ReceiptFrame>
  )
}

export function Refunded(props: ReceiptProps) {
  const { donor, gift, hidden } = props
  const amount = donor === null || hidden ? 'amount' : formatTotal(donor.amount)
  return (
    <ReceiptFrame
      actions={
        donor === null ? (
          <PrivateActions gift={gift} />
        ) : (
          <>
            <GiveAgain donor={donor}>Give again</GiveAgain>
            <BackToHome />
          </>
        )
      }
    >
      <StatusHead
        className="pt-10 pb-7"
        lead={`eGHL took your payment and then returned it. The full ${amount} goes back to the card or account you paid with, which can take a few days.`}
        mark={
          <StatusMark tone="plain">
            <ReturnIcon size={30} />
          </StatusMark>
        }
        title="Your gift was refunded"
      />
      <GiftCard {...props} total />
      {donor === null && <PrivateNote />}
    </ReceiptFrame>
  )
}
