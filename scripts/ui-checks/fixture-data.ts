// The donors and gifts the browser checks assume, as plain data. fixtures.ts writes them, and the
// checks read the gift IDs from here, so a route like /transactions/<id> names a row that exists.
//
// The gifts are the prototype's: demo is prototype/data.js; worst, one and zero are
// review/break/proto/data.js; nonlatin is data.nonlatin.js over the demo gifts. The prototype pins
// TODAY to 2026-12-07, so every date moves by (this year - 2026) years and "this year" keeps its months.

export type CaseName = 'demo' | 'nonlatin' | 'one' | 'worst' | 'zero'
type FundName = 'future' | 'mission' | 'offering' | 'tithe'
type ProtoStatus = 'confirming' | 'missed' | 'went'

/** An amount in ringgit per fund, as the prototype writes it. */
type Parts = Partial<Record<FundName, number>>

export interface FixtureGift {
  at: Date
  id: string
  /** The eGHL payment method code (`payments.payment_method`), or null when eGHL named none. */
  method: 'CC' | 'DD' | null
  parts: Parts
  status: 'failed' | 'pending' | 'success'
}

/** A saved card (`saved_payment_methods`). The token is a placeholder that only reaches the intercepted eGHL URL. */
interface FixtureCard {
  /** YYYYMM, the month the card expires. */
  exp: string
  holder: string
  mask: string
  token: string
  type: string
}

export interface FixtureUser {
  card?: FixtureCard
  email: string
  firstName: string
  gifts: FixtureGift[]
  lastName: string
  role: 'su' | 'user'
}

/** Every fixture email ends in this reserved domain, so a cleanup never reaches a real donor. */
export const FIXTURE_DOMAIN = 'check.test'
export const ID_PREFIX = 'CHK'
const ID_LENGTH = 20
const SHIFT = new Date().getFullYear() - 2026
export const THIS_YEAR = 2026 + SHIFT

const STATUS: Record<ProtoStatus, FixtureGift['status']> = {
  confirming: 'pending',
  missed: 'failed',
  went: 'success',
}

function methodOf(how: string | undefined): FixtureGift['method'] {
  if (how === undefined) {
    return null
  }
  return how === 'Online banking' ? 'DD' : 'CC'
}

// The prototype's times are Kuala Lumpur's, UTC+8.
const at = (day: string, time: string) =>
  new Date(`${Number(day.slice(0, 4)) + SHIFT}${day.slice(4)}T${time}:00+08:00`)

interface ProtoGift {
  d: string
  how?: string
  parts: Parts
  status: ProtoStatus
  t: string
}

function numbered(prefix: string, gifts: ProtoGift[]): FixtureGift[] {
  return gifts.map((gift, index) => ({
    at: at(gift.d, gift.t),
    id: `${prefix}${String(gifts.length - index).padStart(ID_LENGTH - prefix.length, '0')}`,
    method: methodOf(gift.how),
    parts: gift.parts,
    status: STATUS[gift.status],
  }))
}

