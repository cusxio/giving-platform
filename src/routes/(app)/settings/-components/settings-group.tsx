import type { ReactNode } from 'react'
import { useId } from 'react'

import { cx } from '#/styles/cx'

const heading = 'px-1 text-label text-fg-label uppercase'
export const note = 'mx-1 mt-2 text-small text-pretty text-fg-label'
export const divided = 'border-t border-hairline'

/** A titled card of rows. `delay` staggers its rise after the ones above. */
export function Group(props: {
  aside?: ReactNode
  children: ReactNode
  delay: number
  footnote?: ReactNode
  title: string
}) {
  const { aside, children, delay, footnote, title } = props
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="animate-rise"
      style={{ animationDelay: `${delay.toString()}ms` }}
    >
      <div className="mb-2 flex h-6 items-center justify-between">
        <h2 className={heading} id={id}>
          {title}
        </h2>
        {aside}
      </div>
      <div className="overflow-hidden rounded-card border border-hairline bg-surface">
        {children}
      </div>
      {footnote}
    </section>
  )
}

/** A row that turns a setting on and off. */
export function SwitchRow(props: {
  checked: boolean
  hint: string
  label: string
  onToggle: () => void
}) {
  const { checked, hint, label, onToggle } = props
  const id = useId()
  return (
    <button
      aria-checked={checked}
      aria-describedby={`${id}-hint`}
      aria-labelledby={`${id}-label`}
      className="flex min-h-18 w-full items-center gap-3 px-4 py-3 text-left"
      onClick={onToggle}
      role="switch"
      type="button"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={`${id}-label`}>{label}</span>
        <span className="text-small text-pretty text-fg-secondary" id={`${id}-hint`}>
          {hint}
        </span>
      </span>
      <span
        aria-hidden
        className={cx(
          'relative h-7.5 w-12.5 shrink-0 rounded-full transition-colors duration-160',
          checked ? 'bg-action' : 'bg-grabber',
        )}
      >
        <span
          className={cx(
            'absolute top-0.75 left-0.75 size-6 rounded-full bg-white shadow-sm',
            'transition-transform duration-220 ease-(--ease-calm)',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  )
}
