import type { CSSProperties } from 'react'

import { fundInk } from '#/components/fund-mark'
import { fundOf } from '#/modules/history'
import { cx } from '#/styles/cx'

interface FundInkProps {
  className?: string
  fundName: string
  style?: CSSProperties
}

/** A fund's colour, sized by `className`. A fund that no longer takes gifts is grey. */
export function FundInk(props: FundInkProps) {
  const { className, fundName, style } = props
  const fund = fundOf(fundName)
  return (
    <span
      aria-hidden
      className={cx('shrink-0 rounded-full', fund ? fundInk(fund) : 'bg-fg-label', className)}
      style={style}
    />
  )
}
