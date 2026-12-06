import { stringifySetCookie } from 'cookie'

import { constantTimeEqual } from '#/server/crypto.server'
import type { Deps } from '#/server/deps.server'

import { GIVING_DEVICE_HOURS } from './receipt'

// The cookie holds an HMAC of the gift ID, so someone who only has the receipt link cannot make one.
const cookieName = (transactionId: string) => `gift_${transactionId}`
const proof = (hashToken: Deps['hashToken'], transactionId: string) =>
  hashToken(`giving-device:${transactionId}`)

/** The cookie that lets the device that started a gift see its amounts for a day. */
export function givingDeviceCookie(hashToken: Deps['hashToken'], transactionId: string) {
  return stringifySetCookie({
    httpOnly: true,
    maxAge: GIVING_DEVICE_HOURS * 60 * 60,
    name: cookieName(transactionId),
    path: '/',
    sameSite: 'lax',
    secure: true,
    value: proof(hashToken, transactionId),
  })
}

/** Whether `readCookie` finds this gift's proof. */
export function gaveOnThisDevice(
  hashToken: Deps['hashToken'],
  transactionId: string,
  readCookie: (name: string) => string | undefined,
) {
  const value = readCookie(cookieName(transactionId))
  return value !== undefined && constantTimeEqual(value, proof(hashToken, transactionId))
}
