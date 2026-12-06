import { useId } from 'react'

import { FundTile } from '#/components/fund-mark'
import { ChevronDownIcon } from '#/components/icons'
import type { Fund } from '#/core/brand/funds'
import { createCurrencyFormatter } from '#/core/formatters'
import { fundAmountProblem, MAX_FUND_AMOUNT, MIN_FUND_AMOUNT } from '#/modules/payments'
import { cleanAmount } from '#/routes/-hooks/last-gift'
import { cx } from '#/styles/cx'

import { GivingFormFundQuickFill } from './giving-form-fund-quick-fill'

const ringgit = createCurrencyFormatter({ showSymbol: true })
const ringgitAndSen = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

const range = `${ringgit.format(MIN_FUND_AMOUNT)} to ${ringgit.format(MAX_FUND_AMOUNT)} for each fund.`

const problemText = {
  'above-largest': (name: string) =>
    `The largest gift to ${name} is ${ringgit.format(MAX_FUND_AMOUNT)}.`,
  'below-smallest': (name: string) =>
    `The smallest gift to ${name} is ${ringgit.format(MIN_FUND_AMOUNT)}.`,
}

interface GivingFormFundProps {
  fund: Fund
  onChange: (value: string) => void
  onToggle: () => void
  open: boolean
  value: string
}

/** One fund's row. Its amount and any range problem show on the row even while it is closed. */
export function GivingFormFund(props: GivingFormFundProps) {
  const { fund, onChange, onToggle, open, value } = props
  const id = useId()
  const name = fund.charAt(0).toUpperCase() + fund.slice(1)
  const amount = Number(value)
  const problem = value === '' ? null : fundAmountProblem(amount)
  const given = value !== '' && amount > 0

  return (
    <div className="border-hairline not-last:border-b">
      <h2>
        <button
          aria-controls={`${id}-panel`}
          aria-expanded={open}
          className="flex h-16 w-full items-center gap-3 px-4 text-left lg:h-17 lg:gap-3.5 lg:px-5"
          onClick={onToggle}
          type="button"
        >
          <FundTile fund={fund} />
          <span className="flex-1 text-[16px] font-medium">
            {name}
            <span className="sr-only">, </span>
          </span>
          <span
            className={cx(
              'tabular-nums',
              given ? 'text-[16px] font-medium' : 'text-[13px] text-fg-label',
              problem && 'text-missed',
            )}
          >
            {given ? (Number.isInteger(amount) ? ringgit : ringgitAndSen).format(amount) : 'Add'}
          </span>
          <ChevronDownIcon
            className={cx(
              'text-fg-label transition-transform duration-220 ease-calm',
              open && 'rotate-180',
            )}
            size={16}
          />
        </button>
      </h2>
      {open && (
        <div
          className="flex animate-fade-in flex-col gap-3 px-4 pb-4 lg:px-5 lg:pb-5"
          id={`${id}-panel`}
        >
          <GivingFormFundQuickFill fund={fund} onSelect={onChange} value={value} />
          <label
            className={cx(
              'flex h-13 items-center gap-3 rounded-input border bg-well px-4',
              problem ? 'border-missed' : 'border-hairline focus-within:border-hairline-strong',
            )}
          >
            <span className="min-w-22 text-[13px] text-fg-label">Other amount</span>
            <span className="text-fg-label">RM</span>
            <input
              aria-describedby={`${id}-hint`}
              aria-invalid={problem !== null}
              aria-label={`Other amount for ${name}`}
              autoComplete="off"
              className="w-full min-w-0 bg-transparent text-[17px] font-medium tabular-nums outline-none placeholder:text-fg-label"
              inputMode="decimal"
              onChange={(event) => {
                onChange(cleanAmount(event.target.value))
              }}
              placeholder="0"
              value={value}
            />
          </label>
          <div className="flex flex-col gap-0.5 text-[13px]">
            {problem && (
              <p className="text-missed" role="alert">
                {problemText[problem](name)}
              </p>
            )}
            <p className="text-fg-label" id={`${id}-hint`}>
              {range}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
