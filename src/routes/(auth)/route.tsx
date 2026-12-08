import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { AppShell } from '#/components/app-shell'
import { CloseIcon } from '#/components/icons'
import { Logo } from '#/core/brand/logo'
import { hasSession } from '#/modules/auth'

export const Route = createFileRoute('/(auth)')({
  async beforeLoad() {
    if (await hasSession()) {
      throw redirect({ replace: true, to: '/' })
    }
  },

  component: RouteComponent,
})

function RouteComponent() {
  return (
    <AppShell variant="auth">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10">
        <header className="flex h-14 items-center justify-between">
          <Link aria-label="Collective, home" className="-ml-2 flex h-11 items-center px-2" to="/">
            <Logo className="w-24 fill-current" />
          </Link>
          <Link
            aria-label="Close and go back to giving"
            className="-mr-2.5 flex size-11 press items-center justify-center rounded-full text-fg-secondary hover:text-fg"
            to="/"
          >
            <CloseIcon />
          </Link>
        </header>
        <Outlet />
      </div>
    </AppShell>
  )
}
