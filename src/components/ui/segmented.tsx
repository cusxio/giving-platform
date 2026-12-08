interface SegmentedProps<T extends string> {
  /** The `data-act` each button carries, for the browser checks. */
  act?: string
  label: string
  onChange: (value: T) => void
  options: readonly { label: string; value: T }[]
  value: T
}

/**
 * A switch between a few choices. The raised pill stays mounted and glides by transform, so a
 * second click mid-glide turns it from where it is.
 *
 *
 */
export function Segmented<T extends string>(props: SegmentedProps<T>) {
  const { act, label, onChange, options, value } = props
  const at = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  return (
    <fieldset aria-label={label} className="seg">
      <i
        aria-hidden
        style={{
          transform: `translateX(${at * 100}%)`,
          width: `calc((100% - 4px) / ${options.length})`,
        }}
      />
      {options.map((option) => (
        <button
          aria-pressed={option.value === value}
          data-act={act}
          data-v={option.value}
          key={option.value}
          onClick={() => {
            onChange(option.value)
          }}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
