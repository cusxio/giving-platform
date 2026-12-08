import type { ReactNode } from 'react'
import { Suspense, useDeferredValue, useState } from 'react'

import { Segmented } from '#/components/ui/segmented'
import { useMediaQuery } from '#/hooks/use-media-query'
import type { Overview } from '#/modules/history'

import { longMonthYear, money } from '../../-components/format'

import { runningChart } from './load-running-chart'
import { MonthBars } from './month-bars'
import {
  MONTHS,
  againstLine,
  chartLabel,
  gridStep,
  heroFigure,
  heroLabel,
  inkOf,
  monthsGivenLabel,
  monthsGivenLine,
} from './overview-words'

type YearHeroData = Extract<Overview['hero'], { kind: 'year' }>
type AllHeroData = Extract<Overview['hero'], { kind: 'all' }>

export type View = 'months' | 'running'

const VIEWS = [
  { label: 'Each month', value: 'months' },
  { label: 'Running total', value: 'running' },
] as const

const Chart = runningChart.component((module) => module.RunningChart)

/** The label, the amount to the sen, and the line under it, with room for a control at the right. */
function HeroTop(props: {
  children?: ReactNode
  hidden: boolean
  label: string
  line?: string
  total: number
}) {
  const { children, hidden, label, line, total } = props
  return (
    <div className="hero-top">
      <div>
        <div className="text-label text-fg-label uppercase">{label}</div>
        <div className="amount">
          <small>RM</small>
          {heroFigure(total, hidden)}
        </div>
        {line !== undefined && <p className="text-fg-secondary">{line}</p>}
      </div>
      {children}
    </div>
  )
}

interface YearHeroProps {
  hero: YearHeroData
  hidden: boolean
  onView: (view: View) => void
  view: View
}

/**
 * The picked month lives here, so a finger scrubbing the bars re-renders the hero and not the page.
 * The pill moves at once, and the chart mounts after it.
 */
export function YearHero(props: YearHeroProps) {
  const { hero, hidden, onView, view } = props
  const [month, setMonth] = useState<number | null>(null)
  const body = useDeferredValue(view)
  return (
    <section className="hero">
      <HeroTop
        hidden={hidden}
        label={heroLabel(hero)}
        line={
          hero.against ? againstLine(hero.against, money(hero.against.total, hidden)) : undefined
        }
        total={hero.total}
      >
        <span
          className="contents"
          onFocus={() => void runningChart.load()}
          onPointerEnter={() => void runningChart.load()}
        >
          <Segmented
            act="ov-view"
            label="Show the year as"
            onChange={(next) => {
              setMonth(null)
              onView(next)
            }}
            options={VIEWS}
            value={view}
          />
        </span>
      </HeroTop>
      {body === 'running' ? (
        <RunningTotal hero={hero} hidden={hidden} />
      ) : (
        <MonthBars hero={hero} hidden={hidden} month={month} onMonth={setMonth} />
      )}
      <MonthsGiven hero={hero} />
    </section>
  )
}

const last = (steps: readonly { total: number }[] | null) => steps?.at(-1)?.total ?? 0

/** The chart takes the bars' room while its code loads, so nothing below moves. */
function RunningTotal(props: { hero: YearHeroData; hidden: boolean }) {
  const { hero, hidden } = props
  const { running, year } = hero
  const desk = useMediaQuery('(min-width: 56.25rem)')
  const top = Math.max(last(running.thisYear), last(running.lastYear), 1) * 1.1
  const step = gridStep(top)
  const grid = Array.from({ length: Math.ceil(top / step) - 1 }, (_, i) => (i + 1) * step)
  const label = chartLabel(year, running.lastYear !== null, hidden)

  return (
    <>
      <div className="chart ov-chart">
        <Suspense fallback={null}>
          <Chart
            ariaLabel={label}
            grid={grid}
            height={desk ? 194 : 154}
            hidden={hidden}
            running={running}
            top={top}
            year={year}
          />
        </Suspense>
        {!hidden &&
          grid.map((value) => (
            <span
              aria-hidden
              className="y"
              key={value}
              style={{ top: `${100 - (value / top) * 100}%` }}
            >
              {money(value, false)}
            </span>
          ))}
      </div>
      <div aria-hidden className="months">
        {MONTHS.map((name) => (
          <span key={name}>{name[0]}</span>
        ))}
      </div>
      <div className="legend">
        <span>
          <i />
          {year}
        </span>
        {running.lastYear !== null && (
          <span>
            <i className="d" />
            {year - 1}
          </span>
        )}
      </div>
    </>
  )
}

/** The months given, as a plain count. It names no missed month and sets no target. */
function MonthsGiven(props: { hero: YearHeroData }) {
  const { hero } = props
  return (
    <div className="ov-gave">
      <p>{monthsGivenLine(hero)}</p>
      <p className="sr-only">{monthsGivenLabel(hero.monthsGiven.given)}</p>
      <div aria-hidden className="marks">
        {MONTHS.map((name, month) => (
          <span key={name}>
            <i className={hero.monthsGiven.given[month] === true ? 'on' : undefined} />
            {name[0]}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Every year, each split by fund on one scale, newest first. A row opens its year. */
export function AllYearsHero(props: {
  hero: AllHeroData
  hidden: boolean
  onYear: (year: number) => void
}) {
  const { hero, hidden, onYear } = props
  const peak = Math.max(1, ...hero.years.map((row) => row.total))
  return (
    <section className="hero">
      <HeroTop
        hidden={hidden}
        label={hero.since === null ? 'Given' : `Given since ${longMonthYear.format(hero.since)}`}
        total={hero.total}
      />
      <div className="yrs">
        {hero.years.map((row) => (
          <button
            aria-label={`Open ${row.year}`}
            className="row"
            data-act="ov-year-row"
            data-v={row.year}
            key={row.year}
            onClick={() => {
              onYear(row.year)
            }}
            type="button"
          >
            <span className="text-fg-secondary">{row.year}</span>
            <span className="track split">
              {row.funds.map((fund) => (
                <i
                  className={inkOf(fund.fundName)}
                  key={fund.fundName}
                  style={{ width: `${((fund.amount / peak) * 100).toFixed(2)}%` }}
                />
              ))}
            </span>
            <b>{money(row.total, hidden)}</b>
          </button>
        ))}
      </div>
    </section>
  )
}
