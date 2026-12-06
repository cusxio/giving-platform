import type { ReactNode, SVGProps } from 'react'

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number }

/** One stroke weight, round ends, drawn on a 24 grid. Never filled, never an emoji. */
function icon(paths: ReactNode) {
  return function Icon(props: IconProps) {
    const { size = 18, ...rest } = props
    return (
      <svg
        aria-hidden
        fill="none"
        height={size}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
        width={size}
        {...rest}
      >
        {paths}
      </svg>
    )
  }
}

export const SadIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M9 15.5c1.8-1.2 4.2-1.2 6 0M9 9.5h.01M15 9.5h.01" />
  </>,
)

export const CompassIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M15.5 8.5l-2 5-5 2 2-5z" />
  </>,
)

export const ClockIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>,
)

export const BarrierIcon = icon(
  <>
    <rect height="6" rx="1.5" width="18" x="3" y="8" />
    <path d="M9.5 8l-4 6M15.5 8l-4 6M21 9.5l-3 4.5" />
    <path d="M6 14v6M18 14v6M6 5v3M18 5v3M4 20h4M16 20h4" />
  </>,
)

export const CopyIcon = icon(
  <>
    <rect height="11" rx="2" width="11" x="9" y="9" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </>,
)

export const HeartIcon = icon(
  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
)

export const ChurchIcon = icon(
  <path d="M12 3v4M10 5h4M6 21V11l6-4 6 4v10M10 21v-4a2 2 0 0 1 4 0v4M4 21h16" />,
)

export const GlobeIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </>,
)

export const SproutIcon = icon(
  <path d="M12 21v-8M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 15c0-3-2-5-6-5 0 3 2 5 6 5z" />,
)

export const ChevronDownIcon = icon(<path d="M6 9l6 6 6-6" />)

export const LockIcon = icon(
  <>
    <rect height="10" rx="2" width="14" x="5" y="11" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
)

export const BarsIcon = icon(<path d="M4 19h16M7 16v-5M12 16V7M17 16v-8" />)

export const ListIcon = icon(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />)

export const PersonIcon = icon(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </>,
)

export const InfoIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </>,
)

export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />)
