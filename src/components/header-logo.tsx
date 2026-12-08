import { Link } from '@tanstack/react-router'

import { Logo } from '#/core/brand/logo'

export function HeaderLogo() {
  return (
    <header className="flex h-14 items-center justify-center px-4">
      <nav>
        <Link aria-label="Collective, home" className="flex h-11 items-center px-2" to="/">
          <Logo className="w-24 fill-current" />
        </Link>
      </nav>
    </header>
  )
}
