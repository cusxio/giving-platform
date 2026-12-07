import { FormSubmit } from '@ariakit/react'

import { AppDock } from '#/components/app-dock'
import { buttonVariants } from '#/components/ui/button'
import { createCurrencyFormatter } from '#/core/formatters'
import { cx } from '#/styles/cx'

const ringgit = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

interface GivingFormTotalBarProps {
  /** A signed-in donor sees the dock until they pick an amount. */
  signedIn: boolean
  totalInCents: number
  valid: boolean
}

/** The amounts view's foot: the running total and the way on to the review. */
export function GivingFormTotalBar(props: GivingFormTotalBarProps) {
  const { signedIn, totalInCents, valid } = props

  if (signedIn && totalInCents === 0) {
    return <AppDock />
  }

  const ready = valid && totalInCents > 0
  return (
    <div
      className={cx(
        'fixed inset-x-3 bottom-3 z-20 mx-auto flex max-w-118 animate-rise items-center justify-between gap-3',
        'rounded-[22px] border border-hairline-strong bg-floating py-3 pr-3 pl-5 shadow-float backdrop-blur-lg',
      )}
    >
      <div className="flex flex-col">
        <span className="text-label text-fg-label uppercase">
          {totalInCents > 0 ? 'Total' : 'Nothing yet'}
        </span>
        {totalInCents > 0 ? (
          <output
            aria-live="polite"
            className="animate-swap text-[20px] font-medium tabular-nums"
            key={totalInCents}
          >
            {ringgit.format(totalInCents / 100)}
          </output>
        ) : (
          <span className="text-[17px] text-fg-secondary">Pick an amount</span>
        )}
      </div>
      <FormSubmit className={buttonVariants.main} disabled={!ready}>
        Review
      </FormSubmit>
    </div>
  )
}
