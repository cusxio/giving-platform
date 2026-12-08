import { describe, expect, it } from 'vitest'

import { money } from './format'

describe('an amount of money', () => {
  it.each([
    [1934, 'RM\u00A01,934'],
    [1934.5, 'RM\u00A01,934.50'],
    [1934.05, 'RM\u00A01,934.05'],
    [0.1 + 0.2, 'RM\u00A00.30'],
    [19_857_986.15, 'RM\u00A019,857,986.15'],
    [1935 + 2e-10, 'RM\u00A01,935'],
  ])('reads %d as %s', (amount, text) => {
    expect.hasAssertions()

    expect(money(amount, false)).toBe(text)
  })

  it('hides the digits while amounts are hidden', () => {
    expect.hasAssertions()

    expect(money(1934.5, true)).toBe('RM •••')
  })
})
