import { Link } from '@tanstack/react-router'

import { AppPillNav } from '#/components/app-dock'
import { PrivacyToggle } from '#/components/privacy-toggle'
import { Logo } from '#/core/brand/logo'

interface GiveHeaderProps {
  /** The signed-in donor. A guest has none. */
  donor?: { initial: string; privacyMode: boolean }
}

/** On a phone: the mark and the account. On a wide screen a signed-in donor also gets the nav and the privacy switch. */
export function GiveHeader(props: GiveHeaderProps) {
  const { donor } = props
  return (
    <header className="relative flex h-14 items-center justify-between lg:h-16 lg:justify-center">
      <Link
        aria-label="Collective, give"
        className="flex h-11 items-center lg:absolute lg:left-0"
        to="/"
      >
        <Logo className="w-24 fill-current" />
      </Link>
      {donor && <AppPillNav className="hidden lg:flex" />}
      <div className="flex items-center gap-1 lg:absolute lg:right-0">
        {donor === undefined ? (
          <Link
            className="flex h-11 press items-center rounded-full border border-hairline bg-well px-4 text-small font-medium"
            to="/auth/login"
          >
            Sign in
          </Link>
        ) : (
          <>
            <PrivacyToggle className="hidden lg:flex" privacyMode={donor.privacyMode} />
            <Link
              aria-label="Your account"
              className="flex size-11 items-center justify-center"
              to="/settings"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-raised text-small font-medium">
                {donor.initial}
              </span>
            </Link>
          </>
        )}
      </div>
    </header>
  )
}
