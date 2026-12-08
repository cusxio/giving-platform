import { useQuery } from '@tanstack/react-query'

import { Sheet } from '#/components/ui/sheet'
import { createCurrencyFormatter } from '#/core/formatters'
import type { GiftRow } from '#/modules/history'
import { giftsQuery } from '#/modules/history'

import { dayMonth } from '../../-components/format'
import { FundInk } from '../../-components/fund-dot'

const exact = createCurrencyFormatter({ decimal: 'always', showSymbol: true })
const LIST_ORDER = ['Offering', 'Tithe', 'Mission', 'Future']

interface SummarySheetProps {
  donor: { firstName: string | null; lastName: string | null }
  hidden: boolean
  /** The year's last day the summary covers: today in the running year, else 31 December. */
  through: Date
  journey: Parameters<typeof giftsQuery>[1]
  onOpenChange: (open: boolean) => void
  open: boolean
  userId: number
  year: number
}

/** A year on one sheet, for the donor's own records: the total, each fund, and every gift that went through. */
export function SummarySheet(props: SummarySheetProps) {
  const { donor, hidden, journey, onOpenChange, open, through, userId, year } = props
  const { data } = useQuery({ ...giftsQuery(userId, journey, year), enabled: open })
  const name = [donor.firstName, donor.lastName].filter(Boolean).join(' ')

  // The sheet takes its full height at once, so the gifts arriving move nothing in it.
  return (
    <Sheet label={`${year} summary`} onOpenChange={onOpenChange} open={open}>
      <Sheet.Header>{year} summary</Sheet.Header>
      {data === undefined ? (
        <div aria-busy className="sum-wait" />
      ) : (
        <SummaryBody gifts={data} hidden={hidden} name={name} through={through} year={year} />
      )}
    </Sheet>
  )
}

function SummaryBody(props: {
  gifts: readonly GiftRow[]
  hidden: boolean
  name: string
  through: Date
  year: number
}) {
  const { gifts, hidden, name, through, year } = props
  const went = gifts.filter((gift) => gift.status === 'success')
  const funds = fundTotals(went)
  const total = went.reduce((sum, gift) => sum + gift.amount, 0)
  const amount = (value: number) => exact.format(value, hidden)

  return (
    <>
      <p className="text-fg-secondary">
        {name === '' ? '' : `${name} · `}1 Jan to {dayMonth.format(through)} {year}
      </p>
      <div className="well ov-lines">
        {funds.map(([fundName, value]) => (
          <div className="line" key={fundName}>
            <FundInk className="dot" fundName={fundName} />
            <span className="grow">{fundName}</span>
            <span>{amount(value)}</span>
          </div>
        ))}
        <div className="line total">
          <span className="grow">Total</span>
          <b>{amount(total)}</b>
        </div>
      </div>
      <button
        className="btn main w-full flex-none"
        data-act="print"
        onClick={() => {
          globalThis.print()
        }}
        type="button"
      >
        Print
      </button>
      <div className="sec">
        <h3 className="lbl">
          {went.length} {went.length === 1 ? 'gift' : 'gifts'}
        </h3>
      </div>
      <div className="well ov-lines sum-list">
        {went.map((gift) => (
          <div className="line" key={gift.id}>
            <span className="sum-date">{dayMonth.format(gift.createdAt)}</span>
            <span className="grow">{gift.items.map((item) => item.fundName).join(', ')}</span>
            <span>{amount(gift.amount)}</span>
          </div>
        ))}
      </div>
    </>
  )
}

function rank(name: string) {
  const at = LIST_ORDER.indexOf(name)
  return at === -1 ? LIST_ORDER.length : at
}

/** Each fund's total across the gifts, in the funds' list order, closed funds last. */
function fundTotals(gifts: readonly GiftRow[]) {
  const totals = new Map<string, number>()
  for (const gift of gifts) {
    for (const item of gift.items) {
      totals.set(item.fundName, (totals.get(item.fundName) ?? 0) + item.amount)
    }
  }
  // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
  return [...totals].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
}
