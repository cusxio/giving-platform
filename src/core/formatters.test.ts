import { describe, expect, it, vi } from 'vitest'

import { monthLabel, shortGiftId } from './formatters'

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']
const LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

describe('month label', () => {
  it.each(['2026-10-31T04:00:00Z', '2026-01-29T04:00:00Z', '2026-03-31T04:00:00Z'])(
    'labels every month correctly when today is %s',
    (today) => {
      expect.hasAssertions()

      vi.useFakeTimers()
      vi.setSystemTime(new Date(today))

      try {
        expect(Array.from({ length: 12 }, (_, i) => monthLabel(i + 1, 'short'))).toStrictEqual(
          SHORT,
        )
        expect(Array.from({ length: 12 }, (_, i) => monthLabel(i + 1, 'long'))).toStrictEqual(LONG)
      } finally {
        vi.useRealTimers()
      }
    },
  )
})

describe('short gift ID', () => {
  it('keeps the first six and last four characters of a gift ID', () => {
    expect.hasAssertions()

    expect(shortGiftId('T1000000000000000031')).toBe('T10000…0031')
  })

  it('leaves an ID short enough to read whole', () => {
    expect.hasAssertions()

    expect(shortGiftId('abc123')).toBe('abc123')
  })
})
