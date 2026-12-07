import { describe, expect, it } from 'vitest'

import { afterSignIn } from './after-sign-in'

describe('where sign in leads', () => {
  it('takes a new account to the welcome steps', () => {
    expect.hasAssertions()

    expect(afterSignIn('signup', { gift: { tithe: 50 } })).toStrictEqual({ to: '/welcome' })
  })

  it('takes a donor back to the receipt they signed in from', () => {
    expect.hasAssertions()

    expect(afterSignIn('login', { gift: { tithe: 50 }, receipt: 'T1' })).toStrictEqual({
      params: { transactionId: 'T1' },
      to: '/transaction/receipt/$transactionId',
    })
  })

  it('opens the gift a donor signed in to keep', () => {
    expect.hasAssertions()

    expect(afterSignIn('login', { gift: { offering: 10, tithe: 200 } })).toStrictEqual({
      search: { offering: 10, tithe: 200 },
      to: '/',
    })
  })

  it('takes a plain sign in to the overview', () => {
    expect.hasAssertions()

    expect(afterSignIn('login', {})).toStrictEqual({ to: '/overview' })
    expect(afterSignIn('login', { gift: { tithe: undefined } })).toStrictEqual({ to: '/overview' })
  })
})
