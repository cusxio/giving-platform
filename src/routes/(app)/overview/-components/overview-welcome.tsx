import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { CalendarIcon, HeartIcon, PieIcon, SparkleIcon, TrendIcon } from '#/components/icons'
import { funds } from '#/core/brand'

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
      className="card flex flex-col items-center gap-6 px-5 pt-8 pb-5 text-center"
    >
      <span aria-hidden className="grid size-14 place-items-center rounded-full bg-well">
        <SparkleIcon size={26} />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-display text-balance" id={id}>
          {(firstName ?? '') === '' ? 'Welcome' : `Welcome, ${firstName}`}
        </h1>
        <p className="text-balance text-fg-secondary">
          You don&apos;t have any gifts yet. Once you make your first gift, your overview will
          appear here.
        </p>
      </div>
      <ul aria-label="What your overview will show" className="well rows w-full px-4 text-left">
        {shows.map(({ Icon, words }) => (
          <li className="flex min-h-12 items-center gap-3 text-fg-secondary" key={words}>
            <Icon className="shrink-0 text-fg-label" />
            {words}
          </li>
        ))}
      </ul>
      <Link className="btn main w-full" to="/">
        <HeartIcon />
        Make your first gift
      </Link>
    </section>
  )
}
