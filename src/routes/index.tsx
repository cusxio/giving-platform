import { createFileRoute, redirect } from '@tanstack/react-router'

import { AppShell, shellDonor } from '#/components/app-shell'
import { BarrierIcon } from '#/components/icons'
import { useSuspenseQueryDeferred } from '#/hooks/use-suspense-query-deferred'
import { currentUserQuery, useOptionalAuthUser } from '#/modules/account'
import { lastGiftQuery } from '#/modules/history'
import { savedPaymentMethodsQuery } from '#/modules/payments'

import { GivePage } from './-components/giving-form/give-page'
import type { GiveSearch } from './-hooks/fund-search'
import { linkedGift, opensOnDetails, parseGiveSearch } from './-hooks/fund-search'

export const Route = createFileRoute('/')({
  async beforeLoad({ context, search }) {
    if (context.isMaintenanceMode) {
      return { donor: null, isMaintenanceMode: true }
    }

    const result = await context.queryClient.query({ ...currentUserQuery(), staleTime: 'static' })

    if (result.type === 'SUCCESS' && result.value.user.journey === null) {
      throw redirect({ replace: true, search, to: '/welcome' })
    }

    const donor =
      result.type === 'SUCCESS' && result.value.user.journey !== null
        ? { journey: result.value.user.journey, userId: result.value.user.id }
        : null

    return { donor, isMaintenanceMode: false, opensOnReview: opensOnDetails(linkedGift(search)) }
  },

  component: RouteComponent,

  async loader({ context }) {
    const { donor, queryClient } = context
    const cards = { ...savedPaymentMethodsQuery(donor !== null), staleTime: 'static' as const }
    // The review needs the saved cards. A link that opens on it waits for them; Give fetches them
    // while the donor picks amounts.
    if (context.opensOnReview !== true) {
      void queryClient.query(cards).catch(() => {})
    }
    await Promise.all([
      context.opensOnReview === true && queryClient.query(cards),
      donor !== null &&
        queryClient.query({ ...lastGiftQuery(donor.userId, donor.journey), staleTime: 'static' }),
    ])
  },

  validateSearch: parseGiveSearch,
})

function RouteComponent() {
  const { isMaintenanceMode } = Route.useRouteContext()
  return isMaintenanceMode ? <Maintenance /> : <Give />
}

function Give() {
  const authUser = useOptionalAuthUser()
  const user = authUser?.user
  const { donor } = Route.useRouteContext()
  const search = Route.useSearch()

  if (user === undefined || donor === null) {
    return (
      <AppShell signIn variant="bare">
        <GivePage hide={false} lastGift={null} search={search} />
      </AppShell>
    )
  }
  return (
    <AppShell donor={shellDonor(user)} variant="app">
      <DonorGive donor={donor} hide={authUser?.userSettings.privacyMode ?? false} search={search} />
    </AppShell>
  )
}

interface DonorGiveProps {
  donor: { journey: Journey; userId: number }
  hide: boolean
  search: GiveSearch
}

function DonorGive(props: DonorGiveProps) {
  const { donor, hide, search } = props
  const { data: lastGift } = useSuspenseQueryDeferred(lastGiftQuery(donor.userId, donor.journey))
  return <GivePage hide={hide} lastGift={lastGift} search={search} />
}

type Journey = Parameters<typeof lastGiftQuery>[1]

function Maintenance() {
  return (
    <AppShell variant="bare">
      <div className="page col flex flex-1 flex-col items-center justify-center gap-3 pb-14 text-center">
        <span className="mark">
          <BarrierIcon size={30} />
        </span>
        <h1 className="text-display text-balance">We’ll be right back</h1>
        <p className="sub max-w-80 text-balance text-fg-secondary">
          We’re performing scheduled maintenance to improve performance and reliability. Thanks for
          your patience.
        </p>
      </div>
    </AppShell>
  )
}
