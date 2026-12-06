import type { FormInputProps } from '@ariakit/react'
import { FormInput, FormLabel, VisuallyHidden } from '@ariakit/react'

import { cx } from '#/styles/cx'

interface InputProps extends Pick<
  FormInputProps,
  | 'autoCapitalize'
  | 'autoComplete'
  | 'className'
  | 'disabled'
  | 'inputMode'
  | 'maxLength'
  | 'name'
  | 'placeholder'
  | 'readOnly'
  | 'ref'
  | 'required'
  | 'spellCheck'
  | 'type'
> {
  hideLabel?: boolean
  label: string
}

export function Input(props: InputProps) {
  const { className, hideLabel, label, name, ...rest } = props
  return (
    <div className="flex flex-col gap-y-2">
      {hideLabel === true ? (
        <VisuallyHidden>
          <FormLabel name={name}>{label}</FormLabel>
        </VisuallyHidden>
      ) : (
        <FormLabel className="text-small font-medium text-fg-secondary" name={name}>
          {label}
        </FormLabel>
      )}
      <FormInput
        className={cx(
          'h-13 rounded-input border border-hairline bg-well px-4 text-base text-fg caret-link',
          'transition-colors duration-150 not-placeholder-shown:border-hairline-strong',
          'placeholder:text-fg-label focus:outline-none focus-visible:border-link',
          'aria-invalid:border-missed',
          'read-only:border-hairline read-only:bg-surface read-only:text-fg-secondary',
          'disabled:text-fg-label',
          className,
        )}
        name={name}
        {...rest}
      />
    </div>
  )
}
