export const funds = [
  'offering',
  'tithe',
  'mission',
  'future',
  // 'builder',
] as const

export type Fund = (typeof funds)[number]

export const FUND_CHART_COLOR_MAP: Record<'builder' | Fund, string> = {
  builder: 'text-chart-2',
  future: 'text-chart-3',
  mission: 'text-chart-5',
  offering: 'text-chart-1',
  tithe: 'text-chart-4',
}
