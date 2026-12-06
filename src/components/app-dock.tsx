import { Link } from '@tanstack/react-router'

import { cx } from '#/styles/cx'

import { BarsIcon, HeartIcon, ListIcon, PersonIcon } from './icons'

const destinations = [
  { Icon: HeartIcon, label: 'Give', to: '/' },
  { Icon: BarsIcon, label: 'Overview', to: '/overview' },
  { Icon: ListIcon, label: 'Gifts', to: '/transactions' },
  { Icon: PersonIcon, label: 'You', to: '/settings' },
] as const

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
          activeOptions={{ exact: true, includeSearch: false }}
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