const VISA = 'Visa ending 4242'
const BANK = 'Online banking'
// data.js: the demo donor's gifts this year, newest first.
const DEMO_THIS_YEAR: ProtoGift[] = [
  { d: '2026-12-07', how: BANK, parts: { tithe: 50 }, status: 'confirming', t: '10:42' },
  { d: '2026-11-28', how: VISA, parts: { offering: 40, tithe: 800 }, status: 'went', t: '09:15' },
  { d: '2026-11-08', how: VISA, parts: { offering: 30 }, status: 'missed', t: '11:02' },
  { d: '2026-10-28', how: VISA, parts: { offering: 60, tithe: 800 }, status: 'went', t: '09:20' },
  { d: '2026-10-25', how: BANK, parts: { offering: 170 }, status: 'went', t: '10:58' },
  { d: '2026-10-08', how: VISA, parts: { mission: 6, offering: 4 }, status: 'went', t: '20:14' },
  { d: '2026-09-28', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '09:11' },
  { d: '2026-09-09', how: VISA, parts: { offering: 130 }, status: 'went', t: '19:40' },
  { d: '2026-08-28', how: VISA, parts: { offering: 60, tithe: 800 }, status: 'went', t: '09:05' },
  { d: '2026-08-16', how: BANK, parts: { mission: 90 }, status: 'went', t: '11:30' },
  { d: '2026-07-28', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '09:02' },
  { d: '2026-07-12', how: VISA, parts: { offering: 120 }, status: 'went', t: '10:47' },
  { d: '2026-05-28', how: VISA, parts: { offering: 150, tithe: 800 }, status: 'went', t: '09:18' },
  { d: '2026-05-10', how: VISA, parts: { offering: 100 }, status: 'went', t: '10:51' },
  { d: '2026-04-28', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '09:09' },
  {
    d: '2026-04-05',
    how: BANK,
    parts: { mission: 100, offering: 100 },
    status: 'went',
    t: '11:12',
  },
  { d: '2026-03-28', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '09:14' },
  { d: '2026-03-08', how: VISA, parts: { offering: 100 }, status: 'went', t: '10:40' },
  { d: '2026-02-28', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '09:10' },
  { d: '2026-02-08', how: VISA, parts: { offering: 100 }, status: 'went', t: '10:55' },
  { d: '2026-01-28', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '09:07' },
  { d: '2026-01-11', how: VISA, parts: { offering: 100, tithe: 800 }, status: 'went', t: '10:42' },
  { d: '2026-01-04', how: VISA, parts: { offering: 100 }, status: 'went', t: '10:38' },
]

/** data.js: earlier years follow one pattern, a tithe on the 28th and an offering on the 9th. */
function demoEarlierYears(): ProtoGift[] {
  const gifts: ProtoGift[] = []
  for (const [year, tithe] of [
    [2025, 700],
    [2024, 600],
    [2023, 400],
  ] as const) {
    for (let month = 12; month >= 1; month -= 1) {
      const mm = String(month).padStart(2, '0')
      gifts.push({
        d: `${year}-${mm}-28`,
        how: VISA,
        parts: { offering: 100, tithe },
        status: 'went',
        t: `09:1${month % 10}`,
      })
      const second: Parts = { offering: 50 + (month % 3) * 25 }
      if (month % 4 === 0) {
        second.mission = 50
      }
      gifts.push({
        d: `${year}-${mm}-09`,
        how: BANK,
        parts: second,
        status: 'went',
        t: `10:4${month % 10}`,
      })
    }
  }
  return gifts
}

const DEMO_GIFTS = [...DEMO_THIS_YEAR, ...demoEarlierYears()]

/** break/proto/data.js: the seeded generator behind its full-width gift IDs. */
function idMaker(seed: number) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let state = seed
  return () => {
    let id = ''
    for (let index = 0; index < ID_LENGTH; index += 1) {
      state = (state * 48_271) % 2_147_483_647
      id += alphabet[Math.floor((state / 2_147_483_647) * alphabet.length)]
    }
    // Every fixture gift starts with CHK so a cleanup finds it; the rest keeps the full width.
    return ID_PREFIX + id.slice(ID_PREFIX.length)
  }
}

