import { Link, useLocation, useRouter } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'
import { useEffect } from 'react'

import { Logo } from '#/core/brand/logo'
import type { User } from '#/modules/account'
import { cx } from '#/styles/cx'

import { BarsIcon, HeartIcon, ListIcon, PersonIcon, TrendIcon } from './icons'
import { AvatarFace } from './ui/avatar'

/** What the shell shows of a signed-in donor. */
interface ShellDonor {
  email: string
  name: string
  /** Staff also get Analytics. */
  staff: boolean
}

export function shellDonor(user: Pick<User, 'email' | 'firstName' | 'lastName' | 'role'>) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
  return { email: user.email, name, staff: user.role === 'su' } satisfies ShellDonor
}

type AppShellProps =
  /** A signed-in page: the tab bar on a phone, the sidebar on a desk. */
  | { children: ReactNode; donor: ShellDonor; variant: 'app' }
  /** A page that stands alone: the wordmark, and a Sign in link for a guest. */
  | { children: ReactNode; signIn?: boolean; variant: 'bare' }
  /** Sign-in and welcome, which draw their own bar. */
  | { children: ReactNode; variant: 'auth' }

/** The frame around every page. Sheets open in `#layer`, outside it, so it can go inert under one. */
export function AppShell(props: AppShellProps) {
  return (
    <div
      className={cx(
        'shell',
        props.variant === 'bare' && 'bare',
        props.variant === 'auth' && 'authing',
      )}
      id="shell"
    >
      {props.variant === 'app' && <SideNav donor={props.donor} />}
      {props.variant !== 'auth' && (
        <header className="top">
          <Wordmark />
          {props.variant === 'app' && (
            <Link activeProps={UNLIT} aria-label="You" className="ava" to="/settings">
              <AvatarFace name={props.donor.name} />
            </Link>
          )}
          {props.variant === 'bare' && props.signIn === true && (
            <Link className="guest linkish strong" to="/auth/login">
              Sign in
            </Link>
          )}
        </header>
      )}
      <main id="main">{props.children}</main>
      {props.variant === 'app' && <TabBar />}
    </div>
  )
}

function Wordmark() {
  return (
    <Link activeProps={UNLIT} aria-label="Collective, give" className="word" to="/">
      <Logo />
    </Link>
  )
}

/** The wordmark and the top avatar never read as the current page; the nav does. */
const UNLIT = { 'aria-current': undefined }
const GIVE = { exact: true, includeSearch: false }
const UNDER = { includeSearch: false }

/** Analytics opens on Period, and stays lit on Every year. */
function SideNav(props: { donor: ShellDonor }) {
  const { donor } = props
  const onAnalytics = useLocation({
    select: (location) => location.pathname.startsWith('/analytics'),
  })
  return (
    <aside aria-label="Main" className="side">
      <Wordmark />
      <nav id="side-nav">
        <Link activeOptions={GIVE} to="/">
          <HeartIcon />
          Give
        </Link>
        <Link activeOptions={UNDER} to="/overview">
          <BarsIcon />
          Overview
        </Link>
        <Link activeOptions={UNDER} to="/transactions">
          <ListIcon />
          Gifts
        </Link>
        {donor.staff && (
          <>
            <span className="lbl">Staff</span>
            <Link
              activeOptions={UNDER}
              inactiveProps={onAnalytics ? { 'aria-current': 'true' } : {}}
              search={{ end: undefined, start: undefined }}
              to="/analytics/period"
            >
              <TrendIcon />
              Analytics
            </Link>
          </>
        )}
      </nav>
      <MeBlock donor={donor} />
    </aside>
  )
}

/** The donor at the foot of the sidebar, one line of name and one of email. It opens You. */
function MeBlock(props: { donor: ShellDonor }) {
  const { donor } = props
  return (
    <Link activeOptions={UNDER} className="me" to="/settings">
      <span aria-hidden className="ava">
        <AvatarFace name={donor.name} />
      </span>
      <span className="grow">
        <b>{donor.name}</b>
        <small>{donor.email}</small>
      </span>
    </Link>
  )
}

const TABS = [
  { activeOptions: GIVE, Icon: HeartIcon, label: 'Give', to: '/' },
  { activeOptions: UNDER, Icon: BarsIcon, label: 'Overview', to: '/overview' },
  { activeOptions: UNDER, Icon: ListIcon, label: 'Gifts', to: '/transactions' },
  { activeOptions: UNDER, Icon: PersonIcon, label: 'You', to: '/settings' },
] as const

/**
 * The phone's way between pages. The lit tab changes at once, with no transition. Tapping the
 * lit tab scrolls its page to the top. Analytics opens from You, so You stays lit there.
 */
function TabBar() {
  const onAnalytics = useLocation({
    select: (location) => location.pathname.startsWith('/analytics'),
  })
  return (
    <nav aria-label="Main" className="tabs" id="tabs">
      {TABS.map(({ activeOptions, Icon, label, to }) => (
        <Link
          activeOptions={activeOptions}
          inactiveProps={to === '/settings' && onAnalytics ? { 'aria-current': 'true' } : {}}
          key={to}
          onClick={toTopWhenLit}
          to={to}
        >
          <Icon />
          {label}
        </Link>
      ))}
    </nav>
  )
}

function toTopWhenLit(event: MouseEvent<HTMLAnchorElement>) {
  if (event.currentTarget.getAttribute('aria-current') !== 'page') {
    return
  }
  event.preventDefault()
  const still = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  globalThis.scrollTo({ behavior: still ? 'auto' : 'smooth', top: 0 })
}

/**
 * Marks `<html data-arrived>` at the first client navigation, so a page rises on first load and
 * never on a tab switch.
 */
export function useArrival() {
  const router = useRouter()
  useEffect(
    () =>
      router.subscribe('onBeforeNavigate', (event) => {
        if (event.fromLocation !== undefined && event.hrefChanged) {
          document.documentElement.dataset.arrived = ''
        }
      }),
    [router],
  )
}
