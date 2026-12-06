import type { Fund } from '#/core/brand/funds'
import { cx } from '#/styles/cx'

import { ChurchIcon, GlobeIcon, HeartIcon, SproutIcon } from './icons'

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
  tithe: { dot: 'bg-fund-tithe', Icon: ChurchIcon, tile: 'bg-fund-tithe-tint text-fund-tithe' },
} satisfies Record<Fund, unknown>

/** A fund's icon on its tint. */
export function FundTile(props: { fund: Fund }) {
  const { Icon, tile } = look[props.fund]
  return (
    <span className={cx('flex size-8.5 shrink-0 items-center justify-center rounded-[11px]', tile)}>
      <Icon />
    </span>
  )
}

/** A fund's colour as a background class, for a bar or a mark of another size. */
export const fundInk = (fund: Fund) => look[fund].dot

/** A fund's colour as a dot. */
export function FundDot(props: { className?: string; fund: Fund }) {
  return (
    <span
      aria-hidden
      className={cx('size-1.5 shrink-0 rounded-full', look[props.fund].dot, props.className)}
    />
  )
}
