import { PersonIcon } from '#/components/icons'
import { cx } from '#/styles/cx'

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/** The first letter of a name as one grapheme, upper-cased, or '' when the name has no letter. */
export function initialOf(name: string) {
  for (const { segment } of graphemes.segment(name)) {
    if (/\p{L}/u.test(segment)) {
      return segment.toUpperCase()
    }
  }
  return ''
}

/** A donor's initial on a raised disc. A name with no letter shows the person glyph. */
export function Avatar(props: { className?: string; name: string; size?: 'big' | 'small' }) {
  const { className, name, size = 'small' } = props
  const initial = initialOf(name)
  return (
    <span aria-hidden className={cx('ava', size === 'big' && 'big', className)}>
      {initial === '' ? <PersonIcon size={14} /> : initial}
    </span>
  )
}
