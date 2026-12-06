import { createFileRoute, redirect } from '@tanstack/react-router'

import { FooterCopyright } from '#/components/footer-copyright'
import { BarrierIcon } from '#/components/icons'
import { Logo } from '#/core/brand/logo'
import { currentUserQuery, useOptionalAuthUser } from '#/modules/account'
import { savedPaymentMethodsQuery } from '#/modules/payments'
import { Nav } from '#/routes/-components/nav'

import { GivingForm } from './-components/giving-form/giving-form'
import { linkedGift, opensOnDetails, parseFundSearch } from './-hooks/fund-search'
import { useGivingUrl } from './-hooks/use-giving-url'

export const Route = createFileRoute('/')({
  async beforeLoad({ context, search }) {
    if (context.isMaintenanceMode) {
      return { isAuthenticated: false, isMaintenanceMode: true }
    }

    const result = await context.queryClient.query({ ...currentUserQuery(), staleTime: 'static' })

    if (result.type === 'SUCCESS' && result.value.user.journey === null) {
      throw redirect({ replace: true, to: '/welcome' })
    }

    const isAuthenticated = result.type === 'SUCCESS'

    return {
      isAuthenticated,
      isMaintenanceMode: false,
      shouldPreloadPaymentMethods: isAuthenticated && opensOnDetails(linkedGift(search)),
    }
  },

  component: RouteComponent,

  async loader({ context }) {
    if (context.shouldPreloadPaymentMethods === true) {
      await context.queryClient.query({ ...savedPaymentMethodsQuery(true), staleTime: 'static' })
    }
  },

  validateSearch: parseFundSearch,
})

function IndexContent() {
  const authUser = useOptionalAuthUser()
  const user = authUser?.user
  const { gift, setFundsInUrl, clearUrl } = useGivingUrl()

  return (
    <>
      <header className="sticky top-0 z-10 flex h-14 items-center justify-center bg-base-1/60 px-4 backdrop-blur-sm">
        <div className="w-full max-w-5xl">
          <Nav isAuthenticated={user !== undefined} />
        </div>
      </header>

      <main className="flex shrink-0 grow flex-col items-center justify-center px-4">
        <div className="w-full max-w-118 pt-12 pb-24">
          <GivingForm
            gift={gift}
            initialView={opensOnDetails(gift) ? 'details' : 'amounts'}
            onBack={clearUrl}
            onContinue={setFundsInUrl}
            user={user}
          />
        </div>
      </main>

      <FooterCopyright />
    </>
  )
}

function RouteComponent() {
  const { isMaintenanceMode } = Route.useRouteContext()

  if (isMaintenanceMode) {
    return <Maintenance />
  }

  return <IndexContent />
}

function Maintenance() {
  return (
    <div className="flex min-h-dvh flex-col px-4">
      <header className="flex h-14 shrink-0 items-center justify-center">
        <Logo className="w-24 fill-current" />
      </header>
      <main className="-mt-14 flex flex-1 flex-col items-center justify-center gap-3.5 px-3 py-6 text-center">
        <span className="flex size-18 animate-pop items-center justify-center rounded-full bg-confirming-tint text-confirming">
          <BarrierIcon size={34} />
        </span>
        <h1 className="mt-1 animate-rise text-display tracking-[-0.025em] text-balance [animation-delay:120ms]">
          We’ll be right back
        </h1>
        <p className="max-w-80 animate-rise text-balance text-fg-secondary [animation-delay:180ms]">
          We’re performing scheduled maintenance to improve performance and reliability. Thanks for
          your patience.
        </p>
      </main>
    </div>
  )
}
