import { describe, expect, it } from 'vitest'

import { money } from './format'

describe('an amount of money', () => {
  it.each([
    [840, 'RM 840'],
    [0, 'RM 0'],
    [1934.5, 'RM 1,934.50'],
    [10.05, 'RM 10.05'],
    [0.1 + 0.2, 'RM 0.30'],
    [19_857_986.15, 'RM 19,857,986.15'],
    [1935 + 2e-10, 'RM 1,935'],
  ])('reads %d as %s', (amount, text) => {
    expect.hasAssertions()

    expect(money(amount, false).replaceAll(/\s/gu, ' ')).toBe(text)
  })

  it('hides the digits while amounts are hidden', () => {
    expect.hasAssertions()

    expect(money(1934.5, true)).toBe('RM\u00A0•••')
  })
})
