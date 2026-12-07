import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { CalendarIcon, HeartIcon, PieIcon, SparkleIcon, TrendIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { funds } from '#/core/brand'
import { cx } from '#/styles/cx'

import { listFunds } from '../../-components/format'

const fundNames = listFunds(funds.map((fund) => fund.charAt(0).toUpperCase() + fund.slice(1)))

const shows = [
  { Icon: TrendIcon, words: 'How much you have given this year, against last year' },
  { Icon: PieIcon, words: `How your gifts split across ${fundNames}` },
  { Icon: CalendarIcon, words: 'The months you gave, and your recent gifts' },
]

/** The overview before a first gift goes through: what it will show, and the way to give. */
export function OverviewWelcome(props: { firstName: string | null }) {
  const { firstName } = props
  const id = useId()

  return (
    <section
      aria-labelledby={id}
      className="flex animate-rise flex-col items-center gap-6 rounded-card border border-hairline bg-surface px-5 pt-8 pb-5 text-center lg:px-8 lg:pt-10 lg:pb-8"
      style={{ animationDelay: '40ms' }}
    >
      <span
        aria-hidden
        className="flex size-14 animate-pop items-center justify-center rounded-full bg-well"
      >
        <SparkleIcon size={26} />
      </span>
      <div className="flex flex-col gap-2.5">
        <h1 className="text-display tracking-[-0.025em]" id={id}>
          {(firstName ?? '') === '' ? 'Welcome' : `Welcome, ${firstName}`}
        </h1>
        <p className="text-balance text-fg-secondary">
          You don&apos;t have any gifts yet. Once you make your first gift, your overview will
          appear here.
        </p>
      </div>
      <ul
        aria-label="What your overview will show"
        className="flex w-full flex-col rounded-well bg-well px-4 py-1.5 text-left text-[14px] text-fg-chip"
      >
        {shows.map(({ Icon, words }, index) => (
          <li
            className={cx(
              'flex min-h-12 items-center gap-3',
              index > 0 && 'border-t border-hairline',
            )}
            key={words}
          >
            <Icon className="shrink-0 text-fg-label" />
            {words}
          </li>
        ))}
      </ul>
      <Link className={cx(buttonVariants.main, 'w-full')} to="/">
        <HeartIcon />
        Make your first gift
      </Link>
    </section>
  )
}
