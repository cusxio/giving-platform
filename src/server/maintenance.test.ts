import { describe, expect, it, vi } from 'vitest'

import { maintenanceMiddleware } from './maintenance.server'

function answer(path: string) {
  const { server } = maintenanceMiddleware.options
  if (server === undefined) {
    throw new TypeError('maintenanceMiddleware has no server function')
  }
  return server({
    context: undefined,
    handlerType: 'serverFn',
    next: () => {
      throw new Error('passed through')
    },
    pathname: path,
    request: new Request(`https://app.give.test${path}`),
  })
}

describe('maintenance mode', () => {
  it('answers a server function call with a full page load of /', async () => {
    expect.hasAssertions()

    vi.stubEnv('MAINTENANCE_MODE', 'true')
    try {
      await expect(answer('/_serverFn/abc')).rejects.toMatchObject({
        options: { reloadDocument: true, to: '/' },
      })
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it.each(['/api/eghl/return', '/api/eghl/callback', '/uh-oh', '/transaction/receipt/T1'])(
    'lets a payment come back through %s',
    async (path) => {
      expect.hasAssertions()

      vi.stubEnv('MAINTENANCE_MODE', 'true')
      try {
        await expect(answer(path)).rejects.toThrow('passed through')
      } finally {
        vi.unstubAllEnvs()
      }
    },
  )

  it('still closes every other API route, the eGHL cron included', async () => {
    expect.hasAssertions()

    vi.stubEnv('MAINTENANCE_MODE', 'true')
    try {
      const response = (await answer('/api/eghl/cron')) as Response

      expect(response.status).toBe(503)
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
