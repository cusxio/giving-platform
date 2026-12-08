import { describe, expect, it } from 'vitest'

import { money } from './format'

describe('an amount in ringgit', () => {
  it.each([
    [840, 'RM 840'],
    [1934.5, 'RM 1,934.50'],
    [10.05, 'RM 10.05'],
    [0, 'RM 0'],
  ])('shows %d as %s', (amount, shown) => {
    expect.hasAssertions()

    expect(money(amount, false).replaceAll(/\s/gu, ' ')).toBe(shown)
  })

  it('hides the digits under Hide amounts', () => {
    expect.hasAssertions()

    expect(money(1934.5, true)).toBe('RM •••')
  })
})
