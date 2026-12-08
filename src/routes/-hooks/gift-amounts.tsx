import type { Dispatch, ReactNode } from 'react'
import { createContext, use, useCallback, useMemo, useReducer, useRef } from 'react'

import type { Fund } from '#/core/brand/funds'

import type { Amounts, AmountsAction } from './give-amounts'
import { amountsReducer } from './give-amounts'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** Pushed by Give's Review, so closing the review goes back instead of adding an entry. */
    fromGive?: true
    /** Integer cents by fund that another page hands Give ("Give the same again" from Gifts). */
    giveFill?: Partial<Record<Fund, number>>
  }
}

interface GiftAmounts {
  amounts: Amounts
  dispatch: Dispatch<AmountsAction>
  /**
   * Fills the amounts another page handed over, once for each history entry, so going back to
   * that entry later keeps what the donor changed since. Returns whether it filled.
   */
  fillOnce: (entry: string | undefined, amounts: Amounts) => boolean
}

const GiftAmountsContext = createContext<GiftAmounts | null>(null)

/** Holds the gift being built above the routes, so leaving Give and coming back keeps it. */
export function GiftAmountsProvider(props: { children: ReactNode }) {
  const [amounts, dispatch] = useReducer(amountsReducer, {})
  const filled = useRef<string | undefined>(undefined)
  const fillOnce = useCallback((entry: string | undefined, fill: Amounts) => {
    if (entry !== undefined && filled.current === entry) {
      return false
    }
    filled.current = entry
    dispatch({ amounts: fill, type: 'fill' })
    return true
  }, [])
  const value = useMemo(() => ({ amounts, dispatch, fillOnce }), [amounts, fillOnce])
  return <GiftAmountsContext value={value}>{props.children}</GiftAmountsContext>
}

export function useGiftAmounts() {
  const value = use(GiftAmountsContext)
  if (value === null) {
    throw new Error('useGiftAmounts needs a GiftAmountsProvider above it.')
  }
  return value
}
