import { defaultParseSearch } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'

import { linkedGift, opensOnDetails, parseFundSearch } from './fund-search'

const giftFrom = (query: string) => linkedGift(parseFundSearch(defaultParseSearch(query)))

describe('a giving link', () => {
  it('fills in each amount the link names', () => {
    expect.hasAssertions()

    const gift = giftFrom('?tithe=50&offering=12.5&mission=0100&future=%2220%22')

    expect(gift).toStrictEqual({ future: '20', mission: '100', offering: '12.5', tithe: '50' })
    expect(opensOnDetails(gift)).toBe(true)
  })

  it('keeps an amount outside the range, so the page can say why, and opens on the amounts', () => {
    expect.hasAssertions()

    const gifts = ['?tithe=99999999&offering=5000000', '?tithe=0.5&offering=10'].map((link) =>
      giftFrom(link),
    )

    expect(gifts).toStrictEqual([
      { offering: '5000000', tithe: '99999999' },
      { offering: '10', tithe: '0.5' },
    ])
    expect(gifts.map((gift) => opensOnDetails(gift))).toStrictEqual([false, false])
  })

  it('leaves out a param that is not an amount', () => {
    expect.hasAssertions()

    expect(
      [
        '-5',
        'abc',
        '50.555',
        'Infinity',
        'NaN',
        'true',
        '[50]',
        '',
        '1e400',
        '%2250.%22',
        '%22%2050%22',
      ].map((tithe) => giftFrom(`?tithe=${tithe}`)),
    ).toStrictEqual(Array.from({ length: 11 }, () => ({})))
  })

  it('keeps the good amounts beside a bad one', () => {
    expect.hasAssertions()

    expect(giftFrom('?tithe=50&offering=-5')).toStrictEqual({ tithe: '50' })
  })

  it('opens on the amounts when the link names no amount', () => {
    expect.hasAssertions()

    expect([giftFrom(''), giftFrom('?tithe=0')].map((gift) => opensOnDetails(gift))).toStrictEqual([
      false,
      false,
    ])
  })

  it('names every fund so no raw param survives', () => {
    expect.hasAssertions()

    expect(parseFundSearch({ tithe: 'abc' })).toStrictEqual({
      future: undefined,
      mission: undefined,
      offering: undefined,
      tithe: undefined,
    })
  })
})
