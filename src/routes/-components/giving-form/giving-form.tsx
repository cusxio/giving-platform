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
  initialView: GivingFormView
  /** What the amounts view shows above the funds. */
  intro: ReactNode
  onBack: () => void
  onContinue: (funds: Record<Fund, string>) => void
  user?: Pick<User, 'email' | 'firstName' | 'lastName'>
}

const hasProblem = (value: string | undefined) =>
  value !== undefined && value !== '' && fundAmountProblem(Number(value)) !== null

export function GivingForm(props: GivingFormProps) {
  const { user, gift, initialView, intro, onContinue, onBack } = props
  const authenticated = user !== undefined

  const { data: savedPaymentMethods } = useSuspenseQueryDeferred(
    savedPaymentMethodsQuery(authenticated),
  )
  const { store, view, submitPayment } = useGivingForm(user, savedPaymentMethods[0]?.token, {
    initialFunds: gift,
    initialView,
  })
  const values = useStoreState(store, 'values')
  // A link with an amount out of range opens on that fund, so the donor sees why.
  const [openFund, setOpenFund] = useState<Fund | null>(
    () => funds.find((fund) => hasProblem(gift[fund])) ?? null,
  )

  useFormSubmit(store, async () => {
    if (view === 'amounts') {
      onContinue(extractFundAmounts(store))
      return
    }

    await submitPayment()
  })

  if (view === 'redirecting') {
    return (
      <div className="flex flex-col items-center gap-y-4">
        <Spinner className="h-10 w-10 text-fg-secondary" />
        <h1 className="text-title">Redirecting to secure payment...</h1>
      </div>
    )
  }

  const totalInCents = funds
    .map((fund) => Math.round(Number(values[fund]) * 100))
    .filter((cents) => Number.isFinite(cents))
    .reduce((sum, cents) => sum + cents, 0)

  return (
    <Form
      className="@container/form flex flex-col gap-y-4"
      resetOnSubmit={false}
      store={store}
      validateOnBlur={false}
      validateOnChange={false}
    >
      {intro}
      <div className="overflow-hidden rounded-card border border-hairline bg-surface">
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
      </div>
      <p className="flex items-center justify-center gap-1.5 pt-2 pb-28 text-[13px] text-fg-label">
        <LockIcon size={14} />
        Payment finishes on eGHL’s secure page.
      </p>
      {view === 'amounts' ? (
        <GivingFormTotalBar
          signedIn={authenticated}
          totalInCents={totalInCents}
          valid={!funds.some((fund) => hasProblem(values[fund]))}
        />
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
          <GivingFormReview
            authenticated={authenticated}
            savedPaymentMethods={savedPaymentMethods}
            store={store}
          />
        </Dialog>
      )}
    </Form>
  )
}
