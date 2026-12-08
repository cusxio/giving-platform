import { Link } from '@tanstack/react-router'

import { ArrowRightIcon } from '#/components/icons'
import { Badge, STATUS_BADGE } from '#/components/ui/badge'
import type { Fund } from '#/core/brand/funds'
import { clientTz, now } from '#/core/date'
import { createDateFormatter } from '#/core/formatters'
import { COUNTED_STATUS } from '#/core/transaction-status'
import { cx } from '#/styles/cx'

import { dayMonth, dayMonthYear, exactMoney, listFunds, money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'
import { GIFT_STATUS } from '../../-components/gift-status'

import { fundTitle } from './gifts-filters'
import type { GiftLine, giftsView } from './gifts-view'

type View = ReturnType<typeof giftsView>

const weekday = createDateFormatter({ weekday: 'short' })
const monthName = createDateFormatter({ month: 'long' })
const monthAndYear = createDateFormatter({ month: 'long', year: 'numeric' })
const longDate = createDateFormatter({ day: 'numeric', month: 'long', year: 'numeric' })

interface GiftsListProps {
  fund: Fund | undefined
  privacyMode: boolean
  view: View
  year: number | 'all'
}

export function GiftsList(props: GiftsListProps) {
  const { fund, privacyMode, view, year } = props
  const to = fund ? `to ${fundTitle(fund)} ` : ''
  const when = year === 'all' ? 'in every year' : `in ${year}`
  const today = dayMonthYear.format(now(clientTz))

  return (
    <>
      <section
        aria-label="Total"
        className="mb-6 flex animate-rise flex-col gap-1 rounded-card border border-hairline bg-surface px-5 py-4.5 [animation-delay:120ms]"
      >
        <span className="text-fg-secondary">{`Given ${to}${when}`}</span>
        <span className="text-[36px] leading-[1.1] font-medium tracking-[-0.03em] tabular-nums">
          {exactMoney(view.total, privacyMode)}
        </span>
        <span className="mt-1 text-small text-pretty text-fg-secondary">
          {`${view.count} completed ${view.count === 1 ? 'gift' : 'gifts'}. A gift that didn't go through, or is still being confirmed, isn't counted.`}
        </span>
      </section>

      {view.listed === 0 && (
        <p className="animate-rise px-1 text-fg-secondary [animation-delay:160ms]">{`No gifts ${to}${when}.`}</p>
      )}

      {view.months.map((group, index) => (
        <section
          aria-labelledby={`month-${group.key}`}
          className="mb-5 animate-rise"
          key={group.key}
          style={{ animationDelay: `${160 + index * 40}ms` }}
        >
          <h2
            className="mb-2 px-1 text-label tracking-[0.04em] text-fg-label uppercase"
            id={`month-${group.key}`}
          >
            {(year === 'all' ? monthAndYear : monthName).format(group.month)}
          </h2>
          <ul className="overflow-hidden rounded-card border border-hairline bg-surface">
            {group.lines.map((line, row) => (
              <li className={cx(row > 0 && 'border-t border-hairline')} key={line.gift.id}>
                <GiftLineRow line={line} privacyMode={privacyMode} today={today} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {view.pages > 1 && <Pager page={view.page} pages={view.pages} />}
    </>
  )
}

function GiftLineRow(props: { line: GiftLine; privacyMode: boolean; today: string }) {
  const { line, privacyMode, today } = props
  const { gift } = line
  const status = GIFT_STATUS[gift.status]
  const counted = gift.status === COUNTED_STATUS
  const day =
    dayMonthYear.format(gift.createdAt) === today
      ? 'Today'
      : `${weekday.format(gift.createdAt)}, ${dayMonth.format(gift.createdAt)}`
  const whole = privacyMode || line.partOf === null ? 'larger' : money(line.partOf, false)
  const amount = money(line.amount, privacyMode)
  const label = [
    `${privacyMode ? '' : `${amount} `}to ${listFunds(line.fundNames)}${line.partOf === null ? '' : ', part of a larger gift'}`,
    longDate.format(gift.createdAt),
    STATUS_BADGE[gift.status].label,
  ].join(', ')

  return (
    <Link
      aria-label={label}
      className="flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors duration-160 hover:bg-raised/40"
      params={{ transactionId: gift.id }}
      search={(prev) => prev}
      to="/transactions/$transactionId"
    >
      <span aria-hidden className="flex w-7.5 shrink-0 items-center">
        {line.fundNames.map((fundName, index) => (
          <FundInk
            className={cx(
              'size-3.5 border-2 border-surface',
              index > 0 && '-ml-1.25',
              !counted && 'opacity-50',
            )}
            fundName={fundName}
            key={fundName}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate font-medium">{line.fundNames.join(' · ')}</span>
        <span className="truncate text-small text-fg-secondary">
          {line.partOf === null ? day : `${day} · part of a ${whole} gift`}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span
          className={cx(
            'font-medium whitespace-nowrap tabular-nums',
            status.struck && 'text-fg-label line-through',
          )}
        >
          {amount}
        </span>
        {!counted && <Badge status={gift.status} />}
      </span>
    </Link>
  )
}

const pagerLink =
  'flex h-11 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface px-4 text-[14px] font-medium press'
const pagerOff =
  'flex h-11 items-center gap-1.5 rounded-full bg-disabled px-4 text-[14px] font-medium text-fg-label'

function Pager(props: { page: number; pages: number }) {
  const { page, pages } = props
  const newer = page > 1
  const older = page < pages
  return (
    <nav aria-label="Pages" className="mb-6 flex items-center justify-between gap-2">
      {newer ? (
        <Link
          className={pagerLink}
          search={(prev) => ({ ...prev, page: page === 2 ? undefined : page - 1 })}
          to="/transactions"
        >
          <ArrowRightIcon className="rotate-180" size={16} />
          Newer
        </Link>
      ) : (
        <span aria-disabled className={pagerOff}>
          <ArrowRightIcon className="rotate-180" size={16} />
          Newer
        </span>
      )}
      <span className="text-small text-fg-secondary">{`Page ${page} of ${pages}`}</span>
      {older ? (
        <Link
          className={pagerLink}
          search={(prev) => ({ ...prev, page: page + 1 })}
          to="/transactions"
        >
          Older gifts
          <ArrowRightIcon size={16} />
        </Link>
      ) : (
        <span aria-disabled className={pagerOff}>
          Older gifts
          <ArrowRightIcon size={16} />
        </span>
      )}
    </nav>
  )
}
