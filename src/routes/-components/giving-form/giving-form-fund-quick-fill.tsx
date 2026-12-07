import type { Fund } from '#/core/brand/funds'
import { createCurrencyFormatter } from '#/core/formatters'
import { cx } from '#/styles/cx'

const quickAmounts: Record<Fund, number[]> = {
  future: [10, 50, 100, 200, 500, 1000],
  mission: [5, 10, 20, 50, 100, 500],
  offering: [5, 10, 20, 30, 50, 100],
  tithe: [50, 100, 200, 500, 1000, 2000],
}

const ringgit = createCurrencyFormatter({ showSymbol: true })

interface GivingFormFundQuickFillProps {
  fund: Fund
  onSelect: (value: string) => void
  value: string
}

export function GivingFormFundQuickFill(props: GivingFormFundQuickFillProps) {
  const { fund, onSelect, value } = props
  return (
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
      {quickAmounts[fund].map((amount) => {
        const pressed = value !== '' && Number(value) === amount
        return (
          <button
            aria-pressed={pressed}
            className={cx(
              'h-11 press rounded-full text-[15px] font-medium tabular-nums transition-colors duration-220',
              pressed ? 'bg-fg text-page' : 'bg-well text-fg-chip hover:bg-raised',
            )}
            key={amount}
            onClick={() => {
              onSelect(String(amount))
            }}
            type="button"
          >
            {ringgit.format(amount)}
          </button>
        )
      })}
    </div>
  )
}
