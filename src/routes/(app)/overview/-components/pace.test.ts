import { describe, expect, it } from 'vitest'

import { axisTop, paceStyle } from './pace'

describe('the hero chart', () => {
  it('tops the amount axis at twice a round step just above half the largest total', () => {
    expect.hasAssertions()

    expect(axisTop(5900)).toBe(6000)
    expect(axisTop(6000)).toBe(6000)
    expect(axisTop(6001)).toBe(8000)
    expect(axisTop(210)).toBe(300)
    expect(axisTop(0)).toBe(100)
  })

  it('draws this year solid, the picked year blue, and older years dashed and fading', () => {
    expect.hasAssertions()

    expect(paceStyle(2026, 2026, 2026)).toMatchObject({ color: 'var(--color-fg)', dashed: false })
    expect(paceStyle(2025, 2026, 2025)).toMatchObject({ color: 'var(--color-link)', opacity: 1 })
    expect(paceStyle(2024, 2026, 2026)).toMatchObject({ dashed: true, opacity: 0.5 })
  })
})
