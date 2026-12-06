import { useUpdatePrivacyModeMutation } from '#/modules/account'
import { cx } from '#/styles/cx'

import { EyeIcon, EyeOffIcon } from './icons'

/** Hides and shows amounts across the app. */
export function PrivacyToggle(props: { className?: string; privacyMode: boolean }) {
  const { className, privacyMode } = props
  const toggle = useUpdatePrivacyModeMutation()
  const label = privacyMode ? 'Show amounts' : 'Hide amounts'
  return (
    <button
      aria-label={label}
      aria-pressed={privacyMode}
      className={cx(
        'flex size-11 press items-center justify-center rounded-full transition-colors duration-160',
        privacyMode ? 'bg-raised text-fg' : 'text-fg-secondary hover:text-fg',
        className,
      )}
      onClick={() => {
        toggle.mutate(!privacyMode)
      }}
      title={label}
      type="button"
    >
      {privacyMode ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  )
}
