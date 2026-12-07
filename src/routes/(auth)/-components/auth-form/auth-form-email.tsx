import type { FormStore } from '@ariakit/react'
import { Form, FormError, FormSubmit, useStoreState } from '@ariakit/react'
import { Link } from '@tanstack/react-router'
import type { Ref } from 'react'

import { InfoIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { BusyRing } from '#/components/ui/spinner'
import { config } from '#/core/brand'
import { cx } from '#/styles/cx'

import type { AuthMode } from './after-sign-in'
import type { EmailProblem } from './use-auth-form'

interface AuthFormEmailProps {
  emailRef: Ref<HTMLInputElement>
  mode: AuthMode
  onTryOther: () => void
  problem: EmailProblem
  sending: boolean
  store: FormStore<{ email: string }>
}

export function AuthFormEmail(props: AuthFormEmailProps) {
  const { emailRef, mode, onTryOther, problem, sending, store } = props
  const email = useStoreState(store, (state) => state.values.email.trim().toLowerCase())
  const withEmail = email === '' ? {} : { email }

  return (
    <div className="flex animate-rise flex-col px-1 pt-12">
      <div className="flex flex-col gap-2 pb-8">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em]">
          {mode === 'signup' ? 'Create an account' : 'Sign in to Collective'}
        </h1>
        <p className="text-pretty text-fg-secondary">
          We&apos;ll email you a six-digit code. No password.
        </p>
      </div>

      <Form
        className="flex flex-col gap-4"
        resetOnSubmit={false}
        store={store}
        validateOnBlur={false}
        validateOnChange={false}
      >
        <Input
          autoCapitalize="none"
          autoComplete="email"
          inputMode="email"
          label="Email"
          name={store.names.email}
          placeholder="you@example.com"
          ref={emailRef}
          spellCheck={false}
        />
        <FormError
          className="-mt-1.5 animate-rise text-small text-missed empty:hidden"
          name={store.names.email}
        />

        {problem === null ? (
          <FormSubmit
            className={cx(
              buttonVariants.main,
              'w-full aria-disabled:bg-action! aria-disabled:text-on-action! aria-disabled:opacity-85',
            )}
            disabled={sending}
          >
            {sending && <BusyRing />}
            {sending ? 'Sending your code…' : 'Email me a code'}
          </FormSubmit>
        ) : (
          <ProblemNote email={email} onTryOther={onTryOther} problem={problem} />
        )}
      </Form>

      {mode === 'login' ? (
        problem === null && (
          <div className="mt-7 flex items-center justify-center gap-1 border-t border-hairline pt-5">
            <span className="text-small text-fg-label">New to Collective?</span>
            <Link
              className={cx(buttonVariants.text, 'px-2.5 text-small text-fg')}
              search={withEmail}
              to="/welcome/signup"
            >
              Create an account
            </Link>
          </div>
        )
      ) : (
        <div className="mt-7 flex flex-col items-center gap-2 border-t border-hairline pt-5">
          <p className="text-center text-[12px] leading-[1.6] text-balance text-fg-label">
            By creating an account, you agree to our{' '}
            <a className="text-link hover:text-link-hover" href={config.termsURL}>
              Terms of Use
            </a>
            ,{' '}
            <a className="text-link hover:text-link-hover" href={config.privacyURL}>
              Privacy Policy
            </a>{' '}
            and{' '}
            <a className="text-link hover:text-link-hover" href={config.refundURL}>
              Refund Policy
            </a>
            .
          </p>
          <div className="flex items-center gap-1">
            <span className="text-small text-fg-label">Already have an account?</span>
            <Link
              className={cx(buttonVariants.text, 'px-2.5 text-small text-fg')}
              search={withEmail}
              to="/auth/login"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

/** Login found no account for the email, or signup found one: offer the other door. */
function ProblemNote(props: {
  email: string
  onTryOther: () => void
  problem: 'has-account' | 'no-account'
}) {
  const { email, onTryOther, problem } = props
  return (
    <div className="flex animate-rise flex-col gap-2">
      <output className="mb-2 flex items-start gap-2.5 rounded-well bg-surface px-3.5 py-3 text-small text-pretty text-fg-secondary">
        <InfoIcon className="mt-px shrink-0 text-link" size={16} />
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
        <Link className={buttonVariants.main} search={{ email }} to="/welcome/signup">
          Create an account with this email
        </Link>
      ) : (
        <Link className={buttonVariants.main} search={{ email }} to="/auth/login">
          Sign in with this email
        </Link>
      )}
      <button className={buttonVariants.text} onClick={onTryOther} type="button">
        Try a different email
      </button>
    </div>
  )
}
