import * as v from 'valibot'

const emailSchema = v.pipe(v.string(), v.trim(), v.toLowerCase(), v.email())

/** Which step the address shows. The code step names the email the code went to. */
export interface AuthStep {
  email?: string
  step?: 'code'
}

/** Reads the step from the address. A code step without a good email is the email step. */
export function parseAuthStep(search: Record<string, unknown>): AuthStep {
  const email = v.safeParse(emailSchema, search.email)
  if (!email.success) {
    return { email: undefined, step: undefined }
  }
  return { email: email.output, step: search.step === 'code' ? 'code' : undefined }
}
