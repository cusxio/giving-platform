import type { RefObject } from 'react'
import { useId, useLayoutEffect, useRef, useState } from 'react'

import { FundTile } from '#/components/fund-mark'
import { Button } from '#/components/ui/button'
import { Sheet } from '#/components/ui/sheet'
import type { Fund } from '#/core/brand/funds'
import { centsToRinggit } from '#/core/money'
import { draftCents, fundLabel } from '#/routes/-hooks/give-amounts'
import { cleanAmount } from '#/routes/-hooks/last-gift'
import { cx } from '#/styles/cx'

/** Four amounts a fund is often given, in ringgit. */
const QUICK: Record<Fund, readonly number[]> = {
  future: [50, 100, 500, 1000],
  mission: [10, 50, 100, 200],
  offering: [10, 20, 50, 100],
  tithe: [100, 200, 500, 800],
}

/** The fund in the sheet, and what its field starts from. */
interface AmountEditing {
  /** The fund's amount now, in cents. */
  cents: number | undefined
  /** What the field starts with instead of the amount, such as a link's amount out of range. */
  draft?: string | undefined
  /** Each opening, so the field starts again from the fund's amount. */
  entry: number
  fund: Fund
  onDone: (cents: number) => void
  onRemove: () => void
}

export interface AmountSheetProps {
  /** Null until a fund is opened. It stays while the sheet slides away. */
  editing: AmountEditing | null
  onOpenChange: (open: boolean) => void
  onOpenChangeComplete: (open: boolean) => void
  open: boolean
  /** The fund's row, where focus goes back on every way out. */
  returnTo: RefObject<HTMLElement | null>
}

/**
 * One fund's amount: typed, or picked from four, between RM 1 and RM 5,000,000. Give keeps it
 * mounted, because a sheet slides up only when `open` turns true after it mounted.
 */
export function AmountSheet(props: AmountSheetProps) {
  const { editing, onOpenChange, onOpenChangeComplete, open, returnTo } = props
  const input = useRef<HTMLInputElement>(null)
  return (
    <Sheet
      finalFocus={returnTo}
      initialFocus={input}
      label={editing === null ? 'Amount' : `${fundLabel(editing.fund)} amount`}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      open={open}
    >
      {editing !== null && (
        <>
          <Sheet.Header>
            <span className="flex items-center gap-3">
              <FundTile fund={editing.fund} />
              {fundLabel(editing.fund)}
            </span>
          </Sheet.Header>
          <AmountEntry {...editing} input={input} key={editing.entry} />
        </>
      )}
    </Sheet>
  )
}

function AmountEntry(props: AmountEditing & { input: RefObject<HTMLInputElement | null> }) {
  const { cents, draft, fund, input, onDone, onRemove } = props
  const [typed, setTyped] = useState(
    () => draft ?? (cents === undefined ? '' : String(centsToRinggit(cents))),
  )
  // Decided once per opening: Done sets the amount before the sheet leaves, and a Remove button
  // appearing then would grow the closing sheet.
  // oxlint-disable-next-line react/hook-use-state -- Read once per opening and never set.
  const [removable] = useState(cents !== undefined)
  const hint = useId()
  const ok = draftCents(typed)
  const bad = typed !== '' && ok === null

  // The caret starts after what is there.
  useLayoutEffect(() => {
    const el = input.current
    el?.setSelectionRange(el.value.length, el.value.length)
  }, [input])

  const done = () => {
    if (ok !== null) {
      onDone(ok)
    }
  }

  return (
    <>
      {/* The mirror shares the field's grid cell and sets its width, so the amount stays centred. */}
      <label
        className="entry"
        data-base-ui-swipe-ignore=""
        data-long={typed.length > 7 || undefined}
      >
        <span className="rm">RM</span>
        <input
          aria-describedby={hint}
          aria-invalid={bad || undefined}
          aria-label="Amount in ringgit"
          autoComplete="off"
          data-base-ui-swipe-ignore=""
          enterKeyHint="done"
          id="amt"
          inputMode="decimal"
          onChange={(event) => {
            setTyped(cleanAmount(event.target.value))
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              done()
            }
          }}
          placeholder="0"
          ref={input}
          size={1}
          value={typed}
        />
        <span aria-hidden className="mirror">
          {typed || '0'}
        </span>
      </label>
      <div className="quick">
        {QUICK[fund].map((ringgit) => (
          <button
            aria-pressed={ok === ringgit * 100}
            data-act="quick"
            data-v={ringgit}
            key={ringgit}
            onClick={() => {
              setTyped(String(ringgit))
            }}
            type="button"
          >
            {ringgit.toLocaleString('en-MY')}
          </button>
        ))}
      </div>
      <p className={cx('hint', bad && 'bad')} id={hint}>
        RM 1 to RM 5,000,000 for each fund.
      </p>
      <Button
        block
        data-act="amt-done"
        disabled={ok === null}
        id="amt-done"
        onClick={done}
        variant="main"
      >
        Done
      </Button>
      {removable && (
        <Button block data-act="amt-remove" onClick={onRemove} variant="text">
          Remove from this gift
        </Button>
      )}
    </>
  )
}
