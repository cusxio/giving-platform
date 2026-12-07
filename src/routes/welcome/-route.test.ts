import { isRedirect } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'

const { Route: Give } = await import('../index')
const { Route: Welcome } = await import('./route')

const GIFT = { future: undefined, mission: undefined, offering: 10, tithe: 200 }

function contextFor(journey: string | null) {
  const user = { journey }
  return {
    isMaintenanceMode: false,
    queryClient: { query: () => Promise.resolve({ type: 'SUCCESS', user, value: { user } }) },
  }
}

async function thrownBy(run: () => unknown) {
  try {
    await run()
  } catch (error) {
    return error
  }
  return null
}

describe('a gift started before signing in', () => {
  it('goes with an unfinished account to the welcome steps', async () => {
    expect.hasAssertions()

    const beforeLoad = Give.options.beforeLoad as unknown as (options: object) => unknown
    const thrown = await thrownBy(() => beforeLoad({ context: contextFor(null), search: GIFT }))

    expect(isRedirect(thrown)).toBe(true)
    expect(thrown).toMatchObject({ options: { search: GIFT, to: '/welcome' } })
  })

  it('is kept in the welcome address', () => {
    expect.hasAssertions()

    const validate = Welcome.options.validateSearch as (
      search: Record<string, unknown>,
    ) => Record<string, unknown>

    expect(validate({ offering: '10', tithe: 200 })).toStrictEqual(GIFT)
  })

  it('goes back to Give when the account is already set up', async () => {
    expect.hasAssertions()

    const loader = Welcome.options.loader as unknown as (options: object) => unknown
    const thrown = await thrownBy(() => loader({ context: contextFor('start_fresh'), deps: GIFT }))

    expect(isRedirect(thrown)).toBe(true)
    expect(thrown).toMatchObject({ options: { search: GIFT, to: '/' } })
  })
})
