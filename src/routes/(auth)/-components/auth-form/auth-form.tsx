import { useState } from 'react'

import type { AuthMode, SignInFrom } from './after-sign-in'
import { afterSignIn } from './after-sign-in'
import type { AuthStep } from './auth-step'
import { CodeStep } from './code-step'
import { EmailStep } from './email-step'

interface AuthFormProps extends AuthStep {
  from?: SignInFrom
  mode: AuthMode
  /** Moves to a step by changing the address, so a reload keeps it. */
  onStep: (step: AuthStep) => void
}

/** Sign in and sign up: an email step, then a code step. */
export function AuthForm(props: AuthFormProps) {
  const { email, from = {}, mode, onStep, step } = props
  // Coming back from the code puts the cursor in the email at once.
  const [cameBack, setCameBack] = useState(false)

  if (step === 'code' && email !== undefined) {
    return (
      <CodeStep
        email={email}
        key={email}
        mode={mode}
        next={afterSignIn(mode, from)}
        onChangeEmail={() => {
          setCameBack(true)
          onStep({ email })
        }}
      />
    )
  }

  return (
    <EmailStep
      autoFocus={cameBack}
      defaultEmail={email}
      mode={mode}
      onSent={(sentTo) => {
        onStep({ email: sentTo, step: 'code' })
      }}
    />
  )
}
