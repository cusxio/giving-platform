// The prototype's hash routes and the React URLs that open the same screen (ARCH section 8).
// One place to change when a path is renamed.
import type { CaseName, FixtureGift } from './fixture-data.ts'
import { FIXTURES, THIS_YEAR, lastWent } from './fixture-data.ts'

export type RouteName =
  | 'amount'
  | 'analytics'
  | 'code'
  | 'gift'
  | 'gifts'
  | 'give'
  | 'january'
  | 'overview'
  | 'receipt'
  | 'review'
  | 'signin'
  | 'you'

interface Route {
  path: (name: CaseName) => string
  /** Opened in a context with no session (the prototype shows these to a guest). */
  signedOut?: true
}

function last(name: CaseName): FixtureGift {
  const gift = lastWent(name)
  if (gift === undefined) {
    throw new Error(`The ${name} fixture has no gift that went through.`)
  }
  return gift
}

/** The review deep link: the fund amounts in the search, as `?tithe=800&offering=40`. */
function reviewSearch(name: CaseName) {
  const search = new URLSearchParams()
  for (const [fund, ringgit] of Object.entries(last(name).parts)) {
    search.set(fund, String(ringgit))
  }
  return search.toString()
}

export const ROUTES: Record<RouteName, Route> = {
  amount: { path: () => '/?sheet=amount&fund=tithe' },
  analytics: { path: () => '/analytics' },
  code: {
    path: (name) => `/auth/login?step=code&email=${encodeURIComponent(FIXTURES[name].email)}`,
    signedOut: true,
  },
  gift: { path: (name) => `/transactions/${last(name).id}` },
  gifts: { path: () => '/transactions' },
  give: { path: () => '/' },
  january: { path: () => `/overview?year=${THIS_YEAR + 1}` },
  overview: { path: () => '/overview' },
  receipt: { path: (name) => `/transaction/receipt/${last(name).id}` },
  review: { path: (name) => `/?${reviewSearch(name)}` },
  signin: { path: () => '/auth/login', signedOut: true },
  you: { path: () => '/settings' },
}

export const ROUTE_NAMES = Object.keys(ROUTES) as RouteName[]

/** The `href` a nav link to a page carries, for selectors like `.tabs a[href="..."]`. */
export const HREF = {
  analytics: '/analytics',
  gifts: '/transactions',
  give: '/',
  overview: '/overview',
  you: '/settings',
} as const

/** A selector for nav links to a page. Analytics may link to /analytics or /analytics/period. */
export const linkTo = (scope: string, page: keyof typeof HREF) =>
  page === 'analytics'
    ? `${scope} a[href^="${HREF.analytics}"]`
    : `${scope} a[href="${HREF[page]}"]`

export const receiptPath = (name: CaseName) => ROUTES.receipt.path(name)
