import { FormError, FormInput, FormLabel, useStoreState } from '@ariakit/react'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { FundDot } from '#/components/fund-mark'
import { InfoIcon } from '#/components/icons'
import { buttonVariants } from '#/components/ui/button'
import { FormSubmitButton } from '#/components/ui/form-submit-button'
import { PaymentMethods, usePaysAnotherWay } from '#/components/ui/payment-methods'
import { funds } from '#/core/brand'
import { createCurrencyFormatter } from '#/core/formatters'
import { useLogoutMutation } from '#/modules/auth'
import type { SavedPaymentMethod } from '#/modules/payments'
import { cx } from '#/styles/cx'

import type { GivingFormStore } from './use-giving-form'

const ringgit = createCurrencyFormatter({ showSymbol: true })
const ringgitAndSen = createCurrencyFormatter({ decimal: 'always', showSymbol: true })

interface GivingFormReviewProps {
  authenticated: boolean
  /** A wide screen shows the review beside the funds, before any amount is picked. */
  panel?: boolean
  /** Every amount can go through and the total is above zero. */
  ready: boolean
  savedPaymentMethods: SavedPaymentMethod[]
  store: GivingFormStore
}

/** What the donor gives, from whom, and how they pay, with the one action that sends them to eGHL. */
export function GivingFormReview(props: GivingFormReviewProps) {
  const { authenticated, panel = false, ready, savedPaymentMethods, store } = props
  const values = useStoreState(store, 'values')
  // `email_info` is no field of the form: it holds the address the server found an account for.
  const emailWithAccount = useStoreState(
    store,
    (state) => (state.errors as Partial<Record<string, unknown>>).email_info,
  )
  const submitting = useStoreState(store, 'submitting')
  const paysAnotherWay = usePaysAnotherWay(store)

  const lines = funds
    .map((fund) => ({ amount: Number(values[fund]), fund }))
    .filter((line) => line.amount > 0)
  const total = ringgitAndSen.format(
    lines.reduce((cents, line) => cents + Math.round(line.amount * 100), 0) / 100,
  )
  const hasAccount = !authenticated && emailWithAccount === values.email && values.email !== ''

  const from = authenticated ? (
    <Donor store={store} />
  ) : (
    <GuestFields hasAccount={hasAccount} store={store} total={total} />
  )

  return (
    <>
      <div className={cx('flex flex-col gap-2.5', !panel && 'overflow-y-auto px-4')}>
        {panel ? (
          <h2 className="text-title" id="this-gift">
            This gift
          </h2>
        ) : (
          from
        )}

        <div aria-live="polite" className="flex flex-col rounded-well bg-well px-3.5 py-1.5">
          {lines.length === 0 && (
            <p className="flex min-h-10 items-center text-[14px] text-fg-label">
              Nothing yet. Pick a fund and an amount.
            </p>
          )}
          {lines.map(({ amount, fund }) => (
            <div className="flex h-10 animate-fade-in items-center gap-2.5" key={fund}>
              <FundDot fund={fund} />
              <span className="flex-1 text-fg-chip capitalize">{fund}</span>
              <span className="tabular-nums">
                {(Number.isInteger(amount) ? ringgit : ringgitAndSen).format(amount)}
              </span>
            </div>
          ))}
          <div className="flex h-12 items-center justify-between border-t border-hairline-strong">
            <span className="font-medium">Total</span>
            <span className="text-title tabular-nums">{total}</span>
          </div>
        </div>

        {panel && from}

        {authenticated && savedPaymentMethods.length > 0 && (
          <PaymentMethods savedPaymentMethods={savedPaymentMethods} store={store} />
        )}
        {authenticated && paysAnotherWay && (
          <Note>
            <span className="text-fg">Want to save your card?</span> eGHL’s page has a box to tick.
            Leave it empty and nothing is saved. You can remove a saved card in You.
          </Note>
        )}
      </div>

      <div className={cx('flex flex-col gap-2', !panel && 'px-4 pt-4 pb-6')}>
        {hasAccount ? (
          <>
            <Link
              className={cx(buttonVariants.main, 'w-full')}
              search={{ email: values.email, ...giftOf(values) }}
              to="/auth/login"
            >
              Sign in and keep this gift
            </Link>
            <button
              className={cx(buttonVariants.text, 'w-full')}
              onClick={() => {
                store.setValue(store.names.email, '')
                store.setError('email_info', undefined)
              }}
              type="button"
            >
              Use a different email
            </button>
          </>
        ) : (
          <>
            <p className="text-center text-[13px] text-pretty text-fg-secondary">
              You’ll pay on eGHL’s secure page, then come back here for your receipt. eGHL emails a
              confirmation to {authenticated ? `${values.email}.` : 'the email above.'}
            </p>
            {ready ? (
              <FormSubmitButton
                className={cx(buttonVariants.main, 'w-full')}
                submitting={submitting}
              >
                Give {total}
              </FormSubmitButton>
            ) : (
              <button className={cx(buttonVariants.main, 'w-full')} disabled type="button">
                Give
              </button>
            )}
          </>
        )}
      </div>
    </>
  )
}

