import { areaY, defineChart, dot, lineY, ruleX, ruleY } from '@tanstack/charts'
import { Chart } from '@tanstack/charts/react'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { tooltip } from '@tanstack/charts/tooltip'
import { useMemo } from 'react'

import { TZDate, clientTz } from '#/core/date'

import { dayMonth, money } from '../../-components/format'

import { LAST_YEAR, PICKED_YEAR, THIS_YEAR, daysIn, paceStyle } from './pace'

interface DayTotal {
  day: number
  total: number
  year: number
}

const toRows = (totals: readonly number[], year: number): DayTotal[] =>
  totals.map((total, day) => ({ day, total, year }))

const AREA = 'overview-area'

/** This year's area fades from a faint white at the line to nothing at the floor. */
const area = (opacity: number) => ({
  id: AREA,
  stops: [
    { color: THIS_YEAR, offset: 0, opacity },
    { color: THIS_YEAR, offset: 1, opacity: 0 },
  ],
  x1: 0,
  x2: 0,
  y1: 0,
  y2: 1,
})

/**
 * The plot fills the whole surface, with no axes of the chart's own: the hero lays its amount
 * and month labels over it, so the chart and the labels share one box.
 */
function frame(year: number, top: number) {
  return {
    guides: false,
    margin: 0,
    scales: {
      x: { scale: scaleLinear().domain([0, daysIn(year) - 1]) },
      y: { scale: scaleLinear().domain([0, top]) },
    },
  }
}

const grid = (top: number) => ruleY([0, top / 2, top], { stroke: 'var(--color-hairline)' })

const todayRule = (today: number | null) =>
  ruleX(today === null ? [] : [today], { stroke: 'var(--color-grabber)', strokeDasharray: '2 4' })

/** A dot on a line with a soft ring around it. */
const marker = (at: DayTotal | undefined, color: string) => [
  dot(at ? [at] : [], { fill: color, fillOpacity: 0.16, r: 10, x: 'day', y: 'total', z: 'year' }),
  dot(at ? [at] : [], { fill: color, r: 5, x: 'day', y: 'total', z: 'year' }),
]

const dayTitle = (year: number, day: number) =>
  dayMonth.format(new TZDate(year, 0, 1 + day, clientTz))

const surface = '[&_.ts-chart:focus:not(:focus-visible)]:outline-none [&_svg]:overflow-visible'

interface YearChartProps {
  ariaLabel: string
  lastYear: readonly number[] | null
  privacyMode: boolean
  thisYear: readonly number[]
  today: number | null
  top: number
  year: number
}

export function YearChart(props: YearChartProps) {
  const { ariaLabel, lastYear, privacyMode, thisYear, today, top, year } = props

  const definition = useMemo(() => {
    const current = toRows(thisYear, year)
    const previous = lastYear ? toRows(lastYear, year - 1) : []

    return defineChart({
      ...frame(year, top),
      focus: 'group-x',
      gradients: [area(0.14)],
      marks: [
        grid(top),
        areaY(current, { fill: `url(#${AREA})`, x: 'day', y1: 0, y2: 'total', z: 'year' }),
        lineY(previous, {
          stroke: LAST_YEAR,
          strokeDasharray: '5 5',
          strokeWidth: 1.75,
          x: 'day',
          y: 'total',
          z: 'year',
        }),
        todayRule(today),
        lineY(current, { stroke: THIS_YEAR, strokeWidth: 2.25, x: 'day', y: 'total', z: 'year' }),
        ...marker(today === null ? undefined : current.at(-1), THIS_YEAR),
      ],
      tooltip: {
        content: (points) => ({
          rows: [year, year - 1].flatMap((shown) => {
            const point = points.find((candidate) => candidate.datum.year === shown)
            return point
              ? [
                  {
                    color: shown === year ? THIS_YEAR : LAST_YEAR,
                    label: String(shown),
                    value: money(point.datum.total, privacyMode),
                  },
                ]
              : []
          }),
          title: dayTitle(year, points[0]?.datum.day ?? 0),
        }),
        use: tooltip,
      },
    })
  }, [lastYear, privacyMode, thisYear, today, top, year])

  return (
    <Chart
      ariaLabel={ariaLabel}
      aspectRatio={2}
      className={surface}
      definition={definition}
      initialWidth={640}
    />
  )
}

interface PaceChartProps {
  ariaLabel: string
  currentYear: number
  picked: number
  privacyMode: boolean
  today: number
  top: number
  /** Newest first, each on the current year's calendar. */
  years: readonly { runningTotals: readonly number[]; year: number }[]
}

export function PaceChart(props: PaceChartProps) {
  const { ariaLabel, currentYear, picked, privacyMode, today, top, years } = props

  const definition = useMemo(() => {
    // oxlint-disable-next-line unicorn/no-array-reverse -- Avoid toReversed until the runtime lib supports it.
    const oldestFirst = years.filter((row) => row.year !== picked).reverse()
    const pickedLast = [...oldestFirst, ...years.filter((row) => row.year === picked)]
    const atToday = (year: number): DayTotal | undefined => {
      const total = years.find((row) => row.year === year)?.runningTotals[today]
      return total === undefined ? undefined : { day: today, total, year }
    }
    const current = years.find((row) => row.year === currentYear)

    return defineChart({
      ...frame(currentYear, top),
      focus: 'group-x',
      gradients: [area(0.1)],
      marks: [
        grid(top),
        areaY(current ? toRows(current.runningTotals, currentYear) : [], {
          fill: `url(#${AREA})`,
          x: 'day',
          y1: 0,
          y2: 'total',
          z: 'year',
        }),
        todayRule(today),
        ...pickedLast.map(({ runningTotals, year }) => {
          const style = paceStyle(year, currentYear, picked)
          return lineY(toRows(runningTotals, year), {
            stroke: style.color,
            strokeOpacity: style.opacity,
            strokeWidth: style.width,
            ...(style.dashed ? { strokeDasharray: '5 5' } : {}),
            x: 'day',
            y: 'total',
            z: 'year',
          })
        }),
        ...marker(picked === currentYear ? undefined : atToday(picked), PICKED_YEAR),
        ...marker(atToday(currentYear), THIS_YEAR),
      ],
      tooltip: {
        content: (points) => ({
          rows: years.flatMap(({ year }) => {
            const point = points.find((candidate) => candidate.datum.year === year)
            return point
              ? [
                  {
                    color: paceStyle(year, currentYear, picked).color,
                    label: String(year),
                    value: money(point.datum.total, privacyMode),
                  },
                ]
              : []
          }),
          title: dayTitle(currentYear, points[0]?.datum.day ?? 0),
        }),
        use: tooltip,
      },
    })
  }, [currentYear, picked, privacyMode, today, top, years])

  return (
    <Chart
      ariaLabel={ariaLabel}
      aspectRatio={2}
      className={surface}
      definition={definition}
      initialWidth={640}
    />
  )
}
