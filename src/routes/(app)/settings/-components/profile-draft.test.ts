import { describe, expect, it } from 'vitest'

import { draftOf } from './profile-draft'

const saved = { first: 'Daniel', last: 'Tan' }

describe('a name draft', () => {
  it('is unchanged when only spaces at the ends differ', () => {
    expect.hasAssertions()

    expect(draftOf(saved, { first: 'Daniel ', last: ' Tan' }).changed).toBe(false)
  })

  it('is changed when either name differs, and gives the trimmed names to save', () => {
    expect.hasAssertions()

    expect(draftOf(saved, { first: ' Dan ', last: 'Tan' })).toStrictEqual({
      changed: true,
      complete: true,
      next: { first: 'Dan', last: 'Tan' },
    })
  })

  it('is incomplete while either name is empty or only spaces', () => {
    expect.hasAssertions()

    expect(draftOf(saved, { first: '', last: 'Tan' })).toMatchObject({
      changed: true,
      complete: false,
    })
    expect(draftOf(saved, { first: 'Daniel', last: '   ' })).toMatchObject({
      changed: true,
      complete: false,
    })
  })
})
