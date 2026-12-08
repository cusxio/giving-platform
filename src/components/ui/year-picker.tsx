import { useState } from 'react'

import { ChevronDownIcon } from '#/components/icons'

interface YearPickerProps<T extends string> {
  /** The select's id, for a label elsewhere or the browser checks. */
  id?: string
  label: string
  onChange: (value: T) => void
  options: readonly { label: string; value: T }[]
  value: T
}

/**
 * A native select dressed as a pill, so a phone shows its own wheel. It shows the picked year at
 * once, while the page behind it still loads, and follows `value` whenever that changes.
 */
export function YearPicker<T extends string>(props: YearPickerProps<T>) {
  const { id, label, onChange, options, value } = props
  const [shown, setShown] = useState(value)
  const [given, setGiven] = useState(value)
  if (value !== given) {
    setGiven(value)
    setShown(value)
  }
  return (
    <label className="pick">
      <span className="sr-only">{label}</span>
      <select
        id={id}
        onChange={(event) => {
          const picked = options.find((option) => option.value === event.target.value)
          if (picked) {
            setShown(picked.value)
            onChange(picked.value)
          }
        }}
        value={shown}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon size={14} />
    </label>
  )
}
