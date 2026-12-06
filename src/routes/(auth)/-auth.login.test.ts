import { describe, expect, it } from 'vitest'

import { Route } from './auth.login'

const validate = Route.options.validateSearch as (
  search: Record<string, unknown>,
) => Record<string, unknown>

describe('/auth/login', () => {
  it('carries a guest’s gift through sign in', () => {
    expect.hasAssertions()

    expect(validate({ email: 'Donor@Example.test', offering: 10, tithe: '200' })).toStrictEqual({
      email: 'donor@example.test',
      future: undefined,
      mission: undefined,
      offering: 10,
      receipt: undefined,
      tithe: 200,
    })
  })

  it('drops a bad email or amount and keeps the rest', () => {
    expect.hasAssertions()

    expect(validate({ email: 'not-an-email', mission: 'lots', tithe: 50 })).toStrictEqual({
      email: undefined,
      future: undefined,
      mission: undefined,
      offering: undefined,
      receipt: undefined,
      tithe: 50,
    })
  })

  it('returns to a receipt only by its gift ID', () => {
    expect.hasAssertions()

    expect(validate({ receipt: 'T1000000000000000031' })).toMatchObject({
      receipt: 'T1000000000000000031',
    })
    expect(validate({ receipt: 'https://evil.test/' })).toMatchObject({ receipt: undefined })
    expect(validate({ receipt: '../../settings' })).toMatchObject({ receipt: undefined })
  })
})
