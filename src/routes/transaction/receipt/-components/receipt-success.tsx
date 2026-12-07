import { Link } from '@tanstack/react-router'

import { CopyGiftId } from '#/components/gift-id-row'
import { CheckIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'
import { cx } from '#/styles/cx'

import type { Donor, ReceiptProps } from './receipt-parts'
import {
  BackToHome,
  formatDay,
  formatTotal,
  GiftCard,
  PrivateActions,
  PrivateNote,
  ReceiptFrame,
  StatusMark,
} from './receipt-parts'

const DIGIT_HEIGHT = 48

/** The total as columns of digits, each rolling up from 0 to its own digit. */
function AmountRoll(props: { amount: number }) {
  const text = props.amount.toLocaleString('en-MY', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  })
  return (
    <div
      aria-hidden
      className="flex h-12 animate-fade-in items-center justify-center gap-2 text-[40px] font-medium tracking-[-0.02em] tabular-nums [animation-delay:420ms]"
    >
      <span className="text-[22px] text-fg-secondary">RM</span>
      <span className="flex h-12 overflow-hidden">
        {Array.from(text, (char, index) => {
          if (!/\d/u.test(char)) {
            return (
              // oxlint-disable-next-line react/no-array-index-key -- the text never reorders
              <span className="block h-12 leading-12" key={index}>
                {char}
              </span>
            )
          }
          const digit = Number(char)
          // Each digit starts 45 ms after the one before it; separators don't count.
          const delay = 460 + text.slice(0, index).replaceAll(/\D/gu, '').length * 45
          return (
            // oxlint-disable-next-line react/no-array-index-key -- the text never reorders
            <span className="block h-12 overflow-hidden" key={index}>
              <span
                className="block animate-roll"
                style={{
                  animationDelay: `${delay}ms`,
                  transform: `translateY(${-DIGIT_HEIGHT * digit}px)`,
                }}
              >
                {Array.from({ length: digit + 1 }, (_, n) => (
                  <span className="block h-12 leading-12" key={n}>
                    {n}
                  </span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </div>
  )
}

function ThankYou(props: { donor: Donor; hidden: boolean }) {
  const { donor, hidden } = props
  const sent =
    donor.signedIn && donor.email !== null
      ? `It went through. eGHL emails a confirmation to ${donor.email}.`
      : 'It went through. eGHL emails a confirmation to your email.'

  return (
    <div className="flex flex-col items-center gap-3 px-2 pt-6 pb-5 text-center">
      <StatusMark tone="went">
        <span className="absolute inset-0 rounded-full border-2 border-went" />
        <span
          aria-hidden
          className="absolute inset-0 animate-halo rounded-full border-[1.5px] border-went opacity-0 [animation-delay:620ms]"
        />
        <CheckIcon
          className="relative animate-pop [animation-delay:420ms]"
          size={34}
          strokeWidth={2.2}
        />
      </StatusMark>

      <h1 className="animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:300ms]">
        {donor.firstName === null ? 'Thank you' : `Thank you, ${donor.firstName}`}
      </h1>

      {hidden ? (
        <div
          aria-hidden
          className="flex h-12 animate-fade-in items-center justify-center gap-2 text-[40px] font-medium tracking-[0.06em] text-fg-secondary [animation-delay:420ms]"
        >
          <span className="text-[22px] tracking-normal">RM</span>
          <span>•••</span>
        </div>
      ) : (
        <AmountRoll amount={donor.amount} />
      )}

      <p className="animate-rise text-pretty text-fg-secondary [animation-delay:620ms]">
        <span className="sr-only">
          {hidden
            ? 'Your gift went through.'
            : `Your gift of ${formatTotal(donor.amount)} went through.`}
        </span>
        {sent}
      </p>

      {donor.firstGift && (
        <p className="mt-0.5 animate-rise rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-small text-fg-chip [animation-delay:900ms]">
          Your first gift to {config.entity}.
        </p>
      )}
    </div>
  )
}

/** A guest's way to see this gift, and the ones after it, in a history. */
function KeepARecord(props: { donor: Donor }) {
  return (
    <div className="mt-3 flex animate-rise flex-col gap-2.5 rounded-card border border-hairline bg-surface p-4 [animation-delay:1000ms]">
      <span className="font-medium">Keep a record of your giving</span>
      <span className="text-small text-pretty text-fg-secondary">
        Sign up with the email you just used, and this gift shows up in your history with every gift
        after it.
      </span>
      <Link
        className={cx(buttonVariants.second, 'h-11 w-full')}
        search={{ email: props.donor.email ?? undefined }}
        to="/welcome/signup"
      >
        Sign up
      </Link>
    </div>
  )
}

export function Success(props: ReceiptProps) {
  const { donor, gift } = props

  if (donor === null) {
    return (
      <ReceiptFrame actions={<PrivateActions gift={gift} />}>
        <div className="flex flex-col items-center gap-3.5 px-2 pt-24 text-center">
          <StatusMark className="size-16" tone="went">
            <CheckIcon size={30} />
          </StatusMark>
          <h1 className="animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:120ms]">
            This gift went through
          </h1>
          <p className="flex animate-rise flex-wrap items-center justify-center gap-x-1 text-fg-secondary [animation-delay:180ms]">
            <span>{formatDay(gift.createdAt)} · Gift ID</span>
            <CopyGiftId className="px-1" id={gift.id} />
          </p>
        </div>
        <PrivateNote />
      </ReceiptFrame>
    )
  }

  return (
    <ReceiptFrame
      actions={
        <>
          {!donor.guest && (
            <Link
              className={cx(buttonVariants.main, 'w-full')}
              params={{ transactionId: gift.id }}
              to="/transaction/$transactionId"
            >
              See this gift in your history
            </Link>
          )}
          <BackToHome label="Done" />
        </>
      }
    >
      <ThankYou donor={donor} hidden={props.hidden} />
      <GiftCard {...props} className="[animation-delay:760ms]" rowDelay={820} total={false} />
      {donor.guest && !donor.signedIn && <KeepARecord donor={donor} />}
    </ReceiptFrame>
  )
}
