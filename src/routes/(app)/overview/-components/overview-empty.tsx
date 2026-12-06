import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { CalendarIcon, HeartIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'

import { OverviewCard } from './overview-card'

/** A year without a gift yet, for a donor who gave in other years. */
export function OverviewEmpty(props: { year: number }) {
  const { year } = props
  const id = useId()
  return (
    <OverviewCard
      aria-labelledby={id}
      className="flex flex-col items-center gap-4 px-5 py-12 text-center"
      delay={40}
    >
      <span
        aria-hidden
        className="flex size-14 animate-pop items-center justify-center rounded-full bg-well"
      >
        <CalendarIcon size={26} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-title" id={id}>
          No gifts yet in {year}
        </h2>
        <p className="text-balance text-fg-secondary">
          Your overview will fill in once you make your first gift of the year.
        </p>
      </div>
      <Link className={buttonVariants.main} to="/">
        <HeartIcon />
        Give
      </Link>
    </OverviewCard>
  )
}
