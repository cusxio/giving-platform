import { createElement } from 'react'

import type { SavedPaymentMethod } from '#/modules/payments'

import { CARD_COMPONENTS } from './payment-methods-cards'

type CardType = keyof typeof CARD_COMPONENTS

const cardNames: Record<CardType, string> = {
  AMEX: 'Amex',
  DINERS: 'Diners',
  GENERIC: 'Card',
  JCB: 'JCB',
  MASTERCARD: 'Mastercard',
  VISA: 'Visa',
}

type Card = Pick<SavedPaymentMethod, 'cardNoMask' | 'cardType'>

function isCardType(type: string): type is CardType {
  return type in CARD_COMPONENTS
}

function typeOf(card: Card): CardType {
  return isCardType(card.cardType) ? card.cardType : 'GENERIC'
}

/** As "Visa ending 4242". */
export function cardLabel(card: Card) {
  return `${cardNames[typeOf(card)]} ending ${card.cardNoMask.slice(-4)}`
}

/** The card network's mark. */
export function CardMark(props: { card: Card }) {
  return (
    <span className="inline-flex shrink-0 overflow-hidden rounded-[5px]">
      {createElement(CARD_COMPONENTS[typeOf(props.card)], { size: 34 })}
    </span>
  )
}
