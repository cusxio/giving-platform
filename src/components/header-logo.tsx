import { Link } from '@tanstack/react-router'

import { Logo } from '#/core/brand/logo'

import { Button } from './ui/button'

export function HeaderLogo() {
  return (
    <header className="flex h-14 items-center justify-center px-4">
      <nav>
        <Button
          className="h-11 rounded-full px-2"
          render={
            <Link aria-label="Collective, home" to="/">
              <Logo className="w-24 fill-current" />
            </Link>
          }
        />
      </nav>
    </header>
  )
}
