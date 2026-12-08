import { Type } from 'typebox'
import { Compile } from 'typebox/compile'

import { now } from '#/core/date'
import { countStalePending, stalePendingPayments } from '#/modules/payments/server'
import { requireSu } from '#/server/authorize.server'
import type { Deps } from '#/server/deps.server'
import type { Parsed } from '#/server/input.server'
import { parseWith } from '#/server/input.server'
import { defineRead } from '#/server/procedure.server'

import { NEEDS_LOOK_LISTED, toAnalytics } from './analytics'
import {
  countHeld,
  donorWindows,
  fundTotals,
  giftSizeBands,
  givingAgain,
  givingHeatmap,
  heldPayments,
  monthlyByFund,
  paymentMethodOutcomes,
  periodTotals,
} from './analytics.repository.server'
import { GIFT_BAND_BOUNDS } from './gift-bands'
import { SECOND_GIFT_DAYS, isIsoDate, isoDateOf, resolvePeriod, windowsOf } from './period'

const isoDate = Type.Refine(Type.String({ maxLength: 10 }), isIsoDate, () => 'must be a date')
const analyticsInput = parseWith(
  Compile(Type.Object({ end: Type.Optional(isoDate), start: Type.Optional(isoDate) })),
)
export type AnalyticsInput = Parsed<typeof analyticsInput>

export async function loadAnalytics(deps: Pick<Deps, 'db'>, input: AnalyticsInput, today: string) {
  const period = resolvePeriod(input, today)
  const windows = windowsOf(period)
  const read = await deps.db.batch([
    periodTotals(windows.period),
    periodTotals(windows.compare),
    monthlyByFund(windows.period),
    monthlyByFund(windows.compare),
    donorWindows(windows),
    givingAgain(windows, SECOND_GIFT_DAYS),
    fundTotals(windows.period),
    fundTotals(windows.compare),
    giftSizeBands(windows.period, GIFT_BAND_BOUNDS),
    giftSizeBands(windows.compare, GIFT_BAND_BOUNDS),
    givingHeatmap(windows.period),
    paymentMethodOutcomes(windows.period),
    countHeld(),
    countStalePending(),
    heldPayments(NEEDS_LOOK_LISTED),
    stalePendingPayments(NEEDS_LOOK_LISTED),
  ])
  return read.map(
    ([
      totals,
      compareTotals,
      monthly,
      compareMonthly,
      donors,
      again,
      funds,
      compareFunds,
      bands,
      compareBands,
      heatmap,
      payments,
      held,
      stalePending,
      heldRows,
      staleRows,
    ]) =>
      toAnalytics(period, windows, {
        bands,
        compareBands,
        compareFunds,
        compareMonthly,
        compareTotals,
        donors,
        funds,
        givingAgain: again,
        held,
        heldPayments: heldRows,
        heatmap,
        monthly,
        payments,
        stalePending,
        stalePendingPayments: staleRows,
        totals,
      }),
  )
}

export const getAnalyticsAction = defineRead({
  auth: requireSu,
  event: 'analytics.read',
  input: analyticsInput,
  run: ({ deps }, input) => loadAnalytics(deps, input, isoDateOf(now())),
  wire: {},
})
