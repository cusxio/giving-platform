import type { AuthMode, SignInFrom } from './after-sign-in'
import { AuthFormCode } from './auth-form-code'
import { AuthFormEmail } from './auth-form-email'
import { useAuthForm } from './use-auth-form'

interface AuthFormProps extends SignInFrom {
  email?: string
  mode: AuthMode
}

/** Sign in and sign up: an email step, then a code step. */
export function AuthForm(props: AuthFormProps) {
  const { email, gift, mode, receipt } = props
  const auth = useAuthForm(mode, email, { gift, receipt })
  const { step } = auth

  if (step.kind === 'email') {
    return (
      <AuthFormEmail
        emailRef={auth.emailRef}
        mode={mode}
        onTryOther={() => {
          auth.backToEmail('')
        }}
        problem={step.problem}
        sending={auth.sending}
        store={auth.store}
      />
    )
  }

  return (
    <AuthFormCode
      key={step.sentAt}
      next={auth.next}
      onChangeEmail={() => {
        auth.backToEmail(step.sentTo)
      }}
      onResend={() => void auth.resend(step.sentTo)}
      onType={(code) => {
        auth.typeCode(code)
      }}
      onVerify={(code) => void auth.verify(step.sentTo, code)}
      resending={auth.resending}
      step={step}
    />
  )
}
