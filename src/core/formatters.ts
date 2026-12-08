import { TZDate, clientTz } from './date'

/** What a hidden amount shows in place of its digits. */
const REDACTED_VALUE = '\u2022\u2022\u2022'

/** A hidden amount, as every page shows it. */
export const MASKED_AMOUNT = `RM\u00A0${REDACTED_VALUE}`

export function createCurrencyFormatter(
  options?: Omit<Intl.NumberFormatOptions, 'currency' | 'style'> & {
    decimal?: 'always' | 'if-needed'
    showSymbol?: boolean
  },
) {
  const { decimal, showSymbol, ...rest } = { decimal: 'if-needed', showSymbol: false, ...options }

  const formatter = new Intl.NumberFormat('en-MY', {
    ...(showSymbol && { currency: 'MYR', style: 'currency' }),
    maximumFractionDigits: 2,
    minimumFractionDigits: decimal === 'if-needed' ? 0 : 2,
    ...rest,
  })

  return {
    format(value: number, privacyMode = false) {
      if (privacyMode) {
        const parts = formatter.formatToParts(value).find((p) => p.type === 'currency')

        const placeholder = REDACTED_VALUE

        if (parts) {
          return `${parts.value}\u00A0${placeholder}`
        }

        return placeholder
      }

      return formatter.format(value)
    },
    formatToParts: formatter.formatToParts.bind(formatter),
  }
}

export function createDateFormatter(
  options: Omit<Intl.DateTimeFormatOptions, 'timeZone'>,
): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('en-MY', { timeZone: clientTz, ...options })
}

export function monthLabel(month: number, style: 'long' | 'short') {
  return createDateFormatter({ month: style }).format(new TZDate(2000, month - 1, 1, clientTz))
}

/** A gift ID shortened for reading, as `T10000…0031`. The whole ID is what a donor copies. */
export function shortGiftId(id: string) {
  return id.length > 11 ? `${id.slice(0, 6)}…${id.slice(-4)}` : id
}
