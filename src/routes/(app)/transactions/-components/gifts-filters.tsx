import { FundDot } from '#/components/fund-mark'
import { FilterChips } from '#/components/ui/filter-chips'
import { YearPicker } from '#/components/ui/year-picker'
import type { Fund } from '#/core/brand/funds'
import { funds } from '#/core/brand/funds'

export const fundTitle = (fund: Fund) => `${fund.charAt(0).toUpperCase()}${fund.slice(1)}`

const FUND_CHOICES = [
  { label: 'All funds', value: 'all' as const },
  ...funds.map((fund) => ({ label: fundTitle(fund), mark: <FundDot fund={fund} />, value: fund })),
]

interface GiftsToolsProps {
  fund: Fund | undefined
  onFund: (fund: Fund | undefined) => void
  onYear: (year: number) => void
  year: number
  years: readonly number[]
}

/** The year picker, and the fund chips that show one fund's share of each gift. */
export function GiftsTools(props: GiftsToolsProps) {
  const { fund, onFund, onYear, year, years } = props
  return (
    <div className="tools flex flex-wrap items-center gap-2 pt-1 pb-4">
      <YearPicker
        label="Year"
        onChange={(picked) => {
          onYear(Number(picked))
        }}
        options={years.map((option) => ({ label: String(option), value: String(option) }))}
        value={String(year)}
      />
      <FilterChips
        act="filter"
        label="Fund"
        onChange={(picked) => {
          onFund(picked === 'all' ? undefined : picked)
        }}
        options={FUND_CHOICES}
        value={fund ?? 'all'}
      />
    </div>
  )
}
