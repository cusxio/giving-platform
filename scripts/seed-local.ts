// Fills a local database with made-up donors and three years of gifts, so the overview, the gifts
// list and analytics look the way they will with real giving.
//
//   node scripts/seed-local.ts          replace the seeded rows
//   node scripts/seed-local.ts --clear  remove them and add nothing
//
// It runs only against a database on this machine. Seeded donors use @seed.test addresses, a
// domain no one can own, and seeded gifts have IDs that start with SEED, so a rerun replaces them
// and leaves every other row alone. It saves no cards and never calls eGHL.
import { Pool } from '@neondatabase/serverless'

import { configureNeonDriver } from '../src/server/db-endpoints.ts'

const LOCAL_HOSTS = new Set(['127.0.0.1', '::1', '[::1]', 'localhost'])
const SEED_DOMAIN = 'seed.test'
const SEED_PREFIX = 'SEED'
const SEED_ACCOUNTS = ['admin@example.com', 'member@example.com']
const FIRST_DAY = Date.UTC(2023, 0, 1)
const CHUNK = 400

const databaseUrl = process.env.DATABASE_URL
if (databaseUrl === undefined || databaseUrl === '') {
  console.error('DATABASE_URL is required to seed.')
  process.exit(1)
}
const { hostname } = new URL(databaseUrl)
if (process.env.VERCEL !== undefined || !isLocal(hostname)) {
  console.error(`Refusing to seed ${hostname}: the seed runs only against a local database.`)
  process.exit(1)
}

function isLocal(host: string) {
  return LOCAL_HOSTS.has(host) || host === 'localtest.me' || host.endsWith('.localtest.me')
}

// A fixed sequence, so every run seeds the same gifts.
const MODULUS = 2_147_483_647
let state = 20_261_207
function random() {
  state = (state * 48_271) % MODULUS
  return state / MODULUS
}
const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1))
const chance = (odds: number) => random() < odds
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T
const ringgit = (low: number, high: number, step: number) => between(low / step, high / step) * step

type Fund = 'Future' | 'Mission' | 'Offering' | 'Tithe'
type Status = 'cancelled' | 'failed' | 'held' | 'pending' | 'refunded' | 'success'

interface Donor {
  createdAs: 'guest' | 'user'
  email: string
  firstName: string | null
  journey: 'migrate' | 'start_fresh' | null
  lastName: string | null
  since: number
  status: 'active' | 'guest'
}

interface Gift {
  at: number
  createdAs: 'guest' | 'user'
  email: string
  items: [Fund, number][]
}

const FIRST_NAMES = [
  'Aaron',
  'Abigail',
  'Adeline',
  'Alvin',
  'Amanda',
  'Andrew',
  'Angela',
  'Benjamin',
  'Bernard',
  'Caleb',
  'Carmen',
  'Charis',
  'Daniel',
  'Deborah',
  'Elaine',
  'Elijah',
  'Esther',
  'Ethan',
  'Faith',
  'Felicia',
  'Gabriel',
  'Grace',
  'Hannah',
  'Isaac',
  'Jasmine',
  'Jeremy',
  'Joanne',
  'Joel',
  'Joshua',
  'Karen',
  'Kelvin',
  'Lydia',
  'Marcus',
  'Melissa',
  'Michelle',
  'Nathan',
  'Nicole',
  'Priscilla',
  'Rachel',
  'Samuel',
  'Sarah',
  'Stephen',
  'Timothy',
  'Vanessa',
  'Wesley',
]
const LAST_NAMES = [
  'Ang',
  'Chan',
  'Chong',
  'Ho',
  'Koh',
  'Lai',
  'Lee',
  'Lim',
  'Loh',
  'Low',
  'Ng',
  'Ong',
  'Tan',
  'Teo',
  'Wong',
  'Yap',
  'Yeoh',
  'Raj',
  'Thomas',
  'Joseph',
  'Abdullah',
  'Pereira',
  'Fernandez',
]
const FAILURE_MESSAGES = [
  'Transaction Failed',
  'The bank declined the card.',
  'Insufficient funds',
  'Card expired',
]
const METHODS = ['CC', 'CC', 'CC', 'DD', 'DD', 'WA'] as const

const today = Date.now()
const DAY = 86_400_000

function dayIn(year: number, month: number, day: number) {
  // 8 am to 10 pm in Kuala Lumpur, which is UTC+8.
  return Date.UTC(year, month, day, between(0, 14), between(0, 59), between(0, 59))
}

function monthsFrom(since: number, until: number) {
  const months: [number, number][] = []
  const start = new Date(since)
  const first = start.getUTCFullYear() * 12 + start.getUTCMonth()
  for (let index = first; Date.UTC(Math.floor(index / 12), index % 12, 1) <= until; index += 1) {
    months.push([Math.floor(index / 12), index % 12])
  }
  return months
}

