import type { CSSProperties, ReactNode } from 'react'
import { Suspense, useState } from 'react'

import { monthLabel } from '#/core/formatters'
import type { Overview } from '#/modules/history'
import { cx } from '#/styles/cx'

import { exactMoney, longMonthYear, money } from '../../-components/format'

import { heroCharts } from './load-hero-charts'
import { OverviewCard } from './overview-card'
import { allChartLabel, allDelta, paceReadout, yearChartLabel, yearDelta } from './overview-text'
import { PICKED_YEAR, THIS_YEAR, axisTop, daysIn, heightOf, paceStyle } from './pace'

const YearChart = heroCharts.component((m) => m.YearChart)
const PaceChart = heroCharts.component((m) => m.PaceChart)

type Hero = Overview['hero']
type YearHero = Extract<Hero, { kind: 'year' }>
type AllHero = Extract<Hero, { kind: 'all' }>

/** The chart's tooltip, on the card's greys. */
const tooltipLook = {
  '--ts-chart-tooltip-background': 'var(--color-well)',
  '--ts-chart-tooltip-border': '1px solid var(--color-hairline-strong)',
  '--ts-chart-tooltip-border-radius': '12px',
  '--ts-chart-tooltip-color': 'var(--color-fg-chip)',
  '--ts-chart-tooltip-shadow': 'var(--shadow-float)',
} as CSSProperties

interface OverviewHeroProps {
  className?: string
  hero: Hero
  privacyMode: boolean
}

export function OverviewHero(props: OverviewHeroProps) {
  const { className, hero, privacyMode } = props
  return hero.kind === 'all' ? (
    <AllYearsHero className={className} hero={hero} privacyMode={privacyMode} />
  ) : (
    <YearHeroCard className={className} hero={hero} privacyMode={privacyMode} />
  )
}

function YearHeroCard(props: { className?: string; hero: YearHero; privacyMode: boolean }) {
  const { className, hero, privacyMode } = props
  const { lastYear, thisYear, today, year } = hero
  const top = axisTop(Math.max(0, ...thisYear, ...(lastYear ?? [])))

  return (
    <OverviewCard
      aria-label={today === null ? `Given in ${year}` : 'Given this year'}
      className={cx('flex flex-col gap-4 p-5 lg:px-6 lg:pt-6', className)}
      delay={40}
      style={tooltipLook}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <Headline
          delta={yearDelta(hero, privacyMode)}
          label={today === null ? `Given in ${year}` : `Given in ${year} so far`}
          total={exactMoney(hero.total, privacyMode)}
        />
        {lastYear && (
          <div aria-hidden className="flex gap-4 text-small text-fg-secondary lg:pt-1">
            <span className="flex items-center gap-2">
              <span className="h-0.5 w-4 rounded-full bg-fg" />
              {year}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 border-t-2 border-dashed border-fg-faint" />
              {year - 1}
            </span>
          </div>
        )}
      </div>

      <Plot
        privacyMode={privacyMode}
        today={today === null ? null : today / (daysIn(year) - 1)}
        top={top}
      >
        <YearChart
          ariaLabel={yearChartLabel(hero, privacyMode)}
          lastYear={lastYear}
          privacyMode={privacyMode}
          thisYear={thisYear}
          today={today}
          top={top}
          year={year}
        />
      </Plot>
    </OverviewCard>
  )
}

