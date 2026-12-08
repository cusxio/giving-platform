import { preloadable } from '#/components/ui/chart/preloadable'

/** The running total's chart code, fetched when the donor first reaches for it, never by the loader. */
export const runningChart = preloadable(() => import('./running-chart'))
