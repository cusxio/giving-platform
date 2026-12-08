import { queryOptions } from '@tanstack/react-query'

import type { SessionUser } from '#/server/authorize.server'

import {
  getAvailableYears,
  getGifts,
  getLastGift,
  getOverview,
  getTransaction,
} from './history.functions'
import type { OverviewInput, TransactionInput, YearInput } from './history.server'

// The server reads the journey from the session. It stays in the keys so a journey change refetches.
type Journey = SessionUser['journey']

export function availableYearsQuery(userId: number, journey: Journey) {
  return queryOptions({
    queryKey: ['overview-years', journey, userId],
    queryFn: () => getAvailableYears(),
    // 5 minutes
    staleTime: 5 * 60 * 1000,
  })
}

export function lastGiftQuery(userId: number, journey: Journey) {
  return queryOptions({
    queryFn: () => getLastGift(),
    queryKey: ['last-gift', { journey, userId }],
  })
}

/** With no year, the year the overview opens on, which the server picks. */
export function overviewQuery(userId: number, journey: Journey, year: OverviewInput['year']) {
  return queryOptions({
    queryFn: () => getOverview({ data: year === undefined ? {} : { year } }),
    queryKey: ['overview', { journey, userId, year }],
  })
}

export function giftsQuery(userId: number, journey: Journey, year: YearInput['year']) {
  return queryOptions({
    queryFn: () => getGifts({ data: { year } }),
    queryKey: ['gifts', { journey, userId, year }],
  })
}

export function transactionQuery(transactionId: TransactionInput['transactionId']) {
  return queryOptions({
    queryFn: () => getTransaction({ data: { transactionId } }),
    queryKey: ['transaction', { transactionId }],
  })
}
