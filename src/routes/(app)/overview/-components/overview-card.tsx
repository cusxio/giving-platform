import type { ComponentProps } from 'react'

import { cx } from '#/styles/cx'

interface OverviewCardProps extends ComponentProps<'section'> {
  /** Staggers the card's rise after the ones above it. */
  delay: number
}

/** A card of the overview. It rises into place, `delay` after the page starts. */
export function OverviewCard(props: OverviewCardProps) {
  const { className, delay, style, ...rest } = props
  return (
    <section
      className={cx(
        'min-w-0 animate-rise rounded-card border border-hairline bg-surface',
        className,
      )}
      style={{ animationDelay: `${delay.toString()}ms`, ...style }}
      {...rest}
    />
  )
}
