import type { Fund } from '#/core/brand/funds'
import { cx } from '#/styles/cx'

import { GlobeIcon, HeartIcon, HouseIcon, SproutIcon } from './icons'

const look = {
  future: { dot: 'bg-fund-future', Icon: SproutIcon, tile: 'bg-fund-future-tint text-fund-future' },
  mission: {
    dot: 'bg-fund-mission',
    Icon: GlobeIcon,
    tile: 'bg-fund-mission-tint text-fund-mission',
  },
  offering: {
    dot: 'bg-fund-offering',
    Icon: HeartIcon,
    tile: 'bg-fund-offering-tint text-fund-offering',
  },
  tithe: { dot: 'bg-fund-tithe', Icon: HouseIcon, tile: 'bg-fund-tithe-tint text-fund-tithe' },
} satisfies Record<Fund, unknown>

/** A fund's icon on its tint. */
export function FundTile(props: { fund: Fund }) {
  const { Icon, tile } = look[props.fund]
  return (
    <span className={cx('tile', tile)}>
      <Icon />
    </span>
  )
}

/** A fund's colour as a background class, for a bar or a mark of another size. */
export const fundInk = (fund: Fund) => look[fund].dot

/** A fund's colour as an 8px dot. */
export function FundDot(props: { className?: string; fund: Fund }) {
  return <span aria-hidden className={cx('dot', look[props.fund].dot, props.className)} />
}

/**
 * A gift's funds as overlapping dots, held 20px wide in a list so every name starts at one x.
 */
export function FundDots(props: { className?: string; funds: readonly Fund[] }) {
  return (
    <span aria-hidden className={cx('dots', props.className)}>
      {props.funds.map((fund) => (
        <FundDot fund={fund} key={fund} />
      ))}
    </span>
  )
}

/**
 * A fund's share as a filled bar. `share` runs from 0 to 1.
 */
export function Track(props: { fund: Fund; share: number }) {
  return (
    <span className="track">
      <i
        className={look[props.fund].dot}
        style={{ width: `${Math.min(1, Math.max(0, props.share)) * 100}%` }}
      />
    </span>
  )
}
