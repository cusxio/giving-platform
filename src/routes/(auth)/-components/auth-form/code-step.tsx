import { OTPField } from '@base-ui/react/otp-field'
import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { ClockIcon, MailIcon } from '#/components/icons'
import { Button } from '#/components/ui/button'
import { toast } from '#/components/ui/toaster'
import { CODE_LIFETIME_MINUTES, useRequestOtpMutation, useVerifyOtpMutation } from '#/modules/auth'

import type { AuthMode, afterSignIn } from './after-sign-in'
import { TOO_MANY } from './email-step'

/** How long the page waits before it offers to send another code. */
const RESEND_AFTER_MS = 45_000
const LENGTH = 6

type Status =
  | { kind: 'refused'; message: string }
  /** Signing in: the boxes hold still and keep their focus until the next page paints. */
  | { kind: 'typing' | 'verifying' | 'wrong' }

const TYPING: Status = { kind: 'typing' }

/** Key it by the email, so another address starts with empty boxes and a fresh wait. */
export function CodeStep(props: {
  email: string
  mode: AuthMode
  next: ReturnType<typeof afterSignIn>
  /** Runs as the link back to the email step is followed. */
  onChangeEmail: () => void
}) {
  const { email, mode, next, onChangeEmail } = props
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<Status>(TYPING)
  const [sentAt, setSentAt] = useState(Date.now)
  const [resending, setResending] = useState(false)
  const left = useSecondsUntil(sentAt + RESEND_AFTER_MS)
  const navigate = useNavigate()
  const requestOtp = useRequestOtpMutation()
  const verifyOtp = useVerifyOtpMutation()
  const verifying = status.kind === 'verifying'

  // The sixth digit answers in the same event that typed it.
  const verify = async (value: string) => {
    setStatus({ kind: 'verifying' })
    const res = await verifyOtp.mutateAsync({ email, mode, otp: value }).catch(() => null)
    // A signed-in caller is already on its way home.
    if (res === undefined) {
      return
    }
    switch (res?.type) {
      case 'SUCCESS': {
        await navigate(next)
        return
      }
      case 'BUSINESS_ERROR': {
        setStatus(
          res.error.code === 'RATE_LIMIT_EXCEEDED'
            ? { kind: 'refused', message: res.error.message ?? TOO_MANY }
            : { kind: 'wrong' },
        )
        return
      }
      case 'VALIDATION_ERROR': {
        setStatus({ kind: 'wrong' })
        return
      }
      case 'SERVER_ERROR':
      case undefined: {
        setStatus(TYPING)
        toast.unexpected()
      }
    }
  }

  const resend = async () => {
    if (resending) {
      return
    }
    setResending(true)
    const res = await requestOtp.mutateAsync({ email, mode }).catch(() => null)
    setResending(false)
    if (res?.type === 'SUCCESS') {
      setSentAt(Date.now())
      setCode('')
      setStatus(TYPING)
      document.querySelector<HTMLInputElement>('#code')?.focus()
    } else if (res?.type === 'BUSINESS_ERROR' && res.error.code === 'RATE_LIMIT_EXCEEDED') {
      setStatus({ kind: 'refused', message: res.error.message ?? TOO_MANY })
    } else {
      toast.unexpected()
    }
  }

  return (
    <>
      <span aria-hidden className="mailtile">
        <MailIcon />
      </span>
      <h1 className="text-display text-balance">Check your email</h1>
      <p className="sub lead">
        We sent a 6-digit code to
        <br />
        <b>{email}</b>.{' '}
        <Link
          className="linkish"
          onClick={onChangeEmail}
          search={(search) => ({ ...search, step: undefined })}
          to="."
        >
          Change email
        </Link>
      </p>

      <label className="sr-only" htmlFor="code">
        Six-digit code
      </label>
      {/* Base UI adds a hidden input for autofill beside the boxes; the wrapper sizes it too. */}
      <div className="codewrap">
        <OTPField.Root
          className="code"
          data-wrong={status.kind === 'wrong' ? '' : undefined}
          id="code"
          length={LENGTH}
          onValueChange={(value) => {
            setCode(value)
            if (status.kind !== 'typing') {
              setStatus(TYPING)
            }
          }}
          onValueComplete={(value) => void verify(value)}
          readOnly={verifying}
          value={code}
        >
          {Array.from({ length: LENGTH }, (_, index) => (
            <OTPField.Input
              aria-label={index === 0 ? undefined : `Digit ${(index + 1).toString()} of 6`}
              autoFocus={index === 0}
              key={index}
            />
          ))}
        </OTPField.Root>
      </div>

      <CodeNote status={status} />

      {status.kind === 'wrong' ? (
        <div className="flex flex-col gap-2">
          <Button
            block
            onClick={() => void resend()}
            variant="main"
            waiting={resending && 'Sending…'}
          >
            Send a new code
          </Button>
          <Button block onClick={() => void verify(code)} variant="text">
            Try this code again
          </Button>
        </div>
      ) : (
        <>
          <Button
            block
            data-act="code-go"
            disabled={code.length !== LENGTH || status.kind !== 'typing'}
            id="code-go"
            onClick={() => void verify(code)}
            variant="main"
            waiting={verifying && 'Signing in…'}
          >
            Continue
          </Button>
          <p className="auth-alt" id="resend">
            {left > 0 ? (
              `Send a new code in ${clock(left)}`
            ) : (
              <button
                aria-disabled={resending}
                className="linkish strong"
                data-act="resend"
                onClick={() => void resend()}
                type="button"
              >
                {resending ? 'Sending…' : 'Send a new code'}
              </button>
            )}
          </p>
          <p className="text-center text-small text-fg-label">It can land in spam or promotions.</p>
        </>
      )}
    </>
  )
}

/** Under the boxes: how long the code lasts, or why it failed. */
function CodeNote(props: { status: Status }) {
  const { status } = props
  if (status.kind === 'wrong' || status.kind === 'refused') {
    return (
      <p className="mt-3 mb-4 text-small text-pretty text-error" role="alert">
        {status.kind === 'refused'
          ? status.message
          : `That code didn’t work, or its ${CODE_LIFETIME_MINUTES.toString()} minutes ran out. Use the newest email, or send a new code.`}
      </p>
    )
  }
  return (
    <p className="mt-3 mb-4 flex items-center gap-1.5 text-small text-fg-label">
      <ClockIcon size={14} />
      The code lasts {CODE_LIFETIME_MINUTES} minutes.
    </p>
  )
}

/** Whole seconds left until `at`, ticking twice a second, so the count never skips a number. */
function useSecondsUntil(at: number) {
  const [now, setNow] = useState(() => at - RESEND_AFTER_MS)
  const left = Math.max(0, Math.ceil((at - Math.max(now, at - RESEND_AFTER_MS)) / 1000))
  const done = left === 0
  useEffect(() => {
    const id = done
      ? undefined
      : setInterval(() => {
          setNow(Date.now())
        }, 500)
    return () => {
      clearInterval(id)
    }
  }, [done])
  return left
}

function clock(seconds: number) {
  return `${Math.floor(seconds / 60).toString()}:${(seconds % 60).toString().padStart(2, '0')}`
}
