import { useState } from 'react'

import type { EveryYear } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card } from './card'
import { compactMoney, money, shortMonth } from './format'
import type { Estimate, Measure } from './pace'
import {
  aboutAmount,
  estimateOf,
  lastWeekLabel,
  lineLook,
  niceTop,
  paceFootnote,
  runningTakeaway,
  seriesOf,
  showsToday,
  shownYears,
  weeklyTakeaway,
  yearsOf,
} from './pace'

const MEASURES: readonly { label: string; value: Measure }[] = [
  { label: 'Running total', value: 'running' },
  { label: 'Each week', value: 'weekly' },
]

const MONTHS = Array.from({ length: 12 }, (_, index) => shortMonth(index + 1))

/** The plot is 600 by 240, stretched to its box. Weeks run 1 to 52 across it. */
const WIDTH = 600
const HEIGHT = 240
const FLOOR = 236
const RISE = 222

/** Each week, a later today would sit under week 52's label, so only its line marks it. */
const TODAY_LABEL_LAST_WEEK = 44

const xOf = (week: number) => ((week - 1) / 51) * WIDTH
const yOf = (value: number, top: number) => FLOOR - (value / top) * RISE

const pathOf = (values: readonly number[], top: number, firstWeek = 1) =>
  values
    .map(
      (value, index) =>
        `${index === 0 ? 'M' : 'L'}${xOf(firstWeek + index).toFixed(1)} ${yOf(value, top).toFixed(1)}`,
    )
    .join(' ')

const percentOf = (value: number, of: number) => `${((value / of) * 100).toFixed(2)}%`

/** The picked year draws last, over the rest, and this year just under it. */
function drawRank(year: number, picked: number, thisYear: number) {
  if (year === picked) {
    return 3
  }
  return year === thisYear ? 2 : 1
}

interface PlotProps {
  estimate: Estimate | null
  everyYear: EveryYear
  hidden: boolean
  measure: Measure
  picked: number
  shown: readonly number[]
}

