import { useFormStore, useFormSubmit, useFormValidate, useStoreState } from '@ariakit/react'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { toast } from '#/components/ui/toaster'
import { useRequestOtpMutation, useVerifyOtpMutation } from '#/modules/auth'

import type { AuthMode, SignInFrom } from './after-sign-in'
import { afterSignIn } from './after-sign-in'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

/** How long the page waits before it offers to send another code. */
const RESEND_AFTER_SECONDS = 60

/** Why the email step can't send a code: login found no account, or signup found one. */
export type EmailProblem = 'has-account' | 'no-account' | null

export type CodeStatus =
  | { kind: 'refused'; message: string }
  | { kind: 'signed-in' | 'typing' | 'verifying' | 'wrong' }

export type Step =
  | { code: string; kind: 'code'; sentAt: number; sentTo: string; status: CodeStatus }
  | { kind: 'email'; problem: EmailProblem }

const TYPING: CodeStatus = { kind: 'typing' }

export function useAuthForm(mode: AuthMode, defaultEmail: string | undefined, from: SignInFrom) {
  const [step, setStep] = useState<Step>({ kind: 'email', problem: null })
  const [resending, setResending] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const requestOtp = useRequestOtpMutation()
  const verifyOtp = useVerifyOtpMutation()
  const next = afterSignIn(mode, from)

  const store = useFormStore({
    defaultValues: { email: defaultEmail ?? '' },
    setValues() {
      setStep((now) =>
        now.kind === 'email' && now.problem !== null ? { ...now, problem: null } : now,
      )
    },
  })

  useFormValidate(store, ({ values }) => {
    const email = values.email.trim()
    if (email === '') {
      store.setError(store.names.email, 'Enter your email address.')
    } else if (!EMAIL.test(email)) {
      store.setError(store.names.email, NOT_AN_EMAIL)
    }
  })

  useFormSubmit(store, async ({ values }) => {
    const email = values.email.trim().toLowerCase()
    const res = await requestOtp.mutateAsync({ email, mode }).catch(() => null)
    switch (res?.type) {
      case 'SUCCESS': {
        setStep(codeSentTo(email))
        return
      }
      case 'BUSINESS_ERROR': {
        if (res.error.code === 'RATE_LIMIT_EXCEEDED') {
          store.setError(store.names.email, res.error.message ?? TOO_MANY)
        } else {
          setStep({
            kind: 'email',
            problem: res.error.code === 'NOT_EXISTS' ? 'no-account' : 'has-account',
          })
        }
        return
      }
      case 'VALIDATION_ERROR': {
        store.setError(store.names.email, NOT_AN_EMAIL)
        return
      }
      case 'SERVER_ERROR':
      case undefined: {
        toast.unexpected()
      }
    }
  })

  const sending = useStoreState(store, 'submitting')

  const setCode = (patch: Partial<Extract<Step, { kind: 'code' }>>) => {
    setStep((now) => (now.kind === 'code' ? { ...now, ...patch } : now))
  }

  const verify = async (sentTo: string, code: string) => {
    setCode({ status: { kind: 'verifying' } })
    const res = await verifyOtp.mutateAsync({ email: sentTo, mode, otp: code }).catch(() => null)
    // A signed-in caller is already on its way home.
    if (res === undefined) {
      return
    }
    switch (res?.type) {
      case 'SUCCESS': {
        setCode({ status: { kind: 'signed-in' } })
        await navigate(next)
        return
      }
      case 'BUSINESS_ERROR': {
        setCode({
          status:
            res.error.code === 'RATE_LIMIT_EXCEEDED'
              ? { kind: 'refused', message: res.error.message ?? TOO_MANY }
              : { kind: 'wrong' },
        })
        return
      }
      case 'VALIDATION_ERROR': {
        setCode({ status: { kind: 'wrong' } })
        return
      }
      case 'SERVER_ERROR':
      case undefined: {
        setCode({ status: TYPING })
        toast.unexpected()
      }
    }
  }

  const resend = async (sentTo: string) => {
    if (resending) {
      return
    }
    setResending(true)
    const res = await requestOtp.mutateAsync({ email: sentTo, mode }).catch(() => null)
    setResending(false)
    if (res?.type === 'SUCCESS') {
      setStep(codeSentTo(sentTo))
    } else if (res?.type === 'BUSINESS_ERROR' && res.error.code === 'RATE_LIMIT_EXCEEDED') {
      setCode({ status: { kind: 'refused', message: res.error.message ?? TOO_MANY } })
    } else {
      toast.unexpected()
    }
  }

  const backToEmail = (email: string) => {
    store.setValue(store.names.email, email)
    setStep({ kind: 'email', problem: null })
    requestAnimationFrame(() => emailRef.current?.focus())
  }

  return {
    backToEmail,
    emailRef,
    next,
    resend,
    resending,
    sending,
    step,
    store,
    typeCode: (code: string) => {
      setCode({ code, status: TYPING })
    },
    verify,
  }
}

const NOT_AN_EMAIL = "That doesn't look like an email address. Check it and try again."
const TOO_MANY = 'Too many tries. Please try again in a few minutes.'

function codeSentTo(email: string): Step {
  return { code: '', kind: 'code', sentAt: Date.now(), sentTo: email, status: TYPING }
}

/** Seconds until another code can be sent, counting down once a second. Key the caller by `sentAt`. */
export function useResendIn(sentAt: number) {
  const [now, setNow] = useState(sentAt)
  const left = Math.min(
    RESEND_AFTER_SECONDS,
    Math.max(0, RESEND_AFTER_SECONDS - Math.floor((now - sentAt) / 1000)),
  )
  useEffect(() => {
    const id =
      left > 0
        ? setTimeout(() => {
            setNow(Date.now())
          }, 1000)
        : undefined
    return () => {
      clearTimeout(id)
    }
  }, [left])
  return left
}
