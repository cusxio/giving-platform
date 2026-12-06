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
      tithe: 50,
    })
  })
})
