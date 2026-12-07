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

export const EyeIcon = icon(
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </>,
)

export const EyeOffIcon = icon(
  <path d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.5M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5a9.3 9.3 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
)

export const RepeatIcon = icon(
  <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />,
)

export const CheckIcon = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />)

export const AlertIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.5h.01" />
  </>,
)

export const CrossCircleIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M9 9l6 6M15 9l-6 6" />
  </>,
)

export const HourglassIcon = icon(
  <path d="M7 3h10M7 21h10M8 3c0 4.5 4 5.5 4 9s-4 4.5-4 9M16 3c0 4.5-4 5.5-4 9s4 4.5 4 9" />,
)

export const SearchIcon = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.4-4.4" />
  </>,
)

export const ReturnIcon = icon(<path d="M4 4v5h5M4.5 9A8 8 0 1 1 4 12" />)

export const MailIcon = icon(
  <>
    <rect height="14" rx="2" width="18" x="3" y="5" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </>,
)

export const ArrowRightIcon = icon(<path d="M5 12h14M13 6l6 6-6 6" />)

export const ArrowUpIcon = icon(<path d="M12 19V5M6 11l6-6 6 6" />)

export const ArrowDownIcon = icon(<path d="M12 5v14M6 13l6 6 6-6" />)

export const DownloadIcon = icon(<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />)

export const PencilIcon = icon(<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />)

export const ExternalIcon = icon(<path d="M14 5h5v5M19 5l-8 8M11 7H6v11h11v-5" />)

export const SignOutIcon = icon(
  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />,
)

export const TrendIcon = icon(<path d="M4 19h16M5 15l4-4 3 3 7-7" />)

export const SparkleIcon = icon(
  <>
    <path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" />
    <path d="M19 15v5M16.5 17.5h5" />
  </>,
)

export const PieIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v9l6.4 6.4" />
  </>,
)

export const CalendarIcon = icon(
  <>
    <rect height="15" rx="3" width="16" x="4" y="5" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </>,
)
