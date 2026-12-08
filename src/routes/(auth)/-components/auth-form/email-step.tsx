import { Form } from '@base-ui/react/form'
import { Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { InfoIcon, MailIcon } from '#/components/icons'
import { Button, buttonVariants } from '#/components/ui/button'
import { Field } from '#/components/ui/field'
import { toast } from '#/components/ui/toaster'
import { config } from '#/core/brand'
import { useRequestOtpMutation } from '#/modules/auth'

import type { AuthMode } from './after-sign-in'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u
const NOT_AN_EMAIL = "That doesn't look like an email address. Check it and try again."
export const TOO_MANY = 'Too many tries. Please try again in a few minutes.'

/** Login found no account for the email, or signup found one. */
type Problem = 'has-account' | 'no-account'

function checkEmail(value: unknown) {
  const email = typeof value === 'string' ? value.trim() : ''
  if (email === '') {
    return 'Enter your email address.'
  }
  return EMAIL.test(email) ? null : NOT_AN_EMAIL
}

export function EmailStep(props: {
  autoFocus: boolean
  defaultEmail: string | undefined
  mode: AuthMode
  onSent: (email: string) => void
}) {
  const { autoFocus, defaultEmail, mode, onSent } = props
  const [email, setEmail] = useState(defaultEmail ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState<Problem | null>(null)
  const [sending, setSending] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const requestOtp = useRequestOtpMutation()
  const clean = email.trim().toLowerCase()
  const withEmail = clean === '' ? {} : { email: clean }

  const send = async () => {
    setSending(true)
    const res = await requestOtp.mutateAsync({ email: clean, mode }).catch(() => null)
    if (res?.type === 'SUCCESS') {
      // The button keeps "Sending your code…" until the code step paints.
      onSent(clean)
      return
    }
    setSending(false)
    switch (res?.type) {
      case 'BUSINESS_ERROR': {
        if (res.error.code === 'RATE_LIMIT_EXCEEDED') {
          setErrors({ email: res.error.message ?? TOO_MANY })
        } else {
          setProblem(res.error.code === 'NOT_EXISTS' ? 'no-account' : 'has-account')
        }
        return
      }
      case 'VALIDATION_ERROR': {
        setErrors({ email: NOT_AN_EMAIL })
        return
      }
      case 'SERVER_ERROR':
      case undefined: {
        toast.unexpected()
      }
    }
  }

  return (
    <>
      <h1 className="text-display text-balance">
        {mode === 'signup' ? 'Create an account' : 'Sign in to Collective'}
      </h1>
      <p className="sub lead">We’ll email you a six-digit code. No password.</p>

      <Form
        className="form"
        errors={errors}
        onFormSubmit={() => {
          if (!sending) {
            void send()
          }
        }}
      >
        <Field
          autoCapitalize="none"
          autoComplete="email"
          autoFocus={autoFocus}
          enterKeyHint="go"
          icon={<MailIcon />}
          label="Email"
          name="email"
          onValueChange={(value: string) => {
            setEmail(value)
            setProblem(null)
          }}
          placeholder="you@example.com"
          ref={input}
          spellCheck={false}
          type="email"
          validate={checkEmail}
          value={email}
        />

        {problem === null ? (
          <Button block type="submit" variant="main" waiting={sending && 'Sending your code…'}>
            Email me a code
          </Button>
        ) : (
          <ProblemNote
            email={clean}
            onTryOther={() => {
              setEmail('')
              setProblem(null)
              input.current?.focus()
            }}
            problem={problem}
          />
        )}

        {mode === 'signup' && (
          <p className="text-center text-small text-balance text-fg-label">
            By creating an account, you agree to our{' '}
            <a className="linkish" href={config.termsURL}>
              Terms of Service
            </a>
            ,{' '}
            <a className="linkish" href={config.privacyURL}>
              Privacy Policy
            </a>{' '}
            and{' '}
            <a className="linkish" href={config.refundURL}>
              Refund Policy
            </a>
            .
          </p>
        )}
      </Form>

      {problem === null &&
        (mode === 'login' ? (
          <p className="auth-alt">
            New to Collective?
            <Link className="linkish strong" search={withEmail} to="/welcome/signup">
              Create an account
            </Link>
          </p>
        ) : (
          <p className="auth-alt">
            Already have an account?
            <Link className="linkish strong" search={withEmail} to="/auth/login">
              Sign in
            </Link>
          </p>
        ))}
    </>
  )
}

/** Offers the other door: sign up for an email with no account, sign in for one that has one. */
function ProblemNote(props: { email: string; onTryOther: () => void; problem: Problem }) {
  const { email, onTryOther, problem } = props
  return (
    <div className="flex flex-col gap-2">
      <output className="well mb-2 flex items-start gap-2.5 px-3.5 py-3 text-small text-pretty text-fg-secondary">
        <InfoIcon className="mt-px shrink-0 text-fg-label" size={16} />
        {problem === 'no-account' ? (
          <span>
            <span className="font-medium text-fg">No account uses this email yet.</span> Create one
            with it.
          </span>
        ) : (
          <span>
            <span className="font-medium text-fg">An account already uses this email.</span> Sign in
            with it.
          </span>
        )}
      </output>
      {problem === 'no-account' ? (
        <Link className={`${buttonVariants.main} w-full`} search={{ email }} to="/welcome/signup">
          Create an account with this email
        </Link>
      ) : (
        <Link className={`${buttonVariants.main} w-full`} search={{ email }} to="/auth/login">
          Sign in with this email
        </Link>
      )}
      <button className={`${buttonVariants.text} w-full`} onClick={onTryOther} type="button">
        Try a different email
      </button>
    </div>
  )
}
