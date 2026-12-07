import { redirect } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'

/**
 * A donor who paid just before maintenance began still comes back through eGHL, and eGHL still
 * calls back, so these settle the payment and show its receipt, or the gift to look up.
 */
const PAYMENT_RETURN = new Set(['/api/eghl/callback', '/api/eghl/return', '/uh-oh'])
const RECEIPT_PREFIX = '/transaction/receipt/'

export const maintenanceMiddleware = createMiddleware().server(async ({ next, request }) => {
  if (process.env.MAINTENANCE_MODE !== 'true') {
    return next()
  }

  const { pathname } = new URL(request.url)

  if (pathname === '/' || PAYMENT_RETURN.has(pathname) || pathname.startsWith(RECEIPT_PREFIX)) {
    return next()
  }

  if (pathname.startsWith('/api/')) {
    return Response.json({ message: 'Service temporarily unavailable' }, { status: 503 })
  }

  throw redirect({ reloadDocument: true, replace: true, to: '/' })
})
