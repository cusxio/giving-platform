import type { FormStore } from '@ariakit/react'
import { FormRadio, FormRadioGroup, useStoreState } from '@ariakit/react'
import { createElement, useId } from 'react'

import type { SavedPaymentMethod } from '#/modules/payments'
import { cx } from '#/styles/cx'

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

interface PaymentMethodsProps {
  savedPaymentMethods: SavedPaymentMethod[]
  store: FormStore<{ token: string | undefined }>
}

const row = cx(
  'flex h-13 cursor-pointer items-center gap-3 rounded-[12px] px-3 select-none',
  'transition-colors duration-220 has-checked:bg-raised',
)

function Dot() {
  return (
    <span
      aria-hidden
      className={cx(
        'size-5 shrink-0 rounded-full border-[1.5px] border-fg-label',
        'peer-checked:border-[6px] peer-checked:border-action peer-checked:bg-fg',
        'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link',
      )}
    />
  )
}

/** The donor's saved cards and another way to pay, which leaves the choice to eGHL's page. */
export function PaymentMethods(props: PaymentMethodsProps) {
  const { savedPaymentMethods, store } = props
  const id = useId()

  return (
    <FormRadioGroup aria-label="Pay with" className="flex flex-col rounded-well bg-well p-1">
      {savedPaymentMethods.map((card) => (
        <label className={row} htmlFor={`${id}-${card.token}`} key={card.token}>
          <CardMark card={card} />
          <span className="flex-1">{cardLabel(card)}</span>
          <FormRadio
            className="peer sr-only"
            id={`${id}-${card.token}`}
            name={store.names.token}
            value={card.token}
          />
          <Dot />
        </label>
      ))}
      <label className={row} htmlFor={`${id}-other`}>
        <span className="h-6 w-8.5 shrink-0 rounded-[5px] border border-dashed border-fg-label/60" />
        <span className="flex-1">Another way to pay</span>
        <FormRadio
          className="peer sr-only"
          id={`${id}-other`}
          name={store.names.token}
          value={__NORMAL_CHECKOUT__}
        />
        <Dot />
      </label>
    </FormRadioGroup>
  )
}

/** Whether the donor pays with a way that is not a saved card. */
export function usePaysAnotherWay(store: FormStore<{ token: string | undefined }>) {
  const token = useStoreState(store, (state) => state.values.token)
  return token === undefined || token === __NORMAL_CHECKOUT__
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

// oxlint-disable-next-line no-underscore-dangle
export const __NORMAL_CHECKOUT__ = '__NORMAL_CHECKOUT__' as const
