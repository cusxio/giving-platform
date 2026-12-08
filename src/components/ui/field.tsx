import { Field as BaseField } from '@base-ui/react/field'
import type { ReactNode } from 'react'

import { cx } from '#/styles/cx'

interface FieldProps extends Omit<BaseField.Control.Props, 'className'> {
  /** Hides the label from sight; a screen reader still reads it. */
  hideLabel?: boolean
  /** A glyph at the start of the field. */
  icon?: ReactNode
  label: string
}

/** A labelled text field on the well. Its edge brightens on focus instead of showing a ring. */
export function Field(props: FieldProps) {
  const { hideLabel = false, icon, label, ...control } = props
  return (
    <BaseField.Root className="flex flex-col gap-1.5">
      <BaseField.Label className={cx('text-small text-fg-secondary', hideLabel && 'sr-only')}>
        {label}
      </BaseField.Label>
      <span className="field">
        {icon}
        <BaseField.Control {...control} />
      </span>
    </BaseField.Root>
  )
}
