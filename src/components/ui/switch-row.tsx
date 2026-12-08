import type { ReactNode } from 'react'

interface SwitchRowProps {
  /** The `data-act` the row carries, for the browser checks. */
  act?: string
  checked: boolean
  disabled?: boolean
  hint?: ReactNode
  label: ReactNode
  onCheckedChange: (checked: boolean) => void
}

/**
 * A whole row that is a switch. The track is `span.switch` and its thumb the track's `::before`,
 * which the motion checks read, so this stays a native button rather than Base UI's Switch.
 */
export function SwitchRow(props: SwitchRowProps) {
  const { act, checked, disabled, hint, label, onCheckedChange } = props
  return (
    <button
      aria-checked={checked}
      className="srow"
      data-act={act}
      disabled={disabled}
      onClick={() => {
        onCheckedChange(!checked)
      }}
      role="switch"
      type="button"
    >
      <span className="grow">
        {label}
        {hint !== undefined && <small>{hint}</small>}
      </span>
      <span aria-hidden className="switch" />
    </button>
  )
}
