import {
  Dialog,
  DialogDismiss,
  DialogHeading,
  Form,
  useFormSubmit,
  useStoreState,
} from '@ariakit/react'
import type { ReactNode } from 'react'
import { useState } from 'react'

import { CloseIcon, LockIcon } from '#/components/icons'
import { Spinner } from '#/components/ui/spinner'
import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { useMediaQuery } from '#/hooks/use-media-query'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import type { User } from '#/modules/account'
import { fundAmountProblem, savedPaymentMethodsQuery } from '#/modules/payments'
import type { LinkedGift } from '#/routes/-hooks/fund-search'
import { cx } from '#/styles/cx'

import { GivingFormFund } from './giving-form-fund'
import { GivingFormReview } from './giving-form-review'
import { GivingFormTotalBar } from './giving-form-total-bar'
import type { GivingFormView } from './use-giving-form'
import { extractFundAmounts, useGivingForm } from './use-giving-form'

interface GivingFormProps {
  gift: LinkedGift
  /** The page's heading and lead. */
  hero: ReactNode
  initialView: GivingFormView
  /** The signed-in donor's last gift. A phone shows it above the funds, a wide screen beside them. */
  lastGift?: ReactNode
  onBack: () => void
  onContinue: (funds: Record<Fund, string>) => void
  user?: Pick<User, 'email' | 'firstName' | 'lastName'>
}

const hasProblem = (value: string | undefined) =>
  value !== undefined && value !== '' && fundAmountProblem(Number(value)) !== null

/**
 * On a phone the donor picks amounts, then reviews them in a sheet the URL opens. On a wide screen
 * the review sits beside the funds and gives straight away.
 */
export function GivingForm(props: GivingFormProps) {
  const { user, gift, hero, initialView, lastGift, onContinue, onBack } = props
  const authenticated = user !== undefined

  const { data: savedPaymentMethods } = useSuspenseQueryDeferred(
    savedPaymentMethodsQuery(authenticated),
  )
  const { store, view, submitPayment } = useGivingForm(user, savedPaymentMethods[0]?.token, {
    initialFunds: gift,
    initialView,
  })
  const values = useStoreState(store, 'values')
  const wide = useMediaQuery('(min-width: 56.25rem)')
  // A link with an amount out of range opens on that fund, so the donor sees why.
  const [openFund, setOpenFund] = useState<Fund | null>(
    () => funds.find((fund) => hasProblem(gift[fund])) ?? null,
  )

  const totalInCents = funds
    .map((fund) => Math.round(Number(values[fund]) * 100))
    .filter((cents) => Number.isFinite(cents))
    .reduce((sum, cents) => sum + cents, 0)
  const valid = !funds.some((fund) => hasProblem(values[fund]))
  const ready = valid && totalInCents > 0

  useFormSubmit(store, async () => {
    // Enter in an amount field submits too, so the disabled buttons are not the only guard.
    if (!ready) {
      return
    }
    if (view === 'amounts' && !wide) {
      onContinue(extractFundAmounts(store))
      return
    }
    await submitPayment()
  })

  if (view === 'redirecting') {
    return (
      <div className="flex flex-col items-center gap-y-4 pt-24">
        <Spinner className="h-10 w-10 text-fg-secondary" />
        <h1 className="text-title">Redirecting to secure payment...</h1>
      </div>
    )
  }

  const review = (
    <GivingFormReview
      authenticated={authenticated}
      panel={wide}
      ready={ready}
      savedPaymentMethods={savedPaymentMethods}
      store={store}
    />
  )

  return (
    <Form
      className="flex flex-col gap-4"
      resetOnSubmit={false}
      store={store}
      validateOnBlur={false}
      validateOnChange={false}
    >
      {hero}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:flex-[999_1_30rem]">
          {!wide && lastGift}
          <section
            aria-label="Funds"
            className="overflow-hidden rounded-card border border-hairline bg-surface"
          >
            {funds.map((fund) => (
              <GivingFormFund
                fund={fund}
                key={fund}
                onChange={(value) => {
                  store.setValue(fund, value)
                }}
                onToggle={() => {
                  setOpenFund((open) => (open === fund ? null : fund))
                }}
                open={openFund === fund}
                value={values[fund]}
              />
            ))}
          </section>
          {!wide && (
            <p className="flex items-center justify-center gap-1.5 pt-2 pb-28 text-[13px] text-fg-label">
              <LockIcon size={14} />
              Payment finishes on eGHL’s secure page.
            </p>
          )}
        </div>
        {wide && (
          <aside
            aria-labelledby="this-gift"
            className="sticky top-6 flex min-w-0 flex-[1_1_23.75rem] animate-rise flex-col gap-4 rounded-card border border-hairline bg-surface p-5"
          >
            {lastGift}
            {review}
          </aside>
        )}
      </div>
      {!wide &&
        (view === 'amounts' ? (
          <GivingFormTotalBar signedIn={authenticated} totalInCents={totalInCents} valid={valid} />
        ) : (
          <Dialog
            backdrop={<div className="animate-fade-in bg-black/55" />}
            className={cx(
              'fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[92dvh] max-w-118 animate-sheet-up flex-col',
              'rounded-t-sheet border-t border-hairline-strong bg-surface shadow-[0_-16px_48px_rgb(0_0_0/0.5)]',
            )}
            onClose={onBack}
            open
            portal={false}
          >
            <div className="flex justify-center pt-2 pb-1">
              <span className="h-1 w-9 rounded-full bg-grabber" />
            </div>
            <div className="flex items-center justify-between pt-1 pr-2 pb-3 pl-5">
              <DialogHeading className="text-title">Review your gift</DialogHeading>
              <DialogDismiss className="flex size-11 items-center justify-center rounded-full text-fg-secondary hover:text-fg">
                <CloseIcon />
              </DialogDismiss>
            </div>
            {review}
          </Dialog>
        ))}
    </Form>
  )
}
