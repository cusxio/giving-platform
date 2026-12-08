import type { ReactNode } from 'react'
import { useId } from 'react'

import { Card } from '#/components/page'
import { cx } from '#/styles/cx'

/** A titled card of rows, with a badge beside the title and a note under the card if it has them. */
export function Group(props: {
  aside?: ReactNode
  children: ReactNode
  className?: string
  note?: ReactNode
  title: string
}) {
  const { aside, children, className, note, title } = props
  const id = useId()
  return (
    <section aria-labelledby={id} className={cx('grp', className)}>
      <div className="grp-top">
        <h2 className="text-label text-fg-label uppercase" id={id}>
          {title}
        </h2>
        {aside}
      </div>
      <Card rows>{children}</Card>
      {note}
    </section>
  )
}
