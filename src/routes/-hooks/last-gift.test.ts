import { describe, expect, it } from 'vitest'

import { backAfterGap, cleanAmount, lastGiftDay } from './last-gift'

const today = new Date('2026-12-06T04:00:00Z')

describe('the greeting after a gap', () => {
  it('greets a donor whose last gift is more than 90 days old', () => {
    expect.hasAssertions()
    expect(backAfterGap(new Date('2026-09-06T03:00:00Z'), today)).toBe(true)
  })

  it('keeps the usual lead within 90 days', () => {
    expect.hasAssertions()
    expect(backAfterGap(new Date('2026-09-07T05:00:00Z'), today)).toBe(false)
  })
})

describe('the last gift’s day', () => {
  it('names the day in Malaysia, not UTC', () => {
    expect.hasAssertions()
    expect(lastGiftDay(new Date('2026-10-07T17:00:00Z'), today)).toBe('8 Oct')
  })

  it('adds the year for a gift from another year', () => {
    expect.hasAssertions()
    expect(lastGiftDay(new Date('2025-10-08T03:00:00Z'), today)).toBe('8 Oct 2025')
  })
})

describe('the amount field', () => {
  it.each([
    ['0.5', '0.5'],
    ['1,000', '1000'],
    ['RM 12.345', '12.34'],
    ['1.2.3', '1.23'],
    ['.5', '.5'],
    ['abc', ''],
    ['007', '7'],
    ['00.5', '0.5'],
    ['0', '0'],
    ['12345678', '1234567'],
    ['99999999.999', '9999999.99'],
  ])('keeps %j as %j', (typed, kept) => {
    expect.hasAssertions()
    expect(cleanAmount(typed)).toBe(kept)
  })
})
