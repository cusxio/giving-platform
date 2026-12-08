import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { createElement, useId } from 'react'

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

/** How a gift is paid: a saved card, by its token, or another way, chosen on eGHL's page. */
export type PayWith = { kind: 'card'; token: SavedPaymentMethod['token'] } | { kind: 'other' }

/** The radio value of paying another way. A card's value is its token. */
const OTHER = 'other'

interface PayWithChoiceProps {
  cards: readonly SavedPaymentMethod[]
  onChange: (payWith: PayWith) => void
  value: PayWith
}

/** Pay with: each saved card, then another way. The checked row is raised. */
export function PayWithChoice(props: PayWithChoiceProps) {
  const { cards, onChange, value } = props
  const label = useId()
  return (
    <>
      <div className="lbl text-label text-fg-label uppercase" id={label}>
        Pay with
      </div>
      <RadioGroup
        aria-labelledby={label}
        className="well pay"
        onValueChange={(next: string) => {
          onChange(next === OTHER ? { kind: 'other' } : { kind: 'card', token: next })
        }}
        value={value.kind === 'card' ? value.token : OTHER}
      >
        {cards.map((card) => (
          <label key={card.token}>
            <Radio.Root className="dot" value={card.token} />
            <CardMark card={card} />
            <span className="grow">
              {cardLabel(card)}
              <small>Your saved card</small>
            </span>
          </label>
        ))}
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- Radio.Root inside is the control. */}
        <label>
          <Radio.Root className="dot" value={OTHER} />
          <span className="other" />
          <span className="grow">
            Another way to pay
            <small>A card or online banking, chosen on eGHL’s page</small>
          </span>
        </label>
      </RadioGroup>
    </>
  )
}
