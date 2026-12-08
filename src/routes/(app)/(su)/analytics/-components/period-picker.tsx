import { Popover } from '@base-ui/react/popover'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { CalendarIcon, ChevronDownIcon } from '#/components/icons'
import { Sheet } from '#/components/ui/sheet'
import { useMediaQuery } from '#/hooks/use-media-query'
import type { Range } from '#/modules/analytics'
import { MIN_PERIOD_DAYS } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { dayText, rangeText } from './format'
import type { Draft, Preset } from './period-readouts'
import { pickDay, presetsOf } from './period-readouts'
import { RangeCalendar } from './range-calendar'

const chip =
  'flex h-11 press tint items-center rounded-full px-4 text-small font-medium whitespace-nowrap'

const NO_LAST_DAY = 'Pick the last day.'

interface PeriodPickerProps {
  period: Range
  today: string
}

/**
 * Four presets and a range picked on a calendar: in a popover from 640px, in the bottom sheet
 * below. A range under 7 days can't be picked.
 */
export function PeriodPicker(props: PeriodPickerProps) {
  const { period, today } = props
  const navigate = useNavigate()
  const wide = useMediaQuery('(min-width: 40rem)')
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(period)
  const [problem, setProblem] = useState<string | null>(null)

  const show = (search: Preset['search']) => {
    setOpen(false)
    navigate({ search: { end: search.end, start: search.start }, to: '/analytics/period' }).catch(
      () => null,
    )
  }

  const openChange = (next: boolean) => {
    setOpen(next)
    if (next) {
      setDraft(period)
      setProblem(null)
    }
  }

  const trigger = {
    'aria-label': `Choose dates. Now ${rangeText(period)}`,
    children: (
      <>
        <CalendarIcon className="text-fg-secondary" size={16} />
        <span>{rangeText(period, ' – ')}</span>
        <ChevronDownIcon className="text-fg-label" size={16} />
      </>
    ),
    className: cx(chip, 'gap-2 bg-well pr-4 text-fg edge-strong'),
  }

  const form = (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (draft.end === null) {
          setProblem(NO_LAST_DAY)
        } else {
          show({ end: draft.end, start: draft.start })
        }
      }}
    >
      <dl aria-live="polite" className="grid grid-cols-2 gap-3">
        <Readout label="From" value={dayText(draft.start)} />
        <Readout label="To" value={draft.end === null ? null : dayText(draft.end)} />
      </dl>
      <RangeCalendar
        draft={draft}
        months={wide ? 2 : 1}
        onPick={(day) => {
          setDraft((current) => pickDay(current, day))
          setProblem(null)
        }}
        today={today}
      />
      {problem === null ? (
        <output className="text-small text-pretty text-fg-secondary">
          {`The shortest period is ${MIN_PERIOD_DAYS.toString()} days. Up to ${dayText(today)}.`}
        </output>
      ) : (
        <p className="text-small text-pretty text-error" role="alert">
          {problem}
        </p>
      )}
      <div className="flex items-center gap-2">
        <button className="btn main grow" type="submit">
          Show this period
        </button>
        <button
          className="btn text"
          onClick={() => {
            setOpen(false)
          }}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  )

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
      {wide ? (
        <Popover.Root onOpenChange={openChange} open={open}>
          <Popover.Trigger {...trigger} />
          <Popover.Portal>
            <Popover.Positioner align="start" collisionPadding={16} sideOffset={8}>
              <Popover.Popup
                aria-label="Choose dates"
                className="range-pop rounded-card bg-sheet p-5 shadow-float outline-none"
              >
                {form}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      ) : (
        <>
          <button
            {...trigger}
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => {
              openChange(true)
            }}
            type="button"
          />
          <Sheet label="Choose dates" onOpenChange={openChange} open={open}>
            <Sheet.Header>Choose dates</Sheet.Header>
            {form}
          </Sheet>
        </>
      )}
    </div>
  )
}

/** A picked end of the period. The last day reads as waiting while only the first is picked. */
function Readout(props: { label: string; value: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-item bg-well px-3 py-2 shadow-hair">
      <dt className="text-small text-fg-label">{props.label}</dt>
      <dd className={props.value === null ? 'text-fg-faint' : 'text-fg'}>
        {props.value ?? 'Pick a day'}
      </dd>
    </div>
  )
}