function AllYearsHero(props: { className?: string; hero: AllHero; privacyMode: boolean }) {
  const { className, hero, privacyMode } = props
  const [picked, setPicked] = useState<number | null>(null)
  const currentYear = hero.years[0].year
  const shown =
    picked !== null && hero.years.some((row) => row.year === picked) ? picked : currentYear
  const top = axisTop(Math.max(0, ...hero.years.flatMap((row) => row.runningTotals)))
  const since = hero.since ? `Given since ${longMonthYear.format(hero.since)}` : 'Given so far'

  return (
    <OverviewCard
      aria-label={since}
      className={cx('flex flex-col gap-5 p-5 lg:px-6 lg:pt-6', className)}
      delay={40}
      style={tooltipLook}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-6">
        <Headline
          delta={allDelta(hero, privacyMode)}
          label={since}
          total={exactMoney(hero.total, privacyMode)}
        />
        <fieldset
          aria-label="Pick out a year"
          className="grid min-w-0 grid-cols-3 gap-0.5 rounded-full bg-well p-1 lg:flex lg:flex-wrap"
        >
          {hero.years.map(({ total, year }) => {
            const style = paceStyle(year, currentYear, shown)
            const amount = money(total, privacyMode)
            return (
              <button
                aria-label={`${year}, ${amount}${year === currentYear ? ' so far' : ''}`}
                aria-pressed={year === shown}
                className={cx(
                  'flex h-11 press items-center justify-center gap-2 rounded-full px-2 text-[14px] font-medium lg:px-3.5',
                  year === shown ? 'bg-raised text-fg' : 'text-fg-secondary',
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
                    borderTopColor: style.color,
                    borderTopStyle: style.dashed ? 'dashed' : 'solid',
                    opacity: style.opacity,
                  }}
                />
                <span>{year}</span>
                <span
                  aria-hidden
                  className={cx(
                    'hidden text-small lg:inline',
                    year === shown ? 'text-fg-secondary' : 'text-fg-label',
                  )}
                >
                  {amount}
                </span>
              </button>
            )
          })}
        </fieldset>
      </div>

      <Plot privacyMode={privacyMode} today={hero.today / (daysIn(currentYear) - 1)} top={top}>
        <PaceChart
          ariaLabel={allChartLabel(hero, privacyMode)}
          currentYear={currentYear}
          picked={shown}
          privacyMode={privacyMode}
          today={hero.today}
          top={top}
          years={hero.years}
        />
      </Plot>

      <p
        aria-live="polite"
        className="flex items-start gap-2.5 rounded-[14px] bg-well px-3.5 py-3 text-[14px] text-pretty text-fg-chip"
      >
        <span
          aria-hidden
          className="mt-1.5 size-2 shrink-0 rounded-full"
          style={{ backgroundColor: shown === currentYear ? THIS_YEAR : PICKED_YEAR }}
        />
        <span>{paceReadout(hero, shown, privacyMode)}</span>
      </p>
    </OverviewCard>
  )
}

function Headline(props: { delta: string | null; label: string; total: string }) {
  const { delta, label, total } = props
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-fg-secondary">{label}</span>
      <span className="text-amount tracking-[-0.035em] tabular-nums">{total}</span>
      {delta !== null && (
        <span className="mt-1 flex items-start gap-2 text-[14px] text-fg-secondary">
          <span
            aria-hidden
            className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-well"
          >
            <span className="size-1.5 rounded-full bg-fg-secondary" />
          </span>
          <span className="pt-px">{delta}</span>
        </span>
      )}
    </div>
  )
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

interface PlotProps {
  children: ReactNode
  privacyMode: boolean
  /** Where today falls across the year, from 0 to 1, or `null` for a year that is over. */
  today: number | null
  top: number
}

/** The chart with its amount lines named at the left, today marked, and the months below. */
function Plot(props: PlotProps) {
  const { children, privacyMode, today, top } = props
  const label = 'pointer-events-none absolute text-[11px] text-fg-label'
  return (
    <div className="mt-5 flex flex-col gap-2">
      <div className="relative">
        <Suspense fallback={<div className="aspect-2/1" />}>{children}</Suspense>
        {!privacyMode &&
          [top, top / 2].map((value) => (
            <span
              aria-hidden
              className={cx(label, 'left-0 -translate-y-[130%]')}
              key={value}
              style={{ top: `${((1 - heightOf(value, top)) * 100).toFixed(2)}%` }}
            >
              {money(value, false)}
            </span>
          ))}
        {today !== null && (
          <span
            aria-hidden
            className={cx(label, '-top-5 -translate-x-1/2')}
            style={{ left: `${(today * 100).toFixed(2)}%` }}
          >
            Today
          </span>
        )}
      </div>
      <div aria-hidden className="grid grid-cols-12 text-center text-[11px] text-fg-label">
        {MONTHS.map((month) => (
          <span key={month}>
            <span className="lg:hidden">{monthLabel(month, 'long').charAt(0)}</span>
            <span className="hidden lg:inline">{monthLabel(month, 'long').slice(0, 3)}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
