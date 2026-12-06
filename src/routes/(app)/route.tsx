import { Outlet, createFileRoute, redirect, useMatchRoute } from '@tanstack/react-router'

import { AppDock } from '#/components/app-dock'
import { SiteHeader, headerDonor } from '#/components/site-header'
import { currentUserQuery, useAuthUser } from '#/modules/account'

export const Route = createFileRoute('/(app)')({
  async beforeLoad({ context }) {
    const { queryClient } = context

    const result = await queryClient.query({ ...currentUserQuery(), staleTime: 'static' })

    if (result.type === 'AUTH_ERROR') {
      throw redirect({ to: '/auth/login' })
    }

    if (result.value.user.journey === null) {
      throw redirect({ to: '/' })
    }

    return result.value
  },

  component: RouteComponent,
})

function RouteComponent() {
  const { user, userSettings } = useAuthUser()
  const matchRoute = useMatchRoute()
  const onYou = matchRoute({ to: '/settings' }) !== false
  const onOverview = matchRoute({ to: '/overview' }) !== false

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-118 flex-col px-4 pb-36 lg:max-w-268 lg:pb-16">
      <SiteHeader
        account={!onYou}
        donor={headerDonor(user, userSettings.privacyMode)}
        home="/overview"
        privacy={privacyPlace(onYou, onOverview)}
      />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <AppDock className="lg:hidden" />
    </div>
  )
}

/** The boards show the switch on the overview at every width, beside the wide nav elsewhere, and never on You, which has its own. */
function privacyPlace(onYou: boolean, onOverview: boolean) {
  if (onYou) {
    return 'none'
  }
  return onOverview ? 'everywhere' : 'wide'
}
