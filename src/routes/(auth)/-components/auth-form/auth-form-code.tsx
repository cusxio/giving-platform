import { Link } from '@tanstack/react-router'

import { CheckIcon, ClockIcon, MailIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { InputOtp } from '#/components/ui/input-otp'
import { BusyRing } from '#/components/ui/spinner'
import { CODE_LIFETIME_MINUTES } from '#/modules/auth'
import { cx } from '#/styles/cx'

import type { afterSignIn } from './after-sign-in'
import type { CodeStatus, Step } from './use-auth-form'
import { useResendIn } from './use-auth-form'

interface AuthFormCodeProps {
  next: ReturnType<typeof afterSignIn>
  onChangeEmail: () => void
  onResend: () => void
  onType: (code: string) => void
  onVerify: (code: string) => void
  resending: boolean
  step: Extract<Step, { kind: 'code' }>
}

/** Key it by `step.sentAt`, so a new code starts with empty boxes and a fresh countdown. */
export function AuthFormCode(props: AuthFormCodeProps) {
  const { next, onChangeEmail, onResend, onType, onVerify, resending, step } = props
  const { code, sentTo, status } = step
  const left = useResendIn(step.sentAt)
  const verifying = status.kind === 'verifying'
  const failed = status.kind === 'wrong' || status.kind === 'refused'

  return (
    <div className="flex animate-rise flex-col px-1 pt-8">
      <span className="mb-5 flex size-13 items-center justify-center rounded-full border border-hairline bg-surface text-fg">
        <MailIcon size={22} />
      </span>
      <div className="flex flex-col gap-2 pb-7">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em]">
          Check your email
        </h1>
        <p className="text-pretty text-fg-secondary">
          We sent a 6-digit code to <span className="text-fg">{sentTo}</span>.{' '}
          <button
            className="-my-3 -ml-1.5 inline-flex h-11 items-center rounded-full px-1.5 font-medium text-link hover:text-link-hover"
            onClick={onChangeEmail}
            type="button"
          >
            Change email
          </button>
        </p>
      </div>

      <div className={cx(status.kind === 'wrong' && 'animate-shake')}>
        <InputOtp
          aria-label="Six-digit code"
          autoComplete="one-time-code"
          autoFocus
          disabled={verifying || status.kind === 'signed-in'}
          inputMode="numeric"
          onChange={onType}
          onComplete={onVerify}
          pattern="^[0-9]*$"
          tone={toneOf(status)}
          value={code}
        />
      </div>

      {status.kind === 'wrong' && (
        <p className="mt-3 animate-rise text-small text-pretty text-missed" role="alert">
          That code didn&apos;t work, or its {CODE_LIFETIME_MINUTES} minutes ran out. Use the newest
          email, or send a new code.
        </p>
      )}
      {status.kind === 'refused' && (
        <p className="mt-3 animate-rise text-small text-pretty text-missed" role="alert">
          {status.message}
        </p>
      )}
      {!failed && (
        <p className="mt-3 flex items-center gap-1.5 text-small text-fg-secondary">
          <ClockIcon size={14} />
          The code lasts {CODE_LIFETIME_MINUTES} minutes.
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2">
        <CodeActions
          code={code}
          left={left}
          next={next}
          onResend={onResend}
          onVerify={onVerify}
          resending={resending}
          status={status}
        />
      </div>
    </div>
  )
}

function CodeActions(
  props: Pick<AuthFormCodeProps, 'next' | 'onResend' | 'onVerify' | 'resending'> & {
    code: string
    left: number
    status: CodeStatus
  },
) {
  const { code, left, next, onResend, onVerify, resending, status } = props
  const verifying = status.kind === 'verifying'

  if (status.kind === 'signed-in') {
    return (
      <Link className={cx(buttonVariants.main, 'animate-rise')} {...next}>
        <CheckIcon className="animate-pop" strokeWidth={2} />
        You&apos;re signed in. Continue
      </Link>
    )
  }

  if (status.kind === 'wrong') {
    return (
      <div className="flex animate-rise flex-col gap-2">
        <ResendButton className={buttonVariants.main} onResend={onResend} resending={resending} />
        <button
          className={buttonVariants.text}
          onClick={() => {
            onVerify(code)
          }}
          type="button"
        >
          Try this code again
        </button>
      </div>
    )
  }

  return (
    <>
      <button
        className={cx(
          buttonVariants.main,
          verifying && 'disabled:bg-action! disabled:text-on-action!',
        )}
        disabled={!(code.length === 6 && status.kind === 'typing')}
        onClick={() => {
          onVerify(code)
        }}
        type="button"
      >
        {verifying && <BusyRing />}
        {verifying ? 'Signing in…' : 'Continue'}
      </button>
      {left > 0 ? (
        <p className="mt-2 flex h-11 items-center justify-center text-small text-fg-label">
          Didn&apos;t get it? Send a new code in {countdown(left)}
        </p>
      ) : (
        <div className="mt-2 flex items-center justify-center gap-0.5">
          <span className="text-small text-fg-label">Didn&apos;t get it?</span>
          <ResendButton
            className="h-11 rounded-full px-2 text-small font-medium text-link hover:text-link-hover"
            onResend={onResend}
            resending={resending}
          />
        </div>
      )}
      <p className="-mt-1.5 text-center text-small text-fg-label">
        It can land in spam or promotions.
      </p>
    </>
  )
}

function ResendButton(props: { className: string; onResend: () => void; resending: boolean }) {
  const { className, onResend, resending } = props
  return (
    <button aria-disabled={resending} className={className} onClick={onResend} type="button">
      {resending ? 'Sending…' : 'Send a new code'}
    </button>
  )
}

function countdown(seconds: number) {
  return `${Math.floor(seconds / 60).toString()}:${(seconds % 60).toString().padStart(2, '0')}`
}

function toneOf(status: CodeStatus) {
  if (status.kind === 'signed-in') {
    return 'done'
  }
  return status.kind === 'wrong' ? 'wrong' : 'typing'
}
