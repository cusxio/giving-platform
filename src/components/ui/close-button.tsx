import type { ComponentProps } from 'react'

import { CloseIcon } from '#/components/icons'
import { cx } from '#/styles/cx'

/** The round close in a sheet's header. A sheet renders its own close part through it. */
export function CloseButton(props: ComponentProps<'button'> & { label: string }) {
  const { className, label, ...rest } = props
  return (
    <button aria-label={label} className={cx('xbtn', className)} type="button" {...rest}>
      <CloseIcon />
    </button>
  )
}
