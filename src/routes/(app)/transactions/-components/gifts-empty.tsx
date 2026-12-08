import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { buttonVariants } from '#/components/ui/button'
import { cx } from '#/styles/cx'

/** The list before any gift: what it will hold, and the way to give. */
export function GiftsEmpty() {
  const id = useId()
  return (
    <section aria-labelledby={id} className="card flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-title" id={id}>
          Your gifts will show up here
        </h2>
        <p className="text-pretty text-fg-secondary">
          Each gift lands in this list by month, with its funds, amount and status.
        </p>
      </div>
      <Link className={cx(buttonVariants.main, 'w-full')} to="/">
        Make your first gift
      </Link>
    </section>
  )
}
