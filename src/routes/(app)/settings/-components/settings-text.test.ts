import { describe, expect, it } from 'vitest'

import { earlierLine, expiryLabel, nameProblem } from './settings-text'

describe('settings text', () => {
  it('names each empty name, and says nothing when both are filled', () => {
    expect.hasAssertions()

    expect(nameProblem({ first: true, last: true })).toBe('Enter your first and last name.')
    expect(nameProblem({ first: true, last: false })).toBe('Enter your first name.')
    expect(nameProblem({ first: false, last: true })).toBe('Enter your last name.')
    expect(nameProblem({ first: false, last: false })).toBe('')
  })

  it('reads eGHL’s expiry as month and short year', () => {
    expect.hasAssertions()

    expect(expiryLabel('202612')).toBe('Expires 12/26')
  })

  it('says where the earlier gifts count, in the board’s words', () => {
    expect.hasAssertions()

    expect(earlierLine(true, 3, 'RM 720')).toBe(
      '3 gifts, RM 720 in all, show in your history and totals. Nothing is moved or deleted either way, and you can change this whenever you like.',
    )
    expect(earlierLine(false, 3, 'RM 720')).toBe(
      '3 gifts, RM 720 in all, are left out of your history and totals. Nothing is moved or deleted either way, and you can change this whenever you like.',
    )
  })

  it('agrees with a single gift', () => {
    expect.hasAssertions()

    expect(earlierLine(true, 1, 'RM 50')).toMatch(/^1 gift, RM 50 in all, shows in/u)
    expect(earlierLine(false, 1, 'RM 50')).toMatch(/^1 gift, RM 50 in all, is left out/u)
  })
})
