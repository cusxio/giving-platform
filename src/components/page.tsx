import type { ComponentProps, ReactNode } from 'react'

import { cx } from '#/styles/cx'

/**
 * A page's column: `col` (480) for one task, `mid` (840) for reading. It rises on first load only.
 */
export function Page(props: { children: ReactNode; className?: string; width: 'col' | 'mid' }) {
  return <div className={cx('page', props.width, props.className)}>{props.children}</div>
}

/**
 * The page's title, with a line under it if it has one.
 */
export function PageHead(props: { children?: ReactNode; className?: string; title: ReactNode }) {
  return (
    <div className={cx('head', props.className)}>
      <h1 className="text-display text-balance">{props.title}</h1>
      {props.children}
    </div>
  )
}

/**
 * A labelled section: the label, and a link beside it if any, over the section's content.
 */
export function Section(props: {
  action?: ReactNode
  children: ReactNode
  className?: string
  label: string
}) {
  return (
    <section aria-label={props.label} className={props.className}>
      <div className="sec">
        <h2 className="text-label text-fg-label uppercase">{props.label}</h2>
        {props.action}
      </div>
      {props.children}
    </section>
  )
}

/**
 * The surface every group of content sits on. `rows` divides its children with a hairline.
 */
export function Card(props: ComponentProps<'div'> & { rows?: boolean }) {
  const { className, rows = false, ...rest } = props
  return <div className={cx('card', rows && 'rows', className)} {...rest} />
}

/**
 * A recessed area inside a card or a sheet.
 */
export function Well(props: ComponentProps<'div'>) {
  const { className, ...rest } = props
  return <div className={cx('well', className)} {...rest} />
}
