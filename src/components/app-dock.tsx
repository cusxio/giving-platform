import { Link } from '@tanstack/react-router'

import { cx } from '#/styles/cx'

import { BarsIcon, HeartIcon, ListIcon, PersonIcon, TrendIcon } from './icons'

const destinations = [
  { Icon: HeartIcon, label: 'Give', to: '/' },
  { Icon: BarsIcon, label: 'Overview', to: '/overview' },
  { Icon: ListIcon, label: 'Gifts', to: '/transactions' },
  { Icon: PersonIcon, label: 'You', to: '/settings' },
] as const

const active = { exact: true, includeSearch: false }

/** The signed-in donor's way between pages on a phone. It floats over the page's foot. */
export function AppDock(props: { className?: string }) {
  return (
    <nav
      aria-label="Main"
      className={cx(
        'fixed inset-x-0 bottom-4 z-20 mx-auto flex w-fit animate-rise gap-0.5 rounded-full p-1.25',
        'border border-hairline-strong bg-floating shadow-float backdrop-blur-lg',
        props.className,
      )}
    >
      {destinations.map(({ Icon, label, to }) => (
        <Link
          activeOptions={active}
          activeProps={{ 'aria-current': 'page', className: 'bg-raised text-fg' }}
          className="flex h-12.5 w-19 press flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-fg-secondary"
          inactiveProps={{ className: 'hover:text-fg' }}
          key={to}
          to={to}
        >
          <Icon size={20} />
          {label}
        </Link>
      ))}
    </nav>
  )
}

const pill =
  'flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium text-fg-secondary transition-colors duration-160'

/** The same destinations as a pill in the header, for a wide screen. Staff also get Analytics. */
export function AppPillNav(props: { className?: string; staff?: boolean }) {
  return (
    <nav
      aria-label="Main"
      className={cx(
        'flex gap-0.5 rounded-full border border-hairline bg-surface p-1',
        props.className,
      )}
    >
      {destinations.map(({ Icon, label, to }) => (
        <Link
          activeOptions={active}
          activeProps={{ 'aria-current': 'page', className: 'bg-raised text-fg' }}
          className={pill}
          inactiveProps={{ className: 'hover:text-fg' }}
          key={to}
          to={to}
        >
          <Icon size={16} />
          {label}
        </Link>
      ))}
      {props.staff === true && (
        <div className="flex items-center gap-0.5">
          <span aria-hidden className="mx-2 h-5 w-px bg-hairline-strong" />
          <span className="px-1 text-label text-fg-label uppercase">Staff</span>
          <Link
            activeProps={{ 'aria-current': 'page', className: 'bg-raised text-fg' }}
            className={pill}
            inactiveProps={{ className: 'hover:text-fg' }}
            to="/analytics"
          >
            <TrendIcon size={16} />
            Analytics
          </Link>
        </div>
      )}
    </nav>
  )
}
