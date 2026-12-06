import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { FundDot } from '#/components/fund-mark'
import { CopyGiftId } from '#/components/gift-id-row'
import { LockIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { funds } from '#/core/brand/funds'
import { createCurrencyFormatter, createDateFormatter } from '#/core/formatters'
import type { Receipt } from '#/modules/payments'
import type { FundSearch } from '#/routes/-hooks/fund-search'
import { cx } from '#/styles/cx'

export type Donor = NonNullable<Receipt['donor']>
export type Gift = Receipt['gift']

/** What every status view gets. `hidden` is the donor's privacy setting, unless they chose to show amounts. */
export interface ReceiptProps {
  donor: Donor | null
  gift: Gift
  hidden: boolean
  onHiddenChange: (hidden: boolean) => void
}

const MASK = 'RM •••'
const whole = createCurrencyFormatter({ showSymbol: true })
const exact = createCurrencyFormatter({ decimal: 'always', showSymbol: true })
const dateAndTime = createDateFormatter({
  day: 'numeric',
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  month: 'short',
  year: 'numeric',
})
const dayOnly = createDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' })
const timeOnly = createDateFormatter({ hour: '2-digit', hourCycle: 'h23', minute: '2-digit' })

export const formatTotal = (amount: number) => exact.format(amount)
export const formatDay = (date: Date) => dayOnly.format(date)
export const formatTime = (date: Date) => timeOnly.format(date)

const fundOf = (name: string): Fund | undefined => funds.find((fund) => fund === name.toLowerCase())

/** The gift's amounts as a giving link, so "Give again" opens the review on them. */
function sameAmounts(donor: Donor): FundSearch {
  const search: FundSearch = {}
  for (const item of donor.items) {
    const fund = fundOf(item.fundName)
    if (fund !== undefined) {
      search[fund] = item.amount
    }
  }
  return search
}

/** Who eGHL or finance writes to: the email a signed-in donor sees, `you` on the giving device. */
export function recipient(donor: Donor | null) {
  if (donor === null) {
    return 'the donor'
  }
  return donor.signedIn && donor.email !== null ? donor.email : 'you'
}

const financeMail = (gift: Gift) =>
  `mailto:${config.email.finance}?subject=${encodeURIComponent(`Gift ${gift.id}`)}`

export function FinanceLink(props: { gift: Gift }) {
  return (
    <a className="text-link hover:text-link-hover" href={financeMail(props.gift)}>
      {config.email.finance}
    </a>
  )
}

/** The page: what happened at the top, what to do next at the bottom. */
export function ReceiptFrame(props: { actions: ReactNode; children: ReactNode }) {
  return (
    <>
      <main className="flex flex-col">{props.children}</main>
      <div className="mt-auto flex flex-col gap-2 pt-5 pb-6">{props.actions}</div>
    </>
  )
}

/** The icon, title and lead of a status. */
export function StatusHead(props: {
  children?: ReactNode
  className?: string
  lead: ReactNode
  mark: ReactNode
  title: string
}) {
  const { children, className, lead, mark, title } = props
  return (
    <div className={cx('flex flex-col items-center gap-3.5 px-2 pb-5 text-center', className)}>
      {mark}
      {children}
      <h1 className="animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:120ms]">
        {title}
      </h1>
      <p className="animate-rise text-pretty text-fg-secondary [animation-delay:180ms]">{lead}</p>
    </div>
  )
}

const tones = {
  confirming: 'bg-confirming-tint text-confirming',
  missed: 'bg-missed-tint text-missed',
  plain: 'bg-raised text-fg',
  went: 'bg-went-tint text-went',
}

export function StatusMark(props: {
  children: ReactNode
  className?: string
  tone: keyof typeof tones
}) {
  const { children, className, tone } = props
  return (
    <span
      className={cx(
        'relative flex size-18 shrink-0 animate-pop items-center justify-center rounded-full',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/**
 * The funds and amounts for the donor, then the day and the gift ID for anyone. Each fund row
 * rises `rowDelay` ms in, one after another.
 */
export function GiftCard(
  props: ReceiptProps & { className?: string; rowDelay?: number; total: boolean },
) {
  const { className, donor, gift, hidden, onHiddenChange, rowDelay = 240, total } = props
  const money = (amount: number) =>
    hidden ? MASK : (Number.isInteger(amount) ? whole : exact).format(amount)

  return (
    <section
      aria-label="Gift details"
      className={cx(
        'flex animate-rise flex-col rounded-card border border-hairline bg-surface px-4 py-1',
        className,
      )}
    >
      {donor !== null && (
        <>
          {donor.items.map((item, index) => {
            const fund = fundOf(item.fundName)
            return (
              <div
                className="flex h-11 animate-rise items-center gap-2.5"
                key={item.fundName}
                style={{ animationDelay: `${rowDelay + index * 70}ms` }}
              >
                {fund === undefined ? (
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-fg-label" />
                ) : (
                  <FundDot fund={fund} />
                )}
                <span className="flex-1 text-fg-chip">{item.fundName}</span>
                <span className={cx('tabular-nums', hidden && 'text-fg-secondary')}>
                  {money(item.amount)}
                </span>
              </div>
            )
          })}
          {total && (
            <div className="flex h-11 items-center justify-between border-t border-hairline-strong">
              <span className="font-medium">Total</span>
              <span className={cx('text-title tabular-nums', hidden && 'text-fg-secondary')}>
                {hidden ? MASK : exact.format(donor.amount)}
              </span>
            </div>
          )}
          {donor.hideAmounts && (
            <div className="flex h-11 items-center justify-between border-t border-hairline-strong text-small text-fg-secondary">
              <span>{hidden ? 'Amounts are hidden' : 'Amounts are showing'}</span>
              <button
                className="h-11 press px-1 font-medium text-link"
                onClick={() => {
                  onHiddenChange(!hidden)
                }}
                type="button"
              >
                {hidden ? 'Show amounts' : 'Hide amounts'}
              </button>
            </div>
          )}
        </>
      )}
      <div
        className={cx(
          'flex h-11 items-center justify-between text-small text-fg-label',
          donor !== null && 'border-t border-hairline-strong',
        )}
      >
        <time dateTime={gift.createdAt.toISOString()}>{dateAndTime.format(gift.createdAt)}</time>
        <CopyGiftId id={gift.id} />
      </div>
    </section>
  )
}

/** Shown to anyone but the donor, in place of the amounts. */
export function PrivateNote() {
  return (
    <>
      <div className="mt-3 flex animate-rise items-start gap-3 rounded-card border border-hairline bg-surface px-4 py-3.5 [animation-delay:240ms]">
        <LockIcon className="mt-0.5 shrink-0 text-fg-secondary" />
        <span className="flex flex-col gap-0.5">
          <span className="font-medium">The amount and funds are private</span>
          <span className="text-small text-pretty text-fg-secondary">
            They show to the donor only: on the device that gave, for the first day, and after
            signing in.
          </span>
        </span>
      </div>
      <p className="mt-3.5 animate-rise px-2 text-center text-small text-pretty text-fg-secondary [animation-delay:280ms]">
        Gave without an account? Create one with the same email, and this gift appears in your
        history.
      </p>
    </>
  )
}

export function PrivateActions(props: { gift: Gift }) {
  return (
    <>
      <Link
        className={cx(buttonVariants.main, 'w-full')}
        search={{ receipt: props.gift.id }}
        to="/auth/login"
      >
        Sign in to see this gift
      </Link>
      <BackToHome />
    </>
  )
}

export function BackToHome(props: { label?: string }) {
  return (
    <Link className={cx(buttonVariants.text, 'h-12 w-full text-base')} replace to="/">
      {props.label ?? 'Back to home'}
    </Link>
  )
}

/** "Give again" and the like: the gift's amounts, opened on the review. */
export function GiveAgain(props: { children: ReactNode; donor: Donor }) {
  return (
    <Link className={cx(buttonVariants.main, 'w-full')} search={sameAmounts(props.donor)} to="/">
      {props.children}
    </Link>
  )
}