/** break/proto/data.js `worst`: the largest and smallest amounts, 110+ gifts this year, eleven earlier years. */
function worstGifts(): FixtureGift[] {
  const gid = idMaker(7)
  const pad = (value: number) => String(value).padStart(2, '0')
  const gift = (day: string, time: string, parts: Parts, status: ProtoStatus, how?: string) => ({
    at: at(day, time),
    id: gid(),
    method: methodOf(how),
    parts,
    status: STATUS[status],
  })
  const max = 5_000_000
  const gifts: FixtureGift[] = [
    gift(
      '2026-12-07',
      '10:42',
      { future: max, mission: max, offering: max, tithe: max },
      'confirming',
      BANK,
    ),
    gift(
      '2026-12-06',
      '09:15',
      { future: 1, mission: 88_888.88, offering: 1_250_000.5, tithe: max },
      'went',
      'Mastercard ending 0005',
    ),
    gift('2026-12-05', '23:59', { offering: 1 }, 'went'),
    gift('2026-12-01', '11:02', { future: 1, tithe: 4_999_999.99 }, 'missed', VISA),
  ]
  for (let day = 333; day >= 4; day -= 7) {
    const date = new Date(Date.UTC(2026, 0, day))
    const d = `2026-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
    gifts.push(gift(d, `09:0${day % 10}`, { offering: 1234.56, tithe: 250_000 }, 'went', VISA))
    if (date.getUTCDate() <= 7) {
      gifts.push(gift(d, `19:4${day % 10}`, { mission: 99_999.99 }, 'went', BANK))
    }
  }
  for (let year = 2025; year >= 2015; year -= 1) {
    for (let month = 12; month >= 1; month -= 1) {
      gifts.push(
        gift(`${year}-${pad(month)}-28`, '09:10', { offering: max, tithe: max }, 'went', VISA),
      )
    }
  }
  return gifts
}

// The longest names the columns hold (varchar 32 and 31 characters).
const LONG_FIRST = 'Christopher Alexander Montgomery'
const LONG_LAST = 'Wiśniewska-Kowalczyk-Oberhauser'

export const FIXTURES: Record<CaseName, FixtureUser> = {
  demo: {
    // The prototype's "Visa ending 4242, Expires 08/28", so Give shows "Pay with".
    card: {
      exp: `${2028 + SHIFT}08`,
      holder: 'DANIEL TAN',
      mask: '424242******4242',
      token: `${ID_PREFIX}-demo-card`,
      type: 'VISA',
    },
    email: `demo@${FIXTURE_DOMAIN}`,
    firstName: 'Daniel',
    gifts: numbered(`${ID_PREFIX}DEMO`, DEMO_GIFTS),
    lastName: 'Tan',
    role: 'su',
  },
  nonlatin: {
    email: `thiruvenkatasamy.subramaniam.ramanathan@tm.${FIXTURE_DOMAIN}`,
    firstName: 'திருவேங்கடசாமி',
    gifts: numbered(`${ID_PREFIX}TAML`, DEMO_GIFTS),
    lastName: 'சுப்பிரமணியம் இராமநாதன்',
    role: 'user',
  },
  one: {
    email: `jo@${FIXTURE_DOMAIN}`,
    firstName: 'Jo',
    gifts: numbered(`${ID_PREFIX}ONE`, [
      { d: '2026-12-07', how: VISA, parts: { offering: 1 }, status: 'went', t: '09:30' },
    ]),
    lastName: 'Ng',
    role: 'user',
  },
  // An 85-character email.
  worst: {
    email: `christopher.montgomery.wisniewska-kowalczyk@northwind-industries-holdings.${FIXTURE_DOMAIN}`,
    firstName: LONG_FIRST,
    gifts: worstGifts(),
    lastName: LONG_LAST,
    role: 'user',
  },
  zero: {
    email: `zero@${FIXTURE_DOMAIN}`,
    firstName: LONG_FIRST,
    gifts: [],
    lastName: LONG_LAST,
    role: 'user',
  },
}

export const CASES = Object.keys(FIXTURES) as CaseName[]

/** The prototype's LAST: the newest gift that went through. The review, gift and receipt routes open it. */
export function lastWent(name: CaseName): FixtureGift | undefined {
  return FIXTURES[name].gifts.find((gift) => gift.status === 'success')
}

/** The worst case's success gift with no payment method (break B06). */
export function giftWithoutMethod(): FixtureGift | undefined {
  return FIXTURES.worst.gifts.find((gift) => gift.status === 'success' && gift.method === null)
}

export const toCents = (ringgit: number) => Math.round(ringgit * 100)
