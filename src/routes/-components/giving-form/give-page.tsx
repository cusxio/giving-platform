import { useLocation, useNavigate } from '@tanstack/react-router'
import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'

import { FundDot, FundTile } from '#/components/fund-mark'
import { CheckIcon, LockIcon, PlusIcon, RepeatIcon } from '#/components/icons'
import { PageHead } from '#/components/page'
import { Button } from '#/components/ui/button'
import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { now } from '#/core/date'
import { MASKED_AMOUNT } from '#/core/formatters'
import type { LastGift } from '#/modules/history'
import { useGiftAmounts } from '#/routes/-hooks/gift-amounts'
import type { Amounts } from '#/routes/-hooks/give-amounts'
import {
  centsOf,
  fillFrom,
  fundLabel,
  ringgit,
  ringgitExact,
  sameAmounts,
  toSearch,
  totalCents,
} from '#/routes/-hooks/give-amounts'
import { lastGiftDay } from '#/routes/-hooks/last-gift'

interface GivePageProps {
  /** Amounts are masked: the donor's Hide amounts setting. */
  hide: boolean
  /** The signed-in donor's last gift that can be given again, or `null`. */
  lastGift: LastGift | null
}

/** A fund's row, found again after the page redraws it. */
const rowOf = (fund: Fund) =>
  document.querySelector<HTMLElement>(`[data-act="fund"][data-id="${fund}"]`)

/**
 * Give: one column at every width. The donor sets an amount for one fund or several, then
 * reviews them as one payment.
 */
export function GivePage(props: GivePageProps) {
  const { hide, lastGift } = props
  const { amounts, dispatch } = useGiftAmounts()
  const navigate = useNavigate()
  const againRow = useRef<HTMLButtonElement>(null)
  const total = totalCents(amounts)

  useFillOnArrival(againRow)

  return (
    <div className="page col flex flex-col gap-3">
      <PageHead
        title={
          <>
            I would <span className="text-love">love</span> to give
          </>
        }
      >
        <p className="sub text-fg-secondary">
          Set an amount for one fund or several. They go as one payment.
        </p>
      </PageHead>

      {lastGift !== null && (
        <AgainRow
          hide={hide}
          lastGift={lastGift}
          onFill={(fill) => {
            dispatch({ amounts: fill, type: 'fill' })
          }}
          pressedBy={amounts}
          ref={againRow}
        />
      )}

      <div className="sec">
        <h2 className="lbl text-label text-fg-label uppercase">Funds</h2>
      </div>
      <div className="card rows">
        {funds.map((fund) => (
          <FundRow cents={amounts[fund]} fund={fund} key={fund} onOpen={() => {}} />
        ))}
      </div>

      <div className="totalbar">
        <div>
          <div className="text-small text-fg-secondary">
            Total
            {total > 0 && (
              <button
                className="linkish"
                data-act="clear"
                onClick={() => {
                  dispatch({ type: 'clear' })
                  ;(againRow.current ?? rowOf('offering'))?.focus({ preventScroll: true })
                }}
                type="button"
              >
                Clear
              </button>
            )}
          </div>
          <div className="t">{ringgitExact(total)}</div>
        </div>
        <Button
          data-act="review"
          disabled={total === 0}
          onClick={() => {
            void navigate({ search: toSearch(amounts), state: { fromGive: true }, to: '/' })
          }}
          variant="main"
        >
          Review
        </Button>
      </div>

      <p className="foot">
        <LockIcon size={14} />
        You pay on eGHL’s secure page.
      </p>
    </div>
  )
}

/**
 * "Give the same again" from another page (ARCH 9): router state names the amounts. Give fills
 * them once per history entry, leaves the review closed and puts focus on the again row.
 */
function useFillOnArrival(againRow: RefObject<HTMLButtonElement | null>) {
  const { fillOnce } = useGiftAmounts()
  const state = useLocation({ select: (location) => location.state })
  useEffect(() => {
    const fill = fillFrom(state.giveFill)
    if (fill !== null && fillOnce(state.key, fill)) {
      againRow.current?.focus({ preventScroll: true })
    }
  }, [againRow, fillOnce, state])
}

interface AgainRowProps {
  hide: boolean
  lastGift: LastGift
  onFill: (fill: Amounts) => void
  /** The gift being built: the row reads as pressed when it equals the last gift. */
  pressedBy: Amounts
  ref: RefObject<HTMLButtonElement | null>
}

/**
 * Give the same again: what the last gift was made of, largest fund first. A press fills the
 * amounts and stops there. Both titles and both icons are always drawn, so the row changes state
 * where it is and stays the one focused element.
 */
function AgainRow(props: AgainRowProps) {
  const { hide, lastGift, onFill, pressedBy, ref } = props
  const fill = centsOf(lastGift.give)
  const pressed = sameAmounts(pressedBy, fill)
  const parts = funds
    .filter((fund) => fill[fund] !== undefined)
    // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
    .sort((a, b) => (fill[b] ?? 0) - (fill[a] ?? 0))

  return (
    <button
      aria-pressed={pressed}
      className="card lr"
      data-act="same"
      onClick={() => {
        onFill(fill)
      }}
      ref={ref}
      type="button"
    >
      <span className="grow">
        <span className="lbl text-label text-fg-label uppercase">
          Your last gift · {lastGiftDay(lastGift.date, now())}
        </span>
        <b className="title swap text-title">
          <span aria-hidden={pressed || undefined} className="off">
            Give the same again
          </span>
          <span aria-hidden={!pressed || undefined} className="on">
            Filled in below
          </span>
        </b>
        <span className="bd">
          {parts.map((fund) => (
            <span key={fund}>
              <FundDot fund={fund} />
              {fundLabel(fund)}
              {hide ? '' : ` ${ringgit(fill[fund] ?? 0)}`}
            </span>
          ))}
        </span>
      </span>
      <span className="lr-amt">{hide ? MASKED_AMOUNT : ringgit(totalCents(fill))}</span>
      <span aria-hidden className="lr-ic swap">
        <span className="off">
          <RepeatIcon size={14} />
        </span>
        <span className="on">
          <CheckIcon size={14} />
        </span>
      </span>
    </button>
  )
}

function FundRow(props: { cents: number | undefined; fund: Fund; onOpen: () => void }) {
  const { cents, fund, onOpen } = props
  return (
    <button className="fund" data-act="fund" data-id={fund} onClick={onOpen} type="button">
      <FundTile fund={fund} />
      <b className="min-w-0 flex-1">{fundLabel(fund)}</b>
      {cents === undefined ? (
        <span className="add">
          Add <PlusIcon size={14} />
        </span>
      ) : (
        <span className="amt">{ringgit(cents)}</span>
      )}
    </button>
  )
}
