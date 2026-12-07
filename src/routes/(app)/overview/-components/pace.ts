import { TZDate, clientTz, differenceInDays } from '#/core/date'

export const THIS_YEAR = 'var(--color-fg)'
export const LAST_YEAR = 'var(--color-fg-faint)'
export const PICKED_YEAR = 'var(--color-link)'

/** How the all-years chart and its year picker draw `year`'s line. Older years fade. */
export function paceStyle(year: number, currentYear: number, picked: number) {
  const isPicked = year === picked
  if (year === currentYear) {
    return { color: THIS_YEAR, dashed: false, opacity: 1, width: isPicked ? 2.25 : 1.75 }
  }
  return {
    color: isPicked ? PICKED_YEAR : LAST_YEAR,
    dashed: !isPicked,
    opacity: isPicked ? 1 : Math.max(0.2, 1 / (currentYear - year)),
    width: isPicked ? 2.25 : 1.5,
  }
}

const STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]

/** The top of the amount axis: twice a round step, so its lines sit at nothing, half and the top. */
export function axisTop(largest: number) {
  if (largest <= 0) {
    return 100
  }
  const half = largest / 2
  const magnitude = 10 ** Math.floor(Math.log10(half))
  const step = STEPS.find((candidate) => candidate * magnitude >= half) ?? 10
  return 2 * step * magnitude
}

/** Where a value sits on the chart, from 0 at the bottom to 1 at the top. */
export const heightOf = (value: number, top: number) => Math.min(1, Math.max(0, value / top))

export const daysIn = (year: number) =>
  differenceInDays(new TZDate(year + 1, 0, 1, clientTz), new TZDate(year, 0, 1, clientTz))
