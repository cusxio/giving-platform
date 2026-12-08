import { Link } from '@tanstack/react-router'

import { RepeatIcon } from '#/components/icons'
import type { Overview } from '#/modules/history'
import { centsOf } from '#/routes/-hooks/give-amounts'

import { dayMonth, money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'

import { closedFundsNote } from './overview-words'

/** The last gift that went through, and the way back to Give with its amounts filled in. */
export function AgainRow(props: { gift: NonNullable<Overview['giveAgain']>; hidden: boolean }) {
  const { gift, hidden } = props
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  const parts = [...gift.items].sort((a, b) => b.amount - a.amount)
  const note = closedFundsNote(gift.items)
  return (
    <>
      <Link className="card lr" data-act="again" state={{ giveFill: centsOf(gift.give) }} to="/">
        <span className="grow">
          <span className="lbl">Your last gift · {dayMonth.format(gift.date)}</span>
          <b className="text-title">Give the same again</b>
          <span className="bd">
            {parts.map((part) => (
              <span key={part.fundName}>
                <FundInk className="dot" fundName={part.fundName} />
                {part.fundName}
                {hidden ? '' : ` ${money(part.amount, false)}`}
              </span>
            ))}
          </span>
        </span>
        <span className="lr-amt">{money(gift.amount, hidden)}</span>
        <span aria-hidden className="lr-ic">
          <RepeatIcon size={16} />
        </span>
      </Link>
      {note !== null && (
        <p className="px-1 pt-2 text-small text-pretty text-fg-secondary">{note}</p>
      )}
    </>
  )
}
