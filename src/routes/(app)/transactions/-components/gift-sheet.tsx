import { CopyGiftId } from '#/components/gift-id-row'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { CloseButton } from '#/components/ui/close-button'
import { createCurrencyFormatter, createDateFormatter } from '#/core/formatters'
import type { GiftDetail } from '#/modules/history'

import { exactMoney } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'
import type { GiftState } from '../../-components/gift-status'
import { GIFT_STATUS } from '../../-components/gift-status'

const day = createDateFormatter({
  day: 'numeric',
  month: 'short',
  weekday: 'short',
  year: 'numeric',
})
const time = createDateFormatter({ hour: '2-digit', hourCycle: 'h23', minute: '2-digit' })
const figure = createCurrencyFormatter({ decimal: 'always' })

const AGAIN: Partial<Record<GiftState, string>> = {
  missed: 'Try this gift again',
  went: 'Give the same again',
}

/** What a gift that didn't go through, or hasn't yet, says about itself. */
const NOTE: Record<GiftState, null | string> = {
  confirming: 'eGHL is still confirming this payment. It joins your totals once it is confirmed.',
  missed: 'This payment didn’t go through, so it isn’t in your totals.',
  refunded: 'eGHL took this payment and returned it, so it isn’t counted in your totals.',
  went: null,
}

/** The note, with eGHL's own words when a payment failed and eGHL gave a reason. */
function noteOf(gift: GiftDetail, state: GiftState) {
  const note = NOTE[state]
  return note !== null && gift.told !== null ? `${note} eGHL told us: ${gift.told}` : note
}

interface GiftSheetBodyProps {
  gift: GiftDetail
  onAgain: () => void
  onClose: () => void
  privacyMode: boolean
}

/** One gift: its status, amount, funds, how it was paid, its reference, and what to do next. */
export function GiftSheetBody(props: GiftSheetBodyProps) {
  const { gift, onAgain, onClose, privacyMode } = props
  const { state } = GIFT_STATUS[gift.status]
  const at = gift.status === 'success' ? (gift.paidAt ?? gift.createdAt) : gift.createdAt
  const note = noteOf(gift, state)
  const again = gift.fill === null ? undefined : AGAIN[state]

  return (
    <div className="detail">
      <div className="between">
        <Badge status={gift.status} />
        <CloseButton label="Close" onClick={onClose} />
      </div>
      <p className="text-amount">
        <small className="mr-1.5 text-figure font-normal tracking-normal text-fg-secondary">
          RM
        </small>
        {figure.format(gift.amount, privacyMode)}
      </p>
      <p className="text-fg-secondary">{`${day.format(at)} at ${time.format(at)}`}</p>
      {note !== null && <p className="text-small text-pretty text-fg-secondary">{note}</p>}
      <ul aria-label="Funds" className="well px-4 py-1">
        {gift.items.map((item) => (
          <li className="flex items-center gap-3 py-3" key={item.fundName}>
            <FundInk className="dot" fundName={item.fundName} />
            <span className="flex-1 text-fg-secondary">{item.fundName}</span>
            <span>{exactMoney(item.amount, privacyMode)}</span>
          </li>
        ))}
      </ul>
      <dl className="well kv px-4 py-1">
        {gift.paidWith !== null && (
          <div className="flex items-center justify-between gap-3 py-3">
            <dt className="text-fg-secondary">Paid with</dt>
            <dd className="font-medium">{gift.paidWith}</dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 py-1.5">
          <dt className="text-fg-secondary">Reference</dt>
          <dd className="flex min-w-0 items-center gap-1">
            <span
              className="mono font-mono text-mono break-all text-fg-label select-text"
              data-base-ui-swipe-ignore=""
            >
              {gift.id}
            </span>
            <CopyGiftId
              className="-my-1 -mr-3 w-11 justify-center text-fg-secondary"
              iconOnly
              id={gift.id}
            />
          </dd>
        </div>
      </dl>
      {again !== undefined && (
        <Button block data-act="again" data-id={gift.id} onClick={onAgain} variant="second">
          {again}
        </Button>
      )}
    </div>
  )
}
