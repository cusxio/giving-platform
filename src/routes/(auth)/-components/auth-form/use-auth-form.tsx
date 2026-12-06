import { useFormStore, useFormSubmit, useStoreState } from '@ariakit/react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { toast } from '#/components/ui/toaster'
import { assertExhaustive } from '#/core/assert-exhaustive'
import type { RequestOtpResponse, VerifyOtpResponse } from '#/modules/auth'
import { useRequestOtpMutation, useVerifyOtpMutation } from '#/modules/auth'
import type { FundSearch } from '#/routes/-hooks/fund-search'

const fallback = 'Something unexpected has occurred. Please try again later.'

export function useAuthForm(
  mode: 'login' | 'signup',
  defaultEmail?: string,
  after: { gift?: FundSearch; receipt?: string } = {},
) {
  const [view, setView] = useState<'enter-email' | 'enter-otp'>('enter-email')
  const store = useFormStore({
    defaultValues: { email: defaultEmail ?? '', otp: '' },
    setValues(values) {
      if (view === 'enter-otp' && values.otp.length === 6) {
        void store.submit()
      }
    },
  })

  const requestOtp = useRequestOtpMutation()
  const verifyOtp = useVerifyOtpMutation()

  const navigate = useNavigate()

  useFormSubmit(store, async (state) => {
    const { otp, email } = state.values

    // Enter-email flow
    if (view === 'enter-email') {
      try {
        const res = await requestOtp.mutateAsync({ email, mode })

        if (!res) {
          toast.unexpected()
          return
        }

        switch (res.type) {
          case 'BUSINESS_ERROR':
          case 'VALIDATION_ERROR': {
            store.setError(
              store.names.email,
              // @ts-expect-error https://github.com/ariakit/ariakit/issues/2815
              getEnterEmailErrorMessage(email, res),
            )
            break
          }
          case 'SERVER_ERROR': {
            toast.unexpected()
            break
          }
          case 'SUCCESS': {
            setView('enter-otp')
            break
          }
        }
      } catch {
        toast.unexpected()
      }

      return
    }

    try {
      const res = await verifyOtp.mutateAsync({ email, mode, otp })

      if (!res) {
        return
      }

      switch (res.type) {
        case 'BUSINESS_ERROR':
        case 'VALIDATION_ERROR': {
          store.setError(store.names.otp, getEnterOtpErrorMessage(res))
          break
        }
        case 'SERVER_ERROR': {
          toast.unexpected()
          break
        }
        case 'SUCCESS': {
          if (mode === 'signup') {
            await navigate({ to: '/welcome' })
          } else if (after.receipt === undefined) {
            await navigate({ search: after.gift ?? {}, to: '/' })
          } else {
            await navigate({
              params: { transactionId: after.receipt },
              to: '/transaction/receipt/$transactionId',
            })
          }
          break
        }
        default: {
          assertExhaustive(res)
        }
      }
    } catch {
      toast.unexpected()
    }
  })

  const submitting = useStoreState(store, 'submitting')

  return { store, submitting, view }
}

function getEnterEmailErrorMessage(
  email: string,
  response: Exclude<RequestOtpResponse, { type: 'SUCCESS' }>,
) {
  if (response.type === 'BUSINESS_ERROR') {
    const { code } = response.error

    if (code === 'ALREADY_EXISTS') {
      return (
        <>
          This email address already exists.{' '}
          <Link className="font-bold underline" search={{ email }} to="/auth/login">
            Log in
          </Link>{' '}
          instead?
        </>
      )
    }

    if (code === 'RATE_LIMIT_EXCEEDED') {
      return response.error.message ?? 'Too many requests. Please try again later.'
    }

    return (
      <>
        There is no account associated with this email address. Consider{' '}
        <Link className="font-bold underline" search={{ email }} to="/welcome/signup">
          signing up
        </Link>
        ?
      </>
    )
  }

  if (response.type === 'VALIDATION_ERROR') {
    return response.errors[0]?.message ?? fallback
  }

  return fallback
}

function getEnterOtpErrorMessage(response: Exclude<VerifyOtpResponse, { type: 'SUCCESS' }>) {
  if (response.type === 'BUSINESS_ERROR') {
    const { code } = response.error

    if (code === 'INVALID_OR_EXPIRED_OTP') {
      return 'Invalid or expired code. Please check your code or request a new one.'
    }

    // RATE_LIMIT_EXCEEDED
    return response.error.message ?? 'Too many attempts. Please try again later.'
  }

  if (response.type === 'VALIDATION_ERROR') {
    return response.errors[0]?.message ?? fallback
  }

  return fallback
}
