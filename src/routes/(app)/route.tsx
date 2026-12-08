import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { AppShell, shellDonor } from '#/components/app-shell'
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
  const { user } = useAuthUser()

  return (
    <AppShell donor={shellDonor(user)} variant="app">
      <Outlet />
    </AppShell>
  )
}