const giftOf = (values: Record<(typeof funds)[number], string>) =>
  Object.fromEntries(
    funds.filter((fund) => Number(values[fund]) > 0).map((fund) => [fund, Number(values[fund])]),
  )

function Note(props: { children: ReactNode; tone?: 'info' }) {
  return (
    <p
      className={cx(
        'flex animate-fade-in items-start gap-2.5 rounded-well px-3.5 py-3 text-[13px] text-pretty',
        props.tone === 'info' ? 'bg-surface text-fg-chip' : 'bg-well text-fg-secondary',
      )}
    >
      <InfoIcon
        className={cx('mt-px shrink-0', props.tone === 'info' ? 'text-link' : 'text-fg-secondary')}
        size={16}
      />
      <span>{props.children}</span>
    </p>
  )
}

function Donor(props: { store: GivingFormStore }) {
  const { email, firstName, lastName } = useStoreState(props.store, 'values')
  const logout = useLogoutMutation()
  return (
    <div className="flex items-center gap-3 rounded-well bg-well px-3.5 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-raised text-[14px] font-medium">
        {(firstName || email).charAt(0).toUpperCase()}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">
          {firstName} {lastName}
        </span>
        <span className="truncate text-[13px] text-fg-secondary">{email}</span>
      </div>
      <button
        className="flex min-h-11 items-center pl-2 text-[13px] text-fg-secondary underline underline-offset-2 hover:text-fg"
        onClick={() => {
          logout.mutate()
        }}
        type="button"
      >
        Not you?
      </button>
    </div>
  )
}

const field = cx(
  'h-11 w-full rounded-[12px] border border-hairline-strong bg-surface px-3 text-[15px] text-fg',
  'outline-none focus:border-fg-label aria-invalid:border-missed',
)
const fieldLabel = 'flex flex-col gap-1 text-[13px] text-fg-secondary'
const fieldError = <p className="text-[13px] text-missed empty:hidden" />

interface GuestFieldsProps {
  hasAccount: boolean
  store: GivingFormStore
  total: string
}

function GuestFields(props: GuestFieldsProps) {
  const { hasAccount, store, total } = props
  return (
    <fieldset className="flex flex-col gap-2 rounded-well bg-well p-3.5">
      <legend className="float-left mb-2 text-label text-fg-label uppercase">From</legend>
      <div className="clear-both grid grid-cols-2 gap-2">
        <div className={fieldLabel}>
          <FormLabel name={store.names.firstName}>First name</FormLabel>
          <FormInput
            autoComplete="given-name"
            className={field}
            maxLength={32}
            name={store.names.firstName}
            required
          />
          <FormError name={store.names.firstName} render={fieldError} />
        </div>
        <div className={fieldLabel}>
          <FormLabel name={store.names.lastName}>Last name</FormLabel>
          <FormInput
            autoComplete="family-name"
            className={field}
            maxLength={32}
            name={store.names.lastName}
            required
          />
          <FormError name={store.names.lastName} render={fieldError} />
        </div>
      </div>
      <div className={fieldLabel}>
        <FormLabel name={store.names.email}>Email</FormLabel>
        <FormInput
          autoComplete="email"
          className={field}
          inputMode="email"
          name={store.names.email}
          required
          type="email"
        />
        <FormError name={store.names.email} render={fieldError} />
      </div>
      {hasAccount && (
        <Note tone="info">
          <span className="font-medium text-fg">This email already has an account.</span> Sign in to
          give with it. Your gift of {total} stays as it is.
        </Note>
      )}
    </fieldset>
  )
}
