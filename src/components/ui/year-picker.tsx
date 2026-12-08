import { Select } from '@base-ui/react/select'
import { useState } from 'react'

import { CheckIcon, ChevronDownIcon } from '#/components/icons'

interface YearPickerProps<T extends string> {
  /** The trigger's id, for the browser checks. */
  id?: string
  label: string
  onChange: (value: T) => void
  options: readonly { label: string; value: T }[]
  value: T
}

/**
 * A pill that opens a menu of years below it, the picked one ticked. The menu never lays the picked
 * year over the pill: near the top of the window that leaves no room for the years above it, and the
 * list would scroll. It shows the picked year at once, while the page behind it still loads, and
 * follows `value` whenever that changes.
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
    <Select.Root
      items={options}
      onValueChange={(picked) => {
        if (picked !== null) {
          setShown(picked)
          onChange(picked)
        }
      }}
      value={shown}
    >
      <Select.Trigger aria-label={label} className="pick" id={id}>
        <Select.Value />
        <ChevronDownIcon size={14} />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="start"
          alignItemWithTrigger={false}
          className="pick-at"
          sideOffset={6}
        >
          <Select.Popup className="pick-menu">
            <Select.List className="pick-list">
              {options.map((option) => (
                <Select.Item className="pick-row" key={option.value} value={option.value}>
                  <Select.ItemIndicator className="pick-tick">
                    <CheckIcon size={16} />
                  </Select.ItemIndicator>
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