function sinceDay() {
  return between(FIRST_DAY, today - 120 * DAY)
}

const donors: Donor[] = []
const gifts: Gift[] = []
let named = 0

function newDonor(kind: 'guest' | 'member', since: number): Donor {
  named += 1
  const firstName = pick(FIRST_NAMES)
  const lastName = pick(LAST_NAMES)
  const email = `${firstName}.${lastName}.${named}@${SEED_DOMAIN}`.toLowerCase()
  const donor: Donor =
    kind === 'guest'
      ? {
          createdAs: 'guest',
          email,
          firstName: null,
          journey: null,
          lastName: null,
          since,
          status: 'guest',
        }
      : {
          createdAs: 'user',
          email,
          firstName,
          journey: 'start_fresh',
          lastName,
          since,
          status: 'active',
        }
  donors.push(donor)
  return donor
}

function give(
  donor: { createdAs: 'guest' | 'user'; email: string },
  at: number,
  items: [Fund, number][],
) {
  if (at <= today) {
    gifts.push({ at, createdAs: donor.createdAs, email: donor.email, items })
  }
}

/** A donor who tithes around payday each month, often with an offering, until they stop. */
function tither(donor: Donor, tithe: number, until = today) {
  const payday = pick([25, 26, 27, 28, 1, 2])
  for (const [year, month] of monthsFrom(donor.since, until)) {
    if (chance(0.08)) {
      continue
    }
    const items: [Fund, number][] = [['Tithe', tithe]]
    if (chance(0.45)) {
      items.push(['Offering', ringgit(10, 150, 10)])
    }
    if (month === 11 && chance(0.35)) {
      items.push(['Mission', ringgit(100, 1000, 50)])
    }
    give(donor, dayIn(year, month, payday), items)
  }
}

/** A donor who gives an offering a few times a year, sometimes to Mission too. */
function occasional(donor: Donor) {
  for (let at = donor.since; at <= today; at += between(25, 120) * DAY) {
    const items: [Fund, number][] = [['Offering', ringgit(20, 300, 10)]]
    if (chance(0.2)) {
      items.push(['Mission', ringgit(50, 500, 50)])
    }
    give(donor, at + between(0, 14) * 3_600_000, items)
  }
}

/** A donor who gives once or twice a year, to Mission or the building fund. */
function yearly(donor: Donor) {
  for (let year = new Date(donor.since).getUTCFullYear(); year <= 2026; year += 1) {
    give(donor, dayIn(year, 11, between(1, 24)), [
      [chance(0.6) ? 'Mission' : 'Future', ringgit(300, 5000, 100)],
    ])
    if (chance(0.4)) {
      give(donor, dayIn(year, between(2, 8), between(1, 28)), [['Future', ringgit(500, 3000, 100)]])
    }
  }
}

for (let index = 0; index < 32; index += 1) {
  const donor = newDonor('member', sinceDay())
  const stopped = chance(0.12) ? between(donor.since + 200 * DAY, today) : today
  tither(donor, ringgit(100, 1500, 10), stopped)
}
for (let index = 0; index < 26; index += 1) {
  occasional(newDonor('member', sinceDay()))
}
for (let index = 0; index < 14; index += 1) {
  yearly(newDonor('member', sinceDay()))
}
for (let index = 0; index < 14; index += 1) {
  const guest = newDonor('guest', sinceDay())
  for (let count = between(1, 3); count > 0; count -= 1) {
    give(guest, between(guest.since, today), [
      [pick(['Offering', 'Tithe', 'Mission'] as const), ringgit(20, 500, 10)],
    ])
  }
}
// Guests who later made an account and brought their guest gifts with them.
for (let index = 0; index < 6; index += 1) {
  const donor = newDonor('member', sinceDay())
  donor.journey = 'migrate'
  const signedUp = between(donor.since + 60 * DAY, today - 30 * DAY)
  for (let count = between(2, 4); count > 0; count -= 1) {
    give({ createdAs: 'guest', email: donor.email }, between(donor.since, signedUp), [
      ['Offering', ringgit(20, 200, 10)],
    ])
  }
  tither({ ...donor, since: signedUp }, ringgit(100, 800, 10))
}
// The two local accounts get a history of their own, so their overview has years to compare.
for (const email of SEED_ACCOUNTS) {
  const account: Donor = {
    createdAs: 'user',
    email,
    firstName: null,
    journey: null,
    lastName: null,
    since: FIRST_DAY,
    status: 'active',
  }
  tither(account, email.startsWith('admin') ? 800 : 350)
  occasional({ ...account, since: Date.UTC(2023, 2, 1) })
}

function messageFor(status: Status) {
  if (status === 'failed') {
    return pick(FAILURE_MESSAGES)
  }
  return status === 'cancelled' ? null : 'Transaction Successful'
}

