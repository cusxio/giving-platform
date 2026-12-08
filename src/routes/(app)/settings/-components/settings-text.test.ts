import { describe, expect, it } from 'vitest'

import { expiryLabel } from './settings-text'

describe('settings text', () => {
  it('reads eGHL’s expiry as month and short year', () => {
    expect.hasAssertions()

    expect(expiryLabel('202612')).toBe('Expires 12/26')
  })
})
