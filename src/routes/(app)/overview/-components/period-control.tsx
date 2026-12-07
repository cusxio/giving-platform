import { Link } from '@tanstack/react-router'

import { cx } from '#/styles/cx'

const segment = cx(
  'flex h-11 press items-center justify-center rounded-full px-4.5 text-[14px] font-medium text-fg-secondary',
  'data-[status=active]:bg-raised data-[status=active]:text-fg',
)

/** This year or every year. A past year still opens from its own link, as `?year=2025`. */
export function PeriodControl(props: { className?: string; currentYear: number }) {
  const { className, currentYear } = props
  return (
    <nav
      aria-label="Period"
      className={cx(
        'grid grid-cols-2 gap-0.5 rounded-full border border-hairline bg-surface p-1 lg:flex',
        className,
      )}
    >
      <Link
        activeOptions={{ exact: true }}
        className={segment}
        search={{ year: undefined }}
        to="/overview"
      >
        {currentYear}
      </Link>
      <Link
        activeOptions={{ exact: true }}
        className={segment}
        search={{ year: 'all' }}
        to="/overview"
      >
        All years
      </Link>
    </nav>
  )
}
