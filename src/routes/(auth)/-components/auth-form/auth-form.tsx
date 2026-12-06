import { Form } from '@ariakit/react'

import type { FundSearch } from '#/routes/-hooks/fund-search'

import AuthFormEmail from './auth-form-email'
import { AuthFormOtp } from './auth-form-otp'
import { useAuthForm } from './use-auth-form'

interface AuthFormProps {
  email?: string
  /** A gift the donor started before signing in, to open again once they have. */
  gift?: FundSearch
  mode: 'login' | 'signup'
  /** The receipt a donor signed in from, to show again once they have. */
  receipt?: string
}

export function AuthForm(props: AuthFormProps) {
  const { mode, email, gift, receipt } = props
  const { store, submitting, view } = useAuthForm(mode, email, { gift, receipt })

  return (
    <Form
      className="w-full max-w-xs"
      resetOnSubmit={false}
      store={store}
      validateOnBlur={false}
      validateOnChange={false}
    >
      {view === 'enter-email' ? (
        <AuthFormEmail mode={mode} store={store} submitting={submitting} />
      ) : (
        <AuthFormOtp store={store} submitting={submitting} />
      )}
    </Form>
  )
}
