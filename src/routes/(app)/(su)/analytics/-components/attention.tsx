import { useState } from 'react'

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

/**
 * Held and long-pending payments of all time, by gift ID, for an operator to resolve at eGHL. The
 * count shows; the list waits for See them.
 */
export function Attention(props: { attention: Analytics['attention'] }) {
  const { held, payments, stalePending } = props.attention
  const [open, setOpen] = useState(false)
  const total = held + stalePending
  if (total === 0) {
    return null
  }
  return (
    <section
      aria-labelledby="attention-title"
      className="card flex flex-col overflow-hidden edge-strong"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-3">
        <h2 className="flex items-center gap-3 text-title" id="attention-title">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-well text-fg-secondary"
          >
            <AlertIcon size={16} />
          </span>
          {`${count.format(total)} ${total === 1 ? 'payment needs' : 'payments need'} a look`}
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-small text-fg-secondary">All time</span>
          <button
            aria-controls="attention-list"
            aria-expanded={open}
            className="flex h-11 press items-center gap-2 rounded-full bg-well px-5 text-small font-medium edge-strong"
            onClick={() => {
              setOpen(!open)
            }}
            type="button"
          >
            {open ? 'Hide' : 'See them'}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto px-2" hidden={!open} id="attention-list">
        <table className="phone-stack attn w-full min-w-160 border-collapse">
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
              <tr className="rule-t" key={payment.id}>
                <th
                  className="px-4 py-3 text-left font-mono text-small font-normal"
                  data-label="Gift ID"
                  scope="row"
                >
                  {payment.id}
                </th>
                <td className="px-4 py-3 whitespace-nowrap" data-label="Started">
                  {started.format(payment.startedAt)}
                </td>
                <td className="px-4 py-3 text-right" data-label="State">
                  <span className="inline-flex h-7 items-center rounded-full bg-well px-3 text-small font-medium whitespace-nowrap text-fg-secondary">
                    {stateOf(payment)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <CardNote className="text-fg-secondary">
          {payments.length < total
            ? `The newest ${count.format(payments.length)} are listed. Look each one up at eGHL by its gift ID. No donor is named here.`
            : 'Look each one up at eGHL by its gift ID. No donor is named here.'}
        </CardNote>
      )}
    </section>
  )
}
