import type { PointerEvent } from 'react'
import { useRef, useState } from 'react'

import type { Overview } from '#/modules/history'
import { fundOf } from '#/modules/history'
import { cx } from '#/styles/cx'

import { money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'

import { MONTHS, barsLabel, inkOf } from './overview-words'

type YearHero = Extract<Overview['hero'], { kind: 'year' }>

/** A finger has to move this far sideways before it reads the months instead of tapping one. */
const SCRUB_START_PX = 10
/** A click this soon after a scrub ends is the scrub's own release, not a tap. */
const SCRUB_CLICK_MS = 300

interface Scrub {
  readonly id: number
  readonly x0: number
  on: boolean
}

interface MonthBarsProps {
  hero: YearHero
  hidden: boolean
  month: number | null
  onMonth: (month: number | null) => void
}

/**
 * Twelve months, each split by fund, with last year's same month as a tick. A tap picks a month and
 * the key reads it; a finger moved sideways reads each month in turn.
 */
export function MonthBars(props: MonthBarsProps) {
  const { hero, hidden, month, onMonth } = props
  const { months, year } = hero
  const group = useRef<HTMLFieldSetElement>(null)
  const scrub = useRef<Scrub | null>(null)
  const scrubEnded = useRef(Number.NEGATIVE_INFINITY)
  const [scrubbing, setScrubbing] = useState(false)
  const peak = Math.max(1, ...months.map((bar) => Math.max(bar.total, bar.prior ?? 0))) * 1.06
  const picked = months.find((bar) => bar.month === month && bar.total > 0)
  const hasLastYear = hero.against !== null

  const end = (event: PointerEvent) => {
    if (scrub.current?.id !== event.pointerId) {
      return
    }
    if (scrub.current.on) {
      scrubEnded.current = performance.now()
      setScrubbing(false)
    }
    scrub.current = null
  }

  return (
    <>
      <fieldset
        aria-label={barsLabel(year, hasLastYear)}
        className="ov-scrub"
        onPointerCancel={end}
        onPointerDown={(event) => {
          scrub.current = { id: event.pointerId, on: false, x0: event.clientX }
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            end(event)
          }
        }}
        onPointerMove={(event) => {
          const held = scrub.current
          if (held?.id !== event.pointerId) {
            return
          }
          if (!held.on && Math.abs(event.clientX - held.x0) >= SCRUB_START_PX) {
            held.on = true
            setScrubbing(true)
          }
          if (!held.on) {
            return
          }
          const nearest = nearestBar(group.current, event.clientX)
          if (nearest !== null && nearest !== month) {
            onMonth(nearest)
          }
        }}
        onPointerUp={end}
        ref={group}
      >
        <div className={cx('bars ov-bars', scrubbing && 'scrubbing')}>
          {months.map((bar) => (
            <button
              aria-label={`${MONTHS[bar.month] ?? ''} ${year}`}
              aria-pressed={bar === picked}
              data-act="ov-month"
              data-v={bar.month}
              disabled={bar.total === 0}
              key={bar.month}
              onClick={() => {
                if (performance.now() - scrubEnded.current < SCRUB_CLICK_MS) {
                  return
                }
                onMonth(bar === picked ? null : bar.month)
              }}
              type="button"
            >
              <span className="stack-col">
                {bar.prior !== null && (
                  <i
                    className="tick"
                    style={{ bottom: `${((bar.prior / peak) * 100).toFixed(1)}%` }}
                  />
                )}
                {bar.funds.map((fund) => (
                  <i
                    className={inkOf(fund.fundName)}
                    key={fund.fundName}
                    style={{ height: `${((fund.amount / peak) * 100).toFixed(2)}%` }}
                  />
                ))}
              </span>
              <small>{MONTHS[bar.month]?.[0]}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite" className="legend">
        {picked ? (
          <>
            <span>
              <b>
                {MONTHS[picked.month]} {year}
              </b>
            </span>
            {picked.funds.map((fund) => (
              <span key={fund.fundName}>
                <FundInk className="dot" fundName={fund.fundName} />
                {fund.fundName} {money(fund.amount, hidden)}
              </span>
            ))}
            {picked.prior !== null && (
              <span>
                <i />
                {picked.running ? 'Same days of ' : ''}
                {MONTHS[picked.month]} {year - 1}: {money(picked.prior, hidden)}
              </span>
            )}
          </>
        ) : (
          <>
            {usedFunds(months).map((fundName) => (
              <span key={fundName}>
                <FundInk className="dot" fundName={fundName} />
                {fundName}
              </span>
            ))}
            {hasLastYear && (
              <span>
                <i />
                Same month in {year - 1}
              </span>
            )}
          </>
        )}
      </div>
    </>
  )
}

const STACK = ['tithe', 'offering', 'mission', 'future']
const stackRank = (fundName: string) => {
  const at = STACK.indexOf(fundOf(fundName) ?? '')
  return at === -1 ? STACK.length : at
}

/** Every fund given to in the year, in the order the bars stack them. */
function usedFunds(months: YearHero['months']) {
  const names = [...new Set(months.flatMap((bar) => bar.funds.map((fund) => fund.fundName)))]
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  return names.sort((a, b) => stackRank(a) - stackRank(b) || a.localeCompare(b))
}

/** The month of the enabled bar whose centre is nearest `x`. */
function nearestBar(group: HTMLElement | null, x: number) {
  let nearest: { distance: number; month: number } | null = null
  for (const bar of group?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []) {
    const box = bar.getBoundingClientRect()
    const distance = Math.abs(x - (box.left + box.width / 2))
    if (nearest === null || distance < nearest.distance) {
      nearest = { distance, month: Number(bar.dataset.v) }
    }
  }
  return nearest?.month ?? null
}
