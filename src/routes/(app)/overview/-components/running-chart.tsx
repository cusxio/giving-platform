import type { ChartCurve } from '@tanstack/charts'
import { areaY, defineChart, dot, lineY, ruleY } from '@tanstack/charts'
import { crosshair } from '@tanstack/charts/crosshair'
import { motion } from '@tanstack/charts/motion'
import { Chart } from '@tanstack/charts/react/core'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { tooltip } from '@tanstack/charts/tooltip'
import { useMemo } from 'react'

import { TZDate, clientTz } from '#/core/date'
import type { Overview } from '#/modules/history'

import { dayMonth, money } from '../../-components/format'

type Running = Extract<Overview['hero'], { kind: 'year' }>['running']

interface Day {
  day: number
  total: number
  year: number
}

/** A gift is a step up: across to the next day, then up to its total. The area's floor is flat. */
const stepAfter: ChartCurve = {
  area: (top, bottom) => {
    const [first] = bottom
    const last = bottom.at(-1)
    return first && last
      ? `${stepAfter.line(top)}L${last[0]},${last[1]}L${first[0]},${first[1]}Z`
      : ''
  },
  line: (points) =>
    points.reduce((path, [x, y], i) => (i === 0 ? `M${x},${y}` : `${path}H${x}V${y}`), ''),
}

/** The running total on each day from the first to `last`, from the steps the server sends. */
function daily(steps: readonly { day: number; total: number }[], last: number, year: number) {
  const days: Day[] = []
  let at = 0
  let total = 0
  for (let day = 0; day <= last; day += 1) {
    while (at < steps.length && (steps[at]?.day ?? Infinity) <= day) {
      total = steps[at]?.total ?? total
      at += 1
    }
    days.push({ day, total, year })
  }
  return days
}

const THIS_YEAR = 'var(--color-fg)'
const LAST_YEAR = 'var(--color-fg-faint)'
const FILL = 'overview-fill'
const renderer = motion({ initial: false })

interface RunningChartProps {
  ariaLabel: string
  grid: readonly number[]
  height: number
  hidden: boolean
  running: Running
  top: number
  year: number
}

/**
 * The year's total as it grew, beside the year before. Only the tooltip moves: it glides 120ms
 * between days while the lines stay still.
 */
export function RunningChart(props: RunningChartProps) {
  const { ariaLabel, grid, height, hidden, running, top, year } = props

  const definition = useMemo(() => {
    const now = daily(running.thisYear, running.today ?? running.days - 1, year)
    const before = running.lastYear ? daily(running.lastYear, running.days - 1, year - 1) : []
    const today = running.today === null ? [] : now.slice(-1)
    const dayTitle = (day: number) => dayMonth.format(new TZDate(year, 0, 1 + day, clientTz))

    return defineChart({
      focus: 'group-x',
      gradients: [
        {
          id: FILL,
          stops: [
            { color: '#fff', offset: 0, opacity: 0.14 },
            { color: '#fff', offset: 1, opacity: 0 },
          ],
          x1: 0,
          x2: 0,
          y1: 0,
          y2: 1,
        },
      ],
      guides: false,
      margin: 0,
      marks: [
        ruleY(grid, { stroke: 'var(--color-hairline)' }),
        ruleY([0], { stroke: 'var(--color-hairline-strong)' }),
        lineY(before, {
          curve: stepAfter,
          stroke: LAST_YEAR,
          strokeDasharray: '3 4',
          strokeWidth: 1.5,
          x: 'day',
          y: 'total',
          z: 'year',
        }),
        areaY(now, {
          curve: stepAfter,
          fill: `url(#${FILL})`,
          x: 'day',
          y1: 0,
          y2: 'total',
          z: 'year',
        }),
        lineY(now, {
          curve: stepAfter,
          stroke: THIS_YEAR,
          strokeWidth: 2,
          x: 'day',
          y: 'total',
          z: 'year',
        }),
        dot(today, { fill: '#fff', fillOpacity: 0.14, r: 10, x: 'day', y: 'total', z: 'year' }),
        dot(today, { fill: THIS_YEAR, r: 5, x: 'day', y: 'total', z: 'year' }),
        crosshair({ stroke: 'var(--color-hairline-strong)', strokeWidth: 1, x: true, y: false }),
      ],
      maxFocusDistance: Number.POSITIVE_INFINITY,
      motion: false,
      scales: {
        x: { scale: scaleLinear().domain([0, running.days - 1]) },
        y: { scale: scaleLinear().domain([0, top]) },
      },
      tooltip: {
        anchor: { x: 'value', y: 'plot-top' },
        className: 'ov-tip',
        content: (points) => ({
          rows: [year, year - 1].flatMap((shown) => {
            const point = points.find((candidate) => candidate.datum.year === shown)
            return point
              ? [
                  {
                    color: shown === year ? THIS_YEAR : LAST_YEAR,
                    label: String(shown),
                    value: money(point.datum.total, hidden),
                  },
                ]
              : []
          }),
          title: dayTitle(points[0]?.datum.day ?? 0),
        }),
        motion: { duration: 120, type: 'tween' },
        placement: ['bottom', 'bottom-right', 'bottom-left'],
        use: tooltip,
      },
    })
  }, [grid, hidden, running, top, year])

  return (
    <div
      className="contents"
      onPointerUp={(event) => {
        // A finger that lifts leaves the readout, as the prototype's does. The chart clears on pointercancel.
        if (event.pointerType !== 'mouse') {
          event.target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }))
        }
      }}
    >
      <Chart ariaLabel={ariaLabel} definition={definition} height={height} renderer={renderer} />
    </div>
  )
}
