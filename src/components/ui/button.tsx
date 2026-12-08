import { Button as BaseButton } from '@base-ui/react/button'

import { cx } from '#/styles/cx'

import { Spinner } from './spinner'

type Variant = 'main' | 'second' | 'text'

/**
 * One main action a screen, white at 52. A second action on the well at 52. A text button at 44.
 * A link that looks like a button takes these classes on its own `<a>`.
 */
export const buttonVariants = {
  main: 'btn main',
  second: 'btn second',
  text: 'btn text',
} satisfies Record<Variant, string>

interface ButtonProps extends Omit<BaseButton.Props, 'className'> {
  block?: boolean
  className?: string
  variant: Variant
  /** The label while the action runs, such as "Opening eGHL…". The button keeps focus and its colour. */
  waiting?: string | false
}

export function Button(props: ButtonProps) {
  const { block = false, children, className, disabled, variant, waiting = false, ...rest } = props
  const busy = waiting !== false
  return (
    <BaseButton
      className={cx(buttonVariants[variant], block && 'w-full', className)}
      disabled={disabled === true || busy}
      focusableWhenDisabled={busy}
      {...rest}
    >
      {/* The idle label keeps its room while the waiting label shows, so the button never resizes. */}
      <span className="btn-labels">
        <span className={busy ? 'invisible' : undefined}>{children}</span>
        {busy && (
          <span>
            <Spinner />
            {waiting}
          </span>
        )}
      </span>
    </BaseButton>
  )
}
