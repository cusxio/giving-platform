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
        props.tone === 'up' ? 'bg-went-tint text-went' : 'bg-missed-tint text-missed',
      )}
    >
      <Icon size={12} strokeWidth={2} />
    </span>
  )
}

/** The headline figures in a row of tiles that wrap on a narrow screen. */
export function KpiTiles(props: { kpis: readonly Kpi[]; minWidth: 220 | 240 }) {
  return (
    <dl
      className={cx(
        'grid gap-4',
        props.minWidth === 240
          ? 'grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))]'
          : 'grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))]',
      )}
    >
      {props.kpis.map((kpi, index) => (
        <div
          className="flex animate-rise flex-col gap-2.5 rounded-card border border-hairline bg-surface px-6 py-5.5"
          key={kpi.label}
          style={{ animationDelay: `${(40 + index * 40).toString()}ms` }}
        >
          <dt className="text-[14px] text-fg-secondary">{kpi.label}</dt>
          <dd className="text-[28px] leading-[1.1] font-medium tracking-[-0.03em] tabular-nums lg:text-[30px]">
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
