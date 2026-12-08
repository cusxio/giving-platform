import { Link } from '@tanstack/react-router'

import { Card, Section } from '#/components/page'
import { Badge, STATUS_BADGE } from '#/components/ui/badge'
import type { Fund } from '#/core/brand/funds'
import { createDateFormatter, shortGiftId } from '#/core/formatters'
import { cx } from '#/styles/cx'

import { dayMonth, exactMoney, listFunds, money } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'
import { GIFT_STATUS } from '../../-components/gift-status'

import { fundTitle } from './gifts-filters'
import type { GiftLine, GiftsView } from './gifts-view'

const monthName = createDateFormatter({ month: 'long' })
const longDate = createDateFormatter({ day: 'numeric', month: 'long', year: 'numeric' })

interface GiftsListProps {
  current: boolean
  fund: Fund | undefined
  privacyMode: boolean
  view: GiftsView
  year: number
}

/** The year's total, the gifts being confirmed, then every other gift by month. */
export function GiftsList(props: GiftsListProps) {
  const { current, fund, privacyMode, view, year } = props
  const to = fund ? `to ${fundTitle(fund)} ` : ''

  if (view.listed === 0) {
    return (
      <div id="g-body">
        <p className="px-1 text-fg-secondary">
          {fund || !current ? `No gifts ${to}in ${year}.` : `No gifts in ${year} yet.`}
        </p>
      </div>
    )
  }

  const rows = (lines: readonly GiftLine[]) => (
    <Card className="g-list" rows>
      {lines.map((line) => (
        <GiftRow key={line.gift.id} line={line} privacyMode={privacyMode} />
      ))}
    </Card>
  )

  return (
    <div id="g-body">
      <p className="px-1 pb-1">
        <b className="text-figure">{exactMoney(view.total, privacyMode)}</b>{' '}
        <span className="text-fg-secondary">
          {`${to}across ${view.count} ${view.count === 1 ? 'gift' : 'gifts'} in ${year}`}
        </span>
      </p>
      {view.confirming.length > 0 && (
        <Section
          action={<span className="text-small text-fg-secondary">Not counted yet</span>}
          label="Being confirmed"
        >
          {rows(view.confirming)}
        </Section>
      )}
      {view.months.map((group) => (
        <Section
          action={
            <span className="text-small text-fg-secondary">{money(group.total, privacyMode)}</span>
          }
          key={group.key}
          label={monthName.format(group.month)}
        >
          {rows(group.lines)}
        </Section>
      ))}
    </div>
  )
}

function GiftRow(props: { line: GiftLine; privacyMode: boolean }) {
  const { line, privacyMode } = props
  const { gift } = line
  const { state } = GIFT_STATUS[gift.status]
  const date = dayMonth.format(gift.createdAt)
  const amount = money(line.amount, privacyMode)
  const label = [
    `${privacyMode ? '' : `${amount} `}to ${listFunds(line.fundNames)}${line.partOf === null ? '' : ', part of a larger gift'}`,
    longDate.format(gift.createdAt),
    STATUS_BADGE[gift.status].label,
  ].join(', ')

  return (
    <Link
      aria-label={label}
      className={cx('g-row', state)}
      data-act="gift"
      data-id={gift.id}
      params={{ transactionId: gift.id }}
      resetScroll={false}
      search
      state={{ fromGifts: true }}
      to="/transactions/$transactionId"
    >
      <span className="g-date">{date}</span>
      <span className="g-what">
        <span className="dots">
          {line.fundNames.map((fundName) => (
            <FundInk className="dot" fundName={fundName} key={fundName} />
          ))}
        </span>
        <span className="grow">
          <b>{line.fundNames.join(', ')}</b>
          <small>
            <span className="when">{date}</span>
            {line.partOf !== null && (
              <span className="part">{`Part of ${money(line.partOf, privacyMode)}`}</span>
            )}
          </small>
        </span>
      </span>
      <span className="g-st">{state !== 'went' && <Badge status={gift.status} />}</span>
      <span className="g-ref">{shortGiftId(gift.id)}</span>
      <span className="g-amt">{amount}</span>
    </Link>
  )
}
