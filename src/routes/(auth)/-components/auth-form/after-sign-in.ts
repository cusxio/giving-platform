import type { FundSearch } from '#/routes/-hooks/fund-search'

export type AuthMode = 'login' | 'signup'

/** Where sign in started from: a gift to finish, or a receipt to see again. */
export interface SignInFrom {
  gift?: FundSearch
  receipt?: string
}

/** Where a donor goes once the code works. */
export function afterSignIn(mode: AuthMode, from: SignInFrom) {
  if (mode === 'signup') {
    return { to: '/welcome' } as const
  }
  if (from.receipt !== undefined) {
    return {
      params: { transactionId: from.receipt },
      to: '/transaction/receipt/$transactionId',
    } as const
  }
  const gift = Object.values(from.gift ?? {}).some((amount) => amount !== undefined)
  return gift ? ({ search: from.gift, to: '/' } as const) : ({ to: '/overview' } as const)
}
