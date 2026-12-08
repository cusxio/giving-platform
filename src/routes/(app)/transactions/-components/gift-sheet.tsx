import { Dialog, DialogDismiss, DialogHeading } from '@ariakit/react'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { CopyGiftId } from '#/components/gift-id-row'
import { AlertIcon, CloseIcon, InfoIcon } from '#/components/icons'
import { Badge } from '#/components/ui/badge'
import { buttonVariants } from '#/components/ui/button'
import { config } from '#/core/brand'
import { createDateFormatter } from '#/core/formatters'
import type { TransactionStatus } from '#/core/transaction-status'
import type { GiftDetail } from '#/modules/history'
import { cx } from '#/styles/cx'

import { dayMonthYear, exactMoney, money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'
import { GIFT_STATUS } from '../../-components/gift-status'

const dateAndTime = createDateFormatter({
  day: 'numeric',
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  month: 'short',
  year: 'numeric',
})

/** What a gift that isn't completed says about itself, in a well above its funds. */
function note(gift: GiftDetail): ReactNode {
  const notes: Record<Exclude<TransactionStatus, 'success'>, ReactNode> = {
    cancelled: (
      <>
        <b className="font-medium text-fg">Nothing was taken.</b> The payment on eGHL’s page wasn’t
        finished.
      </>
    ),
    failed: (
      <>
        <b className="font-medium text-fg">Nothing was taken.</b>{' '}
        {gift.told === null
          ? 'eGHL couldn’t complete the payment, which is usually the card details or the balance.'
          : `eGHL told us: ${gift.told}`}
      </>
    ),
    held: 'eGHL’s reply didn’t match this gift, so our finance team is checking it with eGHL. It isn’t counted in your totals yet. You don’t need to do anything.',
    pending:
      'We’re waiting for eGHL to confirm this payment, so it isn’t counted in your totals yet. Once eGHL confirms it, this gift shows as completed.',
    refunded: 'eGHL took this payment and returned it, so it isn’t counted in your totals.',
  }
  return gift.status === 'success' ? null : notes[gift.status]
}

interface GiftSheetProps {
  gift: GiftDetail
  onClose: () => void
  privacyMode: boolean
}

/** One gift over the list: its status, amounts, gift ID, and what the donor can do next. */
export function GiftSheet(props: GiftSheetProps) {
  const { gift, onClose, privacyMode } = props
  const status = GIFT_STATUS[gift.status]
  const missed = gift.status === 'failed' || gift.status === 'cancelled'
  const said = note(gift)
  const at = status.when === 'Paid' ? (gift.paidAt ?? gift.createdAt) : gift.createdAt

  return (
    <Dialog
      backdrop={<div className="animate-fade-in bg-black/55" />}
      className={cx(
        'fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[92dvh] max-w-118 animate-sheet-up flex-col overflow-y-auto',
        'rounded-t-sheet border-t border-hairline-strong bg-surface px-4 pb-5 shadow-[0_-16px_48px_rgb(0_0_0/0.5)]',
      )}
      onClose={onClose}
      open
    >
      <div className="flex justify-center pt-2 pb-1">
        <span className="h-1 w-9 rounded-full bg-grabber" />
      </div>
      <div className="flex items-center justify-between pt-1 pl-1">
        <Badge status={gift.status} />
        <DialogDismiss
          aria-label="Close"
          className="flex size-11 items-center justify-center rounded-full text-fg-secondary hover:text-fg"
        >
          <CloseIcon />
        </DialogDismiss>
      </div>
      <DialogHeading className="sr-only">{`Gift on ${dayMonthYear.format(gift.createdAt)}`}</DialogHeading>
      <p
        className={cx(
          'px-1 text-[32px] leading-[1.15] font-medium tracking-[-0.025em] tabular-nums',
          status.struck && 'text-fg-label line-through',
        )}
      >
        {exactMoney(gift.amount, privacyMode)}
      </p>
      <p className="mt-1 mb-4 px-1 text-fg-secondary">{`${status.when} ${dateAndTime.format(at)}`}</p>

      {said !== null && (
        <p className="mb-3 flex gap-2.5 rounded-well bg-well px-4 py-3 text-small text-pretty text-fg-secondary">
          {missed ? (
            <AlertIcon className="mt-px shrink-0 text-missed" size={16} />
          ) : (
            <InfoIcon className="mt-px shrink-0 text-fg-label" size={16} />
          )}
          <span>{said}</span>
        </p>
      )}

      <ul aria-label="Funds" className="mb-3 flex flex-col rounded-well bg-well px-4">
        {gift.items.map((item, index) => (
          <li
            className={cx(
              'flex h-12 items-center gap-2.5',
              index > 0 && 'border-t border-hairline',
            )}
            key={item.fundName}
          >
            <FundInk className="size-2" fundName={item.fundName} />
            <span className="flex-1">{item.fundName}</span>
            <span className={cx('tabular-nums', status.struck && 'text-fg-label line-through')}>
              {money(item.amount, privacyMode)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mb-5 flex h-14 items-center justify-between gap-3 rounded-well bg-well pr-1.5 pl-4">
        <span className="text-fg-secondary">Gift ID</span>
        <CopyGiftId
          className="rounded-full border border-hairline-strong bg-raised px-3.5 text-fg"
          id={gift.id}
        />
      </div>

      <div className="flex flex-col gap-2">
        {gift.give !== null && (gift.status === 'success' || missed) && (
          <Link className={cx(buttonVariants.main, 'w-full')} search={gift.give} to="/">
            {missed ? 'Try again with these amounts' : 'Give this again'}
          </Link>
        )}
        {gift.status !== 'success' && (
          <DialogDismiss className={cx(buttonVariants.text, 'h-12 w-full text-base')}>
            {missed ? 'Back to gifts' : 'Done'}
          </DialogDismiss>
        )}
      </div>

      <p className="mt-4 text-center text-small text-pretty text-fg-label">
        Something wrong with this gift? Email{' '}
        <a
          className="text-link hover:text-link-hover"
          href={`mailto:${config.email.finance}?subject=${encodeURIComponent(`Gift ${gift.id}`)}`}
        >
          {config.email.finance}
        </a>
        .
      </p>
    </Dialog>
  )
}
