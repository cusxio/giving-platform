import { describe, expect, it } from 'vitest'

import type { Amounts, AmountsAction } from './give-amounts'
import {
  amountsReducer,
  centsOf,
  draftCents,
  fillFrom,
  sameAmounts,
  toContributions,
  toSearch,
  totalCents,
} from './give-amounts'

const run = (actions: AmountsAction[], from: Amounts = {}) =>
  actions.reduce((amounts, action) => amountsReducer(amounts, action), from)

describe('the gift being built', () => {
  it('adds each fund’s amount to one total', () => {
    expect.hasAssertions()

    const amounts = run([
      { cents: 80_000, fund: 'tithe', type: 'set' },
      { cents: 4050, fund: 'offering', type: 'set' },
    ])

    expect(amounts).toStrictEqual({ offering: 4050, tithe: 80_000 })
    expect(totalCents(amounts)).toBe(84_050)
  })

  it('changes a fund’s amount in place', () => {
    expect.hasAssertions()

    const amounts = run([{ cents: 5000, fund: 'tithe', type: 'set' }], { tithe: 80_000 })

    expect(amounts).toStrictEqual({ tithe: 5000 })
  })

  it('removes one fund and keeps the rest', () => {
    expect.hasAssertions()

    const amounts = run([{ fund: 'tithe', type: 'remove' }], { offering: 4000, tithe: 80_000 })

    expect(amounts).toStrictEqual({ offering: 4000 })
    expect(totalCents(amounts)).toBe(4000)
  })

  it('fills a whole gift over what was there, and clears to nothing', () => {
    expect.hasAssertions()

    const filled = run([{ amounts: { mission: 1000 }, type: 'fill' }], { tithe: 80_000 })

    expect(filled).toStrictEqual({ mission: 1000 })
    expect(run([{ type: 'clear' }], filled)).toStrictEqual({})
    expect(totalCents({})).toBe(0)
  })

  it('calls two gifts the same only with the same amount to the same funds', () => {
    expect.hasAssertions()

    const last = { offering: 4000, tithe: 80_000 }

    expect(
      [
        { offering: 4000, tithe: 80_000 },
        { tithe: 80_000 },
        { offering: 4000, tithe: 80_000, mission: 100 },
        { offering: 4001, tithe: 80_000 },
      ].map((gift) => sameAmounts(gift, last)),
    ).toStrictEqual([true, false, false, false])
  })
})

describe('the amount field', () => {
  it.each([
    ['1', 100],
    ['12.5', 1250],
    ['800', 80_000],
    ['1.01', 101],
    ['5000000', 500_000_000],
    ['5000000.00', 500_000_000],
  ])('reads %j as %j cents', (typed, cents) => {
    expect.hasAssertions()
    expect(draftCents(typed)).toBe(cents)
  })

  it.each(['', '.', '0', '0.10', '0.99', '5000000.01', '9999999.99', '1.234', 'abc'])(
    'refuses %j',
    (typed) => {
      expect.hasAssertions()
      expect(draftCents(typed)).toBeNull()
    },
  )
})

describe('the review link', () => {
  it('names each amount in ringgit and reads it back in cents', () => {
    expect.hasAssertions()

    const amounts = { offering: 4050, tithe: 80_000 }

    expect(toSearch(amounts)).toStrictEqual({ offering: 40.5, tithe: 800 })
    expect(centsOf({ offering: '40.5', tithe: '800' })).toStrictEqual(amounts)
  })

  it('pays every fund in ringgit, 0 for a fund the gift leaves out', () => {
    expect.hasAssertions()

    expect(toContributions({ offering: 4050, tithe: 80_000 })).toStrictEqual({
      future: 0,
      mission: 0,
      offering: 40.5,
      tithe: 800,
    })
  })
})

describe('amounts handed over by another page', () => {
  it('keeps each fund an amount in range, in whole cents', () => {
    expect.hasAssertions()

    expect(fillFrom({ offering: 4000, tithe: 80_000 })).toStrictEqual({
      offering: 4000,
      tithe: 80_000,
    })
  })

  it('drops what no fund can take, and gives nothing when nothing is left', () => {
    expect.hasAssertions()

    expect(
      fillFrom({ builder: 100, future: 99, mission: 12.5, offering: '4000', tithe: 80_000 }),
    ).toStrictEqual({ tithe: 80_000 })
    expect(
      [undefined, null, 'tithe', {}, { tithe: 500_000_001 }].map((given) => fillFrom(given)),
    ).toStrictEqual([null, null, null, null, null])
  })
})
