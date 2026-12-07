import { Link } from '@tanstack/react-router'

import { fundInk } from '#/components/fund-mark'
import type { Fund } from '#/core/brand/funds'
import { cx } from '#/styles/cx'

/** The order the boards draw the funds in. */
const FUND_ORDER = ['tithe', 'offering', 'mission', 'future'] as const satisfies Fund[]

export const fundTitle = (fund: Fund) => `${fund.charAt(0).toUpperCase()}${fund.slice(1)}`

const segment =
  'flex h-11 min-w-16 flex-1 press items-center justify-center rounded-full px-3 text-[14px] font-medium transition-colors duration-160'

// The pages mark what is picked themselves; the router would also mark a link on the sheet's path.
const exact = { exact: true, includeSearch: true }

/** This year, the years with gifts, and every year. Picking one goes back to the first page. */
export function YearSegments(props: { year: number | 'all'; years: readonly (number | 'all')[] }) {
  return (
    <nav
      aria-label="Year"
      className="mb-3 flex animate-rise gap-0.5 overflow-x-auto rounded-full border border-hairline bg-surface p-1 [animation-delay:40ms]"
    >
      {props.years.map((year, index) => (
        <Link
          activeOptions={exact}
          aria-current={year === props.year ? 'page' : undefined}
          className={cx(
            segment,
            year === props.year ? 'bg-raised text-fg' : 'text-fg-secondary hover:text-fg',
          )}
          key={year}
          search={(prev) => ({ ...prev, page: undefined, year: index === 0 ? undefined : year })}
          to="/transactions"
        >
          {year === 'all' ? 'All' : year}
        </Link>
      ))}
    </nav>
  )
}

const chip = cx(
  'flex h-11 shrink-0 press items-center gap-1.5 rounded-full border px-4 text-[14px] font-medium',
  'transition-colors duration-160',
)

/** All funds, or one fund's share of each gift. */
export function FundChips(props: { fund: Fund | undefined }) {
  const { fund: picked } = props
  const choices = [undefined, ...FUND_ORDER]
  return (
    <nav
      aria-label="Fund"
      className="-mx-4 mb-4 flex animate-rise [scrollbar-width:none] gap-2 overflow-x-auto px-4 [animation-delay:80ms]"
    >
      {choices.map((fund) => {
        const on = fund === picked
        return (
          <Link
            activeOptions={exact}
            aria-current={on ? 'page' : undefined}
            className={cx(
              chip,
              on
                ? 'border-fg bg-fg text-page'
                : 'border-hairline bg-surface text-fg-secondary hover:text-fg',
            )}
            key={fund ?? 'all'}
            search={(prev) => ({ ...prev, fund, page: undefined })}
            to="/transactions"
          >
            {fund && <span aria-hidden className={cx('size-2 rounded-full', fundInk(fund))} />}
            {fund ? fundTitle(fund) : 'All funds'}
          </Link>
        )
      })}
    </nav>
  )
}
