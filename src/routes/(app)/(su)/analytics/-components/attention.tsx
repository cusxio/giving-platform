import { AlertIcon } from '#/components/icons'
import { differenceInDays, now } from '#/core/date'
import { createDateFormatter } from '#/core/formatters'
import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { CardNote, TH } from './card'
import { count } from './format'

const started = createDateFormatter({
  day: 'numeric',
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  month: 'short',
  year: 'numeric',
})

function stateOf(payment: Analytics['attention']['payments'][number]) {
  if (payment.status === 'held') {
    return 'Held'
  }
  const days = differenceInDays(now(), payment.startedAt)
  return `Processing for ${count.format(days)} ${days === 1 ? 'day' : 'days'}`
}

/** Held and long-pending payments of all time, by gift ID, for an operator to resolve at eGHL. */
export function Attention(props: { attention: Analytics['attention'] }) {
  const { held, payments, stalePending } = props.attention
  const total = held + stalePending
  if (total === 0) {
    return null
  }
  return (
    <section
      aria-labelledby="attention-title"
      className="flex animate-rise flex-col overflow-hidden rounded-card border border-confirming/35 bg-surface [animation-delay:30ms]"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 pt-5 pb-2.5">
        <h2 className="flex items-center gap-3 text-title" id="attention-title">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-confirming-tint text-confirming"
          >
            <AlertIcon size={16} />
          </span>
          {`${count.format(total)} ${total === 1 ? 'payment needs' : 'payments need'} a look`}
        </h2>
        <span className="text-small text-fg-secondary">All time, not only this period</span>
      </div>
      <div className="overflow-x-auto px-2">
        <table className="w-full min-w-160 border-collapse">
          <thead>
            <tr>
              <th className={cx(TH, 'text-left')} scope="col">
                Gift ID
              </th>
              <th className={cx(TH, 'text-left')} scope="col">
                Started
              </th>
              <th className={cx(TH, 'text-right')} scope="col">
                State
              </th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr className="border-t border-hairline" key={payment.id}>
                <th className="px-4 py-3 text-left font-mono text-small font-normal" scope="row">
                  {payment.id}
                </th>
                <td className="px-4 py-3 whitespace-nowrap text-fg-chip">
                  {started.format(payment.startedAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex h-7 items-center rounded-full bg-confirming-tint px-3 text-small font-medium whitespace-nowrap text-confirming">
                    {stateOf(payment)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CardNote className="text-fg-secondary">
        {payments.length < total
          ? `The newest ${count.format(payments.length)} are listed. Look each one up at eGHL by its gift ID. No donor is named here.`
          : 'Look each one up at eGHL by its gift ID. No donor is named here.'}
      </CardNote>
    </section>
  )
}
