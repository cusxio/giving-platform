import { Field } from '@base-ui/react/field'
import { Popover } from '@base-ui/react/popover'
import { useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'

import { CalendarIcon, ChevronDownIcon } from '#/components/icons'
import type { Range } from '#/modules/analytics'
import { MIN_PERIOD_DAYS } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { dayText, rangeText } from './format'
import type { Preset } from './period-readouts'
import { presetsOf, rangeProblem } from './period-readouts'

const chip =
  'flex h-11 press tint items-center rounded-full px-4 text-small font-medium whitespace-nowrap'

interface PeriodPickerProps {
  period: Range
  today: string
}

/** Four presets and a typed range. A range under 7 days is refused before it is asked for. */
export function PeriodPicker(props: PeriodPickerProps) {
  const { period, today } = props
  const navigate = useNavigate()
  const messageId = useId()
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(period.start)
  const [to, setTo] = useState(period.end)
  const [problem, setProblem] = useState<string | null>(null)

  const show = (search: Preset['search']) => {
    setOpen(false)
    navigate({ search: { end: search.end, start: search.start }, to: '/analytics/period' }).catch(
      () => null,
    )
  }

  const refused = problem !== null

  return (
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
                  ? 'bg-raised text-fg edge-strong'
                  : 'text-fg-secondary shadow-edge hover:text-fg',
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
      <Popover.Root
        onOpenChange={(next) => {
          setOpen(next)
          if (next) {
            setFrom(period.start)
            setTo(period.end)
            setProblem(null)
          }
        }}
        open={open}
      >
        <Popover.Trigger
          aria-label={`Choose dates. Now ${rangeText(period)}`}
          className={cx(chip, 'group gap-2 bg-well pr-4 text-fg edge-strong')}
        >
          <CalendarIcon className="text-fg-secondary" size={16} />
          <span>{rangeText(period, ' – ')}</span>
          <ChevronDownIcon
            className="text-fg-label transition-transform duration-220 ease-out group-data-popup-open:rotate-180"
            size={16}
          />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner align="start" collisionPadding={16} sideOffset={8}>
            <Popover.Popup
              aria-label="Choose dates"
              className="range-pop rounded-card bg-sheet p-5 shadow-float outline-none"
            >
              <form
                className="flex flex-col gap-4"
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
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'From', set: setFrom, value: from },
                    { label: 'To', set: setTo, value: to },
                  ].map((field) => (
                    <Field.Root
                      className="flex min-w-0 flex-col gap-1.5"
                      invalid={refused}
                      key={field.label}
                    >
                      <Field.Label className="text-small text-fg-secondary">
                        {field.label}
                      </Field.Label>
                      <span className="field px-3">
                        <Field.Control
                          aria-describedby={messageId}
                          className="[color-scheme:dark]"
                          max={today}
                          onChange={(event) => {
                            field.set(event.target.value)
                            setProblem(null)
                          }}
                          type="date"
                          value={field.value}
                        />
                      </span>
                    </Field.Root>
                  ))}
                </div>
                {refused ? (
                  <p className="text-small text-pretty text-error" id={messageId} role="alert">
                    {problem}
                  </p>
                ) : (
                  <output className="text-small text-pretty text-fg-secondary" id={messageId}>
                    {`The shortest period is ${MIN_PERIOD_DAYS.toString()} days. Up to ${dayText(today)}.`}
                  </output>
                )}
                <div className="flex items-center gap-2">
                  <button className="btn main grow" type="submit">
                    Show this period
                  </button>
                  <Popover.Close className="btn text">Cancel</Popover.Close>
                </div>
              </form>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}
