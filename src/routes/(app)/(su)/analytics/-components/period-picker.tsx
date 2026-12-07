import { useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'

import { CalendarIcon, ChevronDownIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import type { Range } from '#/modules/analytics'
import { MIN_PERIOD_DAYS } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { dayText, rangeText } from './format'
import type { Preset } from './period-readouts'
import { presetsOf, rangeProblem } from './period-readouts'

const chip = cx(
  'flex h-11 press items-center rounded-full border px-4 text-[14px] font-medium whitespace-nowrap',
  'transition-colors duration-160',
)

const dateInput = cx(
  'h-11 rounded-[12px] border bg-well px-3 text-[15px] text-fg [color-scheme:dark]',
  'focus:outline-none focus-visible:border-link',
)

interface PeriodPickerProps {
  period: Range
  today: string
}

/** Four presets and a typed range. A range under 7 days is refused before it is asked for. */
export function PeriodPicker(props: PeriodPickerProps) {
  const { period, today } = props
  const navigate = useNavigate()
  const formId = useId()
  const messageId = useId()
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(period.start)
  const [to, setTo] = useState(period.end)
  const [problem, setProblem] = useState<string | null>(null)

  const show = (search: Preset['search']) => {
    setOpen(false)
    setProblem(null)
    navigate({ search: { end: search.end, start: search.start }, to: '/analytics/period' }).catch(
      () => null,
    )
  }

  const refused = open && problem !== null

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <fieldset className="flex min-w-0 flex-wrap gap-2">
          <legend className="sr-only">Period</legend>
          {presetsOf(today).map((preset) => {
            const on = preset.range.start === period.start && preset.range.end === period.end
            return (
              <button
                aria-pressed={on}
                className={cx(
                  chip,
                  on
                    ? 'border-hairline-strong bg-raised text-fg'
                    : 'border-hairline text-fg-secondary hover:text-fg',
                )}
                key={preset.label}
                onClick={() => {
                  if (!on) {
                    show(preset.search)
                  }
                }}
                type="button"
              >
                {preset.label}
              </button>
            )
          })}
        </fieldset>
        <button
          aria-controls={formId}
          aria-expanded={open}
          aria-label={`Choose dates. Now ${rangeText(period)}`}
          className={cx(
            chip,
            'gap-2 bg-well pr-3.5 text-fg',
            refused ? 'border-missed' : 'border-hairline-strong',
          )}
          onClick={() => {
            setOpen(!open)
            setFrom(period.start)
            setTo(period.end)
            setProblem(null)
          }}
          type="button"
        >
          <CalendarIcon className="text-fg-secondary" size={16} />
          <span>{rangeText(period, ' – ')}</span>
          <ChevronDownIcon
            className={cx(
              'text-fg-label transition-transform duration-220 ease-(--ease-calm)',
              open && 'rotate-180',
            )}
            size={16}
          />
        </button>
      </div>

      {open && (
        <form
          aria-label="Choose dates"
          className="flex animate-rise flex-col gap-3 rounded-card border border-hairline bg-surface px-5 py-4"
          id={formId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            const found = rangeProblem(from, to)
            setProblem(found)
            if (found === null) {
              show({ end: to, start: from })
            }
          }}
        >
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-small text-fg-secondary">
              From
              <input
                aria-describedby={messageId}
                aria-invalid={refused}
                className={cx(dateInput, refused ? 'border-missed' : 'border-hairline-strong')}
                max={today}
                onChange={(event) => {
                  setFrom(event.target.value)
                  setProblem(null)
                }}
                type="date"
                value={from}
              />
            </label>
            <label className="flex flex-col gap-1 text-small text-fg-secondary">
              To
              <input
                aria-describedby={messageId}
                aria-invalid={refused}
                className={cx(dateInput, refused ? 'border-missed' : 'border-hairline-strong')}
                max={today}
                onChange={(event) => {
                  setTo(event.target.value)
                  setProblem(null)
                }}
                type="date"
                value={to}
              />
            </label>
            <button className={cx(buttonVariants.main, 'h-12 px-5 text-[15px]')} type="submit">
              Show this period
            </button>
            <button
              className={buttonVariants.text}
              onClick={() => {
                setOpen(false)
                setProblem(null)
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
          {refused ? (
            <p className="text-small text-pretty text-missed" id={messageId} role="alert">
              {problem}
            </p>
          ) : (
            <output className="text-small text-pretty text-fg-secondary" id={messageId}>
              {`The shortest period is ${MIN_PERIOD_DAYS.toString()} days. Up to ${dayText(today)}.`}
            </output>
          )}
        </form>
      )}
    </div>
  )
}
