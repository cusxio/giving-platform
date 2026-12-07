import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { useAuthUser } from '#/modules/account'
import { transactionQuery } from '#/modules/history'

import { GiftSheet } from './-components/gift-sheet'

export const Route = createFileRoute('/(app)/transactions/$transactionId')({
  component: RouteComponent,

  async loader({ params, context }) {
    await context.queryClient.query({
      ...transactionQuery(params.transactionId),
      staleTime: 'static',
    })
  },
})

function RouteComponent() {
  const { transactionId } = Route.useParams()
  const { data: gift } = useSuspenseQueryDeferred(transactionQuery(transactionId))
  const {
    userSettings: { privacyMode },
  } = useAuthUser()
  const navigate = useNavigate()

  return (
    <GiftSheet
      gift={gift}
      onClose={() => {
        void navigate({ search: (prev) => prev, to: '/transactions' })
      }}
      privacyMode={privacyMode}
    />
  )
}
