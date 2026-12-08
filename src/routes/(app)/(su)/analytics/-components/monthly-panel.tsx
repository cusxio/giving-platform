import { useState } from 'react'

import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { useScrub } from '../-hooks/use-scrub'

import { Card, Dot } from './card'
import {
  TONE_TEXT,
  changeText,
  compactMoney,
  fundColor,
  money,
  monthYearText,
  partialMonthsNote,
  rangeText,
  shortMonth,
} from './format'
import { niceTop } from './pace'
import { monthBars } from './period-readouts'

const pct = (value: number) => `${value.toFixed(2)}%`

const AXIS = 'absolute left-0 text-label font-normal tracking-normal text-fg-label'

/** Each month's money stacked by fund, with a tick at the same month last year. */
export function MonthlyPanel(props: {
  data: Pick<Analytics, 'monthly' | 'monthlyLastYear' | 'period'>
  hidden: boolean
}) {
  const { data, hidden } = props
  const bars = monthBars(data)
  const [picked, setPicked] = useState(bars.length - 1)
  const scrub = useScrub(bars.length, setPicked)
  const top = niceTop(Math.max(0, ...bars.flatMap((bar) => [bar.total, bar.prior])))
  const band = 100 / bars.length
  const barWidth = Math.min(band * 0.56, 7)
  const overhang = Math.min(band * 0.12, 1.2)
  const height = (value: number) => (value / top) * 100
  const multiYear = data.period.start.slice(0, 4) !== data.period.end.slice(0, 4)
  const every = Math.ceil(bars.length / 12)
  const fundNames = bars[0]?.funds.map((fund) => fund.fundName) ?? []
  const shown = bars[picked] ?? bars.at(-1)
  const shownChange = shown && changeText(shown.total, shown.prior)
  const note = partialMonthsNote(data.period)
  const columns = { gridTemplateColumns: `repeat(${bars.length.toString()}, minmax(0, 1fr))` }

  return (
    <Card aria-labelledby="monthly-title" className="flex flex-col gap-5 px-6 pt-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-1.5">
          <h2 className="text-title" id="monthly-title">
            Received each month, by fund
          </h2>
          <p className="text-fg-secondary">
            Tick: the same month last year. Pick a month to read it.
          </p>
        </div>
        {shown && shownChange && (
          <div aria-live="polite" className="flex min-w-0 flex-col items-end gap-0.5 text-right">
            <span className="text-small text-fg-label">{monthYearText(shown.month)}</span>
            <span className="text-figure tabular-nums">{money(shown.total, hidden)}</span>
            <span className={cx('text-small', TONE_TEXT[shownChange.tone])}>
              {shownChange.tone === 'flat' || shown.prior === 0
                ? shownChange.text
                : `${shownChange.text} on ${money(shown.prior, hidden)}`}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="relative h-60">
          {!hidden &&
            [top, top / 2].map((value) => (
              <span
                aria-hidden
                className={cx(AXIS, '-translate-y-1/2')}
                key={value}
                style={{ top: pct(100 - height(value)) }}
              >
                {compactMoney(value, false)}
              </span>
            ))}
          <span aria-hidden className={cx(AXIS, 'bottom-0 -translate-y-1/3')}>
            0
          </span>
          <svg
            aria-label={`Money received each month by fund, ${rangeText(data.period)}, with the same month last year as a tick.${hidden ? ' Amounts are hidden.' : ''}`}
            className="month-bars absolute inset-y-0 left-13 h-full w-[calc(100%-52px)] overflow-visible"
            data-scrubbing={scrub.scrubbing || undefined}
          >
            {[0, 50, 100].map((at) => (
              <line
                key={at}
                stroke="var(--color-hairline)"
                x1="0"
                x2="100%"
                y1={pct(at)}
                y2={pct(at)}
              />
            ))}
            <rect
              fill="var(--color-fg)"
              fillOpacity={0.035}
              height="100%"
              rx="12"
              width={pct(band * 0.84)}
              x={pct(picked * band + band * 0.08)}
              y="0"
            />
            {bars.map((bar, index) => {
              const x = index * band + (band - barWidth) / 2
              let base = 0
              return (
                <g key={bar.month} opacity={index === picked ? 1 : 0.78}>
                  {bar.funds.map((fund) => {
                    const y = 100 - height(base + fund.amount)
                    base += fund.amount
                    return fund.amount > 0 ? (
                      <rect
                        fill={fundColor(fund.fundName)}
                        height={pct(height(fund.amount))}
                        key={fund.fundName}
                        rx="2"
                        stroke="var(--color-surface)"
                        width={pct(barWidth)}
                        x={pct(x)}
                        y={pct(y)}
                      />
                    ) : null
                  })}
                  <line
                    stroke="var(--color-link)"
                    strokeLinecap="round"
                    strokeWidth={2.5}
                    x1={pct(x - overhang)}
                    x2={pct(x + barWidth + overhang)}
                    y1={pct(100 - height(bar.prior))}
                    y2={pct(100 - height(bar.prior))}
                  />
                </g>
              )
            })}
          </svg>
          <div
            className="absolute inset-y-0 right-0 left-13 grid touch-pan-y"
            style={columns}
            {...scrub.handlers}
          >
            {bars.map((bar, index) => {
              const change = changeText(bar.total, bar.prior)
              return (
                <button
                  aria-label={`${monthYearText(bar.month)}, ${money(bar.total, hidden)}. Same month last year ${money(bar.prior, hidden)}, ${change.text.toLowerCase()}.`}
                  aria-pressed={index === picked}
                  className="h-full min-w-0 rounded-item transition-colors duration-160 active:bg-hover"
                  key={bar.month}
                  onClick={() => {
                    setPicked(index)
                  }}
                  onMouseEnter={() => {
                    setPicked(index)
                  }}
                  type="button"
                />
              )
            })}
          </div>
        </div>
        <div
          aria-hidden
          className="ml-13 grid text-center text-label font-normal tracking-normal text-fg-label"
          style={columns}
        >
          {bars.map((bar, index) => {
            const month = Number(bar.month.slice(5, 7))
            const year = multiYear && month === 1 ? bar.month.slice(0, 4) : null
            const name = shortMonth(month)
            return (
              <span className={cx(index === picked && 'font-medium text-fg')} key={bar.month}>
                {(index % every === 0 || index === picked) &&
                  (year ?? (
                    <>
                      <span className="sm:hidden">{name.slice(0, 1)}</span>
                      <span className="max-sm:hidden">{name}</span>
                    </>
                  ))}
              </span>
            )
          })}
        </div>
      </div>

      {shown && (
        <ul
          aria-label={`${monthYearText(shown.month)} by fund`}
          className="grid grid-cols-[repeat(auto-fit,minmax(min(216px,100%),1fr))] gap-2"
        >
          {shown.funds.map((fund) => (
            <li
              className="flex h-11 items-center justify-between gap-3 rounded-item bg-well px-4 text-small"
              key={fund.fundName}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Dot color={fundColor(fund.fundName)} />
                <span className="truncate">{fund.fundName}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {money(fund.amount, hidden)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="-mx-6 flex flex-wrap items-center gap-x-4 gap-y-2 px-6 pt-4 pb-5 text-small text-fg-secondary rule-t">
        {fundNames.map((name) => (
          <span className="flex items-center gap-2" key={name}>
            <Dot color={fundColor(name)} />
            {name}
          </span>
        ))}
        <span className="flex items-center gap-2">
          <span aria-hidden className="w-4 rounded-full border-t-[2.5px] border-link" />
          Same month last year
        </span>
        {note !== '' && <span className="text-fg-label">{note}</span>}
      </div>
    </Card>
  )
}
