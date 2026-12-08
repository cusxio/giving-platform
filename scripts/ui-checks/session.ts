// Signs a playwright context in as a fixture user without an email code. It does what verifyOtp
// does once a code checks out: insert a sessions row holding the HMAC of a fresh token, and send
// `__session=<id>.<token>`. It changes no app code. endSessions deletes every row it made.
//
// SESSION_SECRET must be the dev server's (mise.local.toml), or the hash never matches.
import { nanoid } from 'nanoid'

import { createTokenHasher } from '../../src/server/crypto.server.ts'

import { localDb, userIdOf } from './db.ts'
import type { CaseName } from './fixture-data.ts'

/** The cookie shape playwright's `context.addCookies` takes. */
export interface SessionCookie {
  httpOnly: boolean
  name: string
  sameSite: 'Lax'
  secure: boolean
  url: string
  value: string
}

const minted = new Map<CaseName, Promise<string>>()

async function mint(name: CaseName): Promise<string> {
  const secret = process.env.SESSION_SECRET
  if (secret === undefined || secret === '') {
    throw new Error('SESSION_SECRET is required. Run through mise so it matches the dev server.')
  }
  const id = nanoid()
  const rawToken = nanoid()
  await localDb().query(
    `insert into sessions (id, token_hash, user_id, expires_at) values ($1, $2, $3, now() + interval '30 days')`,
    [id, createTokenHasher(secret)(rawToken), await userIdOf(name)],
  )
  return `${id}.${rawToken}`
}

/** The session cookie for a fixture user, minted once per run. */
export async function sessionCookie(name: CaseName, baseUrl: string): Promise<SessionCookie> {
  let value = minted.get(name)
  if (value === undefined) {
    value = mint(name)
    minted.set(name, value)
  }
  return {
    httpOnly: true,
    name: '__session',
    sameSite: 'Lax',
    secure: true,
    url: baseUrl,
    value: await value,
  }
}

/** Deletes the sessions this run minted. */
export async function endSessions() {
  const ids = await Promise.all(
    [...minted.values()].map(async (value) => {
      const cookie = await value
      return cookie.split('.')[0]
    }),
  )
  minted.clear()
  if (ids.length > 0) {
    await localDb().query('delete from sessions where id = any($1)', [ids])
  }
}
