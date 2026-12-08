import { describe, expect, it } from 'vitest'

import type { StartContributionResponse } from '#/modules/payments'

import { sendGift, submissionOutcome } from './submission-outcome'

const guest = (res: StartContributionResponse) => submissionOutcome(res, false)
const invalid = (...paths: string[]): StartContributionResponse => ({
  errors: paths.map((path) => ({ message: 'Invalid', path })),
  type: 'VALIDATION_ERROR',
})

describe('the answer to Pay', () => {
  it('asks a guest whose email has an account to sign in, with no toast', () => {
    expect.hasAssertions()

    expect(guest({ error: { code: 'EMAIL_EXISTS' }, type: 'BUSINESS_ERROR' })).toStrictEqual({
      kind: 'email-has-account',
    })
  })

  it('says under the email that it belongs to another account, with no toast', () => {
    expect.hasAssertions()

    expect(guest({ error: { code: 'USER_MISMATCH' }, type: 'BUSINESS_ERROR' })).toStrictEqual({
      errors: { email: 'This email cannot be used while you’re logged in.' },
      kind: 'field-errors',
    })
  })

  it('names the email that has an account, so the review offers to sign in with it', async () => {
    expect.hasAssertions()

    const sent = await sendGift(
      { email: 'donor@example.test' },
      () => Promise.resolve({ error: { code: 'EMAIL_EXISTS' }, type: 'BUSINESS_ERROR' }),
      false,
    )

    expect(sent).toStrictEqual({ email: 'donor@example.test', kind: 'email-has-account' })
  })

  it('shows only the invalid request toast for an INVALID_REQUEST business error', () => {
    expect.hasAssertions()

    expect(guest({ error: { code: 'INVALID_REQUEST' }, type: 'BUSINESS_ERROR' })).toStrictEqual({
      kind: 'toast',
      toast: 'invalid-request',
    })
  })

  it('shows only the saved card toast when the card can’t be used', () => {
    expect.hasAssertions()

    expect(
      submissionOutcome(
        { error: { code: 'PAYMENT_METHOD_UNAVAILABLE' }, type: 'BUSINESS_ERROR' },
        true,
      ),
    ).toStrictEqual({ kind: 'toast', toast: 'card-unavailable' })
  })

  it('shows only an inline error for a validation error on a rendered guest field', () => {
    expect.hasAssertions()

    expect(
      guest({ errors: [{ message: 'Required', path: '/firstName' }], type: 'VALIDATION_ERROR' }),
    ).toStrictEqual({ errors: { firstName: 'Required' }, kind: 'field-errors' })
  })

  it('shows one toast for a validation error when the user is signed in', () => {
    expect.hasAssertions()

    expect(
      submissionOutcome(
        { errors: [{ message: 'Too short', path: '/lastName' }], type: 'VALIDATION_ERROR' },
        true,
      ),
    ).toStrictEqual({ kind: 'toast', toast: 'invalid-details' })
  })

  it.each(['/contributions/General', '/token', ''])(
    'shows one toast for a validation error on the non-field path %j',
    (path) => {
      expect.hasAssertions()

      expect(guest(invalid(path))).toStrictEqual({ kind: 'toast', toast: 'invalid-details' })
    },
  )

  it('shows one toast for several validation errors that have no rendered field', () => {
    expect.hasAssertions()

    expect(guest(invalid('/contributions/General', '/token'))).toStrictEqual({
      kind: 'toast',
      toast: 'invalid-details',
    })
  })

  it('shows one unexpected toast for a server error', () => {
    expect.hasAssertions()

    expect(guest({ type: 'SERVER_ERROR' })).toStrictEqual({ kind: 'toast', toast: 'unexpected' })
  })

  it('shows one unexpected toast when the request throws', async () => {
    expect.hasAssertions()

    const sent = await sendGift(
      { email: 'donor@example.test' },
      () => Promise.reject(new Error('network down')),
      false,
    )

    expect(sent).toStrictEqual({ email: 'donor@example.test', kind: 'toast', toast: 'unexpected' })
  })

  it('goes to eGHL’s page without a message on success', () => {
    expect.hasAssertions()

    expect(
      guest({ type: 'SUCCESS', value: { redirectURL: 'https://pay.example.test' } }),
    ).toStrictEqual({ kind: 'redirect', url: 'https://pay.example.test' })
  })
})
