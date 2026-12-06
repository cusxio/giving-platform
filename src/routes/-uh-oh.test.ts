import { describe, expect, it } from 'vitest'

import { Route } from './uh-oh'

const validate = Route.options.validateSearch as (search: Record<string, unknown>) => {
  gift?: string
}

describe('/uh-oh', () => {
  it('keeps the gift a failed eGHL return names', () => {
    expect.hasAssertions()

    expect(validate({ gift: 'T1000000000000000031' })).toStrictEqual({
      gift: 'T1000000000000000031',
    })
  })

  it.each([{}, { gift: '' }, { gift: '../admin' }, { gift: 42 }])(
    'shows the plain error for %o',
    (search) => {
      expect.hasAssertions()

      expect(validate(search)).toStrictEqual({ gift: undefined })
    },
  )
})
