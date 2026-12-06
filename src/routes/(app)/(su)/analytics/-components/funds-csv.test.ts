import { describe, expect, it } from 'vitest'

import type { Analytics } from '#/modules/analytics'

import { fundsCsv, fundsCsvName } from './funds-csv'

const FUNDS: Analytics['funds'] = [
  { amount: 1234.5, fundName: 'Tithe', gifts: 12, guest: 34.5, prior: 1000, signedIn: 1200 },
  { amount: 0, fundName: 'Building, "new"', gifts: 0, guest: 0, prior: 75, signedIn: 0 },
]

describe('the funds CSV', () => {
  it('holds the funds table, quoting a field with a comma or quote', () => {
    expect.hasAssertions()

    expect(fundsCsv(FUNDS)).toBe(
      [
        'Fund,Received (RM),Same days last year (RM),Gifts,Signed in (RM),Guest (RM)',
        'Tithe,1234.50,1000.00,12,1200.00,34.50',
        '"Building, ""new""",0.00,75.00,0,0.00,0.00',
        '',
      ].join('\r\n'),
    )
    expect(fundsCsvName({ end: '2026-11-10', start: '2026-01-01' })).toBe(
      'funds-2026-01-01-to-2026-11-10.csv',
    )
  })
})
