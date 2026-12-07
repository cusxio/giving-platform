export const funds = [
  'offering',
  'tithe',
  'mission',
  'future',
  // 'builder',
] as const

export type Fund = (typeof funds)[number]
