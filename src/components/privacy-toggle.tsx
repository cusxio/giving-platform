import { useUpdatePrivacyModeMutation } from '#/modules/account'
import { cx } from '#/styles/cx'

import { EyeIcon, EyeOffIcon } from './icons'

/** Hides and shows amounts across the app. `labelled` adds the state in words, as the overview shows it. */
export function PrivacyToggle(props: {
  className?: string
  labelled?: boolean
  privacyMode: boolean
}) {
  const { className, labelled = false, privacyMode } = props
  const toggle = useUpdatePrivacyModeMutation()
  const action = privacyMode ? 'Show amounts' : 'Hide amounts'
  const state = privacyMode ? 'Amounts hidden' : 'Amounts shown'
  return (
    <button
      aria-label={labelled ? `${state}, ${action.toLowerCase()}` : action}
      aria-pressed={privacyMode}
      className={cx(
        'flex h-11 press items-center justify-center gap-2 rounded-full transition-colors duration-160',
        labelled ? 'border border-hairline-strong px-3.5 text-[14px]' : 'w-11',
        privacyMode ? 'bg-raised text-fg' : 'text-fg-secondary hover:text-fg',
        className,
      )}
      onClick={() => {
        toggle.mutate(!privacyMode)
      }}
      title={action}
      type="button"
    >
      {privacyMode ? <EyeOffIcon /> : <EyeIcon />}
      {labelled && <span>{state}</span>}
    </button>
  )
}
