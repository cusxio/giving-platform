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
