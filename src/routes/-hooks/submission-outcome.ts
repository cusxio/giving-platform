import { assertExhaustive } from '#/core/assert-exhaustive'
import type { StartContributionResponse } from '#/modules/payments'

/** The fields a guest fills in on the review. A signed-in donor gives as themselves. */
export type GuestField = 'email' | 'firstName' | 'lastName'

const GUEST_FIELDS: ReadonlySet<string> = new Set<GuestField>(['email', 'firstName', 'lastName'])

/** Each toast the review can raise, with its words. `unexpected` is the toaster's own. */
export const TOASTS = {
  'card-unavailable': {
    description: 'This card can’t be used right now. Please choose another payment method.',
    title: 'Saved Card Unavailable',
  },
  'invalid-details': {
    description: 'Please check your details and try again.',
    title: 'Invalid Details',
  },
  'invalid-request': {
    description: 'The total contribution amount must be greater than zero.',
    title: 'Invalid Request',
  },
} as const

export type Toast = keyof typeof TOASTS | 'unexpected'

/** What the review does with the server's answer to Pay. */
export type SubmissionOutcome =
  /** eGHL's page: the review stays locked until the browser leaves. */
  | { kind: 'redirect'; url: string }
  /** A guest typed the email of an account: offer to sign in and keep the gift. */
  | { kind: 'email-has-account' }
  /** Messages under the guest fields. */
  | { kind: 'field-errors'; errors: Partial<Record<GuestField, string>> }
  | { kind: 'toast'; toast: Toast }

/** A guest's field errors inline; anything the donor can't see or fix there is one toast. */
function validationOutcome(
  errors: readonly { message: string; path: string }[],
  authenticated: boolean,
): SubmissionOutcome {
  const shown = authenticated ? [] : errors.filter((error) => GUEST_FIELDS.has(error.path.slice(1)))
  if (shown.length < errors.length) {
    return { kind: 'toast', toast: 'invalid-details' }
  }
  return {
    errors: Object.fromEntries(shown.map((error) => [error.path.slice(1), error.message])),
    kind: 'field-errors',
  }
}

export function submissionOutcome(
  res: StartContributionResponse,
  authenticated: boolean,
): SubmissionOutcome {
  switch (res.type) {
    case 'BUSINESS_ERROR': {
      const { code } = res.error
      switch (code) {
        case 'EMAIL_EXISTS': {
          return { kind: 'email-has-account' }
        }
        case 'INVALID_REQUEST': {
          return { kind: 'toast', toast: 'invalid-request' }
        }
        case 'PAYMENT_METHOD_UNAVAILABLE': {
          return { kind: 'toast', toast: 'card-unavailable' }
        }
        case 'USER_MISMATCH': {
          return {
            errors: { email: 'This email cannot be used while you’re logged in.' },
            kind: 'field-errors',
          }
        }
        default: {
          return assertExhaustive(code)
        }
      }
    }
    case 'SERVER_ERROR': {
      return { kind: 'toast', toast: 'unexpected' }
    }
    case 'SUCCESS': {
      return { kind: 'redirect', url: res.value.redirectURL }
    }
    case 'VALIDATION_ERROR': {
      return validationOutcome(res.errors, authenticated)
    }
    default: {
      return assertExhaustive(res)
    }
  }
}

/**
 * Sends the gift and reads the answer. A request that throws, such as a dropped connection, is the
 * unexpected toast. The email a guest typed is the one an `email-has-account` answer is about.
 */
export async function sendGift<Input extends { email: string }>(
  input: Input,
  start: (input: Input) => Promise<StartContributionResponse>,
  authenticated: boolean,
): Promise<SubmissionOutcome & { email: string }> {
  try {
    return { ...submissionOutcome(await start(input), authenticated), email: input.email }
  } catch {
    return { email: input.email, kind: 'toast', toast: 'unexpected' }
  }
}
