import type { ChevronProps } from 'react-day-picker'
import { DayPicker } from 'react-day-picker'

import { ChevronLeftIcon, ChevronRightIcon } from '#/components/icons'
import { TZDate, clientTz, startOfDay } from '#/core/date'
import { createDateFormatter } from '#/core/formatters'
import { isoDateOf } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import type { Draft } from './period-readouts'
import { tooClose } from './period-readouts'

/** A Kuala Lumpur day, `YYYY-MM-DD`, as the calendar's midnight. */
const dayOf = (iso: string) => startOfDay(new TZDate(iso, clientTz))

/** The first month shown, so the period's last day sits in the last month shown. */
const firstMonthOf = (iso: string, months: number) =>
  new TZDate(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - months, 1, clientTz)

const caption = createDateFormatter({ month: 'long', year: 'numeric' })
const weekday = createDateFormatter({ weekday: 'narrow' })
const dayName = createDateFormatter({
  day: 'numeric',
  month: 'long',
  weekday: 'long',
  year: 'numeric',
})

function Chevron(props: ChevronProps) {
  return props.orientation === 'left' ? <ChevronLeftIcon /> : <ChevronRightIcon />
}

interface RangeCalendarProps {
  draft: Draft
  /** Two side by side on a desk, one on a phone. */
  months: 1 | 2
  onPick: (day: string) => void
  today: string
}

/**
 * The period as a range on a calendar, Monday first. No day after today can be picked, nor, once a
 * first day is picked, a day that would make the period shorter than 7 days.
 */
export function RangeCalendar(props: RangeCalendarProps) {
  const { draft, months, onPick, today } = props
  const last = dayOf(today)
  return (
    <DayPicker
      autoFocus
      className={cx('cal', draft.end === null && 'pending')}
      components={{ Chevron }}
      defaultMonth={firstMonthOf(draft.end ?? draft.start, months)}
      disabled={[{ after: last }, (date) => tooClose(draft, isoDateOf(date))]}
      endMonth={last}
      formatters={{
        formatCaption: (month) => caption.format(month),
        formatWeekdayName: (day) => weekday.format(day),
      }}
      labels={{
        labelDayButton: (date, modifiers) =>
          [
            modifiers.today === true ? 'Today' : '',
            dayName.format(date),
            modifiers.selected === true ? 'picked' : '',
          ]
            .filter((part) => part !== '')
            .join(', '),
      }}
      lang="en-MY"
      mode="range"
      numberOfMonths={months}
      onSelect={(_range, day) => {
        onPick(isoDateOf(day))
      }}
      selected={{ from: dayOf(draft.start), to: draft.end === null ? undefined : dayOf(draft.end) }}
      timeZone={clientTz}
      today={last}
      weekStartsOn={1}
    />
  )
}