function Plot(props: PlotProps) {
  const { estimate, everyYear, hidden, measure, picked, shown } = props
  const { lastWeek } = everyYear.pace
  const thisYear = everyYear.year
  const series = new Map(shown.map((year) => [year, seriesOf(everyYear, year, measure)]))
  const largest = Math.max(
    0,
    ...[...series.values()].flat(),
    measure === 'running' && estimate !== null ? estimate.end : 0,
  )
  const top = niceTop(largest)
  const today = showsToday(everyYear, shown)
  const current = measure === 'running' ? series.get(thisYear) : undefined
  const soFar = current?.at(-1) ?? 0
  const todayX = percentOf(xOf(lastWeek), WIDTH)
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  const order = [...shown].sort(
    (a, b) => drawRank(a, picked, thisYear) - drawRank(b, picked, thisYear) || a - b,
  )
  const label = 'pointer-events-none absolute text-[11px] whitespace-nowrap text-fg-label'

  return (
    <div className="flex flex-col gap-2 pt-3.5">
      <div className="relative h-65 animate-swap" key={measure}>
        <svg
          aria-label={chartLabel(props, top)}
          className="absolute inset-0 size-full overflow-visible"
          preserveAspectRatio="none"
          viewBox={`0 0 ${WIDTH.toString()} ${HEIGHT.toString()}`}
        >
          <defs>
            <linearGradient id="pace-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--color-fg)" stopOpacity="0.12" />
              <stop offset="1" stopColor="var(--color-fg)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d={[0, top / 2, top]
              .map(
                (value) =>
                  `M0 ${yOf(value, top).toString()} L${WIDTH.toString()} ${yOf(value, top).toString()}`,
              )
              .join(' ')}
            fill="none"
            stroke="var(--color-hairline)"
            vectorEffect="non-scaling-stroke"
          />
          {current && current.length > 0 && (
            <path
              d={`${pathOf(current, top)} L${xOf(current.length).toFixed(1)} ${FLOOR.toString()} L0 ${FLOOR.toString()} Z`}
              fill="url(#pace-area)"
            />
          )}
          {today && (
            <path
              d={`M${xOf(lastWeek).toFixed(1)} 0 L${xOf(lastWeek).toFixed(1)} ${FLOOR.toString()}`}
              fill="none"
              stroke="var(--color-grabber)"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {measure === 'running' && estimate !== null && (
            <path
              d={pathOf(estimate.values, top, lastWeek)}
              fill="none"
              stroke="var(--color-fg-secondary)"
              strokeDasharray="0.5 6"
              strokeLinecap="round"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {order.map((year) => {
            const look = lineLook(year, measure, thisYear, picked)
            return (
              <path
                d={pathOf(series.get(year) ?? [], top)}
                fill="none"
                key={year}
                stroke={look.color}
                strokeDasharray={look.dashed ? '5 5' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={look.opacity}
                strokeWidth={look.width}
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
        </svg>
        {!hidden &&
          [top, top / 2].map((value) => (
            <span
              aria-hidden
              className={cx(label, 'left-0 -translate-y-[130%]')}
              key={value}
              style={{ top: percentOf(yOf(value, top), HEIGHT) }}
            >
              {compactMoney(value, false)}
            </span>
          ))}
        {today && (measure === 'running' || lastWeek < TODAY_LABEL_LAST_WEEK) && (
          <span
            aria-hidden
            className={cx(label, '-top-4.5 -translate-x-1/2')}
            style={{ left: todayX }}
          >
            {measure === 'running' ? `Today, ${todayText(everyYear.today)}` : 'Today'}
          </span>
        )}
        {measure === 'weekly' && (
          <span aria-hidden className={cx(label, '-top-4.5 right-0 text-fg-secondary')}>
            {lastWeekLabel(shown)}
          </span>
        )}
        {today && measure === 'running' && (
          <span
            aria-hidden
            className="absolute size-2.5 -translate-1/2 animate-pop rounded-full bg-fg shadow-[0_0_0_5px_rgb(242_242_242/0.14)] [animation-delay:320ms] [animation-fill-mode:both]"
            style={{ left: todayX, top: percentOf(yOf(soFar, top), HEIGHT) }}
          />
        )}
      </div>
      <div aria-hidden className="grid grid-cols-12 text-center text-[11px] text-fg-label">
        {MONTHS.map((month) => (
          <span key={month}>{month}</span>
        ))}
      </div>
    </div>
  )
}

const todayText = (iso: string) =>
  `${Number(iso.slice(8, 10)).toString()} ${shortMonth(Number(iso.slice(5, 7)))}`

function chartLabel(props: PlotProps, top: number) {
  const { estimate, everyYear, hidden, measure, picked, shown } = props
  if (measure === 'weekly') {
    const other = shown.find((year) => year !== picked)
    return `Gifts received each week in ${picked.toString()}${other === undefined ? '' : ` and ${other.toString()}`}. Week 52 holds the last 8 days of the year, 9 in a leap year.`
  }
  const first = shown[0] ?? everyYear.year
  const lines = `Running total of gifts by week, one line per year from ${first.toString()} to ${everyYear.year.toString()}`
  if (estimate === null) {
    return `${lines}.${hidden ? ' Amounts are hidden.' : ` The axis runs to ${money(top, false)}.`}`
  }
  const { change } = everyYear.kpis.thisYear
  const lastTotal = everyYear.years.find((row) => row.year === estimate.lastYear)?.received ?? 0
  const prior = change.kind === 'against' ? change.prior : 0
  return `${lines}, with a dotted estimate for the rest of ${everyYear.year.toString()}. ${
    hidden
      ? 'Amounts are hidden.'
      : `By ${todayText(everyYear.today)} ${everyYear.year.toString()} the church had received ${money(estimate.soFar, false)}, against ${money(prior, false)} by the same day of ${estimate.lastYear.toString()}, which ended at ${money(lastTotal, false)}. If the rest of the year follows ${estimate.lastYear.toString()}, ${everyYear.year.toString()} ends at about ${money(aboutAmount(estimate.end), false)}. This is an estimate, not a goal.`
  }`
}

const segment =
  'flex h-11 press items-center rounded-full px-4 text-[14px] font-medium transition-colors duration-160'

export function PacePanel(props: { everyYear: EveryYear; hidden: boolean }) {
  const { everyYear, hidden } = props
  const years = yearsOf(everyYear.pace.points)
  const [measure, setMeasure] = useState<Measure>('running')
  const [picked, setPicked] = useState(() =>
    years.includes(everyYear.year) ? everyYear.year : (years.at(-1) ?? everyYear.year),
  )
  const shown = shownYears(years, measure, picked)
  const estimate = estimateOf(everyYear)

  return (
    <Card aria-labelledby="pace-title" className="flex flex-col gap-5 px-6 pt-6" delay={200}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-1.5">
          <h2 className="text-title" id="pace-title">
            Pace, every year
          </h2>
          <p aria-live="polite" className="text-pretty text-fg-secondary">
            {measure === 'running'
              ? runningTakeaway(everyYear)
              : weeklyTakeaway(everyYear, shown, picked, hidden)}
          </p>
        </div>
        <fieldset className="flex gap-0.5 rounded-full border border-hairline bg-surface p-1">
          <legend className="sr-only">Measure</legend>
          {MEASURES.map((option) => (
            <button
              aria-pressed={measure === option.value}
              className={cx(
                segment,
                measure === option.value ? 'bg-raised text-fg' : 'text-fg-secondary hover:text-fg',
              )}
              key={option.value}
              onClick={() => {
                setMeasure(option.value)
              }}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </fieldset>
      </div>

      <Plot
        estimate={estimate}
        everyYear={everyYear}
        hidden={hidden}
        measure={measure}
        picked={picked}
        shown={shown}
      />

      {measure === 'running' && estimate !== null && (
        <div className="flex flex-col gap-1.5 rounded-well bg-well px-4 py-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span>{`${money(estimate.soFar, hidden)} received in ${everyYear.year.toString()} so far`}</span>
            <span className="flex items-center gap-2 text-fg-secondary">
              <span
                aria-hidden
                className="w-4.5 shrink-0 border-t-2 border-dotted border-fg-secondary"
              />
              {`Estimate if the rest of the year follows ${estimate.lastYear.toString()}: about ${money(aboutAmount(estimate.end), hidden)}`}
            </span>
          </div>
          <span className="text-small text-pretty text-fg-label">
            An estimate, not a goal. Giving is uneven through the year, so December can move it a
            long way.
          </span>
        </div>
      )}

      <fieldset className="flex min-w-0 flex-wrap gap-2">
        <legend className="sr-only">Pick a year</legend>
        {/* oxlint-disable-next-line unicorn/no-array-reverse -- Avoid toReversed until the runtime lib supports it. */}
        {[...years].reverse().map((year) => {
          const visible = shown.includes(year)
          const look = lineLook(year, measure, everyYear.year, picked)
          const total = seriesOf(everyYear, year, 'running').at(-1) ?? 0
          return (
            <button
              aria-label={`${year.toString()}, ${hidden ? 'amount hidden' : money(total, false)}${year === everyYear.year ? ' so far' : ''}`}
              aria-pressed={year === picked}
              className={cx(
                'flex h-11 press items-center gap-2 rounded-full border px-4 text-[14px] font-medium transition-colors duration-160',
                year === picked ? 'border-hairline-strong bg-raised' : 'border-hairline',
                visible ? 'text-fg' : 'text-fg-label',
              )}
              key={year}
              onClick={() => {
                setPicked(year)
              }}
              type="button"
            >
              <span
                aria-hidden
                className="w-4 shrink-0 border-t-2"
                style={{
                  borderTopColor: visible ? look.color : 'var(--color-grabber)',
                  borderTopStyle: visible && look.dashed ? 'dashed' : 'solid',
                  opacity: visible ? look.opacity : 1,
                }}
              />
              <span>{year}</span>
              <span aria-hidden className="text-small text-fg-label">
                {compactMoney(total, hidden)}
              </span>
            </button>
          )
        })}
      </fieldset>

      <p className="-mx-6 border-t border-hairline px-6 pt-3.5 pb-4.5 text-small text-pretty text-fg-label">
        {paceFootnote(everyYear, measure, shown)}
      </p>
    </Card>
  )
}
