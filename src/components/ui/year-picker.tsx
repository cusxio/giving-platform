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
 * A native select dressed as a pill, so a phone shows its own wheel.
 */
export function YearPicker<T extends string>(props: YearPickerProps<T>) {
  const { id, label, onChange, options, value } = props
  return (
    <label className="pick">
      <span className="sr-only">{label}</span>
      <select
        id={id}
        onChange={(event) => {
          const picked = options.find((option) => option.value === event.target.value)
          if (picked) {
            onChange(picked.value)
          }
        }}
        value={value}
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
