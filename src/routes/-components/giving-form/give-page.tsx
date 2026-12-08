import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import type { RefObject } from 'react'
import { useEffect, useRef, useState } from 'react'

import { FundDot, FundTile } from '#/components/fund-mark'
import { CheckIcon, LockIcon, PlusIcon, RepeatIcon } from '#/components/icons'
import { PageHead } from '#/components/page'
import { Button } from '#/components/ui/button'
import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { now } from '#/core/date'
import { MASKED_AMOUNT } from '#/core/formatters'
import type { LastGift } from '#/modules/history'
import { fundAmountProblem } from '#/modules/payments'
import type { GiveSearch, LinkedGift } from '#/routes/-hooks/fund-search'
import { linkedGift, opensOnDetails } from '#/routes/-hooks/fund-search'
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

import { AmountSheet } from './amount-sheet'
import { ReviewSheet } from './review-sheet'

interface GivePageProps {
  /** Amounts are masked: the donor's Hide amounts setting. */
  hide: boolean
  /** The signed-in donor's last gift that can be given again, or `null`. */
  lastGift: LastGift | null
  search: GiveSearch
}

/** One opening of the amount sheet. */
interface Editing {
  /** What the field starts with instead of the fund's amount. */
  draft?: string
  entry: number
  fund: Fund
  /** Opened by the URL, which closing it clears. */
  fromLink: boolean
}

const inRange = (typed: string) => fundAmountProblem(Number(typed)) === null

/** A link's amounts that can go through, in cents. */
function goodPart(gift: LinkedGift) {
  const good: LinkedGift = {}
  for (const fund of funds) {
    const typed = gift[fund]
    if (typed !== undefined && inRange(typed)) {
      good[fund] = typed
    }
  }
  return centsOf(good)
}

/**
 * The amount sheet a link opens: one fund's (`?sheet=amount&fund=tithe`), or a giving link's
 * first amount out of range, shown with the hint in red so the donor sees why.
 */
function editingFromLink(search: GiveSearch): Editing | null {
  if (search.sheet === 'amount' && search.fund !== undefined) {
    return { entry: 0, fromLink: true, fund: search.fund }
  }
  const gift = linkedGift(search)
  const fund = funds.find((each) => gift[each] !== undefined && !inRange(gift[each]))
  return fund === undefined ? null : { draft: gift[fund], entry: 0, fromLink: true, fund }
}

/** A fund's row, found again after the page redraws it. */
const rowOf = (fund: Fund) =>
  document.querySelector<HTMLElement>(`[data-act="fund"][data-id="${fund}"]`)

/**
 * Give: one column at every width. The donor sets an amount for one fund or several, then
 * reviews them as one payment.
 */
export function GivePage(props: GivePageProps) {
  const { hide, lastGift, search } = props
  const { amounts: built, dispatch } = useGiftAmounts()
  const navigate = useNavigate()
  const againRow = useRef<HTMLButtonElement>(null)
  const [editing, setEditing] = useState(() => editingFromLink(search))
  const [amountOpen, setAmountOpen] = useState(editing !== null)
  const returnTo = useRef<HTMLElement>(null)

  // A giving link names the gift. While it is in the URL the page shows it; its amounts that can
  // go through fill the gift being built, which the page shows once the link is gone.
  const gift = linkedGift(search)
  const linked = Object.keys(gift).length > 0
  const amounts = linked ? goodPart(gift) : built
  const total = totalCents(amounts)
  const giftKey = JSON.stringify(gift)
  useEffect(() => {
    const named = JSON.parse(giftKey) as LinkedGift
    if (Object.keys(named).length === 0) {
      return
    }
    dispatch({ amounts: goodPart(named), type: 'fill' })
    if (!Object.values(named).every((typed) => inRange(typed))) {
      // The amount sheet holds the amount out of range; the link has done its work.
      void navigate({ replace: true, search: {}, to: '/' })
    }
  }, [dispatch, giftKey, navigate])

  useFillOnArrival(againRow)

  // The review follows the URL: a gift that can go through opens it, and it closes when the gift
  // leaves the URL. It keeps what it showed while it slides away.
  const router = useRouter()
  const fromGive = useLocation({ select: (location) => location.state.fromGive === true })
  const reviewButton = useRef<HTMLButtonElement>(null)
  const reviewing = opensOnDetails(gift) ? giftKey : null
  const [review, setReview] = useState(() =>
    reviewing === null ? null : { amounts, key: reviewing, open: true },
  )
  if (reviewing !== null && review?.key !== reviewing) {
    setReview({ amounts, key: reviewing, open: true })
  }
  if (reviewing === null && review?.open === true) {
    setReview({ ...review, open: false })
  }
  const closeReview = () => {
    setReview((last) => last && { ...last, open: false })
  }

  const openAmount = (fund: Fund) => {
    setEditing((last) => ({ entry: (last?.entry ?? 0) + 1, fromLink: false, fund }))
    setAmountOpen(true)
  }
  const closeAmount = (fund: Fund) => {
    returnTo.current = rowOf(fund)
    setAmountOpen(false)
  }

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
          <FundRow
            cents={amounts[fund]}
            fund={fund}
            key={fund}
            onOpen={() => {
              openAmount(fund)
            }}
          />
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
          ref={reviewButton}
          variant="main"
        >
          Review
        </Button>
      </div>

      <p className="foot">
        <LockIcon size={14} />
        You pay on eGHL’s secure page.
      </p>

      {/* Both sheets stay mounted: a sheet slides up only when `open` turns true after it mounted. */}
      <AmountSheet
        editing={
          editing && {
            cents: built[editing.fund],
            draft: editing.draft,
            entry: editing.entry,
            fund: editing.fund,
            onDone: (cents) => {
              dispatch({ cents, fund: editing.fund, type: 'set' })
              closeAmount(editing.fund)
            },
            onRemove: () => {
              dispatch({ fund: editing.fund, type: 'remove' })
              closeAmount(editing.fund)
            },
          }
        }
        onOpenChange={(open) => {
          if (!open && editing !== null) {
            closeAmount(editing.fund)
          }
        }}
        onOpenChangeComplete={(open) => {
          if (open || editing === null) {
            return
          }
          setEditing(null)
          if (editing.fromLink && search.sheet === 'amount') {
            void navigate({ replace: true, search: {}, to: '/' })
          }
        }}
        open={amountOpen}
        returnTo={returnTo}
      />

      <ReviewSheet
        amounts={review?.amounts ?? {}}
        finalFocus={reviewButton}
        onOpenChange={(open) => {
          if (!open) {
            closeReview()
          }
        }}
        onOpenChangeComplete={(open) => {
          if (open) {
            return
          }
          setReview(null)
          // Closed by the donor, so the URL still names the gift. Give's own entry is behind it.
          if (reviewing !== null) {
            if (fromGive) {
              router.history.back()
            } else {
              void navigate({ replace: true, search: {}, to: '/' })
            }
          }
        }}
        open={review?.open ?? false}
      />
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
