import { Form, useFormSubmit, useStoreState } from '@ariakit/react'
import type { ReactNode } from 'react'
import { useCallback, useState } from 'react'

import { LockIcon } from '#/components/icons'
import { Spinner } from '#/components/ui/spinner'
import { funds } from '#/core/brand'
import type { Fund } from '#/core/brand/funds'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import type { User } from '#/modules/account'
import { fundAmountProblem, savedPaymentMethodsQuery } from '#/modules/payments'
import type { LinkedGift } from '#/routes/-hooks/fund-search'

import { GivingFormDetails } from './giving-form-details'
import { GivingFormFund } from './giving-form-fund'
import { GivingFormTotal } from './giving-form-total'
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

  const handleGoBack = useCallback(() => {
    if (view === 'details') {
      onBack()
    }
  }, [view, onBack])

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
      {view === 'amounts' && (
        <>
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
          <GivingFormTotalBar
            signedIn={authenticated}
            totalInCents={totalInCents}
            valid={!funds.some((fund) => hasProblem(values[fund]))}
          />
        </>
      )}

      {view === 'details' && (
        <>
          <GivingFormDetails
            authenticated={authenticated}
            savedPaymentMethods={savedPaymentMethods}
            store={store}
          />
          <GivingFormTotal onGoBack={handleGoBack} store={store} />
        </>
      )}
    </Form>
  )
}
