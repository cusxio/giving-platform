import { cx } from '#/styles/cx'

/** A small turning ring in the ink around it. Under reduced motion it still turns, at half speed. */
export function Spinner(props: { className?: string }) {
  return <span aria-hidden className={cx('spin', props.className)} />
}
