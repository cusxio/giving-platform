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

/** What goes on the disc: the initial, or the person glyph for a name with no letter. */
export function AvatarFace(props: { name: string }) {
  const initial = initialOf(props.name)
  return initial === '' ? <PersonIcon size={14} /> : initial
}

/** A donor's initial on a raised disc. A link that is an avatar takes `.ava` and `AvatarFace`. */
export function Avatar(props: { className?: string; name: string; size?: 'big' | 'small' }) {
  const { className, name, size = 'small' } = props
  return (
    <span aria-hidden className={cx('ava', size === 'big' && 'big', className)}>
      <AvatarFace name={name} />
    </span>
  )
}
