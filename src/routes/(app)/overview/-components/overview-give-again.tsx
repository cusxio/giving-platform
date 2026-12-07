import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { RepeatIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import type { Overview } from '#/modules/history'
import { cx } from '#/styles/cx'

import { dayMonthYear, money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'

import { OverviewCard } from './overview-card'
import { closedFundsNote } from './overview-text'

interface OverviewGiveAgainProps {
  className?: string
  gift: NonNullable<Overview['giveAgain']>
  privacyMode: boolean
}

export function OverviewGiveAgain(props: OverviewGiveAgainProps) {
  const { className, gift, privacyMode } = props
  const id = useId()
  const note = closedFundsNote(gift.items)

  return (
    <OverviewCard
      aria-labelledby={id}
      className={cx('flex flex-col gap-3.5 p-4 lg:p-5', className)}
      delay={80}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-label text-fg-label uppercase" id={id}>
          Your last gift · {dayMonthYear.format(gift.date)}
        </h2>
        <span className="font-medium tabular-nums">{money(gift.amount, privacyMode)}</span>
      </div>
      <ul aria-label="Last gift" className="flex flex-wrap gap-1.5">
        {gift.items.map((item) => (
          <li
            className="flex h-7 items-center gap-1.5 rounded-full bg-well px-2.5 text-small text-fg-chip"
            key={item.fundName}
          >
            <FundInk className="size-2" fundName={item.fundName} />
            {item.fundName} {money(item.amount, privacyMode)}
          </li>
        ))}
      </ul>
      {note !== null && <p className="text-small text-pretty text-fg-secondary">{note}</p>}
      <Link className={buttonVariants.second} search={gift.give} to="/">
        <RepeatIcon />
        Give the same again
      </Link>
    </OverviewCard>
  )
}
