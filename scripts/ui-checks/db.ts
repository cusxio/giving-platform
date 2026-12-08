// The database side of the checks: fixture rows, sessions, and the cleanup after a run.
// Everything here runs only against a database on this machine, and touches only rows of users whose
// email ends in check.test, and their gifts, whose IDs start with CHK.
//
// Raw SQL, like scripts/seed-local.ts: AGENTS.md keeps app SQL in repositories, and this is a
// local-only tool outside the app.
import { createHash } from 'node:crypto'

import { Pool } from '@neondatabase/serverless'

import { configureNeonDriver } from '../../src/server/db-endpoints.ts'

import type { CaseName } from './fixture-data.ts'
import { CASES, FIXTURE_DOMAIN, FIXTURES, ID_PREFIX, toCents } from './fixture-data.ts'

const LOCAL_HOSTS = new Set(['127.0.0.1', '::1', '[::1]', 'localhost'])
const isLocal = (host: string) =>
  LOCAL_HOSTS.has(host) || host === 'localtest.me' || host.endsWith('.localtest.me')

/** Rows of fixture users. Both forms, because two fixture emails use a check.test subdomain. */
const FIXTURE_USERS = `select id from users where email like '%@${FIXTURE_DOMAIN}' or email like '%.${FIXTURE_DOMAIN}'`

let pool: Pool | undefined

/** The pool for DATABASE_URL. Refuses any database that is not on this machine. */
export function localDb(): Pool {
  if (pool !== undefined) {
    return pool
  }
  const databaseUrl = process.env.DATABASE_URL
  if (databaseUrl === undefined || databaseUrl === '') {
    throw new Error('DATABASE_URL is required. Run through mise so it matches the dev server.')
  }
  const { hostname } = new URL(databaseUrl)
  if (process.env.VERCEL !== undefined || !isLocal(hostname)) {
    throw new Error(`Refusing ${hostname}: the UI checks run only against a local database.`)
  }
  configureNeonDriver(databaseUrl)
  pool = new Pool({ connectionString: databaseUrl })
  return pool
}

export async function closeDb() {
  await pool?.end()
  pool = undefined
}

// The keys rate-limit.server.ts counts an OTP attempt under: the email, the email from an address
// (clientKey, repeated here because scripts may not import a module's internals), and the address.
const LOCAL_ADDRESSES = [null, '127.0.0.1', '::1', '::ffff:127.0.0.1']
const clientKey = (email: string, ip: null | string) =>
  `client:${createHash('sha256')
    .update(`${email.toLowerCase()}|ip:${ip ?? 'unknown'}`)
    .digest('hex')}`

/** Clears the codes and rate-limit counts the checks' sign-ins leave, so a rerun never hits a limit. */
export async function clearAuthLimits() {
  const emails = CASES.map((name) => FIXTURES[name].email.toLowerCase())
  const keys = [
    ...emails,
    ...emails.flatMap((email) => LOCAL_ADDRESSES.map((ip) => clientKey(email, ip))),
    ...LOCAL_ADDRESSES.filter((ip) => ip !== null).map((ip) => `ip:${ip}`),
  ]
  const db = localDb()
  await db.query(`delete from tokens where user_id in (${FIXTURE_USERS})`)
  await db.query('delete from rate_limit_attempts where identifier = any($1)', [keys])
}

/** Removes every fixture user and everything they own. */
export async function clearFixtures() {
  await clearAuthLimits()
  const client = await localDb().connect()
  try {
    await client.query('begin')
    // transactions.user_id restricts deletes; items and payments cascade from the transaction.
    await client.query(`delete from transactions where user_id in (${FIXTURE_USERS})`)
    await client.query(`delete from users where id in (${FIXTURE_USERS})`)
    await client.query('commit')
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

/** Writes every case from fixture-data.ts. Clears first, so it converges on the same rows each run. */
export async function writeFixtures() {
  await clearFixtures()
  const db = localDb()
  const { rows: funds } = await db.query<{ id: string; name: string }>('select id, name from funds')
  const fundId = new Map(funds.map((row) => [row.name.toLowerCase(), row.id]))

  const client = await db.connect()
  try {
    await client.query('begin')
    for (const name of CASES) {
      const user = FIXTURES[name]
      const { rows } = await client.query<{ id: number }>(
        `insert into users (email, email_verified_at, first_name, last_name, role, status, journey)
         values ($1, now(), $2, $3, $4, 'active', 'start_fresh') returning id`,
        [user.email, user.firstName, user.lastName, user.role],
      )
      const userId = rows[0]?.id
      await client.query('insert into user_settings (user_id) values ($1)', [userId])
      // The card goes with the user when clearFixtures deletes it (on delete cascade).
      if (user.card !== undefined) {
        const { exp, holder, mask, token, type } = user.card
        await client.query(
          `insert into saved_payment_methods (token, token_type, user_id, card_holder, card_no_mask, card_exp, card_type, last_used_at)
           values ($1, 'OCP', $2, $3, $4, $5, $6, now())`,
          [token, userId, holder, mask, exp, type],
        )
      }
      for (const gift of user.gifts) {
        const items = Object.entries(gift.parts).map(([fund, ringgit]) => {
          const id = fundId.get(fund)
          if (id === undefined) {
            throw new Error(`No fund named ${fund} in the funds table.`)
          }
          return [id, toCents(ringgit)] as const
        })
        const amount = items.reduce((sum, [, cents]) => sum + cents, 0)
        await client.query(
          `insert into transactions (id, user_id, amount, status, created_as, created_at, updated_at)
           values ($1, $2, $3, $4, 'user', $5, $5)`,
          [gift.id, userId, amount, gift.status, gift.at],
        )
        for (const [id, cents] of items) {
          await client.query(
            'insert into transaction_items (transaction_id, fund_id, amount) values ($1, $2, $3)',
            [gift.id, id, cents],
          )
        }
        // A pending gift has no answer from eGHL yet, so no payments row.
        if (gift.status !== 'pending') {
          const ok = gift.status === 'success'
          await client.query(
            `insert into payments (transaction_id, provider, provider_transaction_id, payment_method, message, paid_at, created_at)
             values ($1, 'eghl', $2, $3, $4, $5, $6)`,
            [
              gift.id,
              `TXN${gift.id.slice(ID_PREFIX.length)}`,
              gift.method,
              ok ? 'Transaction Successful' : 'Transaction Failed',
              ok ? gift.at : null,
              gift.at,
            ],
          )
        }
      }
    }
    await client.query('commit')
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

/** Puts a fixture user's name and privacy setting back, after a check that changes them. */
export async function resetUser(name: CaseName) {
  const user = FIXTURES[name]
  const db = localDb()
  await db.query('update users set first_name = $1, last_name = $2 where email = $3', [
    user.firstName,
    user.lastName,
    user.email,
  ])
  await db.query(
    'update user_settings set privacy_mode = false where user_id = (select id from users where email = $1)',
    [user.email],
  )
}

/** Deletes gifts a run started (Pay writes a pending row) that are not fixture gifts. */
export async function dropStrayGifts() {
  await localDb().query(
    `delete from transactions where user_id in (${FIXTURE_USERS}) and id not like '${ID_PREFIX}%'`,
  )
}

export async function userIdOf(name: CaseName): Promise<number> {
  const { rows } = await localDb().query<{ id: number }>('select id from users where email = $1', [
    FIXTURES[name].email,
  ])
  const id = rows[0]?.id
  if (id === undefined) {
    throw new Error(`No ${name} fixture user. Run pnpm ui:fixtures first.`)
  }
  return id
}
