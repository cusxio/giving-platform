import { ArrowDownIcon, ArrowUpIcon } from '#/components/icons'
import { cx } from '#/styles/cx'

import type { Tone } from './format'
import { TONE_TEXT } from './format'

export interface Kpi {
  /** Against last year, with an arrow when it moved. */
  readonly change?: { readonly text: string; readonly tone: Tone }
  readonly label: string
  readonly note?: string
  readonly value: string
}

function Arrow(props: { tone: Tone }) {
  if (props.tone === 'flat') {
    return null
  }
  const Icon = props.tone === 'up' ? ArrowUpIcon : ArrowDownIcon
  return (
    <span
      aria-hidden
      className={cx(
        'flex size-5 shrink-0 items-center justify-center rounded-full',
        props.tone === 'up' ? 'bg-went-tint text-went' : 'bg-error/16 text-error',
      )}
    >
      <Icon size={12} strokeWidth={2} />
    </span>
  )
}

/**
 * Past this many characters, as `RM 1,234,567`, a display-size figure outgrows a tile four to a row
 * at 1280.
 */
const DISPLAY_MAX = 10

/**
 * The headline figures in a row of tiles that wrap on a narrow screen. One long figure steps the
 * whole row down a size, so the row keeps one hierarchy.
 */
export function KpiTiles(props: { kpis: readonly Kpi[]; minWidth: 220 | 240 }) {
  const long = props.kpis.some((kpi) => kpi.value.length > DISPLAY_MAX)
  return (
    <dl
      className={cx(
        'grid gap-4',
        props.minWidth === 240
          ? 'grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))]'
          : 'grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))]',
      )}
    >
      {props.kpis.map((kpi) => (
        <div className="card flex min-w-0 flex-col gap-3 px-6 py-6" key={kpi.label}>
          <dt className="text-small text-fg-secondary">{kpi.label}</dt>
          <dd
            className={cx(long ? 'text-figure' : 'text-display', 'whitespace-nowrap tabular-nums')}
          >
            {kpi.value}
          </dd>
          <dd className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-small text-fg-label tabular-nums">
            {kpi.change && (
              <>
                <Arrow tone={kpi.change.tone} />
                <span
                  className={cx(
                    kpi.note === undefined ? '' : 'font-medium',
                    TONE_TEXT[kpi.change.tone],
                  )}
                >
                  {kpi.change.text}
                </span>
              </>
            )}
            {kpi.note !== undefined && <span>{kpi.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
