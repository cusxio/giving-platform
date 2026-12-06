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
  it('keeps a fund, a later page and a year', () => {
    expect.hasAssertions()

    expect(validateSearch({ fund: 'tithe', page: 3, year: 'all' })).toStrictEqual({
      fund: 'tithe',
      page: 3,
      year: 'all',
    })
  })

  it('drops each bad value on its own, keeping the rest', () => {
    expect.hasAssertions()

    expect(validateSearch({ fund: 'building', page: 1, year: 2025 })).toStrictEqual({
      fund: undefined,
      page: undefined,
      year: 2025,
    })
    expect(validateSearch({ fund: 'mission', page: 2.5, year: 1999 })).toStrictEqual({
      fund: 'mission',
      page: undefined,
      year: undefined,
    })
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
