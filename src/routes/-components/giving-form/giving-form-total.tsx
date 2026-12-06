import { useStoreState } from '@ariakit/react'
import { CaretLeftIcon } from '@phosphor-icons/react/dist/ssr'
import { useMemo } from 'react'

import { Button, buttonVariants } from '#/components/ui/button'
import { FormSubmitButton } from '#/components/ui/form-submit-button'
import { funds } from '#/core/brand'
import { createCurrencyFormatter } from '#/core/formatters'

import type { GivingFormStore } from './use-giving-form'

interface GivingFormTotalProps {
  onGoBack: () => void
  store: GivingFormStore
}

export function GivingFormTotal(props: GivingFormTotalProps) {
  const { store, onGoBack } = props
  const values = useStoreState(store, 'values')
  const totalInCents = useMemo(
    () =>
      funds
        .map((f) => Math.round(Number.parseFloat(values[f]) * 100))
        .filter((v) => !Number.isNaN(v))
        .reduce((acc, val) => acc + val, 0),
    [values],
  )

  const formatter = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

  const submitting = useStoreState(store, 'submitting')

  return (
    <div className="sticky bottom-0 -mx-4 border-t border-hairline bg-page px-4 py-3">
      <div className="flex items-center justify-between gap-x-2">
        <Button className="gap-x-1 text-sm text-fg-label hover:underline" onClick={onGoBack}>
          <CaretLeftIcon />
          <span>Back</span>
        </Button>

        <FormSubmitButton className={buttonVariants.main} submitting={submitting}>
          Give {formatter.format(totalInCents / 100)}
        </FormSubmitButton>
      </div>
    </div>
  )
}
