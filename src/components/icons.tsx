import type { ReactNode, SVGProps } from 'react'

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number }

/**
 * One stroke weight, round ends, drawn on a 24 grid. Never filled, never an emoji. Sizes are 14
 * beside small text and in buttons, 18 by default, 22 in the tab bar. The shared glyphs keep the
 * prototype's paths; its names are in the comments where ours differ.
 */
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
        strokeWidth={1.6}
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
  <path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.6 12 20 12 20z" />,
)

export const HouseIcon = icon(<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />)

export const GlobeIcon = icon(
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M4 12h16M12 4c2.6 2.6 2.6 13.4 0 16M12 4c-2.6 2.6-2.6 13.4 0 16" />
  </>,
)

export const SproutIcon = icon(
  <path d="M12 20v-8M12 12c0-3 2-5 6-5 0 3-2 5-6 5zM12 14.5c0-2.5-1.7-4-5-4 0 2.5 1.7 4 5 4z" />,
)

/** `down` */
export const ChevronDownIcon = icon(<path d="M6 9.5l6 6 6-6" />)

/** `chev`. @public until a page uses it. */
export const ChevronRightIcon = icon(<path d="M9.5 6l6 6-6 6" />)

/** @public until a page uses it. */
export const PlusIcon = icon(<path d="M12 5.5v13M5.5 12h13" />)

export const LockIcon = icon(
  <>
    <rect height="9" rx="2" width="14" x="5" y="11" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
)

export const BarsIcon = icon(<path d="M5 19v-7M12 19V5M19 19v-5" />)

export const ListIcon = icon(<path d="M8.5 7H19M8.5 12H19M8.5 17H19M5 7h.01M5 12h.01M5 17h.01" />)

export const PersonIcon = icon(
  <>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
  </>,
)

export const InfoIcon = icon(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </>,
)

/** `x` */
export const CloseIcon = icon(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />)

export const EyeIcon = icon(
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </>,
)

export const EyeOffIcon = icon(
  <path d="M4 4l16 16M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.3 7.4A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9.3 9.3 0 0 0 3.7-.8M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
)

export const RepeatIcon = icon(
  <path d="M4.5 11a7.5 7.5 0 0 1 13-4.3L19.5 8.5M19.5 4.5v4h-4M19.5 13a7.5 7.5 0 0 1-13 4.3L4.5 15.5M4.5 19.5v-4h4" />,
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
    <rect height="13" rx="2.5" width="17" x="3.5" y="5.5" />
    <path d="M4.5 8.5l7.5 5 7.5-5" />
  </>,
)

export const ArrowRightIcon = icon(<path d="M5 12h14M13 6l6 6-6 6" />)

export const ArrowUpIcon = icon(<path d="M12 19V5M6 11l6-6 6 6" />)

export const ArrowDownIcon = icon(<path d="M12 5v14M6 13l6 6 6-6" />)

export const DownloadIcon = icon(<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />)

export const PencilIcon = icon(<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />)

/** `out` */
export const ExternalIcon = icon(
  <path d="M10 5.5H7A1.5 1.5 0 0 0 5.5 7v10A1.5 1.5 0 0 0 7 18.5h10a1.5 1.5 0 0 0 1.5-1.5v-3M13.5 5.5h5v5M18.5 5.5l-7.5 7.5" />,
)

export const SignOutIcon = icon(
  <path d="M14 5.5h3A1.5 1.5 0 0 1 18.5 7v10a1.5 1.5 0 0 1-1.5 1.5h-3M9.5 8.5L6 12l3.5 3.5M6 12h8.5" />,
)

/** `chart` */
export const TrendIcon = icon(<path d="M4 19h16M6.5 15l4-4 3 3 5-6" />)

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
