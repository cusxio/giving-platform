import type { ComponentProps, ReactNode } from 'react'

import { cx } from '#/styles/cx'

/** A card of the analytics pages. */
export function Card(props: ComponentProps<'section'>) {
  const { className, ...rest } = props
  return (
    <section
      className={cx('min-w-0 rounded-card border border-hairline bg-surface', className)}
      {...rest}
    />
  )
}

/** A column heading: small, upper case and spaced. */
export const TH = 'px-4 py-2.5 text-label font-medium text-fg-label uppercase'

/** The note under a card's table, across the card's full width. */
export function CardNote(props: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cx(
        'border-t border-hairline px-6 pt-3.5 pb-4.5 text-small text-pretty text-fg-label',
        props.className,
      )}
    >
      {props.children}
    </p>
  )
}

/** A fund's or an outcome's colour as a small dot. */
export function Dot(props: { color: string }) {
  return (
    <span
      aria-hidden
      className="size-2 shrink-0 rounded-full"
      style={{ backgroundColor: props.color }}
    />
  )
}

/** A share of a whole as a thin bar, beside the figure it draws. */
export function ShareBar(props: { color: string; share: number }) {
  const share = Math.min(1, Math.max(0, props.share))
  return (
    <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-well">
      <span
        className="block h-full origin-left rounded-full"
        style={{ backgroundColor: props.color, transform: `scaleX(${share.toString()})` }}
      />
    </span>
  )
}
