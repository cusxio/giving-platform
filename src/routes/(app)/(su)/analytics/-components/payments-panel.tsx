import type { Analytics } from '#/modules/analytics'
import { cx } from '#/styles/cx'

import { Card, Dot, TH } from './card'
import { count, isSmall, percent } from './format'
import { LOW_PAID_SHARE, attemptsOf, methodName } from './period-readouts'

const OUTCOMES = [
  { color: 'var(--color-went)', key: 'succeeded', name: 'Paid' },
  { color: 'var(--color-missed)', key: 'failed', name: 'Didn’t go through' },
  { color: 'var(--color-fg-faint)', key: 'cancelled', name: 'Not completed' },
  { color: 'var(--color-fg-secondary)', key: 'refunded', name: 'Refunded' },
  { color: 'var(--color-confirming)', key: 'held', name: 'Held' },
  { color: 'var(--color-confirming)', key: 'pending', name: 'Processing' },
] as const

export function PaymentsPanel(props: { payments: Analytics['payments'] }) {
  const methods = props.payments
    .map((row) => ({ ...row, attempts: attemptsOf(row) }))
    // oxlint-disable-next-line unicorn/no-array-sort -- Avoid toSorted until the runtime lib supports it.
    .sort((a, b) => b.attempts - a.attempts)
  const attempts = methods.reduce((sum, row) => sum + row.attempts, 0)

  return (
    <Card aria-labelledby="payments-title" className="flex flex-col overflow-hidden" delay={360}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 pt-5.5 pb-2.5">
        <h2 className="text-title" id="payments-title">
          Payments
        </h2>
        <span className="text-small text-fg-label">
          {`What happened to ${count.format(attempts)} payment ${attempts === 1 ? 'attempt' : 'attempts'}`}
        </span>
      </div>
      {attempts === 0 ? (
        <p className="px-6 py-8 text-center text-fg-secondary">
          No payment attempts in this period.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto px-2">
            <table className="w-full min-w-140 border-collapse tabular-nums">
              <thead>
                <tr className="text-right">
                  <th className={cx(TH, 'text-left')} scope="col">
                    Way to pay
                  </th>
                  <th className={TH} scope="col">
                    Attempts
                  </th>
                  <th className={TH} scope="col">
                    Paid
                  </th>
                </tr>
              </thead>
              <tbody>
                {methods.map((row) => {
                  const few = isSmall(row.attempts)
                  const low = !few && row.succeeded / row.attempts < LOW_PAID_SHARE
                  return (
                    <tr className="border-t border-hairline text-right" key={row.method ?? ''}>
                      <th className="px-4 py-3 text-left font-normal text-fg-chip" scope="row">
                        {methodName(row.method)}
                      </th>
                      <td className="px-4 py-3 text-fg-chip">{count.format(row.attempts)}</td>
                      <td
                        className={cx(
                          'px-4 py-3 font-medium whitespace-nowrap',
                          low ? 'text-missed' : 'text-fg',
                        )}
                      >
                        {few
                          ? `${count.format(row.succeeded)} of ${count.format(row.attempts)}`
                          : percent(row.succeeded / row.attempts)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <ul
            aria-label="What happened to each attempt"
            className="grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-2 border-t border-hairline px-6 pt-3.5 pb-3"
          >
            {OUTCOMES.map((outcome) => (
              <li
                className="flex flex-col gap-1 rounded-[14px] bg-well px-3 py-2.5"
                key={outcome.key}
              >
                <span className="flex items-center gap-2 text-label font-medium whitespace-nowrap text-fg-label uppercase">
                  <Dot color={outcome.color} />
                  {outcome.name}
                </span>
                <span className="text-title tabular-nums">
                  {count.format(methods.reduce((sum, row) => sum + row[outcome.key], 0))}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="px-6 pt-1 pb-4.5 text-small text-pretty text-fg-label">
        Not completed means the payment page closed or timed out unpaid. Refunded means eGHL took
        the payment and returned it before it was recorded. Held and processing payments count in no
        total until they are resolved.
      </p>
    </Card>
  )
}
