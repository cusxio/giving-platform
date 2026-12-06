import type { ButtonProps } from '@ariakit/react'
import { Button as BaseButton } from '@ariakit/react'

import { cx } from '#/styles/cx'

const round = cx(
  'inline-flex shrink-0 press items-center justify-center gap-2 rounded-full font-medium select-none',
  'transition-[transform,opacity] disabled:cursor-default aria-disabled:cursor-default',
)

/**
 * One main action a screen, at 52. A second action at 48. A text button at 44.
 */
export const buttonVariants = {
  main: cx(
    round,
    'h-13 px-6 text-base',
    'bg-action text-on-action',
    'disabled:bg-disabled disabled:text-fg-label aria-disabled:bg-disabled aria-disabled:text-fg-label',
  ),
  second: cx(
    round,
    'h-12 px-5 text-base',
    'border border-hairline-strong bg-well text-fg',
    'disabled:text-fg-label aria-disabled:text-fg-label',
  ),
  text: cx(round, 'h-11 px-4 text-[15px]', 'text-fg-secondary hover:text-fg'),
}

export function Button(props: ButtonProps) {
  const { className, ...rest } = props
  return (
    <BaseButton
      className={cx('inline-flex items-center justify-center select-none', className)}
      {...rest}
    />
  )
}
