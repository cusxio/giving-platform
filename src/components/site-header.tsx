import { Link } from '@tanstack/react-router'

import { AppPillNav } from '#/components/app-dock'
import { PrivacyToggle } from '#/components/privacy-toggle'
import { Logo } from '#/core/brand/logo'
import type { User } from '#/modules/account'
import { cx } from '#/styles/cx'

export interface HeaderDonor {
  initial: string
  name: string
  privacyMode: boolean
  /** Staff also get Analytics in the nav. */
  staff: boolean
}

/** What the header shows of a signed-in donor. */
export function headerDonor(
  user: Pick<User, 'email' | 'firstName' | 'lastName' | 'role'>,
  privacyMode: boolean,
): HeaderDonor {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
  return { initial: name.charAt(0).toUpperCase(), name, privacyMode, staff: user.role === 'su' }
}

interface SiteHeaderProps {
  /** Hides the avatar on You, the page it opens. */
  account?: boolean
  /** The signed-in donor. A guest has none. */
  donor?: HeaderDonor
  home: '/' | '/overview'
  /** Where the privacy switch shows: on every width, only beside the wide nav, or nowhere. */
  privacy: 'everywhere' | 'none' | 'wide'
}

/** The mark and the account. On a wide screen a signed-in donor also gets the nav. */
export function SiteHeader(props: SiteHeaderProps) {
  const { account = true, donor, home, privacy } = props
  return (
    <header className="relative flex h-14 items-center justify-between lg:h-16 lg:justify-center">
      <Link
        aria-label={home === '/' ? 'Collective, give' : 'Collective, overview'}
        className="flex h-11 items-center lg:absolute lg:left-0"
        to={home}
      >
        <Logo className="w-24 fill-current" />
      </Link>
      {donor && <AppPillNav className="hidden lg:flex" staff={donor.staff} />}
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
            {privacy !== 'none' && (
              <PrivacyToggle
                className={cx(privacy === 'wide' && 'hidden lg:flex')}
                labelled={privacy === 'everywhere'}
                privacyMode={donor.privacyMode}
              />
            )}
            {account && (
              <Link
                aria-label={`Your account, ${donor.name}`}
                className="flex size-11 items-center justify-center"
                title="Your account"
                to="/settings"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-raised text-small font-medium lg:size-9">
                  {donor.initial}
                </span>
              </Link>
            )}
          </>
        )}
      </div>
    </header>
  )
}
