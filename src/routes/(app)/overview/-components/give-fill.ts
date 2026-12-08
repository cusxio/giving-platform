import type { Fund } from '#/core/brand/funds'
import { ringgitToCents } from '#/core/money'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Amounts for Give to fill in on arrival, in cents by fund, with the review closed (ARCH section 9). */
    giveFill?: Partial<Record<Fund, number>>
  }
}

/** A gift's ringgit by fund, as Give's router state carries it: integer cents. */
export function giveFill(give: Partial<Record<Fund, number>>) {
  const cents: Partial<Record<Fund, number>> = {}
  for (const [fund, ringgit] of Object.entries(give) as [Fund, number][]) {
    cents[fund] = ringgitToCents(ringgit)
  }
  return cents
}
