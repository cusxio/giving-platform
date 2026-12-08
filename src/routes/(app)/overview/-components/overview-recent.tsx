import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { Badge, STATUS_BADGE } from '#/components/ui/badge'
import type { Overview } from '#/modules/history'
import { cx } from '#/styles/cx'

import { dayMonthYear, listFunds, money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'
import { GIFT_STATUS } from '../../-components/gift-status'

import { OverviewCard } from './overview-card'

type Gift = Overview['recent'][number]

interface OverviewRecentProps {
  className?: string
  privacyMode: boolean
  recent: Overview['recent']
}

export function OverviewRecent(props: OverviewRecentProps) {
  const { className, privacyMode, recent } = props
  const id = useId()

  return (
    <OverviewCard
      aria-labelledby={id}
      className={cx('flex flex-col overflow-hidden', className)}
      delay={200}
    >
      <h2 className="px-5 pt-4.5 pb-1.5 text-title lg:px-6 lg:pt-6 lg:pb-2" id={id}>
        Recent gifts
      </h2>
      <ul className="flex flex-col">
        {recent.map((gift, index) => (
          <li className={cx(index > 0 && 'border-t border-hairline')} key={gift.id}>
            <RecentRow gift={gift} privacyMode={privacyMode} />
          </li>
        ))}
      </ul>
      <Link
        className="flex h-13 items-center justify-center border-t border-hairline font-medium"
        to="/transactions"
      >
        See all gifts
      </Link>
    </OverviewCard>
  )
}

function RecentRow(props: { gift: Gift; privacyMode: boolean }) {
  const { gift, privacyMode } = props
  const status = gift.status === 'success' ? null : GIFT_STATUS[gift.status]
  const title = gift.funds.length > 0 ? listFunds(gift.funds) : 'Gift'
  const date = dayMonthYear.format(gift.createdAt)
  const amount = money(gift.amount, privacyMode)

  return (
    <Link
      aria-label={[date, title, amount, status && STATUS_BADGE[gift.status].label.toLowerCase()]
        .filter(Boolean)
        .join(', ')}
      className="flex min-h-16 items-center gap-3 px-4 py-2.5 lg:px-6"
      params={{ transactionId: gift.id }}
      to="/transactions/$transactionId"
    >
      <span aria-hidden className="flex w-7.5 shrink-0 items-center">
        {gift.funds.map((fundName, index) => (
          <FundInk
            className={cx(
              'size-3.5 border-2 border-surface',
              index > 0 && '-ml-1.25',
              status?.struck === true && 'opacity-50',
            )}
            fundName={fundName}
            key={fundName}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate font-medium">{title}</span>
        <span className="text-small text-fg-secondary">{date}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.75">
        <span
          className={cx(
            'font-medium whitespace-nowrap tabular-nums',
            status?.struck === true && 'text-fg-label line-through',
          )}
        >
          {amount}
        </span>
        {status && <Badge status={gift.status} />}
      </span>
    </Link>
  )
}
