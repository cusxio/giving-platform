import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { FundDot } from '#/components/fund-mark'
import { CopyGiftId } from '#/components/gift-id-row'
import { CheckIcon, LockIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { funds } from '#/core/brand/funds'
import { createCurrencyFormatter, createDateFormatter, MASKED_AMOUNT } from '#/core/formatters'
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

const exact = createCurrencyFormatter({ decimal: 'always', showSymbol: true })
const figure = createCurrencyFormatter({ decimal: 'always' })
const dayOnly = createDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' })
const dateAndTime = createDateFormatter({
  day: 'numeric',
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  month: 'short',
  year: 'numeric',
})
const timeOnly = createDateFormatter({ hour: '2-digit', hourCycle: 'h23', minute: '2-digit' })

export const formatTotal = (amount: number) => exact.format(amount)
export const formatDay = (date: Date) => dayOnly.format(date)
export const formatTime = (date: Date) => timeOnly.format(date)

const fundOf = (name: string): Fund | undefined => funds.find((fund) => fund === name.toLowerCase())

/** Funds read in Give's order; a fund the app doesn't know goes last. */
const fundOrder = (name: string) => {
  const fund = fundOf(name)
  return fund === undefined ? funds.length : funds.indexOf(fund)
}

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

/**
 * The receipt: one centred column on the bare shell. It holds still when it arrives, even back
 * from eGHL. Only a gift that went through draws its ring in.
 */
export function ReceiptPage(props: { children: ReactNode }) {
  return <div className="page col stack centre receipt">{props.children}</div>
}

/** The ring of a gift that went through: the one thing on the page that moves. */
export function Ring() {
  return (
    <span className="ring">
      <CheckIcon size={20} />
    </span>
  )
}

/** Every other status is grey: only a payment that went through has a colour. */
export function Mark(props: { children: ReactNode }) {
  return <span className="mark">{props.children}</span>
}

/** The title and the line under it. */
export function Head(props: { lead: ReactNode; title: string }) {
  return (
    <>
      <h1 className="text-display text-balance">{props.title}</h1>
      <p className="sub text-pretty text-fg-secondary">{props.lead}</p>
    </>
  )
}

/** The total, large, with the currency small beside it. */
export function Amount(props: { amount: number; hidden: boolean }) {
  return (
    <div className="amount">
      <small>RM</small>
      {props.hidden ? '•••' : figure.format(props.amount)}
    </div>
  )
}

/** Each fund and its amount for the donor, with the total when asked, and the privacy switch. */
export function Lines(props: ReceiptProps & { donor: Donor; total: boolean }) {
  const { donor, hidden, onHiddenChange, total } = props
  const money = (amount: number) => (hidden ? MASKED_AMOUNT : exact.format(amount))
  const items = [...donor.items]
    // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
    .sort((a, b) => fundOrder(a.fundName) - fundOrder(b.fundName))
  return (
    <section aria-label="Gift details" className="card lines">
      {items.map((item) => {
        const fund = fundOf(item.fundName)
        return (
          <div className="line" key={item.fundName}>
            {fund === undefined ? <span aria-hidden className="dot" /> : <FundDot fund={fund} />}
            <span className="grow">{item.fundName}</span>
            <span>{money(item.amount)}</span>
          </div>
        )
      })}
      {total && (
        <div className="line total">
          <span className="grow">Total</span>
          <b>{money(donor.amount)}</b>
        </div>
      )}
      {donor.hideAmounts && (
        <div className="line">
          <span className="grow">{hidden ? 'Amounts are hidden' : 'Amounts are showing'}</span>
          <button
            className="linkish"
            onClick={() => {
              onHiddenChange(!hidden)
            }}
            type="button"
          >
            {hidden ? 'Show amounts' : 'Hide amounts'}
          </button>
        </div>
      )}
    </section>
  )
}

/** When, and the gift ID to read out to finance. A press on the ID copies it. */
export function Facts(props: { gift: Gift; withTime: boolean }) {
  const { gift, withTime } = props
  return (
    <div className="card kv">
      <div>
        <span>Date</span>
        <b>
          <time dateTime={gift.createdAt.toISOString()}>
            {(withTime ? dateAndTime : dayOnly).format(gift.createdAt)}
          </time>
        </b>
      </div>
      <div>
        <span>Reference</span>
        <CopyGiftId className="-my-[11px] text-fg-label" id={gift.id} />
      </div>
    </div>
  )
}

/** Shown to anyone but the donor, in place of the amounts. */
export function PrivateNote() {
  return (
    <>
      <div className="card note">
        <LockIcon className="text-fg-secondary" size={16} />
        <span className="flex flex-col gap-0.5">
          <b>The amount and funds are private</b>
          <span>
            They show to the donor only: on the device that gave, for the first day, and after
            signing in.
          </span>
        </span>
      </div>
      <p className="sub text-small text-pretty text-fg-secondary">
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
    <Link className={cx(buttonVariants.text, 'w-full')} replace to="/">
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
