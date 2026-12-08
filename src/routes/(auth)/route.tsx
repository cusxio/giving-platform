import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { AuthFrame } from '#/components/auth-frame'
import { hasSession } from '#/modules/auth'

export const Route = createFileRoute('/(auth)')({
  async beforeLoad() {
    if (await hasSession()) {
      throw redirect({ replace: true, to: '/' })
    }
  },

  component: RouteComponent,
})

/** Sign in and sign up share one frame, so moving between them keeps the ink and the column. */
function RouteComponent() {
  return (
    <AuthFrame>
      <Outlet />
    </AuthFrame>
  )
}