function statusOf(gift: Gift): Status {
  const age = (today - gift.at) / DAY
  if (age < 2 && chance(0.4)) {
    return 'pending'
  }
  const roll = random()
  const odds: [Status, number][] = [
    ['failed', 0.03],
    ['cancelled', 0.05],
    ['refunded', 0.055],
    ['held', age < 90 ? 0.058 : 0],
  ]
  return odds.find(([, below]) => roll < below)?.[0] ?? 'success'
}

gifts.sort((a, b) => a.at - b.at)
const rows = gifts.map((gift, index) =>
  Object.assign(gift, {
    id: `${SEED_PREFIX}${String(index + 1).padStart(16, '0')}`,
    status: statusOf(gift),
  }),
)
// Two payments still waiting well past the cron's window, for "Payments that need a look".
for (const row of rows
  .filter((r) => (today - r.at) / DAY > 9 && (today - r.at) / DAY < 20)
  .slice(0, 2)) {
  row.status = 'pending'
}

configureNeonDriver(databaseUrl)
const pool = new Pool({ connectionString: databaseUrl })

async function insert(table: string, columns: string[], values: unknown[][]) {
  for (let start = 0; start < values.length; start += CHUNK) {
    const chunk = values.slice(start, start + CHUNK)
    const params: unknown[] = []
    const tuples = chunk.map((row) => {
      const marks = row.map((value) => {
        params.push(value)
        return `$${params.length}`
      })
      return `(${marks.join(', ')})`
    })
    await pool.query(
      `insert into ${table} (${columns.join(', ')}) values ${tuples.join(', ')}`,
      params,
    )
  }
}

const client = await pool.connect()
try {
  await client.query('begin')
  await client.query(`delete from transactions where id like '${SEED_PREFIX}%'`)
  await client.query(`delete from users where email like '%@${SEED_DOMAIN}'`)
  await client.query('commit')
} catch (error) {
  await client.query('rollback')
  throw error
} finally {
  client.release()
}

if (process.argv.includes('--clear')) {
  console.log('Removed the seeded donors and gifts.')
  await pool.end()
  process.exit(0)
}

await insert(
  'users',
  ['email', 'email_verified_at', 'first_name', 'last_name', 'status', 'journey', 'created_at'],
  donors.map((d) => [
    d.email,
    d.status === 'active' ? new Date(d.since) : null,
    d.firstName,
    d.lastName,
    d.status,
    d.journey,
    new Date(d.since),
  ]),
)

const { rows: idRows } = await pool.query<{ email: string; id: number }>(
  'select id, email from users where email = any($1)',
  [[...donors.map((d) => d.email), ...SEED_ACCOUNTS]],
)
const userIds = new Map(idRows.map((row) => [row.email, row.id]))
const { rows: fundRows } = await pool.query<{ id: string; name: Fund }>(
  'select id, name from funds',
)
const fundIds = new Map(fundRows.map((row) => [row.name, row.id]))

const seeded = rows.filter((row) => userIds.has(row.email))
const cents = (amount: number) => amount * 100

await insert(
  'transactions',
  ['id', 'amount', 'created_as', 'created_at', 'updated_at', 'status', 'user_id'],
  seeded.map((row) => [
    row.id,
    cents(row.items.reduce((total, [, amount]) => total + amount, 0)),
    row.createdAs,
    new Date(row.at),
    new Date(row.at),
    row.status,
    userIds.get(row.email),
  ]),
)
await insert(
  'transaction_items',
  ['transaction_id', 'fund_id', 'amount'],
  seeded.flatMap((row) =>
    row.items.map(([fund, amount]) => [row.id, fundIds.get(fund), cents(amount)]),
  ),
)
// A held or pending gift has no reply recorded yet, so it has no payments row.
const answered = seeded.filter((row) => row.status !== 'held' && row.status !== 'pending')
await insert(
  'payments',
  [
    'transaction_id',
    'provider',
    'provider_transaction_id',
    'payment_method',
    'message',
    'paid_at',
    'created_at',
  ],
  answered.map((row) => {
    const repliedAt = new Date(row.at + between(1, 6) * 60_000)
    const paid = row.status === 'success' || row.status === 'refunded'
    return [
      row.id,
      'eghl',
      `${SEED_PREFIX}TXN${row.id.slice(-10)}`,
      row.status === 'cancelled' ? null : pick(METHODS),
      messageFor(row.status),
      paid ? repliedAt : null,
      repliedAt,
    ]
  }),
)

const counts = new Map<Status, number>()
for (const row of seeded) {
  counts.set(row.status, (counts.get(row.status) ?? 0) + 1)
}
const byStatus = [...counts].map(([status, count]) => `${count} ${status}`)
console.log(
  `Seeded ${donors.length} donors and ${seeded.length} gifts (${byStatus.join(', ')}). ` +
    `Gifts for ${SEED_ACCOUNTS.filter((email) => userIds.has(email)).join(' and ') || 'no local account'} included.`,
)
await pool.end()
