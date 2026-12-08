import { isRedirect } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'

const { Route } = await import('./route')
const { Route: OldGift } = await import('../transaction/$transactionId')

const validateSearch = Route.options.validateSearch as (
  search: Record<string, unknown>,
) => Record<string, unknown>
const beforeLoad = OldGift.options.beforeLoad as unknown as (options: {
  params: { transactionId: string }
}) => unknown

describe('the gifts search', () => {
  it('keeps a fund and a year', () => {
    expect.hasAssertions()

    expect(validateSearch({ fund: 'tithe', year: 2025 })).toStrictEqual({
      fund: 'tithe',
      year: 2025,
    })
  })

  it('drops each bad value on its own, keeping the rest, and reads no page or every year', () => {
    expect.hasAssertions()

    expect(validateSearch({ fund: 'building', page: 2, year: 2025 })).toStrictEqual({
      fund: undefined,
      year: 2025,
    })
    expect(validateSearch({ fund: 'mission', year: 'all' })).toStrictEqual({
      fund: 'mission',
      year: undefined,
    })
    expect(validateSearch({ year: 1999 })).toStrictEqual({ fund: undefined, year: undefined })
  })
})

describe("a gift's old address", () => {
  it('opens its sheet over the gifts list', () => {
    expect.hasAssertions()

    let thrown: unknown = null
    try {
      beforeLoad({ params: { transactionId: 'T1' } })
    } catch (error) {
      thrown = error
    }

    expect(isRedirect(thrown)).toBe(true)
    expect(thrown).toMatchObject({
      options: { params: { transactionId: 'T1' }, to: '/transactions/$transactionId' },
    })
  })
})
