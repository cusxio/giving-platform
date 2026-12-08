import type { ReactNode } from 'react'

import { EyeIcon, EyeOffIcon } from '#/components/icons'
import { MASKED_AMOUNT } from '#/core/formatters'
import { useUpdatePrivacyModeMutation } from '#/modules/account'

/**
 * Hides and shows amounts on every page. The choice is saved to the donor's account.
 */
export function PrivacyEye(props: { act?: string; privacyMode: boolean }) {
  const { act, privacyMode } = props
  const toggle = useUpdatePrivacyModeMutation()
  return (
    <button
      aria-label="Hide amounts"
      aria-pressed={privacyMode}
      className="eye"
      data-act={act}
      onClick={() => {
        toggle.mutate(!privacyMode)
      }}
      type="button"
    >
      {privacyMode ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  )
}

/**
 * An amount, or `RM •••` while amounts are hidden.
 */
export function Masked(props: { children: ReactNode; hidden: boolean }) {
  return props.hidden ? MASKED_AMOUNT : props.children
}
