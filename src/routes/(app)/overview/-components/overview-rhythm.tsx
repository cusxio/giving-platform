import type { ReactNode } from 'react'
import { useId } from 'react'

import { monthLabel } from '#/core/formatters'
import type { Overview } from '#/modules/history'
import { cx } from '#/styles/cx'

import { money, monthYear } from '../../-components/format'

import { OverviewCard } from './overview-card'
import { rhythmTitle } from './overview-text'

type Rhythm = Overview['rhythm']
type YearRhythm = Extract<Rhythm, { kind: 'year' }>
type AllRhythm = Extract<Rhythm, { kind: 'all' }>
type Month = YearRhythm['months'][number]
type MonthState = Month['state']

const DOT: Record<MonthState, string> = {
  before: '',
  given: 'bg-fg',
  noGift: 'border-[1.5px] border-fg-faint',
  notYet: 'border-[1.5px] border-dashed border-fg-faint',
}

const KEY: readonly [MonthState, string][] = [
  ['given', 'Gave'],
  ['noGift', 'No gift'],
  ['notYet', 'Not yet'],
  ['before', 'Before your first gift'],
]

const STATE_WORDS = { before: 'before your first gift', noGift: 'no gift', notYet: 'not yet' }

/** A month for a screen reader. With amounts hidden, a month given in says only that. */
function monthWords(month: Month, privacyMode: boolean) {
  if (month.state !== 'given') {
    return STATE_WORDS[month.state]
  }
  return privacyMode ? 'gave' : money(month.total, privacyMode)
}

const initial = (month: number) => monthLabel(month, 'long').charAt(0)

function MonthDot(props: { size: 'key' | 'month'; state: MonthState }) {
  const { size, state } = props
  return (
    <span
      aria-hidden
      className={cx(
        'flex shrink-0 items-center justify-center rounded-full',
        size === 'month' ? 'size-3.5' : 'size-2.5',
        DOT[state],
      )}
    >
      {state === 'before' && <span className="size-1 rounded-full bg-grabber" />}
    </span>
  )
}

/** Names each kind of dot the months show, in the order of the key. */
function Key(props: { months: readonly Month[] }) {
  const states = new Set(props.months.map((month) => month.state))
  return (
    <div aria-hidden className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-fg-label">
      {KEY.filter(([state]) => states.has(state)).map(([state, words]) => (
        <span className="flex items-center gap-1.5" key={state}>
          <MonthDot size="key" state={state} />
          {words}
        </span>
      ))}
    </div>
  )
}

interface OverviewRhythmProps {
  className?: string
  /** What the months cover, as "this year" or "in 2025". */
  period: string
  privacyMode: boolean
  rhythm: YearRhythm
  year: number
}

export function OverviewRhythm(props: OverviewRhythmProps) {
  const { className, period, privacyMode, rhythm, year } = props
  const id = useId()

  return (
    <OverviewCard
      aria-labelledby={id}
      className={cx('flex flex-col gap-4.5 p-5 lg:gap-5 lg:p-6', className)}
      delay={160}
    >
      <h2 className="text-title" id={id}>
        {rhythmTitle(rhythm.monthsGiven, period)}
      </h2>
      <div className="flex flex-col gap-3">
        <ol
          aria-label={`Months with a gift in ${year}`}
          className="grid grid-cols-12 gap-0.5 lg:gap-1"
        >
          {rhythm.months.map((month) => {
            const label = `${monthLabel(month.month, 'long')}: ${monthWords(month, privacyMode)}`
            return (
              <li className="flex flex-col items-center gap-1.5" key={month.month} title={label}>
                <MonthDot size="month" state={month.state} />
                <span aria-hidden className="text-[11px] text-fg-label">
                  {initial(month.month)}
                </span>
                <span className="sr-only">{label}</span>
              </li>
            )
          })}
        </ol>
        <Key months={rhythm.months} />
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <Stat label="Gifts">{rhythm.gifts}</Stat>
        <Stat label="Usual gift">{money(rhythm.usualGift, privacyMode)}</Stat>
      </dl>
    </OverviewCard>
  )
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const YEAR_ROW =
  'grid grid-cols-[2.25rem_repeat(12,minmax(0,1fr))] gap-x-0.5 lg:grid-cols-[2.5rem_repeat(12,minmax(0,1fr))] lg:gap-x-1'

interface AllYearsRhythmProps {
  className?: string
  /** What the months cover, as "since December 2024". */
  period: string
  privacyMode: boolean
  rhythm: AllRhythm
}

export function AllYearsRhythm(props: AllYearsRhythmProps) {
  const { className, period, privacyMode, rhythm } = props
  const id = useId()

  return (
    <OverviewCard
      aria-labelledby={id}
      className={cx('flex flex-col gap-4.5 p-5 lg:gap-5 lg:p-6', className)}
      delay={160}
    >
      <h2 className="text-title" id={id}>
        {rhythmTitle(rhythm.monthsGiven, period)}
      </h2>
      <div className="flex flex-col gap-3">
        <div aria-hidden className={cx(YEAR_ROW, 'text-center text-[11px] text-fg-label')}>
          <span />
          {MONTHS.map((month) => (
            <span key={month}>{initial(month)}</span>
          ))}
        </div>
        <ol aria-label="Months with a gift, by year" className="flex flex-col gap-3">
          {rhythm.years.map(({ months, year }) => (
            <li className={cx(YEAR_ROW, 'min-h-4 items-center')} key={year}>
              <span aria-hidden className="text-[12px] text-fg-secondary tabular-nums">
                {year}
              </span>
              {months.map((month) => {
                const label = `${monthLabel(month.month, 'long')} ${year}: ${monthWords(month, privacyMode)}`
                return (
                  <span className="flex justify-center" key={month.month} title={label}>
                    <MonthDot size="month" state={month.state} />
                    <span className="sr-only">{label}</span>
                  </span>
                )
              })}
            </li>
          ))}
        </ol>
        <Key months={rhythm.years.flatMap((row) => row.months)} />
      </div>
      <dl className="grid grid-cols-3 gap-2">
        <Stat compact label="Gifts">
          {rhythm.gifts}
        </Stat>
        <Stat compact label="Usual gift">
          {money(rhythm.usualGift, privacyMode)}
        </Stat>
        {rhythm.firstGift && (
          <Stat compact label="First gift">
            {monthYear.format(rhythm.firstGift)}
          </Stat>
        )}
      </dl>
    </OverviewCard>
  )
}

function Stat(props: { children: ReactNode; compact?: boolean; label: string }) {
  const { children, compact = false, label } = props
  return (
    <div
      className={cx(
        'flex min-w-0 flex-col gap-1 rounded-[14px] bg-well py-3',
        compact ? 'px-3' : 'px-3.5',
      )}
    >
      <dt className="truncate text-label text-fg-label uppercase">{label}</dt>
      <dd
        className={cx(
          'font-medium whitespace-nowrap tabular-nums',
          compact ? 'text-title' : 'text-[20px] leading-7 tracking-[-0.01em]',
        )}
      >
        {children}
      </dd>
    </div>
  )
}
