import type { ReactNode } from 'react'

interface FilterChipsProps<T extends string> {
  /** The `data-act` each chip carries, for the browser checks. */
  act?: string
  label: string
  onChange: (value: T) => void
  options: readonly { label: string; mark?: ReactNode; value: T }[]
  value: T
}

/**
 * A row of pressed buttons, one on at a time. It scrolls sideways, bleeds to the page edge on a
 * phone, and keeps its scroll when a chip is picked.
 */
export function FilterChips<T extends string>(props: FilterChipsProps<T>) {
  const { act, label, onChange, options, value } = props
  return (
    <fieldset aria-label={label} className="filter">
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
          {option.mark}
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
