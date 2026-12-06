import { Link } from '@tanstack/react-router'

import { Logo } from '#/core/brand/logo'

interface GiveHeaderProps {
  /** The signed-in donor's initial. A guest has none. */
  initial?: string
}

export function GiveHeader(props: GiveHeaderProps) {
  const { initial } = props
  return (
    <header className="flex h-14 items-center justify-between">
      <Link aria-label="Collective, give" className="flex h-11 items-center" to="/">
        <Logo className="w-24 fill-current" />
      </Link>
      {initial === undefined ? (
        <Link
          className="flex h-11 press items-center rounded-full border border-hairline bg-well px-4 text-small font-medium"
          to="/auth/login"
        >
          Sign in
        </Link>
      ) : (
        <Link
          aria-label="Your account"
          className="flex size-11 items-center justify-center"
          to="/settings"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-raised text-small font-medium">
            {initial}
          </span>
        </Link>
      )}
    </header>
  )
}
