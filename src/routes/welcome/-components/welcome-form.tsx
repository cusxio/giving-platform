import { Form, FormError, FormInput } from '@ariakit/react'

import { LockIcon } from '#/components/icons'
import { Button } from '#/components/ui/button'
import { Field } from '#/components/ui/field'
import type { User } from '#/modules/account'

import { useWelcomeForm } from './use-welcome-form'

const fieldError = '-mt-2 animate-rise text-small text-missed empty:hidden'

export function WelcomeForm(props: {
  hasEarlierGifts: boolean
  onSaved: () => void
  user: Pick<User, 'email' | 'firstName' | 'lastName'>
}) {
  const { hasEarlierGifts, onSaved, user } = props
  const { failed, saving, store } = useWelcomeForm({ hasEarlierGifts, onSaved, user })

  return (
    <Form
      className="flex flex-1 animate-rise flex-col"
      resetOnSubmit={false}
      store={store}
      validateOnBlur={false}
      validateOnChange={false}
    >
      <div className="flex flex-col gap-2 px-1 pt-8 pb-7">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.025em]">
          Confirm your details
        </h1>
        <p className="text-pretty text-fg-secondary">
          {hasEarlierGifts
            ? 'Check your name. We filled it in from your earlier gifts.'
            : 'Tell us your name to finish your account.'}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <Field
          autoCapitalize="words"
          autoComplete="given-name"
          label="First name"
          maxLength={32}
          placeholder="Daniel"
          render={<FormInput name={store.names.firstName} />}
        />
        <FormError className={fieldError} name={store.names.firstName} />
        <Field
          autoCapitalize="words"
          autoComplete="family-name"
          label="Last name"
          maxLength={32}
          placeholder="Tan"
          render={<FormInput name={store.names.lastName} />}
        />
        <FormError className={fieldError} name={store.names.lastName} />

        <label className="flex flex-col gap-2">
          <span className="text-small font-medium text-fg-secondary">Email</span>
          <span className="relative flex">
            <input
              aria-describedby="welcome-email-hint"
              className="h-13 min-w-0 flex-1 rounded-input border border-hairline bg-surface pr-11 pl-4 text-base text-fg-secondary focus:outline-none"
              readOnly
              type="email"
              value={user.email}
            />
            <LockIcon className="absolute top-4.5 right-4 text-fg-label" size={16} />
          </span>
        </label>
        <p className="-mt-2 text-small text-fg-label" id="welcome-email-hint">
          The email you signed up with. It can&apos;t be changed here.
        </p>
      </div>

      {failed && (
        <p
          className="mt-5 animate-rise rounded-input bg-missed-tint px-3.5 py-3 text-small text-missed"
          role="alert"
        >
          We couldn&apos;t save your details. Try again in a moment.
        </p>
      )}

      <div className="mt-auto pt-8">
        <Button block type="submit" variant="main" waiting={saving && 'Saving…'}>
          Continue
        </Button>
      </div>
    </Form>
  )
}
