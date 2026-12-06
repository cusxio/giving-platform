import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { HeartIcon, ListIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { cx } from '#/styles/cx'

/** Two rows of grey bars, the shape a gift takes in the list. */
const sketch = [
  { dots: ['bg-fund-tithe', 'bg-fund-offering'], title: 'w-24', sub: 'w-14', amount: 'w-13' },
  { dots: ['bg-fund-mission'], title: 'w-18', sub: 'w-12', amount: 'w-11' },
]

/** The list before any gift: what it will hold, and the way to give. */
export function GiftsEmpty() {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex animate-rise flex-col items-center gap-5 rounded-card border border-hairline bg-surface px-5 pt-7 pb-5 text-center [animation-delay:40ms]"
    >
      <span
        aria-hidden
        className="flex size-13 animate-pop items-center justify-center rounded-full bg-well"
      >
        <ListIcon size={22} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-title" id={id}>
          Your gifts will show up here
        </h2>
        <p className="text-balance text-fg-secondary">
          Each gift lands in this list by month, with its funds, amount and status. Tap one for its
          receipt details.
        </p>
      </div>
      <div aria-hidden className="flex w-full flex-col rounded-well bg-well px-4">
        {sketch.map((row, index) => (
          <div
            className={cx('flex h-15 items-center gap-3', index > 0 && 'border-t border-hairline')}
            key={row.title}
          >
            <span className="flex w-7.5 items-center">
              {row.dots.map((dot, at) => (
                <span
                  className={cx(
                    'size-3.5 rounded-full border-2 border-well',
                    dot,
                    at > 0 && '-ml-1.25',
                  )}
                  key={dot}
                />
              ))}
            </span>
            <span className="flex flex-1 flex-col gap-1.5">
              <span className={cx('h-2 rounded-full bg-raised', row.title)} />
              <span className={cx('h-2 rounded-full bg-raised', row.sub)} />
            </span>
            <span className={cx('h-2 rounded-full bg-raised', row.amount)} />
          </div>
        ))}
      </div>
      <Link className={cx(buttonVariants.main, 'w-full')} to="/">
        <HeartIcon />
        Make your first gift
      </Link>
    </section>
  )
}
