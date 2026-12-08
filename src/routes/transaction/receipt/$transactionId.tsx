import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { AppShell } from '#/components/app-shell'
import { assertExhaustive } from '#/core/assert-exhaustive'
import { config } from '#/core/brand'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { receiptQuery } from '#/modules/payments'

import type { ReceiptProps } from './-components/receipt-parts'
import { Cancelled, Failed, Held, Pending, Refunded } from './-components/receipt-statuses'
import { Success } from './-components/receipt-success'

export const Route = createFileRoute('/transaction/receipt/$transactionId')({
  component: RouteComponent,

  head: () => ({ meta: [{ title: `Receipt · ${config.entity}` }] }),

  async loader({ params, context }) {
    const { queryClient } = context
    const { transactionId } = params
    await queryClient.query({ ...receiptQuery(transactionId), staleTime: 'static' })
  },
})

function RouteComponent() {
  const { transactionId } = Route.useParams()
  const { data, refetch } = useSuspenseQueryDeferred(receiptQuery(transactionId))
  // The donor's privacy setting hides the amounts until they ask to see them here.
  const [shown, setShown] = useState(false)
  const [checking, setChecking] = useState(false)
  const [checked, setChecked] = useState(false)

  const props: ReceiptProps = {
    donor: data.donor,
    gift: data.gift,
    hidden: data.donor?.hideAmounts === true && !shown,
    onHiddenChange: (hidden) => {
      setShown(!hidden)
    },
  }

  return (
    <AppShell variant="bare">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        {(() => {
          switch (data.gift.status) {
            case 'success': {
              return <Success {...props} />
            }
            case 'pending': {
              return (
                <Pending
                  {...props}
                  checked={checked}
                  checking={checking}
                  onCheck={() => {
                    setChecking(true)
                    void refetch().finally(() => {
                      setChecking(false)
                      setChecked(true)
                    })
                  }}
                />
              )
            }
            case 'failed': {
              return <Failed {...props} />
            }
            case 'cancelled': {
              return <Cancelled {...props} />
            }
            case 'held': {
              return <Held {...props} />
            }
            case 'refunded': {
              return <Refunded {...props} />
            }
            default: {
              return assertExhaustive(data.gift.status)
            }
          }
        })()}
      </div>
    </AppShell>
  )
}
